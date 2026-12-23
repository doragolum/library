// Nookly (app/): «Отримала посилку» з Києва → розкласти книжки по полицях. Лише вигадані дані.
// Запуск: node tests/app-parcel.js            — перевірки (координати, записи, помилки сторінки)
//         SHOTS=/шлях node tests/app-parcel.js — ще й знімки кожного екрана (вгорі й прокручено до кінця)
const { serve, chromium } = require('./harness');
const assert = require('assert');
const fs = require('fs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

/* ---------- вигадані дані ---------- */
function makeData() {
  const places = [{ id: 1, kind: 'city', name: 'Роттердам', pos: 0 }, { id: 2, kind: 'city', name: 'Київ', pos: 1 },
    { id: 3, kind: 'case', name: 'Велика шафа', parent_id: 1, pos: 1 }, { id: 4, kind: 'shelf', name: 'Полиця 1', parent_id: 3, pos: 1, note: 'фентезі' },
    { id: 5, kind: 'shelf', name: 'Полиця 2', parent_id: 3, pos: 2 }, { id: 6, kind: 'shelf', name: 'Полиця 3', parent_id: 3, pos: 3, note: 'трилери й детективи' },
    { id: 7, kind: 'case', name: 'Біла шафа біля вікна у вітальні', parent_id: 1, pos: 2 }, { id: 8, kind: 'shelf', name: 'Полиця 1', parent_id: 7, pos: 1 },
    { id: 10, kind: 'shelf', name: 'Полиця 2', parent_id: 7, pos: 2 }, { id: 9, kind: 'spot', name: 'Тумбочка', parent_id: 1, pos: 3 }];
  let id = 100;
  const bk = (t, a, pl, x = {}) => Object.assign({ id: id++, stage: 'library', title: t, author: a, place_id: pl, read_status: 'не читала', pages: 350, genre: 'роман', avail: 'у колекції' }, x);
  const books = [];
  // полиця на 70 книжок одного автора
  for (let i = 1; i <= 70; i++) books.push(bk('Том ' + i, 'Стефан Великий', 8, { genre: 'жахи' }));
  books.push(bk('Хроніки: Початок', 'Олена Вигадана', 4, { series_id: 1, series_num: 1, genre: 'фентезі' }), bk('Хроніки: Дорога', 'Олена Вигадана', 4, { series_id: 1, series_num: 2, genre: 'фентезі' }));
  // автор на трьох полицях, автор на двох
  books.push(bk('Хірург', 'Тесс Ґеррітсен', 6, { genre: 'трилер' }), bk('Учень', 'Тесс Ґеррітсен', 6, { genre: 'трилер' }), bk('Двійник', 'Тесс Ґеррітсен', 10, { genre: 'трилер' }), bk('Грішниця', 'Тесс Ґеррітсен', 9, { genre: 'трилер' }));
  books.push(bk('Сніг', 'Ніна Друга', 5), bk('Дощ', 'Ніна Друга', 10));
  books.push(bk('Літо в місті', 'Марія Перша', 5), bk('Сад на даху', 'Ігор Другий', 5), bk('Листи додому', 'Ніна Третя', 5));
  // посилка на 20 книжок
  const P = (t, a, x = {}) => bk(t, a, 2, Object.assign({ parcel_id: 1, kyiv_prio: 1 }, x));
  books.push(P('Хроніки: Вежа', 'Олена Вигадана', { series_id: 1, series_num: 3, genre: 'фентезі' }), P('Тиха палата', 'Тесс Ґеррітсен', { genre: 'трилер' }),
    P('Туман', 'Ніна Друга'), P('Том 71', 'Стефан Великий', { genre: 'жахи' }), P('Дім біля моря', 'Анна Нова'),
    P('Сріблястий ліс', 'Петро Нікому Невідомий', { genre: 'фентезі' }), P('Космічна одіссея', 'Хтось Зовсім Новий', { genre: 'наукова фантастика' }),
    P('Неймовірно довга назва книжки, яка займає кілька рядків і ще трохи, щоб перевірити обрізання на вузькому екрані телефона', 'Олександра-Марія Костянтинопольська-Вишневецька, Іван Співавторенко'));
  for (let i = 1; books.filter((b) => b.parcel_id === 1).length < 20; i++) books.push(P('Роман ' + i, 'Автор ' + i));
  books.push(bk('Зимова казка', 'Ольга Четверта', 2, { kyiv_prio: 1 }), bk('Третя полиця', 'Хтось', 2, { kyiv_prio: 3 }));
  return { today: '2026-12-23', books, series: [{ id: 1, name: 'Хроніки Вигаданого краю', author: 'Олена Вигадана', total: 5 }], authors: [], bookAuthors: [], places, orders: [],
    parcels: [{ id: 1, kind: 'kyiv', status: 'їде', cost: null, currency: 'EUR', sent_on: '2026-12-20', got_on: null }], events: [], goals: {}, settings: { budget: 5000 } };
}

/* ---------- сторінка з підробленою базою, що запам'ятовує записи ---------- */
async function openApp(br, srv, cfg, D, opt = {}) {
  const ctx = await br.newContext({ viewport: { width: cfg.w, height: cfg.h }, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true, locale: 'uk-UA', serviceWorkers: 'block' });
  const calls = [];
  const st = { failMove: false };
  await ctx.route('**/functions/v1/**', async (r) => {
    const b = JSON.parse(r.request().postData() || '{}'), a = (b.args && b.args[0]) || {};
    calls.push({ fn: b.fn, a });
    if (b.fn === 'lbV2Move' && st.failMove) return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'Помилка бази: тест' }) });
    let out = {};
    if (b.fn === 'lbV2Data') out = D;
    if (b.fn === 'nkData') out = { copies: [], sales: [], plan: [], battle: [] };
    if (b.fn === 'lbV2Extra') out = { me: { uid: 1, name: 'Тест', role: 'owner' }, profile: { name: 'Тест', onboarded: true }, places: {} };
    if (b.fn === 'lbV2Move') for (const x of D.books) if (a.ids.includes(x.id)) x.place_id = a.place_id;
    if (b.fn === 'lbV2Set') { const row = (D[a.table] || []).find((x) => x.id === a.id); if (row) Object.assign(row, a.set); }
    if (b.fn === 'lbV2Create') { const row = Object.assign({ id: Math.max(...D[a.table].map((x) => x.id)) + 1 }, a.row); D[a.table].push(row); for (const x of D.books) if ((a.books || []).includes(x.id)) x.parcel_id = row.id; out = { row }; }
    await r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, data: out }) });
  });
  await ctx.route(/fonts\.|goodreads|openlibrary/, (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: cfg.top, bottom: cfg.bottom } });
  await page.addInitScript((t) => { localStorage.setItem('lb.theme', t); localStorage.setItem('lb.tour', '9999'); localStorage.setItem('lb.mode', 'books'); }, cfg.theme);
  await page.goto('http://127.0.0.1:' + srv.address().port + '/app/?k=test');
  await page.waitForSelector('.tb');
  await page.waitForTimeout(700);
  return { ctx, page, calls, errors, st };
}

