// «Чого бракує» (06.12.2026): проходить по книгах (бібліотека, бажанки, у дорозі) з пропусками
// і складає ПРОПОЗИЦІЇ в таблицю fill_proposals. У books нічого не пише: записує лише api (lbFillDecide)
// після її «так». Джерела: каталог за ISBN, знахідки wish_found, MEGOGO Books, Goodreads, Yakaboo.
// Жанр — з її ж книг: та сама серія → той самий автор → рубрики MEGOGO, навчені на її бібліотеці.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { fromMegogo, authorOk, norm } from "../_shared/megogo.ts";
import { fromGoodreads } from "../_shared/goodreads.ts";
import { fromYakaboo } from "../_shared/yakaboo.ts";
import { samePub } from "../_shared/pub.ts";
import { wishKey } from "../_shared/wishfill.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
type Row = Record<string, any>;
const chk = <T>(r: { data: T; error: any }, what: string): T => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };
const ACTIVE = ["wish", "ordered", "ttn", "shipped", "delivered", "library"];
const LIBLIKE = ["library", "sold", "gifted"];
const isbn13 = (v: unknown) => { const d = String(v ?? "").replace(/[^0-9Xx]/g, ""); return d.length === 13 || d.length === 10 ? d : null; };
const empty = (v: unknown) => v == null || String(v).trim() === "";
// рубрики, що нічого не кажуть про жанр
const GENERIC = /художня література|подарунков|ілюстрованим зрізом|іноземними мовами|сучасна проза|^fiction$|audiobook|ebooks|екранізов|young adult|new adult|книги для дітей|для підлітків|бестселер|новинки/i;

/** Модель жанрів з її бібліотеки: серія, автор, рубрики. */
function genreModel(lib: Row[], cat: Map<string, Row>) {
  const bySeries = new Map<number, Record<string, number>>(), byAuthor = new Map<string, Record<string, number>>();
  const byCat = new Map<string, Record<string, number>>();
  const inc = (m: Map<any, Record<string, number>>, k: any, g: string) => { const o = m.get(k) || {}; o[g] = (o[g] || 0) + 1; m.set(k, o); };
  for (const b of lib) {
    if (!b.genre) continue;
    if (b.series_id) inc(bySeries, b.series_id, b.genre);
    for (const a of String(b.author || "").split(/,\s*/)) if (a.trim()) inc(byAuthor, norm(a), b.genre);
    const c = b.isbn ? cat.get(b.isbn) : null;
    for (const r of (c?.genres || []) as string[]) if (!GENERIC.test(r)) inc(byCat, r.toLowerCase(), b.genre);
  }
  const top = (o?: Record<string, number>) => {
    if (!o) return null;
    const e = Object.entries(o).sort((a, b) => b[1] - a[1]);
    const n = e.reduce((s, x) => s + x[1], 0);
    return { g: e[0][0], k: e[0][1], n, share: e[0][1] / n };
  };
  return (b: Row, rubrics: string[]): Row | null => {
    if (b.series_id) {
      const t = top(bySeries.get(b.series_id));
      if (t && t.share >= 0.6) return { value: t.g, sure: t.share === 1, note: `так позначені твої книги цієї серії (${t.k} з ${t.n})`, source: "твої книги серії" };
    }
    for (const a of String(b.author || "").split(/,\s*/)) {
      const t = top(byAuthor.get(norm(a)));
      if (t && t.n >= 2 && t.share >= 0.6) return { value: t.g, sure: t.share >= 0.8 && t.n >= 3, note: `так позначені твої книги цього автора (${t.k} з ${t.n})`, source: "твої книги автора" };
    }
    const score: Record<string, number> = {};
    const used: string[] = [];
    for (const r of rubrics) {
      if (GENERIC.test(r)) continue;
      const o = byCat.get(r.toLowerCase());
      if (!o) continue;
      const n = Object.values(o).reduce((s, x) => s + x, 0);
      if (n < 2) continue;
      used.push(r);
      for (const [g, k] of Object.entries(o)) score[g] = (score[g] || 0) + k / n;
    }
    const e = Object.entries(score).sort((a, b) => b[1] - a[1]);
    if (!e.length) return null;
    return { value: e[0][0], sure: false, note: `за рубриками MEGOGO: ${used.slice(0, 3).join(", ")}`, source: "рубрики MEGOGO" };
  };
}


