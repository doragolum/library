/* Nookly v2 (06.12.2026): новий сайт поруч зі старим. Дані ті самі (база Supabase, функція api: lbV2*). */
(function () {
  'use strict';
  var API_URL = window.LB_API_URL || '', AI_URL = window.LB_AI_URL || '';
  var KEY = '', SESSION = '';
  (function () {
    var m = /[?&]k=([^&#]+)/.exec(location.search);
    try {
      if (m) { KEY = decodeURIComponent(m[1]); localStorage.setItem('lb.k', KEY); } else KEY = localStorage.getItem('lb.k') || '';
      SESSION = localStorage.getItem('lb.session') || '';
    } catch (e) {}
  })();
  function api(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    var url = AI_URL && /^lbApi(Ai|AiParts|Genre|Tropes|FromLink|SeriesCheck|Official|CoverUpload|News)$/.test(fn) ? AI_URL : API_URL;
    var slow = /^lbApi(Ai|AiParts|FromLink)$/.test(fn), ctl = slow && window.AbortController ? new AbortController() : null, tmo = ctl ? setTimeout(function () { ctl.abort(); }, 70000) : 0;
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl ? ctl.signal : undefined,
      body: JSON.stringify({ fn: fn, args: args, key: KEY, session: KEY ? '' : SESSION, initData: '' }) })
      .then(function (r) { clearTimeout(tmo); return r.json(); }, function () { clearTimeout(tmo); throw new Error(ctl && ctl.signal.aborted ? 'Розпізнавання задовго не відповідає.' : 'Немає зв\'язку'); })
      .then(function (r) { if (!r || !r.ok) throw new Error(r && r.error ? r.error : 'Не вдалося'); return r.data; });
  }

  /* ---------- дрібниці ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(v) { return String(v || '').toLowerCase().replace(/ґ/g, 'г').replace(/['’`"ʼ«»]/g, '').replace(/[-–—.,:;!?()]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function uniq(a) { var s = {}; return a.filter(function (x) { if (x == null || x === '' || s[x]) return false; s[x] = 1; return true; }); }
  function money(n) { if (n == null || isNaN(n)) return '—'; return Math.round(n).toLocaleString('uk-UA').replace(/,/g, ' ') + ' грн'; }
  function nfmt(n) { return Math.round(n || 0).toLocaleString('uk-UA'); }
  function plural(n, a, b, c) { n = Math.abs(n) % 100; var d = n % 10; return n > 10 && n < 20 ? c : d === 1 ? a : d >= 2 && d <= 4 ? b : c; }
  function books(n) { return n + ' ' + plural(n, 'книга', 'книги', 'книг'); }
  var MONTHS = ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'];
  var MONTHS_IN = ['січні', 'лютому', 'березні', 'квітні', 'травні', 'червні', 'липні', 'серпні', 'вересні', 'жовтні', 'листопаді', 'грудні'];
  var MSHORT = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
  function dShort(d) { if (!d) return ''; var p = String(d).split('-'); return p[2] + '.' + p[1] + (p[0] !== TODAY.slice(0, 4) ? '.' + p[0] : ''); }
  function localToday() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addDays(d, n) { var t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); }
  function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
  var TODAY = localToday(), MONTH = TODAY.slice(0, 7);
  var toastT;
  function toast(m, bad) { var t = $('#toast'); t.textContent = m; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(function () { t.className = ''; }, bad ? 4500 : 2600); }
  var I = {
    home: '<svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v9H4z"/></svg>',
    shop: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    lib: '<svg viewBox="0 0 24 24"><path d="M5 4v16M9 4v16M13 5l4 15M19 4v16"/></svg>',
    read: '<svg viewBox="0 0 24 24"><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/></svg>',
    me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  /* ---------- дані ---------- */
  var D = null, S = null;
  var CACHE = 'lb.v2.data';
  function load() {
    $('#sync').textContent = 'оновлюю…';
    if (!D) { try { var c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (c && c.books) { D = c; derive(); render(); } } catch (e) {} }
    if (!KEY && !SESSION) { $('#app').innerHTML = '<div class="empty">Відкрий новий сайт зі свого особистого посилання (з <b>?k=</b>) або спершу увійди у <a href="../">старому сайті</a>, тоді тут усе відкриється само.</div>'; $('#sync').textContent = ''; return Promise.resolve(); }
    return api('lbV2Data').then(function (d) {
      D = d; TODAY = localToday(); MONTH = TODAY.slice(0, 7);
      try { localStorage.setItem(CACHE, JSON.stringify(d)); } catch (e) { try { localStorage.removeItem(CACHE); } catch (e2) {} }
      $('#sync').textContent = '';
      derive(); render(); fillLoad();
    }).catch(function (e) { $('#sync').textContent = D ? 'офлайн' : ''; if (!D) $('#app').innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; else toast(e.message, true); });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && D && Date.now() - (S && S.at || 0) > 120000) load(); });

  /* похідні: швидкі довідники, гроші, серії, автори */
  function derive() {
    var s = { at: Date.now(), book: {}, series: {}, author: {}, place: {}, order: {}, parcel: {}, authorsOf: {}, booksOfAuthor: {}, kids: {} };
    D.books.forEach(function (b) { s.book[b.id] = b; b.genres = b.genres || []; b.tags = b.tags || []; });
    D.series.forEach(function (x) { s.series[x.id] = x; });
    D.authors.forEach(function (a) { s.author[a.id] = a; });
    D.places.forEach(function (p) { s.place[p.id] = p; (s.kids[p.parent_id || 0] = s.kids[p.parent_id || 0] || []).push(p); });
    Object.keys(s.kids).forEach(function (k) { s.kids[k].sort(function (a, b) { return a.pos - b.pos || a.id - b.id; }); });
    D.orders.forEach(function (o) { s.order[o.id] = o; o.books = []; });
    D.parcels.forEach(function (p) { s.parcel[p.id] = p; p.books = []; });
    D.bookAuthors.slice().sort(function (a, b) { return a.pos - b.pos; }).forEach(function (x) {
      if (!s.book[x.book_id] || !s.author[x.author_id]) return;
      (s.authorsOf[x.book_id] = s.authorsOf[x.book_id] || []).push(x.author_id);
      (s.booksOfAuthor[x.author_id] = s.booksOfAuthor[x.author_id] || []).push(s.book[x.book_id]);
    });
    D.books.forEach(function (b) {
      if (b.order_id && s.order[b.order_id]) s.order[b.order_id].books.push(b);
      if (b.parcel_id && s.parcel[b.parcel_id]) s.parcel[b.parcel_id].books.push(b);
    });
    s.cities = (s.kids[0] || []).filter(function (p) { return p.kind === 'city'; });
    s.home = s.cities.filter(function (c) { return c.name !== 'Київ'; })[0] || s.cities[0] || null;
    s.kyiv = s.cities.filter(function (c) { return c.name === 'Київ'; })[0] || null;
    S = s;
    D.books.forEach(function (b) { b.$cost = bookCost(b); });
  }
  var isLib = function (b) { return b.stage === 'library'; };
  var isWish = function (b) { return b.stage === 'wish'; };
  var isWay = function (b) { return ['ordered', 'ttn', 'shipped', 'delivered'].indexOf(b.stage) !== -1; };
  var isGone = function (b) { return b.stage === 'sold' || b.stage === 'gifted'; };
  function cityOf(pid) { var p = S.place[pid], g = 0; while (p && p.kind !== 'city' && g++ < 10) p = S.place[p.parent_id]; return p || null; }
  function placePath(pid) { var out = [], p = S.place[pid], g = 0; while (p && g++ < 10) { out.unshift(p); p = S.place[p.parent_id]; } return out; }
  function placeName(pid, short) {
    var path = placePath(pid); if (!path.length) return 'Без місця';
    if (short) return path.slice(-2).map(function (p) { return p.name; }).join(' · ');
    return path.map(function (p) { return p.name; }).join(' · ');
  }
  function inKyiv(b) { var c = cityOf(b.place_id); return isLib(b) && !!c && S.kyiv && c.id === S.kyiv.id; }
  function needsShelf(b) { return isLib(b) && S.home && b.place_id === S.home.id; }
  function seriesOf(b) { return b.series_id ? S.series[b.series_id] : null; }
  function serTotal(x) { return x ? (x.main_total || x.total || null) : null; }
  function isNovella(b) { return b.series_num != null && Math.floor(b.series_num) !== Number(b.series_num); }

  /* ціна книги для грошей: своя ціна + частка доставки − частка знижки замовлення */
  function bookCost(b) {
    if (b.cost != null) return Number(b.cost);
    if (b.price == null) return null;
    var o = b.order_id ? S.order[b.order_id] : null;
    if (!o) return Number(b.price);
    var sum = o.books.reduce(function (t, x) { return t + (Number(x.price) || 0); }, 0), n = o.books.length || 1;
    var c = Number(b.price);
    if (o.discount && sum) c -= Number(o.discount) * (Number(b.price) || 0) / sum;
    if (o.delivery) c += Number(o.delivery) / n;
    return Math.round(c * 100) / 100;
  }
  function orderTotal(o) {
    var sum = o.books.reduce(function (t, x) { return t + (Number(x.price) || 0); }, 0);
    return sum - (Number(o.discount) || 0) + (Number(o.delivery) || 0);
  }
  /* витрати: кожна сума — у день оплати */
  function spending() {
    var out = [];
    D.orders.forEach(function (o) {
      if (!o.books.length) return;
      var day = o.paid_on || (o.pay_kind === 'post' ? null : o.ordered_on);
      out.push({ day: day, sum: orderTotal(o), what: (o.shop || 'Замовлення') + (o.order_no ? ' №' + o.order_no : ''), order: o, unpaid: !day });
    });
    D.books.forEach(function (b) {
      if (b.order_id && S.order[b.order_id]) return;
      if (isWish(b) || b.price == null || !Number(b.price)) return;
      var day = b.bought_on || b.ordered_on; if (!day) return;
      out.push({ day: day, sum: Number(b.price), what: b.title, book: b });
    });
    D.parcels.forEach(function (p) {
      var v = p.cost_uah != null ? Number(p.cost_uah) : p.currency === 'UAH' && p.cost != null ? Number(p.cost) : null;
      if (v == null) return;
      out.push({ day: p.got_on || p.sent_on, sum: v, what: p.kind === 'kyiv' ? 'Посилка з Києва' : 'Посилка ' + (p.ttn || ''), parcel: p });
    });
    return out;
  }
  function spentIn(month) { return spending().filter(function (x) { return x.day && x.day.slice(0, 7) === month; }).reduce(function (t, x) { return t + x.sum; }, 0); }

  /* прочитання: дата «прочитано» + перечитування */
  function readEvents() {
    var out = [];
    D.books.forEach(function (b) {
      if (b.read_status === 'прочитано' && b.finished_on) out.push({ day: b.finished_on, b: b });
      (b.rereads || []).forEach(function (d) { if (d && d !== b.finished_on) out.push({ day: d, b: b }); });
    });
    return out;
  }
  function readsIn(prefix) { return readEvents().filter(function (e) { return e.day.slice(0, prefix.length) === prefix; }); }

  /* ---------- маршрути ---------- */
  var R = { tab: 'today', sub: {}, q: '', sel: null, view: {} };
  var TABS = [
    { id: 'today', name: 'Сьогодні', icon: I.home },
    { id: 'shop', name: 'Покупки', icon: I.shop, subs: [['wish', 'Бажанки'], ['orders', 'Замовлення'], ['money', 'Гроші']] },
    { id: 'add', name: '', icon: I.plus },
    { id: 'lib', name: 'Бібліотека', icon: I.lib, subs: [['books', 'Книги'], ['home', 'Дім'], ['authors', 'Автори'], ['series', 'Серії']] },
    { id: 'read', name: 'Читання', icon: I.read, subs: [['plan', 'План'], ['pick', 'Що почитати']] }
  ];
  function fromHash() {
    var h = location.hash.replace(/^#/, '').split('/');
    var t = TABS.filter(function (x) { return x.id === h[0] && x.id !== 'add'; })[0];
    R.tab = t ? t.id : 'today';
    if (t && t.subs && h[1]) R.sub[t.id] = h[1];
    subOk(R.tab);
  }
  function subOk(tab) {
    var t = TABS.filter(function (x) { return x.id === tab; })[0];
    if (t && t.subs && !t.subs.some(function (s) { return s[0] === R.sub[tab]; })) R.sub[tab] = t.subs[0][0];
  }
  function go(tab, sub, push) {
    R.tab = tab; if (sub) R.sub[tab] = sub; subOk(tab); R.sel = null;
    var h = '#' + tab + (R.sub[tab] ? '/' + R.sub[tab] : '');
    if (location.hash !== h) history[push === false ? 'replaceState' : 'pushState'](null, '', h);
    render(); window.scrollTo(0, 0);
  }
  var SKIP_POP = 0;
  window.addEventListener('popstate', function () { if (SKIP_POP > 0) { SKIP_POP--; return; } if (closeSheet(true)) return; fromHash(); render(); });

  function navHtml(side) {
    return TABS.map(function (t) {
      if (t.id === 'add') return '<button class="' + (side ? 'add' : 'plus') + '" data-a="add" aria-label="Додати">' + t.icon + (side ? 'Додати' : '') + '</button>';
      return '<button data-a="tab" data-v="' + t.id + '" class="' + (R.tab === t.id ? 'on' : '') + '">' + t.icon + '<span>' + t.name + '</span></button>';
    }).join('');
  }
  function segHtml(tab) {
    var t = TABS.filter(function (x) { return x.id === tab; })[0];
    if (!t || !t.subs) return '';
    return '<div class="seg">' + t.subs.map(function (s) { return '<button data-a="sub" data-v="' + s[0] + '" class="' + (R.sub[tab] === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div>';
  }
  function render() {
    applyTheme();
    $('#tabs').innerHTML = navHtml(false);
    $('#sidenav').innerHTML = navHtml(true);
    if (!D) return;
    subOk(R.tab);
    var t = TABS.filter(function (x) { return x.id === R.tab; })[0];
    $('#ttl').textContent = R.tab === 'today' ? 'Nookly' : t.name;
    var html = '';
    try {
      if (R.tab === 'today') html = viewToday();
      else html = segHtml(R.tab) + VIEWS[R.tab + '.' + R.sub[R.tab]]();
    } catch (e) { html = '<div class="empty">Помилка показу: ' + esc(e.message) + '</div>'; console.error(e); }
    $('#app').innerHTML = html + selBar();
  }
  var VIEWS = {};

  /* ---------- тема ---------- */
  function settings() { return (D && D.settings) || {}; }
  function applyTheme() {
    var st = settings(), loc = {};
    try { loc = JSON.parse(localStorage.getItem('lb.v2.look') || '{}'); } catch (e) {}
    var theme = loc.theme || st.theme || 'denim', dark = loc.dark || st.dark || 'auto';
    var night = dark === 'night' || (dark === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    var h = document.documentElement; h.setAttribute('data-theme', theme); h.classList.toggle('night', !!night);
    var m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle(h).getPropertyValue('--bg').trim() || '#f7f7f5';
  }
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  /* ---------- спільні шматки ---------- */
  function cov(b, cls) {
    var st = b.cover ? ' style="background-image:url(&quot;' + esc(b.cover) + '&quot;)"' : '';
    return '<div class="cv ' + (cls || '') + '"' + st + '>' + (b.cover ? '' : esc(String(b.title || '').slice(0, 40))) + '</div>';
  }
  function serLine(b) { var x = seriesOf(b); return x ? x.name + (b.series_num != null ? ' #' + String(b.series_num).replace(/\.0+$/, '') : '') : ''; }
  function stagePill(b) {
    if (isWish(b)) {
      if (b.sale_status === 'Є у продажу') return '<span class="pill p-ok">є в продажу</span>';
      if (b.release && b.release >= TODAY && daysBetween(TODAY, b.release) <= 14) return '<span class="pill p-w">вийде ' + dShort(b.release) + '</span>';
      return '';
    }
    if (b.stage === 'ordered') return '<span class="pill p-n">замовлено ' + dShort(b.ordered_on) + '</span>';
    if (b.stage === 'ttn' || b.stage === 'shipped') return '<span class="pill p-w">Нова пошта</span>';
    if (b.stage === 'delivered') return '<span class="pill p-ok">можна забирати</span>';
    if (b.stage === 'sold') return '<span class="pill p-n">продана</span>';
    if (b.stage === 'gifted') return '<span class="pill p-n">подарована</span>';
    if (b.lent_to) return '<span class="pill p-w">у ' + esc(b.lent_to) + '</span>';
    if (inKyiv(b)) return '<span class="pill p-a">у Києві</span>';
    if (needsShelf(b)) return '<span class="pill p-b">розкласти</span>';
    if (b.read_status === 'читаю') return '<span class="pill p-a">читаю</span>';
    return '';
  }
  function bookRow(b, extra) {
    var sel = R.sel ? '<span class="ck' + (R.sel[b.id] ? ' on' : '') + '">' + (R.sel[b.id] ? '✓' : '') + '</span>' : '';
    return '<div class="card tap row" data-a="' + (R.sel ? 'pick' : 'book') + '" data-id="' + b.id + '">' + sel + cov(b) +
      '<div class="g"><div class="t1">' + esc(b.title) + '</div><div class="t2">' + esc([b.author, serLine(b)].filter(Boolean).join(' · ')) + '</div>' +
      (extra != null ? '<div class="xs mut">' + extra + '</div>' : '') + '</div>' + stagePill(b) + '</div>';
  }
  function coverGrid(list) {
    return '<div class="covers' + (R.sel ? ' sel' : '') + '">' + list.map(function (b) {
      var sel = R.sel ? '<span class="ck' + (R.sel[b.id] ? ' on' : '') + '">' + (R.sel[b.id] ? '✓' : '') + '</span>' : '';
      return '<div class="it" data-a="' + (R.sel ? 'pick' : 'book') + '" data-id="' + b.id + '" style="position:relative">' + sel + cov(b) + '<div class="tt">' + esc(b.title) + '</div><div class="au">' + esc(b.author) + '</div></div>';
    }).join('') + '</div>';
  }
  function more(list, n, key) {
    var lim = R.view[key] || n;
    return { list: list.slice(0, lim), btn: list.length > lim ? '<div class="btns"><button class="btn w" data-a="more" data-v="' + key + '" data-n="' + (lim + n) + '">Показати ще ' + Math.min(n, list.length - lim) + ' з ' + (list.length - lim) + '</button></div>' : '' };
  }
  /* редагування на місці: data-a="ed" data-t=таблиця data-id data-f=поле data-k=тип */
  function ed(table, id, field, value, shown, kind) {
    var empty = value == null || value === '';
    return '<button class="ed' + (empty ? ' empty-v' : '') + '" data-a="ed" data-t="' + table + '" data-id="' + id + '" data-f="' + field + '" data-k="' + (kind || 'text') + '">' + (empty ? (shown || 'вписати') : (shown != null ? shown : esc(value))) + '</button>';
  }

  /* ---------- шторка ---------- */
  var SHEETS = [];
  function openSheet(html, onClose) {
    var el = document.createElement('div');
    el.innerHTML = '<div class="dim" data-a="close"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>';
    $('#layer').appendChild(el);
    SHEETS.push({ el: el, onClose: onClose });
    var sh = $('.sheet', el), y0 = null;
    sh.addEventListener('touchstart', function (e) { y0 = sh.scrollTop <= 0 && e.touches[0].clientY - sh.getBoundingClientRect().top < 90 ? e.touches[0].clientY : null; }, { passive: true });
    sh.addEventListener('touchmove', function (e) { if (y0 == null) return; var d = e.touches[0].clientY - y0; sh.style.transform = d > 0 ? 'translateY(' + d + 'px)' : ''; }, { passive: true });
    sh.addEventListener('touchend', function (e) { if (y0 == null) return; var d = e.changedTouches[0].clientY - y0; y0 = null; sh.style.transform = ''; if (d > 80 && sheetTop() === el) closeSheet(); });
    history.pushState({ sheet: SHEETS.length }, '', location.href);
    var f = $('input:not([type=hidden]),textarea', el); if (f && f.dataset.focus) setTimeout(function () { f.focus(); }, 60);
    return el;
  }
  function sheetTop() { return SHEETS.length ? SHEETS[SHEETS.length - 1].el : null; }
  function refillSheet(html) { var el = sheetTop(); if (el) $('.sheet', el).innerHTML = '<div class="grab"></div>' + html; }
  function closeSheet(fromPop) {
    if (!SHEETS.length) return false;
    var s = SHEETS.pop(); s.el.remove(); if (s.onClose) s.onClose();
    if (!fromPop) { SKIP_POP++; history.back(); }
    return true;
  }
  function closeAll() { while (SHEETS.length) { var s = SHEETS.pop(); s.el.remove(); } }
  function head(t, sub) { return '<div class="shd"><h2>' + t + '</h2><button class="ib" data-a="close" aria-label="Закрити">' + I.x + '</button></div>' + (sub ? '<div class="mut sm" style="margin:-4px 0 10px">' + sub + '</div>' : ''); }

  /* ---------- збереження ---------- */
  function saveBook(id, set, msg) {
    var b = S.book[id], old = {};
    Object.keys(set).forEach(function (k) { old[k] = b[k]; b[k] = set[k]; });
    derive(); refreshAll();
    return api('lbV2Set', { table: 'books', id: id, set: set }).then(function (r) {
      if (r && r.book) { var nb = r.book; Object.keys(nb).forEach(function (k) { b[k] = nb[k]; }); b.genres = b.genres || []; b.tags = b.tags || []; }
      if (set.author != null) return load();
      derive(); refreshAll(); if (msg) toast(msg);
    }).catch(function (e) { Object.keys(old).forEach(function (k) { b[k] = old[k]; }); derive(); refreshAll(); toast(e.message, true); });
  }
  function saveRow(table, id, set, msg) {
    var arr = { series: D.series, authors: D.authors, places: D.places, orders: D.orders, parcels: D.parcels }[table];
    var row = arr.filter(function (x) { return x.id === id; })[0];
    if (row) Object.keys(set).forEach(function (k) { row[k] = set[k]; });
    derive(); refreshAll();
    return api('lbV2Set', { table: table, id: id, set: set }).then(function (r) {
      if (r && r.row && row) Object.keys(r.row).forEach(function (k) { row[k] = r.row[k]; });
      if (table === 'authors' || table === 'places') return load().then(function () { if (msg) toast(msg); });
      derive(); refreshAll(); if (msg) toast(msg);
    }).catch(function (e) { toast(e.message, true); load(); });
  }
  var SHEET_RENDER = null;
  function refreshAll() { render(); if (SHEET_RENDER && SHEETS.length) SHEET_RENDER(); }

  /* редактор одного поля */
  var FIELD = {
    title: 'Назва', author: 'Автор (кілька — через кому)', orig_title: 'Оригінальна назва', series_num: 'Номер у серії', publisher: 'Видавництво', lang: 'Мова', pages: 'Сторінок',
    price: 'Ціна, грн', cost: 'Скільки коштувала мені, грн', sale_status: 'Наявність у продажу', release: 'Дата виходу', shop: 'Магазин', order_no: 'Номер замовлення',
    ordered_on: 'Дата замовлення', ttn: 'ТТН Нової пошти', bought_on: 'Дата покупки', started_on: 'Почала читати', finished_on: 'Дочитала', rating: 'Оцінка',
    lent_to: 'Кому позичила', lent_on: 'Коли позичила', return_by: 'Повернути до', sold_on: 'Дата продажу', sold_price: 'Ціна продажу, грн', plan_month: 'План: місяць (РРРР-ММ)',
    isbn: 'ISBN', cover: 'Обкладинка (посилання)', source_url: 'Посилання на книгу', genre: 'Головний жанр', name: 'Назва', total: 'Томів усього', main_total: 'Основних томів',
    extra_total: 'Новел і додаткових', discount: 'Знижка, грн', delivery: 'Доставка, грн (0 — безкоштовна)', paid_on: 'Оплатила', expected_on: 'Очікую', note: 'Примітка',
    cost_uah: 'У гривнях', got_on: 'Отримала', sent_on: 'Відправили', currency: 'Валюта', aliases: 'Інші написання'
  };
  function editField(t) {
    var table = t.dataset.t, id = Number(t.dataset.id), f = t.dataset.f, kind = t.dataset.k || 'text';
    var row = table === 'books' ? S.book[id] : (table === 'series' ? S.series[id] : table === 'orders' ? S.order[id] : table === 'parcels' ? S.parcel[id] : table === 'authors' ? S.author[id] : S.place[id]);
    if (!row) return;
    var v = row[f]; if (Array.isArray(v)) v = v.join(', ');
    var type = kind === 'date' ? 'date' : kind === 'num' ? 'text' : 'text', im = kind === 'num' ? ' inputmode="decimal"' : '';
    var input = kind === 'long' ? '<textarea id="edv">' + esc(v) + '</textarea>' :
      kind === 'sale' ? '<select id="edv">' + ['', 'Є у продажу', 'Анонс', 'Передзамовлення', 'Немає у продажу', 'Не видана'].map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>' :
      '<input id="edv" type="' + type + '"' + im + ' value="' + esc(v == null ? '' : v) + '" data-focus="1" enterkeyhint="done">';
    openSheet(head(FIELD[f] || f) + '<label class="fld">' + input + '</label><div class="btns"><button class="btn p" data-a="edsave" data-t="' + table + '" data-id="' + id + '" data-f="' + f + '" data-k="' + kind + '">Зберегти</button>' +
      (v != null && v !== '' ? '<button class="btn" data-a="edclear" data-t="' + table + '" data-id="' + id + '" data-f="' + f + '">Очистити</button>' : '') + '</div>');
  }
  function edCommit(t, clear) {
    var table = t.dataset.t, id = Number(t.dataset.id), f = t.dataset.f, kind = t.dataset.k, el = $('#edv', sheetTop());
    var v = clear ? null : el.value.trim();
    if (!clear && kind === 'num') { v = v.replace(/\s|грн/g, '').replace(',', '.'); if (v === '') v = null; else if (isNaN(Number(v))) return toast('Тут потрібне число', true); else v = Number(v); }
    if (!clear && (f === 'aliases' || f === 'tags' || f === 'genres')) v = v ? v.split(/\s*,\s*/).filter(Boolean) : [];
    if (v === '') v = null;
    var set = {}; set[f] = v;
    closeSheet();
    if (table === 'books') saveBook(id, set, 'Збережено'); else saveRow(table, id, set, 'Збережено');
  }

  /* ---------- «Чого бракує» (06.12): пропуски й знахідки з книгарень, записується лише після «Так» ---------- */
  var FILL = { miss: {}, props: {}, n: 0, books: 0, at: 0 };
  var FILLN = { genre: 'жанр', cover: 'обкладинка', isbn: 'ISBN', description: 'опис', pages: 'сторінок', orig_title: 'оригінальна назва', publisher: 'видавництво' };
  function fillLoad() {
    return api('lbFillList').then(function (d) {
      var f = { miss: {}, props: {}, n: 0, books: 0, at: Date.now() };
      d.books.forEach(function (b) { if (b.miss.length) { f.miss[b.id] = b.miss; f.books++; } });
      d.proposals.forEach(function (p) { (f.props[p.book_id] = f.props[p.book_id] || []).push(p); f.n++; });
      FILL = f;
      refreshAll();
    }).catch(function () {});
  }
  function fillSoon() { setTimeout(function () { var n = FILL.n; fillLoad().then(function () { if (FILL.n > n) toast('Знайшла, чим доповнити нові книги: глянь у картці'); }); }, 20000); }
  function cap(t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
  function fillMiss(id) { return FILL.miss[id] || []; }
  function fillBlock(id) {
    var ps = FILL.props[id] || [], miss = fillMiss(id).filter(function (f) { return !ps.some(function (p) { return p.field === f; }); });
    if (!ps.length && !miss.length) return '';
    var h = '<div class="h2">' + (ps.length ? 'Знайшла, чим доповнити' : 'Бракує') + '</div><div class="card" style="background:var(--ws);border-color:transparent">';
    h += ps.map(function (p) {
      var fix = p.old_value != null && p.old_value !== '';
      var val = p.field === 'cover' ? '<span class="cv sm" style="display:inline-block;vertical-align:middle;width:40px;height:60px;background-image:url(&quot;' + esc(p.new_value) + '&quot;)"></span>' : p.new_value === '' ? 'прибрати' : esc(p.field === 'description' ? p.new_value.slice(0, 220) + (p.new_value.length > 220 ? '…' : '') : p.new_value);
      return '<div class="kv" style="align-items:flex-start;gap:10px"><div class="g"><div class="sm"><b>' + cap(FILLN[p.field] || p.field) + '</b>' + (fix ? ' <span class="pill p-b">виправити</span>' : '') + '</div>' +
        (fix ? '<div class="xs mut">було: ' + esc(String(p.old_value).slice(0, 120)) + (String(p.old_value).length > 120 ? '…' : '') + '</div>' : '') +
        '<div class="sm">' + (fix ? 'стане: ' : '') + val + '</div>' +
        '<div class="xs mut">' + (p.url ? '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.source || 'джерело') + ' ↗</a>' : esc(p.source || '')) + (p.note ? ' · ' + esc(p.note) : '') + '</div></div>' +
        '<div class="btns" style="margin:0;flex:none"><button class="btn p sm" data-a="fillyes" data-id="' + p.id + '">Так</button><button class="btn sm" data-a="fillno" data-id="' + p.id + '">Ні</button></div></div>';
    }).join('');
    if (miss.length) h += '<div class="sm" style="margin-top:6px">Ще бракує: ' + miss.map(function (f) { return FILLN[f] || f; }).join(', ') + '</div>' +
      '<div class="btns"><button class="btn sm" data-a="fillrun" data-id="' + id + '">Пошукати в книгарнях</button><span class="xs mut" style="align-self:center">або впиши сама в «Деталях»</span></div>';
    return h + '</div>';
  }
  function fillDecide(pid, ok, btn) {
    if (btn) btn.disabled = true;
    return api('lbFillDecide', ok ? { ok: [pid] } : { no: [pid] }).then(function (r) {
      Object.keys(FILL.props).forEach(function (k) { FILL.props[k] = FILL.props[k].filter(function (p) { return p.id !== pid; }); if (!FILL.props[k].length) delete FILL.props[k]; });
      FILL.n = Math.max(0, FILL.n - 1);
      toast(ok ? (r.saved ? 'Записала ✓' : 'Поле вже заповнене, пропустила') : 'Добре, не беру');
      if (ok) load(); else if (SHEET_RENDER) SHEET_RENDER();
    }).catch(function (e) { toast(e.message, true); if (btn) btn.disabled = false; });
  }

  /* ---------- картка книги ---------- */
  var CARD = { id: null, desc: {} };
  function openBook(id) {
    CARD.id = id;
    SHEET_RENDER = function () { var el = sheetTop(); if (el && el.dataset.book) refillSheet(bookCard(CARD.id)); };
    var el = openSheet(bookCard(id), function () { SHEET_RENDER = null; });
    el.dataset.book = '1';
    if (!CARD.desc[id]) api('lbV2Book', { id: id }).then(function (r) { CARD.desc[id] = r; if (CARD.id === id && sheetTop() === el) refillSheet(bookCard(id)); }).catch(function () {});
  }
  function kvRow(label, html) { return '<div class="kv"><span class="mut">' + label + '</span><b>' + html + '</b></div>'; }
  function bookCard(id) {
    var b = S.book[id]; if (!b) return head('Книги немає');
    var x = seriesOf(b), au = (S.authorsOf[id] || []).map(function (aid) { return '<button class="lnk" data-a="author" data-id="' + aid + '">' + esc(S.author[aid].name) + '</button>'; }).join(', ');
    var h = head('');
    h += '<div class="row" style="align-items:flex-start"><div data-a="cover" data-id="' + id + '" style="cursor:pointer">' + cov(b, 'lg') + '</div><div class="g">' +
      '<div class="h1" style="margin:0 0 6px;font-size:20px">' + esc(b.title) + '</div>' +
      '<div>' + (au || esc(b.author)) + '</div>' +
      (x ? '<div class="sm"><button class="lnk" data-a="series" data-id="' + x.id + '">' + esc(x.name) + '</button>' + (b.series_num != null ? ' · ' + ed('books', id, 'series_num', b.series_num, '#' + String(b.series_num).replace(/\.0+$/, ''), 'num') + ' з ' + (serTotal(x) || '?') : '') + (isNovella(b) ? ' · новела' : '') + '</div>' : '') +
      '<div class="btns" style="margin:8px 0 0">' + (isLib(b) ? '<button class="btn sm" data-a="moveone" data-id="' + id + '">📍 ' + esc(placeName(b.place_id, true)) + (b.place_pos ? ' · ' + b.place_pos : '') + '</button>' : '') + stagePill(b) + '</div>' +
      '</div></div>';
    h += fillBlock(id);
    if (isLib(b) || isGone(b)) {
      var rs = b.read_status || 'не читала';
      h += '<div class="stat4">' + ['не читала', 'читаю', 'прочитано', 'закинула'].map(function (s) { return '<button data-a="rstat" data-id="' + id + '" data-v="' + s + '" class="' + (rs === s ? 'on' : '') + '">' + s + '</button>'; }).join('') + '</div>';
      if (rs === 'прочитано') h += '<div class="row"><span class="stars">' + [1, 2, 3, 4, 5].map(function (n) { return '<button data-a="rate" data-id="' + id + '" data-v="' + n + '" class="' + ((b.rating || 0) >= n ? 'on' : '') + '" aria-label="' + n + '">★</button>'; }).join('') + '</span><span class="sm mut">дочитала ' + ed('books', id, 'finished_on', b.finished_on, null, 'date') + '</span></div>' +
        '<div class="btns"><button class="btn sm" data-a="reread" data-id="' + id + '">Перечитую</button></div>';
      if (rs === 'читаю') h += '<div class="btns"><button class="btn p" data-a="rstat" data-id="' + id + '" data-v="прочитано">Дочитала</button><span class="sm mut" style="align-self:center">почала ' + ed('books', id, 'started_on', b.started_on, null, 'date') + '</span></div>';
      if (rs === 'не читала' && isLib(b)) h += '<div class="btns"><button class="btn p" data-a="rstat" data-id="' + id + '" data-v="читаю">Почати читати</button><button class="btn" data-a="plan" data-id="' + id + '">' + (b.plan_month === MONTH ? 'У плані на ' + MONTHS[+MONTH.slice(5) - 1] + ' ✓' : 'У план на ' + MONTHS[+MONTH.slice(5) - 1]) + '</button></div>';
      if (b.rereads && b.rereads.length) h += '<div class="xs mut">Прочитання раніше: ' + b.rereads.map(dShort).join(', ') + '</div>';
    }
    if (isWish(b)) {
      h += '<div class="seg" style="margin-top:12px">' + ['Хочу купити', 'На майбутнє'].map(function (k) { return '<button data-a="wkind" data-id="' + id + '" data-v="' + k + '" class="' + (b.wish_kind === k ? 'on' : '') + '">' + k + '</button>'; }).join('') + '</div>' +
        '<div class="btns"><button class="btn p" data-a="order" data-id="' + id + '">Замовила</button><button class="btn" data-a="gotwish" data-id="' + id + '">Уже маю</button></div>';
    }
    if (isWay(b)) {
      var o = b.order_id ? S.order[b.order_id] : null;
      h += '<div class="card" style="margin-top:12px">' + wayTrack(b) + (o ? '<button class="lnk" data-a="orderc" data-id="' + o.id + '">Замовлення ' + esc(o.shop || '') + (o.order_no ? ' №' + esc(o.order_no) : '') + ' →</button>' : '') + '</div>';
    }
    // гроші й дані
    h += '<div class="h2">Гроші</div><div class="card">' +
      kvRow(isWish(b) ? 'Ціна зараз' : 'Ціна', ed('books', id, 'price', b.price, b.price != null ? money(b.price) : null, 'num')) +
      (!isWish(b) ? kvRow('Мені коштувала', ed('books', id, 'cost', b.cost, b.$cost != null ? money(b.$cost) + (b.cost == null && b.order_id ? ' <span class="xs mut">(зі знижкою й доставкою)</span>' : '') : null, 'num')) : '') +
      (isWish(b) ? kvRow('Вихід', ed('books', id, 'release', b.release, b.release ? dShort(b.release) : null, 'date')) + kvRow('У продажу', ed('books', id, 'sale_status', b.sale_status, null, 'sale')) : '') +
      (!isWish(b) ? kvRow('Куплена', ed('books', id, 'bought_on', b.bought_on, b.bought_on ? dShort(b.bought_on) : null, 'date')) : '') +
      (inKyiv(b) ? kvRow('Пріоритет посилки', prioBtns(b)) : '') +
      kvRow('Магазин', ed('books', id, 'shop', b.shop)) +
      (b.stage === 'sold' ? kvRow('Продала', ed('books', id, 'sold_on', b.sold_on, b.sold_on ? dShort(b.sold_on) : null, 'date') + ' за ' + ed('books', id, 'sold_price', b.sold_price, b.sold_price != null ? money(b.sold_price) : null, 'num')) : '') +
      '</div>';
    if (isLib(b)) {
      h += '<div class="btns">' + (b.lent_to ? '<button class="btn" data-a="returned" data-id="' + id + '">Повернули від ' + esc(b.lent_to) + '</button>' : '<button class="btn" data-a="lend" data-id="' + id + '">Позичити</button>') +
        '<button class="btn" data-a="sell" data-id="' + id + '">Продала</button><button class="btn" data-a="give" data-id="' + id + '">Подарувала</button></div>';
      if (b.lent_to) h += '<div class="sm mut">Позичила ' + esc(b.lent_to) + ' ' + ed('books', id, 'lent_on', b.lent_on, b.lent_on ? dShort(b.lent_on) : null, 'date') + ', повернути до ' + ed('books', id, 'return_by', b.return_by, b.return_by ? dShort(b.return_by) : null, 'date') + '</div>';
    }
    var cd = CARD.desc[id];
    h += '<div class="h2">Про книгу</div>';
    h += cd ? (cd.description ? '<div class="desc">' + esc(cd.description) + '</div>' : '<div class="sm mut">Опису ще немає.' + (b.isbn ? '' : ' Додай ISBN, і опис підтягнеться з MEGOGO.') + '</div>') : '<div class="sm mut">Завантажую опис…</div>';
    h += '<div class="h2">Деталі</div><div class="card">' +
      kvRow('Назва', ed('books', id, 'title', b.title)) + kvRow('Автор', ed('books', id, 'author', b.author)) + kvRow('Оригінал', ed('books', id, 'orig_title', b.orig_title)) +
      kvRow('Серія', '<button class="ed" data-a="setser" data-id="' + id + '">' + (x ? esc(x.name) : 'без серії') + '</button>') +
      kvRow('Видавництво', ed('books', id, 'publisher', b.publisher)) + kvRow('Мова', ed('books', id, 'lang', b.lang)) + kvRow('Сторінок', ed('books', id, 'pages', b.pages, null, 'num')) +
      kvRow('Жанр', ed('books', id, 'genre', b.genre)) + kvRow('Ще жанри', ed('books', id, 'genres', (b.genres || []).join(', '))) + kvRow('Теги', ed('books', id, 'tags', (b.tags || []).join(', '))) +
      kvRow('ISBN', ed('books', id, 'isbn', b.isbn)) + kvRow('Посилання', ed('books', id, 'source_url', b.source_url, b.source_url ? 'є' : null)) +
      (isLib(b) ? kvRow('Лежить горизонтально', '<button class="ed" data-a="lying" data-id="' + id + '">' + (b.lying ? 'так' : 'ні') + '</button>') : '') +
      '</div>';
    h += '<div class="btns"><button class="btn sm" data-a="lookup" data-id="' + id + '">Звірити з MEGOGO за ISBN</button>' + (isWish(b) ? '<button class="btn sm danger" data-a="delwish" data-id="' + id + '">Видалити бажанку</button>' : '') + '</div>';
    var ev = D.events.filter(function (e) { return e.book_id === id; }).sort(function (a, c) { return a.day < c.day ? 1 : -1; });
    if (ev.length) h += '<div class="h2">Історія</div><div class="sm">' + ev.map(function (e) { return '<div class="kv"><span>' + esc(EVN[e.kind] || e.kind) + '</span><b class="mut">' + dShort(e.day) + '</b></div>'; }).join('') + '</div>';
    return h;
  }
  var EVN = { ordered: 'Замовила', got: 'Отримала', started: 'Почала читати', finished: 'Дочитала', sold: 'Продала', gifted: 'Подарувала', lent: 'Позичила', returned: 'Повернули' };
  function wayStep(b) {
    if (b.stage === 'ordered') return 0;
    if (b.stage === 'ttn' || b.stage === 'shipped') return 1;
    if (b.stage === 'delivered') return 2;
    if (inKyiv(b)) { var p = b.parcel_id && S.parcel[b.parcel_id]; return p && p.kind === 'kyiv' && p.sent_on && !p.got_on ? 4 : 3; }
    if (needsShelf(b)) return 5;
    return 6;
  }
  var STEPS = ['Замовила', 'Нова пошта', 'У відділенні', 'У Києві', 'Посилка їде', 'Розкласти'];
  function wayTrack(b) {
    var st = wayStep(b);
    return '<div class="trk">' + STEPS.map(function (s, i) { return '<i class="' + (i <= st ? 'd' : '') + '"></i>'; }).join('') + '</div><div class="sm"><b>' + (STEPS[Math.min(st, 5)]) + '</b>' +
      (st === 1 && b.ttn ? ' · ТТН ' + ed('books', b.id, 'ttn', b.ttn) + (b.np_status ? ' · ' + esc(b.np_status) : '') : '') + (st === 0 ? ' · ' + ed('books', b.id, 'ttn', null, 'вписати ТТН') : '') + '</div>' +
      (st === 2 || st === 1 ? '<div class="btns"><button class="btn p sm" data-a="pickedup" data-id="' + b.id + '">Забрали в Києві</button></div>' : '');
  }

  /* ---------- Сьогодні ---------- */
  function viewToday() {
    var h = '<div class="cols"><div>';
    var reading = D.books.filter(function (b) { return isLib(b) && b.read_status === 'читаю'; });
    h += '<div class="h2">Зараз читаю</div>' + (reading.length ? reading.map(function (b) { return bookRow(b, b.started_on ? 'з ' + dShort(b.started_on) : ''); }).join('') : '<div class="card mut sm">Нічого не читаєш. <button class="lnk" data-a="go" data-v="read/pick">Що почитати?</button></div>');
    // місяць
    var spent = spentIn(MONTH), bud = settings().budget || 5000, rd = readsIn(MONTH).length, goal = (D.goals && D.goals.month) || 0;
    h += '<div class="h2">' + MONTHS[+MONTH.slice(5) - 1][0].toUpperCase() + MONTHS[+MONTH.slice(5) - 1].slice(1) + '</div><div class="card">' +
      '<div class="row"><div class="g"><div class="sm mut">Витрачено</div><div class="big">' + money(spent) + '</div></div><div class="ta-r sm mut">з ' + ed('settings', 0, 'budget', bud, money(bud), 'num') + '</div></div>' +
      '<div class="meter' + (spent > bud ? ' over' : '') + '"><i style="width:' + Math.min(100, Math.round(spent / bud * 100)) + '%"></i></div>' +
      '<div class="sm">' + (spent > bud ? '<b style="color:var(--b)">Понад бюджет на ' + money(spent - bud) + '</b>' : 'Лишилось ' + money(bud - spent)) + ' · прочитано ' + rd + (goal ? ' з ' + goal : '') + '</div></div>';
    h += '</div><div>';
    // посилки
    var way = D.books.filter(isWay), here = way.filter(function (b) { return b.stage === 'delivered'; });
    var kyiv = D.books.filter(inKyiv), shelve = D.books.filter(needsShelf);
    var kp = D.parcels.filter(function (p) { return p.kind === 'kyiv' && p.sent_on && !p.got_on; });
    h += '<div class="h2">Посилки<button class="lnk" data-a="go" data-v="shop/orders">Усі замовлення</button></div>';
    if (here.length) h += '<div class="card tap" data-a="go" data-v="shop/orders"><span class="pill p-ok">можна забирати</span> <b>' + books(here.length) + '</b><div class="t2">' + esc(here.map(function (b) { return b.title; }).join(', ')) + '</div></div>';
    var onNp = way.filter(function (b) { return b.stage === 'ttn' || b.stage === 'shipped'; });
    if (onNp.length) h += '<div class="card tap" data-a="go" data-v="shop/orders"><span class="pill p-w">Нова пошта</span> <b>' + books(onNp.length) + '</b><div class="t2">' + esc(onNp.map(function (b) { return b.title; }).join(', ')) + '</div></div>';
    var ord = way.filter(function (b) { return b.stage === 'ordered'; });
    if (ord.length) h += '<div class="card tap" data-a="go" data-v="shop/orders"><span class="pill p-n">чекаю відправки</span> <b>' + books(ord.length) + '</b></div>';
    if (kp.length) h += kp.map(function (p) { return '<div class="card tap" data-a="kparcel" data-id="' + p.id + '"><span class="pill p-w">посилка з Києва їде</span> <b>' + books(p.books.length) + '</b><div class="btns"><button class="btn p sm" data-a="kgot" data-id="' + p.id + '">Посилка приїхала</button></div></div>'; }).join('');
    if (kyiv.length) h += '<div class="card"><span class="pill p-a">у Києві</span> <b>' + books(kyiv.length) + '</b> чекають посилки<div class="btns"><button class="btn sm" data-a="ksend">Збираю посилку з Києва</button></div></div>';
    if (shelve.length) h += '<div class="card"><span class="pill p-b">розкласти</span> <b>' + books(shelve.length) + '</b> приїхали й ще без полиці<div class="btns"><button class="btn sm p" data-a="shelve">Розкласти по полицях</button></div></div>';
    if (!here.length && !onNp.length && !ord.length && !kp.length && !kyiv.length && !shelve.length) h += '<div class="card mut sm">Посилок немає.</div>';
    // релізи
    var soon = D.books.filter(function (b) { return isWish(b) && b.release && b.release >= TODAY && b.release <= addDays(TODAY, 14); }).sort(function (a, b) { return a.release < b.release ? -1 : 1; });
    if (soon.length) h += '<div class="h2">Скоро вийдуть</div>' + soon.map(function (b) { return bookRow(b, 'вийде ' + dShort(b.release) + (b.price ? ' · ' + money(b.price) : '')); }).join('');
    var lent = D.books.filter(function (b) { return isLib(b) && b.lent_to; });
    if (lent.length) h += '<div class="h2">Позичені</div>' + lent.map(function (b) { return bookRow(b, 'у ' + esc(b.lent_to) + (b.lent_on ? ' з ' + dShort(b.lent_on) : '') + (b.return_by ? ' · до ' + dShort(b.return_by) : '')); }).join('');
    return h + '</div></div>';
  }

  /* ---------- Покупки: бажанки ---------- */
  var SORTS = { 'new': 'нові спершу', old: 'давні спершу', author: 'за автором', title: 'за назвою', soon: 'скоро вийдуть', cheap: 'найдешевші', dear: 'найдорожчі' };
  function sortBooks(list, how) {
    var by = function (f, dir) { return function (a, b) { var x = f(a), y = f(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x < y ? -1 : x > y ? 1 : 0) * (dir || 1); }; };
    var f = {
      'new': by(function (b) { return b.bought_on || b.ordered_on || b.created_at; }, -1), old: by(function (b) { return b.bought_on || b.ordered_on || b.created_at; }),
      author: by(function (b) { return norm(b.author); }), title: by(function (b) { return norm(b.title); }),
      soon: by(function (b) { return b.release && b.release >= TODAY ? b.release : null; }), cheap: by(function (b) { return b.price; }), dear: by(function (b) { return b.price; }, -1)
    }[how] || function () { return 0; };
    return list.slice().sort(f);
  }
  function match(b, q) { if (!q) return true; q = norm(q); var x = seriesOf(b); return norm(b.title + ' ' + b.author + ' ' + (b.orig_title || '') + ' ' + (x ? x.name : '') + ' ' + (b.publisher || '') + ' ' + (b.isbn || '')).indexOf(q) !== -1; }
  VIEWS['shop.wish'] = function () {
    var v = R.view.wish = R.view.wish || { kind: '', f: '', sort: 'new' };
    var all = D.books.filter(isWish);
    var list = all.filter(function (b) {
      if (v.kind && b.wish_kind !== v.kind) return false;
      if (v.f === 'sale' && b.sale_status !== 'Є у продажу') return false;
      if (v.f === 'soon' && !(b.release && b.release >= TODAY)) return false;
      if (v.f === 'gap' && !fillMiss(b.id).length && !FILL.props[b.id]) return false;
      return match(b, v.q);
    });
    list = sortBooks(list, v.sort);
    var cnt = function (k) { return all.filter(function (b) { return b.wish_kind === k; }).length; };
    var priced = list.filter(function (b) { return b.price; });
    var h = '<div class="bar"><input type="search" placeholder="Пошук у бажанках" data-a="q" data-v="wish" value="' + esc(v.q || '') + '">' + sortSel('wish', v.sort) + '</div>' +
      '<div class="chips">' + [['', 'Усі · ' + all.length], ['Хочу купити', 'Хочу купити · ' + cnt('Хочу купити')], ['На майбутнє', 'На майбутнє · ' + cnt('На майбутнє')]].map(function (c) { return '<button data-a="vset" data-k="wish.kind" data-v="' + c[0] + '" class="' + (v.kind === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') +
      [['sale', 'Є у продажу'], ['soon', 'Скоро вийдуть'], ['gap', 'Чого бракує']].map(function (c) { return '<button data-a="vset" data-k="wish.f" data-v="' + (v.f === c[0] ? '' : c[0]) + '" class="' + (v.f === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>' +
      '<div class="sm mut" style="margin-bottom:8px">Показано ' + list.length + (priced.length ? ' · з ціною ' + priced.length + ' на ' + money(priced.reduce(function (t, b) { return t + Number(b.price); }, 0)) : '') + '</div>';
    var m = more(list, 40, 'wishn');
    return h + '<div class="list-tight">' + m.list.map(function (b) {
      return bookRow(b, [v.f === 'gap' ? (FILL.props[b.id] ? '<span class="pill p-ok">є знахідка</span>' : '') + ' бракує: ' + fillMiss(b.id).map(function (f) { return FILLN[f]; }).join(', ') : '', b.price ? '<b>' + money(b.price) + '</b>' : '', b.sale_status && b.sale_status !== 'Є у продажу' ? esc(b.sale_status) : '', b.release && b.release >= TODAY ? 'вийде ' + dShort(b.release) : '', b.publisher ? esc(b.publisher) : ''].filter(Boolean).join(' · '));
    }).join('') + '</div>' + m.btn + (list.length ? '' : '<div class="empty">Нічого не знайшла.</div>');
  };
  function sortSel(key, cur) { return '<select data-a="sort" data-v="' + key + '" aria-label="Сортування">' + Object.keys(SORTS).map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>↕ ' + SORTS[k] + '</option>'; }).join('') + '</select>'; }

  /* ---------- Покупки: замовлення ---------- */
  VIEWS['shop.orders'] = function () {
    var h = '<div class="btns"><button class="btn p" data-a="neworder">Нове замовлення</button><button class="btn" data-a="ksend">Посилка з Києва</button></div>';
    var v = R.view.orders || {};
    var shops = {}; D.orders.forEach(function (o) { if (o.books.length) { var k = o.shop || 'Без магазину'; shops[k] = (shops[k] || 0) + 1; } });
    var okShop = function (o) { return !v.shop || (o.shop || 'Без магазину') === v.shop; };
    var okSt = function (o) { if (!v.st) return true; var st = Math.min.apply(null, o.books.map(wayStep)); return v.st === 'ord' ? st === 0 : v.st === 'np' ? st === 1 || st === 2 : v.st === 'kyiv' ? st === 3 || st === 4 : st >= 5; };
    h += '<div class="bar"><select data-a="vsel" data-k="orders.shop" aria-label="Магазин"><option value="">Усі магазини</option>' + Object.keys(shops).sort(function (a, b) { return a.localeCompare(b, 'uk'); }).map(function (k) { return '<option value="' + esc(k) + '"' + (v.shop === k ? ' selected' : '') + '>' + esc(k) + ' · ' + shops[k] + '</option>'; }).join('') + '</select></div>' +
      '<div class="chips">' + [['', 'Усі'], ['ord', 'Чекаю відправки'], ['np', 'Нова пошта'], ['kyiv', 'Київ'], ['shelf', 'Розкласти']].map(function (c) { return '<button data-a="vset" data-k="orders.st" data-v="' + c[0] + '" class="' + ((v.st || '') === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>';
    if (v.shop) { var so = D.orders.filter(function (o) { return o.books.length && okShop(o); }); h += '<div class="card sm">' + esc(v.shop) + ': ' + so.length + ' замовл. · ' + books(so.reduce(function (t, o) { return t + o.books.length; }, 0)) + ' · <b>' + money(so.reduce(function (t, o) { return t + orderTotal(o); }, 0)) + '</b></div>'; }
    var active = D.orders.filter(function (o) { return o.books.some(function (b) { return isWay(b) || inKyiv(b) || needsShelf(b); }); });
    var allActive = active.slice();
    active = active.filter(function (o) { return okShop(o) && okSt(o); });
    active.sort(function (a, b) { return Math.min.apply(null, a.books.map(wayStep)) - Math.min.apply(null, b.books.map(wayStep)) || (a.ordered_on < b.ordered_on ? 1 : -1); });
    var loose = v.shop || v.st ? [] : D.books.filter(function (b) { return (isWay(b) || inKyiv(b) || needsShelf(b)) && !(b.order_id && S.order[b.order_id]); });
    h += '<div class="h2">В дорозі</div>';
    if (!active.length && !loose.length) h += '<div class="card mut sm">' + (v.shop || v.st ? 'Тут нічого в дорозі.' : 'Усе вже вдома.') + '</div>';
    h += active.map(orderCard).join('');
    if (loose.length) h += '<div class="card"><div class="t1">Без замовлення</div>' + loose.map(function (b) { return '<div class="row tap" data-a="book" data-id="' + b.id + '" style="padding:6px 0">' + cov(b) + '<div class="g"><div class="t1">' + esc(b.title) + '</div><div class="t2">' + STEPS[Math.min(wayStep(b), 5)] + '</div></div></div>'; }).join('') + '</div>';
    var kp = D.parcels.filter(function (p) { return p.kind === 'kyiv'; }).sort(function (a, b) { return (a.sent_on || '') < (b.sent_on || '') ? 1 : -1; });
    if (kp.length && !v.shop && (!v.st || v.st === 'kyiv')) h += '<div class="h2">Посилки з Києва</div>' + kp.slice(0, 6).map(function (p) { return '<div class="card tap row" data-a="kparcel" data-id="' + p.id + '"><div class="g"><div class="t1">' + (p.sent_on ? dShort(p.sent_on) : 'без дати') + ' · ' + books(p.books.length) + '</div><div class="t2">' + (p.got_on ? 'приїхала ' + dShort(p.got_on) : 'їде') + ' · ' + (p.cost != null ? p.cost + ' ' + (p.currency === 'EUR' ? '€' : 'грн') : '') + (p.cost_uah ? ' = ' + money(p.cost_uah) : '') + '</div></div></div>'; }).join('');
    var done = v.st ? [] : D.orders.filter(function (o) { return allActive.indexOf(o) === -1 && o.books.length && okShop(o); }).sort(function (a, b) { return (a.ordered_on || '') < (b.ordered_on || '') ? 1 : -1; });
    var m = more(done, 15, 'ordn');
    if (done.length) h += '<div class="h2">Отримані</div>' + m.list.map(function (o) { return '<div class="card tap row" data-a="orderc" data-id="' + o.id + '"><div class="g"><div class="t1">' + esc(o.shop || 'Замовлення') + (o.order_no ? ' · №' + esc(o.order_no) : '') + '</div><div class="t2">' + (o.ordered_on ? dShort(o.ordered_on) + ' · ' : '') + books(o.books.length) + '</div></div><b class="num">' + money(orderTotal(o)) + '</b></div>'; }).join('') + m.btn;
    return h;
  };
  function orderCard(o) {
    var st = Math.min.apply(null, o.books.map(wayStep));
    var h = '<div class="card"><div class="row tap" data-a="orderc" data-id="' + o.id + '"><div class="g"><div class="t1">' + esc(o.shop || 'Замовлення') + (o.order_no ? ' · №' + esc(o.order_no) : '') + '</div><div class="t2">' + (o.ordered_on ? 'від ' + dShort(o.ordered_on) : '') + (o.expected_on ? ' · чекаю ' + dShort(o.expected_on) : '') + (o.preorder ? ' · передзамовлення' : '') + '</div></div><b class="num">' + money(orderTotal(o)) + '</b></div>' +
      '<div class="trk">' + STEPS.map(function (s, i) { return '<i class="' + (i <= st ? 'd' : '') + '"></i>'; }).join('') + '</div><div class="sm"><b>' + STEPS[Math.min(st, 5)] + '</b>' + (o.pay_kind === 'post' && !o.paid_on ? ' · <span class="pill p-b">післяплата</span>' : '') + '</div>';
    h += o.books.map(function (b) { return '<div class="row tap" data-a="book" data-id="' + b.id + '" style="padding:6px 0">' + cov(b) + '<div class="g"><div class="t1 one">' + esc(b.title) + '</div><div class="t2">' + STEPS[Math.min(wayStep(b), 5)] + (b.ttn && wayStep(b) < 3 ? ' · ТТН ' + esc(b.ttn) : '') + '</div></div></div>'; }).join('');
    if (st === 0) h += '<div class="btns"><button class="btn sm" data-a="ottn" data-id="' + o.id + '">Вписати ТТН</button></div>';
    if (st === 1 || st === 2) h += '<div class="btns"><button class="btn p sm" data-a="opicked" data-id="' + o.id + '">Забрали в Києві</button></div>';
    return h + '</div>';
  }

  /* ---------- Покупки: гроші ---------- */
  VIEWS['shop.money'] = function () {
    var sp = spending(), bud = settings().budget || 5000;
    var months = []; for (var i = 11; i >= 0; i--) { var d = new Date(TODAY.slice(0, 7) + '-15T12:00:00'); d.setMonth(d.getMonth() - i); months.push(d.toISOString().slice(0, 7)); }
    var by = {}; sp.forEach(function (x) { if (x.day) { var m = x.day.slice(0, 7); by[m] = (by[m] || 0) + x.sum; } });
    var cur = by[MONTH] || 0, mx = Math.max.apply(null, months.map(function (m) { return by[m] || 0; }).concat([bud]));
    var h = '<div class="card"><div class="row"><div class="g"><div class="sm mut">' + MONTHS[+MONTH.slice(5) - 1] + ': витрачено</div><div class="big">' + money(cur) + '</div></div><div class="ta-r sm">бюджет ' + ed('settings', 0, 'budget', bud, money(bud), 'num') + '</div></div>' +
      '<div class="meter' + (cur > bud ? ' over' : '') + '"><i style="width:' + Math.min(100, Math.round(cur / bud * 100)) + '%"></i></div>' +
      '<div class="bars">' + months.map(function (m) { return '<i class="' + (m === MONTH ? 'c' : '') + '" title="' + money(by[m] || 0) + '" style="height:' + Math.round((by[m] || 0) / mx * 100) + '%"></i>'; }).join('') + '</div>' +
      '<div class="bl">' + months.map(function (m) { return '<span>' + MSHORT[+m.slice(5) - 1] + '</span>'; }).join('') + '</div></div>';
    var unpaid = sp.filter(function (x) { return x.unpaid; });
    if (unpaid.length) h += '<div class="h2">Ще заплатити (післяплата)</div>' + unpaid.map(function (x) { return '<div class="card row"><div class="g"><div class="t1">' + esc(x.what) + '</div><div class="t2">' + books(x.order.books.length) + '</div></div><b class="num">' + money(x.sum) + '</b><button class="btn sm" data-a="opaid" data-id="' + x.order.id + '">Оплатила</button></div>'; }).join('');
    var mon = sp.filter(function (x) { return x.day && x.day.slice(0, 7) === (R.view.mon || MONTH); }).sort(function (a, b) { return a.day < b.day ? 1 : -1; });
    h += '<div class="h2">Витрати за ' + MONTHS[+(R.view.mon || MONTH).slice(5) - 1] + '<select data-a="vsel" data-k="mon">' + months.slice().reverse().map(function (m) { return '<option value="' + m + '"' + (m === (R.view.mon || MONTH) ? ' selected' : '') + '>' + MONTHS[+m.slice(5) - 1] + ' ' + m.slice(0, 4) + '</option>'; }).join('') + '</select></div>';
    h += mon.length ? '<div class="card">' + mon.map(function (x) {
      var a = x.order ? 'data-a="orderc" data-id="' + x.order.id + '"' : x.book ? 'data-a="book" data-id="' + x.book.id + '"' : 'data-a="kparcel" data-id="' + x.parcel.id + '"';
      return '<div class="kv tap" ' + a + ' style="cursor:pointer"><span>' + esc(x.what) + ' <span class="xs mut">' + dShort(x.day) + '</span></span><b>' + money(x.sum) + '</b></div>';
    }).join('') + '</div>' : '<div class="card mut sm">Цього місяця витрат немає.</div>';
    // фінанси бібліотеки (як у старому сайті)
    var lib = D.books.filter(isLib), priced = lib.filter(function (b) { return b.$cost != null; });
    var total = priced.reduce(function (t, b) { return t + b.$cost; }, 0), cheap = lib.filter(function (b) { return b.$cost != null && b.$cost <= 100; });
    var sold = D.books.filter(function (b) { return b.stage === 'sold'; }), soldSum = sold.reduce(function (t, b) { return t + (Number(b.sold_price) || 0); }, 0);
    h += '<div class="h2">Фінанси бібліотеки</div><div class="stats"><div><b>' + money(total) + '</b><span>вартість бібліотеки</span></div><div><b>' + money(priced.length ? total / priced.length : 0) + '</b><span>середня ціна</span></div><div><b>' + cheap.length + '</b><span>майже даром (до 100 грн)</span></div><div><b>' + money(soldSum) + '</b><span>продано: ' + books(sold.length) + '</span></div></div>';
    var grp = function (key, lim) {
      var g = {}; priced.forEach(function (b) { var k = key(b); if (!k) return; g[k] = g[k] || { n: 0, s: 0 }; g[k].n++; g[k].s += b.$cost; });
      return Object.keys(g).sort(function (a, b) { return g[b].s - g[a].s; }).slice(0, lim).map(function (k) { return '<div class="kv"><span>' + esc(k) + ' <span class="xs mut">' + books(g[k].n) + '</span></span><b>' + money(g[k].s) + '</b></div>'; }).join('');
    };
    h += '<div class="cols"><div><div class="h2">Видавництва</div><div class="card">' + grp(function (b) { return b.publisher; }, 10) + '</div></div>' +
      '<div><div class="h2">Серії</div><div class="card">' + grp(function (b) { var x = seriesOf(b); return x && x.kind !== 'publisher' ? x.name : ''; }, 10) + '</div></div></div>';
    if (cheap.length) h += '<div class="h2">Майже даром</div>' + coverGrid(cheap.slice(0, 24));
    return h;
  };

  /* ---------- Бібліотека: книги ---------- */
  function libFilters() { return R.view.books = R.view.books || { sort: 'new', grid: true, rs: '', where: '', genre: '', author: '', series: '', pub: '', lang: '', size: '', rate: '', gap: '', open: false }; }
  function bookPass(b, v) {
    if (v.rs && (b.read_status || 'не читала') !== v.rs) return false;
    if (v.where === 'lent' && !b.lent_to) return false;
    if (v.where && v.where !== 'lent') { var c = cityOf(b.place_id); if (!c || String(c.id) !== v.where) return false; }
    if (v.place && b.place_id !== Number(v.place) && placePath(b.place_id).map(function (p) { return p.id; }).indexOf(Number(v.place)) === -1) return false;
    if (v.genre && b.genre !== v.genre && (b.genres || []).indexOf(v.genre) === -1) return false;
    if (v.author && (S.authorsOf[b.id] || []).indexOf(Number(v.author)) === -1) return false;
    if (v.series && String(b.series_id) !== v.series) return false;
    if (v.pub && b.publisher !== v.pub) return false;
    if (v.lang && b.lang !== v.lang) return false;
    if (v.tag && (b.tags || []).indexOf(v.tag) === -1) return false;
    if (v.size === 's' && !(b.pages && b.pages < 300)) return false;
    if (v.size === 'm' && !(b.pages >= 300 && b.pages <= 500)) return false;
    if (v.size === 'l' && !(b.pages > 500)) return false;
    if (v.rate && String(Math.round(b.rating || 0)) !== v.rate) return false;
    if (v.gap && (v.gap === 'prop' ? !FILL.props[b.id] : fillMiss(b.id).indexOf(v.gap) === -1)) return false;
    return match(b, v.q);
  }
  function opts(label, key, cur, pairs) { return '<label class="fld"><span>' + label + '</span><select data-a="vsel" data-k="books.' + key + '"><option value="">усі</option>' + pairs.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (String(cur) === String(p[0]) ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select></label>'; }
  VIEWS['lib.books'] = function () {
    var v = libFilters(), lib = D.books.filter(isLib), gone = D.books.filter(isGone);
    var base = v.gone ? gone : lib, list = sortBooks(base.filter(function (b) { return bookPass(b, v); }), v.sort);
    var active = ['rs', 'where', 'genre', 'author', 'series', 'pub', 'lang', 'size', 'rate', 'tag', 'place', 'gap'].filter(function (k) { return v[k]; }).length;
    var h = '<div class="bar"><input type="search" placeholder="Пошук: назва, автор, серія" data-a="q" data-v="books" value="' + esc(v.q || '') + '"><button class="btn' + (active ? ' p' : '') + '" data-a="vset" data-k="books.open" data-v="' + (v.open ? '' : '1') + '">Фільтри' + (active ? ' · ' + active : '') + '</button></div>' +
      '<div class="bar">' + sortSel('books', v.sort) + '<div class="seg" style="margin:0"><button data-a="vset" data-k="books.grid" data-v="1" class="' + (v.grid ? 'on' : '') + '">Обкладинки</button><button data-a="vset" data-k="books.grid" data-v="" class="' + (!v.grid ? 'on' : '') + '">Список</button></div>' +
      '<button class="lnk" data-a="selstart">Вибрати</button></div>';
    if (v.open) {
      var genres = uniq([].concat.apply([], lib.map(function (b) { return [b.genre].concat(b.genres || []); }))).sort();
      var auths = D.authors.filter(function (a) { return (S.booksOfAuthor[a.id] || []).some(isLib); }).sort(function (a, b) { return a.name.localeCompare(b.name, 'uk'); });
      var sers = D.series.filter(function (x) { return lib.some(function (b) { return b.series_id === x.id; }); }).sort(function (a, b) { return a.name.localeCompare(b.name, 'uk'); });
      var tags = uniq([].concat.apply([], lib.map(function (b) { return b.tags || []; }))).sort();
      h += '<div class="card"><div class="sm mut">Статус читання</div><div class="chips">' + [['', 'усі'], ['не читала', 'не читала'], ['читаю', 'читаю'], ['прочитано', 'прочитано'], ['закинула', 'закинула']].map(function (c) { return '<button data-a="vset" data-k="books.rs" data-v="' + c[0] + '" class="' + (v.rs === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>' +
        '<div class="sm mut">Де</div><div class="chips">' + [['', 'усі']].concat(S.cities.map(function (c) { return [String(c.id), c.name]; })).concat([['lent', 'позичені']]).map(function (c) { return '<button data-a="vset" data-k="books.where" data-v="' + c[0] + '" class="' + (v.where === c[0] ? 'on' : '') + '">' + esc(c[1]) + '</button>'; }).join('') + '</div>' +
        '<div class="f2">' + opts('Жанр', 'genre', v.genre, genres.map(function (g) { return [g, g]; })) + opts('Автор', 'author', v.author, auths.map(function (a) { return [a.id, a.name]; })) +
        opts('Серія', 'series', v.series, sers.map(function (x) { return [x.id, x.name]; })) + opts('Видавництво', 'pub', v.pub, uniq(lib.map(function (b) { return b.publisher; })).sort().map(function (p) { return [p, p]; })) +
        opts('Полиця', 'place', v.place, D.places.filter(function (p) { return p.kind !== 'row'; }).map(function (p) { return [p.id, placeName(p.id)]; })) + opts('Мова', 'lang', v.lang, uniq(lib.map(function (b) { return b.lang; })).map(function (p) { return [p, p]; })) +
        opts('Обсяг', 'size', v.size, [['s', 'до 300 сторінок'], ['m', '300–500'], ['l', 'понад 500']]) + opts('Оцінка', 'rate', v.rate, [['5', '★★★★★'], ['4', '★★★★'], ['3', '★★★'], ['2', '★★'], ['1', '★']]) +
        (tags.length ? opts('Тег', 'tag', v.tag, tags.map(function (t) { return [t, t]; })) : '') +
        opts('Чого бракує', 'gap', v.gap, [['prop', 'є знахідка, чекає «Так»']].concat(Object.keys(FILLN).map(function (f) { return [f, 'без: ' + FILLN[f] + ' · ' + lib.filter(function (b) { return fillMiss(b.id).indexOf(f) !== -1; }).length]; }))) + '</div>' +
        '<div class="btns"><button class="btn p" data-a="vset" data-k="books.open" data-v="">Показати ' + list.length + '</button>' + (active ? '<button class="btn" data-a="fclear">Скинути</button>' : '') + '</div></div>';
    }
    var pages = list.reduce(function (t, b) { return t + (b.pages || 0); }, 0);
    h += '<div class="sm mut" style="margin:4px 0 10px">' + books(list.length) + ' · ' + nfmt(pages) + ' сторінок · <button class="lnk" data-a="vset" data-k="books.gone" data-v="' + (v.gone ? '' : '1') + '">' + (v.gone ? 'назад до бібліотеки' : 'ще ' + gone.length + ' продані й подаровані') + '</button></div>';
    var m = more(list, 60, 'booksn');
    h += (v.grid ? coverGrid(m.list) : '<div class="list-tight">' + m.list.map(function (b) { return bookRow(b, esc(placeName(b.place_id, true))); }).join('') + '</div>') + m.btn;
    return h;
  };

  /* ---------- Бібліотека: дім (місця й полиці з обкладинками) ---------- */
  function booksAt(pid) { return D.books.filter(function (b) { return isLib(b) && b.place_id === pid; }).sort(function (a, b) { return (a.place_pos || 999) - (b.place_pos || 999) || norm(a.title).localeCompare(norm(b.title), 'uk'); }); }
  function subtreeIds(pid) { return [pid].concat((S.kids[pid] || []).reduce(function (t, k) { return t.concat(subtreeIds(k.id)); }, [])); }
  function countIn(pid) { var ids = subtreeIds(pid); return D.books.filter(function (b) { return isLib(b) && ids.indexOf(b.place_id) !== -1; }).length; }
  function miniCovers(list, limit, hl) {
    var shown = limit ? list.slice(0, limit) : list;
    return '<div class="cg">' + shown.map(function (b) {
      var st = b.cover ? ' style="background-image:url(&quot;' + esc(b.cover) + '&quot;)"' : '';
      return '<div class="mc' + (hl && hl[b.id] ? ' hl' : '') + (R.sel && R.sel[b.id] ? ' hl' : '') + '" data-a="' + (R.sel ? 'pick' : 'book') + '" data-id="' + b.id + '" title="' + esc(b.title) + '"' + st + '>' + (b.place_pos ? '<u>' + b.place_pos + '</u>' : '') + (b.cover ? '' : esc(b.title.slice(0, 24))) + '</div>';
    }).join('') + (limit && list.length > limit ? '<div class="more">+' + (list.length - limit) + '</div>' : '') + (list.length ? '' : '<div class="xs mut" style="grid-column:1/-1;padding:8px 0">порожньо</div>') + '</div>';
  }
  function shelfBlock(p, compact) {
    var rows = (S.kids[p.id] || []).filter(function (k) { return k.kind === 'row'; });
    var loose = booksAt(p.id);
    var h = '<div class="shelf"><div class="shead"><span>' + esc(p.name) + (p.note ? ' <span class="mut xs">' + esc(p.note) + '</span>' : '') + '</span><button class="lnk" data-a="shelf" data-id="' + p.id + '">' + countIn(p.id) + ' · відкрити</button></div>';
    rows.forEach(function (r) { var l = booksAt(r.id); h += '<div class="rowl"><span>' + esc(r.name) + '</span><span>' + l.length + '</span></div>' + miniCovers(l, compact ? 16 : 0); });
    if (loose.length || !rows.length) h += (rows.length ? '<div class="rowl"><span>Ряд ще не вказано</span><span>' + loose.length + '</span></div>' : '') + miniCovers(loose, compact ? 16 : 0);
    return h + '</div>';
  }
  VIEWS['lib.home'] = function () {
    var h = '<div class="bar"><button class="lnk" data-a="selstart">Вибрати книги й переставити</button><span style="flex:1"></span><button class="btn sm" data-a="placeadd" data-id="">Додати місце</button></div>';
    var shelve = D.books.filter(needsShelf);
    if (shelve.length) h += '<div class="card"><span class="pill p-b">розкласти</span> <b>' + books(shelve.length) + '</b> без полиці<div class="btns"><button class="btn p sm" data-a="shelve">Розкласти</button></div></div>';
    S.cities.forEach(function (c) {
      h += '<div class="h2">' + esc(c.name) + ' <span class="mut sm">' + books(countIn(c.id)) + '</span></div>';
      var kids = S.kids[c.id] || [];
      kids.forEach(function (k) {
        if (k.kind === 'case') {
          h += '<div class="place-tree"><div class="row" style="margin:6px 0"><b class="g">' + esc(k.name) + '</b><button class="lnk" data-a="place" data-id="' + k.id + '">змінити</button></div>';
          (S.kids[k.id] || []).forEach(function (sh) { h += shelfBlock(sh, true); });
          h += '</div>';
        } else h += shelfBlock(k, true);
      });
      var here = booksAt(c.id);
      if (here.length && c !== S.home) h += '<div class="shelf"><div class="shead"><span>Просто в місті</span><span class="mut">' + here.length + '</span></div>' + miniCovers(here, 24) + '</div>';
    });
    return h;
  };
  /* полиця окремо: ряди, порядок, переставлення */
  function openShelf(id) {
    var st = { id: id, mode: '' };
    SHEET_RENDER = function () { refillSheet(shelfSheet(st)); };
    var el = openSheet(shelfSheet(st), function () { SHEET_RENDER = null; });
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-s]'); if (!t) return;
      e.stopPropagation();
      var a = t.dataset.s, bid = Number(t.dataset.id);
      if (a === 'mode') { st.mode = t.dataset.v; st.order = null; refillSheet(shelfSheet(st)); }
      if (a === 'up' || a === 'down') {
        var arr = st.order[t.dataset.r]; var i = arr.indexOf(bid), j = a === 'up' ? i - 1 : i + 1;
        if (j < 0 || j >= arr.length) return; arr[i] = arr[j]; arr[j] = bid; refillSheet(shelfSheet(st));
      }
      if (a === 'saveorder') {
        var all = Object.keys(st.order).map(function (k) { return st.order[k]; });
        all.forEach(function (ids) { ids.forEach(function (x, n) { S.book[x].place_pos = n + 1; }); });
        Promise.all(all.map(function (ids) { return api('lbV2Order', { ids: ids }); })).then(function () { toast('Порядок збережено'); }).catch(function (er) { toast(er.message, true); load(); });
        st.mode = ''; st.order = null; derive(); refreshAll();
      }
      if (a === 'torow') { moveBooks([bid], Number(t.dataset.r), null); }
    });
  }
  function shelfSheet(st) {
    var p = S.place[st.id]; if (!p) return head('Немає');
    var rows = (S.kids[p.id] || []).filter(function (k) { return k.kind === 'row'; });
    var groups = rows.map(function (r) { return { id: r.id, name: r.name, list: booksAt(r.id) }; });
    var loose = booksAt(p.id); if (loose.length || !rows.length) groups.push({ id: p.id, name: rows.length ? 'Ряд ще не вказано' : 'Книги', list: loose });
    var h = head(esc(placeName(p.id)), books(countIn(p.id)) + (p.ordered === false ? ' · порядок не важливий' : ''));
    h += '<div class="btns"><button class="btn sm' + (st.mode === 'order' ? ' p' : '') + '" data-s="mode" data-v="' + (st.mode === 'order' ? '' : 'order') + '">' + (st.mode === 'order' ? 'Готово' : 'Змінити порядок') + '</button>' +
      (rows.length ? '<button class="btn sm' + (st.mode === 'rows' ? ' p' : '') + '" data-s="mode" data-v="' + (st.mode === 'rows' ? '' : 'rows') + '">' + (st.mode === 'rows' ? 'Готово' : 'Розставити по рядах') + '</button>' : '') +
      '<button class="btn sm" data-a="place" data-id="' + p.id + '">Назва, ряди</button></div>' +
      '<div class="btns"><button class="btn p sm w" data-a="addhere" data-id="' + p.id + '">Додати книги на цю полицю</button></div>';
    if (st.mode === 'order') {
      if (!st.order) { st.order = {}; groups.forEach(function (g) { st.order[g.id] = g.list.map(function (b) { return b.id; }); }); }
      groups.forEach(function (g) {
        h += '<div class="h2">' + esc(g.name) + '</div>' + st.order[g.id].map(function (bid, i) { var b = S.book[bid]; return '<div class="card row" style="padding:6px 10px;margin-bottom:4px"><b class="num" style="width:26px">' + (i + 1) + '</b>' + cov(b) + '<div class="g t1 one">' + esc(b.title) + '</div><button class="ib" data-s="up" data-id="' + bid + '" data-r="' + g.id + '" aria-label="Вище">↑</button><button class="ib" data-s="down" data-id="' + bid + '" data-r="' + g.id + '" aria-label="Нижче">↓</button></div>'; }).join('');
      });
      return h + '<div class="btns"><button class="btn p w" data-s="saveorder">Зберегти порядок</button></div>';
    }
    if (st.mode === 'rows') {
      groups.forEach(function (g) {
        h += '<div class="h2">' + esc(g.name) + '</div>' + g.list.map(function (b) { return '<div class="card row" style="padding:6px 10px;margin-bottom:4px">' + cov(b) + '<div class="g t1 one">' + esc(b.title) + '</div>' + rows.map(function (r) { return '<button class="btn sm' + (b.place_id === r.id ? ' p' : '') + '" data-s="torow" data-id="' + b.id + '" data-r="' + r.id + '">' + esc(r.name.split(' ')[0]) + '</button>'; }).join('') + '</div>'; }).join('');
      });
      return h;
    }
    groups.forEach(function (g) { h += '<div class="rowl" style="margin-top:8px"><b>' + esc(g.name) + '</b><span>' + g.list.length + '</span></div>' + '<div class="shelf" style="padding-top:6px">' + miniCovers(g.list, 0) + '</div>'; });
    return h;
  }
  /* куди переставити: дерево місць */
  function placeOptions(sel) {
    var out = [];
    var walk = function (pid, depth) { (S.kids[pid] || []).forEach(function (p) { out.push('<option value="' + p.id + '"' + (sel === p.id ? ' selected' : '') + '>' + '  '.repeat(depth) + (depth ? '· ' : '') + esc(p.name) + '</option>'); walk(p.id, depth + 1); }); };
    walk(0, 0); return out.join('');
  }
  function moveSheet(ids) {
    var one = ids.length === 1 ? S.book[ids[0]] : null;
    var quick = D.places.filter(function (p) { return p.kind === 'shelf' || p.kind === 'row' || p.kind === 'spot' || p.kind === 'city'; });
    var h = head(one ? 'Куди поставити' : 'Переставити ' + books(ids.length), one ? esc(one.title) + ' · зараз: ' + esc(placeName(one.place_id)) : '');
    h += '<label class="fld"><span>Місце</span><select id="mvp">' + placeOptions(one ? one.place_id : null) + '</select></label>' +
      '<div class="f2"><label class="fld"><span>Позиція в ряду (необов\'язково)</span><input id="mvpos" inputmode="numeric" value="' + (one && one.place_pos ? one.place_pos : '') + '"></label>' +
      '<label class="fld"><span>Лежить горизонтально</span><select id="mvly"><option value="">як було</option><option value="1">так</option><option value="0">ні</option></select></label></div>' +
      '<div class="btns"><button class="btn p" data-a="mvgo" data-ids="' + ids.join(',') + '">Переставити</button></div>';
    var recent = (R.view.recentPlaces || []).filter(function (x) { return S.place[x]; });
    if (recent.length) h += '<div class="sm mut">Нещодавні:</div><div class="chips">' + recent.map(function (x) { return '<button data-a="mvquick" data-ids="' + ids.join(',') + '" data-v="' + x + '">' + esc(placeName(x, true)) + '</button>'; }).join('') + '</div>';
    openSheet(h);
  }
  function moveBooks(ids, placeId, pos, lying) {
    R.view.recentPlaces = [placeId].concat((R.view.recentPlaces || []).filter(function (x) { return x !== placeId; })).slice(0, 5);
    var t = { place_id: placeId };
    ids.forEach(function (id, i) { var b = S.book[id]; b.place_id = placeId; b.place_pos = pos ? pos + i : null; if (lying != null) b.lying = lying; });
    derive(); refreshAll();
    return api('lbV2Move', { ids: ids, place_id: placeId, pos: pos || null, lying: lying }).then(function () { toast(books(ids.length) + ' → ' + placeName(placeId, true)); }).catch(function (e) { toast(e.message, true); load(); });
  }
  /* додати книги на полицю: пошук серед усіх книг бібліотеки */
  function addHere(pid) {
    var pick = {};
    var cand = D.books.filter(function (b) { return isLib(b) && b.place_id !== pid; });
    var norm = function (x) { return String(x || '').toLowerCase().replace(/ё/g, 'е'); };
    function rowsHtml(q) {
      var list;
      if (q.length < 2) list = cand.filter(function (b) { return needsShelf(b) || pick[b.id]; });
      else list = cand.filter(function (b) { return pick[b.id] || (norm(b.title) + ' ' + norm(b.author) + ' ' + norm(serLine(b))).indexOf(q) !== -1; }).slice(0, 60);
      if (!list.length) return '<div class="card mut sm">' + (q.length < 2 ? 'Напиши назву, автора чи серію.' : 'Нічого не знайшла.') + '</div>';
      return (q.length < 2 ? '<div class="sm mut" style="margin:4px 0 6px">Ще не розкладені:</div>' : '') + list.map(function (b) {
        return '<label class="card row" style="cursor:pointer;padding:8px 12px;margin-bottom:6px"><input type="checkbox" class="hsel" value="' + b.id + '"' + (pick[b.id] ? ' checked' : '') + ' style="width:22px;height:22px;flex:none"><div class="g"><div class="t1 one">' + esc(b.title) + '</div><div class="t2 one">' + esc(b.author) + (b.place_id ? ' · ' + esc(placeName(b.place_id, true)) : '') + '</div></div></label>';
      }).join('');
    }
    var h = head('Додати книги', esc(placeName(pid, true)) + '. Знайди книги й постав позначки.') +
      '<label class="fld" style="margin-bottom:8px"><input type="search" id="h-q" placeholder="Назва, автор чи серія" autocomplete="off"></label>' +
      '<div id="h-list">' + rowsHtml('') + '</div>' +
      '<div class="btns" style="position:sticky;bottom:0;padding:8px 0;background:var(--bg)"><button class="btn p w" id="h-go" data-a="addherego" data-id="' + pid + '">Поставити сюди</button></div>';
    var el = openSheet(h);
    var upd = function () { var n = Object.keys(pick).filter(function (k) { return pick[k]; }).length; $('#h-go', el).textContent = n ? 'Поставити сюди · ' + books(n) : 'Поставити сюди'; };
    $('#h-q', el).addEventListener('input', function (e) { $('#h-list', el).innerHTML = rowsHtml(norm(e.target.value.trim())); });
    el.addEventListener('change', function (e) { var c = e.target; if (c.classList && c.classList.contains('hsel')) { pick[Number(c.value)] = c.checked; upd(); } });
    el._pick = pick;
  }
  function placeSheet(id, parent) {
    var p = id ? S.place[id] : null;
    var h = head(p ? 'Місце: ' + esc(p.name) : 'Нове місце');
    h += '<label class="fld"><span>Назва</span><input id="pln" value="' + esc(p ? p.name : '') + '" data-focus="1"></label>';
    if (!p) h += '<label class="fld"><span>Усередині</span><select id="plp"><option value="">(окреме місто чи кімната)</option>' + placeOptions(parent ? Number(parent) : null) + '</select></label>' +
      '<label class="fld"><span>Що це</span><select id="plk"><option value="shelf">полиця</option><option value="row">ряд на полиці</option><option value="case">шафа</option><option value="spot">інше місце (тумбочка, стос)</option><option value="city">місто</option></select></label>';
    h += '<label class="fld"><span>Примітка</span><input id="plnote" value="' + esc(p && p.note || '') + '"></label>' +
      '<label class="fld"><span>Порядок книг важливий</span><select id="plo"><option value="1"' + (!p || p.ordered ? ' selected' : '') + '>так</option><option value="0"' + (p && !p.ordered ? ' selected' : '') + '>ні</option></select></label>' +
      '<div class="btns"><button class="btn p" data-a="plsave" data-id="' + (id || '') + '">Зберегти</button>' + (p && p.kind === 'shelf' && !(S.kids[p.id] || []).length ? '<button class="btn" data-a="plrows" data-id="' + p.id + '">Зробити 2 ряди</button>' : '') +
      (p && !countIn(p.id) && !(S.kids[p.id] || []).length ? '<button class="btn danger" data-a="pldel" data-id="' + p.id + '">Видалити</button>' : '') + '</div>';
    if (p) h += '<div class="sm mut">Щоб додати полицю чи ряд усередину: <button class="lnk" data-a="placeadd" data-id="' + p.id + '">нове місце тут</button></div>';
    openSheet(h);
  }

  /* ---------- Бібліотека: автори ---------- */
  function authorStats(aid) {
    var l = S.booksOfAuthor[aid] || [], lib = l.filter(isLib), read = lib.concat(l.filter(isGone)).filter(function (b) { return b.read_status === 'прочитано'; });
    var rated = read.filter(function (b) { return b.rating; });
    return { all: l, lib: lib, read: read.length, unread: lib.filter(function (b) { return (b.read_status || 'не читала') === 'не читала'; }).length, wish: l.filter(isWish).length, way: l.filter(isWay).length,
      avg: rated.length ? rated.reduce(function (t, b) { return t + Number(b.rating); }, 0) / rated.length : null };
  }
  VIEWS['lib.authors'] = function () {
    var v = R.view.authors = R.view.authors || { sort: 'many' };
    var list = D.authors.map(function (a) { return { a: a, s: authorStats(a.id) }; }).filter(function (x) { return x.s.all.length && (!v.q || norm(x.a.name + ' ' + (x.a.aliases || []).join(' ')).indexOf(norm(v.q)) !== -1); });
    list.sort(v.sort === 'abc' ? function (x, y) { return x.a.name.localeCompare(y.a.name, 'uk'); } : v.sort === 'rate' ? function (x, y) { return (y.s.avg || 0) - (x.s.avg || 0); } : function (x, y) { return y.s.lib.length - x.s.lib.length || y.s.all.length - x.s.all.length; });
    var h = '<div class="bar"><input type="search" placeholder="Пошук автора" data-a="q" data-v="authors" value="' + esc(v.q || '') + '"><select data-a="vsel" data-k="authors.sort"><option value="many"' + (v.sort === 'many' ? ' selected' : '') + '>↕ більше книг</option><option value="abc"' + (v.sort === 'abc' ? ' selected' : '') + '>↕ за абеткою</option><option value="rate"' + (v.sort === 'rate' ? ' selected' : '') + '>↕ за оцінкою</option></select></div>';
    var m = more(list, 50, 'authn');
    return h + '<div class="grid2">' + m.list.map(function (x) {
      var s = x.s;
      return '<div class="card tap" data-a="author" data-id="' + x.a.id + '"><div class="row"><div class="g"><div class="t1">' + esc(x.a.name) + '</div><div class="t2">' + [s.lib.length ? books(s.lib.length) + ' вдома' : '', s.read ? 'прочитано ' + s.read : '', s.unread ? 'не читала ' + s.unread : '', s.wish ? 'у бажанках ' + s.wish : '', s.way ? 'замовлено ' + s.way : ''].filter(Boolean).join(' · ') + '</div></div>' + (s.avg ? '<b class="num">★ ' + s.avg.toFixed(1) + '</b>' : '') + '</div>' +
        (s.lib.length ? '<div class="meter"><i style="width:' + Math.round(s.read / Math.max(1, s.lib.length + s.all.filter(isGone).length) * 100) + '%"></i></div>' : '') + '</div>';
    }).join('') + '</div>' + m.btn;
  };
  function openAuthor(aid) {
    SHEET_RENDER = function () { var el = sheetTop(); if (el && el.dataset.author) refillSheet(authorCard(aid)); };
    var el = openSheet(authorCard(aid), function () { SHEET_RENDER = null; }); el.dataset.author = '1';
  }
  function authorCard(aid) {
    var a = S.author[aid]; if (!a) return head('Немає');
    var s = authorStats(aid);
    var h = head(ed('authors', aid, 'name', a.name), (a.aliases && a.aliases.length ? 'також: ' + esc(a.aliases.join(', ')) : ''));
    h += '<div class="stats"><div><b>' + s.read + '</b><span>прочитано</span></div><div><b>' + s.unread + '</b><span>не читала</span></div><div><b>' + s.wish + '</b><span>у бажанках</span></div><div><b>' + s.way + '</b><span>замовлено</span></div><div><b>' + (s.avg ? '★ ' + s.avg.toFixed(1) : '—') + '</b><span>середня оцінка</span></div></div>';
    var sers = uniq(s.all.map(function (b) { return b.series_id; })).map(function (x) { return S.series[x]; }).filter(Boolean);
    if (sers.length) h += '<div class="h2">Серії</div>' + sers.map(function (x) { var st = serStats(x); return '<div class="card tap row" data-a="series" data-id="' + x.id + '"><div class="g"><div class="t1">' + esc(x.name) + '</div><div class="t2">' + st.have + ' з ' + (st.total || '?') + ' вдома · прочитано ' + st.read + '</div></div></div>'; }).join('');
    var grp = [['Вдома', s.lib], ['Бажанки', s.all.filter(isWish)], ['В дорозі', s.all.filter(isWay)], ['Продані й подаровані', s.all.filter(isGone)]];
    grp.forEach(function (g) { if (g[1].length) h += '<div class="h2">' + g[0] + ' · ' + g[1].length + '</div>' + g[1].map(function (b) { return bookRow(b, [b.read_status === 'прочитано' ? 'прочитано' + (b.rating ? ' · ★' + b.rating : '') : b.read_status || '', serLine(b)].filter(Boolean).join(' · ')); }).join(''); });
    return h;
  }

  /* ---------- Бібліотека: серії ---------- */
  function serStats(x) {
    var l = D.books.filter(function (b) { return b.series_id === x.id; });
    var main = function (b) { return !isNovella(b); };
    var lib = l.filter(isLib), libMain = lib.filter(main);
    var total = serTotal(x), nums = {};
    libMain.forEach(function (b) { if (b.series_num != null) nums[Number(b.series_num)] = b; });
    var have = total ? Math.min(total, Object.keys(nums).length || libMain.length) : libMain.length;
    var missing = [];
    if (total) for (var i = 1; i <= total; i++) if (!nums[i]) missing.push(i);
    var read = lib.concat(l.filter(isGone)).filter(function (b) { return b.read_status === 'прочитано'; }).length;
    return { all: l, lib: lib, have: have, total: total, missing: missing, read: read, extra: lib.filter(isNovella).length };
  }
  VIEWS['lib.series'] = function () {
    var v = R.view.series = R.view.series || { f: 'not' };
    var all = D.series.filter(function (x) { return x.kind !== 'publisher'; }).map(function (x) { return { x: x, s: serStats(x) }; }).filter(function (o) { return o.s.lib.length; });
    var full = all.filter(function (o) { return o.s.total && !o.s.missing.length; }), one = all.filter(function (o) { return o.s.missing.length === 1; });
    var list = v.f === 'full' ? full : v.f === 'one' ? one : v.f === 'not' ? all.filter(function (o) { return o.s.missing.length; }) : all;
    if (v.q) list = list.filter(function (o) { return norm(o.x.name + ' ' + o.x.author).indexOf(norm(v.q)) !== -1; });
    list.sort(function (a, b) { return a.s.missing.length - b.s.missing.length || b.s.have - a.s.have; });
    var h = '<div class="stats"><div><b>' + all.length + '</b><span>серій у бібліотеці</span></div><div><b>' + full.length + '</b><span>зібрано повністю</span></div><div><b>' + one.length + '</b><span>бракує 1 книги</span></div></div>' +
      '<div class="bar"><input type="search" placeholder="Пошук серії" data-a="q" data-v="series" value="' + esc(v.q || '') + '"></div>' +
      '<div class="chips">' + [['not', 'Не зібрані'], ['one', 'Бракує 1'], ['full', 'Зібрані'], ['all', 'Усі']].map(function (c) { return '<button data-a="vset" data-k="series.f" data-v="' + c[0] + '" class="' + (v.f === c[0] ? 'on' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>';
    var m = more(list, 30, 'sern');
    h += '<div class="grid2">' + m.list.map(function (o) { return serCardShort(o.x, o.s); }).join('') + '</div>' + m.btn;
    var pubs = D.series.filter(function (x) { return x.kind === 'publisher' && D.books.some(function (b) { return b.series_id === x.id && isLib(b); }); });
    if (pubs.length) h += '<div class="h2">Серії видавництв</div>' + pubs.map(function (x) { return '<div class="card tap" data-a="series" data-id="' + x.id + '"><div class="t1">' + esc(x.name) + '</div><div class="t2">' + books(serStats(x).lib.length) + '</div></div>'; }).join('');
    return h;
  };
  function serCardShort(x, s) {
    var miss = s.missing.slice(0, 2).map(function (n) {
      var w = D.books.filter(function (b) { return b.series_id === x.id && Number(b.series_num) === n && !isLib(b) && !isGone(b); })[0];
      return '<div class="sm">Бракує #' + n + (w ? ' · ' + esc(w.title) + ' ' + (isWay(w) ? '<span class="pill p-w">в дорозі</span>' : w.sale_status ? '<span class="pill ' + (w.sale_status === 'Є у продажу' ? 'p-ok' : 'p-n') + '">' + esc(w.sale_status) + '</span>' : '') + (w.release && w.release >= TODAY ? ' <span class="pill p-n">' + dShort(w.release) + '</span>' : '') : ' <span class="xs mut">не в бажанках</span>') + '</div>';
    }).join('');
    return '<div class="card tap" data-a="series" data-id="' + x.id + '"><div class="row"><div class="g"><div class="t1">' + esc(x.name) + '</div><div class="t2">' + esc([x.author, x.publisher].filter(Boolean).join(' · ')) + '</div></div><b class="num">' + s.have + ' / ' + (s.total || '?') + '</b></div>' +
      '<div class="meter"><i style="width:' + (s.total ? Math.round(s.have / s.total * 100) : 0) + '%"></i></div>' + miss + (s.missing.length > 2 ? '<div class="xs mut">і ще ' + (s.missing.length - 2) + '</div>' : '') + '</div>';
  }
  function openSeries(sid) {
    SHEET_RENDER = function () { var el = sheetTop(); if (el && el.dataset.series) refillSheet(seriesCard(sid)); };
    var el = openSheet(seriesCard(sid), function () { SHEET_RENDER = null; }); el.dataset.series = '1';
  }
  function seriesCard(sid) {
    var x = S.series[sid]; if (!x) return head('Немає');
    var s = serStats(x);
    var h = head(ed('series', sid, 'name', x.name), esc(x.author || '') + (x.kind === 'publisher' ? ' · серія видавництва' : ''));
    h += '<div class="card">' + kvRow('Основних томів', ed('series', sid, 'main_total', x.main_total || x.total, null, 'num')) + kvRow('Новел і додаткових', ed('series', sid, 'extra_total', x.extra_total, null, 'num')) +
      kvRow('Вдома', s.have + ' з ' + (s.total || '?') + (s.extra ? ' + ' + s.extra + ' нов.' : '')) + kvRow('Прочитано', s.read) + kvRow('Видавництво', ed('series', sid, 'publisher', x.publisher)) +
      kvRow('Завершена', '<button class="ed" data-a="serflag" data-id="' + sid + '" data-f="finished">' + (x.finished ? 'так' : x.finished === false ? 'ні' : 'не знаю') + '</button>') +
      kvRow('Вся перекладена', '<button class="ed" data-a="serflag" data-id="' + sid + '" data-f="full_ua">' + (x.full_ua ? 'так' : x.full_ua === false ? 'ні' : 'не знаю') + '</button>') + '</div>';
    if (s.total) {
      h += '<div class="vol">';
      for (var i = 1; i <= s.total; i++) {
        var b = s.all.filter(function (y) { return Number(y.series_num) === i; }).sort(function (p, q) { return (isLib(q) ? 1 : 0) - (isLib(p) ? 1 : 0); })[0];
        var cls = !b ? 'v-n' : isLib(b) || isGone(b) ? (b.read_status === 'прочитано' ? 'v-r' : 'v-h') : isWay(b) ? 'v-o' : 'v-w';
        h += '<span class="' + cls + '" ' + (b ? 'data-a="book" data-id="' + b.id + '"' : 'data-a="wishvol" data-id="' + sid + '" data-v="' + i + '"') + ' title="' + esc(b ? b.title : 'додати в бажанки') + '">' + i + '</span>';
      }
      h += '</div><div class="xs mut">зелений — прочитано · синій — вдома · жовтий — в дорозі · пунктир — у бажанках · сірий — немає (натисни, щоб додати в бажанки)</div>';
    }
    h += '<div class="btns"><a class="btn sm" target="_blank" rel="noopener" href="https://www.goodreads.com/search?q=' + encodeURIComponent(x.name + ' ' + (x.author || '')) + '">Знайти серію на Goodreads</a></div>';
    var sorted = s.all.slice().sort(function (p, q) { return (Number(p.series_num) || 999) - (Number(q.series_num) || 999); });
    h += '<div class="h2">Книги</div>' + sorted.map(function (b) { return bookRow(b, '#' + (b.series_num != null ? String(b.series_num).replace(/\.0+$/, '') : '?') + (isNovella(b) ? ' · новела' : '') + ' · ' + (isLib(b) ? (b.read_status || 'не читала') : isWish(b) ? 'бажанка' : isWay(b) ? 'в дорозі' : 'продана')); }).join('');
    return h;
  }

  /* ---------- Читання ---------- */
  VIEWS['read.plan'] = function () {
    var yr = TODAY.slice(0, 4), yReads = readsIn(yr).length, goalY = (D.goals && D.goals.year) || 0, goalM = (D.goals && D.goals.month) || 0, mReads = readsIn(MONTH);
    var h = '<div class="stats"><div><b>' + mReads.length + (goalM ? ' / ' + goalM : '') + '</b><span>прочитано в ' + MONTHS_IN[+MONTH.slice(5) - 1] + '</span></div><div><b>' + yReads + (goalY ? ' / ' + goalY : '') + '</b><span>за ' + yr + ' рік</span></div></div>';
    if (goalY) h += '<div class="meter"><i style="width:' + Math.min(100, Math.round(yReads / goalY * 100)) + '%"></i></div>';
    var reading = D.books.filter(function (b) { return isLib(b) && b.read_status === 'читаю'; });
    h += '<div class="h2">Зараз читаю</div>' + (reading.length ? reading.map(function (b) { return bookRow(b, b.started_on ? 'з ' + dShort(b.started_on) : ''); }).join('') : '<div class="card mut sm">Нічого.</div>');
    var plan = D.books.filter(function (b) { return isLib(b) && b.plan_month === MONTH && b.read_status !== 'читаю'; });
    h += '<div class="h2">План на ' + MONTHS[+MONTH.slice(5) - 1] + '<button class="lnk" data-a="go" data-v="read/pick">Додати</button></div>' + (plan.length ? plan.map(function (b) { return bookRow(b, b.read_status === 'прочитано' ? 'прочитано ' + dShort(b.finished_on) : ''); }).join('') : '<div class="card mut sm">План порожній. Відкрий книгу й натисни «У план».</div>');
    if (mReads.length) h += '<div class="h2">Прочитано в ' + MONTHS_IN[+MONTH.slice(5) - 1] + '</div>' + coverGrid(mReads.map(function (e) { return e.b; }));
    return h;
  };
  VIEWS['read.pick'] = function () {
    var v = R.view.pick = R.view.pick || { g: [] };
    var cand = D.books.filter(function (b) { return isLib(b) && (b.read_status || 'не читала') === 'не читала' && !b.lent_to && !inKyiv(b); });
    var genres = uniq([].concat.apply([], cand.map(function (b) { return [b.genre].concat(b.genres || []); }))).sort();
    var pass = function (b) { return !v.g.length || v.g.some(function (g) { return b.genre === g || (b.genres || []).indexOf(g) !== -1; }); };
    var c = cand.filter(pass);
    // дочитати серію: наступний непрочитаний том у серіях, де вже щось прочитано
    var next = [];
    D.series.forEach(function (x) {
      var l = D.books.filter(function (b) { return b.series_id === x.id; }); if (!l.some(function (b) { return b.read_status === 'прочитано'; })) return;
      var n = c.filter(function (b) { return b.series_id === x.id; }).sort(function (a, b) { return (Number(a.series_num) || 99) - (Number(b.series_num) || 99); })[0];
      if (n) next.push(n);
    });
    var fresh = c.filter(function (b) { return b.bought_on && daysBetween(b.bought_on, TODAY) <= 90; }).sort(function (a, b) { return a.bought_on < b.bought_on ? 1 : -1; });
    var old = c.filter(function (b) { return b.bought_on; }).sort(function (a, b) { return a.bought_on < b.bought_on ? -1 : 1; }).slice(0, 12);
    var h = '<div class="sm mut">Жанри (можна кілька):</div><div class="chips">' + genres.map(function (g) { var on = v.g.indexOf(g) !== -1; return '<button data-a="pickg" data-v="' + esc(g) + '" class="' + (on ? 'on' : '') + '">' + esc(g) + '</button>'; }).join('') + (v.g.length ? '<button data-a="pickg" data-v="">скинути</button>' : '') + '</div>';
    h += '<div class="h2">Дочитати серію · ' + next.length + '</div>' + (next.length ? coverGrid(next.slice(0, 12)) : '<div class="card mut sm">Немає.</div>');
    h += '<div class="h2">Новеньке · ' + fresh.length + '</div>' + (fresh.length ? coverGrid(fresh.slice(0, 12)) : '<div class="card mut sm">За 3 місяці нових непрочитаних немає.</div>');
    h += '<div class="h2">Давно чекає</div>' + (old.length ? coverGrid(old) : '<div class="card mut sm">Немає.</div>');
    return h;
  };

  /* ---------- ＋ Додати: скриншот, посилання, текст, ISBN або вручну ---------- */
  var ADD = null;
  function openAdd(preset) {
    ADD = preset || { items: [], text: '', busy: '', step: 'in' };
    SHEET_RENDER = null;
    openSheet(addHtml(), function () { ADD = null; });
  }
  function addHtml() {
    var a = ADD, h = head(a.step === 'order' ? 'Замовлення' : 'Додати книгу');
    if (a.busy) return h + '<div class="empty">' + esc(a.busy) + '</div>';
    if (a.step === 'in') {
      return h + '<div class="drop"><button class="btn p" data-a="addshot">Скриншот</button><div class="xs" style="margin-top:6px">анонс, кошик чи лист про замовлення</div></div>' +
        '<label class="fld"><span>Або встав посилання, текст з магазину чи ISBN</span><textarea id="addtext" placeholder="https://… або назва й автор">' + esc(a.text) + '</textarea></label>' +
        '<div class="btns"><button class="btn p" data-a="addgo">Далі</button><button class="btn" data-a="addmanual">Вручну</button></div>';
    }
    h += a.items.map(function (it, i) {
      return '<div class="card"><div class="f2"><label class="fld"><span>Назва</span><input data-it="' + i + '" data-f="title" value="' + esc(it.title) + '"></label><label class="fld"><span>Автор</span><input data-it="' + i + '" data-f="author" value="' + esc(it.author) + '"></label>' +
        '<label class="fld"><span>Серія</span><input data-it="' + i + '" data-f="series" value="' + esc(it.series || '') + '"></label><label class="fld"><span>Номер</span><input data-it="' + i + '" data-f="part" inputmode="decimal" value="' + esc(it.part || '') + '"></label>' +
        '<label class="fld"><span>Ціна, грн</span><input data-it="' + i + '" data-f="price" inputmode="decimal" value="' + esc(it.price == null ? '' : it.price) + '"></label><label class="fld"><span>Видавництво</span><input data-it="' + i + '" data-f="pub" value="' + esc(it.pub || '') + '"></label></div>' +
        (it.release ? '<div class="xs mut">вихід: ' + esc(it.release) + (it.avail ? ' · ' + esc(it.avail) : '') + '</div>' : '') +
        (it.dup ? '<div class="sm" style="color:var(--b)">Уже є в бібліотеці: ' + esc(it.dup.title || '') + '</div>' : '') +
        '<button class="lnk" data-a="additdel" data-v="' + i + '">прибрати</button></div>';
    }).join('');
    h += '<div class="btns"><button class="btn sm" data-a="additnew">＋ ще книга</button></div>';
    if (a.step === 'order') {
      var o = a.order;
      h += '<div class="h2">Замовлення</div><div class="f2"><label class="fld"><span>Магазин</span><input id="o-shop" value="' + esc(o.shop || '') + '" list="shops"></label><label class="fld"><span>Номер</span><input id="o-no" value="' + esc(o.order_no || '') + '"></label>' +
        '<label class="fld"><span>Дата</span><input id="o-date" type="date" value="' + esc(o.ordered_on || TODAY) + '"></label><label class="fld"><span>Очікую</span><input id="o-exp" type="date" value="' + esc(o.expected_on || '') + '"></label>' +
        '<label class="fld"><span>Оплата</span><select id="o-pay"><option value="pre"' + (o.pay_kind !== 'post' ? ' selected' : '') + '>одразу</option><option value="post"' + (o.pay_kind === 'post' ? ' selected' : '') + '>післяплата (плачу при отриманні)</option></select></label>' +
        '<label class="fld"><span>Передзамовлення</span><select id="o-pre"><option value="">ні</option><option value="1"' + (o.preorder ? ' selected' : '') + '>так</option></select></label>' +
        '<label class="fld"><span>Знижка, грн</span><input id="o-disc" inputmode="decimal" value="' + esc(o.discount || '') + '"></label><label class="fld"><span>Доставка, грн (0 — безкоштовна)</span><input id="o-del" inputmode="decimal" value="' + esc(o.delivery == null ? '' : o.delivery) + '"></label></div>' +
        '<datalist id="shops">' + uniq(D.orders.map(function (x) { return x.shop; })).map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist>' +
        '<div class="btns"><button class="btn p" data-a="addorder">Зберегти замовлення</button><button class="btn" data-a="addback">Назад</button></div>';
    } else {
      h += '<div class="btns"><button class="btn p" data-a="addwish">У бажанки</button><button class="btn" data-a="addtoorder">Замовила</button><button class="btn" data-a="addown">Уже маю</button></div>';
    }
    return h;
  }
  function addSync() {
    var el = sheetTop(); if (!el || !ADD) return;
    $$('[data-it]', el).forEach(function (inp) { var it = ADD.items[+inp.dataset.it]; if (it) it[inp.dataset.f] = inp.value; });
    var t = $('#addtext', el); if (t) ADD.text = t.value;
    if (ADD.step === 'order') {
      var o = ADD.order, v = function (id) { var x = $('#' + id, el); return x ? x.value.trim() : ''; };
      o.shop = v('o-shop'); o.order_no = v('o-no'); o.ordered_on = v('o-date'); o.expected_on = v('o-exp'); o.pay_kind = v('o-pay'); o.preorder = !!v('o-pre');
      o.discount = v('o-disc'); o.delivery = v('o-del');
    }
  }
  function addRedraw() { refillSheet(addHtml()); }
  function addFromAi(items) {
    (items || []).forEach(function (x) {
      if (!x || !String(x.title || '').trim()) return;
      var rel = String(x.release || '');
      ADD.items.push({ title: String(x.title).trim(), author: String(x.author || '').trim(), series: x.series || '', part: x.part || '', total: x.total || '', pub: x.pub || '', price: x.price === '' || x.price == null || isNaN(Number(x.price)) ? null : Number(x.price),
        release: /^\d{4}-\d{2}(-\d{2})?$/.test(rel) ? rel : '', avail: x.avail || '', isbn: String(x.isbn || '').replace(/\D/g, ''), orig: x.orig || '', src: /^https:\/\//.test(String(x.src || '')) ? x.src : '', dup: x.dup && x.dup.kind === 'library' ? x.dup : null });
    });
    ADD.busy = ''; ADD.step = 'items';
    if (!ADD.items.length) { ADD.step = 'in'; toast('Не знайшла книг. Спробуй інакше або впиши вручну.', true); }
    addRedraw();
  }
  function shrinkImage(file, max) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { var k = Math.min(1, (max || 1600) / Math.max(img.width, img.height)); var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.88).split(',')[1]); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Не вдалося відкрити картинку')); };
      img.src = url;
    });
  }
  var FILE_FOR = 'add';
  $('#file').addEventListener('change', function (ev) {
    var files = Array.prototype.slice.call(ev.target.files || []); ev.target.value = '';
    if (!files.length || !ADD) return;
    addSync(); ADD.busy = 'Читаю скриншот…'; addRedraw();
    Promise.all(files.slice(0, 4).map(function (f) { return shrinkImage(f, 1600); }))
      .then(function (imgs) { return api('lbApiAi', { images: imgs, text: ADD.text || '' }); })
      .then(function (r) { addFromAi(r.items || []); })
      .catch(function (e) { if (ADD) { ADD.busy = ''; addRedraw(); } toast(e.message, true); });
  });
  $('#coverfile').addEventListener('change', function (ev) {
    var f = (ev.target.files || [])[0]; ev.target.value = ''; var id = Number(FILE_FOR); if (!f || !S.book[id]) return;
    toast('Завантажую фото…');
    shrinkImage(f, 900).then(function (b64) { return api('lbApiCoverUpload', { data: b64, title: S.book[id].title }); }).then(function (r) { saveBook(id, { cover: r.url }, 'Обкладинку змінено'); }).catch(function (e) { toast(e.message, true); });
  });
  function addGo() {
    addSync(); var t = ADD.text.trim();
    if (!t) { ADD.items.push({ title: '', author: '' }); ADD.step = 'items'; return addRedraw(); }
    var link = t.match(/https?:\/\/\S+/), isbn = t.replace(/[\s-]/g, '').match(/^(97[89]\d{10}|\d{9}[\dX])$/i);
    ADD.busy = link ? 'Відкриваю посилання…' : isbn ? 'Шукаю за ISBN…' : 'Читаю текст…'; addRedraw();
    var p = link ? api('lbApiFromLink', { url: link[0] }).then(function (r) { return r.items; }) :
      isbn ? api('lbApiLookup', { isbn: isbn[0] }).then(function (r) { return r && !r.notFound ? [{ title: r.title, author: r.author, series: r.seriesName, part: r.seriesNum, pub: r.pub, isbn: isbn[0], price: r.price, orig: r.orig, release: r.release, avail: r.avail, src: r.url }] : []; }) :
      api('lbApiAi', { text: t }).then(function (r) { return r.items; });
    p.then(addFromAi).catch(function (e) { if (ADD) { ADD.busy = ''; addRedraw(); } toast(e.message, true); });
  }
  function addItems() {
    addSync();
    var items = ADD.items.filter(function (x) { return String(x.title || '').trim(); });
    for (var i = 0; i < items.length; i++) if (!String(items[i].author || '').trim()) { toast('Впиши автора для «' + items[i].title + '»', true); return null; }
    if (!items.length) { toast('Немає жодної книги', true); return null; }
    return items.map(function (x) { return { row: x.row || null, title: x.title, author: x.author, series: x.series, part: x.part, total: x.total, pub: x.pub, price: x.price === '' ? null : x.price, release: x.release, avail: x.avail, isbn: x.isbn, orig: x.orig, src: x.src }; });
  }
  function addWish() {
    var items = addItems(); if (!items) return;
    ADD.busy = 'Зберігаю…'; addRedraw();
    api('lbApiOrder', { mode: 'wish', items: items }).then(function (r) { closeSheet(); toast('У бажанках: ' + (r.added + r.updated) + '. Шукаю, чого бракує…'); load(); fillSoon(); }).catch(function (e) { ADD.busy = ''; addRedraw(); toast(e.message, true); });
  }
  function addOrder() {
    var items = addItems(); if (!items) return;
    var o = ADD.order;
    ADD.busy = 'Зберігаю замовлення…'; addRedraw();
    api('lbV2NewOrder', { items: items, shop: o.shop, order_no: o.order_no, ordered_on: o.ordered_on || TODAY, expected_on: o.expected_on, pay_kind: o.pay_kind, preorder: o.preorder,
      discount: o.discount === '' ? null : o.discount, delivery: o.delivery === '' ? null : o.delivery })
      .then(function (r) { closeSheet(); toast('Замовлення збережено: ' + books(r.rows.length)); load(); }).catch(function (e) { ADD.busy = ''; addRedraw(); toast(e.message, true); });
  }
  function addOwn() {
    var items = addItems(); if (!items) return;
    ADD.busy = 'Додаю в бібліотеку…'; addRedraw();
    api('lbApiOrder', { mode: 'wish', items: items }).then(function (r) {
      fillSoon();
      return Promise.all(r.rows.map(function (id) { return api('lbV2Set', { table: 'books', id: id, set: { stage: 'library', bought_on: TODAY, place_id: S.home ? S.home.id : null } }); }));
    }).then(function () { closeSheet(); toast('Додано. Тепер розклади на полицю.'); load(); }).catch(function (e) { ADD.busy = ''; addRedraw(); toast(e.message, true); });
  }

  /* ---------- замовлення окремо ---------- */
  function openOrder(oid) {
    SHEET_RENDER = function () { var el = sheetTop(); if (el && el.dataset.order) refillSheet(orderSheet(oid)); };
    var el = openSheet(orderSheet(oid), function () { SHEET_RENDER = null; }); el.dataset.order = '1';
  }
  function orderSheet(oid) {
    var o = S.order[oid]; if (!o) return head('Немає');
    var sum = o.books.reduce(function (t, b) { return t + (Number(b.price) || 0); }, 0);
    var h = head(esc(o.shop || 'Замовлення') + (o.order_no ? ' №' + esc(o.order_no) : ''));
    h += '<div class="card">' + kvRow('Магазин', ed('orders', oid, 'shop', o.shop)) + kvRow('Номер', ed('orders', oid, 'order_no', o.order_no)) + kvRow('Дата', ed('orders', oid, 'ordered_on', o.ordered_on, o.ordered_on ? dShort(o.ordered_on) : null, 'date')) +
      kvRow('Очікую', ed('orders', oid, 'expected_on', o.expected_on, o.expected_on ? dShort(o.expected_on) : null, 'date')) +
      kvRow('Оплата', '<button class="ed" data-a="opay" data-id="' + oid + '">' + (o.pay_kind === 'post' ? 'післяплата' : 'одразу') + '</button>') +
      kvRow('Оплатила', ed('orders', oid, 'paid_on', o.paid_on, o.paid_on ? dShort(o.paid_on) : null, 'date')) +
      kvRow('Передзамовлення', '<button class="ed" data-a="opre" data-id="' + oid + '">' + (o.preorder ? 'так' : 'ні') + '</button>') + '</div>';
    h += '<div class="h2">Гроші</div><div class="card">' + kvRow('Книги', money(sum)) + kvRow('Знижка', ed('orders', oid, 'discount', o.discount, o.discount != null ? '− ' + money(o.discount) : null, 'num')) +
      kvRow('Доставка', ed('orders', oid, 'delivery', o.delivery, o.delivery != null ? (Number(o.delivery) ? money(o.delivery) : 'безкоштовна') : null, 'num')) + '<div class="kv"><span><b>Разом</b></span><b>' + money(orderTotal(o)) + '</b></div></div>';
    h += '<div class="h2">Книги · ' + o.books.length + '</div>' + o.books.map(function (b) { return bookRow(b, (b.price != null ? 'ціна ' + money(b.price) : '') + (b.$cost != null && b.$cost !== Number(b.price) ? ' · мені ' + money(b.$cost) : '') + ' · ' + STEPS[Math.min(wayStep(b), 5)]); }).join('');
    var st = o.books.length ? Math.min.apply(null, o.books.map(wayStep)) : 6;
    h += '<div class="btns">' + (st <= 1 ? '<button class="btn" data-a="ottn" data-id="' + oid + '">ТТН</button>' : '') + (st >= 1 && st <= 2 ? '<button class="btn p" data-a="opicked" data-id="' + oid + '">Забрали в Києві</button>' : '') +
      (!o.books.length ? '<button class="btn danger" data-a="odel" data-id="' + oid + '">Видалити порожнє замовлення</button>' : '') + '</div>';
    return h;
  }
  function pickedUp(ids, oid) {
    var o = oid ? S.order[oid] : null;
    var set = { stage: 'library', bought_on: TODAY, place_id: S.kyiv ? S.kyiv.id : null };
    var p = Promise.all(ids.map(function (id) { var b = S.book[id]; return api('lbV2Set', { table: 'books', id: id, set: { stage: 'library', bought_on: b.bought_on || TODAY, place_id: set.place_id } }); }));
    if (o && o.pay_kind === 'post' && !o.paid_on) p = p.then(function () { return api('lbV2Set', { table: 'orders', id: o.id, set: { paid_on: TODAY } }); });
    toast('Записую…');
    return p.then(function () { toast(books(ids.length) + ' у Києві, чекають посилки'); return load(); }).catch(function (e) { toast(e.message, true); load(); });
  }
  /* посилка з Києва: мама збирає, перевізник, ~70 € */
  var KSEL = null;
  function prioBtns(b) { return '<span class="prio">' + ['1', '2', '3'].map(function (n) { return '<button data-a="kprio" data-id="' + b.id + '" data-v="' + n + '" class="' + (b.kyiv_prio === n ? 'on' : '') + '" aria-label="Пріоритет ' + n + '">' + n + '</button>'; }).join('') + '</span>'; }
  function kyivList() { return D.books.filter(function (b) { return inKyiv(b) && !(b.parcel_id && S.parcel[b.parcel_id] && S.parcel[b.parcel_id].kind === 'kyiv' && !S.parcel[b.parcel_id].got_on); }); }
  function prioOf(b) { return ['1', '2', '3'].indexOf(b.kyiv_prio) > -1 ? b.kyiv_prio : ''; }
  function kyivSheet() {
    var list = kyivList();
    if (!KSEL) { var hasP = list.some(function (b) { return b.kyiv_prio === '1'; }); KSEL = {}; list.forEach(function (b) { KSEL[b.id] = hasP ? b.kyiv_prio === '1' : true; }); }
    var n = list.filter(function (b) { return KSEL[b.id]; }).length;
    var h = head('Посилка з Києва', 'Познач, що їде цією посилкою. Цифри 1–3 справа: що везти першим.');
    [['1', 'Пріоритет 1'], ['2', 'Пріоритет 2'], ['3', 'Пріоритет 3'], ['', 'Без пріоритету']].forEach(function (g) {
      var gl = list.filter(function (b) { return prioOf(b) === g[0]; });
      if (!gl.length) return;
      gl.sort(function (a, b) { return (a.author || '').localeCompare(b.author || '', 'uk'); });
      var allOn = gl.every(function (b) { return KSEL[b.id]; });
      h += '<div class="h2"><span>' + g[1] + ' <span class="mut">· ' + gl.length + '</span></span><button class="lnk" data-a="kgrp" data-v="' + g[0] + '" data-on="' + (allOn ? '0' : '1') + '">' + (allOn ? 'зняти всі' : 'вибрати всі') + '</button></div>';
      h += gl.map(function (b) { return '<div class="card row"><label class="row g" style="cursor:pointer;gap:10px;min-width:0"><input type="checkbox" class="ksel" value="' + b.id + '"' + (KSEL[b.id] ? ' checked' : '') + ' style="width:22px;height:22px;flex:none">' + cov(b) + '<div class="g"><div class="t1 one">' + esc(b.title) + '</div><div class="t2 one">' + esc(b.author) + '</div></div></label>' + prioBtns(b) + '</div>'; }).join('');
    });
    h += '<div class="f2"><label class="fld"><span>Відправили</span><input id="k-sent" type="date" value="' + TODAY + '"></label><label class="fld"><span>Ціна, €</span><input id="k-cost" inputmode="decimal" value="70"></label></div>' +
      '<div class="sm mut">У гривні перерахую за курсом НБУ на день, коли посилка приїде й ти заплатиш.</div><div class="btns"><button class="btn p" data-a="ksendgo">Посилка поїхала · <span id="k-n">' + books(n) + '</span></button></div>';
    return h;
  }
  function kyivSend() {
    if (!kyivList().length) return toast('У Києві немає книг, що чекають посилки');
    KSEL = null;
    SHEET_RENDER = function () { var el = sheetTop(); if (el && el.dataset.kyiv) { var sh = $('.sheet', el), sc = sh.scrollTop; refillSheet(kyivSheet()); $('.sheet', el).scrollTop = sc; } };
    var el = openSheet(kyivSheet(), function () { SHEET_RENDER = null; KSEL = null; }); el.dataset.kyiv = '1';
    el.addEventListener('change', function (e) { var c = e.target; if (c.classList && c.classList.contains('ksel') && KSEL) { KSEL[Number(c.value)] = c.checked; var k = $('#k-n', el); if (k) k.textContent = books(Object.keys(KSEL).filter(function (x) { return KSEL[x]; }).length); } });
  }
  function kyivParcel(pid) {
    var p = S.parcel[pid]; if (!p) return;
    var h = head('Посилка з Києва', (p.sent_on ? 'відправили ' + dShort(p.sent_on) : '') + (p.got_on ? ' · приїхала ' + dShort(p.got_on) : ' · їде'));
    h += '<div class="card">' + kvRow('Ціна', ed('parcels', pid, 'cost', p.cost, p.cost != null ? p.cost + (p.currency === 'EUR' ? ' €' : ' грн') : null, 'num')) + kvRow('У гривнях', ed('parcels', pid, 'cost_uah', p.cost_uah, p.cost_uah != null ? money(p.cost_uah) : null, 'num')) +
      kvRow('Відправили', ed('parcels', pid, 'sent_on', p.sent_on, p.sent_on ? dShort(p.sent_on) : null, 'date')) + kvRow('Приїхала', ed('parcels', pid, 'got_on', p.got_on, p.got_on ? dShort(p.got_on) : null, 'date')) + '</div>';
    if (!p.got_on) h += '<div class="btns"><button class="btn p" data-a="kgot" data-id="' + pid + '">Посилка приїхала</button></div>';
    h += '<div class="h2">Книги · ' + p.books.length + '</div>' + p.books.map(function (b) { return bookRow(b); }).join('');
    openSheet(h);
  }
  function kyivGot(pid) {
    var p = S.parcel[pid]; if (!p) return;
    var ids = p.books.map(function (b) { return b.id; });
    toast('Записую…');
    api('lbV2Set', { table: 'parcels', id: pid, set: { got_on: TODAY } })
      .then(function () { return ids.length && S.home ? api('lbV2Move', { ids: ids, place_id: S.home.id }) : null; })
      .then(function () { closeAll(); toast('Посилка вдома. Розклади книги по полицях.'); return load(); })
      .then(function () { if (ids.length) shelveFlow(); })
      .catch(function (e) { toast(e.message, true); load(); });
  }
  /* розкласти: по одній книзі, кнопки з полицями */
  function shelveFlow() {
    var list = D.books.filter(needsShelf);
    if (!list.length) return toast('Усе розкладено');
    var b = list[0];
    var spots = D.places.filter(function (p) { return (p.kind === 'shelf' && !(S.kids[p.id] || []).some(function (k) { return k.kind === 'row'; })) || p.kind === 'row' || p.kind === 'spot'; });
    var sug = suggestPlace(b);
    var h = head('Розкласти · ' + list.length) + '<div class="row">' + cov(b, 'lg') + '<div class="g"><div class="t1">' + esc(b.title) + '</div><div class="t2">' + esc(b.author) + '</div>' + (sug ? '<div class="sm" style="margin-top:6px">Серія чи автор уже стоять тут: <b>' + esc(placeName(sug, true)) + '</b></div>' : '') + '</div></div>';
    if (sug) h += '<div class="btns"><button class="btn p w" data-a="shelveto" data-id="' + b.id + '" data-v="' + sug + '">Сюди: ' + esc(placeName(sug, true)) + '</button></div>';
    h += '<div class="chips" style="margin-top:10px">' + spots.map(function (p) { return '<button data-a="shelveto" data-id="' + b.id + '" data-v="' + p.id + '">' + esc(placeName(p.id, true)) + '</button>'; }).join('') + '</div><div class="btns">' + (S.kyiv ? '<button class="btn" data-a="shelveto" data-id="' + b.id + '" data-v="' + S.kyiv.id + '">Насправді в Києві</button>' : '') + '<button class="btn" data-a="shelveskip" data-id="' + b.id + '">Пізніше</button></div>';
    if (SHEETS.length && sheetTop().dataset.shelve) refillSheet(h); else { var el = openSheet(h); el.dataset.shelve = '1'; }
  }
  function suggestPlace(b) {
    var near = D.books.filter(function (x) { return x.id !== b.id && isLib(x) && x.place_id && !inKyiv(x) && !needsShelf(x) && ((b.series_id && x.series_id === b.series_id) || (S.authorsOf[b.id] || []).some(function (a) { return (S.authorsOf[x.id] || []).indexOf(a) !== -1; })); });
    var c = {}; near.forEach(function (x) { c[x.place_id] = (c[x.place_id] || 0) + (x.series_id === b.series_id ? 3 : 1); });
    var best = Object.keys(c).sort(function (a, z) { return c[z] - c[a]; })[0];
    return best ? Number(best) : null;
  }

  /* ---------- налаштування й пошук ---------- */
  function openMe() {
    var loc = {}; try { loc = JSON.parse(localStorage.getItem('lb.v2.look') || '{}'); } catch (e) {}
    var st = settings(), theme = loc.theme || st.theme || 'denim', dark = loc.dark || st.dark || 'auto';
    var h = head('Налаштування');
    h += '<div class="h2">Колір</div><div class="seg">' + [['denim', 'Світла (Денім)'], ['plum', 'Слива']].map(function (t) { return '<button data-a="look" data-k="theme" data-v="' + t[0] + '" class="' + (theme === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="seg">' + [['auto', 'Як у телефоні'], ['day', 'День'], ['night', 'Ніч']].map(function (t) { return '<button data-a="look" data-k="dark" data-v="' + t[0] + '" class="' + (dark === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    h += '<div class="h2">Цілі й гроші</div><div class="card">' + kvRow('Бюджет на місяць', ed('settings', 0, 'budget', st.budget || 5000, money(st.budget || 5000), 'num')) +
      kvRow('Мета на рік', (D.goals && D.goals.year) || '—') + kvRow('Мета на місяць', (D.goals && D.goals.month) || '—') + '</div><div class="xs mut">Мету читання поки змінюй у старому сайті.</div>';
    h += '<div class="h2">Перевірка даних</div><div class="card">' + kvRow('Знахідки чекають «Так»', '<b>' + FILL.n + '</b>') + kvRow('Книг із пропусками', FILL.books) +
      '<div class="btns"><a class="btn p" href="fill.html">Відкрити всі пропозиції</a><button class="btn" data-a="fillall">Перевірити все зараз</button></div><div class="xs mut">Шукаю в MEGOGO, Goodreads і Yakaboo, перевіряю жанри й описи. Нічого не записую без твого «Так».</div></div>';
    h += '<div class="h2">Інше</div><div class="btns"><a class="btn" href="../">Відкрити старий сайт</a><button class="btn" data-a="reload">Оновити дані</button></div>';
    openSheet(h);
  }
  function openSearch() {
    var h = head('Пошук') + '<label class="fld"><input id="gq" type="search" placeholder="Назва, автор, серія, ISBN" data-focus="1"></label><div id="gres"></div>';
    var el = openSheet(h);
    $('#gq', el).addEventListener('input', function () {
      var q = this.value.trim(); if (q.length < 2) { $('#gres', el).innerHTML = ''; return; }
      var bs = D.books.filter(function (b) { return match(b, q); }).slice(0, 30);
      var as = D.authors.filter(function (a) { return norm(a.name + ' ' + (a.aliases || []).join(' ')).indexOf(norm(q)) !== -1; }).slice(0, 5);
      var ss = D.series.filter(function (x) { return norm(x.name).indexOf(norm(q)) !== -1; }).slice(0, 5);
      $('#gres', el).innerHTML = as.map(function (a) { return '<div class="card tap" data-a="author" data-id="' + a.id + '"><span class="pill p-a">автор</span> ' + esc(a.name) + '</div>'; }).join('') +
        ss.map(function (x) { return '<div class="card tap" data-a="series" data-id="' + x.id + '"><span class="pill p-a">серія</span> ' + esc(x.name) + '</div>'; }).join('') +
        bs.map(function (b) { return bookRow(b, isWish(b) ? 'бажанка' : isWay(b) ? 'в дорозі' : isGone(b) ? (b.stage === 'sold' ? 'продана' : 'подарована') : esc(placeName(b.place_id, true))); }).join('') || '<div class="empty">Нічого.</div>';
    });
  }

  /* ---------- вибір кількох книг ---------- */
  function selBar() {
    if (!R.sel) return '';
    var n = Object.keys(R.sel).length;
    return '<div class="abar"><b>Вибрано: ' + n + '</b><button class="btn sm" data-a="selmove"' + (n ? '' : ' disabled') + '>Переставити</button><button class="btn sm" data-a="selread"' + (n ? '' : ' disabled') + '>Прочитано</button><button class="btn sm" data-a="selend">Готово</button></div>';
  }

  /* ---------- дії ---------- */
  function setView(path, val) { var p = path.split('.'); R.view[p[0]] = R.view[p[0]] || {}; R.view[p[0]][p[1]] = val; }
  var ACT = {
    tab: function (t) { go(t.dataset.v, null); },
    sub: function (t) { go(R.tab, t.dataset.v); },
    go: function (t) { closeAll(); var p = t.dataset.v.split('/'); go(p[0], p[1]); },
    add: function () { openAdd(); },
    me: function () { openMe(); },
    search: function () { openSearch(); },
    close: function () { closeSheet(); },
    addhere: function (t) { addHere(Number(t.dataset.id)); },
    addherego: function (t) {
      var el = sheetTop(), pick = el && el._pick || {}, pid = Number(t.dataset.id);
      var ids = Object.keys(pick).filter(function (k) { return pick[k]; }).map(Number);
      if (!ids.length) return toast('Не вибрано жодної книги', true);
      closeSheet(); moveBooks(ids, pid, null);
    },
    reload: function () { closeSheet(); load(); },
    book: function (t) { openBook(Number(t.dataset.id)); },
    author: function (t) { openAuthor(Number(t.dataset.id)); },
    series: function (t) { openSeries(Number(t.dataset.id)); },
    shelf: function (t) { openShelf(Number(t.dataset.id)); },
    orderc: function (t) { openOrder(Number(t.dataset.id)); },
    kparcel: function (t) { kyivParcel(Number(t.dataset.id)); },
    more: function (t) { R.view[t.dataset.v] = Number(t.dataset.n); render(); },
    vset: function (t) { var v = t.dataset.v; setView(t.dataset.k, v === '1' ? true : v); render(); },
    fillyes: function (t) { fillDecide(Number(t.dataset.id), true, t); },
    fillno: function (t) { fillDecide(Number(t.dataset.id), false, t); },
    fillrun: function (t) { var id = Number(t.dataset.id); t.disabled = true; t.textContent = 'Шукаю…'; api('lbFillRun', { id: id }).then(function (r) { FILL.props[id] = r.proposals; if (!r.proposals.length) { delete FILL.props[id]; toast('Нічого нового не знайшла'); } else toast('Знайшла: ' + r.proposals.length); if (SHEET_RENDER) SHEET_RENDER(); }).catch(function (e) { toast(e.message, true); t.disabled = false; }); },
    fillall: function (t) { t.disabled = true; t.textContent = 'Перевіряю… (до 2 хвилин)'; api('lbFillRun', {}).then(function (r) { return fillLoad().then(function () { toast('Готово. Знахідок чекає: ' + FILL.n + (r.left ? ' · ще ' + r.left + ' перевірю наступного разу' : '')); closeSheet(); openMe(); }); }).catch(function (e) { toast(e.message, true); t.disabled = false; }); },
    fclear: function () { var v = libFilters(); ['rs', 'where', 'genre', 'author', 'series', 'pub', 'lang', 'size', 'rate', 'tag', 'place', 'gap'].forEach(function (k) { v[k] = ''; }); render(); },
    pickg: function (t) { var v = R.view.pick, g = t.dataset.v; if (!g) v.g = []; else if (v.g.indexOf(g) !== -1) v.g = v.g.filter(function (x) { return x !== g; }); else v.g.push(g); render(); },
    ed: function (t) {
      if (t.dataset.t === 'settings') {
        openSheet(head('Бюджет на місяць') + '<label class="fld"><input id="budv" inputmode="numeric" value="' + (settings().budget || 5000) + '" data-focus="1"></label><div class="btns"><button class="btn p" data-a="budsave">Зберегти</button></div>');
        return;
      }
      editField(t);
    },
    budsave: function () {
      var v = Number(String($('#budv', sheetTop()).value).replace(/\s/g, '')); if (!(v >= 0)) return toast('Тут потрібне число', true);
      D.settings = D.settings || {}; D.settings.budget = v; closeSheet(); refreshAll();
      api('lbV2Settings', { budget: v }).then(function (r) { D.settings = r; toast('Бюджет: ' + money(v)); }).catch(function (e) { toast(e.message, true); });
    },
    edsave: function (t) { edCommit(t, false); },
    edclear: function (t) { edCommit(t, true); },
    look: function (t) {
      var loc = {}; try { loc = JSON.parse(localStorage.getItem('lb.v2.look') || '{}'); } catch (e) {}
      loc[t.dataset.k] = t.dataset.v; try { localStorage.setItem('lb.v2.look', JSON.stringify(loc)); } catch (e) {}
      var p = {}; p[t.dataset.k] = t.dataset.v; api('lbV2Settings', p).then(function (r) { D.settings = r; }).catch(function () {});
      closeSheet(); applyTheme(); openMe();
    },
    rstat: function (t) {
      var id = Number(t.dataset.id), v = t.dataset.v, b = S.book[id], set = { read_status: v };
      if (v === 'прочитано' && !b.finished_on) set.finished_on = TODAY;
      if (v === 'читаю' && !b.started_on) set.started_on = TODAY;
      saveBook(id, set, v === 'прочитано' ? 'Вітаю! Дочитала 🎉' : 'Збережено');
    },
    reread: function (t) {
      var id = Number(t.dataset.id); saveBook(id, { read_status: 'читаю', started_on: TODAY }, 'Перечитуєш. Коли дочитаєш, обидва прочитання порахуються');
    },
    rate: function (t) { saveBook(Number(t.dataset.id), { rating: Number(t.dataset.v) }); },
    plan: function (t) { var b = S.book[Number(t.dataset.id)]; saveBook(b.id, { plan_month: b.plan_month === MONTH ? null : MONTH }, b.plan_month === MONTH ? 'Прибрала з плану' : 'Додала в план'); },
    wkind: function (t) { saveBook(Number(t.dataset.id), { wish_kind: t.dataset.v }); },
    lying: function (t) { var b = S.book[Number(t.dataset.id)]; saveBook(b.id, { lying: !b.lying }); },
    serflag: function (t) { var x = S.series[Number(t.dataset.id)], f = t.dataset.f, set = {}; set[f] = x[f] === true ? false : x[f] === false ? null : true; saveRow('series', x.id, set); },
    order: function (t) {
      var b = S.book[Number(t.dataset.id)];
      openAdd({ step: 'order', items: [{ row: b.id, title: b.title, author: b.author, series: (seriesOf(b) || {}).name || '', part: b.series_num || '', pub: b.publisher || '', price: b.price }], order: { shop: b.shop || '', ordered_on: TODAY, pay_kind: 'pre' }, text: '' });
    },
    gotwish: function (t) { var id = Number(t.dataset.id); saveBook(id, { stage: 'library', bought_on: TODAY, place_id: S.home ? S.home.id : null }, 'Книга в бібліотеці. Розклади її на полицю.'); },
    delwish: function (t) {
      var b = S.book[Number(t.dataset.id)];
      if (!confirmInline(t, 'Точно видалити?')) return;
      api('lbApiDeleteWish', { row: b.id, author: b.author, title: b.title }).then(function () { closeAll(); toast('Бажанку видалено'); load(); }).catch(function (e) { toast(e.message, true); });
    },
    lend: function (t) {
      var id = Number(t.dataset.id);
      openSheet(head('Позичити') + '<label class="fld"><span>Кому</span><input id="lendto" data-focus="1"></label><label class="fld"><span>Повернути до (необов\'язково)</span><input id="lendby" type="date"></label><div class="btns"><button class="btn p" data-a="lendgo" data-id="' + id + '">Позичила</button></div>');
    },
    lendgo: function (t) { var to = $('#lendto', sheetTop()).value.trim(), by = $('#lendby', sheetTop()).value; if (!to) return toast('Впиши, кому', true); closeSheet(); saveBook(Number(t.dataset.id), { lent_to: to, lent_on: TODAY, return_by: by || null }, 'Позичено'); },
    returned: function (t) { saveBook(Number(t.dataset.id), { lent_to: null }, 'Книга вдома'); },
    sell: function (t) {
      var id = Number(t.dataset.id);
      openSheet(head('Продала') + '<div class="f2"><label class="fld"><span>Дата</span><input id="sold-d" type="date" value="' + TODAY + '"></label><label class="fld"><span>Ціна, грн</span><input id="sold-p" inputmode="decimal" data-focus="1"></label></div><div class="btns"><button class="btn p" data-a="sellgo" data-id="' + id + '">Зберегти</button></div>');
    },
    sellgo: function (t) { var el = sheetTop(), p = $('#sold-p', el).value.replace(',', '.').trim(); closeSheet(); saveBook(Number(t.dataset.id), { stage: 'sold', sold_on: $('#sold-d', el).value || TODAY, sold_price: p === '' ? null : Number(p) }, 'Продано'); },
    give: function (t) { if (!confirmInline(t, 'Так, подарувала')) return; saveBook(Number(t.dataset.id), { stage: 'gifted' }, 'Подаровано'); },
    moveone: function (t) { moveSheet([Number(t.dataset.id)]); },
    mvgo: function (t) {
      var el = sheetTop(), ids = t.dataset.ids.split(',').map(Number), pid = Number($('#mvp', el).value), pos = Number($('#mvpos', el).value) || null, ly = $('#mvly', el).value;
      closeSheet(); moveBooks(ids, pid, pos, ly === '' ? null : ly === '1'); if (R.sel) { R.sel = null; render(); }
    },
    mvquick: function (t) { var ids = t.dataset.ids.split(',').map(Number); closeSheet(); moveBooks(ids, Number(t.dataset.v), null); if (R.sel) { R.sel = null; render(); } },
    selstart: function () { R.sel = {}; render(); },
    selend: function () { R.sel = null; render(); },
    pick: function (t) { var id = Number(t.dataset.id); if (R.sel[id]) delete R.sel[id]; else R.sel[id] = 1; render(); },
    selmove: function () { moveSheet(Object.keys(R.sel).map(Number)); },
    selread: function () {
      var ids = Object.keys(R.sel).map(Number); R.sel = null;
      Promise.all(ids.map(function (id) { var b = S.book[id]; b.read_status = 'прочитано'; return api('lbV2Set', { table: 'books', id: id, set: { read_status: 'прочитано', finished_on: b.finished_on || TODAY } }); }))
        .then(function () { toast('Позначено: ' + books(ids.length)); load(); }).catch(function (e) { toast(e.message, true); load(); });
      derive(); render();
    },
    place: function (t) { placeSheet(Number(t.dataset.id)); },
    placeadd: function (t) { placeSheet(null, t.dataset.id); },
    plsave: function (t) {
      var el = sheetTop(), id = Number(t.dataset.id) || null, name = $('#pln', el).value.trim(); if (!name) return toast('Дай назву', true);
      var row = { name: name, note: $('#plnote', el).value.trim() || null, ordered: $('#plo', el).value === '1' };
      closeSheet();
      if (id) return saveRow('places', id, row, 'Збережено');
      row.parent_id = Number($('#plp', el).value) || null; row.kind = $('#plk', el).value; row.pos = ((S.kids[row.parent_id || 0] || []).length + 1);
      api('lbV2Create', { table: 'places', row: row }).then(function () { toast('Місце додано'); load(); }).catch(function (e) { toast(e.message, true); });
    },
    plrows: function (t) {
      var id = Number(t.dataset.id); closeSheet();
      Promise.all([api('lbV2Create', { table: 'places', row: { parent_id: id, kind: 'row', name: 'Передній ряд', pos: 1 } }), api('lbV2Create', { table: 'places', row: { parent_id: id, kind: 'row', name: 'Задній ряд', pos: 2 } })])
        .then(function () { toast('Ряди додано'); load(); }).catch(function (e) { toast(e.message, true); });
    },
    pldel: function (t) { if (!confirmInline(t, 'Точно видалити?')) return; closeSheet(); api('lbV2Delete', { table: 'places', id: Number(t.dataset.id) }).then(function () { toast('Видалено'); load(); }).catch(function (e) { toast(e.message, true); }); },
    cover: function (t) {
      var id = Number(t.dataset.id);
      openSheet(head('Обкладинка') + '<div class="btns"><button class="btn p" data-a="coverphoto" data-id="' + id + '">Сфотографувати чи вибрати фото</button></div><label class="fld"><span>Або посилання на картинку</span><input id="covurl" placeholder="https://…"></label><div class="btns"><button class="btn" data-a="coverurl" data-id="' + id + '">Зберегти посилання</button></div>');
    },
    coverphoto: function (t) { FILE_FOR = t.dataset.id; closeSheet(); $('#coverfile').click(); },
    coverurl: function (t) { var u = $('#covurl', sheetTop()).value.trim(); if (!/^https?:\/\//.test(u)) return toast('Потрібне посилання https://…', true); closeSheet(); saveBook(Number(t.dataset.id), { cover: u }, 'Обкладинку змінено'); },
    lookup: function (t) {
      var b = S.book[Number(t.dataset.id)]; toast('Шукаю…');
      api('lbApiLookup', { isbn: b.isbn, title: b.title, author: b.author, pub: b.publisher }).then(function (r) {
        if (!r || r.notFound) return toast('Нічого не знайшла', true);
        var set = {}, f = { cover: r.cover, pages: r.pages, publisher: r.pub, orig_title: r.orig, isbn: r.isbn, lang: r.language };
        Object.keys(f).forEach(function (k) { if (f[k] && (b[k] == null || b[k] === '')) set[k] = f[k]; });
        if (r.description) CARD.desc[b.id] = Object.assign({}, CARD.desc[b.id] || {}, { description: r.description });
        if (!Object.keys(set).length) { refreshAll(); return toast('Усе вже заповнено (' + (r.sources || []).join(', ') + ')'); }
        saveBook(b.id, set, 'Дописала: ' + Object.keys(set).map(function (k) { return FIELD[k] || k; }).join(', '));
      }).catch(function (e) { toast(e.message, true); });
    },
    setser: function (t) {
      var b = S.book[Number(t.dataset.id)];
      openSheet(head('Серія') + '<label class="fld"><span>Вибери серію</span><select id="sersel"><option value="">без серії</option>' + D.series.slice().sort(function (a, z) { return a.name.localeCompare(z.name, 'uk'); }).map(function (x) { return '<option value="' + x.id + '"' + (x.id === b.series_id ? ' selected' : '') + '>' + esc(x.name) + (x.author ? ' · ' + esc(x.author) : '') + '</option>'; }).join('') + '</select></label>' +
        '<label class="fld"><span>Номер</span><input id="sernum" inputmode="decimal" value="' + esc(b.series_num == null ? '' : b.series_num) + '"></label><div class="btns"><button class="btn p" data-a="setsergo" data-id="' + b.id + '">Зберегти</button></div>');
    },
    setsergo: function (t) { var el = sheetTop(), s = $('#sersel', el).value, n = $('#sernum', el).value.replace(',', '.'); closeSheet(); saveBook(Number(t.dataset.id), { series_id: s ? Number(s) : null, series_num: n === '' ? null : Number(n) }, 'Збережено'); },
    wishvol: function (t) {
      var x = S.series[Number(t.dataset.id)];
      openAdd({ step: 'items', items: [{ title: '', author: (x.author || '').split(',')[0], series: x.name, part: t.dataset.v, pub: x.publisher || '' }], text: '' });
    },
    neworder: function () { openAdd({ step: 'order', items: [{ title: '', author: '' }], order: { ordered_on: TODAY, pay_kind: 'pre' }, text: '' }); },
    addshot: function () { $('#file').click(); },
    addgo: function () { addGo(); },
    addmanual: function () { addSync(); ADD.items.push({ title: '', author: '' }); ADD.step = 'items'; addRedraw(); },
    additnew: function () { addSync(); ADD.items.push({ title: '', author: '' }); addRedraw(); },
    additdel: function (t) { addSync(); ADD.items.splice(Number(t.dataset.v), 1); if (!ADD.items.length) ADD.step = 'in'; addRedraw(); },
    addwish: function () { addWish(); },
    addtoorder: function () { addSync(); ADD.order = ADD.order || { ordered_on: TODAY, pay_kind: 'pre' }; ADD.step = 'order'; addRedraw(); },
    addback: function () { addSync(); ADD.step = 'items'; addRedraw(); },
    addorder: function () { addSync(); addOrder(); },
    addown: function () { addOwn(); },
    ottn: function (t) {
      var o = S.order[Number(t.dataset.id)];
      openSheet(head('ТТН Нової пошти') + '<label class="fld"><input id="ttnv" inputmode="numeric" data-focus="1" value="' + esc((o.books[0] || {}).ttn || '') + '"></label><div class="sm mut">Статус перевірятиметься сам щогодини.</div><div class="btns"><button class="btn p" data-a="ttngo" data-id="' + o.id + '">Зберегти</button></div>');
    },
    ttngo: function (t) {
      var o = S.order[Number(t.dataset.id)], v = $('#ttnv', sheetTop()).value.replace(/\s/g, ''); if (!v) return;
      closeSheet(); toast('Записую ТТН…');
      Promise.all(o.books.filter(function (b) { return isWay(b); }).map(function (b) { return api('lbV2Set', { table: 'books', id: b.id, set: { ttn: v } }); })).then(function () { toast('ТТН збережено'); load(); }).catch(function (e) { toast(e.message, true); load(); });
    },
    pickedup: function (t) { var b = S.book[Number(t.dataset.id)]; closeAll(); pickedUp([b.id], b.order_id); },
    opicked: function (t) { var o = S.order[Number(t.dataset.id)]; closeAll(); pickedUp(o.books.filter(function (b) { return isWay(b); }).map(function (b) { return b.id; }), o.id); },
    opaid: function (t) { saveRow('orders', Number(t.dataset.id), { paid_on: TODAY }, 'Оплату записано'); },
    opay: function (t) { var o = S.order[Number(t.dataset.id)]; saveRow('orders', o.id, { pay_kind: o.pay_kind === 'post' ? 'pre' : 'post' }); },
    opre: function (t) { var o = S.order[Number(t.dataset.id)]; saveRow('orders', o.id, { preorder: !o.preorder }); },
    odel: function (t) { if (!confirmInline(t, 'Точно видалити?')) return; closeSheet(); api('lbV2Delete', { table: 'orders', id: Number(t.dataset.id) }).then(function () { toast('Видалено'); load(); }).catch(function (e) { toast(e.message, true); }); },
    ksend: function () { kyivSend(); },
    kprio: function (t) { var id = Number(t.dataset.id), b = S.book[id], v = b.kyiv_prio === t.dataset.v ? null : t.dataset.v; saveBook(id, { kyiv_prio: v }, v ? 'Пріоритет ' + v : 'Без пріоритету'); },
    kgrp: function (t) { if (!KSEL) return; kyivList().forEach(function (b) { if (prioOf(b) === t.dataset.v) KSEL[b.id] = t.dataset.on === '1'; }); if (SHEET_RENDER) SHEET_RENDER(); },
    ksendgo: function () {
      var el = sheetTop(), ids = $$('.ksel', el).filter(function (c) { return c.checked; }).map(function (c) { return Number(c.value); });
      if (!ids.length) return toast('Не вибрано жодної книги', true);
      var cost = Number(String($('#k-cost', el).value).replace(',', '.')) || null, sent = $('#k-sent', el).value || TODAY;
      closeSheet(); toast('Записую посилку…');
      api('lbV2Create', { table: 'parcels', row: { kind: 'kyiv', cost: cost, currency: 'EUR', sent_on: sent, status: 'їде' }, books: ids }).then(function () { toast('Посилка поїхала: ' + books(ids.length)); load(); }).catch(function (e) { toast(e.message, true); });
    },
    kgot: function (t) { kyivGot(Number(t.dataset.id)); },
    shelve: function () { shelveFlow(); },
    shelveto: function (t) {
      var id = Number(t.dataset.id), pid = Number(t.dataset.v), b = S.book[id];
      b.place_id = pid; derive(); render();
      api('lbV2Move', { ids: [id], place_id: pid }).catch(function (e) { toast(e.message, true); load(); });
      if (D.books.filter(needsShelf).length) shelveFlow(); else { closeSheet(); toast('Усе розкладено 🎉'); }
    },
    shelveskip: function (t) { var b = S.book[Number(t.dataset.id)]; closeSheet(); toast('Добре, «' + b.title + '» почекає'); }
  };
  function confirmInline(t, label) {
    if (t.dataset.sure) return true;
    t.dataset.sure = '1'; t.textContent = label; setTimeout(function () { delete t.dataset.sure; }, 4000);
    return false;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]'); if (!t) return;
    var a = t.dataset.a; if (!ACT[a]) return;
    if (t.tagName === 'SELECT' || t.tagName === 'INPUT' && t.type !== 'checkbox') return;
    e.preventDefault();
    try { ACT[a](t); } catch (er) { console.error(er); toast(er.message, true); }
  });
  var qT;
  document.addEventListener('input', function (e) {
    var t = e.target; if (t.dataset.a !== 'q') return;
    var k = t.dataset.v; R.view[k] = R.view[k] || {}; R.view[k].q = t.value;
    clearTimeout(qT); qT = setTimeout(function () { var pos = t.selectionStart; render(); var n = $('[data-a=q][data-v="' + k + '"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} } }, 250);
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.a === 'sort') { R.view[t.dataset.v] = R.view[t.dataset.v] || {}; R.view[t.dataset.v].sort = t.value; render(); }
    if (t.dataset.a === 'vsel') { var p = t.dataset.k.split('.'); if (p.length === 1) R.view[p[0]] = t.value; else setView(t.dataset.k, t.value); render(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && SHEETS.length) closeSheet(); if (e.key === 'Enter' && e.target.id === 'edv') { var b = $('[data-a=edsave]', sheetTop()); if (b) b.click(); } });

  fromHash();
  render();
  load();
})();
