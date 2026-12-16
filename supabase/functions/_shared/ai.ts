// Gemini (лише безкоштовний тариф) і все, що з ним пов'язано: скриншот / текст / голосове / сторінка книги → картки книг.
// Ключ — секрет GEMINI_API_KEY у Supabase; модель можна змінити секретом GEMINI_MODEL.
import { fromMegogo, mgBook, getHtml, htmlText, norm, dice, authorOk } from "./megogo.ts";
import { parseGoodreads, fromGoodreads } from "./goodreads.ts";
import { fromYakaboo } from "./yakaboo.ts";
import { pubCanon } from "./pub.ts";
type Row = Record<string, any>;

export class AiError extends Error {}

const GBASE = "https://generativelanguage.googleapis.com/v1beta/";
/** Назва моделі як її чекає адреса API: без «models/», лапок і пробілів (інакше «models/…» стає %2F і Google відповідає 404). */
export function cleanModel(m: string) {
  return String(m || "").trim().replace(/^["']|["']$/g, "").replace(/^\/?(v1(beta)?\/)?models\//, "").trim();
}
export function geminiModels() {
  const own = cleanModel(Deno.env.get("GEMINI_MODEL") || "");
  return [...new Set([own, "gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-3.8-flash"].filter(Boolean))];
}

/** Моделі, які цей ключ справді бачить (ListModels). Кеш на 6 год у межах однієї копії функції. */
let gmCache: { t: number; list: string[] } | null = null;
export async function geminiAvailable(key: string): Promise<{ status: number; list: string[]; err?: string }> {
  if (gmCache && Date.now() - gmCache.t < 6 * 3600e3) return { status: 200, list: gmCache.list };
  const list: string[] = [];
  let page = "", status = 0, err = "";
  for (let i = 0; i < 3; i++) {
    const r = await fetch(GBASE + "models?pageSize=1000" + (page ? "&pageToken=" + encodeURIComponent(page) : ""), { headers: { "x-goog-api-key": key } }).catch(() => null);
    if (!r) { status = 0; err = "мережа"; break; }
    status = r.status;
    const t = await r.text().catch(() => "");
    if (r.status !== 200) { err = t.slice(0, 200); break; }
    let j: Row = {};
    try { j = JSON.parse(t); } catch { /* */ }
    for (const m of j.models || []) if ((m.supportedGenerationMethods || []).includes("generateContent")) list.push(cleanModel(m.name));
    page = j.nextPageToken || "";
    if (!page) break;
  }
  if (status === 200) gmCache = { t: Date.now(), list };
  return { status, list, err };
}
/** Із доступних — текстові flash-моделі, найновіші першими (без tts / image / live / embedding). */
export function pickFlash(list: string[]) {
  const ver = (m: string) => { const x = m.match(/gemini-(\d+(?:\.\d+)?)/); return x ? +x[1] : 0; };
  return list.filter((m) => /^gemini-.*flash/.test(m) && !/tts|image|live|audio|embed|exp|thinking|computer|robotics/i.test(m))
    .sort((a, b) => (+/-latest$/.test(b) - +/-latest$/.test(a)) || ver(b) - ver(a) || (+/lite/.test(a) - +/lite/.test(b)) || +/preview/.test(a) - +/preview/.test(b));
}

/** Один запит до моделі. «fast» — без роздумів (у 5–10 разів швидше); якщо модель так не вміє (400), ще раз звичайно. */
async function geminiTry(m: string, key: string, mk: (think: boolean) => string, ms: number): Promise<{ ok?: any; err: string }> {
  let last = "";
  for (const think of [false, true]) {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), ms);
    const r = await fetch(GBASE + "models/" + encodeURIComponent(m) + ":generateContent", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: mk(think), signal: ctl.signal,
    }).catch((e) => (e?.name === "AbortError" ? "timeout" : null));
    if (r === "timeout" || !r) { clearTimeout(tm); return { err: r === "timeout" ? "0 задовго" : "0 мережа" }; }
    let body = "";
    try { body = await r.text(); } catch { clearTimeout(tm); return { err: "0 задовго" }; }
    clearTimeout(tm);
    if (r.status === 200) {
      let j: Row = {};
      try { j = JSON.parse(body); } catch { /* */ }
      const txt = ((j.candidates || [])[0]?.content?.parts || []).filter((p: Row) => !p.thought).map((p: Row) => p.text || "").join("").replace(/^```(?:json)?\s*|\s*```$/g, "");
      console.log("gemini ok", m, think ? "think" : "fast");
      return { ok: txt, err: "" };
    }
    last = r.status + " " + body.replace(/\s+/g, " ").slice(0, 200);
    if (r.status === 400 && !think && !/API key|API_KEY/i.test(body)) continue;
    break;
  }
  return { err: last };
}