/* ---------- перевірка вже заповненого (06.12): жанр і опис ---------- */
const PROMO = /(купи|купуй|замовля|замовит|замовте|доставк|megogo|yakaboo|ціна|в наявності|у наявності|оформ\S* замовлення|кошик|інтернет-магазин|у нас на сайті|на нашому сайті)/i;
const CYR = /[а-яіїєґ]/i;
/** Прибирає з опису рекламні речення книгарні. */
function cleanDesc(d: string) {
  return String(d || "").split(/\n/).map((line) => line.split(/(?<=[.!?…])[ \t]+/).filter((x) => !PROMO.test(x)).join(" ").trim())
    .filter(Boolean).join("\n").trim();
}
async function checkOne(b: Row, ctx: Row) {
  const props: Row[] = [];
  const P = (field: string, oldV: unknown, newV: unknown, f: Row, sure: boolean, note: string) =>
    props.push({ owner_id: b.owner_id ?? 1, book_id: b.id, field, old_value: String(oldV ?? ""), new_value: String(newV ?? ""), source: f.source || null, url: f.url || null, sure, note });
  // жанр
  if (b.genre) {
    const alt = ctx.genreCheck(b);
    if (alt) P("genre", b.genre, alt.value, { source: alt.source }, false, alt.note);
  }
  // опис
  const c = b.isbn ? ctx.cat.get(b.isbn) : null;
  const d = String(c?.description || "").trim();
  if (d) {
    const ukr = !b.lang || /укр/i.test(b.lang);
    const foreign = ukr && !CYR.test(d);
    const weird = /[؀-ۿ֐-׿一-鿿]/.test(d);
    const short = d.length < 120;
    if (foreign || weird || short) {
      const mg = await fromMegogo(b.isbn || "", b.title, b.author, b.publisher || "").catch(() => null);
      const nd = mg?.description ? cleanDesc(mg.description) : "";
      const why = weird ? "опис іншою мовою (не та книга)" : foreign ? "опис англійською, а книга українською" : "опис надто короткий";
      if (nd && nd !== d && (!ukr || CYR.test(nd)) && nd.length >= 120) P("description", d, nd, mg!, mg!.match === "isbn", why + (mg!.match === "isbn" ? "" : ` · знайдено за назвою: «${mg!.title}»`));
      else if (weird || d.length < 60) P("description", d, "", { source: "перевірка" }, false, why + ": кращого опису не знайшла, можна прибрати");
    } else if (PROMO.test(d)) {
      const nd = cleanDesc(d);
      const cut = d.split(/\n/).flatMap((l) => l.split(/(?<=[.!?…])[ \t]+/)).filter((x) => PROMO.test(x));
      const strong = cut.every((x) => /(megogo|yakaboo|купу?й|купи|замовля|замовит|доставк|сайт|кошик|магазин)/i.test(x));
      if (nd.length >= 100 && nd !== d) P("description", d, nd, { source: "без реклами книгарні" }, strong, strong ? "прибрано рекламу: «" + cut.join(" ").slice(0, 140) + (cut.join(" ").length > 140 ? "…" : "") + "»" : "прибрано речення, глянь, чи це справді реклама: «" + cut.join(" ").slice(0, 160) + "»");
    }
  }
  if (props.length) chk(await db.from("fill_proposals").upsert(props, { onConflict: "book_id,field,nv_hash", ignoreDuplicates: true }), "fill_proposals");
  chk(await db.from("fill_scanned").upsert({ book_id: b.id, checked_at: new Date().toISOString() }, { onConflict: "book_id" }), "fill_scanned");
  return { id: b.id, title: b.title, props: props.map((p) => p.field) };
}


