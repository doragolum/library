// Nookly (app/) як додаток на телефоні: спершу мережа (оновлення з'являються одразу), без інтернету — остання збережена копія.
// Запити до бази (інший домен) не кешуються. Сповіщення: той самий формат, що й у кореневому sw.js; натиск відкриває Nookly.
var CACHE = 'nookly-shell-v3';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k.indexOf('nookly-shell') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Обкладинки (18.12.2026): з книгарень і власні — спершу з пам'яті телефона, вдруге з'являються одразу. Не більше COV_MAX штук, найстаріші видаляються.
var COV = 'nookly-covers-v1', COV_MAX = 600;
function isCover(req, u) {
  if (req.destination !== 'image') return false;
  if (u.origin === self.location.origin) return /\/covers\//.test(u.pathname);
  return !/^\/(storage\/v1\/object\/sign|auth)/.test(u.pathname);
}
function covTrim(c) {
  return c.keys().then(function (ks) { var extra = ks.length - COV_MAX; return extra > 0 ? Promise.all(ks.slice(0, extra).map(function (k) { return c.delete(k); })) : 0; });
}
// сторінка каже, що картинка не відкрилась — прибираємо її з пам'яті, щоб наступного разу спробувати знову
self.addEventListener('message', function (e) { var u = e.data && e.data.covDel; if (u) caches.open(COV).then(function (c) { return c.delete(u); }); });
var corsOk = {};   // host → Promise<true|false>: перша картинка з сайту перевіряє, чи він дозволяє CORS; решта чекає відповіді, щоб не тягнути двічі
function covFetch(req) {
  var u = new URL(req.url), host = u.host;
  if (u.origin === self.location.origin) return fetch(req);
  var cors = function () { return fetch(req.url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { if (!r.ok) throw 0; return r; }); };
  if (!corsOk[host]) {
    var first = cors();
    corsOk[host] = first.then(function () { return true; }, function () { return false; });
    return first.catch(function () { return fetch(req); });
  }
  return corsOk[host].then(function (ok) { return ok ? cors().catch(function () { return fetch(req); }) : fetch(req); });
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (isCover(req, u)) {
    e.respondWith(caches.open(COV).then(function (c) {
      return c.match(req.url).then(function (hit) {
        if (hit) return hit;
        return covFetch(req).then(function (res) {
          if (res && (res.ok || res.type === 'opaque')) { var copy = res.clone(); c.put(req.url, copy).then(function () { return covTrim(c); }).catch(function () {}); }
          return res;
        });
      });
    }).catch(function () { return fetch(req); }));
    return;
  }
  if (u.origin !== self.location.origin) return;
  // сторінки й скрипти сайту — завжди свіжі з мережі, повз кеш браузера (GitHub Pages віддає їх із кешем на 10 хв)
  e.respondWith(fetch(req.mode === 'navigate' ? req.url : req, { cache: 'no-cache' }).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true });
  }));
});

// Сповіщення з додатку (16.11.2026; renotify — щоб нове з тією ж позначкою знову вискакувало банером, а не тихо замінювало старе): нагадування про релізи, посилки, серію читання — замість Телеграму.
self.addEventListener('push', function (e) {
  var m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = { title: 'Nookly', body: e.data ? e.data.text() : '' }; }
  // дані для панелі з кнопками на сайті (16.11): вид, книга, текст — натиск відкриває Nookly з цією панеллю
  var data = { k: m.kind || '', id: m.id || 0, t: m.title || '', b: m.body || '', tag: m.tag || '', open: m.open || '', acts: m.actions || [] };
  var opt = { body: m.body || '', tag: m.tag || undefined, renotify: !!m.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: data };
  // кнопки прямо в сповіщенні (Chrome на комп'ютері; айфон їх не показує)
  if (m.actions && m.actions.length) opt.actions = m.actions.slice(0, 2);
  e.waitUntil(self.registration.showNotification(m.title || 'Nookly', opt));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var d = e.notification.data || {};
  var o = d.k ? { k: d.k, id: d.id, t: d.t, b: d.b, tag: d.tag, acts: d.acts, do: e.action || '' } : (d.open || '');
  var hash = o ? '#open=' + encodeURIComponent(typeof o === 'string' ? o : JSON.stringify(o)) : '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) {
      if (cs[i].url.indexOf(self.registration.scope) === 0 && 'focus' in cs[i]) { cs[i].postMessage({ open: o }); return cs[i].focus(); }
    }
    return self.clients.openWindow(self.registration.scope + hash);
  }));
});