/** Повертає розібраний JSON або null, якщо ключа немає. Моделі по черзі, якщо 404/429/500/503 чи модель задовго думає.
 * Якщо відомі назви дають 404 — питаємо Google, які моделі цей ключ бачить, і пробуємо їх.
 * Кожна модель має до perMs мс, усі разом — до totalMs (щоб «Читаю текст…» не висіло хвилинами).
 * Помилку для неї обираємо найзмістовнішу з усіх моделей (раніше показувалась лише остання, і 429 ховався за 404). */
export async function gemini(parts: Row[], prompt: string, opt: { perMs?: number; totalMs?: number } = {}): Promise<any> {
  const key = (Deno.env.get("GEMINI_API_KEY") || "").trim().replace(/^["']|["']$/g, "");
  if (!key) return null;
  const perMs = opt.perMs || 18000, totalMs = opt.totalMs || 55000, t0 = Date.now();
  const mk = (think: boolean) => JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }, ...parts] }],
    generationConfig: { temperature: 0, responseMimeType: "application/json", ...(think ? {} : { thinkingConfig: { thinkingBudget: 0 } }) } });
  const errs: string[] = [], tried = new Set<string>();
  const run = async (models: string[]): Promise<{ done?: boolean; val?: any }> => {
    for (const m of models) {
      if (tried.has(m)) continue;
      const left = totalMs - (Date.now() - t0);
      if (left < 4000) { errs.push("0 задовго"); return {}; }
      tried.add(m);
      const r = await geminiTry(m, key, mk, Math.min(perMs, left));
      if (r.ok !== undefined) {
        try { return { done: true, val: JSON.parse(r.ok) }; } catch { throw new AiError("Gemini відповів незрозуміло. Спробуй ще раз."); }
      }
      errs.push(r.err);
      console.log("gemini", m, r.err.slice(0, 160));
      if (!/^(0|404|429|500|503)/.test(r.err)) return {}; // ключ / запит — інші моделі не допоможуть
    }
    return {};
  };
  let res = await run(geminiModels());
  if (res.done) return res.val;
  if (errs.length && errs.every((e) => /^404/.test(e))) {
    const av = await geminiAvailable(key);
    console.log("gemini models available", av.status, av.list.length, pickFlash(av.list).slice(0, 6).join(", "), av.err || "");
    if (av.status !== 200) errs.push(av.status + " " + (av.err || ""));
    else if (!av.list.length) throw new AiError("Ключ Gemini не бачить жодної моделі. Створи новий ключ в aistudio.google.com і заміни секрет GEMINI_API_KEY у Supabase.");
    else { res = await run(pickFlash(av.list).slice(0, 3)); if (res.done) return res.val; }
  }
  throw new AiError(geminiErrText(errs));
}
/** Людський текст за списком помилок усіх моделей: спершу те, що можна виправити. */
export function geminiErrText(errs: string[]) {
  const has = (re: RegExp) => errs.some((e) => re.test(e));
  if (has(/^(400|401|403)/) && has(/API key|API_KEY|key not valid|permission|PERMISSION_DENIED|SERVICE_DISABLED/i)) return "Gemini не прийняв ключ. Перевір секрет GEMINI_API_KEY у Supabase.";
  if (has(/^400/) && has(/location is not supported|FAILED_PRECONDITION/i)) return "Gemini не працює з цього регіону. Напиши мені, перенесемо розпізнавання.";
  if (has(/^429/)) return "Ліміт Gemini на зараз вичерпано. Спробуй за хвилину або додай вручну.";
  if (has(/^(0 задовго|503|500)/)) return "Gemini зараз перевантажений і не відповідає. Спробуй за кілька хвилин або додай вручну.";
  if (errs.length && errs.every((e) => /^404/.test(e))) return "Gemini не знайшов жодної моделі (404). Перевір секрет GEMINI_MODEL у Supabase (краще видалити його) або додай вручну.";
  return "Gemini зараз не відповідає (код " + String(errs[errs.length - 1] || "").slice(0, 3).trim() + "). Можна додати вручну.";
}

