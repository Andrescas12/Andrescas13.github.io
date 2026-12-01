/* =====================================================================
 * CORTE TRANSVERSAL INTERACTIVO
 * Dibuja la sección de la vía con solo los elementos que activan las
 * reglas. Cada elemento lleva data-vis (y data-etq) para enlazarlo con
 * sus ítems y con su ficha técnica (js/fichas.js).
 *
 * Todo el arte es SVG generado aquí: sin imágenes ni recursos externos.
 * Geometría ilustrativa, no a escala: las inclinaciones de talud y las
 * pendientes del terreno solo cambian con P04 para dar contexto visual;
 * las reales las fija el diseño geotécnico y geométrico del proyecto.
 * ===================================================================== */
(function (CCV) {
  'use strict';

  /* Pendiente transversal ilustrativa del terreno según P04 (solo dibujo). */
  var PEND = { Plano: 0.04, Ondulado: 0.14, 'Montañoso': 0.28, Escarpado: 0.45 };
  /* Inclinación ilustrativa de taludes (H por cada 1 V), solo dibujo. */
  var TALUD = { corte: 0.75, relleno: 1.5 };

  function g(vis, contenido, etiqueta) {
    return '<g class="el" data-vis="' + vis + '"' + (etiqueta ? ' data-etq="' + etiqueta + '"' : '') + '>' + contenido + '</g>';
  }
  function n1(v) { return String(Math.round(v * 100) / 100).replace('.', ','); }
  function arbol(x, y, s, extra) {
    s = s || 1;
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"' + (extra || '') + '>' +
      '<ellipse cx="2" cy="1" rx="16" ry="3" fill="#000" opacity=".12"/>' +
      '<path d="M-2.5 0 L-1.8 -24 L1.8 -24 L2.5 0 Z" fill="#6b4a2b"/>' +
      '<circle cx="0" cy="-32" r="14" fill="url(#cHoja)"/><circle cx="-9" cy="-25" r="9.5" fill="url(#cHoja)"/><circle cx="9" cy="-26" r="9.5" fill="url(#cHoja)"/>' +
      '<circle cx="-4" cy="-37" r="5" fill="#fff" opacity=".12"/></g>';
  }
  function pasto(x, y) {
    return '<path d="M' + x + ' ' + y + ' l-3 -9 M' + (x + 3) + ' ' + y + ' l0 -11 M' + (x + 6) + ' ' + y + ' l3 -8" stroke="#5f9e45" stroke-width="1.6" stroke-linecap="round" fill="none"/>';
  }
  /* Árbol de copa cónica, para dar variedad al bosque. */
  function conifera(x, y, s, extra) {
    s = s || 1;
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"' + (extra || '') + '>' +
      '<ellipse cx="2" cy="1" rx="13" ry="3" fill="#000" opacity=".12"/>' +
      '<rect x="-2" y="-12" width="4" height="12" fill="#5a3d22"/>' +
      '<path d="M0 -62 L14 -30 L7 -30 L17 -12 L-17 -12 L-7 -30 L-14 -30 Z" fill="#1f5a2b"/>' +
      '<path d="M0 -62 L6 -48 L-2 -40 Z" fill="#fff" opacity=".1"/></g>';
  }
  /* Arbusto bajo (cobertura mixta o no boscosa). */
  function arbusto(x, y, s) {
    s = s || 1;
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><ellipse cx="0" cy="-5" rx="11" ry="7" fill="#4f8f3c"/><ellipse cx="-6" cy="-3" rx="6" ry="4.5" fill="#3f7a30"/><ellipse cx="6" cy="-4" rx="6" ry="5" fill="#5da046"/></g>';
  }
  /* Tocón: árbol ya talado dentro del corredor (desmonte). */
  function tocon(x, y) {
    return '<g transform="translate(' + x + ',' + y + ')"><path d="M-4 0 L-3.4 -7 L3.4 -7 L4 0 Z" fill="#7a5530"/><ellipse cx="0" cy="-7" rx="3.4" ry="1.4" fill="#c79a62"/></g>';
  }

  /* ---------- Rótulos sin traslapes ----------
   * Cada rótulo propone posiciones cerca de su elemento. Se usa la primera
   * que no choca con otro rótulo ni con las zonas ocupadas por el dibujo
   * (obstáculos). Si el rótulo queda separado del elemento, una línea guía
   * punteada lo une a él, para que se sepa a qué parte corresponde. */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function anchoTxt(t, cls) {
    var k = /cota-t/.test(cls) ? 6.4 : /mini/.test(cls) ? 6 : /capa/.test(cls) ? 6.7 : 7.2;
    return String(t).length * k;
  }
  function caja(x, y, w, alto, anc) {
    var x1 = anc === 'middle' ? x - w / 2 : anc === 'end' ? x - w : x;
    return { x1: x1 - 3, y1: y - 12, x2: x1 + w + 3, y2: y + alto };
  }
  function choca(a, b) { return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1; }
  function solape(a, b) { return choca(a, b) ? (Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)) * (Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1)) : 0; }
  function Rotulador(W, H) {
    var obs = [], labs = [];
    var R = {
      obs: function (x1, y1, x2, y2) { obs.push({ x1: Math.min(x1, x2), y1: Math.min(y1, y2), x2: Math.max(x1, x2), y2: Math.max(y1, y2) }); },
      /* Una línea del dibujo (talud, terreno) se guarda como cajas pequeñas a lo largo de ella. */
      linea: function (pts, r) {
        r = r || 4;
        for (var i = 1; i < pts.length; i++) {
          var a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)) / 8));
          for (var k = 0; k <= n; k++) { var x = a.x + (b.x - a.x) * k / n, y = a.y + (b.y - a.y) * k / n; obs.push({ x1: x - r, y1: y - r, x2: x + r, y2: y + r }); }
        }
      },
      /* Texto fijo que no se mueve pero que los demás rótulos deben esquivar. */
      fijo: function (x, y, t, cls, anc) { R.obs.apply(null, (function (c) { return [c.x1, c.y1, c.x2, c.y2]; })(caja(x, y, anchoTxt(t, cls), 4, anc || 'start'))); },
      /* o = { vis, etq, ax, ay, t, cls, sub, pos: [[x, y, anchor], ...] } */
      add: function (o) { labs.push(o); },
      dibujar: function () {
        var puestos = [], html = '';
        labs.forEach(function (o) {
          var cls = o.cls || 'etq', w = Math.max(anchoTxt(o.t, cls), o.sub ? anchoTxt(o.sub, 'etq mini') : 0), alto = o.sub ? 18 : 4;
          var cands = (o.pos || []).slice(), ax = o.ax, ay = o.ay;
          [16, 30, 46, 64, 86, 112, 140].forEach(function (dd) {
            var e = dd * 0.72;
            cands.push([ax + dd, ay + 4, 'start'], [ax - dd, ay + 4, 'end'], [ax, ay - dd, 'middle'], [ax, ay + dd + 10, 'middle'],
              [ax + e, ay - e, 'start'], [ax - e, ay - e, 'end'], [ax + e, ay + e + 10, 'start'], [ax - e, ay + e + 10, 'end']);
          });
          var mejor = null, mejorS = Infinity;
          for (var i = 0; i < cands.length; i++) {
            var c = cands[i], bx = caja(c[0], c[1], w, alto, c[2]);
            var fuera = bx.x1 < 4 || bx.x2 > W - 4 || bx.y1 < 4 || bx.y2 > H - 22;
            var s = fuera ? 1e9 : 0;
            if (!fuera) { obs.concat(puestos).forEach(function (q) { s += solape(bx, q); }); }
            if (s < mejorS) { mejorS = s; mejor = { c: c, b: bx }; }
            if (s === 0) break;
          }
          puestos.push(mejor.b);
          var c0 = mejor.c, b0 = mejor.b;
          // guía desde el elemento hasta el borde más cercano del rótulo
          var gx = Math.max(b0.x1, Math.min(ax, b0.x2)), gy = Math.max(b0.y1, Math.min(ay, b0.y2));
          var lejos = Math.abs(gx - ax) + Math.abs(gy - ay) > 12;
          var s2 = (lejos && !o.sinGuia ? '<path d="M' + ax + ' ' + ay + ' L' + gx + ' ' + gy + '" class="guia"/><circle cx="' + ax + '" cy="' + ay + '" r="2.2" class="guia-p"/>' : '') +
            '<text x="' + c0[0] + '" y="' + c0[1] + '" text-anchor="' + c0[2] + '" class="' + cls + '">' + esc(o.t) + '</text>' +
            (o.sub ? '<text x="' + c0[0] + '" y="' + (c0[1] + 14) + '" text-anchor="' + c0[2] + '" class="etq mini">' + esc(o.sub) + '</text>' : '');
          html += o.vis ? g(o.vis, s2, o.etq) : '<g class="fondo deco">' + s2 + '</g>';
        });
        return html;
      }
    };
    return R;
  }
  /* Línea de cota con flechas en ambos extremos y texto centrado. */
  function cota(x1, y1, x2, y2, txt, lado) {
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, vert = Math.abs(x1 - x2) < 1;
    return '<path d="M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + '" class="cota"/>' +
      (txt ? '<text x="' + (vert ? mx + (lado || 6) : mx) + '" y="' + (vert ? my + 4 : my - 6) + '" text-anchor="' + (vert ? (lado < 0 ? 'end' : 'start') : 'middle') + '" class="cota-t">' + txt + '</text>' : '');
  }

  /* Patrones y efectos de luz. IDs con prefijo "c" para no chocar con los
   * de los esquemas del zoom (prefijo "z"). */
  function defs() {
    return '<defs>' +
      // cielo con profundidad, halo de sol y luz direccional
      '<linearGradient id="cCielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--c-cielo-a)"/><stop offset=".55" stop-color="var(--c-cielo-b)"/><stop offset="1" stop-color="var(--c-horizonte)"/></linearGradient>' +
      '<radialGradient id="cSol" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="var(--c-sol)" stop-opacity=".95"/><stop offset=".25" stop-color="var(--c-sol)" stop-opacity=".55"/><stop offset="1" stop-color="var(--c-sol)" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="cLuz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>' +
      '<linearGradient id="cLuzLat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>' +
      '<linearGradient id="cProf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>' +
      '<linearGradient id="cAgua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc4f0"/><stop offset="1" stop-color="#2d7fb8"/></linearGradient>' +
      '<radialGradient id="cHoja" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#55a55e"/><stop offset="1" stop-color="#22622d"/></radialGradient>' +
      '<filter id="cSombra" x="-10%" y="-20%" width="120%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="4"/><feOffset dy="4"/><feComponentTransfer><feFuncA type="linear" slope=".35"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '<filter id="cDifuso" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>' +
      // suelo natural: trama de partículas y lentes
      '<pattern id="cSuelo" width="22" height="18" patternUnits="userSpaceOnUse"><rect width="22" height="18" fill="#c4a378"/><circle cx="3" cy="4" r="1.1" fill="#9c7a50"/><circle cx="14" cy="11" r="1.4" fill="#a6845a"/><circle cx="19" cy="3" r=".8" fill="#8e6d45"/><path d="M5 14 h6 M15 6 h4" stroke="#a88660" stroke-width=".9" stroke-linecap="round"/><circle cx="9" cy="8" r=".6" fill="#e3caa3"/></pattern>' +
      // relleno compactado en tongadas con trama inclinada
      '<pattern id="cRelleno" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="12" height="12" fill="#d6bc91"/><line x1="0" y1="0" x2="0" y2="12" stroke="#b6976a" stroke-width="1.6"/><circle cx="7" cy="6" r=".9" fill="#a98a5e"/></pattern>' +
      '<pattern id="cTongada" width="40" height="14" patternUnits="userSpaceOnUse"><line x1="0" y1="13.5" x2="40" y2="13.5" stroke="#8c6b43" stroke-width=".7" stroke-dasharray="6 3" opacity=".7"/></pattern>' +
      // roca fracturada
      '<pattern id="cRoca" width="46" height="30" patternUnits="userSpaceOnUse"><rect width="46" height="30" fill="#8a8783"/><path d="M0 12 L10 6 L22 13 L34 5 L46 11 M8 30 L14 20 L22 13 M30 30 L34 19 L34 5 M40 0 L38 8" stroke="#5f5c58" stroke-width="1.2" fill="none"/><path d="M2 11 L10 7 L20 12" stroke="#b3b0ab" stroke-width=".8" fill="none"/><path d="M24 12 L33 6" stroke="#b3b0ab" stroke-width=".8"/></pattern>' +
      // capas granulares: gradación con partículas de varios tamaños
      '<pattern id="cAfirmado" width="16" height="12" patternUnits="userSpaceOnUse"><rect width="16" height="12" fill="#b38c5a"/><circle cx="3" cy="3" r="1.6" fill="#8f6c40"/><circle cx="11" cy="8" r="2.1" fill="#9b7748"/><circle cx="8" cy="2" r=".8" fill="#d8b98a"/><circle cx="14" cy="2" r="1" fill="#7f6038"/></pattern>' +
      '<pattern id="cSubbase" width="18" height="12" patternUnits="userSpaceOnUse"><rect width="18" height="12" fill="#cdb68d"/><circle cx="3" cy="4" r="2.2" fill="#ad966d"/><circle cx="11" cy="8" r="2.6" fill="#b8a179"/><circle cx="15" cy="3" r="1.1" fill="#9a845c"/><circle cx="7" cy="10" r=".9" fill="#9a845c"/><circle cx="8" cy="3" r=".6" fill="#efe2c6"/></pattern>' +
      '<pattern id="cBase" width="16" height="12" patternUnits="userSpaceOnUse"><rect width="16" height="12" fill="#a9987b"/><path d="M2 2 l3 -1 l2 3 l-3 2 z M9 6 l4 -1 l1 3 l-4 2 z M3 9 l2 0 l1 2 l-3 0 z" fill="#867659"/><path d="M12 1 l2 1 l-1 2 z M6 6 l1 1 l-1 1 z" fill="#cfc2a6"/></pattern>' +
      // mezclas asfálticas: matriz oscura con árido fino visible
      '<pattern id="cAsf19" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#2a2a2b"/><circle cx="2" cy="2" r=".8" fill="#6d6d6d"/><circle cx="6" cy="5" r="1" fill="#565656"/><circle cx="4" cy="8" r=".5" fill="#8b8b8b"/><circle cx="8" cy="1" r=".4" fill="#9a9a9a"/></pattern>' +
      '<pattern id="cAsf25" width="12" height="10" patternUnits="userSpaceOnUse"><rect width="12" height="10" fill="#3a3938"/><circle cx="3" cy="3" r="1.5" fill="#666"/><circle cx="9" cy="7" r="1.8" fill="#5a5a5a"/><circle cx="7" cy="2" r=".6" fill="#909090"/><circle cx="2" cy="8" r=".7" fill="#7b7b7b"/></pattern>' +
      '<pattern id="cTS" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="8" height="6" fill="#3a3530"/><circle cx="2" cy="2" r="1.3" fill="#7b7166"/><circle cx="6" cy="3" r="1.2" fill="#6b6258"/></pattern>' +
      // concreto hidráulico: pasta clara, árido y burbujas
      '<pattern id="cConcreto" width="16" height="14" patternUnits="userSpaceOnUse"><rect width="16" height="14" fill="#c4c8cc"/><path d="M3 3 l2 -1 l1 2 z M11 9 l3 -1 l0 3 z" fill="#9ea3a8"/><circle cx="12" cy="3" r=".9" fill="#a9aeb3"/><circle cx="5" cy="10" r=".7" fill="#e9ecee"/><circle cx="8" cy="6" r=".5" fill="#8b9096"/></pattern>' +
      // subrasante tratada
      '<pattern id="cMejor" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#a07e55"/><path d="M0 14 L14 0" stroke="#86663f" stroke-width="1.4"/><circle cx="4" cy="4" r="1.6" fill="#8f8a7e"/><circle cx="10" cy="10" r="1.2" fill="#8f8a7e"/></pattern>' +
      '<pattern id="cCem" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#9ca2a8"/><circle cx="2" cy="3" r="1" fill="#6f757b"/><circle cx="7" cy="7" r="1" fill="#6f757b"/><circle cx="7" cy="2" r=".5" fill="#d7dade"/></pattern>' +
      '<pattern id="cMalla" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#c4a378"/><path d="M0 5 H10 M5 0 V10" stroke="#1f6fb2" stroke-width="1.4"/><circle cx="5" cy="5" r="1.4" fill="#1f6fb2"/></pattern>' +
      // material drenante (gravas limpias de un solo tamaño)
      '<pattern id="cGrava" width="10" height="9" patternUnits="userSpaceOnUse"><rect width="10" height="9" fill="#5f6266"/><ellipse cx="3" cy="3" rx="2.6" ry="2.1" fill="#c9c4b8"/><ellipse cx="8" cy="7" rx="2.4" ry="2" fill="#b3ad9f"/><ellipse cx="8.5" cy="1.5" rx="1.4" ry="1.1" fill="#d8d3c7"/><ellipse cx="2.5" cy="8" rx="1.6" ry="1.2" fill="#a8a294"/></pattern>' +
      '<marker id="cFl" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" fill="#4b5563"/></marker>' +
      '</defs>';
  }

  CCV.dibujarCorte = function (d, r) {
    var on = {};
    r.activadas.forEach(function (a) { on[a.vis] = true; });
    var W = 1200, H = 520;
    var s = PEND[d.P04] != null ? PEND[d.P04] : 0.1;
    var corte = d.CORTE === 'Sí', terr = d.TERR === 'Sí';
    var ys = 300;                 // nivel de subrasante
    var xL = 440, xR = 760;       // bordes de la corona
    var rod = d.ROD;

    // --- espesores visuales ---
    var capas = [];
    if (rod === 'Afirmado') capas.push({ vis: 'afirmado', h: 30, f: 'url(#cAfirmado)', n: 'Afirmado' });
    else if (rod) {
      capas.push({ vis: 'subbase', h: 28, f: 'url(#cSubbase)', n: 'Subbase granular' });
      if (rod !== 'Rígido') capas.push({ vis: 'base', h: 24, f: 'url(#cBase)', n: 'Base granular' });
      if (rod === 'Flexible' && d.CAPAS === '2') capas.push({ vis: 'mdc25', h: 13, f: 'url(#cAsf25)', n: 'MDC-25 · capa intermedia' });
      if (rod === 'Flexible') capas.push({ vis: 'mdc19', h: 11, f: 'url(#cAsf19)', n: 'MDC-19 · rodadura' });
      if (rod === 'TS') capas.push({ vis: 'ts', h: 6, f: 'url(#cTS)', n: 'Tratamiento superficial' });
      if (rod === 'Rígido') capas.push({ vis: 'losa', h: 32, f: 'url(#cConcreto)', n: 'Losa de concreto hidráulico' });
    }

    // --- terreno natural ---
    var yNatL = corte ? ys - 120 - s * 160 : ys + 6;
    var yNatR = terr ? ys + 95 + s * 60 : ys + 6;
    var out = [];
    var R = Rotulador(W, H);
    out.push(defs());

    // --- fondo: cielo, sol, nubes y cerros lejanos ---
    out.push('<g class="fondo">' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#cCielo)"/>' +
      '<circle cx="1135" cy="40" r="110" fill="url(#cSol)"/><circle cx="1135" cy="40" r="15" fill="var(--c-sol)" opacity=".95"/>' +
      '<g fill="var(--c-nube)" opacity=".8" filter="url(#cDifuso)"><ellipse cx="300" cy="62" rx="70" ry="12"/><ellipse cx="350" cy="54" rx="40" ry="12"/><ellipse cx="700" cy="44" rx="56" ry="9"/></g>' +
      '<path d="M0 ' + (170 + 40 * (1 - s)) + ' C140 ' + (120 + 40 * (1 - s)) + ' 260 ' + (150 + 30 * (1 - s)) + ' 380 ' + (140 + 40 * (1 - s)) + ' S620 ' + (110 + 50 * (1 - s)) + ' 760 ' + (150 + 40 * (1 - s)) + ' S1040 ' + (120 + 40 * (1 - s)) + ' 1200 ' + (160 + 30 * (1 - s)) + ' V' + H + ' H0 Z" fill="var(--c-cerro2)" opacity=".7"/>' +
      '<path d="M0 ' + (215 + 30 * (1 - s)) + ' C180 ' + (180 + 30 * (1 - s)) + ' 330 ' + (210 + 20 * (1 - s)) + ' 520 ' + (195 + 30 * (1 - s)) + ' S880 ' + (175 + 30 * (1 - s)) + ' 1200 ' + (205 + 20 * (1 - s)) + ' V' + H + ' H0 Z" fill="var(--c-cerro1)" opacity=".75"/>' +
      '</g>');

    // perfil de terreno natural (antes de la obra)
    var cxL = xL - 30;                          // pie del corte (después de cuneta)
    var yb = ys + 6;                            // fondo de la explanación
    var topCut = corte ? { x: cxL - (ys - yNatL) * TALUD.corte, y: yNatL } : { x: cxL - 40, y: yb };
    var pieFill = terr ? { x: xR + 20 + (yNatR - yb) * TALUD.relleno, y: yNatR } : { x: xR + 60, y: yb };
    var nat = [{ x: 0, y: yNatL - 30 * s }, topCut, { x: 600, y: (yNatL + yNatR) / 2 }, pieFill, { x: W, y: yNatR + 20 * s }];
    var natPath = 'M' + nat.map(function (q) { return q.x + ' ' + q.y; }).join(' L');
    // cota del terreno natural en x (interpolada sobre el perfil)
    function yNat(x) {
      for (var i = 1; i < nat.length; i++) if (x <= nat[i].x) { var a0 = nat[i - 1], b0 = nat[i]; return a0.y + (b0.y - a0.y) * (x - a0.x) / ((b0.x - a0.x) || 1); }
      return nat[nat.length - 1].y;
    }
    // primer cruce del terreno natural con el fondo de la explanación, a la derecha del pie del corte
    var xInt = pieFill.x;
    for (var k = 1; k < nat.length; k++) {
      var a = nat[k - 1], b = nat[k];
      if (b.x <= cxL) continue;
      if (a.y <= yb && b.y > yb) { var xi = a.x + (yb - a.y) / (b.y - a.y) * (b.x - a.x); xInt = Math.max(xi, cxL); break; }
    }
    var trasInt = nat.filter(function (q) { return q.x > xInt; });
    var suelo = 'M0 ' + nat[0].y + ' L' + topCut.x + ' ' + topCut.y + ' L' + cxL + ' ' + yb + ' L' + Math.max(xInt, terr ? cxL : xR + 20) + ' ' + yb +
      trasInt.map(function (q) { return ' L' + q.x + ' ' + q.y; }).join('') + ' L' + W + ' ' + H + ' L0 ' + H + ' Z';
    out.push('<g class="fondo"><path d="' + suelo + '" fill="url(#cSuelo)" stroke="#7a5b37" stroke-width="1.2"/>' +
      '<path d="' + suelo + '" fill="url(#cProf)"/>' +
      // capa vegetal superior del terreno
      '<path d="M0 ' + nat[0].y + ' L' + topCut.x + ' ' + topCut.y + '" stroke="#6f8f3a" stroke-width="4" stroke-linecap="round" opacity=".8"/>' +
      (trasInt.length ? '<path d="M' + trasInt.map(function (q) { return q.x + ' ' + q.y; }).join(' L') + '" stroke="#6f8f3a" stroke-width="4" stroke-linecap="round" opacity=".8"/>' : '') +
      '</g>');

    // superficies visibles del terreno: los rótulos no deben montarse sobre ellas
    R.linea([nat[0], topCut, { x: cxL, y: yb }], 3);
    R.linea([{ x: xR + 20, y: yb }, pieFill, nat[nat.length - 1]], 3);
    // zonas fijas del dibujo: cajetín y nota inferior
    R.obs(10, 8, 318, 62); R.obs(560, H - 24, W - 8, H - 2);

    // roca en el fondo del corte
    if (corte && on.roca) {
      var rocaD = 'M0 ' + (ys + 60) + ' L' + (cxL - 40) + ' ' + (ys + 40) + ' L' + (cxL + 80) + ' ' + (ys + 70) + ' L' + (cxL + 80) + ' ' + H + ' L0 ' + H + ' Z';
      out.push(g('roca', '<path d="' + rocaD + '" fill="url(#cRoca)" stroke="#4f4c48" stroke-width="1"/><path d="' + rocaD + '" fill="url(#cLuzLat)"/>', 'Excavación en roca'));
      R.add({ vis: 'roca', etq: 'Excavación en roca', ax: 70, ay: ys + 100, t: 'Roca fracturada', pos: [[40, ys + 104, 'start'], [40, ys + 130, 'start']], sinGuia: true });
    }

    // masa excavada (corte) mostrada como zona retirada
    if (corte) {
      var sobre = nat.filter(function (q) { return q.x > topCut.x && q.x < xInt; });
      var masaCorte = 'M' + topCut.x + ' ' + topCut.y + sobre.map(function (q) { return ' L' + q.x + ' ' + q.y; }).join('') + ' L' + xInt + ' ' + yb + ' L' + cxL + ' ' + yb + ' Z';
      out.push(g('corte', '<path d="' + masaCorte + '" fill="#f1d3a6" fill-opacity=".38" stroke="#b5651d" stroke-dasharray="7 4" stroke-width="1.6"/>', 'Excavación de la explanación'));
      var pc = [topCut].concat(sobre, [{ x: xInt, y: yb }, { x: cxL, y: yb }]);
      var cX = pc.reduce(function (a1, q) { return a1 + q.x; }, 0) / pc.length, cY = pc.reduce(function (a1, q) { return a1 + q.y; }, 0) / pc.length;
      var axC = Math.min(cX, xL - 50), ayC = Math.max(cY, yNat(axC) + 14);
      R.add({ vis: 'corte', etq: 'Excavación de la explanación', ax: axC, ay: ayC, t: 'Volumen de corte', cls: 'etq naranja', pos: [[axC, ayC + 4, 'middle'], [topCut.x - 14, topCut.y - 30, 'end']] });
    }

    // terraplén
    if (terr) {
      var bajo = nat.filter(function (q) { return q.x > xInt && q.x < pieFill.x; }).reverse();
      var fill = 'M' + xInt + ' ' + yb + ' L' + (xR + 20) + ' ' + yb + ' L' + pieFill.x + ' ' + pieFill.y + bajo.map(function (q) { return ' L' + q.x + ' ' + q.y; }).join('') + ' Z';
      out.push(g('terraplen', '<path d="' + fill + '" fill="url(#cRelleno)" stroke="#7a5b37" stroke-width="1.2"/><path d="' + fill + '" fill="url(#cTongada)"/><path d="' + fill + '" fill="url(#cLuzLat)"/>', 'Terraplén'));
      var axT = xR + 20 + (pieFill.x - xR - 20) * 0.35, ayT = yb + (pieFill.y - yb) * 0.6;
      R.add({ vis: 'terraplen', etq: 'Terraplén', ax: axT, ay: ayT, t: 'Terraplén', sub: 'tongadas compactadas', pos: [[axT - 30, ayT + 2, 'end'], [axT, ayT + 34, 'middle']] });
    }

    // línea de terreno natural
    out.push('<g class="fondo"><path d="' + natPath + '" fill="none" stroke="#4a3826" stroke-width="1.3" stroke-dasharray="3 5" opacity=".75"/>' +
      '</g>');

    // taludes con inclinación ilustrativa (triángulo de pendiente)
    var tal = '';
    if (corte) {
      var mx = topCut.x + (cxL - topCut.x) * 0.42, my = topCut.y + (yb - topCut.y) * 0.42, kv = 26, kh = kv * TALUD.corte;
      tal += '<path d="M' + mx + ' ' + my + ' h' + kh + ' v' + kv + '" class="talud"/>' +
        '<text x="' + (mx + kh / 2) + '" y="' + (my - 5) + '" text-anchor="middle" class="cota-t">' + n1(TALUD.corte) + '</text>' +
        '<text x="' + (mx + kh + 5) + '" y="' + (my + kv / 2 + 4) + '" class="cota-t">1</text>';
      R.obs(mx - 2, my - 16, mx + kh + 14, my + kv + 3);
      R.add({ ax: mx, ay: my + kv * 0.6, t: 'Talud de corte', cls: 'etq mini', pos: [[mx - 10, my + kv + 4, 'end']] });
    }
    if (terr) {
      var fx = xR + 20 + (pieFill.x - xR - 20) * 0.5, fy = yb + (pieFill.y - yb) * 0.5, fv = 22, fh = fv * TALUD.relleno;
      tal += '<path d="M' + fx + ' ' + fy + ' h' + fh + ' v' + fv + '" class="talud"/>' +
        '<text x="' + (fx + fh / 2) + '" y="' + (fy - 5) + '" text-anchor="middle" class="cota-t">' + n1(TALUD.relleno) + '</text>' +
        '<text x="' + (fx + fh + 5) + '" y="' + (fy + fv / 2 + 4) + '" class="cota-t">1</text>';
      R.obs(fx - 2, fy - 16, fx + fh + 14, fy + fv + 3);
    }
    // pendiente transversal del terreno (flecha) según P04
    var pxA = 30, pyA = nat[0].y + 22, pxB = topCut.x - 50;
    if (pxB > pxA + 60 && corte) {
      var pyB = nat[0].y + (topCut.y - nat[0].y) * (pxB / topCut.x) + 22;
      tal += '<path d="M' + pxA + ' ' + pyA + ' L' + pxB + ' ' + pyB + '" class="cota1" marker-end="url(#cFl)"/>' +
        '<text x="' + ((pxA + pxB) / 2) + '" y="' + ((pyA + pyB) / 2 + 16) + '" text-anchor="middle" class="cota-t">pendiente del terreno (ilustrativa)</text>';
      R.linea([{ x: pxA, y: pyA }, { x: pxB, y: pyB }], 3); R.fijo((pxA + pxB) / 2, (pyA + pyB) / 2 + 16, 'pendiente del terreno (ilustrativa)', 'cota-t', 'middle');
    }
    if (tal) out.push('<g class="fondo deco">' + tal + '</g>');

    // vegetación: fuera del corredor (se conserva) y dentro (se retira con el desmonte)
    var cob = d.COB;
    var veg = [];
    var conArbol = cob === 'Boscosa' || cob === 'Mixta', conPasto = cob === 'No boscosa' || cob === 'Mixta', bosque = cob === 'Boscosa';
    // número pseudoaleatorio fijo: el dibujo sale igual cada vez para los mismos datos
    var azar = function (i) { var v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
    // franjas a cada lado del corredor donde hay cobertura vegetal
    var franjas = [[14, topCut.x - 26], [pieFill.x + 26, W - 12]];
    if (bosque) {
      // suelo de bosque (hojarasca) y fondo de copas oscuras
      veg.push('<path d="M0 ' + nat[0].y + ' L' + topCut.x + ' ' + topCut.y + '" stroke="#2e5e22" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M' + pieFill.x + ' ' + pieFill.y + ' L' + W + ' ' + nat[nat.length - 1].y + '" stroke="#2e5e22" stroke-width="7" stroke-linecap="round"/>');
      franjas.forEach(function (f) {
        for (var xf = f[0]; xf < f[1]; xf += 14) veg.push('<ellipse cx="' + xf + '" cy="' + (yNat(xf) - 34 - azar(xf) * 16) + '" rx="13" ry="24" fill="#1d4d26" opacity=".6"/>');
      });
    }
    if (conArbol) franjas.forEach(function (f, fi) {
      var iA = fi * 50, pasoA = bosque ? 22 : 66;
      for (var xa = f[0] + 8; xa < f[1]; xa += pasoA * (0.8 + azar(++iA) * 0.4)) {
        if (on.prestamo && xa > W - 165 && xa < W - 40) continue;
        var esc2 = bosque ? 0.8 + azar(iA + 7) * 0.55 : 0.75 + azar(iA + 7) * 0.3, y0 = yNat(xa) + 3, con = azar(iA + 3) < (bosque ? 0.45 : 0.2);
        veg.push(con ? conifera(xa, y0, esc2) : arbol(xa, y0, esc2));
        R.obs(xa - 16 * esc2, y0 - (con ? 62 : 46) * esc2, xa + 16 * esc2, y0);
      }
    });
    if (conPasto) franjas.forEach(function (f) {
      for (var xp = f[0] + 12; xp < f[1]; xp += 20) { var yp = yNat(xp) + 1; veg.push(azar(xp) < 0.25 ? arbusto(xp, yp + 2, 0.8) : pasto(xp, yp)); }
    });
    out.push('<g class="fondo">' + veg.join('') + '</g>');
    var axN = Math.max(40, Math.min(170, topCut.x - 90));
    R.add({ ax: axN, ay: yNat(axN), t: 'Terreno natural · ' + (d.P04 || '—'), cls: 'etq tenue', pos: [[axN, yNat(axN) - 14, 'middle']] });
    if (on.desmonte) {
      var fant = '';
      // dentro del corredor: árboles que se retiran (tenues), tocones y pasto
      var pasoD = bosque ? 34 : 64, iD = 0;
      for (var xg = topCut.x + 22; xg < pieFill.x - 12; xg += pasoD) {
        if (xg > xL - 30 && xg < xR + 40) continue;     // la calzada queda encima
        if (terr && xg > xR) continue;                   // bajo el terraplén no se dibuja
        var yg = yNat(xg) + 2; iD++;
        if (conArbol && (bosque || iD % 2)) fant += iD % 3 === 1 ? arbol(xg, yg, 0.75, ' opacity=".3"') : tocon(xg, yg);
        else if (conPasto) fant += '<g opacity=".5">' + pasto(xg, yg) + '</g>';
      }
      var yD = Math.max(96, Math.min(topCut.y - 30, 128));
      var tD = 'Desmonte y limpieza · ' + (cob || '');
      fant += '<rect x="' + (topCut.x - 10) + '" y="' + (yD - 22) + '" width="' + (pieFill.x - topCut.x + 20) + '" height="30" fill="transparent"/>' +
        cota(topCut.x - 10, yD, pieFill.x + 10, yD, '') +
        '<text x="' + ((topCut.x + pieFill.x) / 2) + '" y="' + (yD - 7) + '" text-anchor="middle" class="etq verde">' + tD + '</text>';
      R.obs(topCut.x - 10, yD - 3, pieFill.x + 10, yD + 3); R.fijo((topCut.x + pieFill.x) / 2, yD - 7, tD, 'etq', 'middle');
      out.push(g('desmonte', fant, 'Desmonte y limpieza'));
    }

    // tratamiento de subrasante
    var anchoSub = { x1: xL - 18, x2: xR + 18 };
    if (on.subrasante) {
      var cs = { Mejoramiento: 'url(#cMejor)', Cemento: 'url(#cCem)', Geomalla: 'url(#cMalla)' }[d.SUBR];
      var hS = d.SUBR === 'Geomalla' ? 8 : 22;
      out.push(g('subrasante', '<rect x="' + anchoSub.x1 + '" y="' + ys + '" width="' + (anchoSub.x2 - anchoSub.x1) + '" height="' + hS + '" fill="' + cs + '" stroke="#4d3b26" stroke-width=".9"/>' +
        '<rect x="' + anchoSub.x1 + '" y="' + ys + '" width="' + (anchoSub.x2 - anchoSub.x1) + '" height="' + hS + '" fill="url(#cLuz)"/>' +
        '', 'Subrasante'));
      R.add({ vis: 'subrasante', etq: 'Subrasante', ax: anchoSub.x1 + 70, ay: ys + hS / 2, t: 'Subrasante · ' + d.SUBR + ' 🔍', pos: [[anchoSub.x1 + 10, ys + hS + 17, 'start'], [600, ys + hS + 17, 'middle']] });
    } else {
      out.push(g('subrasante', '<rect x="' + anchoSub.x1 + '" y="' + ys + '" width="' + (anchoSub.x2 - anchoSub.x1) + '" height="12" fill="#b8956a" stroke="#4d3b26" stroke-width=".9" stroke-dasharray="4 3"/>' +
        '<rect x="' + anchoSub.x1 + '" y="' + ys + '" width="' + (anchoSub.x2 - anchoSub.x1) + '" height="12" fill="url(#cLuz)"/>' +
        '', 'Subrasante'));
      R.add({ vis: 'subrasante', etq: 'Subrasante', ax: anchoSub.x1 + 70, ay: ys + 6, t: 'Subrasante 🔍', pos: [[anchoSub.x1 + 10, ys + 29, 'start'], [600, ys + 29, 'middle']] });
    }
    if (on.geotextil) out.push(g('geotextil', '<rect x="' + (anchoSub.x1 - 4) + '" y="' + (ys - 4) + '" width="' + (anchoSub.x2 - anchoSub.x1 + 8) + '" height="8" fill="transparent"/>' +
      '<path d="M' + (anchoSub.x1 - 4) + ' ' + ys + ' q 6 -2 12 0 t 12 0' + new Array(Math.ceil((anchoSub.x2 - anchoSub.x1 + 8) / 24)).join(' t 12 0 t 12 0') + '" stroke="#d6336c" stroke-width="2.6" fill="none"/>', 'Geotextil de separación'));

    // sombra general de la estructura (profundidad)
    if (capas.length) {
      var hT = capas.reduce(function (a2, c) { return a2 + c.h; }, 0);
      out.push('<g class="fondo"><path d="M' + (xL - 14) + ' ' + ys + ' L' + (xR + 14) + ' ' + ys + ' L' + (xR + 14 - hT * 0.6) + ' ' + (ys - hT) + ' L' + (xL - 14 + hT * 0.6) + ' ' + (ys - hT) + ' Z" fill="#000" opacity=".35" filter="url(#cDifuso)" transform="translate(0 6)"/></g>');
    }

    // capas de pavimento (trapecios) con textura, bisel y luz
    var yy = ys, ens = 0, rotulos = [];
    capas.forEach(function (c) {
      var y2 = yy - c.h;
      var x1 = xL - 14 + ens, x2 = xR + 14 - ens, x3 = xR + 14 - ens - c.h * 0.6, x4 = xL - 14 + ens + c.h * 0.6;
      var dP = 'M' + x1 + ' ' + yy + ' L' + x2 + ' ' + yy + ' L' + x3 + ' ' + y2 + ' L' + x4 + ' ' + y2 + ' Z';
      var juntas = '';
      if (c.vis === 'losa') for (var jx = x4 + 60; jx < x3 - 20; jx += 80) juntas += '<line x1="' + jx + '" y1="' + y2 + '" x2="' + jx + '" y2="' + (y2 + c.h * 0.35) + '" stroke="#5f656b" stroke-width="1.4"/><line x1="' + jx + '" y1="' + (y2 + c.h * 0.35) + '" x2="' + jx + '" y2="' + yy + '" stroke="#7d8287" stroke-dasharray="2 2"/><circle cx="' + jx + '" cy="' + (y2 + c.h / 2) + '" r="2.4" fill="#5f656b"/>';
      out.push(g(c.vis, '<path d="' + dP + '" fill="' + c.f + '" stroke="#2f2f2f" stroke-width=".7"/>' +
        '<path d="' + dP + '" fill="url(#cLuz)"/>' +
        '<line x1="' + x4 + '" y1="' + (y2 + .6) + '" x2="' + x3 + '" y2="' + (y2 + .6) + '" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>' + juntas, c.n));
      rotulos.push({ vis: c.vis, n: c.n, yc: yy - c.h / 2, xe: x2 - 10 });
      if (c.vis === 'base' && on.imprimacion) out.push(g('imprimacion', '<rect x="' + x4 + '" y="' + (y2 - 2) + '" width="' + (x3 - x4) + '" height="4" fill="transparent"/><line x1="' + x4 + '" y1="' + y2 + '" x2="' + x3 + '" y2="' + y2 + '" stroke="#e07b00" stroke-width="2.6"/>', 'Riego de imprimación'));
      if (c.vis === 'mdc25' && on.liga) out.push(g('liga', '<rect x="' + x4 + '" y="' + (y2 - 2) + '" width="' + (x3 - x4) + '" height="4" fill="transparent"/><line x1="' + x4 + '" y1="' + y2 + '" x2="' + x3 + '" y2="' + y2 + '" stroke="#ffb703" stroke-width="2.4" stroke-dasharray="5 3"/>', 'Riego de liga'));
      yy = y2; ens += c.h * 0.6;
    });
    // rótulos de capas a la derecha, separados para que no se monten
    var yPrev = Infinity, xRot = xR + 52;
    rotulos.forEach(function (q) {
      var yt = Math.min(q.yc, yPrev - 16); yPrev = yt;
      out.push(g(q.vis, '<path d="M' + q.xe + ' ' + q.yc + ' L' + (xRot - 14) + ' ' + q.yc + ' L' + (xRot - 4) + ' ' + yt + '" class="guia"/><circle cx="' + q.xe + '" cy="' + q.yc + '" r="2" fill="#4b5563"/>' +
        '<text x="' + xRot + '" y="' + (yt + 4) + '" class="etq capa">' + q.n + '</text>', q.n));
      R.fijo(xRot, yt + 4, q.n, 'etq capa', 'start');
    });
    var supL = xL - 14 + ens, supR = xR + 14 - ens, ySup = yy;
    // la estructura de la vía es un obstáculo para los rótulos
    R.obs(xL - 18, ySup - 3, xR + 18, ys + (on.subrasante && d.SUBR !== 'Geomalla' ? 22 : 12) + 2);

    // corona: eje, bordes y bombeo
    if (capas.length) {
      out.push('<g class="fondo deco">' +
        '<line x1="600" y1="' + (ySup - 26) + '" x2="600" y2="' + (ys + 34) + '" stroke="#24508a" stroke-width="1" stroke-dasharray="10 3 2 3" opacity=".8"/>' +
        '<text x="600" y="' + (ySup - 30) + '" text-anchor="middle" class="etq mini">℄ Eje</text>' +
        '<path d="M' + supL + ' ' + (ySup - 6) + ' v-12 M' + supR + ' ' + (ySup - 6) + ' v-12" stroke="#24508a" stroke-width="1.4"/>' +
        '<path d="M592 ' + (ySup - 12) + ' L' + (supL + 30) + ' ' + (ySup - 8) + '" class="cota1" marker-end="url(#cFl)"/><path d="M608 ' + (ySup - 12) + ' L' + (supR - 30) + ' ' + (ySup - 8) + '" class="cota1" marker-end="url(#cFl)"/>' +
        '<text x="' + ((600 + supL) / 2) + '" y="' + (ySup - 15) + '" text-anchor="middle" class="cota-t">bombeo según diseño</text>' +
        '</g>');
      R.obs(597, ySup - 42, 603, ySup); R.fijo(600, ySup - 30, '℄ Eje', 'etq mini', 'middle');
      R.fijo((600 + supL) / 2, ySup - 15, 'bombeo según diseño', 'cota-t', 'middle'); R.obs(supL + 30, ySup - 14, supR - 30, ySup - 6);
      R.obs(supR - 82, ySup - 30, supR - 12, ySup);
      // vehículo para dar escala (decorativo)
      out.push('<g class="fondo deco vehiculo" transform="translate(' + (supR - 82) + ' ' + (ySup - 1) + ') scale(.9)">' +
        '<ellipse cx="34" cy="0" rx="40" ry="3" fill="#000" opacity=".25"/>' +
        '<path d="M2 -8 Q2 -16 10 -17 L20 -18 L28 -27 Q30 -29 34 -29 L52 -29 Q56 -29 58 -26 L64 -18 L70 -17 Q74 -16 74 -10 L74 -6 L2 -6 Z" fill="#c0392b"/>' +
        '<path d="M30 -26 L36 -26 L36 -19 L24 -19 Z M39 -26 L52 -26 L58 -19 L39 -19 Z" fill="#cfe3f2" opacity=".9"/>' +
        '<path d="M4 -14 L72 -14" stroke="#fff" stroke-opacity=".25"/>' +
        '<circle cx="18" cy="-6" r="6" fill="#1d1f22"/><circle cx="18" cy="-6" r="2.4" fill="#9aa0a6"/><circle cx="58" cy="-6" r="6" fill="#1d1f22"/><circle cx="58" cy="-6" r="2.4" fill="#9aa0a6"/>' +
        '</g>');
    }

    // demarcación y tachas
    if (on.demarcacion) {
      var colB = d.DEM === 'Termoplástica' ? '#ffffff' : '#f4f4f4';
      out.push(g('demarcacion', '<rect x="' + (supL + 6) + '" y="' + (ySup - 2.5) + '" width="12" height="2.5" fill="' + colB + '" stroke="#999" stroke-width=".4"/>' +
        '<rect x="' + (supR - 18) + '" y="' + (ySup - 2.5) + '" width="12" height="2.5" fill="' + colB + '" stroke="#999" stroke-width=".4"/>' +
        '<rect x="594" y="' + (ySup - 2.5) + '" width="5" height="2.5" fill="#f2c200"/><rect x="601" y="' + (ySup - 2.5) + '" width="5" height="2.5" fill="#f2c200"/>' +
        '', 'Demarcación'));
      R.add({ vis: 'demarcacion', etq: 'Demarcación', ax: supL + 12, ay: ySup - 3, t: 'Demarcación', sub: d.DEM === 'Pintura' ? 'pintura en frío' : 'termoplástica', pos: [[supL + 18, ySup - 47, 'start'], [supL + 18, ySup - 96, 'start']] });
    }
    if (on.tachas) out.push(g('tachas', '<path d="M612 ' + (ySup - 2.5) + ' q7 -7 14 0 z" fill="#ffd60a" stroke="#946c00" stroke-width=".6"/><circle cx="619" cy="' + (ySup - 4) + '" r="1.2" fill="#fff"/>' +
      '', 'Tachas reflectivas'));
    if (on.tachas) R.add({ vis: 'tachas', etq: 'Tachas reflectivas', ax: 619, ay: ySup - 5, t: 'Tacha reflectiva', pos: [[640, ySup - 40, 'start'], [600, ySup - 50, 'middle']] });

    // cunetas revestidas con sección, revestimiento y lámina de agua
    function cuneta(xa, sentido) {
      // xa = borde externo de la cuneta; sentido = 1 (hacia la derecha) o -1
      var xb = xa + sentido * 15, xc = xa + sentido * 30, yt = ys - 4, yf = ys + 14;
      var ext = 'M' + xa + ' ' + yt + ' L' + xb + ' ' + yf + ' L' + xc + ' ' + yt + ' L' + (xc - sentido * 4) + ' ' + yt + ' L' + xb + ' ' + (yf - 6) + ' L' + (xa + sentido * 4) + ' ' + yt + ' Z';
      var ag = 'M' + (xa + sentido * 8.5) + ' ' + (yt + 6.5) + ' L' + xb + ' ' + (yf - 6) + ' L' + (xc - sentido * 8.5) + ' ' + (yt + 6.5) + ' Z';
      return '<path d="' + ext + '" fill="url(#cConcreto)" stroke="#4b5056" stroke-width="1"/><path d="' + ext + '" fill="url(#cLuz)"/>' +
        '<path d="' + ag + '" fill="url(#cAgua)" opacity=".92"/><path d="M' + (xa + sentido * 8.5) + ' ' + (yt + 6.5) + ' L' + (xc - sentido * 8.5) + ' ' + (yt + 6.5) + '" class="agua"/>' +
        '<circle cx="' + xb + '" cy="' + (yt + 9.5) + '" r="2.2" fill="none" stroke="#0d4f7c" stroke-width=".9"/><circle cx="' + xb + '" cy="' + (yt + 9.5) + '" r=".7" fill="#0d4f7c"/>';
    }
    if (on.cuneta) {
      out.push(g('cuneta', '<rect x="' + (xL - 50) + '" y="' + (ys - 8) + '" width="38" height="26" fill="transparent"/>' + cuneta(xL - 46, 1) +
        (terr ? '' : '<rect x="' + (xR + 12) + '" y="' + (ys - 8) + '" width="38" height="26" fill="transparent"/>' + cuneta(xR + 46, -1)) +
        '', 'Cuneta revestida'));
      R.obs(xL - 50, ys - 8, xL - 12, ys + 18); if (!terr) R.obs(xR + 12, ys - 8, xR + 50, ys + 18);
      R.add({ vis: 'cuneta', etq: 'Cuneta revestida', ax: xL - 31, ay: ys + 4, t: 'Cuneta revestida', sub: '⊙ flujo longitudinal', pos: [[xL - 58, ys - 26, 'end']] });
    }
    if (on.subdren) {
      var sx = xL - 43, sy = ys + 18, sw = 22, sh = 72;
      out.push(g('subdren', '<rect x="' + sx + '" y="' + sy + '" width="' + sw + '" height="' + sh + '" fill="url(#cGrava)"/>' +
        '<rect x="' + sx + '" y="' + sy + '" width="' + sw + '" height="' + sh + '" fill="url(#cLuzLat)"/>' +
        '<rect x="' + (sx - 1.5) + '" y="' + (sy - 1.5) + '" width="' + (sw + 3) + '" height="' + (sh + 3) + '" fill="none" stroke="#d6336c" stroke-width="2" stroke-dasharray="5 2"/>' +
        '<path d="M' + (sx - 2) + ' ' + (sy - 2) + ' l' + (sw * 0.7) + ' -4" stroke="#d6336c" stroke-width="2"/>' +
        '<rect x="' + (sx - 1.5) + '" y="' + (sy - 9) + '" width="' + (sw + 3) + '" height="6" fill="#e9dcc0" stroke="#a8946a" stroke-width=".6"/>' +
        '<path d="M' + (sx - 30) + ' ' + (sy + 40) + ' q 10 -6 24 0" stroke="#2d7fb8" stroke-width="1.6" fill="none" marker-end="url(#cFl)" opacity=".85"/>' +
        '', 'Subdrén'));
      R.obs(sx - 32, sy - 10, sx + sw + 3, sy + sh + 3);
      R.add({ vis: 'subdren', etq: 'Subdrén', ax: sx, ay: sy + 44, t: 'Subdrén', sub: 'geotextil + material drenante', pos: [[sx - 36, sy + 48, 'end'], [sx + sw + 14, sy + 58, 'start']] });
    }

    // alcantarilla bajo el terraplén o la vía
    if (on.alcantarilla) {
      var yA = terr ? pieFill.y - 14 : ys + 70;
      var x1a = 520, x2a = terr ? pieFill.x + 10 : xR + 120;
      var diam = String(d.DIAM || '').split(';').filter(Boolean);
      var hA = Math.max(14, Math.min(30, (parseFloat(diam[0]) || 900) / 45));
      out.push(g('alcantarilla',
        '<rect x="' + (x1a - 20) + '" y="' + (yA - hA / 2 - 12) + '" width="' + (x2a - x1a + 40) + '" height="' + (hA + 24) + '" fill="#e4d2b4" stroke="#8a6a44" stroke-dasharray="4 3"/>' +
        '<rect x="' + x1a + '" y="' + (yA - hA / 2) + '" width="' + (x2a - x1a) + '" height="' + hA + '" rx="3" fill="url(#cConcreto)" stroke="#4d5257" stroke-width="1.5"/>' +
        '<rect x="' + (x1a + 3) + '" y="' + (yA - hA / 2 + 3) + '" width="' + (x2a - x1a - 6) + '" height="' + (hA - 6) + '" fill="#4b545c"/>' +
        '<rect x="' + (x1a + 3) + '" y="' + (yA + hA / 2 - 3 - (hA - 6) * 0.3) + '" width="' + (x2a - x1a - 6) + '" height="' + ((hA - 6) * 0.3) + '" fill="url(#cAgua)" opacity=".85"/>' +
        '<rect x="' + x1a + '" y="' + (yA - hA / 2) + '" width="' + (x2a - x1a) + '" height="' + hA + '" rx="3" fill="url(#cLuz)"/>' +
        '<rect x="' + (x2a - 2) + '" y="' + (yA - hA / 2 - 16) + '" width="12" height="' + (hA + 30) + '" fill="url(#cConcreto)" stroke="#4d5257"/>' +
        '<rect x="' + (x1a - 10) + '" y="' + (yA - hA / 2 - 16) + '" width="12" height="' + (hA + 30) + '" fill="url(#cConcreto)" stroke="#4d5257"/>' +
        '', 'Alcantarilla'));
      R.obs(x1a - 20, yA - hA / 2 - 16, x2a + 20, yA + hA / 2 + 14);
      R.add({ vis: 'alcantarilla', etq: 'Alcantarilla', ax: (x1a + x2a) / 2, ay: yA + hA / 2 + 12, t: 'Alcantarilla Ø ' + (diam.join(' / ') || '___') + ' mm', sub: 'excavación, tubería, rellenos y cabezales', pos: [[(x1a + x2a) / 2, yA + hA / 2 + 30, 'middle'], [x1a - 26, yA + 4, 'end']] });
    }

    // hidrosiembra en taludes
    if (on.hidrosiembra) {
      var hs = '';
      if (corte) hs += '<path d="M' + topCut.x + ' ' + topCut.y + ' L' + cxL + ' ' + (ys + 6) + '" stroke="#3fa34d" stroke-width="5" stroke-dasharray="2 3" stroke-linecap="round"/>';
      if (terr) hs += '<path d="M' + (xR + 20) + ' ' + (ys + 6) + ' L' + pieFill.x + ' ' + pieFill.y + '" stroke="#3fa34d" stroke-width="5" stroke-dasharray="2 3" stroke-linecap="round"/>';
      if (!corte && !terr) hs += '<path d="M' + (xL - 60) + ' ' + (ys + 6) + ' h-60 M' + (xR + 60) + ' ' + (ys + 6) + ' h60" stroke="#3fa34d" stroke-width="5" stroke-dasharray="2 3"/>';
      out.push(g('hidrosiembra', hs, 'Protección vegetal de taludes'));
      var axH = corte ? topCut.x + (cxL - topCut.x) * 0.25 : terr ? xR + 20 + (pieFill.x - xR - 20) * 0.75 : xL - 90;
      var ayH = corte ? topCut.y + (ys + 6 - topCut.y) * 0.25 : terr ? yb + (pieFill.y - yb) * 0.75 : ys + 6;
      R.add({ vis: 'hidrosiembra', etq: 'Protección vegetal de taludes', ax: axH, ay: ayH, t: 'Hidrosiembra', cls: 'etq verde', pos: [[axH - 16, ayH + 4, 'end'], [axH + 16, ayH + 18, 'start']] });
    }

    // señal vertical (borde izquierdo de la corona)
    if (on.senal) out.push(g('senal', '<line x1="' + (xL - 4) + '" y1="' + (ySup + 2) + '" x2="' + (xL - 4) + '" y2="' + (ySup - 80) + '" stroke="#6b7076" stroke-width="3.2"/>' +
      '<path d="M' + (xL - 4) + ' ' + (ySup - 112) + ' l20 20 l-20 20 l-20 -20 z" fill="#ffd400" stroke="#111" stroke-width="2"/><path d="M' + (xL - 4) + ' ' + (ySup - 104) + ' v14 M' + (xL - 4) + ' ' + (ySup - 85) + ' v1" stroke="#111" stroke-width="3" stroke-linecap="round"/>' +
      '', 'Señal vertical'));
    if (on.senal) {
      R.obs(xL - 26, ySup - 114, xL + 18, ySup - 70); R.obs(xL - 7, ySup - 80, xL - 1, ySup);
      R.add({ vis: 'senal', etq: 'Señal vertical', ax: xL + 16, ay: ySup - 92, t: 'Señal vertical', pos: [[xL + 22, ySup - 88, 'start'], [xL - 30, ySup - 88, 'end']] });
    }

    // defensa metálica (borde derecho)
    if (on.defensa) out.push(g('defensa', '<line x1="' + (xR + 4) + '" y1="' + (ys + 10) + '" x2="' + (xR + 4) + '" y2="' + (ySup - 30) + '" stroke="#555" stroke-width="4"/>' +
      '<path d="M' + (xR - 6) + ' ' + (ySup - 34) + ' h14 v6 h-14 v6 h14 v6 h-14 z" fill="#c8ced3" stroke="#5c6166"/>' +
      '', 'Defensa metálica'));
    if (on.defensa) {
      R.obs(xR - 8, ySup - 36, xR + 10, ys + 10);
      R.add({ vis: 'defensa', etq: 'Defensa metálica', ax: xR + 4, ay: ySup - 34, t: 'Defensa metálica', pos: [[xR + 18, ySup - 44, 'start'], [xR - 12, ySup - 48, 'end']] });
    }

    // cercas en los extremos del derecho de vía
    if (on.cerca) {
      var cerca = function (x, y) {
        return '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y - 40) + '" stroke="#8d8f91" stroke-width="5"/>' +
          '<path d="M' + (x - 14) + ' ' + (y - 34) + ' h28 M' + (x - 14) + ' ' + (y - 24) + ' h28 M' + (x - 14) + ' ' + (y - 14) + ' h28" stroke="#444" stroke-width="1" stroke-dasharray="2 2"/>';
      };
      var xc1 = topCut.x - 40, xc2 = pieFill.x + 50, yc1 = yNat(xc1) + 2, yc2 = yNat(xc2) + 4;
      out.push(g('cerca', cerca(xc1, yc1) + cerca(xc2, yc2), 'Cerca de alambre'));
      R.obs(xc1 - 15, yc1 - 42, xc1 + 15, yc1); R.obs(xc2 - 15, yc2 - 42, xc2 + 15, yc2);
      R.add({ vis: 'cerca', etq: 'Cerca de alambre', ax: xc2, ay: yc2 - 40, t: 'Cerca de alambre', pos: [[xc2, yc2 - 50, 'middle']] });
    }

    // préstamo
    if (on.prestamo) {
      out.push(g('prestamo', '<path d="M' + (W - 150) + ' ' + (pieFill.y + 16 * s) + ' q 40 40 100 0" fill="#f1d3a6" fill-opacity=".55" stroke="#b5651d" stroke-dasharray="6 4" stroke-width="1.5"/>' +
        '', 'Préstamo'));
      R.obs(W - 152, pieFill.y + 16 * s - 4, W - 48, pieFill.y + 16 * s + 22);
      R.add({ vis: 'prestamo', etq: 'Préstamo', ax: W - 100, ay: pieFill.y + 16 * s + 18, t: 'Fuente de préstamo', cls: 'etq naranja', pos: [[W - 100, pieFill.y + 16 * s + 42, 'middle']] });
    }

    // transporte
    if (on.transporte) {
      var dt = parseFloat(d.DT) || 0;
      out.push(g('transporte', '<g transform="translate(860,40)"><ellipse cx="50" cy="42" rx="52" ry="4" fill="#000" opacity=".18"/><rect x="0" y="0" width="70" height="30" rx="3" fill="#f2a900" stroke="#704d00"/><path d="M0 0 l14 -12 h56 l0 12 z" fill="#a8783a"/><path d="M4 -4 l10 -6 h50" stroke="#7a5528" stroke-width="2"/>' +
        '<rect x="72" y="6" width="28" height="24" rx="3" fill="#2f5d8a"/><rect x="80" y="10" width="14" height="9" fill="#cfe3f2"/><rect x="0" y="0" width="100" height="30" fill="url(#cLuz)"/>' +
        '<circle cx="18" cy="34" r="7" fill="#222"/><circle cx="56" cy="34" r="7" fill="#222"/><circle cx="88" cy="34" r="7" fill="#222"/></g>' +
        '<path d="M960 62 h170" class="flecha"/><text x="1045" y="54" text-anchor="middle" class="etq naranja">DT = ' + dt + ' m' + (dt > 1000 ? ' (> 1 km)' : '') + '</text>', 'Transporte'));
      R.obs(850, 22, 1140, 86);
    }

    // cota de calzada
    var tCal = 'Calzada ' + (d.P03 || '?') + ' m · tramo de ' + (d.P02 || '?') + ' km';
    out.push('<g class="fondo deco">' + cota(supL, ySup - 62, supR, ySup - 62, '') + '<text x="600" y="' + (ySup - 68) + '" text-anchor="middle" class="etq tenue">' + esc(tCal) + '</text></g>');
    R.obs(supL, ySup - 65, supR, ySup - 59); R.fijo(600, ySup - 68, tCal, 'etq', 'middle');
    // todos los rótulos, ya acomodados para que no se monten entre sí ni sobre el dibujo
    out.push(R.dibujar());
    if (!rod) out.push('<text x="600" y="' + (ys - 20) + '" text-anchor="middle" class="etq tenue">Elija el tipo de rodadura</text>');

    // cajetín de la lámina
    out.push('<g class="fondo deco cajetin"><rect x="14" y="12" width="300" height="46" rx="8" fill="var(--c-cajetin)" stroke="var(--c-cajetin-b)"/>' +
      '<text x="26" y="31" class="caj-t">SECCIÓN TRANSVERSAL TÍPICA</text>' +
      '<text x="26" y="48" class="caj-s">' + String(d.P01 || 'Proyecto sin nombre').replace(/[<>&"]/g, '').slice(0, 42) + ' · sin escala</text></g>' +
      '<text x="' + (W - 14) + '" y="' + (H - 10) + '" text-anchor="end" class="etq mini tenue">Taludes y pendientes ilustrativos: los define el diseño del proyecto. Toca un componente para ampliarlo.</text>');

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Corte transversal de la vía">' + out.join('') + '</svg>';
  };
})(window.CCV);
