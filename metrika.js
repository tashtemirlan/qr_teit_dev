// Яндекс Метрика: тот же счётчик, что на teit.dev и tools.teit.dev. Вебвизор выключен.
// Загружается после первого действия посетителя или через 3 с — не мешает первой отрисовке.
(function () {
  var ID = 114727189;
  var w = window;
  w.ym = w.ym || function () { (w.ym.a = w.ym.a || []).push(arguments); };
  w.ym.l = Date.now();
  var done = false;
  var evs = ['scroll', 'pointerdown', 'touchstart', 'keydown'];
  function load() {
    if (done) return;
    done = true;
    evs.forEach(function (e) { removeEventListener(e, load); });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.appendChild(s);
  }
  evs.forEach(function (e) { addEventListener(e, load, { passive: true, once: true }); });
  addEventListener('load', function () { setTimeout(load, 3000); });
  w.ym(ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });

  // Цели: скачивание QR, переход на teit.dev и на калькуляторы
  var GOALS = { dlPng: 'png', dlSvg: 'svg', dlPdf: 'pdf', copyPng: 'copy' };
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('button, a') : null;
    if (!el) return;
    try {
      if (GOALS[el.id]) w.ym(ID, 'reachGoal', 'qr_download', { format: GOALS[el.id] });
      else if (el.id === 'toolsLink') w.ym(ID, 'reachGoal', 'tools_click');
      else if (el.classList.contains('promo') || /^https:\/\/teit\.dev/.test(el.href || '')) w.ym(ID, 'reachGoal', 'teit_click');
    } catch (err) { /* счётчик недоступен — работе не мешаем */ }
  }, true);
})();