/* ---------- перевірка за координатами: верхній шар (або аркуш), вгорі й прокручено до кінця ---------- */
const LAYOUT = () => {
  const vw = innerWidth, vh = innerHeight, bad = [];
  const sheet = document.querySelector('#ov .sheet');
  const root = sheet || [...document.querySelectorAll('.layer .scr')].pop() || document.querySelector('#main');
  const tb = document.querySelector('.tb').getBoundingClientRect();
  const floor = sheet ? vh : tb.top;
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && e.offsetParent; };
  let acts = [...root.querySelectorAll('button,.chip,.lrow,input')].filter(vis).filter((e) => !e.closest('[aria-hidden=true]'));
  // на Головній перевіряю лише нове (картки посилки й «Без полиці»): решта Головної — не з цієї зміни
  if (root.id === 'main') acts = acts.filter((e) => e.matches('[data-act=pplace]') || (e.closest('.wh') && e.closest('.wh').querySelector('[data-act=pgot]')));
  root.scrollTop = 1e6;
  for (const e of acts) {
    const r = e.getBoundingClientRect(), name = (e.innerText || e.placeholder || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    if (r.right > vw + 0.5 || r.left < -0.5) bad.push('за краєм: ' + name);
    if (r.bottom > floor + 0.5 && r.top < vh) bad.push('під меню: ' + name);
    const cs = getComputedStyle(e);
    if (cs.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 1 && cs.overflowX !== 'auto') bad.push('обрізано: ' + name);
  }
  // кнопки одна на одній (крім вкладених)
  const leaf = acts.filter((e) => !acts.some((o) => o !== e && e.contains(o)));
  for (let i = 0; i < leaf.length; i++) for (let j = i + 1; j < leaf.length; j++) {
    const a = leaf[i].getBoundingClientRect(), b = leaf[j].getBoundingClientRect();
    if (leaf[i].contains(leaf[j]) || leaf[j].contains(leaf[i])) continue;
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (w > 2 && h > 2) bad.push('перекриття: ' + leaf[i].innerText.trim().slice(0, 18) + ' × ' + leaf[j].innerText.trim().slice(0, 18));
  }
  // рядок «Повернути»: назва, полиця й кнопка не налазять одне на одне
  for (const u of root.querySelectorAll('.pund')) {
    const k = [...u.children].map((e) => e.getBoundingClientRect());
    for (let i = 0; i + 1 < k.length; i++) if (k[i].right > k[i + 1].left + 0.5) bad.push('рядок «Повернути» налазить');
  }
  // текст за краєм картки
  for (const e of [...root.querySelectorAll('.big,.h1,.pttl,.b,.sm,.xs,.lbl,.tag')].filter(vis)) {
    const r = e.getBoundingClientRect(); if (r.right > vw + 0.5) bad.push('текст за краєм: ' + e.innerText.trim().slice(0, 24));
  }
  root.scrollTop = 0;
  return bad;
};