/** Перевірка наявного жанру: інші книги серії або рубрики MEGOGO впевнено кажуть інше. */
function genreChecker(lib: Row[], cat: Map<string, Row>) {
  const bySeries = new Map<number, Row[]>();
  const byCat = new Map<string, Record<string, number>>();
  for (const b of lib) {
    if (!b.genre) continue;
    if (b.series_id) bySeries.set(b.series_id, [...(bySeries.get(b.series_id) || []), b]);
    const c = b.isbn ? cat.get(b.isbn) : null;
    for (const r of (c?.genres || []) as string[]) if (!GENERIC.test(r)) { const o = byCat.get(r.toLowerCase()) || {}; o[b.genre] = (o[b.genre] || 0) + 1; byCat.set(r.toLowerCase(), o); }
  }
  return (b: Row): Row | null => {
    if (b.series_id) {
      const others = (bySeries.get(b.series_id) || []).filter((x) => x.id !== b.id);
      const gs = new Set(others.map((x) => x.genre));
      if (others.length >= 2 && gs.size === 1 && !gs.has(b.genre)) return { value: others[0].genre, source: "твої книги серії", note: `інші книги цієї серії (${others.length}) позначені «${others[0].genre}»` };
    }
    const c = b.isbn ? cat.get(b.isbn) : null;
    const score: Record<string, number> = {}; const used: string[] = [];
    for (const r of (c?.genres || []) as string[]) {
      if (GENERIC.test(r)) continue;
      const o = byCat.get(r.toLowerCase()); if (!o) continue;
      const n = Object.values(o).reduce((s, x) => s + x, 0); if (n < 3) continue;
      used.push(r);
      for (const [g, k] of Object.entries(o)) score[g] = (score[g] || 0) + k / n;
    }
    const e = Object.entries(score).sort((x, y) => y[1] - x[1]);
    if (!e.length || used.length < 2) return null;
    const [best, s1] = e[0], own = score[b.genre] || 0;
    if (best !== b.genre && s1 >= 1.2 && own < 0.2 * s1) return { value: best, source: "рубрики MEGOGO", note: `рубрики MEGOGO (${used.slice(0, 3).join(", ")}) зазвичай у тебе «${best}»` };
    return null;
  };
}

