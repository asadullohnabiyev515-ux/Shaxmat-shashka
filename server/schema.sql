create table public.players(
  id bigint primary key, name text not null default 'Oʻyinchi',
  ec int not null default 1000, es int not null default 1000,
  cw int not null default 0, cl int not null default 0, cd int not null default 0,
  sw int not null default 0, sl int not null default 0, sd int not null default 0,
  seen timestamptz not null default now());
create index players_ec on public.players(ec desc);
create index players_es on public.players(es desc);
create table public.games(
  code text primary key, game text not null check(game in('chess','shashka')), clk int not null check(clk in(0,5,10)),
  open boolean not null default false, creator bigint not null references public.players(id) on delete cascade,
  w bigint references public.players(id) on delete set null, b bigint references public.players(id) on delete set null,
  status text not null default 'wait' check(status in('wait','live','done','void')),
  moves jsonb not null default '[]', ply int not null default 0, tw int not null default 0, tb int not null default 0,
  last_at timestamptz not null default now(), ping timestamptz not null default now(),
  res int, why text, offer bigint, next text, dw int not null default 0, db int not null default 0,
  created_at timestamptz not null default now());
create index games_wait on public.games(game,clk,ping) where status='wait';
create index games_w on public.games(w) where status='live';
create index games_b on public.games(b) where status='live';
create index games_creator on public.games(creator);
create table public.config(k text primary key, v text);
alter table public.players enable row level security;
alter table public.games enable row level security;
alter table public.config enable row level security;

-- o'yin holati (faqat server chaqiradi)
create function public.g_state(p_code text) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('code',g.code,'game',g.game,'clk',g.clk,'open',g.open,'status',g.status,'moves',g.moves,'ply',g.ply,
  'tw',case when g.status='live' and g.clk>0 and g.ply>=2 and g.ply%2=0 then greatest(0,g.tw-(extract(epoch from now()-g.last_at)*1000)::int) else g.tw end,
  'tb',case when g.status='live' and g.clk>0 and g.ply>=2 and g.ply%2=1 then greatest(0,g.tb-(extract(epoch from now()-g.last_at)*1000)::int) else g.tb end,
  'idle',(extract(epoch from now()-g.last_at)*1000)::bigint,'res',g.res,'why',g.why,'offer',g.offer,'next',g.next,'dw',g.dw,'db',g.db,'creator',g.creator,
  'w',case when w.id is null then null else jsonb_build_object('id',w.id,'name',w.name,'elo',case when g.game='chess' then w.ec else w.es end) end,
  'b',case when b.id is null then null else jsonb_build_object('id',b.id,'name',b.name,'elo',case when g.game='chess' then b.ec else b.es end) end)
 from public.games g left join public.players w on w.id=g.w left join public.players b on b.id=g.b where g.code=p_code $$;

create function public.g_me(p_id bigint,p_name text) returns jsonb language plpgsql set search_path='' as $$
declare r public.players; a text;
begin
 insert into public.players(id,name) values(p_id,p_name) on conflict(id) do update set name=excluded.name,seen=now() returning * into r;
 select code into a from public.games where status='live' and (w=p_id or b=p_id) order by last_at desc limit 1;
 return to_jsonb(r)||jsonb_build_object('active',a,'online',(select count(*) from public.players where seen>now()-interval '3 minutes'));
end $$;

create function public.g_top(p_id bigint,p_game text) returns jsonb language sql stable set search_path='' as $$
 with q as(select id,name,case when p_game='chess' then ec else es end e,case when p_game='chess' then cw else sw end w,
   case when p_game='chess' then cw+cl+cd else sw+sl+sd end n from public.players),
 r as(select *,row_number() over(order by e desc,w desc,id) p from q where n>0)
 select jsonb_build_object('top',coalesce((select jsonb_agg(jsonb_build_object('p',p,'name',name,'e',e,'w',w,'n',n,'me',id=p_id) order by p) from r where p<=50),'[]'),
  'me',(select jsonb_build_object('p',p,'e',e,'w',w,'n',n) from r where id=p_id)) $$;

create function public.g_new(p_id bigint,p_code text,p_game text,p_clk int,p_side int,p_open boolean) returns jsonb language plpgsql set search_path='' as $$
declare f text; t int:=p_clk*60000; s int:=case when p_side in(1,-1) then p_side when random()<.5 then 1 else -1 end;
begin
 delete from public.games where status='wait' and creator=p_id;
 if p_open then
  perform pg_advisory_xact_lock(hashtext(p_game||p_clk));
  select code into f from public.games where status='wait' and open and game=p_game and clk=p_clk and creator<>p_id and ping>now()-interval '15 seconds' order by created_at limit 1 for update skip locked;
  if f is not null then
   update public.games set w=coalesce(w,p_id),b=coalesce(b,p_id),status='live',last_at=now() where code=f;
   return public.g_state(f);
  end if;
 end if;
 insert into public.games(code,game,clk,open,creator,w,b,tw,tb) values(p_code,p_game,p_clk,p_open,p_id,case when s=1 then p_id end,case when s=-1 then p_id end,t,t);
 return public.g_state(p_code);
end $$;

create function public.g_join(p_id bigint,p_code text) returns jsonb language plpgsql set search_path='' as $$
declare g public.games;
begin
 select * into g from public.games where code=p_code for update;
 if not found then return null; end if;
 if g.status='wait' and g.creator<>p_id then
  delete from public.games where status='wait' and creator=p_id;
  update public.games set w=coalesce(w,p_id),b=coalesce(b,p_id),status='live',last_at=now() where code=p_code;
 end if;
 return public.g_state(p_code);
end $$;

create function public.g_ping(p_id bigint,p_code text) returns void language sql set search_path='' as $$
 update public.games set ping=now() where code=p_code and creator=p_id and status='wait' $$;
