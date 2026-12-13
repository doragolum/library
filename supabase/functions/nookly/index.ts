// Новий «Нуклі» (13.12.2026): лише нові таблиці — примірники (book_copies), продажі (sales), план читання (reading_plan), Book Battle (battle_picks).
// Книги, замовлення, полиці тощо новий сайт бере з функції api (lbV2*), як і v2. Цю функцію можна прибрати, не зачепивши нічого старого.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { whoIs, AuthError } from "../_shared/auth.ts";

type Row = Record<string, any>;
const raw = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
class UserError extends Error {}
const fail = (m: string): never => { throw new UserError(m); };
const s = (v: unknown) => String(v ?? "").trim();
const n = (v: unknown) => { const t = s(v).replace(",", "."); if (!t) return null; const x = Number(t); return isFinite(x) ? x : null; };
const chk = (r: any, what: string) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" }).format(new Date());

async function own(uid: number, bookId: number): Promise<Row> {
  const b = chk(await raw.from("books").select("id,title,author").eq("id", bookId).eq("owner_id", uid).maybeSingle(), "books");
  if (!b) fail("Книгу не знайдено.");
  return b;
}
async function log(uid: number, action: string, b: Row | null, details: string) {
  await raw.from("log").insert({ owner_id: uid, action, title: b?.title || "", author: b?.author || "", details, book_id: b?.id || null });
}

