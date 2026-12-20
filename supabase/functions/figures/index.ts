// «Фанко» у Нуклі (20.12.2026): фігурки Funko Pop та інші іграшки. Лише нові таблиці figures і figure_series,
// приватна папка figures для фото. Книжок і наявних таблиць не торкається; функцію можна прибрати, нічого не зачепивши.
// Доступ той самий, що в api / nookly: особистий ключ ?k=, сесія після входу або підпис Телеграму (_shared/auth.ts).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { whoIs, AuthError, type Who } from "../_shared/auth.ts";
import { gemini, AiError, todayKyiv, looksPrivate } from "../_shared/ai.ts";

type Row = Record<string, any>;
const raw = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
class UserError extends Error {}
const fail = (m: string): never => { throw new UserError(m); };
const s = (v: unknown) => String(v ?? "").trim();
const n = (v: unknown) => { const t = s(v).replace(",", ".").replace(/[^\d.]/g, ""); if (!t) return null; const x = Number(t); return isFinite(x) ? x : null; };
const chk = (r: any, what: string) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };
const BUCKET = "figures";
const STATUS = ["have", "want", "soon", "way"], KIND = ["funko", "toy"], BOX = ["yes", "no", "damaged"];
const ST_UA: Record<string, string> = { have: "є", want: "хочу", soon: "скоро", way: "в дорозі" };
const FRIEND_DAY_LIMIT = 3; // як в ai: безкоштовний Gemini спільний

async function log(uid: number, action: string, f: Row | null, details: string) {
  await raw.from("log").insert({ owner_id: uid, action, title: f?.name || "", author: f?.franchise || "", details });
}
const isoDate = (v: unknown) => { const t = s(v); return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null; };