create function public.g_cancel(p_id bigint,p_code text) returns void language sql set search_path='' as $$
 delete from public.games where code=p_code and creator=p_id and status='wait' $$;

create function public.g_finish(p_code text,p_res int,p_why text) returns jsonb language plpgsql set search_path='' as $$
declare g public.games; a int; c int; x float; s float; d int; rw int:=0; rb int:=0;
begin
 select * into g from public.games where code=p_code for update;
 if not found or g.status<>'live' then return public.g_state(p_code); end if;
 if g.open and g.w is not null and g.b is not null then
  perform 1 from public.players where id in(g.w,g.b) order by id for update;
  select case when g.game='chess' then ec else es end into a from public.players where id=g.w;
  select case when g.game='chess' then ec else es end into c from public.players where id=g.b;
  x:=1/(1+power(10,(c-a)/400.0)); s:=(p_res+1)/2.0; d:=round(32*(s-x));
  if d=0 and p_res<>0 then d:=p_res; end if;
  rw:=greatest(100,a+d)-a; rb:=greatest(100,c-d)-c;
  if g.game='chess' then
   update public.players set ec=ec+rw,cw=cw+(p_res=1)::int,cl=cl+(p_res=-1)::int,cd=cd+(p_res=0)::int where id=g.w;
   update public.players set ec=ec+rb,cw=cw+(p_res=-1)::int,cl=cl+(p_res=1)::int,cd=cd+(p_res=0)::int where id=g.b;
  else
   update public.players set es=es+rw,sw=sw+(p_res=1)::int,sl=sl+(p_res=-1)::int,sd=sd+(p_res=0)::int where id=g.w;
   update public.players set es=es+rb,sw=sw+(p_res=-1)::int,sl=sl+(p_res=1)::int,sd=sd+(p_res=0)::int where id=g.b;
  end if;
 end if;
 update public.games set status='done',res=p_res,why=p_why,dw=rw,db=rb,offer=null,
  tw=case when p_why='vaqt' and p_res=-1 then 0 else tw end,tb=case when p_why='vaqt' and p_res=1 then 0 else tb end where code=p_code;
 return public.g_state(p_code);
end $$;

create function public.g_move(p_id bigint,p_code text,p_ply int,p_move jsonb,p_res int,p_why text) returns jsonb language plpgsql set search_path='' as $$
declare g public.games; e int:=0; t int;
begin
 select * into g from public.games where code=p_code for update;
 if not found or g.status<>'live' or g.ply<>p_ply or p_id is distinct from(case when g.ply%2=0 then g.w else g.b end) then return public.g_state(p_code); end if;
 if g.clk>0 and g.ply>=2 then
  e:=(extract(epoch from now()-g.last_at)*1000)::int; t:=(case when g.ply%2=0 then g.tw else g.tb end)-e;
  if t<=0 then return public.g_finish(p_code,case when g.ply%2=0 then -1 else 1 end,'vaqt'); end if;
 end if;
 update public.games set moves=moves||jsonb_build_array(p_move),ply=ply+1,last_at=now(),offer=null,
  tw=tw-case when g.ply%2=0 then e else 0 end,tb=tb-case when g.ply%2=1 then e else 0 end where code=p_code;
 if p_res is not null then return public.g_finish(p_code,p_res,p_why); end if;
 return public.g_state(p_code);
end $$;

-- taslim, durang, vaqt, bekor qilish, revansh
create function public.g_act(p_id bigint,p_code text,p_act text,p_new text) returns jsonb language plpgsql set search_path='' as $$
declare g public.games; s int; t int; e bigint;
begin
 select * into g from public.games where code=p_code for update;
 if not found or p_id not in(coalesce(g.w,0),coalesce(g.b,0)) then return null; end if;
 s:=case when g.w=p_id then 1 else -1 end; e:=(extract(epoch from now()-g.last_at)*1000)::bigint;
 if g.status='live' then
  if p_act='resign' then
   if g.ply<2 then update public.games set status='void',why='bekor' where code=p_code; return public.g_state(p_code); end if;
   return public.g_finish(p_code,-s,'taslim');
  elsif p_act='draw' then
   if g.offer is not null and g.offer<>p_id then return public.g_finish(p_code,0,'kelishuv'); end if;
   update public.games set offer=p_id where code=p_code;
  elsif p_act='nodraw' then update public.games set offer=null where code=p_code and offer<>p_id;
  elsif p_act='flag' then
   if g.ply<2 then
    if g.clk>0 and e>60000 then update public.games set status='void',why='bekor' where code=p_code; end if;
   elsif g.clk>0 then
    t:=(case when g.ply%2=0 then g.tw else g.tb end)-e;
    if t<=0 then return public.g_finish(p_code,case when g.ply%2=0 then -1 else 1 end,'vaqt'); end if;
   end if;
  end if;
 elsif g.status in('done','void') and p_act='again' then
  if g.next is null then
   delete from public.games where status='wait' and creator=p_id;
   insert into public.games(code,game,clk,open,creator,w,b,tw,tb) values(p_new,g.game,g.clk,false,p_id,case when s=-1 then p_id end,case when s=1 then p_id end,g.clk*60000,g.clk*60000);
   update public.games set next=p_new where code=p_code; return public.g_state(p_new);
  end if;
  if exists(select 1 from public.games where code=g.next) then return public.g_join(p_id,g.next); end if;
  update public.games set next=null where code=p_code; return public.g_act(p_id,p_code,p_act,p_new);
 end if;
 return public.g_state(p_code);
end $$;

revoke all on all tables in schema public from anon,authenticated;
revoke execute on all functions in schema public from public,anon,authenticated;
grant execute on all functions in schema public to service_role;
grant all on all tables in schema public to service_role;