const ACT: Record<string, (uid: number, p: Row) => Promise<unknown>> = {
  async nkData(uid) {
    const [copies, sales, plan, battle] = await Promise.all([
      raw.from("book_copies").select("*").eq("owner_id", uid).order("id"),
      raw.from("sales").select("*").eq("owner_id", uid).order("id"),
      raw.from("reading_plan").select("book_id,month").eq("owner_id", uid),
      raw.from("battle_picks").select("year,kind,slot,book_id").eq("owner_id", uid),
    ]);
    return { copies: chk(copies, "copies"), sales: chk(sales, "sales"), plan: chk(plan, "plan"), battle: chk(battle, "battle") };
  },
  /** План: {book_id, month: 'РРРР-ММ' | null} */
  async nkPlan(uid, p) {
    const b = await own(uid, Number(p.book_id)); const m = s(p.month);
    if (m) {
      if (!/^\d{4}-\d{2}$/.test(m)) fail("Місяць має бути РРРР-ММ.");
      chk(await raw.from("reading_plan").upsert({ owner_id: uid, book_id: b.id, month: m }), "plan");
      await log(uid, "📅 План читання (Нуклі)", b, m);
    } else {
      chk(await raw.from("reading_plan").delete().eq("owner_id", uid).eq("book_id", b.id), "plan");
      await log(uid, "📅 Прибрано з плану (Нуклі)", b, "");
    }
    return { ok: true };
  },
  /** Book Battle: {year, kind, set: {slot: book_id|null}} */
  async nkBattle(uid, p) {
    const year = Math.round(Number(p.year)); const kind = s(p.kind);
    if (!(year > 2000) || !["best", "worst"].includes(kind)) fail("Невірний рік або вид.");
    for (const [slot, v] of Object.entries(p.set || {})) {
      if (!/^(m([1-9]|1[0-2])|q[1-4]|h[12]|y)$/.test(slot)) fail("Невірна клітинка.");
      if (v) {
        const b = await own(uid, Number(v));
        chk(await raw.from("battle_picks").upsert({ owner_id: uid, year, kind, slot, book_id: b.id, updated_at: new Date().toISOString() }), "battle");
        if (slot === "y") await log(uid, kind === "best" ? "🏆 Книга року (Нуклі)" : "🥀 Найгірша книга року (Нуклі)", b, String(year));
      } else chk(await raw.from("battle_picks").delete().eq("owner_id", uid).eq("year", year).eq("kind", kind).eq("slot", slot), "battle");
    }
    return { ok: true };
  },
  /** Примірник: {book_id, place_id?, note?, condition?, plan?} або {id, remove:true} */
  async nkCopy(uid, p) {
    if (p.id && p.remove) {
      const c = chk(await raw.from("book_copies").select("*").eq("id", Number(p.id)).eq("owner_id", uid).maybeSingle(), "copies");
      if (!c) fail("Примірник не знайдено.");
      chk(await raw.from("book_copies").delete().eq("id", c.id), "copies");
      await log(uid, "📕 Примірник прибрано (Нуклі)", await own(uid, c.book_id), s(c.note));
      return { ok: true };
    }
    const row: Row = { note: s(p.note) || null, condition: s(p.condition) || null, plan: s(p.plan) || null, place_id: n(p.place_id) };
    if (row.plan && !["keep", "sell", "parcel", "compare"].includes(row.plan)) fail("Невірний план.");
    if (p.id) {
      const r = chk(await raw.from("book_copies").update(row).eq("id", Number(p.id)).eq("owner_id", uid).select("*").maybeSingle(), "copies");
      if (!r) fail("Примірник не знайдено.");
      return r;
    }
    const b = await own(uid, Number(p.book_id));
    const r = chk(await raw.from("book_copies").insert({ ...row, owner_id: uid, book_id: b.id }).select("*").single(), "copies");
    await log(uid, "📕 Ще один примірник (Нуклі)", b, s(p.note));
    return r;
  },
  /** Продаж: {book_id?|series_id?, title, price?, condition?, status?} або {id, status:'sold', price} або {id, remove:true} */
  async nkSale(uid, p) {
    if (p.id) {
      const old = chk(await raw.from("sales").select("*").eq("id", Number(p.id)).eq("owner_id", uid).maybeSingle(), "sales");
      if (!old) fail("Запис не знайдено.");
      if (p.remove) { chk(await raw.from("sales").delete().eq("id", old.id), "sales"); await log(uid, "🏷️ Продаж скасовано (Нуклі)", null, old.title); return { ok: true }; }
      const upd: Row = {};
      if ("price" in p) upd.price = n(p.price);
      if ("condition" in p) upd.condition = s(p.condition) || null;
      if (p.status === "sold") { upd.status = "sold"; upd.sold_on = s(p.sold_on) || today(); }
      const r = chk(await raw.from("sales").update(upd).eq("id", old.id).select("*").single(), "sales");
      if (upd.status === "sold") await log(uid, "💶 Продано (Нуклі)", null, `${old.title}: ${r.price ?? "?"} ${r.currency}`);
      return r;
    }
    let b: Row | null = null;
    if (p.book_id) b = await own(uid, Number(p.book_id));
    let sid: number | null = null;
    if (p.series_id) { const x = chk(await raw.from("series").select("id").eq("id", Number(p.series_id)).eq("owner_id", uid).maybeSingle(), "series"); if (!x) fail("Серію не знайдено."); sid = x.id; }
    const title = s(p.title) || b?.title; if (!title) fail("Немає назви.");
    const sold = p.status === "sold";
    const row = { owner_id: uid, book_id: b?.id || null, series_id: sid, copy_id: n(p.copy_id), title, price: n(p.price), currency: s(p.currency) || "EUR",
      platform: s(p.platform) || "Vinted", condition: s(p.condition) || null, status: sold ? "sold" : "listed", sold_on: sold ? (s(p.sold_on) || today()) : null };
    const r = chk(await raw.from("sales").insert(row).select("*").single(), "sales");
    await log(uid, sold ? "💶 Продано (Нуклі)" : "🏷️ Виставлено на продаж (Нуклі)", b, `${title}${row.price != null ? `: ${row.price} ${row.currency}` : ""}`);
    return r;
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const reply = (o: unknown) => new Response(JSON.stringify(o), { headers: { ...CORS, "Content-Type": "application/json" } });
  try {
    const body = JSON.parse((await req.text()) || "{}");
    const fn = s(body.fn); if (!ACT[fn]) fail("Невідома дія.");
    const who = await whoIs(raw, body);
    return reply({ ok: true, data: await ACT[fn](who.uid, (Array.isArray(body.args) ? body.args[0] : body.p) || {}) });
  } catch (e) {
    const msg = e instanceof UserError || e instanceof AuthError ? e.message : "Помилка бази: " + String((e as Error)?.message ?? e);
    if (!(e instanceof UserError || e instanceof AuthError)) console.error(e);
    return reply({ ok: false, error: msg });
  }
});
