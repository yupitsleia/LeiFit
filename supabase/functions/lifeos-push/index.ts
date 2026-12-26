// Leia's Journey 2027: push reminders (Supabase Edge Function "lifeos-push").
// Deploy with "Verify JWT" OFF: the cron tick calls it without a user; subscribe/test check the user's token themselves.
// Uses the service role key that Supabase injects into every Edge Function (never stored in the repo).
// VAPID keys are generated on first use and kept in the private table push_config.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

// Server key injected by Supabase (legacy service role, or the newer secret keys list)
const SK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (() => { try { const o = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); return String(Object.values(o)[0] || ""); } catch (_) { return ""; } })();
const sb = createClient(Deno.env.get("SUPABASE_URL")!, SK, { auth: { persistSession: false, autoRefreshToken: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const APP = "https://yupitsleia.github.io/LeiFit/life/";
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

async function vapid() {
  let { data } = await sb.from("push_config").select("*").eq("id", 1).maybeSingle();
  if (!data) {
    const k = webpush.generateVAPIDKeys();
    const up = await sb.from("push_config").upsert({ id: 1, public_key: k.publicKey, private_key: k.privateKey }, { onConflict: "id", ignoreDuplicates: true });
    data = (await sb.from("push_config").select("*").eq("id", 1).maybeSingle()).data;
    if (!data) throw new Error("push_config not readable: " + (up.error ? up.error.message : "no row") + " (server key " + (SK ? "set" : "missing") + ", env: " + Object.keys(Deno.env.toObject()).filter((x) => x.indexOf("SUPABASE") === 0).join(",") + ")");
  }
  webpush.setVapidDetails(APP, data.public_key, data.private_key);
  return data.public_key as string;
}

async function userOf(req: Request) {
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return null;
  const { data } = await sb.auth.getUser(tok);
  return data && data.user ? data.user : null;
}

async function send(row: any, msg: any) {
  try { await webpush.sendNotification(row.sub, JSON.stringify(msg), { TTL: 600 }); return true; }
  catch (e: any) { if (e && (e.statusCode === 404 || e.statusCode === 410)) await sb.from("push_subs").delete().eq("endpoint", row.endpoint); return false; }
}

// local date + minute of day in the user's time zone
function localNow(tz: string) {
  const p: Record<string, string> = {};
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).forEach((x) => { p[x.type] = x.value; });
  const date = `${p.year}-${p.month}-${p.day}`;
  const dow = DOW[(new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7];
  return { date, dow, min: (+p.hour % 24) * 60 + +p.minute };
}
const mins = (t: string) => { const a = String(t || "").split(":"); return a.length < 2 ? -1 : +a[0] * 60 + +a[1]; };

async function rows(uid: string, coll: string, filter?: [string, string]) {
  let q = sb.from("docs").select("data").eq("user_id", uid).like("path", `data/users/${uid}/lifeos/${coll}/%`);
  if (filter) q = q.eq(filter[0], filter[1]);
  const { data, error } = await q.limit(1000);
  if (error) throw new Error("read " + coll + ": " + error.message); // e.g. missing grant on docs: fail loudly, not silently
  return (data || []).map((r: any) => r.data || {});
}

// everything that should ring for one user right now
async function dueFor(uid: string, tz: string) {
  const n = localNow(tz), out: { key: string; title: string; body: string; url: string }[] = [];
  const st = ((await rows(uid, "meta")).find((x: any) => x.id === "settings") || {}) as any;
  const P = Object.assign({ brief: true, morning: "08:00", events: true, lead: 15, tasks: true, classes: true, habits: true }, st.push || {});
  const at = (m: number) => m >= 0 && n.min >= m && n.min - m <= 10; // 10-min window covers a late cron run; push_sent stops repeats
  const events = await rows(uid, "events", ["data->>date", n.date]);
  const tasks = (await rows(uid, "tasks", ["data->>due", n.date])).filter((t: any) => t.status !== "Done");
  if (P.brief && at(mins(P.morning)) && (tasks.length || events.length)) {
    const parts = [] as string[];
    if (events.length) parts.push(events.map((e: any) => (e.time ? e.time + " " : "") + e.name).join(", "));
    if (tasks.length) parts.push(tasks.length + (tasks.length > 1 ? " tasks" : " task") + " due: " + tasks.slice(0, 3).map((t: any) => t.name).join(", ") + (tasks.length > 3 ? "…" : ""));
    out.push({ key: "brief", title: "Good morning ☀️", body: parts.join(" · "), url: APP + "#/plan/today" });
  }
  if (P.events) events.forEach((e: any) => { const m = mins(e.time); if (at(m - (+P.lead || 15))) out.push({ key: "ev:" + e.id, title: "📅 " + e.name, body: "At " + e.time + (e.place ? " · " + e.place : ""), url: APP + "#/plan/today" }); });
  if (P.tasks) tasks.forEach((t: any) => { if (t.time && at(mins(t.time))) out.push({ key: "tk:" + t.id + ":" + t.time, title: "🔔 " + t.name, body: t.cat ? t.cat + " · due today" : "Due today", url: APP + "#/plan/today" }); });
  if (P.classes) {
    const subs = await rows(uid, "subjects"), sn: Record<string, string> = {};
    subs.forEach((s: any) => { sn[s.id] = (s.icon ? s.icon + " " : "") + s.name; });
    (await rows(uid, "slots", ["data->>day", n.dow])).forEach((c: any) => { const m = mins(c.start); if (at(m - 10)) out.push({ key: "cl:" + c.id, title: "📚 " + (sn[c.subject] || "Class") + " at " + c.start, body: "Starts in 10 minutes" + (c.place ? " · " + c.place : ""), url: APP + "#/study/tt" }); });
  }
  if (P.habits) {
    const done = ((await rows(uid, "habitlog")).find((x: any) => x.id === n.date) || {}).done || {};
    (await rows(uid, "habits")).forEach((h: any) => { if (h.active === false || !h.remind || (h.days || []).indexOf(n.dow) < 0 || done[h.id]) return; if (at(mins(h.remind))) out.push({ key: "hb:" + h.id, title: (h.icon || "🌱") + " " + h.name, body: (h.whyDay || {})[n.dow] || h.why || "Time for your habit", url: APP + (/^#\//.test(h.link || "") ? h.link : "#/plan/today") }); });
  }
  return out.map((x) => ({ ...x, key: n.date + ":" + x.key }));
}

async function tick() {
  await vapid();
  const { data: subs } = await sb.from("push_subs").select("*");
  const byUser: Record<string, any[]> = {};
  (subs || []).forEach((r: any) => { (byUser[r.user_id] = byUser[r.user_id] || []).push(r); });
  let sent = 0;
  for (const uid of Object.keys(byUser)) {
    const list = await dueFor(uid, byUser[uid][0].tz || "Asia/Bangkok");
    for (const m of list) {
      const ins = await sb.from("push_sent").insert({ user_id: uid, key: m.key });
      if (ins.error) continue; // already sent
      for (const r of byUser[uid]) if (await send(r, m)) sent++;
    }
  }
  if (Math.random() < 0.02) await sb.from("push_sent").delete().lt("created_at", new Date(Date.now() - 3 * 864e5).toISOString());
  return sent;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let body: any = {};
  try { body = await req.json(); } catch (_) { /* empty */ }
  try {
    if (body.action === "tick") return json({ sent: await tick() });
    if (body.action === "key") return json({ key: await vapid() });
    const user = await userOf(req);
    if (!user) return json({ error: "Not signed in" }, 401);
    if (body.action === "subscribe") {
      if (!body.sub || !body.sub.endpoint) return json({ error: "No subscription" }, 400);
      await sb.from("push_subs").upsert({ endpoint: body.sub.endpoint, user_id: user.id, sub: body.sub, tz: body.tz || "Asia/Bangkok" }, { onConflict: "endpoint" });
      return json({ ok: true });
    }
    if (body.action === "unsubscribe") { await sb.from("push_subs").delete().eq("endpoint", body.endpoint || "").eq("user_id", user.id); return json({ ok: true }); }
    if (body.action === "test") {
      await vapid();
      const { data } = await sb.from("push_subs").select("*").eq("user_id", user.id);
      let ok = 0; for (const r of data || []) if (await send(r, { title: "Journey 2027 🌷", body: "Reminders are on. This is how they will look.", url: APP + "#/plan/today" })) ok++;
      return json({ sent: ok, devices: (data || []).length });
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) { return json({ error: String(e && (e as Error).message || e) }, 500); }
});
