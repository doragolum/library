// Запуск усіх тестів: node tests/run.js   (лише один: node tests/run.js numbers)
const { serve, open, tab, chromium } = require('./harness');
const { make, EXPECT } = require('./data');
const assert = require('assert');

const TESTS = {};
const test = (name, fn) => { TESTS[name] = fn; };
const txt = (page, sel) => page.$eval(sel, (e) => e.innerText.replace(/\s+/g, ' ').trim());

/* ---------- 1. Чесні цифри ---------- */
test('numbers: «Я» показує рік з метою і місяць з метою', async ({ page }) => {
  await tab(page, 'me');
  const t = await txt(page, '.pyr');
  assert.ok(t.includes(EXPECT.year + ' / ' + EXPECT.yearGoal), 'рік: ' + t);
  assert.ok(t.includes(EXPECT.month + ' / ' + EXPECT.monthGoal), 'місяць: ' + t);
});
test('numbers: список року і місяця = цифрам на плитках', async ({ page }) => {
  await tab(page, 'me');
  await page.click('.pyr button:nth-child(1)');
  assert.ok((await txt(page, '#modal h2')).endsWith('· ' + EXPECT.year), await txt(page, '#modal h2'));
  await page.keyboard.press('Escape');
  await page.click('.pyr button:nth-child(2)');
  const h = await txt(page, '#modal h2');
  assert.ok(h.includes('грудні') && h.endsWith('· ' + EXPECT.month), h);
});
test('numbers: закинута книга з датою не рахується в плані місяця', async ({ page }) => {
  await tab(page, 'plan');
  const t = await txt(page, '.plq.read');
  assert.ok(t.includes(EXPECT.month + ' книги') && t.includes(EXPECT.monthPages + ' стор.'), t);
  assert.ok(t.includes('за 2026: ' + EXPECT.year + ' з ' + EXPECT.yearGoal), t);
});
test('numbers: статистика року (книги, сторінки)', async ({ page }) => {
  await tab(page, 'stats');
  const t = await txt(page, '.kpi');
  assert.ok(t.startsWith('📚 ' + EXPECT.year + ' '), t);
});
test('numbers: позичена «читаю» — на паузі, не в «Зараз читаю»', async ({ page }) => {
  await tab(page, 'plan');
  const t = await txt(page, '.desks, .desk');
  assert.ok(t.includes('Читаю зараз') && !t.includes('На паузі позичена'), t);
});
test('numbers: продані з листа «Продані» відкриваються як книги', async ({ page }) => {
  await tab(page, 'me');
  await page.click('[data-list="sold"]');
  assert.ok((await page.$$('#modal [data-book]')).length >= EXPECT.sold);
});


