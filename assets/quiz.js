/* חדר הסיעוד: question practice and mock exam.
   Reads window.QUESTIONS and window.TOPIC_UNITS; the unit list and topic names are taken
   from the selects already in the page, so new lectures show up without touching this file.
   URL: ?u=<unit>&mode=practice|exam  (also ?topic=<topic>). */
(function () {
  'use strict';
  var Q = window.QUESTIONS || [];
  var TU = window.TOPIC_UNITS || {};
  var S = window.Sivud || {};
  var courseOf = S.courseOf || function () { return ''; };
  var stage = document.getElementById('stage');
  var counter = document.getElementById('counter');
  var bar = document.getElementById('bar');
  var timerEl = document.getElementById('timer');
  var quiz = document.getElementById('quiz');
  if (!stage || !Q.length) return;

  var COURSES = [
    ['all', 'הכול', ''],
    ['surg', 'כירורגי', 'surg'],
    ['med', 'פנימי', 'med'],
    ['pharm', 'פרמקולוגיה', 'pharm'],
    ['child', 'פג, ילד ומתבגר', 'child']
  ];
  var SURG_TOPIC_KEYS = ['or', 'ortho', 'wound', 'uro', 'breast', 'surg'];

  /* ---- what exists: units, topics (read from the page's own selects, then from the data) ---- */
  var unitLabel = {}, unitOrder = [], topicName = {}, unitGroup = {};
  (function readPage() {
    var uf = document.getElementById('unitFilter');
    if (uf) {
      [].forEach.call(uf.querySelectorAll('option'), function (o) {
        if (o.value === 'all') return;
        unitLabel[o.value] = o.textContent.trim();
        unitOrder.push(o.value);
        var g = o.parentNode && o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label : 'סיכומים';
        unitGroup[o.value] = g;
      });
    }
    var tf = document.getElementById('topicFilter');
    if (tf) [].forEach.call(tf.querySelectorAll('option'), function (o) { if (o.value !== 'all') topicName[o.value] = o.textContent.trim(); });
    Q.forEach(function (q) {
      var k = String(q.u);
      if (!(k in unitLabel)) { unitLabel[k] = q.ut || k; unitOrder.push(k); unitGroup[k] = 'שאלות'; }
    });
  })();
  function courseOfUnit(u) { return courseOf(String(u)) || 'surg'; }

  var state = { course: 'all', topic: 'all', unit: 'all', count: 'all', level: 'all' };

  /* ---- mistakes kept on this device: by the question's text, so a rebuilt question file doesn't mix them up ---- */
  var MISS = 'sivud-miss';
  function missed() { try { return JSON.parse(S.get(MISS)) || {}; } catch (e) { return {}; } }
  function hash(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
  function remember(q, ok) {
    if (!S.set) return;
    var m = missed(), k = hash(q.q);
    if (ok) delete m[k]; else m[k] = 1;
    S.set(MISS, JSON.stringify(m));
  }
  function missedIn(ids) { var m = missed(); return ids.filter(function (i) { return m[hash(Q[i].q)]; }); }
  var run = null;
  var ui = {};

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function nQ(n) { return n === 1 ? 'שאלה אחת' : n + ' שאלות'; }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function setCourse(c) { if (c) quiz.setAttribute('data-course', c); else quiz.removeAttribute('data-course'); }
  function short(ut) { var i = String(ut || '').indexOf('·'); return i >= 0 ? ut.slice(i + 1).trim() : (ut || ''); }

  /* ---- filtering ---- */
  /* topics.js lists units by lecture number; newer units are named after their lesson (Lwound-ripuy),
     so the topic is also read from the unit's own name */
  function topicUnits(t) {
    var out = (TU[t] || []).map(String), re = new RegExp('^L' + (t === 'med' ? 'pnim' : t) + '-');
    unitOrder.forEach(function (u) { if (re.test(u) && out.indexOf(u) < 0) out.push(u); });
    return out;
  }
  function inCourse(q, c) { return c === 'all' || courseOfUnit(q.u) === c; }
  function pool(anyLevel) {
    var out = [];
    var tu = state.topic === 'all' ? null : topicUnits(state.topic);
    Q.forEach(function (q, i) {
      if (!inCourse(q, state.course)) return;
      if (tu && tu.indexOf(String(q.u)) < 0) return;
      if (state.unit !== 'all' && String(q.u) !== state.unit) return;
      if (!anyLevel && state.level !== 'all' && String(q.level) !== state.level) return;
      out.push(i);
    });
    return out;
  }
  function countFor(c) { return Q.filter(function (q) { return inCourse(q, c); }).length; }
  function topicsFor(c) {
    if (c !== 'surg') return [];
    return SURG_TOPIC_KEYS.filter(function (k) { return topicName[k] && unitsFor(c, k).length; });
  }
  function unitsFor(c, t) {
    var tu = t === 'all' ? null : topicUnits(t);
    var have = {};
    Q.forEach(function (q) { have[String(q.u)] = 1; });
    return unitOrder.filter(function (u) {
      if (!have[u]) return false;
      if (c !== 'all' && courseOfUnit(u) !== c) return false;
      if (tu && tu.indexOf(u) < 0) return false;
      return true;
    });
  }

  /* ---- setup screen ---- */
  function chipGroup(options, current, onPick, labelId) {
    var box = el('div', 'chips');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-labelledby', labelId);
    options.forEach(function (o) {
      var b = el('button', 'chipbtn', o[1]);
      b.type = 'button';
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
  function field(label, id, node) {
    var f = el('div', 'field');
    var l = el('span', 'flabel', label);
    l.id = id;
    f.appendChild(l);
    f.appendChild(node);
    return f;
  }

  function refreshSetup() {
    /* course buttons */
    [].forEach.call(ui.cpick.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-c') === state.course)); });
    setCourse(state.course === 'all' ? '' : state.course);

    /* topic chips (only the surgical course has several) */
    var topics = topicsFor(state.course);
    ui.topicField.hidden = topics.length < 2;
    if (topics.length > 1) {
      var opts = [['all', 'כל הנושאים']].concat(topics.map(function (k) { return [k, topicName[k]]; }));
      ui.topicBox.innerHTML = '';
      ui.topicBox.appendChild(chipGroup(opts, state.topic, function (v) { state.topic = v; state.unit = 'all'; refreshSetup(); }, 'lbl-topic'));
    } else if (state.topic !== 'all' && !topics.length) { state.topic = 'all'; }

    /* lecture select */
    var units = unitsFor(state.course, state.topic);
    ui.unit.innerHTML = '';
    var all = el('option', '', 'כל החומר בבחירה');
    all.value = 'all';
    ui.unit.appendChild(all);
    var groups = {}, order = [];
    units.forEach(function (u) {
      var g = unitGroup[u] || 'שאלות';
      if (!groups[g]) { groups[g] = []; order.push(g); }
      groups[g].push(u);
    });
    order.forEach(function (g) {
      var og = order.length > 1 ? document.createElement('optgroup') : ui.unit;
      if (order.length > 1) { og.label = g; ui.unit.appendChild(og); }
      groups[g].forEach(function (u) {
        var o = el('option', '', unitLabel[u]);
        o.value = u;
        og.appendChild(o);
      });
    });
    if (state.unit !== 'all' && units.indexOf(state.unit) < 0) state.unit = 'all';
    ui.unit.value = state.unit;

    /* level chips, only where the questions carry a level */
    var levels = {};
    pool(true).forEach(function (i) { if (Q[i].level) levels[Q[i].level] = 1; });
    levels = Object.keys(levels).sort();
    ui.levelField.hidden = levels.length < 2;
    if (state.level !== 'all' && (levels.length < 2 || levels.indexOf(state.level) < 0)) state.level = 'all';
    if (levels.length > 1) {
      ui.levelBox.innerHTML = '';
      ui.levelBox.appendChild(chipGroup([['all', 'הכול']].concat(levels.map(function (l) { return [l, 'רמה ' + l]; })), state.level, function (v) {
        state.level = v;
        refreshSetup();
        var on = ui.levelBox.querySelector('[aria-pressed="true"]');
        if (on) on.focus();
      }, 'lbl-level'));
    }

    var miss = missedIn(pool()).length;
    ui.miss.hidden = !miss;
    ui.missSub.textContent = nQ(miss) + ' מהבחירה הזאת. תשובה נכונה מורידה מהרשימה';

    var n = pool().length;
    ui.info.textContent = n ? 'בבחירה הזאת יש ' + nQ(n) + '.' : 'אין שאלות בבחירה הזאת.';
    ui.practice.disabled = ui.exam.disabled = !n;
    ui.examSub.textContent = nQ(Math.min(30, n)) + ' ב-40 דקות. הציון וההסברים בסוף';
    ui.countField.hidden = n <= 10;
  }

  function showSetup() {
    stopTimer();
    run = null;
    quiz.setAttribute('data-view', 'setup');
    counter.textContent = 'מה נתרגל?';
    timerEl.textContent = '';
    timerEl.className = 'mono';
    bar.style.width = '0';
    stage.innerHTML = '';
    var setup = el('div', 'setup');
    setup.appendChild(el('h2', '', 'בחרו מה לתרגל'));
    setup.appendChild(el('p', 'sub', 'אפשר לתרגל קורס שלם או הרצאה אחת. בתרגול ההסבר מופיע מיד אחרי כל תשובה.'));

    ui.cpick = el('div', 'cpick');
    COURSES.forEach(function (c) {
      var n = countFor(c[0]);
      if (c[0] !== 'all' && !n) return;
      var b = el('button', 'cbtn');
      b.type = 'button';
      b.setAttribute('data-c', c[0]);
      if (c[2]) b.setAttribute('data-course', c[2]);
      b.appendChild(el('strong', '', c[1]));
      b.appendChild(el('span', '', nQ(n)));
      b.addEventListener('click', function () { state.course = c[0]; state.topic = 'all'; state.unit = 'all'; refreshSetup(); });
      ui.cpick.appendChild(b);
    });
    setup.appendChild(field('קורס', 'lbl-course', ui.cpick));

    ui.topicBox = el('div');
    ui.topicField = field('נושא', 'lbl-topic', ui.topicBox);
    setup.appendChild(ui.topicField);

    ui.unit = el('select', 'sel');
    ui.unit.id = 'unitPick';
    ui.unit.addEventListener('change', function () { state.unit = ui.unit.value; refreshSetup(); });
    var uf = el('div', 'field');
    var ul = el('label', 'flabel', 'הרצאה או סיכום');
    ul.htmlFor = 'unitPick';
    uf.appendChild(ul);
    uf.appendChild(ui.unit);
    setup.appendChild(uf);

    ui.levelBox = el('div');
    ui.levelField = field('רמת קושי', 'lbl-level', ui.levelBox);
    setup.appendChild(ui.levelField);

    ui.countBox = chipGroup([['all', 'הכול'], ['10', '10'], ['20', '20']], state.count, function (v) { state.count = v; }, 'lbl-count');
    ui.countField = field('כמה שאלות בתרגול', 'lbl-count', ui.countBox);
    setup.appendChild(ui.countField);

    ui.info = el('p', 'pool');
    ui.info.setAttribute('aria-live', 'polite');
    setup.appendChild(ui.info);

    var modes = el('div', 'modes');
    ui.practice = el('button', 'mode');
    ui.practice.type = 'button';
    ui.practice.id = 'startPractice';
    ui.practice.appendChild(el('strong', '', 'תרגול'));
    ui.practice.appendChild(el('span', '', 'הסבר מיד אחרי כל תשובה'));
    ui.exam = el('button', 'mode alt');
    ui.exam.type = 'button';
    ui.exam.id = 'startExam';
    ui.exam.appendChild(el('strong', '', 'מבחן מדומה'));
    ui.examSub = el('span');
    ui.exam.appendChild(ui.examSub);
    modes.appendChild(ui.practice);
    modes.appendChild(ui.exam);
    ui.miss = el('button', 'mode alt wide');
    ui.miss.type = 'button';
    ui.miss.appendChild(el('strong', '', 'הטעויות שלי'));
    ui.missSub = el('span');
    ui.miss.appendChild(ui.missSub);
    ui.miss.addEventListener('click', function () { start('practice', missedIn(pool()), true); });
    modes.appendChild(ui.miss);
    setup.appendChild(modes);
    stage.appendChild(setup);

    ui.practice.addEventListener('click', function () { start('practice', pool(), false); });
    ui.exam.addEventListener('click', function () { start('exam', pool(), false); });
    refreshSetup();
  }

  /* ---- running ---- */
  function stopTimer() { if (run && run.timer) { clearInterval(run.timer); run.timer = null; } }

  function start(mode, ids, takeAll) {
    if (!ids.length) return;
    var list = shuffle(ids);
    if (mode === 'exam') list = list.slice(0, 30);
    else if (!takeAll && state.count !== 'all') list = list.slice(0, Number(state.count));
    run = { mode: mode, list: list, i: 0, answers: [], pick: null, locked: false, timer: null };
    timerEl.className = 'mono';
    quiz.removeAttribute('data-view');
    if (mode === 'exam') {
      var left = 40 * 60;
      var tick = function () {
        timerEl.textContent = Math.floor(left / 60) + ':' + pad(left % 60);
        timerEl.className = 'mono' + (left <= 300 ? ' low' : '');
        if (left <= 0) { finish(); return; }
        left--;
      };
      tick();
      run.timer = setInterval(tick, 1000);
    } else { timerEl.textContent = ''; }
    render();
  }

  function keepInView() {
    var nav = document.querySelector('.nav');
    if (quiz.getBoundingClientRect().top < (nav ? nav.offsetHeight : 0)) quiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function render() {
    if (run.i >= run.list.length) { finish(); return; }
    var q = Q[run.list[run.i]];
    run.pick = null;
    run.locked = false;
    stage.innerHTML = '';
    setCourse(courseOfUnit(q.u));
    counter.textContent = 'שאלה ' + (run.i + 1) + ' מתוך ' + run.list.length;
    bar.style.width = (run.i / run.list.length * 100) + '%';

    if (q.ut) stage.appendChild(el('p', 'qchip', q.ut));
    var h = el('p', 'qtext', q.q);
    h.id = 'qtext';
    stage.appendChild(h);

    var opts = el('div', 'opts');
    opts.setAttribute('role', 'group');
    opts.setAttribute('aria-labelledby', 'qtext');
    q.o.forEach(function (text, idx) {
      var b = el('button', 'opt');
      b.type = 'button';
      b.appendChild(el('span', 'k', 'אבגד'.charAt(idx)));
      b.appendChild(el('span', 't', text));
      b.addEventListener('click', function () { choose(idx); });
      opts.appendChild(b);
    });
    stage.appendChild(opts);
    stage.appendChild(el('p', 'kbd-hint', 'אפשר גם להקיש 1 עד 4.'));
    keepInView();
  }

  function commit(idx) {
    var id = run.list[run.i], ok = idx === Q[id].c;
    run.answers.push({ id: id, pick: idx, ok: ok });
    remember(Q[id], ok);
    return ok;
  }

  function actions(label, onNext) {
    var box = el('div', 'qactions stick');
    var next = el('button', 'btn big', label);
    next.type = 'button';
    next.addEventListener('click', onNext);
    var quit = el('button', 'quit', run.mode === 'exam' ? 'סיום המבחן עכשיו' : 'סיימתי להיום');
    quit.type = 'button';
    quit.addEventListener('click', function () {
      if (run.mode === 'exam' && run.pick != null && !run.locked) commit(run.pick);
      finish();
    });
    box.appendChild(next);
    box.appendChild(quit);
    return { box: box, next: next };
  }

  function choose(idx) {
    if (!run || run.locked) return;
    var q = Q[run.list[run.i]];
    var btns = stage.querySelectorAll('.opt');
    var last = run.i === run.list.length - 1;

    if (run.mode === 'exam') {
      run.pick = idx;
      [].forEach.call(btns, function (b, i) { b.setAttribute('data-state', i === idx ? 'picked' : ''); });
      if (!stage.querySelector('.qactions')) {
        var a = actions(last ? 'לסיום' : 'לשאלה הבאה', function () { run.locked = true; commit(run.pick); run.i++; render(); });
        stage.appendChild(a.box);
        a.box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      return;
    }

    run.locked = true;
    var ok = commit(idx);
    [].forEach.call(btns, function (b, i) {
      b.disabled = true;
      b.setAttribute('data-state', i === q.c ? 'correct' : (i === idx ? 'wrong' : 'muted'));
    });
    var ex = el('div', 'explain');
    ex.setAttribute('role', 'status');
    ex.appendChild(el('span', 'tag' + (ok ? '' : ' bad'), ok ? 'נכון' : 'לא נכון'));
    ex.appendChild(el('span', '', q.e));
    if (q.flag) { var wrap = el('div'); wrap.appendChild(el('span', 'qbadge', 'הנקודה הודגשה בהרצאה')); ex.appendChild(wrap); }
    if (q.src) {
      var s = el('div', 'src');
      var a1 = el('a', 'btn ghost', 'להרצאה המלאה');
      a1.href = q.src;
      s.appendChild(a1);
      ex.appendChild(s);
    }
    stage.appendChild(ex);
    var kb = stage.querySelector('.kbd-hint');
    if (kb) kb.remove();
    var a2 = actions(last ? 'לסיכום' : 'לשאלה הבאה', function () { run.i++; render(); });
    stage.appendChild(a2.box);
    a2.next.focus({ preventScroll: true });
    a2.box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  document.addEventListener('keydown', function (e) {
    if (!run || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || '')) return;
    if (run.locked || !stage.querySelector('.opts')) return;
    var idx = '1234'.indexOf(e.key);
    if (idx < 0) idx = 'אבגד'.indexOf(e.key);
    if (idx >= 0 && idx < 4) { e.preventDefault(); choose(idx); }
  });

  /* ---- results ---- */
  function finish() {
    stopTimer();
    if (!run) return;
    var answers = run.answers, total = run.list.length;
    var denom = run.mode === 'exam' ? total : answers.length;
    var correct = answers.filter(function (a) { return a.ok; }).length;
    var wrong = answers.filter(function (a) { return !a.ok; });
    var pct = denom ? Math.round(correct / denom * 100) : 0;

    stage.innerHTML = '';
    counter.textContent = 'סיכום';
    timerEl.textContent = '';
    bar.style.width = '100%';
    setCourse(state.course === 'all' ? '' : state.course);

    if (!answers.length) {
      stage.appendChild(el('p', 'verdict', 'לא נענו שאלות בסבב הזה.'));
      var back = el('button', 'btn', 'חזרה לבחירה');
      back.type = 'button';
      back.addEventListener('click', showSetup);
      stage.appendChild(back);
      return;
    }

    var top = el('div', 'score-wrap');
    top.appendChild(el('div', 'score', pct + '%'));
    var vt = el('div');
    vt.appendChild(el('p', 'verdict', 'ענית נכון על ' + correct + ' מתוך ' + denom + '.' + (run.mode === 'exam' && answers.length < total ? ' ' + (total - answers.length) + ' לא נענו.' : '')));
    vt.appendChild(el('p', 'verdict-sub', pct >= 85 ? 'שליטה טובה בחומר.' : pct >= 65 ? 'בדרך הנכונה. מה שהתפספס מופיע למטה.' : 'כדאי לחזור על ההרצאות שמופיעות למטה ולנסות שוב.'));
    top.appendChild(vt);
    stage.appendChild(top);

    var by = {};
    answers.forEach(function (a) {
      var u = String(Q[a.id].u);
      (by[u] = by[u] || { n: 0, c: 0 }).n++;
      if (a.ok) by[u].c++;
    });
    var us = Object.keys(by);
    if (us.length > 1) {
      var br = el('div', 'break');
      br.appendChild(el('h3', '', 'לפי הרצאה'));
      us.sort(function (a, b) { return by[a].c / by[a].n - by[b].c / by[b].n; }).slice(0, 8).forEach(function (u) {
        var p = Math.round(by[u].c / by[u].n * 100);
        var r = el('div', 'brow');
        r.appendChild(el('span', 'bt', short(unitLabel[u])));
        var track = el('span', 'bb');
        var fill = el('i', p < 60 ? 'low' : '');
        fill.style.width = p + '%';
        track.appendChild(fill);
        r.appendChild(track);
        r.appendChild(el('span', 'bp', p + '%'));
        br.appendChild(r);
      });
      stage.appendChild(br);
    }

    var act = el('div', 'qactions');
    if (wrong.length) {
      var again = el('button', 'btn big', 'לתרגל את הטעויות (' + wrong.length + ')');
      again.type = 'button';
      again.addEventListener('click', function () { start('practice', wrong.map(function (a) { return a.id; }), true); });
      act.appendChild(again);
    }
    var fresh = el('button', 'btn ghost big', 'סבב חדש');
    fresh.type = 'button';
    fresh.addEventListener('click', showSetup);
    act.appendChild(fresh);
    stage.appendChild(act);

    if (wrong.length) {
      var rv = el('div', 'review');
      rv.appendChild(el('h3', '', 'מה לחזור עליו'));
      wrong.forEach(function (a) {
        var q = Q[a.id];
        var d = el('div', 'note accent');
        d.setAttribute('data-course', courseOfUnit(q.u));
        d.appendChild(el('div', 'label', q.ut || ''));
        var p = el('p', '', q.q);
        p.style.fontWeight = '600';
        d.appendChild(p);
        d.appendChild(el('p', '', 'התשובה הנכונה: ' + q.o[q.c]));
        if (a.pick != null && a.pick !== q.c) d.appendChild(el('p', 'verdict-sub', 'בחרת: ' + q.o[a.pick]));
        d.appendChild(el('p', '', q.e));
        if (q.src) { var l = el('a', '', 'להרצאה המלאה'); l.href = q.src; d.appendChild(l); }
        rv.appendChild(d);
      });
      stage.appendChild(rv);
    }
    keepInView();
  }

  /* ---- start, with deep links ---- */
  var params = new URLSearchParams(location.search);
  var u = params.get('u'), t = params.get('topic'), mode = params.get('mode');
  /* a link to a unit that was since split by lesson: use the lesson the reader came from */
  if (u && !unitLabel[u]) {
    var slug = (document.referrer.match(/\/lesson\/([^\/]+)\.html/) || [])[1];
    if (slug && unitLabel['L' + slug]) u = 'L' + slug; else { u = null; mode = null; }
  }
  if (u && unitLabel[u]) { state.unit = u; state.course = courseOfUnit(u); }
  else if (/^(surg|med|pharm|child)$/.test(t)) state.course = t;
  else if (t && TU[t]) { state.topic = t; state.course = 'surg'; }
  showSetup();
  if (mode === 'practice' || mode === 'exam') start(mode, pool(), false);
})();
