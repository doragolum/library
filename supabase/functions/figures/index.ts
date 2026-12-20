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
const STATUS = ["have", "want", "soon", "way"], KIND = ["funko", "toy"], BOX = ["yes", "no", "damaged"], FATE = ["keep", "toss", "undecided", "sell"];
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
  const u = await signed(rows.flatMap((f) => [f.photo, f.photo2, f.photo_box]));
  return rows.map((f) => ({ ...f, photo_url: f.photo ? u[f.photo] || null : null, photo2_url: f.photo2 ? u[f.photo2] || null : null, photo_box_url: f.photo_box ? u[f.photo_box] || null : null }));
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
  if ("box_fate" in p) { const b = s(p.box_fate); if (b && !FATE.includes(b)) fail("Невірне значення коробки."); r.box_fate = b || null; }
  if ("decision" in p) { const b = s(p.decision); if (b && !["keep", "sell", "think"].includes(b)) fail("Невірне рішення."); r.decision = b || null; }
  if ("sell_stage" in p) { const b = s(p.sell_stage); if (b && !["photo", "listed", "sold"].includes(b)) fail("Невірний етап продажу."); r.sell_stage = b || null; }
  if ("sell_price" in p) r.sell_price = n(p.sell_price);
  if ("sold_on" in p) r.sold_on = isoDate(p.sold_on);
  if ("collection" in p) r.collection = s(p.collection).slice(0, 60) || null;
  if ("place_id" in p) {
    const id = n(p.place_id);
    if (id) { const x = chk(await raw.from("places").select("id").eq("id", id).eq("owner_id", uid).maybeSingle(), "places"); if (!x) fail("Місце не знайдено."); }
    r.place_id = id;
  }
  if ("photo" in p) r.photo = s(p.photo) || null;
  if ("photo2" in p) r.photo2 = s(p.photo2) || null;
  if ("photo_box" in p) r.photo_box = s(p.photo_box) || null;
  for (const k of ["photo", "photo2", "photo_box"]) if (r[k] && !r[k].startsWith(uid + "/")) fail("Невірне фото.");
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