async function signed(paths: string[]): Promise<Record<string, string>> {
  const L = [...new Set(paths.filter(Boolean))];
  if (!L.length) return {};
  const r = await raw.storage.from(BUCKET).createSignedUrls(L, 7 * 24 * 3600);
  const out: Record<string, string> = {};
  for (const x of r.data || []) if (x.path && x.signedUrl) out[x.path] = x.signedUrl;
  return out;
}
async function withUrls(rows: Row[]) {
  const u = await signed(rows.flatMap((f) => [f.photo, f.photo2]));
  return rows.map((f) => ({ ...f, photo_url: f.photo ? u[f.photo] || null : null, photo2_url: f.photo2 ? u[f.photo2] || null : null }));
}
async function own(uid: number, id: number): Promise<Row> {
  const f = chk(await raw.from("figures").select("*").eq("id", id).eq("owner_id", uid).maybeSingle(), "figures");
  if (!f) fail("Фігурку не знайдено.");
  return f;
}
/** Серія за назвою: знаходить свою або створює нову (лише якщо назва непорожня). */
async function seriesId(uid: number, name: string, franchise: string | null): Promise<number | null> {
  if (!name) return null;
  const L = chk(await raw.from("figure_series").select("id,name").eq("owner_id", uid), "series") as Row[];
  const k = name.toLowerCase().replace(/\s+/g, " ");
  const hit = L.find((x) => String(x.name).toLowerCase().replace(/\s+/g, " ") === k);
  if (hit) return hit.id;
  const r = chk(await raw.from("figure_series").insert({ owner_id: uid, name, franchise }).select("id").single(), "series");
  return r.id;
}
/** Поля з картки → рядок таблиці. Лише те, що прийшло (щоб «Змінити» не стирало решту). */
async function toRow(uid: number, p: Row): Promise<Row> {
  const r: Row = {};
  const txt = (k: string, src = k) => { if (src in p) r[k] = s(p[src]) || null; };
  if ("kind" in p) { if (!KIND.includes(s(p.kind))) fail("Невірний вид."); r.kind = s(p.kind); }
  if ("status" in p) { if (!STATUS.includes(s(p.status))) fail("Невірний статус."); r.status = s(p.status); }
  if ("name" in p) { r.name = s(p.name); if (!r.name) fail("Впиши назву."); }
  txt("number"); txt("franchise"); txt("exclusive"); txt("variant"); txt("release_note"); txt("shop"); txt("shelf_note"); txt("ttn"); txt("note"); txt("source");
  if (r.number) r.number = r.number.replace(/^#/, "");
  if ("release_date" in p) r.release_date = isoDate(p.release_date);
  if ("bought_on" in p) r.bought_on = isoDate(p.bought_on);
  if ("price" in p) r.price = n(p.price);
  if ("currency" in p) r.currency = s(p.currency).toUpperCase().slice(0, 3) || "EUR";
  if ("box" in p) { const b = s(p.box); if (b && !BOX.includes(b)) fail("Невірне значення коробки."); r.box = b || null; }
  if ("place_id" in p) {
    const id = n(p.place_id);
    if (id) { const x = chk(await raw.from("places").select("id").eq("id", id).eq("owner_id", uid).maybeSingle(), "places"); if (!x) fail("Місце не знайдено."); }
    r.place_id = id;
  }
  if ("photo" in p) r.photo = s(p.photo) || null;
  if ("photo2" in p) r.photo2 = s(p.photo2) || null;
  for (const k of ["photo", "photo2"]) if (r[k] && !r[k].startsWith(uid + "/")) fail("Невірне фото.");
  if ("series" in p) r.series_id = await seriesId(uid, s(p.series), r.franchise ?? (s(p.franchise) || null));
  else if ("series_id" in p) {
    const id = n(p.series_id);
    if (id) { const x = chk(await raw.from("figure_series").select("id").eq("id", id).eq("owner_id", uid).maybeSingle(), "series"); if (!x) fail("Серію не знайдено."); }
    r.series_id = id;
  }
  return r;
}
const short = (f: Row) => [f.number ? "#" + f.number : "", ST_UA[f.status] || f.status, f.franchise || ""].filter(Boolean).join(", ");

/* ---------- розпізнавання: фото коробки / голос / текст → пропозиції (нічого не зберігає) ---------- */
const FIG_PROMPT = () => `Ти допомагаєш вести колекцію фігурок Funko Pop та інших іграшок. Сьогодні ${todayKyiv()}.
На вході фото коробки (або кількох) і/або текст чи розшифровка голосу українською.
Знайди кожну фігурку чи іграшку і поверни JSON:
{"items":[{"kind":"funko"|"toy","name":"","number":"","franchise":"","series":"","exclusive":"","variant":"","release_date":"РРРР-ММ-ДД або порожньо","release_note":"","price":null,"currency":"","status":"have"|"want"|"soon"|"","seen":["поля, які ти прочитала з фото чи почула в тексті"]}]}
Правила:
- name: як назвала людина; якщо лише фото — назва з коробки. number: номер Funko з коробки (лише цифри або SE).
- franchise: «Harry Potter», «Disney», «Marvel» тощо; series: лінійка на коробці, якщо є (напр. «Harry Potter», «Fantastic Beasts»).
- exclusive: магазин з наліпки ексклюзиву («Funko Shop», «Amazon», «Hot Topic»…), інакше порожньо. variant: chase / flocked / glow / metallic / diamond, якщо видно.
- status: «є / маю / купила» → have, «хочу» → want, «вийде / анонс / передзамовлення» → soon, інакше порожньо.
- kind: toy для іграшок, що не Funko.
- seen: перелічи лише ті поля, що справді видно на фото чи сказано в тексті. Усе, що ти додаєш із власних знань, НЕ став у seen. Не вигадуй ціну й дату виходу.
- Не переписуй адреси, телефони, імена людей.`;

async function aiQuota(uid: number) {
  const d = todayKyiv();
  const r = (await raw.from("ai_usage").select("n").eq("user_id", uid).eq("day", d).maybeSingle()).data;
  if ((r?.n || 0) >= FRIEND_DAY_LIMIT) fail(`На сьогодні розпізнавання вичерпано (${FRIEND_DAY_LIMIT} на день). Можна додати вручну.`);
  await raw.from("ai_usage").upsert({ user_id: uid, day: d, n: (r?.n || 0) + 1 });
}
const FIELDS = ["kind", "name", "number", "franchise", "series", "exclusive", "variant", "release_date", "release_note", "price", "currency", "status"];
function cleanItem(x: Row): Row | null {
  if (!x || !s(x.name)) return null;
  const o: Row = {};
  for (const k of FIELDS) o[k] = x[k] ?? "";
  o.kind = KIND.includes(s(o.kind)) ? s(o.kind) : "funko";
  o.status = STATUS.includes(s(o.status)) ? s(o.status) : "";
  o.number = s(o.number).replace(/^#/, "");
  o.release_date = isoDate(o.release_date) || "";
  o.price = n(o.price);
  o.seen = (Array.isArray(x.seen) ? x.seen : []).map(s).filter((k: string) => FIELDS.includes(k));
  for (const k of Object.keys(o)) if (typeof o[k] === "string" && looksPrivate(o[k])) o[k] = "";
  return o;
}

const ACT: Record<string, (who: Who, p: Row) => Promise<unknown>> = {
  async figData(who) {
    const [f, sr] = await Promise.all([
      raw.from("figures").select("*").eq("owner_id", who.uid).order("id"),
      raw.from("figure_series").select("*").eq("owner_id", who.uid).order("name"),
    ]);
    return { figures: await withUrls(chk(f, "figures")), series: chk(sr, "series") };
  },
  async figSummary(who) {
    const L = chk(await raw.from("figures").select("status").eq("owner_id", who.uid), "figures") as Row[];
    const c = (k: string) => L.filter((x) => x.status === k).length;
    return { have: c("have"), want: c("want"), soon: c("soon") };
  },
  /** Нова фігурка ({...поля}) або зміна ({id, ...поля}). */
  async figSave(who, p) {
    const row = await toRow(who.uid, p);
    if (p.id) {
      const old = await own(who.uid, Number(p.id));
      if (!Object.keys(row).length) return (await withUrls([old]))[0];
      row.updated_at = new Date().toISOString();
      const r = chk(await raw.from("figures").update(row).eq("id", old.id).select("*").single(), "figures");
      const ch = Object.keys(row).filter((k) => k !== "updated_at" && String(old[k] ?? "") !== String(r[k] ?? ""));
      if (ch.length) await log(who.uid, "🧸 Фігурку змінено", r, ch.map((k) => `${k}: ${old[k] ?? "—"} → ${r[k] ?? "—"}`).join("; ").slice(0, 900));
      return (await withUrls([r]))[0];
    }
    if (!row.name) fail("Впиши назву.");
    const r = chk(await raw.from("figures").insert({ ...row, owner_id: who.uid }).select("*").single(), "figures");
    await log(who.uid, "🧸 Нова фігурка", r, short(r));
    return (await withUrls([r]))[0];
  },
  /** Кілька нових фігурок одразу (після «Перевір»). Нічого не зберігається без її натиску «Додати». */
  async figSaveMany(who, p) {
    const L = (Array.isArray(p.items) ? p.items : []).slice(0, 30);
    if (!L.length) fail("Немає що зберегти.");
    const out: Row[] = [];
    for (const x of L) {
      const row = await toRow(who.uid, x);
      if (!row.name) fail("Впиши назву для кожної фігурки.");
      const r = chk(await raw.from("figures").insert({ ...row, owner_id: who.uid }).select("*").single(), "figures");
      await log(who.uid, "🧸 Нова фігурка", r, short(r) + (row.source ? ` (${row.source})` : ""));
      out.push(r);
    }
    return { figures: await withUrls(out) };
  },
  /** Прибрати фігурку: лише після підтвердження на сайті; знімок рядка лишається в журналі. */
  async figDelete(who, p) {
    const f = await own(who.uid, Number(p.id));
    chk(await raw.from("figures").delete().eq("id", f.id), "figures");
    await log(who.uid, "🗑️ Фігурку прибрано", f, JSON.stringify(f).slice(0, 1500));
    return { ok: true };
  },
  /** Фото → приватна папка figures/<uid>/… Повертає шлях і тимчасове посилання. */
  async figPhoto(who, p) {
    if (!p.data) fail("Немає фото.");
    const bin = Uint8Array.from(atob(String(p.data)), (c) => c.charCodeAt(0));
    if (bin.length > 6 * 1024 * 1024) fail("Фото завелике.");
    const path = `${who.uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const up = await raw.storage.from(BUCKET).upload(path, bin, { contentType: "image/jpeg", upsert: false });
    if (up.error) fail("Не вдалося зберегти фото: " + up.error.message);
    return { path, url: (await signed([path]))[path] || null };
  },
  /** Розпізнати: {images?: [base64], text?} → {items} (лише пропозиції). */
  async figAi(who, p) {
    const parts: Row[] = [];
    for (const b64 of (p.images || []).slice(0, 4)) parts.push({ inline_data: { mime_type: "image/jpeg", data: String(b64) } });
    if (p.text) parts.push({ text: "Текст від користувачки:\n" + String(p.text).slice(0, 4000) });
    if (!parts.length) fail("Немає фото чи тексту.");
    if (who.role !== "owner") await aiQuota(who.uid);
    let j: Row | null = null;
    try { j = await gemini(parts, FIG_PROMPT(), { totalMs: 50000 }); } catch (e) { if (e instanceof AiError) fail(e.message); throw e; }
    if (!j) fail("Розпізнавання зараз не налаштоване. Можна додати вручну.");
    const items = (Array.isArray(j.items) ? j.items : []).map(cleanItem).filter(Boolean);
    return { items, from: "Gemini" };
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const reply = (o: unknown) => new Response(JSON.stringify(o), { headers: { ...CORS, "Content-Type": "application/json" } });
  try {
    const body = JSON.parse((await req.text()) || "{}");
    const fn = s(body.fn); if (!ACT[fn]) fail("Невідома дія.");
    const who = await whoIs(raw, body);
    return reply({ ok: true, data: await ACT[fn](who, (Array.isArray(body.args) ? body.args[0] : body.p) || {}) });
  } catch (e) {
    const msg = e instanceof UserError || e instanceof AuthError ? e.message : "Помилка бази: " + String((e as Error)?.message ?? e);
    if (!(e instanceof UserError || e instanceof AuthError)) console.error(e);
    return reply({ ok: false, error: msg });
  }
});