async function scanOne(b: Row, ctx: Row) {
  const props: Row[] = [];
  const add = (field: string, value: unknown, f: Row, sure: boolean, note = "") => {
    if (empty(value)) return;
    if (props.some((p) => p.field === field)) return; // перше (найкраще) джерело
    props.push({ owner_id: b.owner_id ?? 1, book_id: b.id, field, old_value: null, new_value: String(value).slice(0, 2500), source: f.source || null, url: f.url || null, sure, note: note || null });
  };
  const found: string[] = [];
  const myCat = b.isbn ? ctx.cat.get(b.isbn) : null;
  const needDesc = !myCat?.description;
  const gaps = () => ({ isbn: empty(b.isbn) && !props.some((p) => p.field === "isbn"), cover: empty(b.cover) && !props.some((p) => p.field === "cover"),
    pages: !b.pages && !props.some((p) => p.field === "pages"), orig: empty(b.orig_title) && !props.some((p) => p.field === "orig_title"),
    desc: needDesc && !props.some((p) => p.field === "description") });
  const anyGap = () => Object.values(gaps()).some(Boolean);
  let rubrics: string[] = (myCat?.genres || []) as string[];
  // кандидати на ISBN, якщо в книги його ще немає
  let newIsbn: string | null = null;

  const take = (f: Row, sure: boolean, note: string, edition: boolean) => {
    found.push(f.source);
    if (!b.isbn && edition) { const i = isbn13(f.isbn); if (i && !ctx.used.has(i)) { add("isbn", i, f, sure, note); if (!newIsbn) { newIsbn = i; ctx.used.add(i); } } }
    if (edition || b.isbn) { // дані видання — лише з того самого видання
      if (empty(b.cover)) add("cover", f.cover, f, sure, note);
      if (!b.pages && Number(f.pages) > 0) add("pages", Number(f.pages), f, sure, note);
    }
    if (empty(b.orig_title)) add("orig_title", f.orig_title, f, sure, note);
    if (needDesc && (b.isbn || newIsbn)) add("description", f.description, f, sure, note);
    if (Array.isArray(f.genres) && f.genres.length && !rubrics.length) rubrics = f.genres;
  };

  // 1) каталог за її ISBN — те саме видання
  if (myCat) take({ ...myCat, source: myCat.sources?.title || myCat.sources?.cover || "каталог", url: (myCat.sources?.urls || [])[0] }, true, "", true);
  // 2) уже знайдене раніше для бажанок
  const wf = ctx.wf.get(wishKey(b.author, b.title));
  if (wf && wf.status !== "none" && wf.data && anyGap()) {
    const d = wf.data, sure = wf.status === "auto";
    take({ ...d, source: d.source, url: d.source_url, genres: [] }, sure, sure ? "" : (d.why || "назва не зовсім збігається") + (d.found_title ? ` · там: «${d.found_title}»` : ""), true);
  }
  // 3) пошук в інтернеті, якщо ще є пропуски (бажанки, які вже не знайшлися нещодавно, не шукаємо вдруге)
  const recentNone = wf?.status === "none" && Date.now() - new Date(wf.tried_at).getTime() < 14 * 864e5 && !b.isbn;
  if (anyGap() && !recentNone && !ctx.offline) {
    const mg = await fromMegogo(b.isbn || "", b.title, b.author, b.publisher || "").catch(() => null);
    if (mg) {
      const exact = mg.match === "isbn";
      const pubOk = !b.publisher || !mg.publisher || samePub(b.publisher, mg.publisher);
      const sure = exact || ((mg.score ?? 0) >= 0.85 && authorOk(b.author, mg.author) && pubOk && !mg.pubMismatch);
      const note = exact ? "" : [mg.pubMismatch || !pubOk ? `інше видання: ${mg.publisher}` : "", (mg.score ?? 0) < 0.85 ? `там: «${mg.title}»` : ""].filter(Boolean).join(" · ");
      take(mg, sure, note, !(mg.pubMismatch || !pubOk) || !b.isbn);
    }
    const gi = b.isbn || newIsbn;
    const g = gaps();
    if (gi && (g.cover || g.desc || g.orig || g.pages)) {
      const gr = await fromGoodreads(gi).catch(() => null);
      if (gr) take({ ...gr, genres: [] }, b.isbn ? true : false, b.isbn ? "" : "за знайденим ISBN", true);
    }
    if (!b.isbn && !newIsbn) {
      const y = await fromYakaboo(b.title, b.author, b.publisher || "").catch(() => null);
      if (y) {
        const sure = (y.score ?? 0) >= 0.85 && authorOk(b.author, y.author) && !y.pubMismatch;
        take(y, sure, y.pubMismatch ? `інше видання: ${y.publisher}` : sure ? "" : `там: «${y.title}»`, !y.pubMismatch);
      }
    }
  }
  // 4) жанр
  if (empty(b.genre)) {
    const g = ctx.guess(b, rubrics);
    if (g) props.push({ owner_id: b.owner_id ?? 1, book_id: b.id, field: "genre", old_value: null, new_value: g.value, source: g.source, url: null, sure: g.sure, note: g.note });
  }
  // опис без жодного ISBN зберегти нікуди: прибираємо
  const out = props.filter((p) => p.field !== "description" || b.isbn || props.some((q) => q.field === "isbn"));
  if (out.length) chk(await db.from("fill_proposals").upsert(out, { onConflict: "book_id,field,nv_hash", ignoreDuplicates: true }), "fill_proposals");
  chk(await db.from("fill_scanned").upsert({ book_id: b.id, scanned_at: new Date().toISOString(), found: [...new Set(found)] }, { onConflict: "book_id" }), "fill_scanned");
  return { id: b.id, title: b.title, props: out.map((p) => p.field), found: [...new Set(found)] };
}

