import "jsr:@supabase/functions-js/edge-runtime.d.ts";
// deno-lint-ignore-file no-explicit-any
import { api, type Env, hook, hookSecret } from "./core.ts";
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "86400" };
const env = (): Env => {
  const token = (Deno.env.get("BOT_TOKEN") || "").trim();
  return {
    token, hookUrl: URL_ + "/functions/v1/api?hook=1",
    rpc: async (f, a) => { const r = await fetch(`${URL_}/rest/v1/rpc/${f}`, { method: "POST", headers: H, body: JSON.stringify(a) }); if (!r.ok) throw new Error(f + " " + r.status + " " + await r.text()); const t = await r.text(); return t ? JSON.parse(t) : null; },
    nudge: async (c) => { try { await fetch(URL_ + "/realtime/v1/api/broadcast", { method: "POST", headers: H, body: JSON.stringify({ messages: [{ topic: "g-" + c, event: "n", payload: {}, private: false }] }) }); } catch { /* mijoz o'zi so'raydi */ } },
    tg: async (m, b) => { try { return await (await fetch(`https://api.telegram.org/bot${token}/${m}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(6000) })).json(); } catch { return null; } },
    later: (p) => { try { (globalThis as any).EdgeRuntime.waitUntil(p); } catch { /* */ } },
  };
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const J = (d: any, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method !== "POST") return J({ ok: true });
  try {
    const e = env(), t = await req.text();
    if (t.length > 20000) return J({ err: "katta" }, 413);
    const b = JSON.parse(t);
    if (new URL(req.url).searchParams.has("hook")) {
      if (!e.token || req.headers.get("x-telegram-bot-api-secret-token") !== await hookSecret(e.token)) return J({}, 403);
      await hook(e, b); return J({});
    }
    const r = await api(e, b); return J(r.d, r.s);
  } catch (x) { console.error(String(x)); return J({ err: "server" }, 500); }
});
