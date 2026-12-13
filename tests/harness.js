// Тести сайту в Playwright на вигаданих даних (справжні дані сюди не потрапляють: репозиторій публічний).
// Запуск: node tests/run.js  (потрібен пакет playwright; у хмарному середовищі Claude він уже є)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

/** Відкриває сайт з даними `data` (форма як у lbApiData). Повертає сторінку, журнал запитів і помилки. */
async function open(browser, srv, data, opts = {}) {
  const width = opts.width || 393, mobile = width < 1000;
  const ctx = await browser.newContext({ viewport: { width, height: mobile ? 844 : 860 }, isMobile: mobile, hasTouch: mobile, locale: 'uk-UA', timezoneId: 'Europe/Amsterdam', serviceWorkers: 'block' });
  // знайомство з оновленням не показуємо в звичайних тестах (окремий тест вмикає його сам)
  if (!opts.tour) await ctx.addInitScript(() => { try { localStorage.setItem('lb.tour', '2026-12-05'); } catch (e) {} });
  const calls = [];
  await ctx.route('**/functions/v1/**', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}');
    calls.push(body);
    let out = {};
    if (body.fn === 'lbApiData') out = JSON.parse(JSON.stringify(data));
    else if (body.fn === 'lbApiSave') out = (body.args[0] || []).map((c) => ({ row: c.row, values: c.set }));
    else if (body.fn === 'lbApiMe') out = { uid: 1, role: 'owner', name: 'Тест', tg: true };
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, data: out }) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|goodreads|googleusercontent|openlibrary|media-amazon/, (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text()); });
  await page.goto('http://127.0.0.1:' + srv.address().port + '/old/?k=test', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#app') && document.querySelector('#app').innerText.length > 50, null, { timeout: 20000 });
  return { ctx, page, calls, errors };
}

/** Перемикає вкладку так само, як натиск на кнопку меню. */
async function tab(page, t) {
  await page.evaluate((t) => { const b = document.createElement('button'); b.setAttribute('data-tab', t); document.body.appendChild(b); b.click(); b.parentNode.removeChild(b); }, t);
  await page.waitForTimeout(120);
}

module.exports = { serve, open, tab, chromium };