/** Діагностика для власниці: що кожна модель відповідає на коротке «ok» і які моделі бачить ключ. Ключ не показується. */
export async function geminiCheck(): Promise<Row> {
  const raw = Deno.env.get("GEMINI_API_KEY") || "";
  const key = raw.trim().replace(/^["']|["']$/g, "");
  const ownRaw = Deno.env.get("GEMINI_MODEL") || "";
  const out: Row = { key: key ? { set: true, len: key.length, looksLikeAIStudio: /^AIza[0-9A-Za-z_-]{35}$/.test(key), hadSpaces: raw !== raw.trim() } : { set: false },
    GEMINI_MODEL: ownRaw ? { value: ownRaw, used: cleanModel(ownRaw) } : null, models: [] as Row[] };
  if (!key) return out;
  const av = await geminiAvailable(key);
  out.available = { status: av.status, count: av.list.length, flash: pickFlash(av.list).slice(0, 8), err: av.err || undefined };
  const mk = () => JSON.stringify({ contents: [{ role: "user", parts: [{ text: 'Відповідь JSON {"ok":true}' }] }], generationConfig: { responseMimeType: "application/json" } });
  for (const m of geminiModels()) {
    const t = Date.now(), r = await geminiTry(m, key, mk, 15000);
    out.models.push({ model: m, ok: r.ok !== undefined, ms: Date.now() - t, err: r.err ? r.err.slice(0, 160) : undefined });
  }
  return out;
}

/**
 * Без Gemini: сторінка книгарні, скопійована текстом (або таблиця характеристик зі сторінки за посиланням).
 * Рядки «Автор⇥Джолі Вайнс», «Автор: …» чи підпис і значення окремими рядками. Повертає одну картку або null.
 */
const LABELS: [string, RegExp][] = [
  ["author", /^(автор|автори|автор\(и\))$/], ["pub", /^(видавництво|видавець)$/], ["isbn", /^isbn$/], ["series", /^(серія|серія книг|цикл|серія книжок)$/],
  ["pages", /^(кількість сторінок|сторінок)$/], ["year", /^рік видання$/], ["orig", /^(оригінальна назва|назва оригіналу)$/], ["lang", /^мова$/],
  ["part", /^(номер у серії|том|книга в серії)$/], ["title", /^назва$/],
];
export function labelBook(text: string, title0 = ""): Row | null {
  // поле «＋» однорядкове: текст сторінки приходить злиплим — розбиваємо перед відомими підписами
  const SPLIT = /\s+(?=(?:Автор|Видавництво|Видавець|Перекладач|Рік видання|Мова|Кількість сторінок|Обкладинка|ISBN|Формат|Серія книг|Серія|Цикл|Тип|Наявність ілюстрацій|Перекладна|Код:|Читати уривок|Паперова книга|Електронна книга|В наявності|Очікується|Як замовити|Передзамовити|Доставка|Оплата|Оригінальна назва|Вага|Вік)(?=[\s:\t]|$))/g;
  text = String(text || "").replace(/\s+(?=\d[\d ]{0,6}\s*грн)/g, "\n").replace(SPLIT, "\n");
  const lines = String(text || "").split(/\n/).map((l) => l.replace(/\u00a0/g, " ").trim()).filter(Boolean);
  const f: Row = {};
  const known = (l: string) => { const k = l.toLowerCase().replace(/[:：]\s*$/, "").trim(); return LABELS.find(([, re]) => re.test(k)); };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    let m = l.match(/^([^\t:]{2,30})(?:\t+|:\s*)(.+)$/);
    let lab = m ? known(m[1]) : null, val = m ? m[2].trim() : "";
    if (!lab) { // «Автор Джолі Вайнс» (через пробіл)
      for (const L of LABELS) {
        const w = l.split(/\s+/);
        for (let n = Math.min(3, w.length - 1); n >= 1 && !lab; n--) if (L[1].test(w.slice(0, n).join(" ").toLowerCase())) { lab = L; val = w.slice(n).join(" "); }
        if (lab) break;
      }
    }
    if (!lab) { lab = known(l); val = lab && lines[i + 1] && !known(lines[i + 1]) ? lines[i + 1] : ""; if (lab && val) i++; }
    if (lab && val && !f[lab[0]]) f[lab[0]] = val;
  }
  const all = lines.join("\n");
  // назва: явна, або перший рядок, що повторюється / не схожий на службовий
  let title = String(title0 || f.title || "").trim();
  if (!title) {
    const cnt: Record<string, number> = {};
    for (const l of lines.slice(0, 15)) if (/[\p{L}]{3}/u.test(l) && !known(l) && !known((l.match(/^([^\t:]{2,30})(?:\t|:)/) || [])[1] || "") && !/грн|код:|isbn|%|наявн|очікуєт|замов/i.test(l) && l.length < 160) cnt[l] = (cnt[l] || 0) + 1;
    const c = Object.entries(cnt).sort((a, b) => b[1] - a[1] || 0);
    title = c.length ? (c[0][1] > 1 ? c[0][0] : Object.keys(cnt)[0]) : "";
  }
  if (!title || (!f.author && !f.isbn)) return null;
  const x: Row = { title, author: f.author || "", pub: f.pub ? pubCanon(f.pub) : "", isbn: String(f.isbn || "").replace(/[^0-9Xx]/g, ""), series: f.series || "", part: "", orig: f.orig || "" };
  // «Одержимість Аррана. Книга 1 (Лік тіл)» → назва, том, серія
  let m = x.title.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (m && (!x.series || norm(m[2]) === norm(x.series))) { x.title = m[1]; if (!x.series) x.series = m[2]; }
  m = x.title.match(/^(.*?)[.,]?\s*(?:книга|том|частина)\s*(\d+)\s*$/i);
  if (m) { x.title = m[1].trim(); x.part = m[2]; }
  if (f.part && /^\d+$/.test(f.part)) x.part = f.part;
  if (x.series && !x.part) { const pm = String(title0 || lines[0] || "").match(/(?:книга|том|частина)\s*(\d+)/i); if (pm) x.part = pm[1]; }
  const pages = String(f.pages || "").match(/\d+/); if (pages) x.pages = Number(pages[0]);
  // ціна: перша «714 грн» (кінцева, зі знижкою), не «від 0»
  const pr = all.match(/(?:^|\n)\s*(\d[\d\s]{0,6})\s*(?:грн|₴)/i); if (pr) x.price = Number(pr[1].replace(/\s/g, ""));
  const rel = all.match(/(?:очікується|вихід|дата виходу|вийде|надходження)[^\d\n]{0,15}(\d{1,2}[.\/]\d{1,2}[.\/]\d{2,4}|\d{1,2}[.\/]\d{4})/i);
  if (rel) x.release = parseRelease(rel[1]);
  if (/передзамов|очікується/i.test(all) && (!x.release || x.release > todayKyiv())) x.avail = "Передзамовлення";
  else if (/^в наявності$|^є в наявності$/im.test(all)) x.avail = "Є у продажу";
  x.from = "текст сторінки";
  return x;
}

export const AI_PROMPT = () =>
  "Ти допомагаєш вести облік книжок українською. На скриншоті(ах) або в тексті — анонс, сторінка книги чи список книг українського видавництва або книгарні. " +
  'Знайди КОЖНУ книгу і поверни JSON {"items":[{"title":"","author":"","series":"","part":"","total":"","pub":"","price":null,"release":"","avail":"","isbn":""}]}. ' +
  "title — назва книги українською без номера тому і без назви серії; author — автор українською, як на обкладинці (Ім'я Прізвище); series — назва циклу, якщо книга з серії; part — номер тому; " +
  "total — скільки всього томів у серії, якщо відомо; pub — видавництво; price — ціна в гривнях числом (якщо є знижка — кінцева ціна); " +
  "release — дата виходу у форматі YYYY-MM-DD або YYYY-MM, якщо вказана (поточний рік " + new Date().getFullYear() + "); " +
  'avail — одне з: "Передзамовлення", "Є у продажу", "Анонс" або ""; isbn — лише цифри. Чого не видно — залиш порожнім, нічого не вигадуй.';

/* ---------- приватність скриншотів замовлень ---------- */
const PRIV = /\+\s*3\s*8|\b380\d{9}\b|(?:^|\D)\(?0\d{2}\)?[\s-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}(?:\D|$)|[\w.+-]+@[\w-]+\.[\w.]+|отримувач|одержувач|адрес|відділен|поштомат|телефон|прізвище|піб\b|п\.і\.б|вулиц|вул\.|буд\.|кв\.|індекс|доставк|оплат|способ/i;
export const looksPrivate = (t: string) => String(t || "").split(/\n/).filter((l) => PRIV.test(l)).length >= 2 || /отримувач|одержувач|номер телефону|\+380/i.test(t);
export const redact = (t: string) => String(t || "").split(/\n/).filter((l) => !PRIV.test(l)).join("\n");

/* ---------- дати ---------- */
export const todayKyiv = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
const MONTHS = ["січ", "лют", "бер", "квіт", "трав", "черв", "лип", "серп", "вер", "жовт", "лист", "груд"];
/** «03.2027», «15.03.2027», «2027-03», «березень», «у березні 2027» → YYYY-MM-DD. */
export function parseRelease(t: string, today = todayKyiv()) {
  t = String(t || "").toLowerCase().trim();
  let m;
  if ((m = t.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/))) return `${m[1]}-${m[2].padStart(2, "0")}-${(m[3] || "1").padStart(2, "0")}`;
  if ((m = t.match(/^(?:(\d{1,2})[.\/])?(\d{1,2})[.\/](\d{2,4})$/))) { const y = m[3].length === 2 ? "20" + m[3] : m[3]; return `${y}-${m[2].padStart(2, "0")}-${(m[1] || "1").padStart(2, "0")}`; }
  for (let i = 0; i < 12; i++) {
    if (t.includes(MONTHS[i])) {
      const ym = t.match(/(20\d{2})/), mm = String(i + 1).padStart(2, "0");
      let yr = ym ? ym[1] : today.slice(0, 4);
      if (!ym && `${yr}-${mm}` < today.slice(0, 7)) yr = String(Number(yr) + 1);
      const dm = t.match(/^(\d{1,2})\s/);
      return `${yr}-${mm}-${(dm ? dm[1] : "1").padStart(2, "0")}`;
    }
  }
  return "";
}

