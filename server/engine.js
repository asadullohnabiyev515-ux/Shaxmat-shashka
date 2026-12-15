function ENGINE(){
/* ---------- umumiy ---------- */
const STOP={};let end=0,nodes=0;
const tick=()=>{if((++nodes&511)===0&&Date.now()>end)throw STOP};
const on=(r,c)=>r>=0&&r<8&&c>=0&&c<8;

/* ---------- SHAXMAT ---------- 1P 2N 3B 4R 5Q 6K, oq musbat, 0 = a8 */
const DIR=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
const RAY=[],NT=[],KT=[];
for(let s=0;s<64;s++){const r=s>>3,c=s&7;
  RAY[s]=DIR.map(([a,b])=>{const o=[];for(let i=1;on(r+a*i,c+b*i);i++)o.push((r+a*i)*8+c+b*i);return o});
  KT[s]=RAY[s].filter(x=>x.length).map(x=>x[0]);
  NT[s]=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].filter(([a,b])=>on(r+a,c+b)).map(([a,b])=>(r+a)*8+c+b);}
const VAL=[0,100,320,330,500,900,0];
const PST=[null,
[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]];
function attacked(b,s,by){
  const r=s>>3,c=s&7,pr=r+by;
  if(pr>=0&&pr<8){if(c>0&&b[pr*8+c-1]===by)return true;if(c<7&&b[pr*8+c+1]===by)return true}
  for(const t of NT[s])if(b[t]===2*by)return true;
  for(const t of KT[s])if(b[t]===6*by)return true;
  for(let d=0;d<8;d++){const q=RAY[s][d],x=d<4?4:3;
    for(let i=0;i<q.length;i++){const p=b[q[i]];if(p){if(p===x*by||p===5*by)return true;break}}}
  return false}
function pseudo(p,capsOnly){
  const b=p.b,t=p.t,o=[];
  const pw=(f,to,fl)=>{if(to<8||to>55)for(const q of [5,2,4,3])o.push(f|to<<6|q<<12);else o.push(f|to<<6|fl<<15)};
  for(let f=0;f<64;f++){const v=b[f]*t;if(v<=0)continue;
    if(v===1){const n=f-8*t,c=f&7;
      if(!b[n]){if(!capsOnly||n<8||n>55)pw(f,n,0);
        if(!capsOnly&&(f>>3)===(t>0?6:1)&&!b[n-8*t])o.push(f|(n-8*t)<<6|3<<15)}
      if(c>0){if(b[n-1]*t<0)pw(f,n-1,0);else if(n-1===p.e)o.push(f|(n-1)<<6|1<<15)}
      if(c<7){if(b[n+1]*t<0)pw(f,n+1,0);else if(n+1===p.e)o.push(f|(n+1)<<6|1<<15)}
    }else if(v===2||v===6){
      for(const to of v===2?NT[f]:KT[f]){const x=b[to]*t;if(x<0||(!x&&!capsOnly))o.push(f|to<<6)}
      if(v===6&&!capsOnly){const k=t>0?60:4;if(f===k){const cs=t>0?p.c&3:p.c>>2;
        if(cs&1&&!b[k+1]&&!b[k+2]&&b[k+3]===4*t&&!attacked(b,k,-t)&&!attacked(b,k+1,-t))o.push(f|(k+2)<<6|2<<15);
        if(cs&2&&!b[k-1]&&!b[k-2]&&!b[k-3]&&b[k-4]===4*t&&!attacked(b,k,-t)&&!attacked(b,k-1,-t))o.push(f|(k-2)<<6|2<<15)}}
    }else{const a=v===3?4:0,z=v===4?4:8;
      for(let d=a;d<z;d++){const q=RAY[f][d];for(let i=0;i<q.length;i++){const x=b[q[i]]*t;
        if(x>0)break;if(x<0){o.push(f|q[i]<<6);break}if(!capsOnly)o.push(f|q[i]<<6)}}}
  }return o}
const CM=new Array(64).fill(15);CM[60]=12;CM[63]=14;CM[56]=13;CM[4]=3;CM[7]=11;CM[0]=7;
function mk(p,m){const b=p.b,f=m&63,to=m>>6&63,q=m>>12&7,fl=m>>15,t=p.t;
  const u=[m,b[to],p.c,p.e,p.h,b[f]];
  p.h=(b[to]||b[f]===t)?0:p.h+1;
  b[to]=q?q*t:b[f];b[f]=0;p.e=-1;
  if(fl===1)b[to+8*t]=0;
  else if(fl===3)p.e=f-8*t;
  else if(fl===2){if(to>f){b[to-1]=b[to+1];b[to+1]=0}else{b[to+1]=b[to-2];b[to-2]=0}}
  p.c&=CM[f]&CM[to];p.t=-t;return u}