/* Уся Головна: кнопки, у яких видимий текст чи стрілка виходить за межі кнопки (декоративне тло з overflow:hidden не рахується) */
const HOME_ALL = () => {
  const m = document.querySelector('#main'), bad = [];
  for (const e of m.querySelectorAll('button')) {
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    const clip = getComputedStyle(e).overflow !== 'visible';
    for (const k of e.querySelectorAll('*')) {
      const q = k.getBoundingClientRect(); if (!q.width || k.closest('.orb')) continue;
      const own = [...k.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || k.tagName === 'svg';
      if (!own) continue;
      if (q.right > r.right + 0.5 || q.left < r.left - 0.5) bad.push((clip ? 'обрізано' : 'вилазить') + ': ' + (e.innerText || '').trim().split('\n')[0].slice(0, 24));
      if (q.right > innerWidth + 0.5) bad.push('за краєм екрана: ' + (e.innerText || '').trim().split('\n')[0].slice(0, 24));
    }
  }
  return [...new Set(bad)];
};

const CONFIGS = [];
for (const theme of ['dark', 'light']) {
  CONFIGS.push({ name: '393-' + theme, w: 393, h: 852, top: 59, bottom: 34, theme });
  CONFIGS.push({ name: '375-' + theme, w: 375, h: 667, top: 20, bottom: 0, theme });
}

(async () => {
  const srv = await serve(), br = await chromium.launch();
  const fails = [];
  const done = (m) => { console.log('✓ ' + m); };
  for (const cfg of CONFIGS) {
    const D = makeData();
    const { ctx, page, calls, errors, st } = await openApp(br, srv, cfg, D);
    const seen = new Set();
    const snap = async (name) => {
      await page.waitForTimeout(250);
      const bad = await page.evaluate(LAYOUT);
      if (/home/.test(name) && !(await page.$('.layer'))) bad.push(...(await page.evaluate(() => { const m = document.querySelector('#main'); const out = []; m.scrollTop = 0; return out; })), ...(await page.evaluate(HOME_ALL)));
      if (bad.length) fails.push(cfg.name + ' ' + name + ': ' + [...new Set(bad)].join('; '));
      if (SHOTS) {
        const p = SHOTS + '/' + cfg.name + '-' + name;
        await page.screenshot({ path: p + '-a.png' });
        await page.evaluate(() => { const s = document.querySelector('#ov .sheet') || [...document.querySelectorAll('.layer .scr')].pop() || document.querySelector('#main'); s.scrollTop = 1e6; });
        await page.waitForTimeout(150);
        await page.screenshot({ path: p + '-b.png' });
        await page.evaluate(() => { const s = document.querySelector('#ov .sheet') || [...document.querySelectorAll('.layer .scr')].pop() || document.querySelector('#main'); s.scrollTop = 0; });
      }
    };
    const top = () => page.evaluate(() => ([...document.querySelectorAll('.layer .scr')].pop() || document.querySelector('#main')).innerText);
    try {
      // Головна: картка посилки
      await snap('01-home');
      assert.ok(await page.$('[data-act=pgot]'), 'на Головній немає «Отримала посилку»');
      // нова посилка: ціна 70 € / порожньо / текст
      await page.click('button.gl[data-act=parcel]');
      await snap('02-parcel');
      const bottom = () => page.evaluate(() => { [...document.querySelectorAll('.layer .scr')].pop().scrollTop = 1e6; });
      await bottom();
      assert.strictEqual((await page.innerText('[data-act=pksent]')).trim(), 'Посилку відправлено');
      await page.click('[data-act=pksent]');
      assert.strictEqual(await page.inputValue('#pkcost'), '70', 'перевізник: ціна не 70');
      assert.ok(/Посилку відправлено\?/.test(await page.innerText('.sheet')));
      await snap('03-sent-sheet');
      await page.fill('#pkcost', 'сімдесят');
      await page.click('[data-act=pksent2]');
      await page.waitForTimeout(200);
      assert.ok(!calls.some((c) => c.fn === 'lbV2Create'), 'текст замість ціни не мав створити посилку');
      assert.ok(/Не зрозуміла ціну/.test(await page.innerText('#ov')), 'немає підказки про ціну');
      // «Мама у валізі»: вибір памʼятає телефон і після перезавантаження, ціна одразу 0, у посилку — «везе мама»
      await page.waitForFunction(() => !document.querySelector('#ov .toast'), null, { timeout: 5000 });
      await page.click('[data-act=pkmode][data-k=suit]'); await page.waitForTimeout(150);
      await snap('02-parcel-mom');
      await page.click('[data-act=pkstep][data-k=suit][data-v="1"]');
      await page.reload(); await page.waitForSelector('.tb'); await page.waitForTimeout(800);
      await page.click('button.gl[data-act=parcel]'); await page.waitForTimeout(250);
      assert.ok(await page.$('[data-act=pkmode][data-k=suit].on'), 'після перезавантаження вибір «Мама у валізі» загубився');
      assert.ok(/21\s?кг/.test(await top()), 'після перезавантаження вага валізи загубилась');
      await bottom();
      assert.strictEqual((await page.innerText('[data-act=pksent]')).trim(), 'Мама везе книжки');
      await page.click('[data-act=pksent]');
      assert.strictEqual(await page.inputValue('#pkcost'), '0', 'мама: ціна не 0');
      assert.ok(/Мама вже везе книжки\?/.test(await page.innerText('.sheet')) && /Так, везе/.test(await page.innerText('.sheet')));
      await snap('03-sent-sheet-mom');
      await page.click('[data-act=pksent2]');
      await page.waitForTimeout(500);
      const cr = calls.filter((c) => c.fn === 'lbV2Create');
      assert.strictEqual(cr.length, 1); assert.strictEqual(cr[0].a.row.cost, 0, 'ціна 0 стала ' + cr[0].a.row.cost);
      assert.strictEqual(cr[0].a.row.status, 'везе мама');
      assert.deepStrictEqual(cr[0].a.books.length, 1, 'у нову посилку пішли книжки, що вже їдуть');
      await page.click('.tb [data-tab=home]'); await page.waitForTimeout(300);
      assert.ok(/0\s€/.test(await page.innerText('#main')), 'на картці посилки немає «0 €»');
      const tags = await page.$$eval('[data-act=pgot]', (e) => e.map((x) => x.closest('.wh').querySelector('.tag').innerText));
      assert.ok(/^їде з/.test(tags[0]) && /^везе мама з/.test(tags[1]), 'мітки посилок: ' + tags.join(' | '));
      // «＋ вписати ціну» в посилці 1: порожньо — не пише, «70 €» — пише 70
      await page.click('[data-act=parcost][data-id="1"]'); await page.fill('#parc', ''); await page.click('[data-act=parcost2]'); await page.waitForTimeout(200);
      assert.ok(!calls.some((c) => c.fn === 'lbV2Set' && c.a.table === 'parcels'), 'порожня ціна записалась');
      await page.click('[data-act=parcost][data-id="1"]'); await page.fill('#parc', '70 €'); await page.click('[data-act=parcost2]'); await page.waitForTimeout(300);
      const pc = calls.find((c) => c.fn === 'lbV2Set' && c.a.table === 'parcels');
      assert.ok(pc && pc.a.set.cost === 70, '«70 €» через «вписати ціну» не стало 70');
      done(cfg.name + ': ціна 0 → 0 (і на картці «0 €»), порожньо → без ціни, «70 €» → 70, текст → підказка; книжки з посилки, що їде, не дублюються');
      await snap('04-home-two');
      // посилка 2 (щойно створена, 1 книжка) — без ціни через «вписати ціну»: порожнє поле не зберігається
      const pg = await page.$$eval('[data-act=pgot]', (e) => e.map((x) => +x.dataset.id));
      assert.deepStrictEqual(pg.sort(), [1, 2]);
      // посилка 1: «Що приїхало?», жодної → кнопка вимкнена
      await page.click('[data-act=pgot][data-id="1"]'); await page.waitForTimeout(250);
      await snap('05-got-all');
      const ids = await page.$$eval('[data-act=gptog]', (e) => e.map((x) => +x.dataset.id));
      assert.strictEqual(ids.length, 20);
      for (const i of ids) await page.click(`[data-act=gptog][data-id="${i}"]`);
      assert.ok(await page.$eval('[data-act=gpok]', (e) => e.disabled), 'без жодної книжки кнопка має бути вимкнена');
      await snap('06-got-none');
      for (const i of ids) await page.click(`[data-act=gptog][data-id="${i}"]`);
      const off = ids[4];
      await page.click(`[data-act=gptog][data-id="${off}"]`);
      await snap('07-got-one-off');
      assert.ok((await page.innerText('[data-act=gpok]')).includes('19 з 20'));
      await page.click('[data-act=gpok]'); await page.waitForTimeout(500);
      const parSet = calls.find((c) => c.fn === 'lbV2Set' && c.a.table === 'parcels' && c.a.set.got_on);
      assert.ok(parSet && parSet.a.set.got_on, 'посилка не отримала got_on');
      assert.strictEqual(parSet.a.set.status, 'отримано');
      assert.ok(calls.some((c) => c.fn === 'lbV2Set' && c.a.id === off && c.a.set.parcel_id === null), 'неприїхала не лишилась у Києві');
      done(cfg.name + ': «Що приїхало?» — усі, жодної (вимкнено), 19 з 20');
      // картки
      let n = 0, reloaded = false, failed = false;
      for (let guard = 0; guard < 40; guard++) {
        if (!(await page.$('.pcard'))) break;
        const info = await page.evaluate(() => {
          const L = [...document.querySelectorAll('.layer .scr')].pop();
          return { chips: L.querySelectorAll('.popt .chip').length, lbl: (L.querySelector('.pcard .wh .lbl') || {}).innerText || '', rows: L.querySelectorAll('.pcard .lrow[data-act=pset]').length, title: (L.querySelector('.pttl') || {}).innerText || '' };
        });
        const kind = info.rows ? 'no-hint' : info.chips ? 'chips' + info.chips : /Може/.test(info.lbl) ? 'genre' : 'one';
        const key = info.title.length > 60 ? 'long' : kind;
        if (!seen.has(key)) { seen.add(key); await snap('10-card-' + key); }
        if (n === 0) { await page.click('[data-act=pother]'); await snap('11-other'); await page.click('.sheet .lrow[data-act=pset] >> nth=1'); }
        else if (n === 1) { await page.click('[data-act=plater]'); }
        else if (n === 2) { await page.click('[data-act=pundo]'); await page.waitForTimeout(150); await snap('12-undo-back'); await page.click('[data-act=plater]'); }
        else if (n === 5 && !reloaded) {
          // перезавантаження посеред розкладання
          reloaded = true;
          await page.reload(); await page.waitForSelector('.tb'); await page.waitForTimeout(800);
          await snap('13-home-after-reload');
          assert.ok(await page.$('[data-act=pplace]'), 'після перезавантаження немає «Без полиці»');
          assert.ok(!(await page.$('[data-act=pgot][data-id="1"]')), 'отримана посилка знову на Головній');
          await page.click('[data-act=pplace]'); await page.waitForTimeout(300);
          continue;
        } else if (n === 7 && !failed) {
          failed = true; st.failMove = true;
          await page.click('.pcard button.blk[data-act=pset], .pcard .lrow[data-act=pset]');
          await page.waitForTimeout(600);
          assert.ok(/Не збереглося/.test(await page.innerText('#ov')), 'немає повідомлення про помилку збереження');
          st.failMove = false;
          await page.waitForTimeout(600);
        } else if (info.chips && n % 2) { await page.click('.popt .chip:not(.on)'); await page.click('.pcard button.blk[data-act=pset]'); }
        else await page.click('.pcard button.blk[data-act=pset], .pcard .lrow[data-act=pset]');
        await page.waitForTimeout(200);
        if (n === 0) await snap('12-undo-line');
        n++;
      }
      assert.ok(reloaded && failed, 'не дійшло до перезавантаження чи помилки');
      if (await page.$('[data-act=pfin]')) { await snap('14-done'); await page.click('[data-act=pfin]'); await page.waitForTimeout(800); }
      await page.click('.tb [data-tab=home]'); await page.waitForTimeout(300);
      await snap('15-home-end');
      // посилка від мами: отримати
      await page.click('[data-act=pgot][data-id="2"]'); await page.waitForTimeout(250);
      await page.click('[data-act=gpok]'); await page.waitForTimeout(500);
      const mom = calls.filter((c) => c.fn === 'lbV2Set' && c.a.table === 'parcels' && c.a.id === 2 && c.a.set.got_on);
      assert.ok(mom.length && mom[0].a.set.status === 'отримано, привезла мама', 'статус посилки від мами: ' + (mom[0] && mom[0].a.set.status));
      await snap('16-mom-got');
      const left = D.books.filter((b) => b.parcel_id === 1 && b.place_id === 1).length;
      done(cfg.name + ': картки (' + [...seen].join(', ') + '), інша полиця, пізніше, повернути, перезавантаження, помилка збереження; без полиці лишилось ' + left);
    } catch (e) { fails.push(cfg.name + ': ' + e.message.split('\n')[0]); }
    if (errors.length) fails.push(cfg.name + ' помилки сторінки: ' + errors.join('; '));
    await ctx.close();
  }
  await br.close(); srv.close();
  if (fails.length) { console.log('\n✗ ' + fails.join('\n✗ ')); process.exit(1); }
  console.log('\nУсе гаразд.');
})();