export function isbnKey(v: unknown): string {
  let d = String(v ?? "").replace(/[^0-9Xx]/g, "").toUpperCase();
  if (d.length === 10) {
    const b = "978" + d.slice(0, 9);
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(b[i]) * (i % 2 ? 3 : 1);
    d = b + ((10 - (sum % 10)) % 10);
  }
  return /^\d{13}$/.test(d) ? d : "";
}

/** MEGOGO → поля картки сайту. */
export const mgItem = (y: Row) => ({ title: y.title, author: y.author, series: y.series || "", part: y.series_num ? String(y.series_num) : "", pub: y.publisher ? pubCanon(y.publisher) : "",
  price: y.price ?? null, release: y.release || "", avail: y.avail || "", isbn: y.isbn || "", orig: y.orig_title || "", src: y.url, cover: y.cover || "" });

/**
 * Доповнює картки: MEGOGO (серія, том, ISBN, дата), прив'язка до вашої серії (схожа назва, той самий автор),
 * статус «Анонс / Передзамовлення / Є у продажу» за датою, дублі (ISBN, потім назва + автор), чого бракує (need).
 * ctx: {books, wish} у форматі readAll сайту.
 */
export async function enrichItems(items: Row[], ctx: { books: Row[]; wish: Row[] }, budgetMs = 20000) {
  const t0 = Date.now(), today = todayKyiv();
  const lib = ctx.books || [], wish = ctx.wish || [];
  for (const x of items) {
    for (const k of ["title", "author", "series", "pub", "avail", "release", "orig"]) x[k] = String(x[k] ?? "").trim();
    x.isbn = String(x.isbn || "").replace(/\D/g, "");
    x.part = x.part == null ? "" : String(x.part).trim(); x.total = x.total == null ? "" : String(x.total).trim();
    if (x.pub) x.pub = pubCanon(x.pub);
    // «Власність Коннора. Книга 2 (Лік тіл)» → назва, серія, том
    { const m = x.title.match(/^(.*?)\s*\(([^()]{2,60})\)\s*$/); if (m && (!x.series || norm(m[2]) === norm(x.series)) && !/^\d/.test(m[2])) { x.title = m[1].trim(); if (!x.series) x.series = m[2].trim(); } }
    { const m = x.title.match(/^(.*?)[.,]?\s*(?:книга|том|частина)\s*(\d+)\s*$/i); if (m && m[1]) { x.title = m[1].trim(); if (!x.part) x.part = m[2]; } }
    if (/^\d{4}-\d{2}$/.test(x.release)) { x.release += "-01"; x.relMonth = true; } // день не відомий
    if (x.release && !/^\d{4}-\d{2}-\d{2}$/.test(x.release)) x.release = "";
    // 1. MEGOGO — якщо бракує даних
    if (x.title && !/MEGOGO/.test(x.from || "") && (!x.author || !x.isbn || !x.release || (x.series && !x.part) || !x.series) && items.length <= 6 && Date.now() - t0 < budgetMs) {
      try {
        const left = budgetMs - (Date.now() - t0);
        const y: Row | null = await Promise.race([fromMegogo(x.isbn, x.title, x.author, x.pub), new Promise<null>((r) => setTimeout(() => r(null), left))]);
        if (y && !y.pubMismatch && (!x.author || authorOk(x.author, y.author))) {
          const fill: Row = mgItem(y);
          for (const k of ["author", "series", "part", "isbn", "pub", "release", "avail", "orig", "cover"]) if (!x[k] && fill[k]) x[k] = String(fill[k]);
          if (!x.src) x.src = y.url;
          x.from = x.from ? x.from + " + MEGOGO" : "MEGOGO";
        } else if (y && y.pubMismatch && y.publisher) x.pubOther = { pub: pubCanon(y.publisher), from: "MEGOGO", url: y.url || "" };
      } catch { /* */ }
    }
    // 1б. Yakaboo — якщо після MEGOGO ще бракує ISBN, видавництва чи обкладинки (16.12.2026)
    const race = <T>(p: Promise<T>) => { const left = budgetMs - (Date.now() - t0); return Promise.race([p.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), Math.max(0, left)))]); };
    if (x.title && (!x.isbn || !x.pub || !x.cover) && items.length <= 6 && Date.now() - t0 < budgetMs - 1500) {
      const y: Row | null = await race(fromYakaboo(x.title, x.author, x.pub));
      if (y && !y.pubMismatch && (!x.author || authorOk(x.author, y.author))) {
        const fill: Row = { author: y.author || "", isbn: y.isbn || "", pub: y.publisher ? pubCanon(y.publisher) : "", cover: y.cover || "", avail: y.avail || "" };
        for (const k of Object.keys(fill)) if (!x[k] && fill[k]) x[k] = String(fill[k]);
        if (!x.src && y.url) x.src = y.url;
        x.from = x.from ? x.from + " + Yakaboo" : "Yakaboo";
      } else if (y && y.pubMismatch && y.publisher && !x.pubOther) x.pubOther = { pub: pubCanon(y.publisher), from: "Yakaboo", url: y.url || "" };
    }
    // 1в. обкладинка з Goodreads за ISBN
    if (x.isbn && !x.cover && items.length <= 6 && Date.now() - t0 < budgetMs - 1500) {
      const g: Row | null = await race(fromGoodreads(x.isbn));
      if (g?.cover) { x.cover = g.cover; x.coverFrom = "Goodreads"; }
    }
    // 2. номер тому з назви
    if (!x.part) { const pm = x.title.match(/(?:книга|том|частина|book)\s*(\d+)\b/i); if (pm && x.series) x.part = pm[1]; }
    // 3. ваша серія: той самий автор + схожа назва
    if (x.series && x.author) {
      let best: Row | null = null, sc = 0;
      for (const b of [...lib, ...wish]) {
        if (!b.series || b.series === "-" || !authorOk(x.author, b.author)) continue;
        const d = dice(b.series, x.series);
        if (d > sc) { sc = d; best = b; }
      }
      if (best && sc >= 0.6) {
        if (best.series !== x.series) x.serWas = x.series;
        x.series = best.series; x.serKnown = true;
        if (!x.total && best.total) x.total = String(best.total);
      }
    }
    // 4. статус за датою
    if (!x.avail && x.release) x.avail = x.release > today ? (x.price ? "Передзамовлення" : "Анонс") : (x.price ? "Є у продажу" : "");
    // 5. дублі
    const k = isbnKey(x.isbn);
    let dup: Row | null = null;
    const same = (b: Row) => norm(b.title) === norm(x.title) && (!x.author || authorOk(x.author, b.author));
    if (k) {
      const b = lib.find((b) => isbnKey(b.isbn) === k); if (b) dup = { kind: "library", row: b.row, title: b.title, status: b.avail || "", by: "ISBN" };
      if (!dup) { const w = wish.find((w) => isbnKey(w.isbn) === k); if (w) dup = { kind: "wish", row: w.row, title: w.title, status: w.status, by: "ISBN" }; }
    }
    if (!dup && x.title) {
      const b = lib.find(same); if (b) dup = { kind: "library", row: b.row, title: b.title, status: b.avail || "", by: "назва" };
      if (!dup) { const w = wish.find(same); if (w) dup = { kind: "wish", row: w.row, title: w.title, status: w.status, by: "назва" }; }
    }
    if (dup) x.dup = dup; else delete x.dup;
    // 6. чого бракує
    x.need = [];
    if (!x.author) x.need.push("author");
    if (x.series && !x.part) x.need.push("part");
    if (!x.release && ["Анонс", "Передзамовлення", ""].includes(x.avail)) x.need.push("release");
  }
  return items;
}

