/* חדר הסיעוד: shared chrome and preferences.
   Loaded in <head> on every page, so the saved look is applied before first paint.
   Sets the course colour (from the URL), builds the menu and display settings
   from the links already in the page's nav, and keeps the flashcard flip. */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'sivud-theme', FS = 'sivud-fs';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  window.Sivud = window.Sivud || {};
  window.Sivud.get = get;
  window.Sivud.set = set;

  /* ---- course colour: one of surg / med / pharm / child (anything else stays neutral) ---- */
  var SURG_TOPICS = /(^|\/)t\/(ortho|wound|uro|breast|or|surg)\.html/;
  window.Sivud.courseOf = function (s) {
    s = String(s || '');
    if (/pnim|Lpnim|(^|\/)t\/med\.html|^med$/.test(s)) return 'med';
    if (/pharm|Lpharm/.test(s)) return 'pharm';
    if (/child|Lchild/.test(s)) return 'child';
    if (/sivud|Lsivud|^\d+$|^(ortho|wound|uro|breast|or|surg)$/.test(s) || SURG_TOPICS.test(s)) return 'surg';
    return '';
  };
  var path = location.pathname;
  var here = '';
  if (/\/pnim\//.test(path)) here = 'med';
  else if (/\/pharm\//.test(path)) here = 'pharm';
  else if (/\/child\//.test(path)) here = 'child';
  else if (/(^|\/)t\/med\.html/.test(path)) here = 'med';
  else if (/\/t\/pharm\.html/.test(path)) here = 'pharm';
  else if (/\/t\/child\.html/.test(path)) here = 'child';
  else if (SURG_TOPICS.test(path)) here = 'surg';
  else if (/\/sivud\/(sikumim|limud|lesson|harzaot|podcast)\//.test(path)) here = 'surg';
  /* lesson pages carry their course in the file name (pnim-*, pharm-*, child-*) */
  var m = path.match(/\/lesson\/(pnim|pharm|child)-/);
  if (m) here = m[1] === 'pnim' ? 'med' : m[1];
  if (here) root.setAttribute('data-course', here);

  /* ---- saved look ---- */
  root.removeAttribute('data-pink');
  if (get(KEY) === 'dark') root.setAttribute('data-theme', 'dark');
  var fontStep = get(FS) || '0';
  root.setAttribute('data-fs', fontStep);

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  var ICON_SLIDERS = '<svg class="i-sliders" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10"/><circle cx="15" cy="6" r="2.2"/><circle cx="9" cy="12" r="2.2"/><circle cx="17" cy="18" r="2.2"/></svg>';
  var ICON_MENU = '<svg class="i-menu" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

  function seg(options, current, onPick, labels) {
    var box = el('div', 'seg');
    box.setAttribute('role', 'group');
    options.forEach(function (o, i) {
      var b = el('button', o[2] || '', o[1]);
      b.type = 'button';
      if (labels && labels[i]) b.setAttribute('aria-label', labels[i]);
      b.setAttribute('aria-pressed', String(o[0] === current));
      b.addEventListener('click', function () {
        [].forEach.call(box.children, function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        onPick(o[0]);
      });
      box.appendChild(b);
    });
    return box;
  }
  function row(label, node) {
    var r = el('div', 'srow');
    r.appendChild(el('span', 'slabel', label));
    r.appendChild(node);
    return r;
  }

  function buildNav() {
    var wrap = document.querySelector('.nav .wrap');
    var links = document.querySelector('.nav .links');
    if (!wrap) return;
    var tools = el('div', 'nav-tools');
    var btn = el('button', 'nav-btn');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'תפריט והגדרות תצוגה');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = ICON_SLIDERS + ICON_MENU;
    var menu = el('div', 'menu');
    menu.hidden = true;

    var list = el('nav', 'menu-links');
    list.setAttribute('aria-label', 'ניווט ראשי');
    if (links) {
      [].forEach.call(links.querySelectorAll(':scope > a'), function (a) {
        var c = window.Sivud.courseOf(a.getAttribute('href'));
        if (c) a.setAttribute('data-course', c);
        var copy = a.cloneNode(true);
        copy.removeAttribute('class');
        list.appendChild(copy);
      });
    }
    menu.appendChild(list);

    var theme = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    menu.appendChild(row('מצב תצוגה', seg([['light', 'בהיר'], ['dark', 'כהה']], theme, function (v) {
      if (v === 'dark') root.setAttribute('data-theme', 'dark'); else root.removeAttribute('data-theme');
      set(KEY, v);
    })));
    menu.appendChild(row('גודל טקסט', seg([['0', 'א', 'a1'], ['1', 'א', 'a2'], ['2', 'א', 'a3']], fontStep, function (v) {
      root.setAttribute('data-fs', v);
      set(FS, v);
    }, ['טקסט רגיל', 'טקסט גדול', 'טקסט גדול מאוד'])));

    function close() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function () {
      var open = menu.hidden;
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (e) { if (!tools.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { close(); btn.focus(); } });

    tools.appendChild(btn);
    tools.appendChild(menu);
    wrap.appendChild(tools);
    [].forEach.call(document.querySelectorAll('.nav .pink-picker, .nav .theme-btn'), function (n) { n.parentNode.removeChild(n); });
  }

  /* ---- home: colour each topic card by its course; hide stats that read "0 ... 0" ---- */
  /* site name: "סיעוד" (the generated HTML still says "חדר הסיעוד") */
  function rename() {
    var NAME = 'סיעוד';
    [].forEach.call(document.querySelectorAll('.brand'), function (b) { b.innerHTML = '<span>' + NAME + '</span>'; });
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, t = [];
    while ((n = w.nextNode())) if (n.nodeValue.indexOf('חדר הסיעוד') > -1 && !/SCRIPT|STYLE/.test(n.parentNode.nodeName)) t.push(n);
    t.forEach(function (x) { x.nodeValue = x.nodeValue.replace(/חדר הסיעוד/g, NAME); });
    [].forEach.call(document.querySelectorAll('h1'), function (h) {
      if (h.textContent.replace(/\s+/g, ' ').trim() === 'חדר הסיעוד') h.textContent = NAME;
    });
    document.title = document.title.replace(/חדר הסיעוד/g, NAME);
  }

  function buildHome() {
    [].forEach.call(document.querySelectorAll('.course[href]'), function (a) {
      var c = window.Sivud.courseOf(a.getAttribute('href'));
      if (c) a.setAttribute('data-course', c);
    });
    fixStats();
  }

  /* The generated home page shows "0 סיכומים · 0 שאלות" for some topics.
     Recount from the real data: lessons linked on the topic page, questions by unit. */
  function load(src) {
    return new Promise(function (ok) {
      var el = document.createElement('script');
      el.src = src; el.onload = ok; el.onerror = ok;
      document.head.appendChild(el);
    });
  }
  function fixStats() {
    var cards = [].filter.call(document.querySelectorAll('.course[href]'), function (a) {
      var m = a.querySelector('.mono');
      return m && /^0 /.test(m.textContent.trim());
    });
    if (!cards.length) return;
    Promise.all([load('assets/topics.js'), load('assets/questions.js')]).then(function () {
      var units = window.TOPIC_UNITS || {}, qs = window.QUESTIONS || window.QUESTION_BANK || [];
      if (!qs.length) { for (var k in window) { if (/^Q/i.test(k) && Array.isArray(window[k]) && window[k].length > 50 && window[k][0] && window[k][0].q) { qs = window[k]; break; } } }
      cards.forEach(function (a) {
        var href = a.getAttribute('href'), key = (href.match(/t\/([^.]+)\.html/) || [])[1];
        var list = (units[key] || []).map(String);
        var pre = { med: /^Lpnim-/, pharm: /^Lpharm-/, child: /^Lchild-/ }[key];
        var nq = qs.filter(function (q) { var u = String(q.u); return list.indexOf(u) > -1 || (pre && pre.test(u)); }).length;
        var mono = a.querySelector('.mono');
        fetch(href).then(function (r) { return r.text(); }).then(function (html) {
          var seen = {}, n = 0, re = /href="[^"]*lesson\/([^"\/]+)\.html"/g, m;
          while ((m = re.exec(html))) { if (m[1] !== 'index' && !seen[m[1]]) { seen[m[1]] = 1; n++; } }
          if (n || nq) mono.textContent = n + ' סיכומים · ' + nq + ' שאלות';
        }).catch(function () { if (nq) mono.textContent = nq + ' שאלות'; });
      });
    });
  }

  function buildTop() {
    var t = document.querySelector('.totop');
    if (!t) return;
    t.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0 }); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    rename();
    buildNav();
    buildHome();
    buildTop();
    [].forEach.call(document.querySelectorAll('.flip'), function (c) {
      c.addEventListener('click', function () {
        c.setAttribute('data-open', c.getAttribute('data-open') === '1' ? '0' : '1');
      });
    });
  });
})();
