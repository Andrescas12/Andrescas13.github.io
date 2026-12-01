/* Completa grupo, caso e integrantes con lo escrito en la pestaña 5 de la app (enlace o almacenamiento local). */
(function () {
  var q = {};
  location.search.replace(/^\?/, '').split('&').forEach(function (p) {
    if (!p) return; var kv = p.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
  });
  var m = null;
  try { m = JSON.parse(localStorage.getItem('ccv.meta')); } catch (e) { }
  m = m || {};
  var g = q.g || (m.g === '5' ? '7' : m.g) || '7', c = q.c || m.c || '', i = q.i != null ? q.i : (m.i || '');
  var nombres = i.split(/[,;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  function poner(sel, txt) { Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) { el.textContent = txt; }); }
  document.addEventListener('DOMContentLoaded', function () {
    poner('[data-meta="g"]', g);
    poner('[data-meta="c"]', c || '(sorteado en clase)');
    poner('[data-meta="i"]', nombres.length ? nombres.join(' · ') : '');
    poner('[data-meta="fecha"]', new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }));
    var f = document.getElementById('firmas');
    if (f) {
      var lista = nombres.length ? nombres : ['', '', '', ''];
      f.innerHTML = lista.map(function (n) {
        var e = document.createElement('div'); e.innerHTML = '<b></b>Nombre y firma';
        e.firstChild.textContent = n || ' '; return e.outerHTML;
      }).join('');
    }
    var b = document.getElementById('btnImprimir');
    if (b) b.addEventListener('click', function () { window.print(); });
  });
})();
