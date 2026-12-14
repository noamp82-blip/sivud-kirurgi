(function () {
  var KEY = 'sivud-theme';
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
    // flashcards
    document.querySelectorAll('.flip').forEach(function (el) {
      el.addEventListener('click', function () {
        el.setAttribute('data-open', el.getAttribute('data-open') === '1' ? '0' : '1');
      });
    });
  });
})();