function un(p,u){const b=p.b,m=u[0],f=m&63,to=m>>6&63,fl=m>>15;p.t=-p.t;
  b[f]=u[5];b[to]=u[1];p.c=u[2];p.e=u[3];p.h=u[4];
  if(fl===1)b[to+8*p.t]=-p.t;
  else if(fl===2){if(to>f){b[to+1]=b[to-1];b[to-1]=0}else{b[to-2]=b[to+1];b[to+1]=0}}}
const inCheck=(b,t)=>attacked(b,b.indexOf(6*t),-t);
function legal(p){return pseudo(p).filter(m=>{const t=p.t,u=mk(p,m),ok=!inCheck(p.b,t);un(p,u);return ok})}
function cev(p){let s=0,mat=0,bw=0,bb=0,kw=0,kb=0;const b=p.b;
  for(let i=0;i<64;i++){const v=b[i];if(!v)continue;
    if(v>0){if(v===6)kw=i;else{s+=VAL[v]+PST[v][i];if(v>1)mat+=VAL[v];if(v===3)bw++}}
    else{if(v===-6)kb=i;else{s-=VAL[-v]+PST[-v][i^56];if(v<-1)mat+=VAL[-v];if(v===-3)bb++}}}
  if(bw>1)s+=30;if(bb>1)s-=30;
  const eg=mat<2600,cd=k=>Math.abs((k>>3)-3.5)+Math.abs((k&7)-3.5);
  if(eg){s+=(cd(kb)-cd(kw))*8;const d=Math.max(Math.abs((kw>>3)-(kb>>3)),Math.abs((kw&7)-(kb&7)));
    if(s>300)s+=(7-d)*10;else if(s<-300)s-=(7-d)*10}
  else s+=PST[6][kw]-PST[6][kb^56];
  return s*p.t}
let hist,kil;
const ord=(p,ms,ply,pv)=>{const b=p.b,k=kil[ply]||0;
  const sc=ms.map(m=>{if(m===pv)return 1e9;const c=Math.abs(b[m>>6&63]),q=m>>12&7;
    if(c||q)return 1e7+VAL[c]*10+VAL[q]*9-VAL[Math.abs(b[m&63])]/10;return m===k?9e6:hist[(m&4095)+(p.t>0?4096:0)]});
  return ms.map((m,i)=>i).sort((x,y)=>sc[y]-sc[x]).map(i=>ms[i])};
function qs(p,a,B,ply){tick();let e=cev(p);if(e>=B||ply>40)return e;if(e>a)a=e;
  for(const m of ord(p,pseudo(p,true),ply,0)){const t=p.t,u=mk(p,m);
    if(inCheck(p.b,t)){un(p,u);continue}
    const s=-qs(p,-B,-a,ply+1);un(p,u);if(s>=B)return s;if(s>a)a=s}
  return a}
function ab(p,d,a,B,ply,nul){tick();if(p.h>=100)return 0;
  const chk=inCheck(p.b,p.t);if(chk&&ply<30)d++;if(d<=0)return qs(p,a,B,ply);
  if(nul&&!chk&&d>2&&p.b.some(v=>v*p.t>1&&v*p.t<6)){const e=p.e;p.e=-1;p.t=-p.t;
    const s=-ab(p,d-3,-B,-B+1,ply+1,false);p.t=-p.t;p.e=e;if(s>=B)return B}
  let n=0;
  for(const m of ord(p,pseudo(p),ply,0)){const t=p.t,q=p.b[m>>6&63]||m>>12&7,u=mk(p,m);
    if(inCheck(p.b,t)){un(p,u);continue}
    n++;let s;
    if(n===1)s=-ab(p,d-1,-B,-a,ply+1,true);
    else{const r=(!q&&!chk&&d>2&&n>5)?1:0;s=-ab(p,d-1-r,-a-1,-a,ply+1,true);
      if(s>a&&(s<B||r))s=-ab(p,d-1,-B,-a,ply+1,true)}
    un(p,u);
    if(s>a){a=s;if(s>=B){if(!q){kil[ply]=m;hist[(m&4095)+(t>0?4096:0)]+=d*d}return s}}}
  return n?a:chk?-30000+ply:0}
