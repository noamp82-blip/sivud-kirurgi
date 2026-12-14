(function () {
  var KEY = 'sivud-theme';
  var PINK = 'sivud-pink';
  var pink = null;
  try { pink = localStorage.getItem(PINK); } catch (e) {}
  if (!pink) pink = 'p1';
  document.documentElement.setAttribute('data-pink', pink);
  function apply(t) {
    if (t) document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved) apply(saved);
  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.querySelector('.theme-btn');
    if (btn) {
      btn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme');
        var next = cur === 'dark' ? 'light' : 'dark';
        apply(next);
        try { localStorage.setItem(KEY, next); } catch (e) {}
        btn.textContent = next === 'dark' ? '☾' : '☀';
      });
      btn.textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? '☾' : '☀';
    }
    document.querySelectorAll('.pink-picker button').forEach(function (b) {
      var v = b.getAttribute('data-pink');
      if (v === document.documentElement.getAttribute('data-pink')) b.setAttribute('aria-pressed', 'true');
      b.addEventListener('click', function () {
        document.documentElement.setAttribute('data-pink', v);
        try { localStorage.setItem(PINK, v); } catch (e) {}
        document.querySelectorAll('.pink-picker button').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      });
    });
    // flashcards
    document.querySelectorAll('.flip').forEach(function (el) {
      el.addEventListener('click', function () {
        el.setAttribute('data-open', el.getAttribute('data-open') === '1' ? '0' : '1');
      });
    });
  });
})();
