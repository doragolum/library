// Nookly (app/): «Перенести» план місяця на інші. Лише вигадані дані, без браузера (jsdom): дії й записи, не вигляд.
// Запуск: node tests/app-plan.js   (потрібен пакет jsdom)
const { JSDOM, VirtualConsole } = require('jsdom');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const HTML = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const bk = (id, t, x = {}) => Object.assign({ id, stage: 'library', title: t, author: 'Автор Вигаданий', read_status: 'не читала', pages: 400, genre: 'роман' }, x);
const data = () => ({ D: { books: [
  bk(1, 'Серія 1', { series_id: 1, series_num: 1 }), bk(2, 'Серія 2', { series_id: 1, series_num: 2 }), bk(3, 'Серія 3', { series_id: 1, series_num: 3 }),
  bk(4, 'Сама по собі', { pages: 900 }), bk(5, 'Читаю зараз', { read_status: 'читаю' }), bk(6, 'Дочитана', { read_status: 'прочитано', finished_on: '2027-01-10' }), bk(7, 'Лютнева')],
  series: [{ id: 1, name: 'Серія', main_total: 3 }], places: [], orders: [], parcels: [], events: [], goals: {}, settings: {} },
  plan: { 1: '2027-01', 2: '2027-01', 3: '2027-01', 4: '2027-01', 5: '2027-01', 6: '2027-01', 7: '2027-02' } });

async function openApp(today, S, theme = 'dark') {
  const errors = [], calls = [], st = { fail: 0 }, vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { if (!/Not implemented/.test(e.message)) errors.push(e.message); });
  const F = { lbV2Data: () => S.D, nkData: () => ({ copies: [], sales: [], battle: [], plan: Object.entries(S.plan).map(([b, m]) => ({ book_id: +b, month: m })) }),
    lbV2Extra: () => ({ me: { uid: 2, name: 'Тест', role: 'user' }, profile: { name: 'Тест', onboarded: true }, places: {} }),
    nkPlan: (p) => { if (p.month) S.plan[p.book_id] = p.month; else delete S.plan[p.book_id]; return { ok: true }; } };
  const dom = new JSDOM(HTML, { url: 'http://localhost/app/?k=test', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
    const RD = w.Date, t0 = new RD(today + 'T09:00').getTime();
    w.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(t0); } static now() { return RD.now(); } };
    w.LB_DB = true; w.LB_API_URL = 'http://localhost/f/api'; w.LB_AI_URL = 'http://localhost/f/ai';
    w.localStorage.setItem('lb.theme', theme); w.localStorage.setItem('lb.mode', 'books');
    w.fetch = async (u, o) => { const b = JSON.parse(o.body), a = b.args[0] || {}; calls.push({ fn: b.fn, a }); await wait(5);
      if (b.fn === 'nkPlan' && st.fail && !--st.fail) return { json: async () => ({ ok: false, error: 'тест' }) };
      return { json: async () => JSON.parse(JSON.stringify({ ok: true, data: F[b.fn] ? F[b.fn](a) : {} })) }; };
  } });
  const d = dom.window.document, $ = (s) => d.querySelector(s), $$ = (s) => [...d.querySelectorAll(s)];
  await wait(300);
  const tap = (s) => { const e = $(s); assert(e, 'немає ' + s); e.click(); };
  return { w: dom.window, $, $$, tap, calls, errors, st, writes: () => calls.filter((c) => c.fn === 'nkPlan').length };
}
const openPlan = (p, m) => { p.tap('[data-act=plan]'); if (m) p.tap(`[data-pm="${m}"]`); };

