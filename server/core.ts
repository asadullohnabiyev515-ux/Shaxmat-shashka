// Shaxmat va shashka serveri: kirishni tekshirish, yurishlarni qoidaga solishtirish
// deno-lint-ignore-file no-explicit-any
import { G } from "./engine.js";
export const APP = "https://asadullohnabiyev515-ux.github.io/Shaxmat-shashka/";
const enc = new TextEncoder();
const hmac = async (key: Uint8Array, msg: string) => {
  const k = await crypto.subtle.importKey("raw", key as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
};
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
export async function auth(init: unknown, token: string): Promise<{ id: number; name: string } | null> {
  if (typeof init !== "string" || init.length > 6000 || !token) return null;
  const p = new URLSearchParams(init), h = p.get("hash") || "";
  p.delete("hash");
  const s = [...p].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  if (!same(hex(await hmac(await hmac(enc.encode("WebAppData"), token), s)), h)) return null;
  if (Date.now() / 1000 - Number(p.get("auth_date")) > 3 * 86400) return null;
  try {
    const u = JSON.parse(p.get("user") || "");
    if (!Number.isSafeInteger(u.id)) return null;
    const name = String(u.first_name || "").replace(/[\p{C}<>]/gu, "").trim().slice(0, 24) || "Oʻyinchi";
    return { id: u.id, name };
  } catch { return null; }
}
export const hookSecret = async (token: string) => hex(await hmac(enc.encode("hook"), token)).slice(0, 40);
const newCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map((x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join("");
const raw = (game: string, m: any) => game === "chess" ? m.m : m.path;
/** Saqlangan yurishlarni qayta o'ynab, yangi yurish qonuniyligini tekshiradi */
export function judge(game: "chess" | "shashka", moves: any[], mv: any): { res: number | null; why: string | null } | null {
  const E: any = (G as any)[game], seen: Record<string, number> = {};
  let s = E.init();
  const add = () => { const k = E.key(s); return seen[k] = (seen[k] || 0) + 1; };
  add();
  for (const x of moves) { const m = E.moves(s).find((y: any) => String(raw(game, y)) === String(x)); if (!m) return null; s = E.apply(s, m); add(); }
  const m = E.moves(s).find((y: any) => String(raw(game, y)) === String(mv));
  if (!m) return null;
  s = E.apply(s, m);
  const r = E.status(s, add());
  return r ? { res: r.w, why: String(r.why) } : { res: null, why: null };
}
export type Env = { token: string; rpc: (f: string, a: any) => Promise<any>; nudge: (code: string) => Promise<void>; tg: (m: string, b: any) => Promise<any>; hookUrl: string; later: (p: Promise<any>) => void };
let bot: { t: string; user: string; main: boolean } | null = null;
async function botInfo(e: Env) {
  if (bot?.t === e.token) return bot;
  const r = await e.tg("getMe", {});
  if (!r?.ok) return { t: "", user: "", main: false };
  bot = { t: e.token, user: r.result.username, main: !!r.result.has_main_web_app };
  const w = await e.tg("getWebhookInfo", {});
  if (w?.ok && !w.result.url) await e.tg("setWebhook", { url: e.hookUrl, secret_token: await hookSecret(e.token), allowed_updates: ["message"] });
  return bot;
}
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
export async function hook(e: Env, u: any) {
  const m = u?.message, t = m?.text;
  if (m?.chat?.type !== "private" || typeof t !== "string" || !t.startsWith("/start")) return;
  const c = (t.split(" ")[1] || "").replace(/[^a-z0-9]/g, "").slice(0, 12);
  const g = c ? await e.rpc("g_state", { p_code: c }) : null, w = g?.w || g?.b;
  const ok = g?.status === "wait";
  await e.tg("sendMessage", {
    chat_id: m.chat.id, parse_mode: "HTML",
    text: ok ? `<b>${esc(w.name)}</b> sizni ${g.game === "chess" ? "shaxmat" : "shashka"} oʻynashga chaqirdi.` : c ? "Bu taklif eskirgan. Yangi oʻyin boshlashingiz mumkin." : "Shaxmat va shashka: kompyuter, doʻstingiz yoki tasodifiy raqib bilan oʻynang.",
    reply_markup: { inline_keyboard: [[{ text: ok ? "Oʻyinga kirish" : "Oʻynash", web_app: { url: APP + (ok ? "?g=" + c : "") } }]] },
  });
}
export async function api(e: Env, b: any): Promise<{ s: number; d: any }> {
  const no = (s: number, err: string) => ({ s, d: { err } }), ok = (d: any) => ({ s: 200, d });
  if (!e.token) return no(503, "token");
  const u = await auth(b?.init, e.token);
  if (!u) return no(401, "auth");
  const code = typeof b.code === "string" && /^[a-z0-9]{6,12}$/.test(b.code) ? b.code : "", game = b.game === "shashka" ? "shashka" : "chess", clk = [0, 5, 10].includes(b.clk) ? b.clk : 10;
  const mine = (g: any) => g && (g.w?.id === u.id || g.b?.id === u.id);
  const out = (g: any) => { if (!g) return no(404, "yoq"); const d = { ...g, me: g.w?.id === u.id ? 1 : g.b?.id === u.id ? -1 : 0 }; delete d.creator; d.offer = g.offer ? (g.offer === u.id ? 1 : -1) : 0; for (const k of ["w", "b"]) if (d[k]) d[k] = { name: d[k].name, elo: d[k].elo }; return ok(d); };
  switch (b.a) {
    case "me": { const r = await e.rpc("g_me", { p_id: u.id, p_name: u.name }), i = await botInfo(e); delete r.id; return ok({ ...r, bot: i.user, main: i.main }); }
    case "top": return ok(await e.rpc("g_top", { p_id: u.id, p_game: game }));
    case "quick": case "friend": {
      await e.rpc("g_me", { p_id: u.id, p_name: u.name });
      const g = await e.rpc("g_new", { p_id: u.id, p_code: newCode(), p_game: game, p_clk: b.a === "quick" && !clk ? 10 : clk, p_side: b.a === "quick" ? 0 : b.side | 0, p_open: b.a === "quick" });
      if (g.status === "live") await e.nudge(g.code);
      return out(g);
    }
    case "join": {
      await e.rpc("g_me", { p_id: u.id, p_name: u.name });
      const was = await e.rpc("g_state", { p_code: code }), g = await e.rpc("g_join", { p_id: u.id, p_code: code });
      if (was?.status === "wait" && g?.status === "live") {
        await e.nudge(code);
        if (!g.open) e.later(e.tg("sendMessage", { chat_id: g.creator, text: `${u.name} oʻyinga qoʻshildi.`, reply_markup: { inline_keyboard: [[{ text: "Oʻyinga kirish", web_app: { url: APP + "?g=" + code } }]] } }));
      }
      if (g && !mine(g)) return no(409, "band");
      return out(g);
    }
    case "get": { if (b.wait) await e.rpc("g_ping", { p_id: u.id, p_code: code }); const g = await e.rpc("g_state", { p_code: code }); return g && !mine(g) ? no(403, "begona") : out(g); }
    case "cancel": await e.rpc("g_cancel", { p_id: u.id, p_code: code }); return ok({});
    case "move": {
      const g = await e.rpc("g_state", { p_code: code });
      if (!mine(g)) return no(403, "begona");
      if (g.status !== "live" || g.ply !== b.n || (g.ply % 2 ? g.b : g.w)?.id !== u.id) return out(g);
      if (JSON.stringify(b.m ?? null).length > 120) return no(400, "yurish");
      const r = judge(g.game, g.moves, b.m);
      if (!r) return no(400, "yurish");
      const n = await e.rpc("g_move", { p_id: u.id, p_code: code, p_ply: g.ply, p_move: b.m, p_res: r.res, p_why: r.why });
      await e.nudge(code); return out(n);
    }
    case "resign": case "draw": case "nodraw": case "flag": case "again": {
      const n = await e.rpc("g_act", { p_id: u.id, p_code: code, p_act: b.a, p_new: newCode() });
      if (n) { await e.nudge(code); if (b.a === "again" && n.status === "live") await e.nudge(n.code); }
      return out(n);
    }
  }
  return no(400, "amal");
}