/** Gemini → картки. {nokey:true}, якщо ключа немає. */
export async function aiBooks(parts: Row[], ctx0: { books: Row[]; wish: Row[] } | Promise<{ books: Row[]; wish: Row[] }>, text = "") {
  // бібліотеку з бази тягнемо паралельно з Gemini; якщо база не віддала — без перевірки дублів
  const ctxP = Promise.resolve(ctx0).catch(() => ({ books: [] as Row[], wish: [] as Row[] }));
  // скопійована сторінка книгарні: розбираємо самі, за секунду, без Gemini
  const quick = text && !parts.some((p) => p.inline_data) ? labelBook(text) : null;
  if (quick && quick.author) { const items = [quick]; try { await enrichItems(items, await ctxP, 10000); } catch { /* */ } return { items }; }
  let res: any;
  try { res = await gemini(parts, AI_PROMPT()); } catch (e) {
    if (quick) { const items = [quick]; try { await enrichItems(items, await ctxP, 10000); } catch { /* */ } return { items }; }
    throw e;
  }
  if (!res) return { nokey: true, items: [] as Row[] };
  let items = res.items || res || [];
  if (!Array.isArray(items)) items = [];
  items = items.filter((x: Row) => x && x.title).slice(0, 30);
  try { await enrichItems(items, await ctxP, 12000); } catch { /* */ }
  return { items };
}