const T = {
  async 'усі, крім «читаю» і прочитаних, одним разом; «Повернути» вертає'() {
    const S = data(), was = { ...S.plan }, p = await openApp('2026-12-30', S); openPlan(p, '2027-01'); p.tap('[data-act=mvopen]');
    assert.equal(p.$$('.mvb').length, 5); assert(p.$('[data-act=mvsave]').disabled);
    p.tap('.mvts [data-m="2027-02"]'); assert(/Спершу познач/.test(p.$('.mvh').textContent));
    p.tap('[data-act=mvall]'); assert.equal(p.$$('.mvb.sel').length, 4); assert(!p.$('.mvb.sel[data-id="5"]'));
    p.tap('.mvts [data-m="2027-02"]'); assert.equal(p.writes(), 0, 'до «Перенести» нічого не пишеться');
    p.tap('[data-act=mvsave]'); await wait(150);
    assert.deepEqual(S.plan, { ...was, 1: '2027-02', 2: '2027-02', 3: '2027-02', 4: '2027-02' }); assert.equal(p.writes(), 4);
    p.tap('[data-act=undo]'); await wait(150); assert.deepEqual(S.plan, was); return p;
  },
  async 'лишити, без місяця, «читаю» лише руками'() {
    const S = data(), p = await openApp('2026-12-30', S); openPlan(p, '2027-01'); p.tap('[data-act=mvopen]');
    p.tap('[data-act=mvall]'); p.tap('.mvts [data-m="2027-03"]'); p.tap('.mvb[data-id="1"]'); p.tap('.mvts [data-m="2027-01"]');
    p.tap('.mvb[data-id="4"]'); p.tap('.mvts [data-m=""]'); p.tap('.mvb[data-id="5"]'); p.tap('.mvts [data-m="2027-02"]');
    assert(/Перенести 4/.test(p.$('[data-act=mvsave]').textContent)); p.tap('[data-act=mvsave]'); await wait(150);
    assert.deepEqual(S.plan, { 1: '2027-01', 2: '2027-03', 3: '2027-03', 5: '2027-02', 6: '2027-01', 7: '2027-02' }); return p;
  },
  async '«Запропонуй»: серія по одній на місяць, «читаю» лишається; «Назад» нічого не пише'() {
    const S = data(), was = { ...S.plan }, p = await openApp('2026-12-30', S); openPlan(p, '2027-01'); p.tap('[data-act=mvopen]'); p.tap('[data-act=mvauto]');
    p.tap('[data-act=mvback]'); await wait(50); assert.deepEqual(S.plan, was); assert.equal(p.writes(), 0);
    p.tap('[data-act=undo]'); p.tap('[data-act=mvsave]'); await wait(150);
    assert.equal(S.plan[1], '2027-01'); assert.equal(S.plan[2], '2027-02'); assert.equal(S.plan[3], '2027-03'); assert.equal(S.plan[5], '2027-01'); return p;
  },
  async '1 лютого: недочитане з січня на картці, прочитане ні; після перенесення картки немає'() {
    const S = data(), p = await openApp('2027-02-01', S, 'light'); openPlan(p);
    assert(/З січня лишилось 5/.test(p.$('.mvl').textContent)); p.tap('.mvl [data-act=mvopen]'); p.tap('[data-act=mvauto]'); p.tap('[data-act=mvsave]'); await wait(150);
    assert.equal(S.plan[5], '2027-02'); assert.equal(S.plan[6], '2027-01'); assert(!p.$('.mvl')); return p;
  },
  async 'кілька минулих місяців разом; порожній план без кнопки'() {
    const S = data(); S.plan[7] = '2026-11'; const p = await openApp('2027-02-01', S); openPlan(p);
    assert(/З минулих місяців лишилось 6/.test(p.$('.mvl').textContent)); assert(!p.$('.chip[data-act=mvopen]')); return p;
  },
  async 'помилка запису: каже про це й показує те, що справді в базі'() {
    const S = data(), p = await openApp('2026-12-30', S); openPlan(p, '2027-01'); p.tap('[data-act=mvopen]'); p.tap('[data-act=mvall]'); p.tap('.mvts [data-m="2027-04"]');
    p.st.fail = 2; p.tap('[data-act=mvsave]'); await wait(400); assert(/Не все збереглося/.test(p.$('.toast').textContent));
    const n = Object.values(S.plan).filter((m) => m === '2027-04').length; assert.equal(n, 1);
    assert(new RegExp(' ' + n + '$').test(p.$('[data-pm="2027-04"]').textContent)); return p;
  },
  async 'оновлення даних, поки екран відкритий, не губить вибору'() {
    const S = data(), p = await openApp('2026-12-30', S); openPlan(p, '2027-01'); p.tap('[data-act=mvopen]'); p.tap('.mvb[data-id="1"]');
    const n = Date.now; p.w.Date.now = () => n() + 3e5; p.w.document.dispatchEvent(new p.w.Event('visibilitychange')); await wait(200);
    assert(p.calls.filter((c) => c.fn === 'lbV2Data').length > 1); assert.equal(p.$$('.mvb.sel').length, 1); assert(/1.книжка/.test(p.$('.mvh').textContent)); return p;
  },
};
(async () => {
  let bad = 0;
  await Promise.all(Object.entries(T).map(async ([n, f]) => { try { const p = await f(); assert.deepEqual(p.errors, []); console.log('✓', n); } catch (e) { bad++; console.log('✗', n, '\n ', e.message); } }));
  process.exit(bad ? 1 : 0);
})();
