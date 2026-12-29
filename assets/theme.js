/* חדר הסיעוד: shared chrome and preferences.
   Loaded in <head> on every page, so the saved look is applied before first paint.
   Sets the course colour (from the URL), builds the menu and display settings
   from the links already in the page's nav, and keeps the flashcard flip. */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'sivud-theme', FS = 'sivud-fs', READ = 'sivud-read', RATE = 'sivud-rate';
  /* site root, worked out from this file's own address (assets/theme.js) */
  var BASE = document.currentScript ? new URL('../', document.currentScript.src).href : new URL('./', location.href).href;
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
  var ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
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
        /* lessons, questions and podcasts cover every course, so their dot stays neutral */
        var href = a.getAttribute('href');
        var c = /(lesson|sheelot|podcast)\/index\.html/.test(href) ? '' : window.Sivud.courseOf(href);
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

    var find = el('button', 'nav-btn nav-search');
    find.type = 'button';
    find.setAttribute('aria-label', 'חיפוש באתר');
    find.innerHTML = ICON_SEARCH;
    find.addEventListener('click', function () { close(); openSearch(); });
    tools.appendChild(find);
    tools.appendChild(btn);
    tools.appendChild(menu);
    wrap.appendChild(tools);
    [].forEach.call(document.querySelectorAll('.nav .pink-picker, .nav .theme-btn'), function (n) { n.parentNode.removeChild(n); });
  }

  /* ---- text matching: ignores niqqud, quotes, dashes and letter case ---- */
  function norm(t) {
    return String(t || '').toLowerCase().replace(/[\u0591-\u05bd\u05bf-\u05c7]/g, '').replace(/["'`\u05f3\u05f4\u2018\u2019\u201c\u201d]/g, '')
      .replace(/[\u05be\u2010-\u2015_\/:,.()\-]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function words(t) { t = norm(t); return t ? t.split(' ') : []; }
  function hasAll(hay, ws) { return ws.every(function (w) { return hay.indexOf(w) >= 0; }); }

  /* ---- reading progress (kept on this device only) ---- */
  function readAll() { try { return JSON.parse(get(READ)) || {}; } catch (e) { return {}; } }
  function keyOf(href) {
    var u = new URL(href, location.href);
    return (u.origin + u.pathname).replace(BASE, '');
  }
  function buildBadges() {
    var all = readAll();
    [].forEach.call(document.querySelectorAll('.rail a[href]'), function (a) {
      var c = window.Sivud.courseOf(a.getAttribute('href'));
      if (c) a.setAttribute('data-course', c);
      var r = all[keyOf(a.href)];
      var t = a.querySelector('.t');
      if (!r || !t) return;
      t.appendChild(el('span', 'readmark' + (r.p >= 95 ? ' done' : ''), r.p >= 95 ? '✓ נקרא' : 'נקראו ' + r.p + '%'));
    });
  }

  /* ---- site search: the index is read from the site's own list pages, so new lessons appear by themselves ---- */
  var INDEX_PAGES = ['index.html', 'sivud/lesson/index.html', 'pharm/lesson/index.html', 'child/lesson/index.html'];
  var indexReady = null;
  function loadIndex() {
    if (indexReady) return indexReady;
    var failed = 0;
    indexReady = Promise.all(INDEX_PAGES.map(function (p) {
      return fetch(BASE + p).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var out = [], group = '';
        [].forEach.call(doc.querySelectorAll('.section-title, .rail a[href], .course[href]'), function (n) {
          if (n.matches('.section-title')) { group = n.textContent.trim(); return; }
          var href = new URL(n.getAttribute('href'), BASE + p).href;
          var topic = n.matches('.course');
          var title = '', sub = '';
          if (topic) {
            title = n.querySelector('h2').textContent.trim();
            sub = n.querySelector('p').textContent.trim();
          } else {
            var t = n.querySelector('.t'), sb = t && t.querySelector('.sub');
            if (!t) return;
            sub = sb ? sb.textContent.trim() : '';
            if (sb) sb.remove();
            title = t.textContent.trim();
          }
          out.push({
            href: href, title: title, sub: sub, kind: topic ? 'נושא' : 'שיעור',
            course: window.Sivud.courseOf(keyOf(href).replace(/^sivud\/lesson\/(pnim|pharm|child)-.*/, '$1')),
            nt: norm(title), all: norm([title, sub, topic ? '' : group, href.split('/').pop().replace('.html', '')].join(' '))
          });
        });
        return out;
      }).catch(function () { failed++; return []; });
    })).then(function (lists) {
      if (failed) indexReady = null; /* try again next time */
      if (failed === INDEX_PAGES.length) throw new Error('no index');
      var seen = {};
      return [].concat.apply([], lists).filter(function (x) { if (seen[x.href]) return false; seen[x.href] = 1; return true; });
    });
    return indexReady;
  }
  function findIn(items, q) {
    var ws = words(q);
    if (!ws.length) return [];
    return items.filter(function (x) { return hasAll(x.all, ws); }).map(function (x, i) {
      var s = (x.kind === 'נושא' ? 3 : 0) + (hasAll(x.nt, ws) ? 4 : 0) + ((' ' + x.nt).indexOf(' ' + ws[0]) >= 0 ? 2 : 0);
      return { x: x, s: s, i: i };
    }).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).map(function (r) { return r.x; });
  }

  var dlg = null;
  function openSearch() {
    if (!dlg) buildSearch();
    if (dlg.open) return;
    dlg.showModal();
    dlg.input.select();
    dlg.refresh();
  }
  function buildSearch() {
    dlg = el('dialog', 'search');
    dlg.setAttribute('aria-label', 'חיפוש באתר');
    var top = el('div', 'search-top');
    var input = dlg.input = el('input');
    input.type = 'search';
    input.placeholder = 'למשל: קטטר, אק״ג, צהבת';
    input.setAttribute('aria-label', 'מה מחפשים');
    input.autocomplete = 'off';
    var x = el('button', 'search-x', 'סגירה');
    x.type = 'button';
    x.addEventListener('click', function () { dlg.close(); });
    top.appendChild(input);
    top.appendChild(x);
    var status = el('p', 'search-status');
    status.setAttribute('role', 'status');
    var list = el('div', 'search-list');
    dlg.appendChild(top);
    dlg.appendChild(status);
    dlg.appendChild(list);
    document.body.appendChild(dlg);

    function item(r) {
      var a = el('a', 'hit');
      a.href = r.href;
      if (r.course) a.setAttribute('data-course', r.course);
      var t = el('span', 'hit-t', r.title);
      if (r.sub) t.appendChild(el('span', 'hit-s', r.sub));
      a.appendChild(t);
      a.appendChild(el('span', 'hit-k', r.kind));
      return a;
    }
    var turn = 0;
    dlg.refresh = function () {
      var q = input.value, mine = ++turn;
      loadIndex().then(function (items) {
        if (mine !== turn) return;
        list.textContent = '';
        if (!words(q).length) {
          status.textContent = 'כל הנושאים';
          items.filter(function (i) { return i.kind === 'נושא'; }).forEach(function (i) { list.appendChild(item(i)); });
          return;
        }
        var hits = findIn(items, q);
        status.textContent = !hits.length ? 'לא נמצא חומר על ״' + q.trim() + '״. אפשר לנסות מילה קצרה יותר.' :
          hits.length === 1 ? 'תוצאה אחת' : hits.length + ' תוצאות';
        hits.slice(0, 30).forEach(function (i) { list.appendChild(item(i)); });
        list.scrollTop = 0;
      }, function () {
        if (mine === turn) { list.textContent = ''; status.textContent = 'החיפוש לא נטען. כדאי לבדוק את החיבור ולנסות שוב.'; }
      });
    };
    input.addEventListener('input', dlg.refresh);
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) dlg.close();
      else if (e.target.closest('a')) dlg.close();
    });
    dlg.addEventListener('keydown', function (e) {
      var hits = [].slice.call(list.querySelectorAll('a'));
      var at = hits.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); hits[Math.min(at + 1, hits.length - 1)].focus(); }
      else if (e.key === 'ArrowUp' && at >= 0) { e.preventDefault(); (at ? hits[at - 1] : input).focus(); }
      else if (e.key === 'Enter' && document.activeElement === input && hits.length && words(input.value).length) { e.preventDefault(); hits[0].click(); }
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || '')) return;
    e.preventDefault();
    openSearch();
  });

  /* site name: "סיעוד" (the generated HTML still says "חדר הסיעוד") */
  function rename() {
    var NAME = 'סיעוד';
    [].forEach.call(document.querySelectorAll('.brand'), function (b) { b.innerHTML = '<span>' + NAME + '</span>'; });
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, t = [];
    while ((n = w.nextNode())) if (n.nodeValue.indexOf('חדר הסיעוד') > -1 && !/SCRIPT|STYLE/.test(n.parentNode.nodeName)) t.push(n);
    t.forEach(function (x) { x.nodeValue = x.nodeValue.replace(/חדר הסיעוד/g, NAME); });
    [].forEach.call(document.querySelectorAll('h1'), function (h) {
      if (h.textContent.replace(/\s+/g, '') === 'חדרהסיעוד') h.textContent = NAME; /* the home title is two spans with no space between */
    });
    document.title = document.title.replace(/חדר הסיעוד/g, NAME);
  }

  /* ---- home: search, "continue reading", topic cards grouped by course ---- */
  function buildHome() {
    var cards = [].slice.call(document.querySelectorAll('.course[href]'));
    cards.forEach(function (a) {
      var c = window.Sivud.courseOf(a.getAttribute('href'));
      if (c) a.setAttribute('data-course', c);
      var mono = a.querySelector('.mono');
      /* a written "0 ... 0" is wrong; leave the line empty for the moment it takes to count */
      if (mono && /^0 /.test(mono.textContent.trim())) mono.textContent = '\u00a0';
    });
    var hero = document.querySelector('.hero'), grid = document.querySelector('.courses');
    if (!hero || !grid) return;

    var b = el('button', 'hero-search');
    b.type = 'button';
    b.innerHTML = ICON_SEARCH;
    b.appendChild(el('span', '', 'חיפוש שיעור או נושא'));
    b.addEventListener('click', openSearch);
    hero.appendChild(b);

    var all = readAll();
    var open = Object.keys(all).filter(function (k) { return all[k].p < 95; })
      .sort(function (x, y) { return all[y].t - all[x].t; }).slice(0, 2);
    if (open.length) {
      var box = el('section', 'resume');
      box.appendChild(el('h2', 'group-title', 'להמשיך מאיפה שעצרת'));
      open.forEach(function (k) {
        var r = all[k], a = el('a', 'resume-a');
        a.href = BASE + k + (/^s\d+$/.test(r.s || '') ? '#' + r.s : '');
        if (r.c) a.setAttribute('data-course', r.c);
        a.appendChild(el('strong', '', r.n));
        a.appendChild(el('span', '', (r.h ? r.h + ' · ' : '') + r.p + '%'));
        box.appendChild(a);
      });
      var main = document.querySelector('main');
      main.insertBefore(box, main.firstChild);
    }

    /* the surgical topics: an index beside one tall word; the other courses: one block each */
    var other = cards.filter(function (a) { return a.getAttribute('data-course') !== 'surg'; });
    if (other.length && other.length < cards.length) {
      var band = el('section', 'band'), word = el('div', 'tall'), side = el('div', 'band-list');
      band.setAttribute('data-course', 'surg');
      word.setAttribute('aria-hidden', 'true');
      word.appendChild(el('span', '', 'כירורגי'));
      grid.before(band);
      side.appendChild(el('h3', 'group-title', 'סיעוד המבוגר הכירורגי'));
      side.appendChild(grid);
      band.appendChild(word);
      band.appendChild(side);
      var more = el('div', 'blocks');
      other.forEach(function (a) { more.appendChild(a); });
      band.after(el('h3', 'group-title', 'קורסים נוספים'), more);
    }
  }

  /* ---- which topic a lesson or a recording belongs to, from its file name ---- */
  var TOPICS = [['uro', 'אורולוגיה'], ['ortho', 'אורתופדיה'], ['breast', 'כירורגיית שד'], ['wound', 'פצעים וכוויות'],
    ['or', 'סיעוד בחדר ניתוח'], ['med', 'פנימי'], ['pharm', 'פרמקולוגיה'], ['child', 'פג, ילד ומתבגר']];
  function topicOf(url) {
    var m = String(url || '').match(/(?:^|\/)(uro|ortho|breast|wound|or|pnim|pharm|child)-[^\/]*$/);
    return m ? (m[1] === 'pnim' ? 'med' : m[1]) : '';
  }
  function topicName(k) { return (TOPICS.filter(function (t) { return t[0] === k; })[0] || [])[1] || ''; }
  function colour(node, k) { node.setAttribute('data-course', /^(med|pharm|child)$/.test(k) ? k : 'surg'); }
  function nLessons(n) { return n === 1 ? 'שיעור אחד' : n + ' שיעורים'; }
  function nEps(n) { return n === 1 ? 'פרק אחד' : n + ' פרקים'; }

  /* ---- lesson lists: every lesson under its own topic heading ---- */
  function buildLists() {
    if (document.querySelector('.docbar')) return;
    [].forEach.call(document.querySelectorAll('main > .rail'), function (rail) {
      var by = {}, links = [].slice.call(rail.children);
      links.forEach(function (a) { var k = topicOf(a.getAttribute('href')); (by[k] = by[k] || []).push(a); });
      var keys = Object.keys(by);
      if (by[''] || !keys.length) return;
      var sub = rail.previousElementSibling, h = sub && sub.matches('.section-sub') ? sub.previousElementSibling : sub;
      if (keys.length === 1) {
        if (h && h.matches('.section-title') && h.textContent.trim() === 'נושאים נוספים') h.textContent = topicName(keys[0]);
        return;
      }
      TOPICS.forEach(function (t) {
        if (!by[t[0]]) return;
        var box = el('div', 'rail');
        by[t[0]].forEach(function (a) { box.appendChild(a); });
        rail.before(el('h2', 'section-title', t[1]), el('p', 'section-sub', nLessons(by[t[0]].length)), box);
      });
      rail.remove();
    });
  }

  /* ---- podcasts: short lecture episodes and long series, each under its topic ----
     Read from a podcast page's <main>; used on the podcast pages and on the topic pages. */
  function readPods(main, base) {
    var blocks = [], cur = null;
    [].slice.call(main.children).forEach(function (n) {
      if (n.matches('.section-title')) {
        cur = { title: n.textContent.trim(), nodes: [], head: n, key: '' };
        blocks.push(cur);
      } else if (n.matches('.ep') && n.querySelector('h3 a[href]')) {
        blocks.push({ short: true, nodes: [n], key: topicOf(n.querySelector('h3 a').getAttribute('href')) });
      } else if (cur) cur.nodes.push(n);
    });
    blocks.forEach(function (b) {
      b.nodes.forEach(function (n) {
        [].forEach.call(n.querySelectorAll('audio[src]'), function (a) {
          b.key = b.key || topicOf(a.getAttribute('src'));
          a.setAttribute('src', new URL(a.getAttribute('src'), base).href);
        });
        [].forEach.call(n.querySelectorAll('a[href]'), function (a) { a.setAttribute('href', new URL(a.getAttribute('href'), base).href); });
      });
    });
    return blocks;
  }
  function podRow(title, nodes, key) {
    var d = el('details', 'podgroup'), s = el('summary'), t = el('span', 'pg-t', title), n = 0;
    colour(d, key);
    s.appendChild(t);
    d.appendChild(s);
    nodes.forEach(function (x) {
      x = document.adoptNode(x);
      if (x.matches('.section-sub')) {
        var about = el('span', 'pg-s');
        while (x.firstChild) about.appendChild(x.firstChild); /* keeps the link to the lesson */
        t.appendChild(about);
      }
      else { d.appendChild(x); n += x.matches('.ep') ? 1 : x.querySelectorAll('.ep').length; }
    });
    s.appendChild(el('span', 'pg-n', nEps(n)));
    return d;
  }
  function podRows(blocks, key) {
    var mine = blocks.filter(function (b) { return b.key === key; }), out = [];
    var brief = mine.filter(function (b) { return b.short; });
    if (brief.length) out.push(podRow('פרק קצר לכל הרצאה', brief.map(function (b) { return b.nodes[0]; }), key));
    mine.forEach(function (b) { if (!b.short) out.push(podRow(b.title, b.nodes, key)); });
    return out;
  }
  function fetchPods(p) {
    return fetch(BASE + p).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (html) {
      return readPods(new DOMParser().parseFromString(html, 'text/html').querySelector('main'), BASE + p);
    }).catch(function () { return []; });
  }
  function openAll(rows) {
    var b = el('button', 'btn ghost openall', 'פתיחת כל הפרקים');
    b.type = 'button';
    b.addEventListener('click', function () {
      var on = rows.some(function (d) { return !d.open; });
      rows.forEach(function (d) { d.open = on; });
      b.textContent = on ? 'סגירת כל הפרקים' : 'פתיחת כל הפרקים';
    });
    return b;
  }
  function buildPodcasts() {
    var main = document.querySelector('main'), m = path.match(/\/(sivud|pnim|pharm|child)\/podcast\//);
    if (!m || !main) return Promise.resolve();
    /* the long series on internal medicine are written on the surgical page; show them on their own page too */
    return (m[1] === 'pnim' ? fetchPods('sivud/podcast/index.html') : Promise.resolve([])).then(function (extra) {
      var blocks = readPods(main, location.href);
      if (!blocks.length) return;
      var have = blocks.filter(function (b) { return !b.short; }).length;
      if (!have) blocks = blocks.concat(extra.filter(function (b) { return !b.short && b.key === 'med'; }));
      var rows = [], keep = [];
      blocks.forEach(function (b) { if (b.head && b.head.ownerDocument === document) b.head.remove(); });
      TOPICS.forEach(function (t) {
        var list = podRows(blocks, t[0]);
        if (!list.length) return;
        keep.push(el('h2', 'section-title', t[1]));
        rows = rows.concat(list);
        keep = keep.concat(list);
      });
      /* anything that names no topic stays on the page as it was */
      blocks.forEach(function (b) {
        if (b.key || !b.nodes.length) return;
        if (b.title) keep.push(b.head);
        keep = keep.concat(b.nodes);
      });
      keep.forEach(function (n) { main.appendChild(n); });
      if (keep[0]) keep[0].before(openAll(rows));
    });
  }

  /* ---- topic pages: practice button where it is missing, and the topic's own podcasts ---- */
  function buildTopic() {
    var m = path.match(/\/t\/([a-z]+)\.html$/), bar = document.querySelector('.docbar');
    if (!m || !bar) return Promise.resolve();
    var k = m[1];
    if (!bar.querySelector('a[href*="sheelot"]')) {
      var a = el('a', 'btn', 'שאלות חזרה בנושא');
      a.href = BASE + 'sivud/sheelot/index.html?topic=' + k;
      bar.insertBefore(a, bar.firstChild);
    }
    var link = document.querySelector('main > .rail a[href*="podcast/"]');
    if (k === 'surg' && link) {
      var list = el('div', 'rail');
      TOPICS.slice(0, 5).forEach(function (t) {
        var x = el('a'), n = el('span', 't', t[1]);
        x.href = BASE + 't/' + t[0] + '.html';
        x.appendChild(el('span', 'idx', 'נושא'));
        x.appendChild(n);
        list.appendChild(x);
      });
      document.querySelector('main > .section-title').before(el('h2', 'section-title', 'הנושאים בכירורגיה'), list);
    }
    if (!link || !topicName(k)) return Promise.resolve();
    var from = k === 'med' ? ['pnim', 'sivud'] : k === 'pharm' || k === 'child' ? [k] : ['sivud'];
    if (from.length === 1 && from[0] !== 'sivud') link.href = BASE + from[0] + '/podcast/index.html';
    if (k === 'med') link.href = BASE + 'pnim/podcast/index.html';
    return Promise.all(from.map(function (f) { return fetchPods(f + '/podcast/index.html'); })).then(function (lists) {
      podRows([].concat.apply([], lists), k).forEach(function (d) { link.parentNode.before(d); });
    });
  }

  /* ---- real counts ----
     The numbers written in the pages count the old summaries and are out of date (some say 0).
     These are counted from the lesson lists, the podcast pages and the question file themselves. */
  var COUNTS = 'sivud-counts';
  function addScript(src) {
    return new Promise(function (ok, no) {
      var x = document.createElement('script');
      x.src = src; x.onload = ok; x.onerror = no;
      document.head.appendChild(x);
    });
  }
  function countAll() {
    return Promise.all([
      loadIndex(),
      Promise.all(['sivud', 'pnim', 'pharm', 'child'].map(function (f) {
        return fetch(BASE + f + '/podcast/index.html').then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (html) {
          return readPods(new DOMParser().parseFromString(html, 'text/html').querySelector('main'), BASE + f + '/podcast/index.html');
        });
      })),
      window.QUESTIONS || addScript(BASE + 'assets/questions.js'),
      window.TOPIC_UNITS || addScript(BASE + 'assets/topics.js')
    ]).then(function (res) {
      var pods = [].concat.apply([], res[1]), Q = window.QUESTIONS, TU = window.TOPIC_UNITS, out = {};
      var all = { l: 0, q: Q.length, p: 0 }, surg = { l: 0, q: 0, p: 0 };
      Q.forEach(function (q) { if ((window.Sivud.courseOf(q.u) || 'surg') === 'surg') surg.q++; });
      TOPICS.forEach(function (t) {
        var k = t[0], re = new RegExp('^L' + (k === 'med' ? 'pnim' : k) + '-'), old = (TU[k] || []).map(String);
        var c = out[k] = {
          l: res[0].filter(function (x) { return x.kind === 'שיעור' && topicOf(x.href) === k; }).length,
          q: Q.filter(function (q) { return re.test(q.u) || old.indexOf(String(q.u)) >= 0; }).length,
          p: pods.reduce(function (n, b) {
            return b.key !== k ? n : n + b.nodes.reduce(function (m, x) { return m + (x.matches('.ep') ? 1 : x.querySelectorAll('.ep').length); }, 0);
          }, 0)
        };
        all.l += c.l; all.p += c.p;
        if (!/^(med|pharm|child)$/.test(k)) { surg.l += c.l; surg.p += c.p; }
      });
      out.surg = surg; out.all = all;
      return out;
    });
  }
  function countLine(c) {
    return [nLessons(c.l), c.q === 1 ? 'שאלה אחת' : c.q + ' שאלות', c.p === 1 ? 'פרק פודקאסט אחד' : c.p + ' פרקי פודקאסט'].join(' · ');
  }
  function showCounts(C) {
    [].forEach.call(document.querySelectorAll('.course[href]'), function (a) {
      var k = (a.getAttribute('href').match(/t\/([a-z]+)\.html/) || [])[1], m = a.querySelector('.mono');
      if (!C[k] || !m) return;
      m.textContent = countLine(C[k]);
    });
    var total = document.querySelector('.blocks ~ .section-sub');
    if (total) total.textContent = 'בסך הכול ' + countLine(C.all) + '.';
    var t = path.match(/\/t\/([a-z]+)\.html$/), c = t && C[t[1]];
    if (!c) return;
    var kick = document.querySelector('.dochead .kicker'), b = document.querySelector('.docbar a[href*="sheelot"]');
    if (kick) kick.textContent = 'נושא · ' + countLine(c);
    if (b) b.textContent = 'שאלות חזרה בנושא (' + c.q + ')';
    var s = document.querySelector('main > .rail a[href*="podcast/"] .s');
    if (s) s.textContent = nEps(c.p);
  }
  function buildCounts() {
    if (!document.querySelector('.course[href]') && !/\/t\/[a-z]+\.html$/.test(path)) return;
    var last = null;
    try { last = JSON.parse(get(COUNTS)); } catch (e) {}
    if (last && last.all) showCounts(last);
    countAll().then(function (C) { set(COUNTS, JSON.stringify(C)); showCounts(C); }).catch(function () {});
  }

  /* ---- lesson pages: a way back to the lesson's topic ---- */
  function buildLessonLink() {
    var bar = document.querySelector('.docbar'), k = /\/lesson\//.test(path) && topicOf(path);
    if (!bar || !k) return;
    var a = el('a', 'btn ghost', 'לנושא: ' + topicName(k));
    a.href = BASE + 't/' + k + '.html';
    bar.appendChild(a);
  }

  /* ---- players: one at a time, with a remembered speed ---- */
  function buildAudio() {
    var players = [].slice.call(document.querySelectorAll('audio'));
    if (!players.length) return;
    var RATES = [1, 1.25, 1.5, 1.75];
    var rate = Number(get(RATE));
    if (RATES.indexOf(rate) < 0) rate = 1;
    var btns = [];
    function show() {
      players.forEach(function (p) { p.defaultPlaybackRate = p.playbackRate = rate; });
      btns.forEach(function (b) { b.textContent = 'מהירות ×' + rate; });
    }
    players.forEach(function (p) {
      var b = el('button', 'rate');
      b.type = 'button';
      b.addEventListener('click', function () {
        rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
        set(RATE, String(rate));
        show();
      });
      btns.push(b);
      p.after(b);
      p.addEventListener('play', function () { players.forEach(function (o) { if (o !== p) o.pause(); }); });
    });
    show();
  }

  /* ---- long lists: filter by word and by section ---- */
  function buildFilter() {
    var main = document.querySelector('main');
    if (!main || document.querySelector('.docbar')) return;
    /* a section = heading, its lines of text, and the rows under it */
    var sections = [], cur = null;
    [].forEach.call(main.children, function (n) {
      if (n.matches('.section-title')) sections.push(cur = { h: n, parts: [n], rows: [] });
      else if (n.matches('.rail, .podgroup')) {
        if (!cur) sections.push(cur = { h: null, parts: [], rows: [] });
        cur.parts.push(n);
        cur.rows = cur.rows.concat(n.matches('.rail') ? [].slice.call(n.children) : [n]);
      } else if (cur) cur.parts.push(n);
    });
    sections = sections.filter(function (s) { return s.rows.length; });
    var rows = [].concat.apply([], sections.map(function (s) { return s.rows; }));
    if (rows.length < 8) return;
    var index = rows.map(function (r) { return norm(r.textContent); });
    var pick = null, q = '';
    var bar = el('div', 'filter');
    var input = el('input');
    input.type = 'search';
    input.placeholder = 'סינון הרשימה';
    input.setAttribute('aria-label', 'סינון הרשימה');
    bar.appendChild(input);
    var named = sections.filter(function (s) { return s.h; });
    if (named.length > 2) {
      var chips = el('div', 'chips');
      [null].concat(named).forEach(function (s) {
        var b = el('button', 'chipbtn', s ? s.h.textContent.trim() : 'הכול');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(!s));
        b.addEventListener('click', function () {
          [].forEach.call(chips.children, function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          pick = s;
          apply();
        });
        chips.appendChild(b);
      });
      bar.appendChild(chips);
    }
    var none = el('p', 'filter-none');
    none.setAttribute('role', 'status');
    bar.appendChild(none);
    function apply() {
      var ws = words(q), n = 0;
      rows.forEach(function (r, i) {
        var ok = hasAll(index[i], ws) && (!pick || pick.rows.indexOf(r) >= 0);
        r.hidden = !ok;
        if (ok) n++;
      });
      sections.forEach(function (s) {
        var any = s.rows.some(function (r) { return !r.hidden; });
        s.parts.forEach(function (x) { if (s.rows.indexOf(x) < 0) x.hidden = !any; });
      });
      none.textContent = n ? '' : 'אין פריטים שמתאימים לסינון.';
    }
    input.addEventListener('input', function () { q = input.value; apply(); });
    sections[0].parts[0].before(bar);
  }

  /* ---- lesson pages: progress line, contents that follow the reader, saved place ---- */
  function buildReader() {
    var toc = document.querySelector('.doc .toc'), secs = [].slice.call(document.querySelectorAll('.doc .sec[id]'));
    var h1 = document.querySelector('.dochead h1');
    if (!toc || secs.length < 3 || !h1) return;
    var line = el('div', 'progress-bar');
    line.setAttribute('aria-hidden', 'true');
    document.body.appendChild(line);

    var side = el('aside', 'sidetoc');
    side.setAttribute('aria-label', 'תוכן השיעור');
    var btn = el('button', 'sidetoc-btn');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    var panel = el('div', 'sidetoc-panel');
    panel.appendChild(el('div', 'sidetoc-h', 'תוכן השיעור'));
    var ol = toc.querySelector('ol').cloneNode(true);
    panel.appendChild(ol);
    side.appendChild(btn);
    side.appendChild(panel);
    document.body.appendChild(side);
    var links = {};
    [].forEach.call(ol.querySelectorAll('a[href^="#"]'), function (a) { links[a.getAttribute('href').slice(1)] = a; });
    function toggle(on) { side.classList.toggle('open', on); btn.setAttribute('aria-expanded', String(on)); }
    btn.addEventListener('click', function () { toggle(!side.classList.contains('open')); });
    ol.addEventListener('click', function (e) { if (e.target.closest('a')) toggle(false); });
    document.addEventListener('click', function (e) { if (!side.contains(e.target)) toggle(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && side.classList.contains('open')) { toggle(false); btn.focus(); } });

    var key = keyOf(location.href), cur = -1, waiting = false, saved = 0, moved = false;
    function heading(i) { var h = secs[i].querySelector('h2'); return h ? h.textContent.trim() : ''; }
    function save(p) {
      var all = readAll(), old = all[key];
      all[key] = { p: Math.max(p, old ? old.p : 0), t: Date.now(), n: h1.textContent.trim(), c: here, s: secs[cur].id, h: heading(cur) };
      var keys = Object.keys(all);
      if (keys.length > 120) keys.sort(function (a, b) { return all[a].t - all[b].t; }).slice(0, keys.length - 120).forEach(function (k) { delete all[k]; });
      set(READ, JSON.stringify(all));
      saved = Date.now();
    }
    function place() {
      waiting = false;
      var mid = innerHeight * .35, i = -1;
      secs.forEach(function (s, n) { if (s.getBoundingClientRect().top <= mid) i = n; });
      var top = secs[0].getBoundingClientRect().top + scrollY - mid;
      var end = secs[secs.length - 1].getBoundingClientRect().bottom + scrollY - innerHeight;
      var p = Math.max(0, Math.min(100, Math.round((scrollY - top) / (end - top) * 100)));
      line.style.width = p + '%';
      side.classList.toggle('on', toc.getBoundingClientRect().bottom < 60);
      if (i !== cur) {
        if (cur >= 0 && links[secs[cur].id]) links[secs[cur].id].removeAttribute('aria-current');
        cur = i;
        if (i >= 0) {
          var a = links[secs[i].id];
          if (a) {
            a.setAttribute('aria-current', 'true');
            panel.scrollTop = a.offsetTop - panel.clientHeight / 2;
          }
        }
        btn.textContent = 'תוכן · ' + (Math.max(i, 0) + 1) + ' מתוך ' + secs.length;
      }
      if (moved && i >= 0 && p > 2 && (Date.now() - saved > 1000 || p >= 95)) save(p);
    }
    addEventListener('scroll', function () { moved = true; if (!waiting) { waiting = true; requestAnimationFrame(place); } }, { passive: true });
    addEventListener('resize', place);
    addEventListener('pagehide', function () { saved = 0; place(); });
    place();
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
    buildLists();
    buildBadges();
    buildLessonLink();
    buildReader();
    Promise.all([buildPodcasts(), buildTopic()]).then(function () { buildAudio(); buildFilter(); buildCounts(); });
    [].forEach.call(document.querySelectorAll('.flip'), function (c) {
      c.addEventListener('click', function () {
        c.setAttribute('data-open', c.getAttribute('data-open') === '1' ? '0' : '1');
      });
    });
  });
})();