const cloneC=s=>({b:Array.from(s.b),t:s.t,c:s.c,e:s.e,h:s.h});
const ckey=s=>{let e=-1;if(s.e>=0){const r=s.e+8*s.t,c=s.e&7;if((c>0&&s.b[r-1]===s.t)||(c<7&&s.b[r+1]===s.t))e=s.e}return s.b.join('')+s.t+'/'+s.c+'/'+e};
const chess={
  init:()=>({b:[-4,-2,-3,-5,-6,-3,-2,-4,...Array(8).fill(-1),...Array(32).fill(0),...Array(8).fill(1),4,2,3,5,6,3,2,4],t:1,c:15,e:-1,h:0}),
  moves(s){const p=cloneC(s);return legal(p).map(m=>{const f=m&63,to=m>>6&63,fl=m>>15;
    return{m,path:[f,to],caps:fl===1?[to+8*s.t]:s.b[to]?[to]:[],q:m>>12&7}})},
  apply(s,m){const p=cloneC(s);mk(p,m.m);return p},
  key:ckey,check:s=>inCheck(s.b,s.t)?s.b.indexOf(6*s.t):-1,
  status(s,seen){ /* null yoki {w,why} */
    if(!this.moves(s).length)return this.check(s)>=0?{w:-s.t,why:'mot'}:{w:0,why:'pat'};
    if(s.h>=100)return{w:0,why:'50'};
    if(seen>=3)return{w:0,why:'takror'};
    const r=[];s.b.forEach((v,i)=>{const a=Math.abs(v);if(a&&a!==6)r.push([a,((i>>3)+i)&1])});
    if(!r.length||(r.length===1&&(r[0][0]===2||r[0][0]===3))||(r.every(x=>x[0]===3)&&r.every(x=>x[1]===r[0][1])))return{w:0,why:'kuch'};
    return null},
  best(s,lvl,seen){const p=cloneC(s);hist=new Int32Array(8192);kil=[];nodes=0;
    let ms=legal(p).map(m=>({m,s:0}));if(!ms.length)return null;
    const run=d=>{let a=-1e6;for(const r of ms){const u=mk(p,r.m);let v;
        if((seen[ckey(p)]||0)>=2)v=0;
        else if(lvl<3)v=-ab(p,d-1,-1e6,1e6,1,false);
        else{v=-ab(p,d-1,-a-1,-a,1,true);if(v>a||a===-1e6)v=-ab(p,d-1,-1e6,-a,1,true)}
        if(seen[ckey(p)]===1&&v>0)v-=15;
        un(p,u);r.n=v;if(v>a)a=v}
      for(const r of ms)r.s=r.n;ms.sort((x,y)=>y.s-x.s)};
    end=Infinity;
    if(lvl<3){run(lvl===1?1:2);const z=lvl===1?110:25;for(const r of ms)r.s+=Math.random()*z;ms.sort((x,y)=>y.s-x.s)}
    else{ms.sort(()=>Math.random()-.5);run(1);end=Date.now()+1000;try{for(let d=2;d<30;d++){run(d);if(Math.abs(ms[0].s)>29000)break}}catch(x){if(x!==STOP)throw x;
        /* to'liq tugamagan chuqurlik: birinchi yurish qayta tekshirilgan bo'lsa yaxshirog'ini olamiz */}}
    const c=ms[0].m;return this.moves(s).find(x=>x.m===c)}
};

/* ---------- SHASHKA (rus qoidasi) ---------- 1 dona, 2 damka */
const DG=[[-1,-1],[-1,1],[1,-1],[1,1]];
function dcap(b,t,f){const o=[],v0=b[f]*t;b[f]=0;const dead=new Set();
  const hops=(s,v)=>{const r=s>>3,c=s&7,h=[];
    for(const [a,e] of DG){let i=1;if(v===2)while(on(r+a*i,c+e*i)&&!b[(r+a*i)*8+c+e*i])i++;
      if(!on(r+a*i,c+e*i))continue;const x=(r+a*i)*8+c+e*i;if(b[x]*t>=0||dead.has(x))continue;
      const L=[];for(let j=i+1;on(r+a*j,c+e*j)&&!b[(r+a*j)*8+c+e*j];j++){L.push((r+a*j)*8+c+e*j);if(v===1)break}
      if(L.length)h.push([x,L])}
    return h};
  const go=(s,v,path,caps)=>{const h=hops(s,v);if(!h.length){if(caps.length)o.push({path,caps,k:v===2&&v0===1});return}
    for(const [x,L] of h){dead.add(x);
      const nv=l=>v===2||(l>>3)===(t>0?0:7)?2:1;
      const more=L.filter(l=>hops(l,nv(l)).length);
      for(const l of more.length?more:L)go(l,nv(l),path.concat(l),caps.concat(x));
      dead.delete(x)}};
  go(f,v0,[f],[]);b[f]=v0*t;return o}