/* ---------- 2. «Назад» і свіжі дані ---------- */
test('back: «Назад» закриває картку і не виходить з додатку', async ({ page }) => {
  await tab(page, 'books');
  await page.click('#app [data-book] >> nth=0'); await page.waitForTimeout(200);
  assert.ok(await page.$eval('#modal', (e) => e.innerHTML.length > 0), 'картка не відкрилась');
  await page.goBack(); await page.waitForTimeout(250);
  assert.ok(page.url().includes('127.0.0.1'), 'вийшла з додатку: ' + page.url());
  assert.strictEqual(await page.$eval('#modal', (e) => e.innerHTML), '', 'картка не закрилась');
  assert.ok(await page.$eval('#app', (e) => e.innerText.length > 50));
});
test('back: «Назад» повертає на попередню вкладку', async ({ page }) => {
  await page.click('[data-tab="wish"] >> nth=0'); await page.waitForTimeout(150);
  await page.click('[data-tab="me"] >> nth=0'); await page.waitForTimeout(150);
  await page.goBack(); await page.waitForTimeout(250);
  assert.strictEqual(await page.evaluate(() => localStorage.getItem('lb.tab')), 'wish');
});
test('back: × закриває картку, після цього «Назад» не відкриває її знову', async ({ page }) => {
  await tab(page, 'books');
  await page.click('#app [data-book] >> nth=0'); await page.waitForTimeout(200);
  await page.keyboard.press('Escape'); await page.waitForTimeout(250);
  assert.strictEqual(await page.$eval('#modal', (e) => e.innerHTML), '');
  await page.click('#app [data-book] >> nth=1'); await page.waitForTimeout(200);
  await page.goBack(); await page.waitForTimeout(250);
  assert.strictEqual(await page.$eval('#modal', (e) => e.innerHTML), '', 'друга картка не закрилась');
  assert.ok(page.url().includes('127.0.0.1'));
});
test('refresh: повернення в додаток через 5+ хв оновлює дані', async ({ page, calls }) => {
  const before = calls.filter((c) => c.fn === 'lbApiData').length;
  await page.evaluate(() => { const n = Date.now; Date.now = () => n() + 6 * 60 * 1000; Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(400);
  assert.ok(calls.filter((c) => c.fn === 'lbApiData').length > before, 'дані не оновились');
});

test('wish: ціну можна змінити в картці й у «Редагувати»', async ({ page, calls }) => {
  await tab(page, 'wish'); await page.click('text=Бажанка >> nth=0'); await page.waitForTimeout(250);
  await page.fill('#modal [data-wprice="900"]', '671'); await page.dispatchEvent('#modal [data-wprice="900"]', 'change'); await page.waitForTimeout(300);
  const s1 = calls.filter((c) => c.fn === 'lbApiSave').pop();
  assert.ok(s1 && String(s1.args[0][0].set.price) === '671', 'ціна з картки не збереглась');
  await page.click('#modal [data-action="wish-edit"]'); await page.waitForTimeout(250);
  assert.strictEqual(await page.inputValue('#we-price'), '671');
  await page.fill('#we-price', '700,5'); await page.click('#modal [data-action="wish-edit-save"]'); await page.waitForTimeout(300);
  const s2 = calls.filter((c) => c.fn === 'lbApiSave').pop();
  assert.strictEqual(String(s2.args[0][0].set.price), '700.5');
});

/* ---------- 3. Полиці ---------- */
const saves = (calls) => calls.filter((c) => c.fn === 'lbApiSave');
test('shelves: один вигляд, натиск на полицю відкриває її списком', async ({ page }) => {
  await tab(page, 'shelves');
  assert.strictEqual((await page.$$('[data-shm]')).length, 0, 'лишився перемикач виглядів');
  await page.click('.shtile[data-shjump="Полиця 2"]'); await page.waitForTimeout(200);
  assert.strictEqual(await txt(page, '#modal h2'), 'Полиця 2');
  assert.ok((await page.$$('#modal .srow')).length >= 10);
});
test('shelves: «Без полиці» відкривається', async ({ page }) => {
  await tab(page, 'shelves');
  await page.click('.shtile[data-shjump="Без полиці"]'); await page.waitForTimeout(200);
  assert.strictEqual(await txt(page, '#modal h2'), 'Без полиці');
  assert.ok((await page.$$('#modal .srow')).length >= 3);
});
test('shelves: вибрати всіх автора → на іншу полицю → «Скасувати»', async ({ page, calls }) => {
  await tab(page, 'shelves');
  await page.click('.shtile[data-shjump="Полиця 2"]'); await page.waitForTimeout(150);
  await page.click('#modal [data-action="sel-on"]'); await page.waitForTimeout(100);
  await page.click('#modal [data-action="sel-group"] >> nth=0'); await page.waitForTimeout(100);
  const n = (await page.$$('#modal .srow.on')).length;
  assert.ok(n >= 3, 'вибрано ' + n);
  await page.click('#modal [data-action="sel-pick"][data-f="shelf"]'); await page.waitForTimeout(100);
  await page.click('#modal [data-action="sel-apply"][data-v="Полиця 1"]'); await page.waitForTimeout(300);
  const s1 = saves(calls).pop();
  assert.strictEqual(s1.args[0].length, n); assert.ok(s1.args[0].every((c) => c.set.shelf === 'Полиця 1'));
  assert.ok((await txt(page, '#toast')).includes('Скасувати'));
  await page.click('#toast .undo'); await page.waitForTimeout(300);
  const s2 = saves(calls).pop();
  assert.ok(s2.args[0].length === n && s2.args[0].every((c) => c.set.shelf === 'Полиця 2'), JSON.stringify(s2.args[0][0]));
});
test('card: натиск на полицю вгорі картки — одразу інша полиця', async ({ page, calls }) => {
  await tab(page, 'shelves');
  await page.click('.shtile[data-shjump="Полиця 2"]'); await page.waitForTimeout(150);
  await page.click('#modal .srow >> nth=0'); await page.waitForTimeout(200);
  await page.click('#modal [data-action="shelf-pick"]'); await page.waitForTimeout(100);
  await page.click('#modal [data-action="shelf-set"][data-v="Полиця 1"]'); await page.waitForTimeout(300);
  assert.strictEqual(saves(calls).pop().args[0][0].set.shelf, 'Полиця 1');
  assert.ok((await txt(page, '#toast')).includes('Скасувати'));
});
test('books: пошук за автором → «Вибрати» → усі → на полицю → «Скасувати»', async ({ page, calls }) => {
  await tab(page, 'books');
  await page.fill('[data-input="bq"]', 'Дженніфер Тест'); await page.waitForTimeout(400);
  await page.click('[data-action="sel-on"]'); await page.waitForTimeout(150);
  await page.click('[data-action="sel-all"]'); await page.waitForTimeout(150);
  const n = (await page.$$('.srow.on')).length;
  assert.strictEqual(n, 6, 'вибрано ' + n);
  await page.click('[data-action="sel-pick"][data-f="shelf"]'); await page.waitForTimeout(100);
  await page.click('[data-action="sel-apply"][data-v="Полиця 2"]'); await page.waitForTimeout(300);
  const s1 = saves(calls).pop();
  assert.strictEqual(s1.args[0].length, 6); assert.ok(s1.args[0].every((c) => c.set.shelf === 'Полиця 2'));
  await page.click('#toast .undo'); await page.waitForTimeout(300);
  const s2 = saves(calls).pop();
  assert.strictEqual(s2.args[0].filter((c) => c.set.shelf === 'Полиця 1').length, 3);
  // вкладка інша → вибір скидається
  await tab(page, 'home'); await tab(page, 'books');
  assert.strictEqual((await page.$$('.selbar')).length, 0);
});
test('nav: внизу Головна · Покупки · ＋ · Читання · Бібліотека, «Я» — кружечок угорі', async ({ page }) => {
  const labels = await page.$$eval('#tabs .tab', (x) => x.map((b) => b.textContent.trim() || b.getAttribute('aria-label')));
  assert.deepStrictEqual(labels, ['Головна', 'Покупки', '＋', 'Читання', 'Бібліотека']);
  await page.click('#meav'); await page.waitForTimeout(200);
  assert.ok(await page.$('#meav.on'));
  await tab(page, 'kyiv');
  assert.strictEqual(await txt(page, '.subtabs button.on'), 'Полиці');
  await tab(page, 'reading');
  assert.deepStrictEqual(await page.$$eval('.subtabs button', (x) => x.map((b) => b.textContent)), ['План', 'Що читати']);
});
test('home: без плашок і перемикача, один рядок місяця, блок «Посилки»', async ({ page }) => {
  await tab(page, 'home');
  assert.strictEqual((await page.$$('#app .plaques, #app .hseg')).length, 0);
  const ml = await txt(page, '.mline');
  assert.ok(/витрачено/.test(ml) && /прочитано 2 з 5/.test(ml), ml);
  assert.ok((await txt(page, '#app')).includes('Посилки'));
});
test('plus: без «Чи є в мене?», порожнє «Далі» відкриває ручну форму', async ({ page }) => {
  await page.click('#tabs [data-action="plus"]'); await page.waitForTimeout(200);
  assert.ok(!(await txt(page, '#modal')).includes('Чи є в мене'));
  await page.click('#modal [data-action="plus-go"]'); await page.waitForTimeout(300);
  assert.ok(await page.$('#oi-title-0'), 'ручна форма');
});
test('card: одна головна дія за статусом, решта в «⋯»', async ({ page }) => {
  await tab(page, 'shelves');
  await page.click('.shtile[data-shjump="Полиця 2"]'); await page.waitForTimeout(150);
  await page.click('#modal .srow >> nth=0'); await page.waitForTimeout(200);
  assert.strictEqual((await page.$$('#modal .bacts .btn.p')).length, 1);
  assert.ok((await txt(page, '#modal .bacts .btn.p')).includes('Почати читати'));
  assert.ok(!(await txt(page, '#modal')).includes('Знайшла помилку'));
  await page.click('#modal .bmenu summary'); await page.waitForTimeout(100);
  assert.ok(await page.isVisible('#modal .bmlist [data-action="edit-book"]'));
});
test('me: без теплокарти й відзнак, налаштування одним пунктом; План без «Полиці місяця»', async ({ page }) => {
  await tab(page, 'me');
  assert.strictEqual((await page.$$('#app .phm, #app .phseg')).length, 0);
  assert.ok(!(await txt(page, '#app')).includes('Вигляд'));
  await page.click('[data-action="me-set"][data-v="set"]'); await page.waitForTimeout(150);
  const t = await txt(page, '#app');
  assert.ok(t.includes('Вигляд') && t.includes('Сповіщення') && t.includes('Мої місця'), t.slice(0, 200));
  await page.click('[data-action="me-set"][data-v=""]'); await page.waitForTimeout(150);
  assert.ok(!(await txt(page, '#app')).includes('Вигляд'));
  await tab(page, 'plan');
  assert.ok(!(await txt(page, '#app')).includes('Полиця грудня'));
});
test('plan: закинуту книгу можна знайти й додати в план місяця', async ({ page }) => {
  await tab(page, 'plan');
  await page.click('[data-action="plan-pick"]'); await page.waitForTimeout(150);
  await page.fill('[data-input="pq"]', 'Закинута'); await page.waitForTimeout(200);
  const t = await txt(page, '#pqres');
  assert.ok(t.includes('Закинута з датою') && t.includes('закинула'), t.slice(0, 200));
  await page.click('#pqres [data-action="plan-set"]'); await page.waitForTimeout(200);
  assert.ok((await txt(page, '#pqres')).includes('у плані'), await txt(page, '#pqres'));
});
test('offline: закладка без інтернету чекає в черзі й іде, коли зв\'язок є', async ({ page, calls }) => {
  await page.route('**/functions/v1/**', (r) => r.abort());
  await tab(page, 'shelves');
  await page.click('.shtile[data-shjump="Полиця 2"]'); await page.waitForTimeout(150);
  await page.click('#modal [data-action="sel-on"]'); await page.waitForTimeout(100);
  await page.click('#modal [data-action="sel-group"] >> nth=0'); await page.waitForTimeout(100);
  await page.click('#modal [data-action="sel-pick"][data-f="status"]'); await page.waitForTimeout(100);
  const before = saves(calls).length;
  await page.click('#modal [data-action="sel-apply"][data-v="читаю"]'); await page.waitForTimeout(400);
  const q = await page.evaluate(() => JSON.parse(localStorage.getItem('lb.queue') || '[]'));
  assert.strictEqual(q.length, 1, 'у черзі ' + q.length);
  await page.unroute('**/functions/v1/**');
  await page.evaluate(() => window.dispatchEvent(new Event('online'))); await page.waitForTimeout(600);
  assert.strictEqual(saves(calls).length, before + 1);
  assert.strictEqual(await page.evaluate(() => localStorage.getItem('lb.queue')), null);
});
test('tour: знайомство само відкривається раз і проходить усі кроки з підсвіткою', async ({ browser, srv }) => {
  for (const width of [375, 1280]) {
    const o = await open(browser, srv, make(), { width, tour: true });
    await o.page.waitForSelector('#tour .tcard', { timeout: 5000 });
    let n = 0, missed = [];
    for (;;) {
      n++;
      const step = await txt(o.page, '#tour .tstep');
      const [i, total] = step.split(' з ').map(Number);
      if (i > 1 && i < total && (await o.page.$('#tour .thole.none'))) missed.push(i + ': ' + await txt(o.page, '#tour .tcard b'));
      await o.page.click('#tour [data-tour="next"]'); await o.page.waitForTimeout(650);
      if (i === total || n > 20) break;
    }
    assert.ok(!(await o.page.$('#tour')), 'закрилось');
    assert.deepStrictEqual(missed, [], width + ': без підсвітки ' + missed.join('; '));
    assert.strictEqual(await o.page.evaluate(() => localStorage.getItem('lb.tour')), '2026-12-05');
    assert.deepStrictEqual(o.errors, []);
    await o.ctx.close();
  }
});
test('move: одиночні книги не вважаються однією серією', async ({ page }) => {
  await tab(page, 'shelves');
  const mv = await page.$('[data-action="move-open"]');
  if (!mv) return;
  await mv.click(); await page.waitForTimeout(200);
  const t = await txt(page, '#modal');
  assert.ok(!t.includes('Самотня одиночна') && !t.includes('до інших томів серії'), t.slice(0, 300));
});
test('move: «інша полиця…» не зберігає одразу', async ({ page, calls }) => {
  await tab(page, 'shelves');
  const mv = await page.$('[data-action="move-open"]');
  if (!mv) return;
  await mv.click(); await page.waitForTimeout(200);
  const sel = await page.$('#modal select[data-move]');
  if (!sel) return;
  const before = saves(calls).length;
  await sel.selectOption({ index: 1 }); await page.waitForTimeout(250);
  assert.strictEqual(saves(calls).length, before, 'зберегло без «✓ Переставила»');
  assert.ok((await txt(page, '#modal')).includes('✓ Переставила на «'));
});

/* ---------- загальне ---------- */
test('smoke: усі вкладки без помилок і без смуги вбік на 375 і 1280', async ({ browser, srv }) => {
  for (const width of [375, 1280]) {
    const o = await open(browser, srv, make(), { width });
    for (const t of ['home', 'wish', 'delivery', 'kyiv', 'plan', 'reading', 'shelves', 'books', 'series', 'me', 'money', 'stats']) {
      await tab(o.page, t);
      const w = await o.page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      assert.ok(w[0] <= w[1] + 1, `${width}/${t}: сторінка ширша за екран ${w}`);
    }
    assert.deepStrictEqual(o.errors, [], `${width}: помилки ${o.errors}`);
    await o.ctx.close();
  }
});

(async () => {
  const only = process.argv[2];
  const srv = await serve(), browser = await chromium.launch();
  let fail = 0, n = 0;
  for (const [name, fn] of Object.entries(TESTS)) {
    if (only && !name.startsWith(only)) continue;
    n++;
    const o = await open(browser, srv, make());
    try { await fn({ ...o, browser, srv }); console.log('✓', name); }
    catch (e) { fail++; console.log('✗', name, '\n   ', e.message); }
    await o.ctx.close();
  }
  await browser.close(); srv.close();
  console.log(`\n${n - fail} з ${n} пройшли`);
  process.exit(fail ? 1 : 0);
})();
