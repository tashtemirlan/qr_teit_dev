// Корень сайта: переход на /ru/ или /en/. Порядок: старая ссылка ?lang=, сохранённый выбор, язык браузера.
(function () {
  var q = new URLSearchParams(location.search);
  var ok = function (l) { return l === 'ru' || l === 'en'; };
  var pick = q.get('lang');
  if (!ok(pick)) { try { pick = localStorage.getItem('teitqr.lang'); } catch (_) {} }
  if (!ok(pick)) pick = /^(ru|ky|kk|be|uk)/i.test(navigator.language || '') ? 'ru' : 'en';
  q.delete('lang'); // utm-метки сохраняем
  var rest = q.toString();
  window.stop(); // чтобы meta refresh на /ru/ ниже по странице не перебил выбор
  location.replace('/' + pick + '/' + (rest ? '?' + rest : '') + location.hash);
})();
