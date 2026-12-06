/* «Чого бракує» (06.12.2026): пропуски в книгах і бажанках і пропозиції з інтернету «було / стане».
   Дані: api lbFillList; запис лише після її вибору: lbFillDecide { ok: [id пропозицій], no: [...] } (кожна зміна — у журнал). */
(function () {
  'use strict';
  var API_URL = window.LB_API_URL || '', KEY = '', SESSION = '';
  try {
    var m = /[?&]k=([^&#]+)/.exec(location.search);
    if (m) { KEY = decodeURIComponent(m[1]); localStorage.setItem('lb.k', KEY); } else KEY = localStorage.getItem('lb.k') || '';
    SESSION = localStorage.getItem('lb.session') || '';
    var loc = JSON.parse(localStorage.getItem('lb.v2.look') || '{}');
    var night = loc.dark === 'night' || ((loc.dark || 'auto') === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', loc.theme || 'denim');
    document.documentElement.classList.toggle('night', !!night);
  } catch (e) {}
  function api(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    return fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args, key: KEY, session: KEY ? '' : SESSION, initData: '' }) })
      .then(function (r) { return r.json(); }, function () { throw new Error('Немає зв\'язку'); })
      .then(function (r) { if (!r || !r.ok) throw new Error(r && r.error ? r.error : 'Не вдалося'); return r.data; });
  }
  var $ = function (s) { return document.querySelector(s); };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var tt = 0;
  function toast(t) { var el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { el.classList.remove('on'); }, 3200); }

  var NAMES = { genre: 'Жанр', cover: 'Обкладинка', isbn: 'ISBN', description: 'Опис', pages: 'Сторінок', orig_title: 'Оригінальна назва', publisher: 'Видавництво' };
  var ORDER = ['genre', 'cover', 'isbn', 'description', 'pages', 'orig_title', 'publisher'];
  var KINDS = { all: 'Усі', library: 'Бібліотека', wish: 'Бажанки', way: 'У дорозі' };
  var D = null, S = { tab: 'props', kind: 'all', field: 'all', sure: 'all', what: 'all', gfield: 'genre', open: {} }, pick = {}, gone = {};

  function load() {
    return api('lbFillList').then(function (d) {
      D = d; D.byId = {}; d.books.forEach(function (b) { D.byId[b.id] = b; });
      pick = {}; d.proposals.forEach(function (p) { pick[p.id] = !!p.sure; });
      render();
    }).catch(function (e) { $('#fw').innerHTML = '<div class="empty">' + esc(e.message) + '<br><br>Відкрий цю сторінку зі свого посилання на Nookly.</div>'; });
  }
  function isFix(p) { return p.old_value != null && p.old_value !== ''; }
  function kindOk(b) { return S.kind === 'all' || b.kind === S.kind; }
  function chips(list, cur, act) {
    return '<div class="fchips">' + list.map(function (x) { return '<button class="fchip' + (x[0] === cur ? ' on' : '') + '" data-a="' + act + '" data-v="' + esc(x[0]) + '">' + esc(x[1]) + (x[2] != null ? '<b>' + x[2] + '</b>' : '') + '</button>'; }).join('') + '</div>';
  }
  function kindChips(count) {
    return chips(Object.keys(KINDS).map(function (k) { return [k, KINDS[k], count(k)]; }), S.kind, 'kind');
  }
  function cvx(url, label) { return '<div class="cvx"' + (url ? ' style="background-image:url(&quot;' + esc(url) + '&quot;)"' : '') + '>' + (url ? '' : esc(label || '—')) + '</div>'; }
  function sub(b) { return [b.author, b.series ? b.series + (b.num != null && b.num !== '' ? ' #' + String(b.num).replace(/\.0+$/, '') : '') : ''].filter(Boolean).map(esc).join(' · '); }

  /* ---------- пропозиції ---------- */
  function visibleProps() {
    return D.proposals.filter(function (p) {
      var b = D.byId[p.book_id];
      return b && !gone[p.id] && kindOk(b) && (S.field === 'all' || p.field === S.field) && (S.sure === 'all' || (S.sure === 'sure') === !!p.sure) && (S.what === 'all' || (S.what === 'fix') === isFix(p));
    });
  }
  function propsView() {
    var all = D.proposals.filter(function (p) { return !gone[p.id] && D.byId[p.book_id]; });
    var h = '';
    var scanned = D.books.filter(function (b) { return b.scanned; }).length, withGaps = D.books.filter(function (b) { return b.miss.length; }).length;
    h += '<p class="prog">Пошук пройшов ' + scanned + ' з ' + withGaps + ' книг із пропусками.' + (scanned < withGaps ? ' Решта ще шукається: онови сторінку пізніше.' : '') + '</p>';
    if (!all.length) return h + '<div class="empty">Пропозицій поки немає.</div>';
    h += '<p class="lead">Зелена позначка: збіг певний (той самий ISBN або назва, автор і видавництво збігаються), такі вже відмічені. Жовта: сумнівно, глянь і відміть сама. «Виправити наявне»: де твій жанр чи опис, схоже, неправильний. Нічого не запишеться, поки не натиснеш «Зберегти».</p>';
    h += kindChips(function (k) { return all.filter(function (p) { return k === 'all' || D.byId[p.book_id].kind === k; }).length; });
    var fl = [['all', 'Усі поля', null]].concat(ORDER.filter(function (f) { return all.some(function (p) { return p.field === f; }); }).map(function (f) { return [f, NAMES[f], all.filter(function (p) { return p.field === f && kindOk(D.byId[p.book_id]); }).length]; }));
    h += chips(fl, S.field, 'field');
    var nFix = all.filter(isFix).length;
    if (nFix) h += chips([['all', 'Усе', all.length], ['fill', 'Доповнити порожнє', all.length - nFix], ['fix', 'Виправити наявне', nFix]], S.what, 'what');
    h += chips([['all', 'Певні й сумнівні'], ['sure', 'Лише певні'], ['doubt', 'Лише сумнівні']], S.sure, 'sure');
    var vis = visibleProps(), books = [], seen = {};
    vis.forEach(function (p) { if (!seen[p.book_id]) { seen[p.book_id] = []; books.push(p.book_id); } seen[p.book_id].push(p); });
    if (!books.length) return h + '<div class="empty">За цим вибором нічого.</div>';
    h += '<div class="fact" style="margin:0 0 12px"><button class="btn sm" data-a="all-on">Відмітити всі показані</button><button class="btn sm" data-a="all-off">Зняти всі</button></div>';
    var shown = books.slice(0, S.limit || 60);
    h += '<div class="fgrid">' + shown.map(function (id) { return bookCard(D.byId[id], seen[id]); }).join('') + '</div>';
    if (books.length > shown.length) h += '<div class="fact" style="justify-content:center"><button class="btn" data-a="more">Показати ще (' + (books.length - shown.length) + ')</button></div>';
    return h;
  }
  function bookCard(b, ps) {
    ps.sort(function (a, c) { return ORDER.indexOf(a.field) - ORDER.indexOf(c.field); });
    var nc = ps.filter(function (p) { return p.field === 'cover'; })[0];
    var h = '<div class="fb" data-book="' + b.id + '"><div class="fhead"><div class="covs">' + cvx(b.cover, 'немає') + (nc ? '<span class="arr">→</span>' + cvx(nc.new_value) : '') + '</div><div>' +
      '<div class="fttl">' + esc(b.title) + '</div><div class="fsub">' + sub(b) + '</div><span class="kind">' + KINDS[b.kind] + (b.publisher ? ' · ' + esc(b.publisher) : '') + '</span></div></div>';
    ps.forEach(function (p) {
      var fix = isFix(p);
      var was = fix ? p.old_value : b[p.field === 'orig_title' ? 'orig' : p.field];
      var will = p.field === 'cover' ? 'нова обкладинка (угорі після стрілки)' : p.new_value === '' ? 'прибрати' : p.new_value;
      var long = p.field === 'description';
      h += '<label class="frow"><input type="checkbox" data-p="' + p.id + '"' + (pick[p.id] ? ' checked' : '') + '><div>' +
        '<div class="fname">' + NAMES[p.field] + (fix ? ' · <span class="fixl">виправити</span>' : '') + '</div>' +
        '<div class="was' + (long && was ? ' desc' + (S.open['w' + p.id] ? ' open' : '') : '') + '"' + (long && was ? ' data-a="desc" data-v="w' + p.id + '"' : '') + '>Було: ' + (was ? esc(was) : '—') + '</div>' +
        '<div class="will' + (long ? ' desc' + (S.open[p.id] ? ' open' : '') : '') + '"' + (long ? ' data-a="desc" data-v="' + p.id + '"' : '') + '>Стане: ' + (long && p.new_value ? esc(will) : '<b>' + esc(will) + '</b>') + '</div>' +
        '<div class="src">' + (p.url ? '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.source || 'джерело') + ' ↗</a>' : esc(p.source || '')) + (p.sure ? ' · <span class="sure">✓ певно</span>' : '') + '</div>' +
        (p.note ? '<div class="note' + (p.sure ? ' ok' : '') + '">' + esc(p.note) + '</div>' : '') + '</div></label>';
    });
    h += '<div class="fact"><button class="btn p sm" data-a="save-book" data-v="' + b.id + '">Зберегти позначене</button><button class="btn sm" data-a="no-book" data-v="' + b.id + '">Не те, відхилити</button></div></div>';
    return h;
  }

  /* ---------- пропуски ---------- */
  function gapsView() {
    var h = '<p class="lead">Що не заповнено. Те, що вдалося знайти, чекає у вкладці «Пропозиції».</p>';
    h += kindChips(function (k) { return D.books.filter(function (b) { return (k === 'all' || b.kind === k) && b.miss.length; }).length; });
    var list = D.books.filter(kindOk);
    h += chips(ORDER.map(function (f) { return [f, NAMES[f], list.filter(function (b) { return b.miss.indexOf(f) !== -1; }).length]; }), S.gfield, 'gfield');
    var miss = list.filter(function (b) { return b.miss.indexOf(S.gfield) !== -1; });
    var hasProp = {}; D.proposals.forEach(function (p) { if (!gone[p.id] && p.field === S.gfield) hasProp[p.book_id] = 1; });
    if (!miss.length) return h + '<div class="empty">Усе заповнено ✓</div>';
    miss.sort(function (a, c) { return String(a.author).localeCompare(String(c.author), 'uk') || String(a.title).localeCompare(String(c.title), 'uk'); });
    h += '<div class="gl">' + miss.map(function (b) {
      return '<div class="gi">' + cvx(b.cover, '') + '<div><div class="fttl" style="font-size:15px">' + esc(b.title) + '</div><div class="fsub">' + sub(b) + ' · ' + KINDS[b.kind] + '</div>' +
        '<div class="miss">Бракує: ' + b.miss.map(function (f) { return NAMES[f]; }).join(', ').toLowerCase() + (hasProp[b.id] ? ' · <b style="color:var(--ok)">є пропозиція</b>' : b.scanned ? ' · не знайшла в книгарнях' : '') + '</div></div></div>';
    }).join('') + '</div>';
    return h;
  }

  function render() {
    if (!D) return;
    var n = D.proposals.filter(function (p) { return !gone[p.id]; }).length;
    var h = '<div class="seg"><button class="' + (S.tab === 'props' ? 'on' : '') + '" data-a="tab" data-v="props">Пропозиції (' + n + ')</button><button class="' + (S.tab === 'gaps' ? 'on' : '') + '" data-a="tab" data-v="gaps">Пропуски</button></div>';
    h += S.tab === 'props' ? propsView() : gapsView();
    $('#fw').innerHTML = h;
    bar();
  }
  function bar() {
    var el = $('#bar');
    if (S.tab !== 'props') { el.hidden = true; return; }
    var ids = visibleProps().filter(function (p) { return pick[p.id]; }).map(function (p) { return p.id; });
    el.hidden = false;
    el.innerHTML = '<span class="cnt">Позначено: ' + ids.length + '</span><button class="btn p" data-a="save-all"' + (ids.length ? '' : ' disabled') + '>Зберегти всі позначені</button>';
  }
  function decide(ok, no, btn) {
    if (btn) { btn.disabled = true; btn.textContent = 'Зберігаю…'; }
    var parts = [], i;
    for (i = 0; i < ok.length; i += 120) parts.push({ ok: ok.slice(i, i + 120), no: [] });
    if (no.length) parts.push({ ok: [], no: no });
    var tot = { saved: 0, stale: 0, rejected: 0 };
    return parts.reduce(function (pr, p) { return pr.then(function () { return api('lbFillDecide', p).then(function (r) { tot.saved += r.saved; tot.stale += r.stale; tot.rejected += r.rejected; }); }); }, Promise.resolve())
      .then(function () {
        ok.concat(no).forEach(function (id) { gone[id] = 1; });
        toast((tot.saved ? 'Записано: ' + tot.saved : '') + (tot.rejected ? (tot.saved ? ' · ' : '') + 'відхилено: ' + tot.rejected : '') + (tot.stale ? ' · уже було заповнено: ' + tot.stale : '') || 'Готово');
        return load();
      })
      .catch(function (e) { toast(e.message); render(); });
  }

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('input[data-p]')) { pick[t.getAttribute('data-p')] = t.checked; bar(); }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]'); if (!t) return;
    var a = t.getAttribute('data-a'), v = t.getAttribute('data-v');
    if (a === 'desc') { e.preventDefault(); S.open[v] = !S.open[v]; t.classList.toggle('open'); return; }
    if (a === 'tab') { S.tab = v; render(); window.scrollTo(0, 0); return; }
    if (a === 'kind' || a === 'field' || a === 'sure' || a === 'gfield' || a === 'what') { S[a] = v; S.limit = 0; render(); return; }
    if (a === 'more') { S.limit = (S.limit || 60) + 60; render(); return; }
    if (a === 'all-on' || a === 'all-off') { visibleProps().forEach(function (p) { pick[p.id] = a === 'all-on'; }); render(); return; }
    var bookProps = function (id) { return D.proposals.filter(function (p) { return String(p.book_id) === String(id) && !gone[p.id]; }); };
    if (a === 'save-book') {
      var ps = bookProps(v), ok = ps.filter(function (p) { return pick[p.id]; }).map(function (p) { return p.id; });
      var no = ps.filter(function (p) { return !pick[p.id]; }).map(function (p) { return p.id; });
      if (!ok.length) { toast('Нічого не позначено'); return; }
      decide(ok, no, t); return;
    }
    if (a === 'no-book') { decide([], bookProps(v).map(function (p) { return p.id; }), t); return; }
    if (a === 'save-all') {
      var ids = visibleProps().filter(function (p) { return pick[p.id]; }).map(function (p) { return p.id; });
      if (!ids.length) return;
      if (!confirm('Записати ' + ids.length + ' позначених змін? Кожна піде в журнал. Не позначені лишаться тут.')) return;
      decide(ids, [], t); return;
    }
  });
  load();
})();