/* ---------- картинки: funko.com → Gemini ---------- */
const UA = { "User-Agent": "Mozilla/5.0 (compatible; Nookly/1.0; personal collection)", "Accept-Language": "en" };
const publicHttps = (u: string) => { try { const x = new URL(u); return x.protocol === "https:" && !/^(localhost|[\d.]+|\[.*\]|.*\.(local|internal|supabase\.co))$/i.test(x.hostname); } catch { return false; } };
async function fetchT(url: string, ms = 10000, init: RequestInit = {}): Promise<Response | null> {
  if (!publicHttps(url)) return null;
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { ...init, headers: { ...UA, ...(init.headers || {}) }, signal: c.signal, redirect: "follow" }); }
  catch { return null; } finally { clearTimeout(t); }
}
async function isImage(url: string) {
  const r = await fetchT(url, 8000, { headers: { Range: "bytes=0-1023" } });
  if (!r) return false;
  const ok = (r.ok || r.status === 206) && /^image\//.test(r.headers.get("content-type") || "");
  try { await r.body?.cancel(); } catch { /* */ }
  return ok;
}
const abs = (u: string, base: string) => { try { return new URL(u.replace(/&amp;/g, "&"), base).href; } catch { return ""; } };
/** og:image зі сторінки товару (без обходу захисту: якщо сайт не пускає — просто пропускаємо). */
async function ogImage(page: string): Promise<string> {
  const r = await fetchT(page, 10000, { headers: { Accept: "text/html" } });
  if (!r || !r.ok || !/html/.test(r.headers.get("content-type") || "")) return "";
  const h = (await r.text()).slice(0, 400000);
  const m = h.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i) || h.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image/i);
  return m ? abs(m[1], page) : "";
}
/** Пошук на funko.com: перші товари, назва яких схожа на шукану. */
async function funkoSearch(q: string, name: string): Promise<{ list: { img: string; page: string }[]; err?: string }> {
  const url = "https://funko.com/search/?q=" + encodeURIComponent(q);
  const r = await fetchT(url, 12000, { headers: { Accept: "text/html" } });
  if (!r) return { list: [], err: "не відповів" };
  if (!r.ok) return { list: [], err: "не пустив (" + r.status + ")" };
  const h = (await r.text()).slice(0, 1500000);
  const words = name.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2);
  const list: { img: string; page: string }[] = [];
  const tiles = h.split(/class="[^"]*product-tile/).slice(1, 25);
  for (const t of tiles) {
    const img = (t.match(/(?:data-src|src)=["'](https:\/\/[^"']*funko\.com\/[^"']*\/dw\/image\/[^"']+)/) || t.match(/(?:data-src|src)=["'](\/dw\/image\/[^"']+)/) || [])[1];
    const page = (t.match(/href=["']([^"']+\.html[^"']*)/) || [])[1] || "";
    const title = (t.match(/(?:title|alt|aria-label)=["']([^"']+)/) || [])[1] || "";
    if (!img) continue;
    const tl = (title + " " + page).toLowerCase();
    const hit = words.filter((w) => tl.includes(w)).length;
    if (words.length && hit < Math.min(2, words.length)) continue;
    list.push({ img: abs(img, url), page: page ? abs(page, url) : "" });
    if (list.length >= 3) break;
  }
  return { list, err: list.length ? undefined : "нічого схожого" };
}
const PICS_PROMPT = `Знайди сторінки, де є фото цієї фігурки (бажано офіційна сторінка товару на funko.com, далі великі магазини чи каталоги колекціонерів).
Поверни JSON {"pages":["до 4 повних адрес сторінок https://…"],"images":["до 4 прямих адрес картинок https://…, лише якщо точно знаєш"]}.
Лише адреси, які ти справді знаєш; не вигадуй. Якщо не знаєш — порожні списки.`;

const ACT: Record<string, (who: Who, p: Row) => Promise<unknown>> = {
  async figData(who) {
    const [f, sr] = await Promise.all([
      raw.from("figures").select("*").eq("owner_id", who.uid).order("id"),
      raw.from("figure_series").select("*").eq("owner_id", who.uid).order("name"),
    ]);
    return { figures: await withUrls(chk(f, "figures")), series: chk(sr, "series") };
  },
  async figSummary(who) {
    const L = chk(await raw.from("figures").select("status,sell_stage,sold_on").eq("owner_id", who.uid), "figures") as Row[];
    const c = (k: string) => L.filter((x) => x.status === k && (k !== "have" || (x.sell_stage !== "sold" && !x.sold_on))).length;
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
  /** Картинки фігурки: спершу сторінка funko.com, далі адреси, які підкаже Gemini. Кожну адресу перевіряємо
   * (справді картинка, не більша за 6 МБ). Нічого не зберігає: вона вибирає, тоді figPicSave. */
  async figPics(who, p) {
    const f = p.id ? await own(who.uid, Number(p.id)) : null;
    const name = s(p.name || f?.name), num = s(p.number || f?.number), fr = s(p.franchise || f?.franchise);
    if (!name) fail("Немає назви.");
    const out: Row[] = [], seen = new Set<string>(), notes: string[] = [];
    const add = async (url: string, src: string, page = "") => {
      if (out.length >= 3 || !/^https:\/\//.test(url) || seen.has(url)) return;
      seen.add(url);
      if (await isImage(url)) out.push({ url, src, page });
    };
    const q = [name, num && !name.includes(num) ? num : ""].filter(Boolean).join(" ");
    const fk = await funkoSearch(q, name);
    if (fk.err) notes.push("funko.com: " + fk.err);
    for (const x of fk.list) await add(x.img, "funko.com", x.page);
    if (out.length < 3) {
      if (who.role !== "owner") await aiQuota(who.uid);
      let j: Row | null = null;
      try {
        j = await gemini([{ text: `Фігурка: ${name}${num ? ", номер " + num : ""}${fr ? ", франшиза " + fr : ""}.` }], PICS_PROMPT, { totalMs: 30000 });
      } catch (e) { notes.push("Gemini: " + (e as Error).message); }
      for (const u of (Array.isArray(j?.pages) ? j!.pages : []).slice(0, 4)) {
        if (out.length >= 3) break;
        const pg = s(u); if (!/^https:\/\//.test(pg)) continue;
        const img = await ogImage(pg);
        if (img) await add(img, "Gemini", pg);
      }
      for (const u of (Array.isArray(j?.images) ? j!.images : []).slice(0, 4)) await add(s(u), "Gemini");
    }
    return { pics: out, notes };
  },
  /** Вибрана картинка → приватна папка й поле photo (фігурка) або photo_box (коробка). */
  async figPicSave(who, p) {
    const f = await own(who.uid, Number(p.id));
    const url = s(p.url); if (!/^https:\/\//.test(url)) fail("Невірна адреса.");
    const r = await fetchT(url, 15000);
    const ct = r?.headers.get("content-type") || "";
    if (!r || !r.ok || !/^image\//.test(ct)) fail("Картинку не вдалося завантажити.");
    const bin = new Uint8Array(await r!.arrayBuffer());
    if (bin.length > 6 * 1024 * 1024) fail("Картинка завелика.");
    const ext = /png/.test(ct) ? "png" : /webp/.test(ct) ? "webp" : "jpg";
    const path = `${who.uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const up = await raw.storage.from(BUCKET).upload(path, bin, { contentType: ct.split(";")[0], upsert: false });
    if (up.error) fail("Не вдалося зберегти: " + up.error.message);
    const field = p.box ? "photo_box" : "photo";
    const row = chk(await raw.from("figures").update({ [field]: path, updated_at: new Date().toISOString() }).eq("id", f.id).select("*").single(), "figures");
    await log(who.uid, "🧸 Фігурку змінено", row, `${field}: ${f[field] ?? "—"} → ${path} (з ${s(p.src) || "інтернету"}: ${url.slice(0, 300)})`);
    return (await withUrls([row]))[0];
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
