/* =====================================================================
 * INTERFAZ
 * ===================================================================== */
(function (CCV) {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var estado = { datos: {}, res: null, avisos: [], indice: null, extraccion: null, filtro: 'todas' };
  function guardar(k, v) { try { localStorage.setItem('ccv.' + k, JSON.stringify(v)); } catch (e) { } }
  function leer(k) { try { return JSON.parse(localStorage.getItem('ccv.' + k)); } catch (e) { return null; } }

  /* ---------- Formulario ---------- */
  function construirFormulario() {
    var f = $('#form'), grupos = {}, html = '';
    html += '<fieldset><legend>Datos descriptivos <small>(no activan actividades)</small></legend>';
    CCV.CAMPOS.filter(function (c) { return c.desc; }).forEach(function (c) { html += campo(c); });
    html += '</fieldset>';
    CCV.CAMPOS.filter(function (c) { return !c.desc; }).forEach(function (c) { (grupos[c.g] = grupos[c.g] || []).push(c); });
    Object.keys(grupos).forEach(function (g) {
      html += '<fieldset><legend>' + g + '</legend>' + grupos[g].map(campo).join('') + '</fieldset>';
    });
    f.innerHTML = html;
    f.addEventListener('input', alCambiar);
    f.addEventListener('change', alCambiar);
    f.addEventListener('click', function (e) {
      var b = e.target.closest('.seg button'); if (!b) return;
      e.preventDefault();
      var cont = b.parentNode, cod = cont.dataset.c;
      var val = b.dataset.v;
      if (estado.datos[cod] === val && cont.dataset.opc) val = '';
      estado.datos[cod] = val; pintarSeg(cont, val); recalcular();
    });
  }
  function campo(c) {
    var id = 'f_' + c.c;
    var cab = '<div class="campo" data-c="' + c.c + '"><label for="' + id + '"><code>' + c.c + '</code> ' + esc(c.n) + '</label>';
    if (c.t === 'sino' || (c.t === 'opcion' && c.o.length <= 4)) {
      var ops = c.t === 'sino' ? ['Sí', 'No'] : c.o;
      return cab + '<div class="seg" data-c="' + c.c + '"' + (c.opcional ? ' data-opc="1"' : '') + '>' + ops.map(function (o) {
        return '<button type="button" data-v="' + esc(o) + '">' + esc((c.ol && c.ol[o]) || o) + '</button>';
      }).join('') + '</div></div>';
    }
    var tipo = c.t === 'numero' ? 'text" inputmode="decimal' : 'text';
    return cab + '<input id="' + id + '" name="' + c.c + '" type="' + tipo + '" placeholder="' + esc(c.ph || '') + '"></div>';
  }
  function pintarSeg(cont, val) { $$('button', cont).forEach(function (b) { b.classList.toggle('on', b.dataset.v === val); }); }
  function alCambiar(e) {
    var t = e.target; if (!t.name) return;
    estado.datos[t.name] = t.value.trim() === '' ? '' : (e.type === 'change' ? CCV.normalizar(t.name, t.value) : t.value.trim());
    if (e.type === 'change') t.value = estado.datos[t.name];
    recalcular();
  }
  function volcarFormulario() {
    CCV.CAMPOS.forEach(function (c) {
      var v = estado.datos[c.c] || '';
      var seg = $('.seg[data-c="' + c.c + '"]');
      if (seg) pintarSeg(seg, v); else { var i = $('#f_' + c.c); if (i) i.value = v; }
    });
  }

  /* ---------- Recalcular todo ---------- */
  function recalcular() {
    var d = estado.datos;
    estado.res = CCV.evaluar(d);
    estado.avisos = CCV.validar(d);
    guardar('datos', d);
    // campos dependientes
    $$('.campo').forEach(function (el) {
      var c = el.dataset.c;
      var dep = (c === 'ROCA' && d.CLASEXC !== 'Clasificada') || (c === 'CAPAS' && d.ROD !== 'Flexible') || (c === 'DIAM' && d.ALC !== 'Sí') || (c === 'NT' && d.ROD === 'Afirmado');
      el.classList.toggle('inactivo', dep);
      var mal = estado.avisos.some(function (a) { return a.nivel === 'error' && a.campos.indexOf(c) >= 0; });
      var adv = estado.avisos.some(function (a) { return a.nivel === 'aviso' && a.campos.indexOf(c) >= 0; });
      el.classList.toggle('error', mal); el.classList.toggle('aviso', !mal && adv);
    });
    pintarResumen(); pintarCorte(); pintarValidacion(); pintarMatriz(); pintarTabla(); pintarEspec(); pintarEntrega();
  }

  function pintarResumen() {
    var r = estado.res, e = estado.avisos.filter(function (a) { return a.nivel === 'error'; }).length, w = estado.avisos.length - e;
    var porCap = {}; r.activadas.forEach(function (a) { porCap[a.cap] = (porCap[a.cap] || 0) + 1; });
    $('#resumen').innerHTML =
      '<div class="kpi"><b>' + r.activadas.length + '</b><span>actividades</span></div>' +
      '<div class="kpi"><b>' + r.articulos.length + '</b><span>artículos</span></div>' +
      '<div class="kpi ' + (e ? 'mal' : (w ? 'adv' : 'ok')) + '"><b>' + (e + w) + '</b><span>' + (e ? 'incoherencias' : 'avisos') + '</span></div>' +
      '<div class="caps">' + [2, 3, 4, 5, 6, 7, 8, 9].map(function (c) {
        return '<span class="cap ' + (porCap[c] ? 'on' : '') + '" title="Cap. ' + c + ' · ' + CCV.CAPITULOS[c] + '">' + c + '<i>' + (porCap[c] || 0) + '</i></span>';
      }).join('') + '</div>';
  }

  /* ---------- Corte transversal ---------- */
  var animando = null;
  function pintarCorte() {
    $('#corte').innerHTML = CCV.dibujarCorte(estado.datos, estado.res); vbActual = VB0.slice();
    $$('#corte .el').forEach(function (el) {
      el.addEventListener('click', function () {
        mostrarInfo(el.dataset.vis, el.dataset.etq);
        if (CCV.FICHAS[el.dataset.vis]) abrirZoom(el.dataset.vis, el.dataset.etq);
      });
    });
  }
  function mostrarInfo(vis, etq) {
    $$('#corte .el').forEach(function (el) { el.classList.toggle('sel', el.dataset.vis === vis); });
    var its = estado.res.activadas.filter(function (a) { return a.vis === vis; });
    var des = estado.res.descartadas.filter(function (a) { return a.vis === vis; });
    $('#info').innerHTML = '<strong>' + esc(etq || vis) + '</strong>' +
      (its.length ? '<ul>' + its.map(function (a) { return '<li><code>' + a.item + '</code> ' + esc(a.d) + ' <em>(' + a.u + ')</em> · Art. ' + a.art + '-22 <span class="regla">' + esc(a.regla) + '</span></li>'; }).join('') + '</ul>' : '') +
      (des.length ? '<div class="tenue">Descartados aquí: ' + des.map(function (a) { return a.item + ' (' + esc(a.razon) + ')'; }).join('; ') + '</div>' : '') +
      '<button class="btn mini" id="btnZoomInfo">🔍 Zoom técnico' + (CCV.FICHAS[vis] ? '' : ' (ficha básica)') + '</button>';
    $('#btnZoomInfo').addEventListener('click', function () { abrirZoom(vis, etq); });
  }

  /* ---------- Zoom técnico por componente ---------- */
  var VB0 = [0, 0, 1200, 520], vbActual = VB0.slice(), zoomTurno = 0, rafZoom = 0;
  /* Curva cubic-bezier(x1, y1, x2, y2) como en CSS: devuelve y(t) para t en [0, 1]. */
  function bezier(x1, y1, x2, y2) {
    function c(a1, a2, t) { return ((1 - 3 * a2 + 3 * a1) * t + (3 * a2 - 6 * a1)) * t * t + 3 * a1 * t; }
    function dc(a1, a2, t) { return 3 * (1 - 3 * a2 + 3 * a1) * t * t + 2 * (3 * a2 - 6 * a1) * t + 3 * a1; }
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 8; i++) { var e = c(x1, x2, t) - x, de = dc(x1, x2, t); if (Math.abs(e) < 1e-5 || !de) break; t -= e / de; }
      return c(y1, y2, Math.min(1, Math.max(0, t)));
    };
  }
  var EASE_ENTRA = bezier(.65, 0, .35, 1), EASE_SALE = bezier(.33, 1, .68, 1);
  function sinMovimiento() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function animarVB(svg, destino, ms, fin, curva) {
    cancelAnimationFrame(rafZoom);
    var ini = vbActual.slice(), t0 = performance.now(), ease = curva || EASE_ENTRA;
    if (sinMovimiento()) ms = 1;
    (function paso(t) {
      var k = Math.min(1, Math.max(0, (t - t0) / ms)), e = ease(k);
      vbActual = ini.map(function (v, i) { return v + (destino[i] - v) * e; });
      svg.setAttribute('viewBox', vbActual.join(' '));
      if (k < 1) rafZoom = requestAnimationFrame(paso); else if (fin) fin();
    })(t0);
  }
  /* Inmersión: 1) resalta el componente y atenúa el resto, 2) acerca la
   * cámara (viewBox) hacia su getBBox, 3) despliega la ficha técnica. */
  function abrirZoom(vis, etq) {
    var svg = $('#corte svg'), el = $('#corte .el[data-vis="' + vis + '"]');
    var f = CCV.FICHAS[vis] || CCV.fichaBasica(vis, etq, estado.datos, estado.res);
    var turno = ++zoomTurno;
    if (!svg || !el) { mostrarFicha(f); return; }
    var b = el.getBBox(), pad = 60, asp = 1200 / 520;
    var w = Math.max(b.width + 2 * pad, 280), h = Math.max(b.height + 2 * pad, w / asp);
    w = Math.max(w, h * asp);
    var dest = [b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2, w, h];
    $('#corte').classList.add('enfocando');
    $$('#corte .el').forEach(function (x) { var es = x.dataset.vis === vis; x.classList.toggle('apagado', !es); x.classList.toggle('foco', es); });
    var viejo = $('#corte .foco-marco'); if (viejo) viejo.remove();
    var ns = 'http://www.w3.org/2000/svg', m = document.createElementNS(ns, 'rect');
    m.setAttribute('class', 'foco-marco'); m.setAttribute('rx', 8);
    m.setAttribute('x', b.x - 8); m.setAttribute('y', b.y - 8); m.setAttribute('width', b.width + 16); m.setAttribute('height', b.height + 16);
    svg.appendChild(m);
    var espera = sinMovimiento() ? 0 : 160;
    setTimeout(function () {
      if (turno !== zoomTurno) return;
      animarVB(svg, dest, 820, function () {
        setTimeout(function () { if (turno === zoomTurno) mostrarFicha(f); }, sinMovimiento() ? 0 : 140);
      }, EASE_ENTRA);
    }, espera);
  }
  function cerrarZoom() {
    zoomTurno++;
    $('#zoom').hidden = true; document.body.classList.toggle('sin-scroll', false);
    var svg = $('#corte svg');
    $('#corte').classList.remove('enfocando');
    $$('#corte .el').forEach(function (x) { x.classList.remove('apagado', 'foco'); });
    var m = $('#corte .foco-marco'); if (m) m.remove();
    if (svg) animarVB(svg, VB0, 560, null, EASE_SALE);
  }
  /* Puntos inspeccionables del esquema (.z-hot con data-t, data-c, data-r). */
  function activarInspector() {
    var hots = $$('#zCuerpo .z-hot'), insp = $('#zInsp'), ley = $('#zLeyenda');
    if (!hots.length || !insp) { if (insp) insp.hidden = true; if (ley) ley.hidden = true; return; }
    var base = insp.innerHTML;
    function marcar(i) {
      hots.forEach(function (h, j) { h.classList.toggle('on', j === i); });
      $$('#zLeyenda button').forEach(function (bt, j) { bt.classList.toggle('on', j === i); bt.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      $('#zCuerpo .z-esquema').classList.toggle('inspeccion', i >= 0);
      if (i < 0) { insp.innerHTML = base; insp.classList.remove('lleno'); return; }
      var h = hots[i];
      insp.classList.add('lleno');
      insp.innerHTML = '<b>' + esc(h.getAttribute('data-t')) + '</b><span>' + esc(h.getAttribute('data-c') || '') + '</span>' +
        (h.getAttribute('data-r') ? '<code>' + esc(h.getAttribute('data-r')) + '</code>' : '');
    }
    ley.innerHTML = hots.map(function (h, i) { return '<button type="button" data-i="' + i + '" aria-pressed="false"><i>' + (i + 1) + '</i>' + esc(h.getAttribute('data-t')) + '</button>'; }).join('');
    hots.forEach(function (h, i) {
      h.setAttribute('tabindex', '0'); h.setAttribute('role', 'button'); h.setAttribute('aria-label', h.getAttribute('data-t'));
      h.addEventListener('mouseenter', function () { marcar(i); });
      h.addEventListener('focus', function () { marcar(i); });
      h.addEventListener('click', function () { marcar(i); });
    });
    $('#zCuerpo .z-esquema svg').addEventListener('mouseleave', function () { marcar(-1); });
    $$('#zLeyenda button').forEach(function (bt) { bt.addEventListener('click', function () { var i = +bt.dataset.i; marcar(bt.classList.contains('on') ? -1 : i); }); });
  }
  function mostrarFicha(f) {
    var d = estado.datos, r = estado.res;
    $('#zRuta').textContent = f.titulo;
    $('#zTitulo').textContent = f.titulo;
    $('#zResumen').textContent = f.resumen || '';
    $('#zArts').innerHTML = (f.articulos || []).map(function (a) { return '<span class="z-art" title="' + esc((CCV.ARTICULOS[a] || {}).t || '') + '">Art. ' + a + '-22</span>'; }).join('');
    var sec = [], claves = (typeof f.claves === 'function' ? f.claves(d, r) : f.claves) || [];
    if (f.esquema) sec.push(['zv', 'Vista ampliada', '<div class="z-esquema">' + f.esquema(d, r) + '</div>' +
      '<div class="z-insp" id="zInsp" aria-live="polite"><b>Inspección</b><span>Pasa el cursor, toca o recorre con Tab las capas y puntos del esquema para ver su criterio y su numeral.</span></div>' +
      '<div class="z-leyenda" id="zLeyenda"></div>' +
      '<p class="z-nota">Esquema ilustrativo, no a escala. ' + esc(f.notaEsquema || 'Cambia con los datos del caso.') + '</p>']);
    sec.push(['z1', '1 · Rol en el caso', (claves.length ? '<div class="z-claves">' + claves.map(function (c) { return '<div><b>' + esc(c.v) + '</b><span>' + esc(c.t) + '</span><code>' + esc(c.ref) + '</code></div>'; }).join('') + '</div>' : '') +
      '<div class="z-rol">' + f.rol(d, r).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' +
      (f.interacciones && f.interacciones.length ? '<div class="z-inter">' + f.interacciones.map(function (i) { return '<div><b>' + esc(i.con) + '</b><span>' + esc(i.txt) + '</span></div>'; }).join('') + '</div>' : '')]);
    if (f.tipos) {
      var t = f.tipos;
      sec.push(['z2', '2 · Clasificación', '<p>' + esc(t.intro) + '</p><div class="z-escala">' + t.filas.map(function (x) {
        var act = x.activa && x.activa(d);
        return '<div class="z-clase n' + x.nivel + (act ? ' activa' : '') + '"><div class="z-clase-cab"><b>' + esc(x.nombre) + '</b><span class="z-ref">' + esc(x.ref) + '</span></div><p>' + esc(x.criterio) + '</p><em>' + esc(x.uso) + '</em>' + (act ? ' <span class="z-pill">En este caso</span>' : '') + '</div>';
      }).join('') + '</div>' +
        (f.simulador === 'cbr' ? '<div class="z-sim"><h4>Simulador de capacidad de soporte</h4><label for="zCBR">CBR de la subrasante: <output id="zCBRv">4</output> %</label>' +
          '<input type="range" id="zCBR" min="0.5" max="20" step="0.5" value="4"><div class="z-reglas" id="zCBRr"></div>' +
          '<div class="z-cap">' + t.capacidad.map(function (c) { return '<div><b>' + esc(c.rango) + '</b> ' + esc(c.txt) + ' <span class="z-ref">' + esc(c.ref) + '</span></div>'; }).join('') + '</div></div>' : '')]);
    }
    sec.push(['z3', '3 · Materiales y soluciones', '<div class="z-sols">' + (f.soluciones || []).map(function (x) {
      var act = x.activa(d);
      return '<div class="z-sol' + (act ? ' activa' : '') + '"><div class="z-sol-cab"><b>' + esc(x.nombre) + '</b>' + (act ? '<span class="z-pill">En este caso</span>' : '') + '</div><p>' + esc(x.txt) + '</p><div class="z-pie"><code>' + esc(x.item) + '</code><span class="z-ref">' + esc(x.ref) + '</span></div></div>';
    }).join('') + '</div>']);
    if ((f.normas && f.normas.length) || (f.controles && f.controles.length)) {
      sec.push(['z4', '4 · Normativa y ensayos', (f.normas.length ? '<h4>Normas de ensayo citadas</h4><div class="tabla-env"><table class="tabla"><thead><tr><th>Norma</th><th>Qué mide</th><th>Dónde se cita</th></tr></thead><tbody>' +
        f.normas.map(function (n) { return '<tr><td><code>' + esc(n.cod) + '</code></td><td>' + esc(n.que) + '</td><td class="tenue">' + esc(n.ref) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
        (f.controles.length ? '<h4>Criterios de recibo</h4><div class="tabla-env"><table class="tabla"><thead><tr><th>Control</th><th>Criterio</th><th>Ref.</th></tr></thead><tbody>' +
          f.controles.map(function (n) { return '<tr><td><b>' + esc(n.que) + '</b></td><td>' + esc(n.criterio) + '</td><td class="tenue">' + esc(n.ref) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '')]);
    }
    if (f.verificar && f.verificar.length) sec.push(['zx', 'Pendiente de verificar', '<ul class="z-verif">' + f.verificar.map(function (v) { return '<li>' + esc(v) + '</li>'; }).join('') + '</ul>']);
    $('#zNav').innerHTML = sec.map(function (s) { return '<a href="#' + s[0] + '" data-ir="' + s[0] + '">' + s[1] + '</a>'; }).join('');
    $('#zCuerpo').innerHTML = sec.map(function (s) { return '<section id="' + s[0] + '" class="z-sec"><h3>' + s[1] + '</h3>' + s[2] + '</section>'; }).join('') +
      '<p class="z-fuente">Fuente: Especificaciones Generales de Construcción de Carreteras INVIAS 2022, numerales indicados en cada dato.' + (f.basica ? '' : ' Contenido contrastado con el PDF oficial.') + '</p>';
    $$('#zNav a').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var tg = document.getElementById(a.dataset.ir); if (tg) tg.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); });
    var cbr = $('#zCBR');
    if (cbr) {
      var upd = function () {
        var v = parseFloat(cbr.value); $('#zCBRv').textContent = v;
        $('#zCBRr').innerHTML = CCV.evaluarCBR(v).map(function (x) { return '<div class="z-r ' + x.nivel + '">' + esc(x.t) + ' <span class="z-ref">' + esc(x.ref) + '</span></div>'; }).join('');
      };
      cbr.addEventListener('input', upd); upd();
    }
    activarInspector();
    $('#zoom').hidden = false; document.body.classList.toggle('sin-scroll', true);
    $('.zoom-panel').scrollTop = 0; $('#zCerrar').focus();
  }

  function secuencia() {
    clearTimeout(animando);
    var els = $$('#corte .el');
    els.forEach(function (el) { el.classList.add('oculto'); });
    var pasos = CCV.SECUENCIA.filter(function (s) { return els.some(function (el) { return s.vis.indexOf(el.dataset.vis) >= 0; }); });
    var i = 0;
    (function sig() {
      if (i >= pasos.length) { $('#paso').textContent = 'Secuencia completa: ' + pasos.length + ' etapas.'; return; }
      var s = pasos[i++];
      els.filter(function (el) { return s.vis.indexOf(el.dataset.vis) >= 0; }).forEach(function (el) { el.classList.remove('oculto'); el.classList.add('entra'); });
      var its = estado.res.activadas.filter(function (a) { return s.vis.indexOf(a.vis) >= 0; }).map(function (a) { return a.item; });
      $('#paso').innerHTML = '<b>Etapa ' + i + ' de ' + pasos.length + ':</b> ' + esc(s.t) + ' <span class="tenue">' + its.join(', ') + '</span>';
      animando = setTimeout(sig, 1300);
    })();
  }

  function pintarValidacion() {
    var a = estado.avisos;
    $('#validacion').innerHTML = a.length ? '<h4>Validación de datos (R3)</h4><ul>' + a.map(function (x) {
      return '<li class="' + x.nivel + '"><span>' + (x.nivel === 'error' ? '⛔' : '⚠️') + '</span>' + esc(x.t) + '</li>';
    }).join('') + '</ul>' : '<div class="ok-msg">✓ Datos completos y coherentes.</div>';
  }

  /* ---------- Matriz ---------- */
  function pintarMatriz() {
    var f = estado.filtro;
    var filas = estado.res.matriz.filter(function (m) { return f === 'todas' || (f === 'si' ? m.ok : !m.ok); });
    $('#tMatriz').innerHTML = '<thead><tr><th>Regla</th><th>Cap.</th><th>Ítem</th><th>Descripción</th><th>Condiciones (todas deben cumplirse)</th><th>Resultado</th></tr></thead><tbody>' +
      filas.map(function (m) {
        return '<tr class="' + (m.ok ? 'si' : 'no') + '"><td><code>' + m.act.id + '</code></td><td>' + m.act.cap + '</td><td><code>' + m.act.item + '</code></td><td>' + esc(m.act.d.replace('{DIAM}', '___')) + '</td><td>' +
          m.trazas.map(function (t) { return '<span class="cond ' + (t.ok ? 'ok' : 'nok') + '" title="' + esc(t.txtCond) + '">' + (t.ok ? '✓ ' : '✗ ') + esc(t.ok ? t.txtOk : t.txtNo) + '</span>'; }).join('') +
          '<div class="formula">' + esc(CCV.textoCondicion(m.act)) + '</div></td><td><b>' + (m.ok ? 'Activada' : 'Descartada') + '</b></td></tr>';
      }).join('') + '</tbody>';
    // árbol por capítulo
    var html = '';
    for (var c = 2; c <= 9; c++) {
      var ms = estado.res.matriz.filter(function (m) { return m.act.cap === c; });
      html += '<div class="rama"><div class="rama-cab">Cap. ' + c + ' · ' + CCV.CAPITULOS[c] + '</div>' + ms.map(function (m) {
        return '<div class="hoja ' + (m.ok ? 'on' : '') + '"><span class="nodo">' + esc(CCV.textoCondicion(m.act)) + '</span><span class="flecha-t">→</span><code>' + m.act.item + '</code></div>';
      }).join('') + '</div>';
    }
    $('#arbol').innerHTML = html;
  }

  /* ---------- Tabla ---------- */
  function pintarTabla() {
    var r = estado.res;
    $('#tAct').innerHTML = '<thead><tr><th>N.º</th><th>Cap.</th><th>Art.</th><th>Ítem</th><th>Descripción</th><th>Unidad</th><th>Regla que la activó</th></tr></thead><tbody>' +
      (r.activadas.length ? r.activadas.map(function (a) {
        return '<tr><td>' + a.n + '</td><td>' + a.cap + '</td><td>' + a.art + '</td><td><code>' + a.item + '</code>' + (a.confirmar ? ' <span class="daga" title="Confirmar con especial cuidado en el texto 2022">†</span>' : '') + (a.dif ? ' <span class="dif" title="' + esc(a.dif) + '">≠ oficial</span>' : '') + '</td><td>' + esc(a.d) + '</td><td>' + a.u + '</td><td class="regla">' + esc(a.regla) + '</td></tr>';
      }).join('') : '<tr><td colspan="7" class="vacio">Complete el caso para ver las actividades.</td></tr>') + '</tbody>';
    $('#tDes').innerHTML = '<thead><tr><th>Cap.</th><th>Ítem</th><th>Descripción</th><th>Razón del descarte</th></tr></thead><tbody>' +
      r.descartadas.map(function (a) { return '<tr><td>' + a.cap + '</td><td><code>' + a.item + '</code></td><td>' + esc(a.d) + '</td><td>' + esc(a.razon) + '</td></tr>'; }).join('') + '</tbody>';
    var j = CCV.justificar(estado.datos, r);
    $('#justif').innerHTML = [2, 3, 4, 5, 6, 7, 8, 9].map(function (c) { return '<div><h4>Capítulo ' + c + ' · ' + CCV.CAPITULOS[c] + '</h4><p>' + esc(j[c].texto) + '</p></div>'; }).join('');
  }

  /* ---------- Especificaciones ---------- */
  function pintarEspec() {
    var r = estado.res, ix = estado.indice;
    var arts = Object.keys(CCV.ARTICULOS).map(Number);
    if (ix) arts = arts.concat(ix.det.orden.filter(function (a) { return arts.indexOf(a) < 0; })).sort(function (a, b) { return a - b; });
    $('#tEsp').innerHTML = '<thead><tr><th>Art.</th><th>Archivo de salida</th><th>¿Aplica al caso?</th><th>Páginas detectadas</th><th>Título leído del PDF</th><th>Verificación del ítem de pago</th></tr></thead><tbody>' +
      arts.filter(function (a) { return r.articulos.indexOf(a) >= 0 || (ix && ix.det.rangos[a]); }).map(function (a) {
        var aplica = r.articulos.indexOf(a) >= 0;
        var rg = ix && ix.det.rangos[a];
        var verif = '';
        if (aplica && ix) {
          verif = r.activadas.filter(function (x) { return x.art === a; }).map(function (x) {
            var v = CCV.verificarItem(ix.pagos[a], x.item);
            return '<div class="ver ' + v.estado + '" title="' + esc(v.texto || '') + '">' + (v.estado === 'encontrado' ? '✓' : '⚠') + ' <code>' + x.item + '</code> ' + esc(v.estado === 'encontrado' ? v.texto.slice(0, 90) : (v.estado === 'sin-texto' ? 'sin sección de pago legible' : 'no aparece en la sección de pago: revisar')) + '</div>';
          }).join('');
        }
        return '<tr class="' + (aplica ? 'si' : 'no') + '"><td><b>' + a + '-22</b>' + ((CCV.ARTICULOS[a] || {}).confirmar ? ' <span class="daga" title="Título por confirmar con el PDF oficial">?</span>' : '') + '</td><td><code class="arch">' + esc(CCV.nombreArchivoArticulo(a)) + '</code></td><td>' + (aplica ? '<b>Sí</b>' : 'No') + '</td><td>' +
          (rg ? (ix.tipo === 'varios' ? 'archivo propio (' + (rg[1] + 1) + ' pág.)' : (rg[0] + 1) + ' a ' + (rg[1] + 1) + ' <span class="tenue">(' + (rg[1] - rg[0] + 1) + ' pág.)</span>') : (ix ? '<span class="mal">no encontrado</span>' : '—')) +
          '</td><td class="tenue">' + esc(ix && ix.det.titulos[a] || '') + '</td><td>' + verif + '</td></tr>';
      }).join('') + '</tbody>';
  }

  function cargarPDF(files) {
    if (!files.length) return;
    var prog = $('#progPDF'), barra = $('.prog-barra span', prog), txt = $('small', prog);
    prog.hidden = false; estado.indice = null; estado.extraccion = null;
    var t0 = performance.now();
    var unico = files.length === 1 && /\.pdf$/i.test(files[0].name);
    $('#estadoPDF').innerHTML = 'Leyendo ' + esc(files.length === 1 ? files[0].name : files.length + ' archivos') + '…';
    var p = unico ? CCV.indexarPDF(files[0], avance) : CCV.indexarVarios(files, avance);
    function avance(i, n) { barra.style.width = (100 * i / n).toFixed(1) + '%'; txt.textContent = (unico ? 'Página ' : 'Archivo ') + i + ' de ' + n; }
    p.then(function (ix) {
      estado.indice = ix;
      var faltan = estado.res.articulos.filter(function (a) { return !ix.det.rangos[a]; });
      var seg = ((performance.now() - t0) / 1000).toFixed(1);
      $('#estadoPDF').innerHTML = '<div class="' + (faltan.length ? 'adv' : 'ok-msg') + '">' + (ix.tipo === 'unico' ? ix.paginas + ' páginas leídas' : ix.paginas + ' PDF leídos') + ' en ' + seg + ' s · ' + ix.det.orden.length + ' artículos ubicados ' + (ix.det.metodo === 'folio' ? 'por el encabezado «Art. XXX» y el folio «XXX - n» de cada página' : 'por su encabezado «Artículo XXX – 22»') + '.' + (ix.det.avisos && ix.det.avisos.length ? '<br><small>' + ix.det.avisos.map(esc).join('<br>') + '</small>' : '') +
        (faltan.length ? '<br>No se encontraron: ' + faltan.join(', ') + '.' : ' Todos los artículos del caso están disponibles.') +
        (ix.sinTexto > ix.paginas * 0.5 ? '<br>⚠ La mayoría de las páginas no tienen texto (¿PDF escaneado?). La búsqueda de encabezados no funcionará.' : '') + '</div>';
      pintarEspec(); pintarEntrega();
    }).catch(function (e) {
      console.error(e);
      $('#estadoPDF').innerHTML = '<div class="mal">No se pudo leer el archivo: ' + esc(e.message || e) + '</div>';
    }).then(function () { setTimeout(function () { prog.hidden = true; }, 600); });
  }

  /* ---------- Entregables ---------- */
  function meta() {
    var g = $('#mGrupo').value.trim() || 'X', c = $('#mCaso').value.trim() || 'Y';
    var limpio = function (s) { return CCV.sinTildes(s).replace(/[^A-Za-z0-9-]+/g, '_').replace(/^_|_$/g, ''); };
    return { grupo: g, caso: c, integrantes: $('#mInt').value.trim(), carpeta: 'Grupo_' + limpio(g) + '_Caso_' + limpio(c), fecha: new Date() };
  }
  function pintarEntrega() {
    var m = meta(), r = estado.res;
    $('#mCarpeta').textContent = m.carpeta;
    var errores = estado.avisos.filter(function (a) { return a.nivel === 'error'; }).length;
    var faltan = estado.indice ? r.articulos.filter(function (a) { return !estado.indice.det.rangos[a]; }) : r.articulos;
    var items = [
      [r.activadas.length > 0, r.activadas.length + ' actividades identificadas'],
      [errores === 0, errores ? errores + ' incoherencias en los datos (se reportan en el informe)' : 'Datos validados sin incoherencias'],
      [!!estado.indice, estado.indice ? 'PDF oficial cargado: ' + estado.indice.nombre : 'Falta cargar el PDF oficial (pestaña 4)'],
      [estado.indice && !faltan.length, estado.indice ? (faltan.length ? 'Artículos sin ubicar: ' + faltan.join(', ') : 'Los ' + r.articulos.length + ' artículos están ubicados') : r.articulos.length + ' artículos por extraer']
    ];
    $('#check').innerHTML = items.map(function (i) { return '<li class="' + (i[0] ? 'ok' : 'pend') + '">' + (i[0] ? '✓' : '○') + ' ' + esc(i[1]) + '</li>'; }).join('');
    $('#estructura').textContent = m.carpeta + '/\n├── datos_entrada_' + m.carpeta + '.csv\n├── tabla/\n│   ├── Tabla_actividades_' + m.carpeta + '.xlsx\n│   └── Tabla_actividades_' + m.carpeta + '.csv\n├── especificaciones/\n' +
      r.articulos.map(function (a, i) { return '│   ' + (i === r.articulos.length - 1 ? '└── ' : '├── ') + CCV.nombreArchivoArticulo(a); }).join('\n') +
      '\n└── informe/\n    └── Informe_' + m.carpeta + '.pdf';
    guardar('meta', { g: $('#mGrupo').value, c: $('#mCaso').value, i: $('#mInt').value });
    var qs = '?g=' + encodeURIComponent(m.grupo) + '&c=' + encodeURIComponent(m.caso) + '&i=' + encodeURIComponent(m.integrantes);
    $('#lnkManual').href = 'docs/manual.html' + qs; $('#lnkDecl').href = 'docs/declaracion_ia.html' + qs;
  }
  function descargar(nombre, datos, tipo) {
    var blob = datos instanceof Blob ? datos : new Blob([datos], { type: tipo || 'application/octet-stream' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function verificacion() {
    var ix = estado.indice; if (!ix) return null;
    return estado.res.activadas.map(function (x) { var v = CCV.verificarItem(ix.pagos[x.art], x.item); return { item: x.item, estado: v.estado }; });
  }
  function generarZip() {
    var m = meta(), est = $('#estadoZip'), t0 = performance.now();
    if (!estado.res.activadas.length) { est.innerHTML = '<div class="mal">No hay actividades: complete el caso.</div>'; return; }
    var paso = Promise.resolve(null);
    if (estado.indice) {
      paso = CCV.extraerArticulos(estado.indice, estado.res.articulos, function (i, n) { est.textContent = 'Extrayendo artículo ' + i + ' de ' + n + '…'; })
        .then(function (x) { x.tipo = estado.indice.tipo; x.fuente = estado.indice.nombre; x.verif = verificacion(); return x; });
    }
    est.textContent = 'Preparando…';
    paso.then(function (ext) {
      estado.extraccion = ext;
      est.textContent = 'Generando tabla, informe y carpeta…';
      return CCV.armarZip(estado.datos, estado.res, m, ext, estado.avisos).then(function (blob) {
        descargar(m.carpeta + '.zip', blob);
        var seg = ((performance.now() - t0) / 1000).toFixed(1);
        est.innerHTML = '<div class="ok-msg">✓ ' + esc(m.carpeta) + '.zip generado en ' + seg + ' s' + (ext ? ' con ' + ext.archivos.length + ' PDF de artículos' + (ext.faltantes.length ? ' (faltaron: ' + ext.faltantes.join(', ') + ')' : '') : ' <b>sin PDF de artículos</b> (cargue el PDF oficial en la pestaña 4)') + '.</div>';
      });
    }).catch(function (e) { console.error(e); est.innerHTML = '<div class="mal">Error: ' + esc(e.message || e) + '</div>'; });
  }

  /* ---------- Arranque ---------- */
  function cargarTextoCSV(txt) {
    var r = CCV.leerCSV(txt);
    estado.datos = r.datos; volcarFormulario(); recalcular();
    if (r.desconocidos.length) alertaSuave('Campos no reconocidos en el CSV: ' + r.desconocidos.join(', '));
  }
  function alertaSuave(t) { var v = $('#validacion'); v.insertAdjacentHTML('afterbegin', '<div class="adv">' + esc(t) + '</div>'); }
  function leerArchivoTexto(file) {
    return file.arrayBuffer().then(function (b) {
      try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    construirFormulario();
    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.tab').forEach(function (x) { x.classList.toggle('activo', x === b); });
        $$('.panel').forEach(function (p) { p.classList.toggle('activo', p.id === 'p-' + b.dataset.tab); });
      });
    });
    $('#inCSV').addEventListener('change', function (e) { var f = e.target.files[0]; if (f) leerArchivoTexto(f).then(cargarTextoCSV); e.target.value = ''; });
    $('#btnEjemplo').addEventListener('click', function () { cargarTextoCSV(CCV.EJEMPLO_B); $('#mCaso').value = 'Ejemplo'; pintarEntrega(); });
    $('#btnLimpiar').addEventListener('click', function () { estado.datos = {}; volcarFormulario(); recalcular(); });
    $('#btnSecuencia').addEventListener('click', secuencia);
    $('#zoom').addEventListener('click', function (e) { if (e.target.closest('[data-cerrar]')) cerrarZoom(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#zoom').hidden) cerrarZoom(); });
    $('#btnTodo').addEventListener('click', function () { clearTimeout(animando); $('#paso').textContent = ''; $$('#corte .el').forEach(function (el) { el.classList.remove('oculto'); }); });
    $$('#filtrosMatriz .chip').forEach(function (c) {
      c.addEventListener('click', function () { estado.filtro = c.dataset.f; $$('#filtrosMatriz .chip').forEach(function (x) { x.classList.toggle('activo', x === c); }); pintarMatriz(); });
    });
    $('#btnCSV').addEventListener('click', function () { descargar('Tabla_actividades_' + meta().carpeta + '.csv', CCV.tablaCSV(estado.res), 'text/csv;charset=utf-8'); });
    $('#btnXLSX').addEventListener('click', function () { descargar('Tabla_actividades_' + meta().carpeta + '.xlsx', CCV.tablaXLSX(estado.datos, estado.res, meta())); });
    $('#inPDF').addEventListener('change', function (e) { cargarPDF(Array.prototype.slice.call(e.target.files)); e.target.value = ''; });
    ['#mGrupo', '#mCaso', '#mInt'].forEach(function (s) { $(s).addEventListener('input', pintarEntrega); });
    $('#btnZip').addEventListener('click', generarZip);
    $('#btnInforme').addEventListener('click', function () {
      var m = meta();
      descargar('Informe_' + m.carpeta + '.pdf', CCV.informePDF(estado.datos, estado.res, m, estado.extraccion, estado.avisos), 'application/pdf');
    });
    var mt = leer('meta'); if (mt) { $('#mGrupo').value = mt.g || ''; $('#mCaso').value = mt.c || ''; $('#mInt').value = mt.i || ''; }
    var d = leer('datos');
    if (d && Object.keys(d).length) { estado.datos = d; volcarFormulario(); recalcular(); }
    else cargarTextoCSV(CCV.EJEMPLO_B);
  });
})(window.CCV);