function dmoves(s,capsOnly){const b=s.b,t=s.t,o=[];
  for(let f=0;f<64;f++)if(b[f]*t>0)for(const m of dcap(b,t,f))o.push(m);
  if(o.length||capsOnly)return o;
  for(let f=0;f<64;f++){const v=b[f]*t;if(v<=0)continue;const r=f>>3,c=f&7;
    for(const [a,e] of DG){if(v===1&&a!==-t)continue;
      for(let i=1;on(r+a*i,c+e*i)&&!b[(r+a*i)*8+c+e*i];i++){const x=(r+a*i)*8+c+e*i;
        o.push({path:[f,x],caps:[],k:v===1&&(x>>3)===(t>0?0:7)});if(v===1)break}}}
  return o}
function dapply(s,m){const b=s.b.slice(),f=m.path[0],to=m.path[m.path.length-1],v=b[f];b[f]=0;for(const x of m.caps)b[x]=0;
  b[to]=m.k?2*s.t:v;return{b,t:-s.t,h:m.caps.length||Math.abs(v)===1?0:s.h+1}}
function dev(s){let e=0,n=0;const b=s.b;let wm=0,bm=0;
  for(let i=0;i<64;i++){const v=b[i];if(!v)continue;n++;const r=i>>3,c=i&7,ce=(c>1&&c<6?4:0)+(r>1&&r<6?3:0);
    if(v===1){wm++;e+=100+(7-r)*3+ce+(r===7?7:0)}else if(v===-1){bm++;e-=100+r*3+ce+(r===0?7:0)}
    else{const q=310+ce+(r+c===7?14:0);e+=v>0?q:-q}}
  return e*s.t*(1+(24-n)*.01)}
function dab(s,d,a,B,ply){tick();if(s.h>=30)return 0;
  const ms=dmoves(s);if(!ms.length)return -30000+ply;
  const cap=ms[0].caps.length>0;if(d<=0&&!cap||ply>50)return dev(s);
  if(cap)ms.sort((x,y)=>y.caps.length-x.caps.length);else{const k=kil[ply];if(k!==undefined)ms.sort((x,y)=>(y.path[0]*64+y.path[1]===k)-(x.path[0]*64+x.path[1]===k))}
  for(const m of ms){const v=-dab(dapply(s,m),ms.length===1?d:d-1,-B,-a,ply+1);
    if(v>a){a=v;if(v>=B){if(!cap)kil[ply]=m.path[0]*64+m.path[1];return v}}}
  return a}
const dkey=s=>s.b.join('')+s.t;
const shashka={
  init:()=>({b:Array.from({length:64},(_,i)=>{const r=i>>3;return(r+i)&1?(r<3?-1:r>4?1:0):0}),t:1,h:0}),
  moves:s=>dmoves(s),apply:dapply,key:dkey,check:()=>-1,
  status(s,seen){if(!dmoves(s).length)return{w:-s.t,why:s.b.some(v=>v*s.t>0)?'yopiq':'tugadi'};
    if(seen>=3)return{w:0,why:'takror'};if(s.h>=30)return{w:0,why:'15'};return null},
  best(s,lvl,seen){kil=[];nodes=0;let ms=dmoves(s).map(m=>({m,n:dapply(s,m),s:0}));if(!ms.length)return null;if(ms.length===1)return ms[0].m;
    const run=d=>{let a=-1e6;for(const r of ms){const c=seen[dkey(r.n)]||0;
        let v=c>=2?0:-dab(r.n,d-1,-1e6,lvl<3?1e6:-a,1);if(c===1&&v>0)v-=15;r.v=v;if(v>a)a=v}
      for(const r of ms)r.s=r.v;ms.sort((x,y)=>y.s-x.s)};
    end=Infinity;
    if(lvl<3){run(lvl===1?1:4);const z=lvl===1?60:12;for(const r of ms)r.s+=Math.random()*z;ms.sort((x,y)=>y.s-x.s)}
    else{ms.sort(()=>Math.random()-.5);run(2);end=Date.now()+900;try{for(let d=3;d<40;d++){run(d);if(Math.abs(ms[0].s)>29000)break}}catch(x){if(x!==STOP)throw x}}
    return ms[0].m}
};
return{chess,shashka}}
export const G = ENGINE();