Deno.serve(async (req) => {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
  try {
    const tok = (await db.from("kv").select("value").eq("key", "import_token").maybeSingle()).data?.value;
    if (!tok || req.headers.get("x-import-token") !== tok) return json({ ok: false, error: "forbidden" }, 403);
    const body = await req.json().catch(() => ({}));
    const n = Math.min(Number(body.n) || 8, 40);
    const all: Row[] = [];
    for (let from = 0; ; from += 1000) {
      const part = chk(await db.from("books").select("id,owner_id,stage,isbn,author,title,series_id,publisher,cover,pages,orig_title,genre,lang").range(from, from + 999), "books") as Row[];
      all.push(...part);
      if (part.length < 1000) break;
    }
    const cat = new Map<string, Row>();
    const isbns = [...new Set(all.map((b) => b.isbn).filter(Boolean))];
    for (let i = 0; i < isbns.length; i += 300) {
      for (const c of chk(await db.from("catalog").select("isbn,cover,pages,orig_title,description,genres,sources").in("isbn", isbns.slice(i, i + 300)), "catalog") as Row[]) cat.set(c.isbn, c);
    }
    const wf = new Map(((chk(await db.from("wish_found").select("key,status,data,tried_at"), "wish_found")) as Row[]).map((r) => [r.key, r]));
    const scanRows = chk(await db.from("fill_scanned").select("book_id,scanned_at,checked_at"), "fill_scanned") as Row[];
    const scanned = new Set(scanRows.filter((r) => r.scanned_at).map((r) => r.book_id));
    const scanAt = new Map(scanRows.filter((r) => r.scanned_at).map((r) => [r.book_id, new Date(r.scanned_at).getTime()]));
    const checked = new Set(scanRows.filter((r) => r.checked_at).map((r) => r.book_id));
    const used = new Set(all.filter((b) => b.isbn && !["sold", "gifted"].includes(b.stage)).map((b) => b.isbn));
    const guess = genreModel(all.filter((b) => LIBLIKE.includes(b.stage)), cat);
    const ctx = { cat, wf, used, guess, offline: !!body.offline };
    if (body.check) {
      const genreCheck = genreChecker(all.filter((b) => LIBLIKE.includes(b.stage)), cat);
      const cctx = { cat, genreCheck };
      const todo = all.filter((b) => ACTIVE.includes(b.stage) && (b.genre || (b.isbn && cat.get(b.isbn)?.description)) && (body.id ? b.id === Number(body.id) : !checked.has(b.id)) && (!body.mod || b.id % Number(body.mod) === Number(body.part || 0)));
      const started = Date.now(), out = [];
      for (const b of todo.slice(0, n)) {
        if (Date.now() - started > 100000) break;
        try { out.push(await checkOne(b, cctx)); } catch (e) { out.push({ id: b.id, error: String((e as Error).message) }); }
      }
      return json({ ok: true, check: true, done: out.filter((x: Row) => x.props?.length || x.error), left: todo.length - out.length });
    }
    const gapOf = (b: Row) => empty(b.isbn) || empty(b.cover) || !b.pages || empty(b.orig_title) || empty(b.genre) || !(b.isbn && cat.get(b.isbn)?.description);
    const todo = all.filter((b) => ACTIVE.includes(b.stage) && gapOf(b) && (body.id ? b.id === Number(body.id) : !scanned.has(b.id) || (scanAt.get(b.id) || 0) < Date.now() - 30 * 864e5) && (!body.mod || b.id % Number(body.mod) === Number(body.part || 0)))
      .sort((a, b) => Number(a.stage === "library") - Number(b.stage === "library") || a.id - b.id);
    const started = Date.now(), out = [];
    for (const b of todo.slice(0, n)) {
      if (Date.now() - started > 100000) break;
      try { out.push(await scanOne(b, ctx)); } catch (e) { out.push({ id: b.id, error: String((e as Error).message) }); }
    }
    return json({ ok: true, done: out, left: todo.length - out.length });
  } catch (e) {
    return json({ ok: false, error: String((e as Error)?.message ?? e) }, 500);
  }
});