/** Дані книги зі сторінки за посиланням: MEGOGO і Goodreads — напряму, інші сайти — дані сторінки (+ Gemini, якщо є ключ). */
export async function bookFromUrl(url: string): Promise<Row[]> {
  url = String(url || "").trim().replace(/[)\].,;»]+$/, "");
  if (!/^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:[\/?#]|$)/i.test(url) || /\/\/(localhost|[\d.]+)(?:[:\/]|$)/i.test(url)) throw new AiError("Це не схоже на посилання на сторінку книги.");
  url = url.replace(/^http:/i, "https:").replace(/([?&])(utm_[^=&]+|fbclid|gclid)=[^&#]*/gi, "$1").replace(/[?&]+(#|$)/, "$1");
  const mg = url.match(/mbooks\.com\.ua\/book\/([^\/?#]+)/i);
  if (mg) {
    const y = await mgBook(mg[1]);
    if (!y) throw new AiError("MEGOGO не віддав сторінку книги. Спробуйте ще раз.");
    return [{ ...mgItem(y), from: "MEGOGO" }];
  }
  if (/goodreads\.com\/book\/show\//i.test(url)) {
    const r = await getHtml(url);
    if (r.code !== 200) throw new AiError("Goodreads зараз не відповідає. Спробуйте за хвилину.");
    const g = parseGoodreads(r.html, url);
    return g?.title ? [{ title: g.title, author: g.author || "", series: g.series || "", part: g.series_num ? String(g.series_num) : "", isbn: String(g.isbn || "").replace(/\D/g, ""),
      orig: g.orig_title || "", src: url.replace(/[?#].*$/, ""), cover: g.cover || "", from: "Goodreads" }] : [];
  }
  const res = await getHtml(url);
  if (res.code !== 200) throw new AiError(`Сайт не віддав сторінку (код ${res.code}). Надішліть скриншот замість посилання.`);
  const html = res.html;
  let ld: Row = {};
  const pick = (o: any): void => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach(pick);
    if (o["@graph"]) pick(o["@graph"]);
    const t = [].concat(o["@type"] || []).join(" ");
    if (!/Book|Product/i.test(t) || ld.title) return;
    const au = ([] as any[]).concat(o.author || o.brand || []).map((a) => (typeof a === "string" ? a : a?.name)).filter(Boolean);
    const of = ([] as any[]).concat(o.offers || [])[0] || {};
    let cover: any = ([] as any[]).concat(o.image || [])[0] || "";
    if (typeof cover === "object") cover = cover.url || "";
    ld = { title: htmlText(o.name || ""), author: /Book/i.test(t) ? au.join(", ") : "", isbn: String(o.isbn || o.gtin13 || o.gtin || "").replace(/\D/g, ""),
      price: of.price ? Number(String(of.price).replace(",", ".")) : null, cover,
      avail: /PreOrder/i.test(of.availability || "") ? "Передзамовлення" : /InStock/i.test(of.availability || "") ? "Є у продажу" : /OutOfStock|Discontinued/i.test(of.availability || "") ? "Немає у продажу" : "",
      pub: o.publisher ? pubCanon(typeof o.publisher === "string" ? o.publisher : o.publisher.name || "") : "" };
  };
  const re = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) { try { pick(JSON.parse(m[1])); } catch { /* */ } }
  const meta = (p: string) => { const x = html.match(new RegExp('<meta[^>]+(?:property|name)="' + p + '"[^>]+content="([^"]*)"', "i")) || html.match(new RegExp('<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="' + p + '"', "i")); return x ? htmlText(x[1]) : ""; };
  const ogt = meta("og:title") || htmlText((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "");
  const body = htmlText(html.replace(/<(script|style|noscript|svg|header|footer|nav)[\s\S]*?<\/\1>/gi, " ")).replace(/\s+/g, " ");
  // таблиця характеристик сторінки («Автор | Джолі Вайнс») — без Gemini
  const tab = htmlText(html.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ").replace(/<\/(td|th|dt)>/gi, " ¦ </$1>").replace(/<\/(tr|dd|li|p|div|h\d)>/gi, "\n</$1>"))
    .split("\n").map((l) => l.replace(/(\s*¦\s*)+/g, "\t").replace(/^\t+|\t+$/g, "")).join("\n");
  const quick = labelBook(tab, ld.title || (ogt ? ogt.split(/\s+[|–—]\s+/)[0] : ""));
  let out: Row | null = null;
  if (quick && quick.author && (quick.isbn || ld.isbn)) out = quick;
  else try {
    const ai = await gemini([{ text: "Сторінка книги з сайту " + url.split("/")[2] + ".\nЗаголовок: " + ogt + "\nОпис: " + meta("og:description") +
      (ld.title ? "\nДані сторінки: " + JSON.stringify(ld) : "") + "\nТекст сторінки:\n" + body.slice(0, 7000) }],
      AI_PROMPT() + " Це ОДНА книга — поверни лише її (головну книгу сторінки, не рекомендації).", { perMs: 20000, totalMs: 35000 });
    const it = ai && (ai.items || ai);
    if (Array.isArray(it) && it[0]?.title) out = it[0];
  } catch { /* */ }
  if (!out && quick) out = quick;
  if (!out && !ld.title) {
    if (!ogt) return [];
    out = { title: ogt.split(/\s+[|–—-]\s+/)[0] };
  }
  out = out || {};
  for (const k of ["title", "author", "isbn", "pub", "cover", "avail"]) if (ld[k] && (!out[k] || k === "isbn")) out[k] = ld[k];
  if (ld.price != null && !isNaN(ld.price)) out.price = ld.price;
  if (out.pub) out.pub = pubCanon(out.pub);
  out.src = url; out.from = url.split("/")[2].replace(/^www\./, "");
  return [out];
}
