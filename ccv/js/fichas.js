/* =====================================================================
 * FICHAS TÉCNICAS · "ZOOM" POR COMPONENTE
 *
 * Cada componente del corte (data-vis del SVG) puede tener una ficha en
 * CCV.FICHAS[vis]. Si no la tiene, la app arma una ficha básica con los
 * ítems, reglas y artículos del caso (CCV.fichaBasica).
 *
 * PLANTILLA (copiar este bloque para un componente nuevo):
 *
 *   CCV.FICHAS.base = {
 *     titulo: 'Base granular',
 *     resumen: 'Una frase que diga qué es.',
 *     articulos: [330],                       // artículos INVIAS 2022 que la rigen
 *     rol: function (d, r) { return ['párrafo 1', 'párrafo 2']; },   // 1. rol en ESTE caso
 *     interacciones: [{ con: 'Subbase', txt: '...' }],                // cómo se relaciona
 *     tipos: { intro: '...', filas: [{ nombre, criterio, uso, ref }] }, // 2. clasificaciones
 *     soluciones: [{ nombre, art, item, activa: function (d) {}, txt, ref }], // 3. materiales
 *     normas: [{ cod, que, ref }],                                     // 4. ensayos INV E
 *     controles: [{ que, criterio, ref }],                             // 4. criterios de recibo
 *     verificar: ['Dato pendiente [VERIFICAR EN DOCUMENTO LOCAL INVIAS]'],
 *     esquema: function (d, r) { return '<svg>…</svg>'; },             // 5. imagen técnica
 *     simulador: 'cbr',                                                // opcional
 *     claves: [{ v: '≥ 98 %', t: 'GC(90)', ref: 'ec. 330.3' }],          // opcional: cifras clave (o función (d, r))
 *     notaEsquema: 'Qué datos del caso cambian el esquema'               // opcional
 *   };
 *
 * Dentro de esquema, envuelva cada capa o punto con hot(título, criterio, ref, svg)
 * para que se pueda inspeccionar (cursor, toque o Tab) sin salir de la ficha.
 *
 * Regla de oro: todo dato normativo lleva su numeral (ref) y sale del
 * PDF oficial EGCC 2022. Lo que no esté verificado va en "verificar".
 * ===================================================================== */
(function (CCV) {
  'use strict';
  CCV.FICHAS = {};

  /* ------------------------------------------------------------------
   * PILOTO · SUBRASANTE
   * Fuentes verificadas en EGCC 2022: Art. 220 (220.2.2, 220.2.3, Tabla
   * 220-1, ec. 220.3 a 220.6), Art. 230 (230.1, 230.2, 230.5), Art. 231
   * (231.1), Art. 233 (233.1), Art. 235 (235.1, 235.2, ec. 235.6 y 235.8).
   * ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------
   * UTILIDADES DE DIBUJO PARA LAS LÁMINAS TÉCNICAS
   * Todo es SVG en texto. Los colores salen de los tokens --z-* para que
   * cada lámina funcione en tema claro y oscuro.
   * hot(...) marca una zona inspeccionable: la app muestra su título,
   * su criterio y su numeral al pasar el cursor, tocarla o enfocarla.
   * ------------------------------------------------------------------ */
  var W = 900, H = 460;
  function at(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function hot(t, c, r, inner) { return '<g class="z-hot" data-t="' + at(t) + '" data-c="' + at(c) + '" data-r="' + at(r) + '">' + inner + '</g>'; }
  function tx(x, y, t, cls, anchor) { return '<text x="' + x + '" y="' + y + '" class="z-etq ' + (cls || '') + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + t + '</text>'; }
  function rc(x, y, w, h, fill, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function capa(x, y, w, h, pat, borde) {
    return rc(x, y, w, h, pat, ' stroke="var(--z-linea)" stroke-width="' + (borde || .9) + '"') + rc(x, y, w, h, 'url(#zLuz)') +
      '<line x1="' + x + '" y1="' + (y + .7) + '" x2="' + (x + w) + '" y2="' + (y + .7) + '" stroke="#fff" stroke-opacity=".35"/>';
  }
  function cotaV(x, y1, y2, t, izq) {
    return '<path d="M' + x + ' ' + y1 + ' V' + y2 + '" class="z-cota"/><path d="M' + (x - 6) + ' ' + y1 + ' h12 M' + (x - 6) + ' ' + y2 + ' h12" class="z-cota-l"/>' +
      (t ? tx(izq ? x - 9 : x + 9, (y1 + y2) / 2 + 4, t, 'tenue', izq ? 'end' : null) : '');
  }
  function cotaH(x1, x2, y, t) {
    return '<path d="M' + x1 + ' ' + y + ' H' + x2 + '" class="z-cota"/><path d="M' + x1 + ' ' + (y - 6) + ' v12 M' + x2 + ' ' + (y - 6) + ' v12" class="z-cota-l"/>' +
      (t ? tx((x1 + x2) / 2, y - 7, t, 'tenue', 'middle') : '');
  }
  function onda(x1, x2, y, amp) {
    var p = 'M' + x1 + ' ' + y, x = x1, sg = 1;
    while (x < x2) { var nx = Math.min(x + 12, x2); p += ' Q' + (x + 6) + ' ' + (y - sg * (amp || 2.5)) + ' ' + nx + ' ' + y; x = nx; sg = -sg; }
    return p;
  }
  function geotextil(x1, x2, y) { return '<path d="' + onda(x1, x2, y, 2.4) + '" stroke="var(--z-geotex)" stroke-width="3" fill="none" stroke-linecap="round"/>'; }
  function punto(x, y, n) {
    return '<g class="z-pto"><circle cx="' + x + '" cy="' + y + '" r="9" fill="var(--z-fondo)" stroke="var(--z-acento)" stroke-width="2.2"/><path d="M' + (x - 5) + ' ' + y + ' h10 M' + x + ' ' + (y - 5) + ' v10" stroke="var(--z-acento)" stroke-width="1.4"/>' +
      (n ? '<text x="' + (x + 12) + '" y="' + (y - 8) + '" class="z-etq mini2">' + n + '</text>' : '') + '</g>';
  }
  function insignia(x, y, t, sub) {
    var w = Math.max(64, t.length * 8.4 + 20);
    return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (sub ? 40 : 26) + '" rx="8" fill="var(--z-acento)"/>' +
      '<text x="' + (x + w / 2) + '" y="' + (y + 18) + '" text-anchor="middle" class="z-etq insig">' + t + '</text>' +
      (sub ? '<text x="' + (x + w / 2) + '" y="' + (y + 33) + '" text-anchor="middle" class="z-etq insig2">' + sub + '</text>' : '') + '</g>';
  }
  function llanta(cx, cy, r) {
    return '<g><ellipse cx="' + cx + '" cy="' + (cy + r + 2) + '" rx="' + (r * 1.1) + '" ry="4" fill="#000" opacity=".25"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="var(--z-llanta)"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 7) + '" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="5" stroke-dasharray="3 4"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * .42) + '" fill="#8b9198"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * .14) + '" fill="#4a4f55"/></g>';
  }
  function defs() {
    return '<defs>' +
      '<pattern id="zPapel" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0 H0 V20" fill="none" stroke="var(--z-grid)" stroke-width=".7"/></pattern>' +
      '<linearGradient id="zLuz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>' +
      '<linearGradient id="zAgua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--z-agua)" stop-opacity=".75"/><stop offset="1" stop-color="var(--z-agua)"/></linearGradient>' +
      '<radialGradient id="zBulbo" cx=".5" cy="0" r="1"><stop offset="0" stop-color="var(--z-carga)" stop-opacity=".38"/><stop offset="1" stop-color="var(--z-carga)" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="zCBRg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b42318"/><stop offset=".1" stop-color="#b42318"/><stop offset=".1" stop-color="#d99a1e"/><stop offset=".3" stop-color="#d99a1e"/><stop offset=".3" stop-color="#c48c28"/><stop offset=".5" stop-color="#c48c28"/><stop offset=".5" stop-color="#1f8a4c"/><stop offset="1" stop-color="#1f8a4c"/></linearGradient>' +
      '<pattern id="zSuelo" width="22" height="18" patternUnits="userSpaceOnUse"><rect width="22" height="18" fill="var(--z-suelo)"/><circle cx="3" cy="4" r="1.2" fill="var(--z-suelo2)"/><circle cx="14" cy="11" r="1.5" fill="var(--z-suelo2)"/><circle cx="19" cy="3" r=".8" fill="var(--z-suelo2)"/><path d="M5 14 h6 M15 6 h4" stroke="var(--z-suelo2)" stroke-width=".9" stroke-linecap="round"/></pattern>' +
      '<pattern id="zNucleo" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="14" height="14" fill="var(--z-suelo)"/><line x1="0" y1="0" x2="0" y2="14" stroke="var(--z-suelo2)" stroke-width="1.5"/></pattern>' +
      '<pattern id="zMejor" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="var(--z-mejor)"/><path d="M0 16 L16 0" stroke="var(--z-suelo2)" stroke-width="1.6"/><circle cx="4" cy="4" r="2" fill="var(--z-grava)"/><circle cx="12" cy="11" r="1.5" fill="var(--z-grava)"/></pattern>' +
      '<pattern id="zCem" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="var(--z-cemento)"/><circle cx="2" cy="3" r="1.1" fill="var(--z-txt)" opacity=".35"/><circle cx="8" cy="8" r="1.1" fill="var(--z-txt)" opacity=".35"/><path d="M7 2 l2 1 l-1 2 z" fill="var(--z-txt)" opacity=".25"/></pattern>' +
      '<pattern id="zAfirm" width="16" height="12" patternUnits="userSpaceOnUse"><rect width="16" height="12" fill="var(--z-afirmado)"/><circle cx="3" cy="3" r="1.7" fill="var(--z-suelo2)"/><circle cx="11" cy="8" r="2.2" fill="var(--z-suelo2)"/></pattern>' +
      '<pattern id="zSubb" width="20" height="14" patternUnits="userSpaceOnUse"><rect width="20" height="14" fill="var(--z-subbase)"/><circle cx="4" cy="4" r="2.6" fill="var(--z-grava)" opacity=".75"/><circle cx="13" cy="9" r="3" fill="var(--z-grava)" opacity=".6"/><circle cx="17" cy="3" r="1.2" fill="var(--z-grava)"/><circle cx="8" cy="11" r="1" fill="var(--z-grava)"/></pattern>' +
      '<pattern id="zBase" width="18" height="14" patternUnits="userSpaceOnUse"><rect width="18" height="14" fill="var(--z-base)"/><path d="M2 3 l4 -2 l2 4 l-4 2 z M10 7 l5 -1 l1 4 l-5 2 z M3 10 l3 0 l1 3 l-4 0 z" fill="var(--z-grava)"/><path d="M13 1 l2 1 l-1 2 z" fill="#fff" opacity=".35"/></pattern>' +
      '<pattern id="zAsf19" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="var(--z-asfalto)"/><circle cx="2" cy="2" r=".9" fill="#777"/><circle cx="7" cy="6" r="1.1" fill="#5d5d5d"/><circle cx="4" cy="8.5" r=".5" fill="#999"/><circle cx="8.5" cy="1.2" r=".45" fill="#aaa"/></pattern>' +
      '<pattern id="zAsf25" width="14" height="12" patternUnits="userSpaceOnUse"><rect width="14" height="12" fill="var(--z-asfalto)"/><circle cx="3" cy="3" r="1.8" fill="#6a6a6a"/><circle cx="10" cy="8" r="2.2" fill="#5a5a5a"/><circle cx="8" cy="2" r=".6" fill="#999"/><circle cx="2" cy="9" r=".8" fill="#828282"/></pattern>' +
      '<pattern id="zConc" width="18" height="16" patternUnits="userSpaceOnUse"><rect width="18" height="16" fill="var(--z-losa)"/><path d="M3 3 l3 -1 l1 3 z M12 10 l4 -1 l0 4 z" fill="var(--z-grava)" opacity=".8"/><circle cx="13" cy="3" r="1" fill="var(--z-grava)"/><circle cx="6" cy="12" r=".8" fill="#fff" opacity=".6"/></pattern>' +
      '<pattern id="zGrava" width="12" height="11" patternUnits="userSpaceOnUse"><rect width="12" height="11" fill="var(--z-linea)"/><ellipse cx="3.5" cy="3.5" rx="3.1" ry="2.6" fill="var(--z-grava)"/><ellipse cx="9" cy="8" rx="2.9" ry="2.4" fill="var(--z-grava)" opacity=".8"/><ellipse cx="10" cy="2" rx="1.6" ry="1.2" fill="var(--z-grava)" opacity=".9"/><ellipse cx="3" cy="9.5" rx="1.8" ry="1.3" fill="var(--z-grava)" opacity=".7"/></pattern>' +
      '<pattern id="zArena" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="var(--z-arena)"/><circle cx="2" cy="2" r=".6" fill="var(--z-suelo2)"/><circle cx="6" cy="5" r=".7" fill="var(--z-suelo2)"/><circle cx="3" cy="7" r=".4" fill="var(--z-suelo2)"/></pattern>' +
      '<pattern id="zRelleno" width="40" height="16" patternUnits="userSpaceOnUse"><rect width="40" height="16" fill="var(--z-suelo)"/><line x1="0" y1="15.5" x2="40" y2="15.5" stroke="var(--z-suelo2)" stroke-dasharray="6 3"/><circle cx="9" cy="6" r="1.2" fill="var(--z-suelo2)"/><circle cx="28" cy="10" r="1.4" fill="var(--z-suelo2)"/></pattern>' +
      '<marker id="zFl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--z-carga)"/></marker>' +
      '<marker id="zFa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--z-agua)"/></marker>' +
      '<marker id="zFt" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--z-txt)"/></marker>' +
      '</defs>';
  }
  /* Marco de lámina: papel milimetrado, borde, rótulo superior y cajetín. */
  function lamina(cod, titulo, d, cuerpo, aria) {
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + at(aria || ('Esquema técnico: ' + titulo)) + '">' + defs() +
      rc(0, 0, W, H, 'var(--z-fondo)') + rc(0, 0, W, H, 'url(#zPapel)') +
      '<rect x="6" y="6" width="' + (W - 12) + '" height="' + (H - 12) + '" rx="6" fill="none" stroke="var(--z-linea)" stroke-opacity=".35"/>' +
      cuerpo +
      '<g class="z-cajetin"><rect x="' + (W - 262) + '" y="' + (H - 56) + '" width="250" height="44" rx="6" fill="var(--z-panel)" stroke="var(--z-linea)" stroke-opacity=".4"/>' +
      '<line x1="' + (W - 182) + '" y1="' + (H - 56) + '" x2="' + (W - 182) + '" y2="' + (H - 12) + '" stroke="var(--z-linea)" stroke-opacity=".4"/>' +
      tx(W - 222, H - 37, cod, 'caj1', 'middle') + tx(W - 222, H - 21, 'sin escala', 'caj3', 'middle') +
      tx(W - 172, H - 37, titulo, 'caj2') + tx(W - 172, H - 21, at(String(d.P01 || 'Caso sin nombre').slice(0, 26)) + ' · ' + (d.NT || 'NT?'), 'caj3') + '</g></svg>';
  }
  /* Curva granulométrica con franjas (min–máx) en escala logarítmica. */
  function granulometria(x, y, w, h, tamices, bandas, titulo, ref) {
    var l0 = Math.log(0.05), l1 = Math.log(70);
    function X(mm) { return x + (Math.log(mm) - l0) / (l1 - l0) * w; }
    function Y(p) { return y + h - p / 100 * h; }
    var s = [rc(x, y, w, h, 'var(--z-panel)', ' stroke="var(--z-linea)" stroke-opacity=".5"')];
    for (var p = 0; p <= 100; p += 20) s.push('<line x1="' + x + '" y1="' + Y(p) + '" x2="' + (x + w) + '" y2="' + Y(p) + '" stroke="var(--z-grid)"/>' + tx(x - 6, Y(p) + 4, p, 'mini2', 'end'));
    var xPrev = Infinity;
    tamices.forEach(function (mm) {
      s.push('<line x1="' + X(mm) + '" y1="' + y + '" x2="' + X(mm) + '" y2="' + (y + h) + '" stroke="var(--z-grid)"/>');
      if (xPrev - X(mm) > 30) { s.push(tx(X(mm), y + h + 14, String(mm).replace('.', ','), 'mini2', 'middle')); xPrev = X(mm); }
    });
    bandas.forEach(function (b) {
      var sup = [], inf = [];
      tamices.forEach(function (mm, i) { var v = b.lim[i]; if (v) { sup.push(X(mm) + ' ' + Y(v[1])); inf.unshift(X(mm) + ' ' + Y(v[0])); } });
      s.push(hot(b.t, b.c, b.r, '<path d="M' + sup.concat(inf).join(' L') + ' Z" class="z-banda ' + (b.cls || '') + '"/>' +
        '<path d="M' + sup.join(' L') + '" class="z-banda-l ' + (b.cls || '') + '"/><path d="M' + inf.slice().reverse().join(' L') + '" class="z-banda-l ' + (b.cls || '') + '"/>'));
    });
    s.push(tx(x, y - 10, titulo, 'fuerte') + tx(x + w, y - 10, ref, 'tenue', 'end') + tx(x + w / 2, y + h + 30, 'Tamiz (mm, escala log.)', 'mini2', 'middle') +
      '<text transform="translate(' + (x - 30) + ' ' + (y + h / 2) + ') rotate(-90)" text-anchor="middle" class="z-etq mini2">Pasa (%)</text>');
    var ly = y + 12;
    bandas.forEach(function (b) { s.push('<rect x="' + (x + 10) + '" y="' + (ly - 9) + '" width="14" height="10" class="z-banda ' + (b.cls || '') + '"/>' + tx(x + 30, ly, b.n, 'mini2')); ly += 16; });
    return s.join('');
  }

  CCV.FICHAS.subrasante = {
    titulo: 'Subrasante',
    resumen: 'Superficie terminada de la explanación sobre la que se apoya el pavimento. En terraplén corresponde a la corona («capa subrasante», Art. 220.1).',
    articulos: [220, 230, 231, 233, 235],

    rol: function (d) {
      var p = [];
      var donde = d.CORTE === 'Sí' && d.TERR === 'Sí' ? 'en los tramos en corte es el suelo natural excavado y conformado; en los tramos en terraplén es la corona del relleno'
        : d.CORTE === 'Sí' ? 'es el suelo natural que queda expuesto al excavar el corte, conformado y compactado (la conformación y compactación de la subrasante en corte hacen parte de la excavación de la explanación, 210.9.1)'
          : d.TERR === 'Sí' ? 'es la corona del terraplén, la parte superior del relleno construida con suelos adecuados o seleccionados (220.2.3.1)'
            : 'es el terreno natural conformado y compactado a nivel de rasante';
      p.push('En este proyecto la subrasante ' + donde + '.');
      var rod = { Afirmado: 'la capa de afirmado', TS: 'la subbase, la base y el tratamiento superficial', Flexible: 'la subbase, la base y las capas asfálticas', 'Rígido': 'la subbase y la losa de concreto' }[d.ROD] || 'la estructura de pavimento';
      p.push('Recibe, ya disipados, los esfuerzos que el tránsito ' + (d.NT || '') + ' transmite a través de ' + rod + '. Por eso su capacidad de soporte (CBR) y su compactación condicionan el espesor y el desempeño de todo el pavimento.');
      var trat = {
        Mejoramiento: 'El caso exige mejorarla con adición de materiales (Art. 230): el suelo existente se escarifica, se mezcla con material de aporte y se compacta hasta que la mezcla cumpla los requisitos de suelo seleccionado del numeral 220.2.',
        Cemento: 'El caso exige estabilizarla con cemento (Art. 235): el suelo se mezcla con cemento hidráulico en sitio o en planta para aumentar su resistencia y reducir su expansión.',
        Geomalla: 'El caso exige estabilizarla con geomalla (Art. 233), solución que el artículo considera apropiada para subrasantes blandas con CBR entre 1 y 3 %.',
        Ninguno: 'El caso no requiere tratamiento: se asume que el suelo de apoyo cumple por sí mismo los requisitos de soporte del diseño.'
      }[d.SUBR || 'Ninguno'];
      p.push(trat);
      if (d.SEP === 'Sí') p.push('Además se coloca geotextil de separación (Art. 231) para que los finos de la subrasante no contaminen las capas granulares.');
      return p;
    },

    interacciones: [
      { con: 'Capas granulares', txt: 'Subbase o afirmado se apoyan directamente sobre ella; si se mezclan con sus finos pierden capacidad de drenaje y soporte (función del geotextil, Art. 231).' },
      { con: 'Drenaje', txt: 'Cunetas y subdrenes la mantienen fuera del agua; un suelo saturado o expansivo pierde soporte.' },
      { con: 'Explanación', txt: 'En corte se conforma sobre el terreno excavado (Art. 210); en relleno es la corona del terraplén (Art. 220).' },
      { con: 'Pavimento', txt: 'Su CBR es el dato de partida del diseño estructural de las capas superiores.' }
    ],

    tipos: {
      intro: 'El Art. 220.2.2 clasifica los suelos por sus características intrínsecas. Para la corona (capa subrasante) solo se admiten suelos adecuados o seleccionados con CBR ≥ 5 (220.2.3.1).',
      filas: [
        { nombre: 'Seleccionado', criterio: 'MO < 0,2 %, sales < 0,2 %, Dmáx ≤ 100 mm; pasa nro. 40 ≤ 15 % o bien pasa nro. 200 < 25 %, LL < 30 % e IP < 10 %; no colapsable', uso: 'Corona ✓', ref: '220.2.2.1', nivel: 4 },
        { nombre: 'Adecuado', criterio: 'MO < 1 %, sales < 0,2 %, Dmáx ≤ 100 mm, pasa nro. 200 < 35 %, LL < 40 %, expansión libre < 2 %', uso: 'Corona ✓', ref: '220.2.2.2', nivel: 3 },
        { nombre: 'Tolerable', criterio: 'MO < 2 %, sales < 1 %, Dmáx ≤ 150 mm, LL < 65 %, colapso < 1 %, expansión libre < 3 %', uso: 'Solo cimiento y núcleo', ref: '220.2.2.3', nivel: 2 },
        { nombre: 'Marginal', criterio: 'MO < 5 %, expansión libre < 5 %, LL ≥ 40 % con condiciones de plasticidad', uso: 'Uso especial, requiere estudio', ref: '220.2.2.4', nivel: 1 },
        { nombre: 'Inadecuado', criterio: 'No cabe en las categorías anteriores; turbas y suelos con materia orgánica o perecedera', uso: 'Se retira', ref: '220.2.2.5', nivel: 0 }
      ],
      capacidad: [
        { rango: 'CBR < 1 %', txt: 'Fuera del alcance de 231 y 233. Requiere solución de diseño específica.', ref: '[VERIFICAR EN DOCUMENTO LOCAL INVIAS]' },
        { rango: '1 % ≤ CBR < 3 %', txt: 'Subrasante blanda: la estabilización con geomalla es apropiada.', ref: '233.1' },
        { rango: 'CBR ≥ 3 %', txt: 'La separación con geotextil es efectiva. Mínimo para cimiento y núcleo de terraplén.', ref: '231.1 · 220.2.3.2 · 220.2.3.3' },
        { rango: 'CBR ≥ 5 %', txt: 'Mínimo exigido a la corona del terraplén (capa subrasante).', ref: '220.2.3.1' }
      ]
    },

    soluciones: [
      { nombre: 'Suelo natural o corona sin tratamiento', art: 220, item: '—', activa: function (d) { return !d.SUBR || d.SUBR === 'Ninguno'; }, txt: 'Suelo adecuado o seleccionado, conformado y compactado. En corte su conformación se paga dentro de la excavación (210.9.1); en relleno, como terraplén (220.1).', ref: '220.2.3.1' },
      { nombre: 'Mejoramiento con adición de materiales', art: 230, item: '230.1 (m²)', activa: function (d) { return d.SUBR === 'Mejoramiento'; }, txt: 'Disgregar el suelo existente, retirar parte si se requiere, añadir material, mezclar, humedecer o airear, compactar y perfilar. La mezcla final debe cumplir los requisitos de suelo seleccionado.', ref: '230.1 · 230.2' },
      { nombre: 'Estabilización con cemento', art: 235, item: '235.1 (m³)', activa: function (d) { return d.SUBR === 'Cemento'; }, txt: 'Mezcla homogénea del suelo con cemento hidráulico, en sitio o en planta, por tramos homogéneos. El suelo no debe tener altos contenidos de materia orgánica o sales.', ref: '235.1 · 235.2.1' },
      { nombre: 'Estabilización con geomalla', art: 233, item: '233.1 (m²)', activa: function (d) { return d.SUBR === 'Geomalla'; }, txt: 'Geomalla biaxial o multiaxial sobre la subrasante, cubierta por la capa granular. Apropiada si 1 ≤ CBR < 3 % o resistencia al corte no drenado de 30 a 90 kPa.', ref: '233.1 · 233.2.1' },
      { nombre: 'Geotextil de separación', art: 231, item: '231.1 (m²)', activa: function (d) { return d.SEP === 'Sí'; }, txt: 'Evita la mezcla entre la subrasante y las capas granulares. Efectivo si CBR ≥ 3 % o resistencia al corte ≥ 90 kPa. Complementa a cualquiera de las soluciones anteriores.', ref: '231.1' },
      { nombre: 'Material de préstamo', art: 210, item: '210.1.2 / 210.2.4', activa: function (d) { return d.PREST === 'Sí'; }, txt: 'Si el material propio no alcanza o no cumple, se trae de una fuente de préstamo; debe cumplir la misma clasificación exigida a la corona.', ref: '210.9.3 · 220.2.1' }
    ],

    normas: [
      { cod: 'INV E-123', que: 'Granulometría (Dmáx, pasa nro. 10, 40 y 200)', ref: '220.2.2 · Tabla 220-1' },
      { cod: 'INV E-125', que: 'Límite líquido', ref: '220.2.2 · Tabla 220-1' },
      { cod: 'INV E-126', que: 'Índice de plasticidad', ref: '220.2.2 · Tabla 220-1' },
      { cod: 'INV E-121', que: 'Contenido de materia orgánica (o UNE 103204)', ref: '220.2.2 · Tabla 220-1' },
      { cod: 'INV E-158', que: 'Sales solubles', ref: '220.2.2' },
      { cod: 'INV E-148', que: 'CBR de laboratorio, con expansión', ref: '220.2.3 · Tabla 220-1' },
      { cod: 'INV E-169', que: 'CBR para decidir geotextil o geomalla', ref: '231.1 · 233.1' },
      { cod: 'INV E-152 / E-170', que: 'Resistencia al corte de la subrasante', ref: '231.1 · 233.1' },
      { cod: 'ASTM D4546', que: 'Expansión libre en edómetro', ref: '220.2.2 · Tabla 220-1' },
      { cod: 'INV E-157', que: 'Índice de colapso', ref: '220.2.2 · Tabla 220-1' },
      { cod: 'INV E-141 / E-142', que: 'Compactación normal / modificada (peso unitario seco máximo)', ref: '220.5 · 230.5.2.2.1' },
      { cod: 'INV E-143', que: 'Corrección por sobretamaños', ref: '230.5.2.2.1' },
      { cod: 'INV E-161, E-162, E-164', que: 'Densidad seca en el terreno', ref: '230.5.2.2.1' },
      { cod: 'INV E-730', que: 'Selección aleatoria de los sitios de ensayo', ref: '230.5.2.2.1' },
      { cod: 'INV E-614', que: 'Compresión inconfinada (suelo-cemento)', ref: 'Tabla 235' }
    ],

    controles: [
      { que: 'Compactación de la corona', criterio: 'GC(90) ≥ 95,0 % con INV E-142, o ≥ 100,0 % con INV E-141', ref: 'ec. 220.4 y 220.6' },
      { que: 'Compactación de subrasante mejorada', criterio: 'GC(90) ≥ 95,0 % (INV E-142); mínimo 5 ensayos por lote', ref: 'ec. 230.3' },
      { que: 'Compactación de suelo-cemento', criterio: 'GC(90) ≥ 98,0 % (INV E-141) o ≥ 95,0 % (INV E-142)', ref: 'ec. 235.6 y 235.8' },
      { que: 'Lote de control', criterio: 'El menor entre 500 m de subrasante en su ancho total, 3 500 m² o lo construido en una jornada', ref: '230.5.2.2.1' },
      { que: 'Cota terminada (mejoramiento)', criterio: 'No varía más de 30 mm de la proyectada; tolerancia solo por debajo', ref: '230.5.2.2' },
      { que: 'Cota terminada (suelo-cemento)', criterio: 'No varía más de 10 mm de la proyectada', ref: '235.5.3' },
      { que: 'Frecuencia de ensayos al material', criterio: 'Granulometría, LL e IP una vez por jornada; CBR y densidad máxima una vez por semana; colapso una vez por mes', ref: 'Tabla 220-1' }
    ],

    verificar: [
      'Manuales de diseño de pavimentos INVIAS aplicables al caso (para el CBR de diseño) [VERIFICAR EN DOCUMENTO LOCAL INVIAS]',
      'Solución para CBR < 1 % (sustitución u otra) [VERIFICAR EN DOCUMENTO LOCAL INVIAS]',
      'Espesor de la capa mejorada o estabilizada: lo fijan los documentos del proyecto'
    ],

    simulador: 'cbr',

    notaEsquema: 'Cambia con SUBR, SEP, ROD, NT, CORTE y TERR: prueba otro valor en la pestaña Caso.',
    claves: function (d) {
      var c = [{ v: 'CBR ≥ 5 %', t: 'mínimo de la corona', ref: '220.2.3.1' }, { v: 'CBR ≥ 3 %', t: 'cimiento, núcleo y geotextil efectivo', ref: '220.2.3.3 · 231.1' }];
      if (d.SUBR === 'Cemento') c.push({ v: 'GC(90) ≥ 98 %', t: 'suelo-cemento con INV E-141', ref: 'ec. 235.6' });
      else if (d.SUBR === 'Mejoramiento') c.push({ v: 'GC(90) ≥ 95 %', t: 'subrasante mejorada, INV E-142', ref: 'ec. 230.3' });
      else c.push({ v: 'GC(90) ≥ 95 %', t: 'corona con INV E-142', ref: 'ec. 220.4' });
      c.push({ v: '≥ 5 ensayos', t: 'de densidad por lote', ref: '230.5.2.2.1' });
      return c;
    },

    esquema: function (d) {
      var trat = d.SUBR || 'Ninguno', rod = d.ROD || 'Flexible', nt = d.NT || 'NT2';
      var x0 = 170, x1 = 870, ySub = 262, hz = 62, yFin = 398;
      var enRelleno = d.TERR === 'Sí' && d.CORTE !== 'Sí';
      var capas = [];
      if (rod === 'Afirmado') capas.push(['Afirmado', 40, 'url(#zAfirm)', 'Afirmado · Art. 311', 'Capa granular de rodadura apoyada directamente sobre la subrasante.', '311']);
      else {
        capas.push(['Subbase granular', 40, 'url(#zSubb)', 'Subbase granular · Art. 320', 'Primera capa granular sobre la subrasante. Ver su ficha para clases y controles.', '320']);
        if (rod !== 'Rígido') capas.push(['Base granular', 32, 'url(#zBase)', 'Base granular · Art. 330', 'Capa granular de soporte de la rodadura.', '330']);
        if (rod === 'Flexible') capas.push(['Mezcla asfáltica', 22, 'url(#zAsf19)', 'Mezcla densa en caliente · Art. 450', 'Rodadura asfáltica; recibe directamente la carga de la llanta.', '450']);
        if (rod === 'TS') capas.push(['Tratamiento superficial', 10, 'url(#zAsf19)', 'Tratamiento superficial · Art. 430', 'Riego de ligante y agregado sobre la base imprimada.', '430']);
        if (rod === 'Rígido') capas.push(['Losa de concreto', 44, 'url(#zConc)', 'Losa de concreto hidráulico · Art. 500', 'La losa reparte la carga en un área amplia antes de llegar a la subbase.', '500']);
      }
      var s = [];
      s.push(tx(x0, 34, 'Subrasante · tratamiento: ' + (trat === 'Ninguno' ? 'ninguno' : trat.toLowerCase()) + (d.SEP === 'Sí' ? ' + geotextil' : ''), 'titulo') +
        tx(x0, 52, enRelleno ? 'Corona de terraplén sobre núcleo compactado' : (d.CORTE === 'Sí' ? 'Subrasante en corte, sobre terreno natural' : 'Subrasante sobre terreno natural'), 'tenue'));

      // fundación (terreno natural o núcleo de terraplén)
      s.push(hot(enRelleno ? 'Núcleo del terraplén' : 'Terreno de fundación',
        enRelleno ? 'Suelo tolerable, adecuado o seleccionado con CBR ≥ 3 % (220.2.3.3). Se compacta con GC(90) ≥ 90 % (INV E-142).' : 'Terreno natural del corte o de la explanación; su conformación y compactación hacen parte de la excavación (210.9.1).',
        enRelleno ? '220.2.3.3 · ec. 220.3' : '210.9.1',
        rc(x0, ySub + hz, x1 - x0, yFin - ySub - hz, enRelleno ? 'url(#zNucleo)' : 'url(#zSuelo)') + rc(x0, ySub + hz, x1 - x0, yFin - ySub - hz, 'url(#zLuz)') +
        tx(x0 + 14, yFin - 14, enRelleno ? 'Núcleo del terraplén · CBR ≥ 3 % (220.2.3.3)' : (d.CORTE === 'Sí' ? 'Terreno natural del corte' : 'Terreno natural'), 'claro')));

      // zona de subrasante con su tratamiento
      var fillZ = { Mejoramiento: 'url(#zMejor)', Cemento: 'url(#zCem)', Geomalla: 'url(#zSuelo)', Ninguno: 'url(#zSuelo)' }[trat];
      var datosZ = {
        Ninguno: ['Subrasante sin tratamiento', enRelleno ? 'Corona del terraplén: suelo adecuado o seleccionado con CBR ≥ 5 %. GC(90) ≥ 95 % con INV E-142 o ≥ 100 % con INV E-141.' : 'Suelo natural conformado y compactado; debe ofrecer el soporte supuesto en el diseño.', enRelleno ? '220.2.3.1 · ec. 220.4 y 220.6' : '210.9.1 · 220.2.3.1'],
        Mejoramiento: ['Subrasante mejorada (Art. 230)', 'Suelo escarificado y mezclado con material de adición; la mezcla debe cumplir los requisitos de suelo seleccionado. GC(90) ≥ 95,0 % (INV E-142). Cota: hasta 30 mm por debajo de la proyectada.', '230.2 · ec. 230.3 · 230.5.2.2'],
        Cemento: ['Suelo-cemento (Art. 235)', 'Suelo mezclado con cemento hidráulico en sitio o en planta. GC(90) ≥ 98,0 % (INV E-141) o ≥ 95,0 % (INV E-142). Cota: ± 10 mm.', 'ec. 235.6 y 235.8 · 235.5.3'],
        Geomalla: ['Subrasante con geomalla (Art. 233)', 'Geomalla biaxial o multiaxial sobre la subrasante, cubierta por la capa granular. Apropiada si 1 ≤ CBR < 3 % o resistencia al corte no drenado de 30 a 90 kPa.', '233.1 · 233.2.1']
      }[trat];
      var deco = '';
      if (trat === 'Mejoramiento') for (var mx = x0 + 120; mx < x1 - 60; mx += 170) deco += '<path d="M' + mx + ' ' + (ySub + 40) + ' a14 9 0 1 1 26 0" fill="none" stroke="var(--z-txt)" stroke-opacity=".45" stroke-width="1.4" marker-end="url(#zFt)"/>';
      if (trat === 'Cemento') for (var cx2 = x0 + 90; cx2 < x1 - 40; cx2 += 120) deco += '<path d="M' + cx2 + ' ' + (ySub + 12) + ' l5 18 l-4 10" stroke="var(--z-txt)" stroke-opacity=".3" fill="none"/>';
      s.push(hot(datosZ[0], datosZ[1], datosZ[2], '<g class="z-sub">' + rc(x0, ySub, x1 - x0, hz, fillZ, ' stroke="var(--z-acento)" stroke-width="2.5"') + rc(x0, ySub, x1 - x0, hz, 'url(#zLuz)') + deco +
        tx(x0 + 14, ySub + 26, { Mejoramiento: 'Subrasante mejorada · suelo + material de adición (230)', Cemento: 'Suelo-cemento · estabilizada con cemento (235)', Geomalla: 'Subrasante blanda estabilizada con geomalla (233)', Ninguno: enRelleno ? 'Corona del terraplén · CBR ≥ 5 % (220.2.3.1)' : 'Subrasante conformada y compactada' }[trat], 'fuerte') + '</g>'));

      // capas superiores
      var y = ySub;
      capas.forEach(function (c) {
        y -= c[1];
        s.push(hot(c[3], c[4], c[5], capa(x0, y, x1 - x0, c[1], c[2]) + (c[1] >= 14 ? tx(x0 + 14, y + c[1] / 2 + 5, c[0], 'claro') : '')));
      });
      var ySup = y;

      // geomalla: nervios en sección y trabazón del agregado
      if (trat === 'Geomalla') {
        var gm = '';
        for (var gx = x0 + 4; gx < x1 - 8; gx += 15) gm += '<rect x="' + gx + '" y="' + (ySub - 3) + '" width="8" height="5" rx="1" fill="var(--z-malla)"/>';
        for (var ax = x0 + 12; ax < x1 - 12; ax += 30) gm += '<circle cx="' + ax + '" cy="' + (ySub - 7) + '" r="5.5" fill="var(--z-grava)" stroke="var(--z-linea)" stroke-width=".6"/>';
        s.push(hot('Geomalla y trabazón', 'Las aberturas de la geomalla confinan las partículas de la capa granular que se apoya encima (trabazón). Geomalla biaxial o multiaxial.', '233.1 · 233.2.1', gm));
      }
      // geotextil de separación
      if (d.SEP === 'Sí') s.push(hot('Geotextil de separación (Art. 231)', 'Impide que los finos de la subrasante contaminen la capa granular. Efectivo con CBR ≥ 3 % o resistencia al corte ≥ 90 kPa.', '231.1', geotextil(x0, x1, ySub - (trat === 'Geomalla' ? 12 : 1)) +
        tx(x0 + 230, ySub - (trat === 'Geomalla' ? 18 : 8), 'Geotextil (231)', 'geo')));

      // carga de tránsito y bulbo de esfuerzos (cualitativo)
      var cxw = 600, nIso = { NT1: 3, NT2: 4, NT3: 5 }[nt] || 4, prof = (ySub - ySup) + hz * (0.25 + 0.3 * (nIso - 3)) + 26;
      var bul = '';
      for (var i = nIso; i >= 1; i--) {
        var di = prof * i / nIso, wi = 34 + di * 0.62;
        var p = 'M' + (cxw - 18) + ' ' + ySup + ' C' + (cxw - wi) + ' ' + (ySup + di * .2) + ' ' + (cxw - wi) + ' ' + (ySup + di) + ' ' + cxw + ' ' + (ySup + di) + ' C' + (cxw + wi) + ' ' + (ySup + di) + ' ' + (cxw + wi) + ' ' + (ySup + di * .2) + ' ' + (cxw + 18) + ' ' + ySup;
        bul += '<path d="' + p + '" fill="var(--z-carga)" fill-opacity=".07" stroke="var(--z-carga)" stroke-width="1.3" stroke-dasharray="' + (i === nIso ? '6 4' : '3 3') + '"/>';
      }
      s.push(hot('Bulbo de esfuerzos · tránsito ' + nt, 'Representación cualitativa: la presión de contacto de la llanta se disipa con la profundidad, de modo que la subrasante recibe solo una fracción. Más isobaras = mayor nivel de tránsito. Los esfuerzos reales se calculan en el diseño estructural.', 'Diseño del pavimento (documentos del proyecto)',
        bul + llanta(cxw, ySup - 38, 34) +
        [-24, -12, 0, 12, 24].map(function (dx) { return '<line x1="' + (cxw + dx) + '" y1="' + (ySup - 2) + '" x2="' + (cxw + dx) + '" y2="' + (ySup + 14) + '" stroke="var(--z-carga)" stroke-width="2" marker-end="url(#zFl)"/>'; }).join('') +
        tx(cxw + 46, ySup - 52, 'Carga de rueda · ' + nt, 'fuerte') + tx(cxw + 46, ySup - 35, 'isobaras cualitativas', 'tenue') +
        tx(x1 - 10, ySub + hz - 8, 'Δσ decrece con la profundidad', 'tenue', 'end')));

      // puntos de control de densidad (sitios al azar, INV E-730)
      var ptos = '', xs = [0.08, 0.27, 0.41, 0.63, 0.86];
      xs.forEach(function (f) { ptos += punto(x0 + f * (x1 - x0), ySub + hz * 0.7, ''); });
      s.push(hot('Densidad en el terreno', 'Sitios elegidos al azar (INV E-730); densidad seca por INV E-161, E-162 o E-164 contra la máxima de INV E-142 (o E-141). Mínimo cinco ensayos por lote.', 'INV E-730 · E-161/162/164 · 230.5.2.2.1', ptos));
      // lote de control
      s.push(hot('Lote de control', 'El lote es la menor área entre 500 m de subrasante en su ancho total, 3 500 m² o lo construido en una jornada.', '230.5.2.2.1 · 220.5', cotaH(x0, x1, ySub + hz + 18, '') + tx((x0 + x1) / 2, ySub + hz + 34, 'Lote: el menor de 500 m · 3 500 m² · una jornada', 'mini2', 'middle')));
      // espesor de la zona
      s.push(hot('Espesor de la capa', 'Lo fijan los documentos del proyecto (no hay un valor general en el artículo).', 'Documentos del proyecto', cotaV(x0 - 8, ySub, ySub + hz, '') + tx(x0 - 4, ySub + hz + 14, 'e', 'mini2', 'end')));
      // cota de subrasante y tolerancia
      var tol = trat === 'Cemento' ? '± 10 mm (235.5.3)' : (trat === 'Mejoramiento' ? '0 / −30 mm, solo por debajo (230.5.2.2)' : 'según el artículo aplicable');
      s.push(hot('Cota de subrasante', 'Tolerancia de cota terminada: ' + tol + '.', trat === 'Cemento' ? '235.5.3' : (trat === 'Mejoramiento' ? '230.5.2.2' : 'Art. 220 / 230 / 235'),
        '<path d="M' + (x1 - 46) + ' ' + (ySub - 1) + ' l-8 -14 h16 z" fill="var(--z-acento)" stroke="var(--z-linea)" stroke-width=".6"/>' + tx(x1 - 60, ySub - 6, '▽ cota', 'mini2', 'end')));

      // regla de CBR con los umbrales verificados
      var rx = 40, ry0 = 96, ry1 = 398, Yc = function (v) { return ry1 - v / 10 * (ry1 - ry0); };
      var reg = rc(rx, ry0, 14, ry1 - ry0, 'url(#zCBRg)', ' rx="4" stroke="var(--z-linea)" stroke-opacity=".5"');
      [[5, 'corona'], [3, 'núcleo · 231'], [1, 'geomalla 233']].forEach(function (u) {
        reg += '<line x1="' + (rx - 4) + '" y1="' + Yc(u[0]) + '" x2="' + (rx + 22) + '" y2="' + Yc(u[0]) + '" stroke="var(--z-txt)" stroke-width="1.4"/>' + tx(rx + 26, Yc(u[0]) + 4, u[0] + ' · ' + u[1], 'mini2');
      });
      reg += tx(rx + 7, ry0 - 10, 'CBR %', 'mini2', 'middle') + tx(rx - 6, ry0 + 4, '10', 'mini2', 'end') + tx(rx - 6, ry1, '0', 'mini2', 'end');
      s.push(hot('Umbrales de CBR', 'CBR ≥ 5 %: corona del terraplén (220.2.3.1). CBR ≥ 3 %: cimiento y núcleo (220.2.3.2 y .3) y geotextil efectivo (231.1). 1 ≤ CBR < 3 %: geomalla apropiada (233.1). CBR < 1 %: fuera de ambos artículos [VERIFICAR EN DOCUMENTO LOCAL INVIAS].', '220.2.3 · 231.1 · 233.1', reg));

      return lamina('Z-01', 'Subrasante', d, s.join(''), 'Lámina técnica de la subrasante');
    }
  };

  /* ==================================================================
   * CAPAS GRANULARES · SUBBASE (Art. 320) Y BASE (Art. 330)
   * Fuentes verificadas: 320.2.1, Tablas 320-1 a 320-3, 320.4.5, 320.4.9,
   * 320.5.2.2.1 a 320.5.2.2.4, ec. 320.3 a 320.6, 320.8; 330.2.1,
   * 330.2.2, Tablas 330-1 a 330-3, 330.4.5, 330.4.8, 330.5.2.2.1 a
   * 330.5.2.2.4, ec. 330.3 a 330.6, 330.8.
   * ================================================================== */
  var CLASE = { NT3: 'A', NT2: 'B', NT1: 'C' };
  var SBG_T = [50, 37.5, 25, 12.5, 9.5, 4.75, 2, 0.425, 0.075];
  var SBG = {
    'SBG-50': [[100, 100], [70, 95], [60, 90], [45, 75], [40, 70], [25, 55], [15, 40], [6, 25], [2, 15]],
    'SBG-38': [null, [100, 100], [75, 95], [55, 85], [45, 75], [30, 60], [20, 45], [8, 30], [2, 15]]
  };
  var BG_T = [37.5, 25, 19, 9.5, 4.75, 2, 0.425, 0.075];
  var BG = {
    'BG-40': [[100, 100], [75, 100], [65, 90], [45, 68], [30, 50], [15, 32], [7, 20], [0, 9]],
    'BG-27': [null, [100, 100], [75, 100], [52, 78], [35, 59], [20, 40], [8, 22], [0, 9]],
    'BG-38': [[100, 100], [70, 100], [60, 90], [45, 75], [30, 60], [20, 45], [10, 30], [5, 15]],
    'BG-25': [null, [100, 100], [70, 100], [50, 80], [35, 65], [20, 45], [10, 30], [5, 15]]
  };

  /* Lámina común de capa granular: vista "en construcción" con la capa
   * superior a medio colocar para dejar visible la superficie controlada. */
  function laminaGranular(d, o) {
    var x0 = 34, x1 = 520, s = [];
    var yS = 330, h = 84, yT = yS - h, yU = yT - 34, xCorte = x0 + 190;
    s.push(tx(x0, 34, o.titulo + ' · clase ' + (CLASE[d.NT] || '?') + ' (' + (d.NT || 'NT?') + ')', 'titulo') + tx(x0, 52, 'Vista en construcción: la capa superior cubre solo una parte', 'tenue'));
    // capa inferior (soporte)
    s.push(hot(o.inf[0], o.inf[1], o.inf[2], capa(x0, yS, x1 - x0, 64, o.inf[3]) + tx(x0 + 12, yS + 38, o.inf[0], 'claro')));
    // la capa controlada, en dos tongadas
    s.push(hot(o.nombre + ' · dos tongadas', 'Espesor compactado por capa entre 100 y 200 mm; si el total supera 200 mm se coloca en dos o más capas de espesor similar.', o.refTongada,
      capa(x0, yT, x1 - x0, h, o.pat, 1.4) + '<line x1="' + x0 + '" y1="' + (yT + h / 2) + '" x2="' + x1 + '" y2="' + (yT + h / 2) + '" stroke="var(--z-linea)" stroke-dasharray="8 4" stroke-opacity=".7"/>' +
      tx(x0 + 12, yT + 26, 'capa 2', 'claro') + tx(x0 + 12, yT + h / 2 + 26, 'capa 1', 'claro') +
      cotaV(x1 + 14, yT, yT + h / 2, '100–200') + cotaV(x1 + 14, yT + h / 2, yS, '')));
    // capa superior a medio colocar
    s.push(hot(o.sup[0], o.sup[1], o.sup[2], capa(x0, yU, xCorte - x0, 34, o.sup[3]) + '<path d="M' + xCorte + ' ' + yU + ' l16 34 h-16 z" fill="' + o.sup[3] + '" stroke="var(--z-linea)" stroke-width=".9"/>' +
      tx(x0 + 10, yU + 22, o.sup[0], 'claro')));
    if (o.imprimacion) s.push(hot('Riego de imprimación (Art. 420)', 'Se aplica sobre la base terminada antes de la capa asfáltica o del tratamiento superficial.', '420.1', '<line x1="' + x0 + '" y1="' + (yT - 1) + '" x2="' + (xCorte + 16) + '" y2="' + (yT - 1) + '" stroke="#e07b00" stroke-width="3.2"/>' + tx(x0 + 8, yU - 6, 'imprimación 420', 'mini2')));
    // regla de 3 m sobre la superficie expuesta
    var xr1 = xCorte + 60, xr2 = x1 - 40;
    s.push(hot('Planicidad · regla de 3 m', 'Regla de 3 m (INV E-793) paralela y perpendicular al eje: variación máxima ' + o.plan + ' en puntos sin cambio de pendiente.', o.refPlan,
      '<rect x="' + xr1 + '" y="' + (yT - 12) + '" width="' + (xr2 - xr1) + '" height="7" rx="2" fill="var(--z-acento)" stroke="var(--z-linea)" stroke-width=".6"/>' +
      '<path d="M' + (xr1 + 40) + ' ' + (yT - 5) + ' v5 M' + (xr2 - 40) + ' ' + (yT - 5) + ' v5" stroke="var(--z-linea)"/>' + tx((xr1 + xr2) / 2, yT - 18, 'regla 3 m · ≤ ' + o.plan, 'mini2', 'middle')));
    // rasante
    s.push(hot('Rasante terminada', 'No debe superar la teórica en ningún punto ni quedar más de 15 mm por debajo. Perfiles cada 20 m (10 m en transiciones de peralte).', o.refRas,
      '<path d="M' + (xCorte + 22) + ' ' + (yT - 2) + ' l-7 -12 h14 z" fill="var(--z-acento)"/>' + tx(xCorte + 34, yT - 30, '0 / −15 mm', 'mini2')));
    // densidad: puntos al azar
    var pts = '';
    [0.48, 0.64, 0.79, 0.92].forEach(function (f) { pts += punto(x0 + f * (x1 - x0), yT + h * 0.3, ''); });
    s.push(hot('Compactación del lote', 'GC(90) ≥ ' + o.gc + ' con INV E-142 (densidad en sitio por INV E-161, E-162 o E-164). Sitios al azar según INV E-730, al menos uno por hectómetro y mínimo cinco por lote. Lote: el menor de 500 m, 3 500 m², una jornada o un mismo material y equipo.', o.refGc, pts));
    // testigo de espesor
    var xc = x0 + 0.48 * (x1 - x0) - 9;
    s.push(hot('Espesor de la capa', 'Espesor medio em ≥ espesor de diseño ed; cada valor ei ≥ 0,90 ed, admitiendo un solo valor entre 0,85 y 0,90 ed.', o.refEsp,
      '<rect x="' + (xc - 8) + '" y="' + (yT + h * 0.55) + '" width="34" height="' + (h * 0.45) + '" fill="var(--z-fondo)" opacity=".55"/>' + cotaV(xc + 9, yT, yS, 'ei', false)));
    // insignia de clase
    s.push(hot('Clase ' + (CLASE[d.NT] || '?') + ' para ' + (d.NT || 'NT?'), o.claseTxt, o.refClase, insignia(x0 + 300, 64, 'Clase ' + (CLASE[d.NT] || '?'), o.claseSub)));
    // curva granulométrica
    s.push(granulometria(628, 92, 244, 210, o.tamices, o.bandas, 'Franjas granulométricas', o.refGran));
    [].concat(o.notaGran).forEach(function (t, i) { s.push(tx(628, 356 + i * 15, t, 'mini2')); });
    return lamina(o.cod, o.nombre, d, s.join(''));
  }

  CCV.FICHAS.subbase = {
    titulo: 'Subbase granular',
    resumen: 'Capa o capas granulares entre la subrasante y la base granular o la capa estabilizada, en todo tipo de pavimento (Art. 320.1).',
    articulos: [320],
    notaEsquema: 'La clase cambia con NT; la capa superior cambia con ROD.',
    claves: function (d) {
      var cl = CLASE[d.NT] || 'A';
      return [{ v: 'Clase ' + cl, t: 'para ' + (d.NT || 'NT3') + ' (uso típico)', ref: 'Tabla 320-1' }, { v: 'CBR ≥ ' + ({ A: 40, B: 30, C: 30 }[cl]) + ' %', t: 'a 4 días de inmersión', ref: 'Tabla 320-2' },
        { v: 'GC(90) ≥ 95 %', t: 'ensayo modificado INV E-142', ref: 'ec. 320.3' }, { v: 'ei ≥ 0,90 ed', t: 'espesor individual', ref: 'ec. 320.6' }];
    },
    rol: function (d) {
      var p = ['En este caso la subbase es la primera capa granular sobre la subrasante' + (d.ROD === 'Rígido' ? ' y sirve de apoyo directo a la losa de concreto.' : ' y soporta la base granular.'),
        'Por tratarse de tránsito ' + (d.NT || '—') + ', el uso típico es la clase ' + (CLASE[d.NT] || '—') + ' (Tabla 320-1), salvo que los documentos del proyecto indiquen otra.'];
      if (d.SEP === 'Sí') p.push('Va separada de la subrasante con geotextil (Art. 231) para que no se contamine con finos.');
      if (d.SUBR === 'Geomalla') p.push('Se apoya sobre la geomalla de la subrasante, que confina sus partículas.');
      return p;
    },
    interacciones: [
      { con: 'Subrasante', txt: 'La subbase se extiende solo después de verificar la cota y la compactación de la capa inferior.' },
      { con: 'Base o losa', txt: 'No se coloca la capa siguiente hasta aprobar la compactación de la subbase.' },
      { con: 'Drenaje', txt: 'No se construye con lluvia ni con temperatura ambiente inferior a 2 °C (320.4.9).' }
    ],
    tipos: {
      intro: 'Tres clases según la calidad de los agregados. Uso típico por nivel de tránsito (Tabla 320-1) y requisitos clave de la Tabla 320-2:',
      filas: [
        { nombre: 'Clase A', criterio: 'Los Ángeles ≤ 50 %, Micro-Deval ≤ 30 %, IP ≤ 6 %, LL ≤ 25 %, equivalente de arena ≥ 25 %, CBR ≥ 40 %', uso: 'NT3', ref: 'Tabla 320-2', nivel: 4, activa: function (d) { return d.NT === 'NT3'; } },
        { nombre: 'Clase B', criterio: 'Los Ángeles ≤ 50 %, Micro-Deval ≤ 35 %, IP ≤ 6 %, LL ≤ 25 %, equivalente de arena ≥ 25 %, CBR ≥ 30 %', uso: 'NT2', ref: 'Tabla 320-2', nivel: 3, activa: function (d) { return d.NT === 'NT2'; } },
        { nombre: 'Clase C', criterio: 'Los Ángeles ≤ 50 %, Micro-Deval sin requisito, IP ≤ 6 %, LL ≤ 25 %, equivalente de arena ≥ 25 %, CBR ≥ 30 %', uso: 'NT1', ref: 'Tabla 320-2', nivel: 2, activa: function (d) { return d.NT === 'NT1'; } }
      ]
    },
    soluciones: [
      { nombre: 'Subbase granular clase A', art: 320, item: '320.1 (m³)', activa: function (d) { return d.NT === 'NT3'; }, txt: 'Para tránsito NT3.', ref: '320.8 · Tabla 320-1' },
      { nombre: 'Subbase granular clase B', art: 320, item: '320.2 (m³)', activa: function (d) { return d.NT === 'NT2'; }, txt: 'Para tránsito NT2.', ref: '320.8 · Tabla 320-1' },
      { nombre: 'Subbase granular clase C', art: 320, item: '320.3 (m³)', activa: function (d) { return d.NT === 'NT1'; }, txt: 'Para tránsito NT1.', ref: '320.8 · Tabla 320-1' },
      { nombre: 'Gradaciones SBG-50 y SBG-38', art: 320, item: '—', activa: function () { return true; }, txt: 'El número indica el tamaño máximo en mm. Tolerancias en producción sobre la fórmula de trabajo: 7 % en tamices gruesos, 6 % en nro. 10 y nro. 40, 3 % en nro. 200.', ref: 'Tabla 320-3' }
    ],
    normas: [
      { cod: 'INV E-218', que: 'Desgaste en la máquina de Los Ángeles', ref: 'Tabla 320-2' },
      { cod: 'INV E-238', que: 'Degradación Micro-Deval', ref: 'Tabla 320-2' },
      { cod: 'INV E-220', que: 'Solidez en sulfatos (sodio ≤ 12 %, magnesio ≤ 18 %)', ref: 'Tabla 320-2' },
      { cod: 'INV E-125 / E-126', que: 'Límite líquido e índice de plasticidad', ref: 'Tabla 320-2' },
      { cod: 'INV E-133', que: 'Equivalente de arena', ref: 'Tabla 320-2' },
      { cod: 'INV E-211', que: 'Terrones de arcilla y partículas deleznables (≤ 2 %)', ref: 'Tabla 320-2' },
      { cod: 'INV E-148', que: 'CBR a 4 días de inmersión', ref: 'Tabla 320-2' },
      { cod: 'INV E-142 / E-143', que: 'Compactación modificada y corrección por sobretamaños', ref: '320.5.2.2.2' },
      { cod: 'INV E-161, E-162, E-164', que: 'Densidad en el terreno', ref: '320.5.2.2.2' },
      { cod: 'INV E-730', que: 'Selección aleatoria de sitios', ref: '320.5.2.2.2' },
      { cod: 'INV E-793', que: 'Regla de 3 m (planicidad)', ref: '320.5.2.2.4' }
    ],
    controles: [
      { que: 'Compactación', criterio: 'GC(90) ≥ 95,0 % se acepta; < 95,0 % se rechaza (INV E-142)', ref: 'ec. 320.3 y 320.4' },
      { que: 'Lote', criterio: 'Menor entre 500 m en el ancho total, 3 500 m², una jornada o un mismo material, equipo y procedimiento; ≥ 1 prueba por hectómetro, mínimo 5 por lote', ref: '320.5.2.2.2' },
      { que: 'Espesor', criterio: 'em ≥ ed; ei ≥ 0,90 ed (se admite un valor ≥ 0,85 ed)', ref: 'ec. 320.5 y 320.6' },
      { que: 'Rasante', criterio: 'Nunca por encima de la teórica; máximo 15 mm por debajo', ref: '320.5.2.2.1' },
      { que: 'Planicidad', criterio: 'Regla de 3 m: variación ≤ 20 mm', ref: '320.5.2.2.4' },
      { que: 'Espesor por tongada', criterio: 'Compactada entre 100 y 200 mm; > 200 mm en dos o más capas', ref: '320.4.5' }
    ],
    verificar: ['Espesor de diseño de la subbase: lo fijan los documentos del proyecto (diseño de pavimento).'],
    esquema: function (d) {
      var sup = d.ROD === 'Rígido' ? ['Losa de concreto (500)', 'La losa se apoya directamente sobre la subbase.', '500', 'url(#zConc)'] : ['Base granular (330)', 'Se extiende una vez aprobada la subbase.', '330', 'url(#zBase)'];
      return laminaGranular(d, {
        cod: 'Z-02', nombre: 'Subbase granular', titulo: 'Subbase granular', pat: 'url(#zSubb)',
        inf: ['Subrasante', 'Debe tener la compactación y las cotas del proyecto antes de extender la subbase.', '320.4.2', d.SUBR === 'Cemento' ? 'url(#zCem)' : 'url(#zSuelo)'],
        sup: sup, refTongada: '320.4.5', plan: '20 mm', refPlan: '320.5.2.2.4 · INV E-793', refRas: '320.5.2.2.1',
        gc: '95,0 %', refGc: 'ec. 320.3 · 320.5.2.2.2', refEsp: 'ec. 320.5 y 320.6', refClase: 'Tablas 320-1 y 320-2',
        claseTxt: 'Uso típico por nivel de tránsito: A para NT3, B para NT2, C para NT1. CBR mínimo 40 % (A) o 30 % (B y C), a 4 días de inmersión.',
        claseSub: 'CBR ≥ ' + ({ A: 40, B: 30, C: 30 }[CLASE[d.NT] || 'A']) + ' %',
        tamices: SBG_T, refGran: 'Tabla 320-3',
        bandas: [
          { n: 'SBG-50', lim: SBG['SBG-50'], cls: 'b1', t: 'Franja SBG-50', c: 'Tamaño máximo 50 mm. Pasa nro. 4: 25–55 %; nro. 200: 2–15 %.', r: 'Tabla 320-3' },
          { n: 'SBG-38', lim: SBG['SBG-38'], cls: 'b2', t: 'Franja SBG-38', c: 'Tamaño máximo 38 mm. Pasa nro. 4: 30–60 %; nro. 200: 2–15 %.', r: 'Tabla 320-3' }
        ],
        notaGran: ['Tolerancia en producción sobre la fórmula:', '7 % gruesos · 6 % nro. 10 y 40 · 3 % nro. 200']
      });
    }
  };

  CCV.FICHAS.base = {
    titulo: 'Base granular',
    resumen: 'Capa granular de soporte directo de la rodadura asfáltica o del tratamiento superficial, colocada sobre la subbase (Art. 330.1).',
    articulos: [330],
    notaEsquema: 'La clase y las franjas cambian con NT; la imprimación aparece si ROD es TS o Flexible.',
    claves: function (d) {
      var cl = CLASE[d.NT] || 'A';
      return [{ v: 'Clase ' + cl, t: 'para ' + (d.NT || 'NT3') + ' (uso típico)', ref: 'Tabla 330-1' }, { v: 'CBR ≥ ' + ({ A: 95, B: 80, C: 80 }[cl]) + ' %', t: 'al grado de compactación exigido', ref: 'Tabla 330-2' },
        { v: 'GC(90) ≥ 98 %', t: 'ensayo modificado INV E-142', ref: 'ec. 330.3' }, { v: '≤ 10 mm', t: 'regla de 3 m', ref: '330.5.2.2.4' }];
    },
    rol: function (d) {
      var p = ['La base granular recibe directamente ' + (d.ROD === 'TS' ? 'el tratamiento superficial' : 'las capas asfálticas') + ' y reparte la carga hacia la subbase.',
        'Para tránsito ' + (d.NT || '—') + ' el uso típico es la clase ' + (CLASE[d.NT] || '—') + ' (Tabla 330-1).' + (d.NT === 'NT3' ? ' En NT3 se debe usar gradación gruesa (BG-40 o BG-27), salvo otra indicación del proyecto (330.2.2).' : '')];
      p.push('Antes de la capa asfáltica o del tratamiento se imprima con emulsión (Art. 420).');
      return p;
    },
    interacciones: [
      { con: 'Subbase', txt: 'Se coloca solo después de nivelar y comprobar la compactación de la subbase (330.4.8).' },
      { con: 'Imprimación', txt: 'La base terminada se imprima (420) para proteger la superficie y adherir la rodadura.' },
      { con: 'Cemento', txt: 'Si el material no cumple la Tabla 330-2 puede tratarse con cemento según el Art. 350.' }
    ],
    tipos: {
      intro: 'Tres clases según la calidad de los agregados (Tabla 330-2). Algunos requisitos que las diferencian:',
      filas: [
        { nombre: 'Clase A', criterio: 'Los Ángeles ≤ 35 % (500 rev.), Micro-Deval ≤ 25 %, 10 % de finos en seco ≥ 90 kN, IP = 0, caras fracturadas: una ≥ 90 %, dos ≥ 85 %, CBR ≥ 95 %', uso: 'NT3', ref: 'Tabla 330-2', nivel: 4, activa: function (d) { return d.NT === 'NT3'; } },
        { nombre: 'Clase B', criterio: 'Los Ángeles ≤ 40 %, Micro-Deval ≤ 30 %, 10 % de finos en seco ≥ 70 kN, IP = 0, caras fracturadas: una ≥ 70 %, dos ≥ 50 %, CBR ≥ 80 %', uso: 'NT2', ref: 'Tabla 330-2', nivel: 3, activa: function (d) { return d.NT === 'NT2'; } },
        { nombre: 'Clase C', criterio: 'Los Ángeles ≤ 40 %, LL ≤ 25 %, IP ≤ 3 %, una cara fracturada ≥ 50 %, CBR ≥ 80 %', uso: 'NT1', ref: 'Tabla 330-2', nivel: 2, activa: function (d) { return d.NT === 'NT1'; } }
      ]
    },
    soluciones: [
      { nombre: 'Base granular clase A', art: 330, item: '330.1 (m³)', activa: function (d) { return d.NT === 'NT3'; }, txt: 'Para tránsito NT3.', ref: '330.8 · Tabla 330-1' },
      { nombre: 'Base granular clase B', art: 330, item: '330.2 (m³)', activa: function (d) { return d.NT === 'NT2'; }, txt: 'Para tránsito NT2.', ref: '330.8 · Tabla 330-1' },
      { nombre: 'Base granular clase C', art: 330, item: '330.3 (m³)', activa: function (d) { return d.NT === 'NT1'; }, txt: 'Para tránsito NT1.', ref: '330.8 · Tabla 330-1' },
      { nombre: 'Gradación gruesa (BG-40, BG-27)', art: 330, item: '—', activa: function (d) { return d.NT === 'NT3'; }, txt: 'Obligatoria en NT3 salvo otra indicación del proyecto.', ref: '330.2.2 · Tabla 330-3' },
      { nombre: 'Gradación fina (BG-38, BG-25)', art: 330, item: '—', activa: function () { return false; }, txt: 'Alternativa cuando el proyecto la defina (no para NT3 por defecto).', ref: 'Tabla 330-3' }
    ],
    normas: [
      { cod: 'INV E-218', que: 'Los Ángeles a 500 y 100 revoluciones', ref: 'Tabla 330-2' },
      { cod: 'INV E-238', que: 'Micro-Deval', ref: 'Tabla 330-2' },
      { cod: 'INV E-224', que: '10 % de finos (seco y relación húmedo/seco)', ref: 'Tabla 330-2' },
      { cod: 'INV E-220', que: 'Solidez en sulfatos', ref: 'Tabla 330-2' },
      { cod: 'INV E-125 / E-126', que: 'Límite líquido e índice de plasticidad', ref: 'Tabla 330-2' },
      { cod: 'INV E-133 / E-235', que: 'Equivalente de arena (≥ 30 %) y azul de metileno (≤ 10)', ref: 'Tabla 330-2' },
      { cod: 'INV E-230 / E-227', que: 'Alargamiento y aplanamiento (≤ 35 %) · caras fracturadas', ref: 'Tabla 330-2' },
      { cod: 'INV E-239', que: 'Angularidad de la fracción fina', ref: 'Tabla 330-2' },
      { cod: 'INV E-148', que: 'CBR a 4 días de inmersión', ref: 'Tabla 330-2' },
      { cod: 'INV E-142 / E-143', que: 'Compactación modificada y sobretamaños', ref: '330.5.2.2.2' },
      { cod: 'INV E-730 · E-793', que: 'Sitios al azar · regla de 3 m', ref: '330.5.2.2' }
    ],
    controles: [
      { que: 'Compactación', criterio: 'GC(90) ≥ 98 % se acepta; < 98 % se rechaza', ref: 'ec. 330.3 y 330.4' },
      { que: 'Lote', criterio: 'Menor entre 500 m, 3 500 m², una jornada o un mismo material y equipo; mínimo 5 ensayos', ref: '330.5.2.2.2' },
      { que: 'Espesor', criterio: 'em ≥ ed; ei ≥ 0,90 ed (un valor ≥ 0,85 ed)', ref: 'ec. 330.5 y 330.6' },
      { que: 'Rasante', criterio: 'Nunca por encima de la teórica; máximo 15 mm por debajo', ref: '330.5.2.2.1' },
      { que: 'Planicidad', criterio: 'Regla de 3 m: variación ≤ 10 mm', ref: '330.5.2.2.4' },
      { que: 'Limitaciones', criterio: 'No con lluvia ni con temperatura ambiente < 2 °C', ref: '330.4.8' }
    ],
    verificar: ['Espesor de diseño de la base: lo fijan los documentos del proyecto.'],
    esquema: function (d) {
      var gruesa = d.NT === 'NT3';
      var sup = d.ROD === 'TS' ? ['Tratamiento superficial (430)', 'Se construye sobre la base imprimada.', '430', 'url(#zAsf19)'] : ['Mezcla asfáltica (450)', 'Se coloca sobre la base imprimada.', '450', 'url(#zAsf19)'];
      return laminaGranular(d, {
        cod: 'Z-03', nombre: 'Base granular', titulo: 'Base granular', pat: 'url(#zBase)', imprimacion: d.ROD === 'TS' || d.ROD === 'Flexible',
        inf: ['Subbase granular', 'Capa de apoyo; debe estar nivelada y con su compactación aprobada (330.4.8).', '320 · 330.4.8', 'url(#zSubb)'],
        sup: sup, refTongada: '330.4.5', plan: '10 mm', refPlan: '330.5.2.2.4 · INV E-793', refRas: '330.5.2.2.1',
        gc: '98 %', refGc: 'ec. 330.3 · 330.5.2.2.2', refEsp: 'ec. 330.5 y 330.6', refClase: 'Tablas 330-1 y 330-2',
        claseTxt: 'Uso típico: A para NT3, B para NT2, C para NT1. CBR ≥ 95 % (A) o ≥ 80 % (B y C), al grado de compactación exigido y tras 4 días de inmersión.',
        claseSub: 'CBR ≥ ' + ({ A: 95, B: 80, C: 80 }[CLASE[d.NT] || 'A']) + ' %',
        tamices: BG_T, refGran: 'Tabla 330-3',
        bandas: gruesa ? [
          { n: 'BG-40 (gruesa)', lim: BG['BG-40'], cls: 'b1', t: 'Franja BG-40', c: 'Gradación gruesa. Pasa nro. 4: 30–50 %; nro. 200: 0–9 %.', r: 'Tabla 330-3' },
          { n: 'BG-27 (gruesa)', lim: BG['BG-27'], cls: 'b2', t: 'Franja BG-27', c: 'Gradación gruesa. Pasa nro. 4: 35–59 %; nro. 200: 0–9 %.', r: 'Tabla 330-3' }
        ] : [
          { n: 'BG-40 (gruesa)', lim: BG['BG-40'], cls: 'b1', t: 'Franja BG-40', c: 'Gradación gruesa. Pasa nro. 4: 30–50 %; nro. 200: 0–9 %.', r: 'Tabla 330-3' },
          { n: 'BG-38 (fina)', lim: BG['BG-38'], cls: 'b2', t: 'Franja BG-38', c: 'Gradación fina. Pasa nro. 4: 30–60 %; nro. 200: 5–15 %.', r: 'Tabla 330-3' }
        ],
        notaGran: gruesa ? ['NT3: gradación gruesa, salvo otra', 'indicación del proyecto (330.2.2).'] : ['El proyecto define la gradación', 'por emplear (330.2.1).']
      });
    }
  };

  /* ==================================================================
   * MEZCLA ASFÁLTICA EN CALIENTE · MDC-19 Y MDC-25 (Art. 450)
   * Fuentes: Tablas 450-1, 450-6, 450-7, 450-13, 450-14; ec. 450.8 a
   * 450.11; 450.5.2.5.4, .7, .8, .9, .12; 450.8.
   * ================================================================== */
  var GCMIN = { rodadura: { NT1: '94,0', NT2: '94,0', NT3: '93,0' }, intermedia: { NT1: '92,0', NT2: '92,0', NT3: '92,0' } };
  function fichaMezcla(vis) {
    var rodad = vis === 'mdc19';
    var tipo = rodad ? 'MDC-19' : 'MDC-25', papel = rodad ? 'rodadura' : 'intermedia';
    return {
      titulo: 'Mezcla densa en caliente ' + tipo,
      resumen: 'Concreto asfáltico de gradación continua, elaborado, colocado y compactado en caliente (Art. 450.1). En este caso actúa como capa ' + papel + '.',
      articulos: [450, 421, 420],
      notaEsquema: 'La capa intermedia y el riego de liga aparecen con CAPAS = 2; el GC mínimo resaltado cambia con NT.',
      claves: function (d) {
        return [{ v: rodad ? '40–60 mm' : '> 50 mm', t: 'espesor compacto típico de ' + tipo + ' como ' + papel, ref: 'Tabla 450-6' },
          { v: 'GC ≥ ' + GCMIN[papel][d.NT || 'NT2'] + ' %', t: 'grado de compactación mínimo ' + (d.NT || ''), ref: 'Tabla 450-13' },
          { v: 'ei ≥ 0,98 ed', t: 'espesor individual', ref: 'ec. 450.11' }].concat(rodad ? [{ v: '≥ 0,9 mm', t: 'profundidad media de textura', ref: '450.5.2.5.7' }] : []);
      },
      rol: function (d) {
        var p = [rodad ? 'La MDC-19 es la capa de rodadura: recibe directamente las llantas, debe ser impermeable, lisa y con buena resistencia al deslizamiento.' : 'La MDC-25 es la capa intermedia: aporta capacidad estructural bajo la rodadura y se liga a ella con riego de liga (Art. 421).'];
        p.push(d.CAPAS === '2' ? 'Este caso tiene dos capas asfálticas: MDC-25 intermedia + riego de liga + MDC-19 de rodadura, sobre la base imprimada.' : 'Este caso tiene una sola capa asfáltica (MDC-19) sobre la base imprimada.');
        p.push('El tipo de asfalto lo indican los documentos del proyecto; la Tabla 450-7 orienta la elección según el tránsito ' + (d.NT || '') + ' y la temperatura media anual de la región.');
        return p;
      },
      interacciones: [
        { con: 'Base granular', txt: 'Se coloca sobre la base imprimada (Art. 420).' },
        { con: rodad ? 'Capa intermedia' : 'Rodadura', txt: 'Entre capas asfálticas va riego de liga (Art. 421).' },
        { con: 'Seguridad vial', txt: 'La textura y la fricción de la rodadura se controlan por lote (450.5.2.5.7 y .8).' }
      ],
      tipos: {
        intro: 'Tipos de mezcla de gradación continua (Tabla 450-1) y uso según capa y espesor compacto (Tabla 450-6):',
        filas: [
          { nombre: 'MDC · densas', criterio: 'Rodadura 30–40 mm: MDC-10 · 40–60 mm: MDC-19 · > 60 mm: MDC-25 o MDC-19 · intermedia > 50 mm: MDC-25', uso: 'Rodadura e intermedia', ref: 'Tabla 450-6', nivel: 4, activa: function () { return true; } },
          { nombre: 'MSC · semidensas', criterio: 'Rodadura MSC-19 · intermedia MSC-25 · base > 75 mm y bacheos', uso: 'Rodadura, intermedia, base', ref: 'Tabla 450-6', nivel: 3 },
          { nombre: 'MGC · gruesas', criterio: 'Base > 75 mm y bacheos (MGC-25, MGC-38)', uso: 'Base y bacheo', ref: 'Tabla 450-6', nivel: 2 },
          { nombre: 'MAM · alto módulo', criterio: 'Base 60–130 mm (MAM-25); rodadura > 60 mm (MAM-19); requisitos de módulo y fatiga de la Tabla 450-10', uso: 'Capas especiales', ref: 'Tablas 450-6 y 450-10', nivel: 1 }
        ]
      },
      soluciones: [
        { nombre: 'Mezcla densa en caliente tipo MDC-19', art: 450, item: '450.2 (m³)', activa: function () { return rodad; }, txt: 'Capa de rodadura del caso.', ref: '450.8' },
        { nombre: 'Mezcla densa en caliente tipo MDC-25', art: 450, item: '450.1 (m³)', activa: function (d) { return !rodad || d.CAPAS === '2'; }, txt: 'Capa intermedia (solo con dos capas). Si un mismo tipo se usa en dos capas, se separan los ítems (450.1.1 rodadura, 450.1.2 intermedia).', ref: '450.8 · Nota' },
        { nombre: 'Riego de liga', art: 421, item: '421.1 (m²)', activa: function (d) { return d.CAPAS === '2'; }, txt: 'Adhiere la rodadura a la capa intermedia.', ref: '421.8' },
        { nombre: 'Riego de imprimación', art: 420, item: '420.1 (m²)', activa: function () { return true; }, txt: 'Sobre la base granular antes de la primera capa asfáltica.', ref: '420.8' }
      ],
      normas: [
        { cod: 'INV E-733, E-734, E-746, E-787, E-802', que: 'Densidad de la capa compactada (E-746 nuclear solo si mide el espesor total)', ref: '450.5.2.5.3' },
        { cod: 'INV E-735 / E-803', que: 'Gravedad específica máxima Gmm', ref: '450.5.2.5.3' },
        { cod: 'INV E-758', que: 'Extracción de testigos', ref: '450.5.2.5.3' },
        { cod: 'INV E-791', que: 'Profundidad de textura (círculo de arena)', ref: '450.5.2.5.7' },
        { cod: 'INV E-792', que: 'Péndulo británico (resistencia al deslizamiento)', ref: '450.5.2.5.8' },
        { cod: 'INV E-794', que: 'Regularidad superficial (IRI)', ref: '450.5.2.5.9' },
        { cod: 'INV E-797', que: 'Deflexiones (homogeneidad, no aceptación)', ref: '450.5.2.5.12' },
        { cod: 'INV E-823', que: 'Método de redondeo', ref: '450.5.2.5.3' }
      ],
      controles: [
        { que: 'Compactación', criterio: 'GC(90) ≥ GCmín: rodadura 94,0 / 94,0 / 93,0 % e intermedia 92,0 % para NT1 / NT2 / NT3', ref: 'ec. 450.8 · Tabla 450-13' },
        { que: 'Espesor', criterio: 'em ≥ ed y ei ≥ 0,98 ed; en rodadura se fresa y repone o se añade capa de 50 mm; en intermedia, em < 0,98 ed se rechaza', ref: 'ec. 450.10 y 450.11 · 450.5.2.5.4' },
        { que: 'Textura (rodadura)', criterio: 'Profundidad media ≥ la del proyecto y nunca < 0,9 mm; ningún valor 20 % por debajo', ref: '450.5.2.5.7' },
        { que: 'Fricción (rodadura)', criterio: 'Péndulo británico mínimo 45 / 50 / 50 en secciones normales y 50 / 55 / 60 en curvas de radio < 200 m, glorietas, intersecciones o pendientes ≥ 5 % (NT1 / NT2 / NT3)', ref: 'Tabla 450-14' },
        { que: 'Regularidad', criterio: 'IRI medido de forma continua en toda la obra', ref: '450.5.2.5.9' }
      ],
      verificar: ['Límites de IRI por hectómetro para la capa de rodadura [VERIFICAR EN DOCUMENTO LOCAL INVIAS] (450.5.2.5.9).', 'Tipo de asfalto definitivo y espesores de diseño: documentos del proyecto (Tabla 450-7 es una guía).'],
      esquema: function (d) {
        var dos = d.CAPAS === '2', s = [], x0 = 34, x1 = 560, nt = d.NT || 'NT2';
        s.push(tx(x0, 34, 'Mezcla asfáltica en caliente · ' + (dos ? 'MDC-19 sobre MDC-25' : 'MDC-19 sobre base'), 'titulo') + tx(x0, 52, 'Capa resaltada: ' + tipo + ' (' + papel + ')', 'tenue'));
        var y = 360;
        var lst = [['Base granular', 46, 'url(#zBase)', 'Base granular (330)', 'Capa de apoyo imprimada.', '330', 'base']];
        if (dos) lst.push(['MDC-25 · intermedia', 40, 'url(#zAsf25)', 'MDC-25 · capa intermedia', 'Espesor compacto > 50 mm (Tabla 450-6). GCmín 92,0 % (Tabla 450-13).', 'Tablas 450-6 y 450-13', 'mdc25']);
        lst.push(['MDC-19 · rodadura', 32, 'url(#zAsf19)', 'MDC-19 · rodadura', 'Espesor compacto 40–60 mm, o > 60 mm (Tabla 450-6). GCmín ' + GCMIN.rodadura[nt] + ' % para ' + nt + ' (Tabla 450-13).', 'Tablas 450-6 y 450-13', 'mdc19']);
        var yTop = 0;
        lst.forEach(function (c, i) {
          var yy = y - c[1];
          var foco = c[6] === vis;
          s.push(hot(c[3], c[4], c[5], capa(x0, yy, x1 - x0, c[1], c[2], foco ? 2.6 : .9) + (foco ? rc(x0, yy, x1 - x0, c[1], 'none', ' stroke="var(--z-acento)" stroke-width="2.6"') : '') + tx(x0 + 12, yy + c[1] / 2 + 5, c[0], 'claro')));
          if (i === 0) s.push(hot('Riego de imprimación (Art. 420)', 'Emulsión sobre la base granular antes de la primera capa asfáltica.', '420.1', '<line x1="' + x0 + '" y1="' + yy + '" x2="' + x1 + '" y2="' + yy + '" stroke="#e07b00" stroke-width="3"/>'));
          if (i === 1 && dos) s.push(hot('Riego de liga (Art. 421)', 'Adhiere la rodadura a la capa intermedia.', '421.1', '<line x1="' + x0 + '" y1="' + yy + '" x2="' + x1 + '" y2="' + yy + '" stroke="#ffb703" stroke-width="3" stroke-dasharray="7 4"/>'));
          y = yy; yTop = yy;
        });
        // compactador de rodillo
        s.push(hot('Compactación en caliente', 'La densidad se controla por lote contra Gmm: GC(90) ≥ GCmín de la Tabla 450-13.', 'ec. 450.8 · Tabla 450-13',
          '<g><rect x="' + (x0 + 34) + '" y="' + (yTop - 78) + '" width="74" height="34" rx="6" fill="#f2a900" stroke="var(--z-linea)"/><rect x="' + (x0 + 84) + '" y="' + (yTop - 98) + '" width="26" height="22" rx="3" fill="#2f5d8a"/>' +
          '<circle cx="' + (x0 + 48) + '" cy="' + (yTop - 22) + '" r="22" fill="#8b9198" stroke="var(--z-linea)"/><circle cx="' + (x0 + 112) + '" cy="' + (yTop - 22) + '" r="22" fill="#8b9198" stroke="var(--z-linea)"/>' +
          '<path d="M' + (x0 + 30) + ' ' + (yTop - 22) + ' h36 M' + (x0 + 94) + ' ' + (yTop - 22) + ' h36" stroke="var(--z-linea)" stroke-opacity=".5"/></g>' + tx(x0 + 150, yTop - 64, 'rodillo', 'mini2')));
        // círculo de arena (textura)
        s.push(hot('Textura superficial', 'Profundidad media de textura por el método del círculo de arena (INV E-791): mínimo la del proyecto y nunca menos de 0,9 mm. Tres puntos por lote (cinco si uno falla).', '450.5.2.5.7',
          '<ellipse cx="' + (x0 + 260) + '" cy="' + (yTop - 4) + '" rx="34" ry="7" fill="var(--z-arena)" stroke="var(--z-linea)"/>' + tx(x0 + 260, yTop - 18, 'círculo de arena', 'mini2', 'middle')));
        // péndulo británico
        var px = x0 + 380, py = yTop - 92;
        s.push(hot('Resistencia al deslizamiento', 'Péndulo británico (INV E-792) en 3 puntos por lote en tangente y 1 por curva o zona singular. Mínimos ' + ({ NT1: '45 / 50', NT2: '50 / 55', NT3: '50 / 60' }[nt]) + ' (sección normal / curvas, glorietas, intersecciones) para ' + nt + '.', 'Tabla 450-14 · 450.5.2.5.8',
          '<path d="M' + (px - 30) + ' ' + (yTop) + ' L' + (px - 12) + ' ' + py + ' L' + (px + 12) + ' ' + py + ' L' + (px + 30) + ' ' + yTop + '" fill="none" stroke="var(--z-txt)" stroke-width="2"/>' +
          '<circle cx="' + px + '" cy="' + py + '" r="4" fill="var(--z-txt)"/><path d="M' + px + ' ' + py + ' L' + (px + 40) + ' ' + (yTop - 10) + '" stroke="var(--z-carga)" stroke-width="3"/><rect x="' + (px + 34) + '" y="' + (yTop - 14) + '" width="16" height="9" rx="2" fill="var(--z-carga)"/>' +
          tx(px, py - 10, 'péndulo', 'mini2', 'middle')));
        // testigo extraído
        var tx0 = x1 - 70, tw = 40, ht = 360 - yTop;
        s.push(hot('Testigo (núcleo)', 'Testigos por INV E-758 en los puntos del lote: densidad vs Gmm y espesor. em ≥ ed (ec. 450.10) y cada ei ≥ 0,98 ed (ec. 450.11).', 'ec. 450.10 y 450.11 · 450.5.2.5.4',
          rc(tx0 - 4, yTop, tw + 8, ht, 'var(--z-fondo)', ' opacity=".85"') +
          '<g transform="translate(' + (tx0 + 6) + ' ' + (yTop - 150) + ')">' +
          (dos ? capa(0, 72 - 40, tw, 40, 'url(#zAsf25)') : '') + capa(0, 72 - (dos ? 72 : 32), tw, 32, 'url(#zAsf19)') +
          '<ellipse cx="' + (tw / 2) + '" cy="' + (72 - (dos ? 72 : 32)) + '" rx="' + (tw / 2) + '" ry="5" fill="#555"/><ellipse cx="' + (tw / 2) + '" cy="72" rx="' + (tw / 2) + '" ry="5" fill="var(--z-asfalto)" stroke="var(--z-linea)"/>' +
          cotaV(tw + 14, 72 - (dos ? 72 : 32), 72, 'ei') + '</g>' +
          '<path d="M' + (tx0 + 26) + ' ' + (yTop - 70) + ' V' + (yTop - 8) + '" stroke="var(--z-txt)" stroke-dasharray="3 3" marker-start="url(#zFt)"/>' + tx(tx0 + 26, yTop - 120, 'testigo', 'mini2', 'middle')));
        // tabla de GC mínimo por NT
        var gx = 600, gy = 96, cols = ['NT1', 'NT2', 'NT3'], filas = [['Rodadura', 'rodadura'], ['Intermedia', 'intermedia']];
        var tb = rc(gx, gy, 270, 108, 'var(--z-panel)', ' rx="8" stroke="var(--z-linea)" stroke-opacity=".5"') + tx(gx + 12, gy + 22, 'GC mínimo (%) · Tabla 450-13', 'fuerte');
        cols.forEach(function (c, j) { tb += tx(gx + 140 + j * 44, gy + 44, c, 'mini2' + (c === nt ? ' fuerte' : ''), 'middle'); });
        filas.forEach(function (f, i) {
          var yy = gy + 66 + i * 24;
          if (f[1] === papel) tb += rc(gx + 6, yy - 16, 258, 22, 'var(--z-acento)', ' rx="5" opacity=".22"');
          tb += tx(gx + 12, yy, f[0], 'mini2');
          cols.forEach(function (c, j) { tb += (c === nt && f[1] === papel ? rc(gx + 122 + j * 44, yy - 15, 36, 20, 'var(--z-acento)', ' rx="4"') : '') + tx(gx + 140 + j * 44, yy, GCMIN[f[1]][c], 'mini2' + (c === nt && f[1] === papel ? ' insig' : ''), 'middle'); });
        });
        s.push(hot('GC mínimo por capa y tránsito', 'Rodadura: 94,0 % (NT1 y NT2) y 93,0 % (NT3). Intermedia: 92,0 %. Base asfáltica: 91,0 % (NT2 y NT3).', 'Tabla 450-13', tb));
        // tabla 450-6 espesor vs tipo
        var ey = 232, eb = rc(gx, ey, 270, 120, 'var(--z-panel)', ' rx="8" stroke="var(--z-linea)" stroke-opacity=".5"') + tx(gx + 12, ey + 22, 'Espesor compacto · Tabla 450-6', 'fuerte');
        [['Rodadura 40–60 mm', 'MDC-19, MSC-19', rodad], ['Rodadura > 60 mm', 'MDC-25, MDC-19…', false], ['Intermedia > 50 mm', 'MDC-25, MSC-25', !rodad]].forEach(function (f, i) {
          var yy = ey + 46 + i * 24;
          if (f[2]) eb += rc(gx + 6, yy - 16, 258, 22, 'var(--z-acento)', ' rx="5" opacity=".22"');
          eb += tx(gx + 12, yy, f[0], 'mini2') + tx(gx + 258, yy, f[1], 'mini2', 'end');
        });
        s.push(hot('Tipo de mezcla según capa y espesor', 'Rodadura 30–40 mm: MDC-10; 40–60 mm: MDC-19 o MSC-19; > 60 mm: MDC-25, MDC-19, MSC-19 o MAM-19. Intermedia > 50 mm: MDC-25 o MSC-25.', 'Tabla 450-6', eb));
        return lamina(rodad ? 'Z-04' : 'Z-05', 'Mezcla ' + tipo, d, s.join(''));
      }
    };
  }
  CCV.FICHAS.mdc19 = fichaMezcla('mdc19');
  CCV.FICHAS.mdc25 = fichaMezcla('mdc25');

  /* ==================================================================
   * PAVIMENTO RÍGIDO · LOSA DE CONCRETO HIDRÁULICO (Art. 500)
   * Fuentes: 500.1, 500.2.2.1 (pasadores), 500.2.2.2 (barras de amarre),
   * 500.2.2.2.3 (guía de refuerzo), Tabla 500-8 (MR sugerido), 500.5.3.2
   * (espesor, ec. 500.1 y 500.2), 500.5.3.4 (textura), 500.8.
   * ================================================================== */
  var MR = { NT1: '3,8', NT2: '4,0', NT3: '4,2' };
  CCV.FICHAS.losa = {
    titulo: 'Losa de concreto hidráulico',
    resumen: 'Capa de rodadura de concreto hidráulico con sus juntas, pasadores, barras de amarre, curado y sello (Art. 500.1).',
    articulos: [500],
    notaEsquema: 'El módulo de rotura resaltado cambia con NT.',
    claves: function (d) {
      return [{ v: 'MR ≥ ' + (MR[d.NT] || '4,0') + ' MPa', t: 'módulo de rotura a 28 d sugerido (' + (d.NT || 'NT2') + ')', ref: 'Tabla 500-8' },
        { v: '≤ 350 m²', t: 'sublote; 2 núcleos por sublote', ref: '500.5.3.2' }, { v: '2–7 mm', t: 'déficit de espesor del lote aceptado con descuento', ref: 'ec. 500.1' }];
    },
    rol: function (d) {
      return ['La losa es la rodadura y el elemento estructural principal: por su rigidez reparte la carga en un área amplia, por lo que la subbase recibe presiones bajas.',
        'En este caso se apoya sobre subbase granular clase ' + (CLASE[d.NT] || '—') + ' (Art. 320). Para tránsito ' + (d.NT || '—') + ' la Tabla 500-8 sugiere un módulo de rotura mínimo de ' + (MR[d.NT] || '—') + ' MPa a 28 días (INV E-414).',
        'Las juntas transversales llevan pasadores (barras de transferencia) y las longitudinales, barras de amarre; luego se cortan y sellan.'];
    },
    interacciones: [
      { con: 'Subbase', txt: 'Soporte uniforme de la losa (Art. 320).' },
      { con: 'Acero', txt: 'El acero de losas reforzadas se paga por el Art. 640 (500.7).' },
      { con: 'Drenaje', txt: 'El sello de juntas impide la entrada de agua a la subbase.' }
    ],
    tipos: {
      intro: 'Tipos de pavimento de concreto que contempla el artículo (500.1, 500.9):',
      filas: [
        { nombre: 'Convencional con juntas', criterio: 'Losas rectangulares o cuadradas sin malla de refuerzo, con juntas transversales y longitudinales', uso: 'Caso típico', ref: '500.9.1.1', nivel: 4, activa: function () { return true; } },
        { nombre: 'Con juntas y losas reforzadas', criterio: 'Se sugiere al menos una parrilla si la relación largo/ancho > 1,25, la losa es irregular o su longitud supera 5,5 veces el radio relativo de rigidez', uso: 'Losas especiales', ref: '500.2.2.2.3', nivel: 3 },
        { nombre: 'Continuamente reforzado', criterio: 'Refuerzo longitudinal continuo', uso: 'Según diseño', ref: '500.1', nivel: 2 },
        { nombre: 'Sobrelosas', criterio: 'Sobre pavimento de concreto, asfáltico o compuesto, adheridas o no adheridas', uso: 'Rehabilitación', ref: '500.1', nivel: 1 }
      ]
    },
    soluciones: [
      { nombre: 'Pavimento de concreto hidráulico', art: 500, item: '500.1 (m³)', activa: function () { return true; }, txt: 'Incluye pasadores, barras de unión, curado y sello de juntas.', ref: '500.7 · 500.8' },
      { nombre: 'Concreto de fraguado rápido (fast track)', art: 500, item: '500.2 (m³)', activa: function () { return false; }, txt: 'El proyecto define la edad a la que se alcanza la resistencia de diseño.', ref: '500.8 · Nota' }
    ],
    normas: [
      { cod: 'INV E-414 / NTC 2871', que: 'Resistencia a la flexión (módulo de rotura)', ref: 'Tabla 500-8 · 500.5.2.8' },
      { cod: 'INV E-410 / NTC 673', que: 'Resistencia a la compresión', ref: '500.5.2.8' },
      { cod: 'INV E-404 / NTC 396', que: 'Asentamiento', ref: 'Tabla 500-8' },
      { cod: 'INV E-418 / NTC 3658', que: 'Extracción de núcleos', ref: '500.5.3.2' },
      { cod: 'INV E-419', que: 'Longitud (espesor) de núcleos', ref: '500.5.3.2' },
      { cod: 'INV E-791', que: 'Profundidad de textura (círculo de arena)', ref: '500.5.3.4' },
      { cod: 'INV E-730', que: 'Sitios al azar', ref: '500.5.3.4' }
    ],
    controles: [
      { que: 'Espesor por sublote', criterio: 'Promedio de 2 núcleos < ed − 10 mm, o un núcleo < ed − 15 mm: demoler y reconstruir el sublote', ref: '500.5.3.2' },
      { que: 'Espesor del lote', criterio: 'em < ed − 2 mm hasta ed − 7 mm: se acepta con descuento D = 1 − ((em + 2)/ed)²; em < ed − 7 mm: demoler', ref: 'ec. 500.1 y 500.2' },
      { que: 'Núcleos', criterio: 'Sublotes ≤ 350 m² (mínimo 3 por lote), 2 núcleos cada uno, a los 15 días', ref: '500.5.3.2' },
      { que: 'Barras de transferencia', criterio: 'Desplazamientos máximos en planta y perfil del numeral 500.2.2.1.1', ref: '500.5.3.3' },
      { que: 'Textura', criterio: 'Círculo de arena en sitios al azar que no coincidan con juntas, mínimo 3 por lote', ref: '500.5.3.4' }
    ],
    verificar: ['La Tabla 500-8 remite a una fe de erratas del INVIAS: confirmar los valores de módulo de rotura en el documento local [VERIFICAR EN DOCUMENTO LOCAL INVIAS].', 'Valores mínimos de fricción (Tabla 500-12) e IRI (Tabla 500-13) [VERIFICAR EN DOCUMENTO LOCAL INVIAS].', 'Espesor de losa, modulación y diámetro de pasadores: diseño del proyecto.'],
    esquema: function (d) {
      var s = [], nt = d.NT || 'NT2';
      s.push(tx(34, 34, 'Losa de concreto hidráulico · planta y sección', 'titulo') + tx(34, 52, 'Juntas con pasadores (transversales) y barras de amarre (longitudinal)', 'tenue'));
      // planta
      var px0 = 40, py0 = 74, pw = 520, ph = 150, nl = 3, lw = pw / nl;
      var pl = '';
      for (var i = 0; i < nl; i++) for (var j = 0; j < 2; j++) pl += capa(px0 + i * lw, py0 + j * ph / 2, lw, ph / 2, 'url(#zConc)', .8);
      s.push(hot('Losas (planta)', 'Modulación según diseño. Si la relación largo/ancho supera 1,25 o la losa es irregular, la guía del artículo sugiere al menos una parrilla de refuerzo.', '500.2.2.2.3', pl));
      var pas = '';
      for (var k = 1; k < nl; k++) {
        var xj = px0 + k * lw;
        pas += '<line x1="' + xj + '" y1="' + py0 + '" x2="' + xj + '" y2="' + (py0 + ph) + '" stroke="var(--z-linea)" stroke-width="2.2"/>';
        for (var yy = py0 + 12; yy < py0 + ph - 6; yy += 16) pas += '<line x1="' + (xj - 14) + '" y1="' + yy + '" x2="' + (xj + 14) + '" y2="' + yy + '" stroke="var(--z-malla)" stroke-width="2.6" stroke-linecap="round"/>';
      }
      s.push(hot('Pasadores (barras de transferencia)', 'Barras lisas en las juntas transversales, paralelas entre sí y al eje, que transfieren la carga entre losas. Su ubicación se controla con los desplazamientos máximos del numeral 500.2.2.1.1.', '500.2.2.1 · 500.5.3.3', pas));
      var am = '<line x1="' + px0 + '" y1="' + (py0 + ph / 2) + '" x2="' + (px0 + pw) + '" y2="' + (py0 + ph / 2) + '" stroke="var(--z-linea)" stroke-width="2.2"/>';
      for (var xa = px0 + 30; xa < px0 + pw; xa += 46) am += '<line x1="' + xa + '" y1="' + (py0 + ph / 2 - 14) + '" x2="' + xa + '" y2="' + (py0 + ph / 2 + 14) + '" stroke="var(--z-geotex)" stroke-width="2.6" stroke-linecap="round"/>';
      s.push(hot('Barras de amarre', 'Barras corrugadas en la junta longitudinal que mantienen unidas las losas de carriles contiguos y limitan la abertura de la junta.', '500.2.2.2', am));
      s.push('<path d="M' + (px0 + 20) + ' ' + (py0 + ph + 18) + ' h120" stroke="var(--z-txt)" stroke-width="1.6" marker-end="url(#zFt)"/>' + tx(px0 + 150, py0 + ph + 22, 'sentido del tránsito', 'mini2'));
      // sección longitudinal por una junta
      var sx0 = 40, sx1 = 560, sy = 300, hl = 54, xj2 = 300;
      s.push(hot('Subbase granular', 'Apoyo de la losa (Art. 320).', '320', capa(sx0, sy + hl, sx1 - sx0, 34, 'url(#zSubb)') + tx(sx0 + 12, sy + hl + 22, 'Subbase granular', 'claro')));
      s.push(hot('Losa (sección)', 'Espesor de diseño ed. Control por núcleos: sublotes ≤ 350 m² con 2 núcleos (INV E-418) a los 15 días; espesor por INV E-419.', '500.5.3.2', capa(sx0, sy, sx1 - sx0, hl, 'url(#zConc)', 1.2) + tx(sx0 + 12, sy + 30, 'Losa', 'claro') + cotaV(sx0 - 12 + 0, sy, sy + hl, '', true)));
      s.push(hot('Junta aserrada y sellada', 'Corte de junta y sello con los materiales de las Tablas 500-3 a 500-6; debajo del corte se induce la fisura controlada.', '500.4.6.12 · Tabla 500-3',
        '<path d="M' + (xj2 - 3) + ' ' + sy + ' h6 v14 h-6 z" fill="var(--z-fondo)"/><rect x="' + (xj2 - 3) + '" y="' + sy + '" width="6" height="6" fill="var(--z-geotex)"/>' +
        '<path d="M' + xj2 + ' ' + (sy + 14) + ' l2 10 l-3 9 l2 10 l-1 11" stroke="var(--z-linea)" fill="none" stroke-dasharray="3 2"/>' + tx(xj2 + 10, sy - 8, 'sello', 'mini2')));
      s.push(hot('Pasador a media altura', 'Barra lisa centrada en la junta, a mitad del espesor; un extremo con antiadherente para permitir el movimiento (500.2.2.1.3.1).', '500.2.2.1',
        '<line x1="' + (xj2 - 70) + '" y1="' + (sy + hl / 2) + '" x2="' + (xj2 + 70) + '" y2="' + (sy + hl / 2) + '" stroke="var(--z-malla)" stroke-width="5" stroke-linecap="round"/><line x1="' + (xj2 + 4) + '" y1="' + (sy + hl / 2) + '" x2="' + (xj2 + 70) + '" y2="' + (sy + hl / 2) + '" stroke="var(--z-fondo)" stroke-width="2" stroke-dasharray="4 3"/>'));
      // núcleo
      var nx = 470;
      s.push(hot('Núcleo de verificación', 'Si el promedio de los 2 núcleos de un sublote queda más de 10 mm por debajo de ed, o un núcleo más de 15 mm, se demuele el sublote. Lote con déficit de 2 a 7 mm: descuento D = 1 − ((em + 2)/ed)².', '500.5.3.2 · ec. 500.1',
        '<rect x="' + (nx - 13) + '" y="' + sy + '" width="26" height="' + hl + '" fill="var(--z-fondo)" opacity=".8"/><rect x="' + (nx - 11) + '" y="' + (sy - 66) + '" width="22" height="' + hl + '" rx="3" fill="url(#zConc)" stroke="var(--z-linea)"/>' +
        '<path d="M' + nx + ' ' + (sy - 10) + ' V' + (sy + 6) + '" stroke="var(--z-txt)" stroke-dasharray="3 3" marker-start="url(#zFt)"/>' + cotaV(nx + 22, sy - 66, sy - 66 + hl, 'em', false)));
      // MR por NT
      var gx = 600, gy = 96;
      var mr = rc(gx, gy, 270, 120, 'var(--z-panel)', ' rx="8" stroke="var(--z-linea)" stroke-opacity=".5"') + tx(gx + 12, gy + 22, 'MR a 28 d, mínimo sugerido', 'fuerte') + tx(gx + 12, gy + 38, 'Tabla 500-8 · INV E-414', 'mini2 tenue');
      ['NT1', 'NT2', 'NT3'].forEach(function (c, i) {
        var bx = gx + 14 + i * 86, bh = { NT1: 38, NT2: 46, NT3: 54 }[c];
        mr += rc(bx, gy + 108 - bh, 70, bh, c === nt ? 'var(--z-acento)' : 'var(--z-losa)', ' rx="4" stroke="var(--z-linea)" stroke-opacity=".4"') + tx(bx + 35, gy + 104 - bh + 18, MR[c], 'mini2 fuerte', 'middle') + tx(bx + 35, gy + 104 - bh + 4, c, 'mini2', 'middle');
      });
      s.push(hot('Módulo de rotura sugerido', 'Valores sugeridos a 28 días: 3,8 MPa (NT1), 4,0 MPa (NT2), 4,2 MPa (NT3). La tabla remite a una fe de erratas del INVIAS.', 'Tabla 500-8 [VERIFICAR fe de erratas]', mr));
      s.push(hot('Textura superficial', 'Al día siguiente del vaciado y del texturizado transversal: círculo de arena (INV E-791) en sitios al azar que no coincidan con juntas, mínimo 3 por lote.', '500.5.3.4',
        rc(gx, 240, 270, 60, 'var(--z-panel)', ' rx="8" stroke="var(--z-linea)" stroke-opacity=".5"') +
        (function () { var t = ''; for (var q = gx + 14; q < gx + 150; q += 8) t += '<line x1="' + q + '" y1="252" x2="' + q + '" y2="288" stroke="var(--z-linea)" stroke-opacity=".5"/>'; return t; })() +
        '<ellipse cx="' + (gx + 82) + '" cy="270" rx="26" ry="10" fill="var(--z-arena)" stroke="var(--z-linea)"/>' + tx(gx + 166, 266, 'texturizado', 'mini2') + tx(gx + 166, 282, 'y círculo de arena', 'mini2')));
      return lamina('Z-06', 'Losa de concreto', d, s.join(''));
    }
  };

  /* ==================================================================
   * CUNETA REVESTIDA EN CONCRETO (Art. 671)
   * Fuentes: 671.2.1 (21 MPa), 671.2.3 y Tabla 671-1, 671.4.1, 671.4.3.2,
   * 671.4.5, 671.5.2.1, 671.5.2.3, 671.6, 671.8.
   * ================================================================== */
  CCV.FICHAS.cuneta = {
    titulo: 'Cuneta revestida en concreto',
    resumen: 'Canal lateral revestido que recoge el agua de la calzada y del talud y la conduce longitudinalmente hasta su entrega (Art. 671.1).',
    articulos: [671, 630],
    notaEsquema: 'El talud de corte aparece si CORTE = Sí.',
    claves: [{ v: '21 MPa', t: 'concreto in situ a 28 d (sin refuerzo, no berma-cuneta)', ref: '671.2.1' }, { v: '≥ 10 cm', t: 'espesor del revestimiento', ref: '671.4.3.2' },
      { v: '≤ 3 m', t: 'separación de juntas de contracción', ref: '671.4.5' }, { v: '−1 cm', t: 'tolerancia de espesor por defecto', ref: '671.5.2.3' }],
    rol: function (d) {
      return ['Recoge el agua de escorrentía de la calzada' + (d.CORTE === 'Sí' ? ' y del talud de corte' : '') + ' y la saca de la vía, protegiendo la subrasante y las capas granulares de la saturación.',
        'En este caso se construye vaciada en sitio e incluye la conformación de la superficie de apoyo (ítem 671.3, m³).' + (d.SUBD === 'Sí' ? ' Bajo ella corre el subdrén, que capta el agua infiltrada.' : '')];
    },
    interacciones: [
      { con: 'Subrasante', txt: 'Evita que el agua superficial llegue a la subrasante.' },
      { con: 'Subdrén', txt: 'La cuneta capta el agua superficial; el subdrén, la subterránea.' },
      { con: 'Concreto', txt: 'Materiales, mezcla y controles del concreto siguen el Art. 630 (671.5.2.2).' }
    ],
    tipos: {
      intro: 'Modalidades del artículo (671.1, 671.8):',
      filas: [
        { nombre: 'Vaciada in situ', criterio: 'Concreto definido en el proyecto; si no se indica otra cosa, 21 MPa a 28 d. Pago en m³.', uso: 'Este caso (671.3)', ref: '671.2.1 · 671.8', nivel: 4, activa: function () { return true; } },
        { nombre: 'Piezas prefabricadas', criterio: 'NTC 4109, longitud ≥ 1 m; tolerancias espesor ± 2 mm, ancho y longitud ± 5 mm. Pago en m.', uso: 'Alternativa (671.2 / 671.4)', ref: '671.2.3 · Tabla 671-1', nivel: 3 }
      ]
    },
    soluciones: [
      { nombre: 'Cuneta in situ, incluye conformación', art: 671, item: '671.3 (m³)', activa: function () { return true; }, txt: 'Ítem del caso (Anexo A).', ref: '671.8' },
      { nombre: 'Cuneta in situ, sin conformación', art: 671, item: '671.1 (m³)', activa: function () { return false; }, txt: 'Cuando la superficie de apoyo se paga aparte.', ref: '671.8' },
      { nombre: 'Cuneta de piezas prefabricadas', art: 671, item: '671.2 / 671.4 (m)', activa: function () { return false; }, txt: 'Sin o con conformación de la superficie de apoyo.', ref: '671.8' }
    ],
    normas: [
      { cod: 'Art. 630', que: 'Concreto estructural: materiales, mezcla y aceptación', ref: '671.2.1 · 671.5.2.2' },
      { cod: 'Art. 640', que: 'Acero de refuerzo, si el proyecto lo exige', ref: '671.2.2' },
      { cod: 'NTC 4109', que: 'Piezas prefabricadas', ref: '671.2.3' },
      { cod: 'INV E-823', que: 'Redondeo de la medida', ref: '671.6' }
    ],
    controles: [
      { que: 'Forma', criterio: 'Solo se aceptan cunetas cuya forma corresponda a la del proyecto', ref: '671.5.2.1' },
      { que: 'Acabado', criterio: 'Irregularidades ≤ 15 mm con regla de 3 m', ref: '671.5.2.1' },
      { que: 'Espesor in situ', criterio: 'Tolerancia de 1 cm por defecto', ref: '671.5.2.3' },
      { que: 'Concreto', criterio: 'Criterios del Art. 630; núcleos insatisfactorios implican rechazo del tramo', ref: '671.5.2.2' }
    ],
    verificar: ['Sección (ancho, profundidad, inclinaciones) y pendiente longitudinal: documentos del proyecto (diseño hidráulico).'],
    esquema: function (d) {
      var s = [], corte = d.CORTE === 'Sí';
      s.push(tx(34, 34, 'Cuneta revestida · sección y planta', 'titulo') + tx(34, 52, 'Vaciada in situ con conformación de la superficie de apoyo (671.3)', 'tenue'));
      var yC = 150, xa = 160, xb = 300, xc = 440, yf = 270, e = 22;
      // terreno y talud
      s.push(rc(30, yC, 840, 230, 'url(#zSuelo)') + rc(30, yC, 840, 230, 'url(#zLuz)'));
      if (corte) s.push(hot('Talud de corte', 'Inclinación según diseño geotécnico; su escorrentía cae a la cuneta.', 'Documentos del proyecto', '<path d="M30 70 L' + xa + ' ' + yC + ' L30 ' + yC + ' Z" fill="url(#zSuelo)" stroke="var(--z-linea)"/>' + tx(40, 98, 'talud', 'mini2')));
      // pavimento a la derecha
      s.push(hot('Borde de la calzada', 'La cuneta recibe el agua del bombeo de la calzada.', 'Art. 671.1', capa(xc, yC - 34, 430, 14, 'url(#zAsf19)') + capa(xc, yC - 20, 430, 20, 'url(#zBase)') + tx(xc + 210, yC - 40, '← agua del bombeo', 'mini2', 'middle')));
      // excavación de la sección
      s.push('<path d="M' + xa + ' ' + yC + ' L' + xb + ' ' + yf + ' L' + xc + ' ' + yC + ' Z" fill="var(--z-fondo)"/>');
      // suelo seleccionado de apoyo
      s.push(hot('Superficie de apoyo', 'Si el terreno no cumple la condición de suelo tolerable, se coloca una capa de suelo seleccionado (Art. 220) de mínimo 10 cm, nivelada y compactada.', '671.4.1',
        '<path d="M' + (xa - 20) + ' ' + yC + ' L' + xb + ' ' + (yf + 22) + ' L' + (xc + 20) + ' ' + yC + ' L' + (xc - 3) + ' ' + yC + ' L' + xb + ' ' + (yf + 1) + ' L' + (xa + 3) + ' ' + yC + ' Z" fill="url(#zArena)" stroke="var(--z-linea)" stroke-dasharray="5 3"/>' +
        tx(xb + 60, yf + 34, 'suelo seleccionado ≥ 10 cm (si se requiere)', 'mini2')));
      // revestimiento
      var dRev = 'M' + xa + ' ' + yC + ' L' + xb + ' ' + yf + ' L' + xc + ' ' + yC + ' L' + (xc - e * 1.5) + ' ' + yC + ' L' + xb + ' ' + (yf - e * 1.2) + ' L' + (xa + e * 1.5) + ' ' + yC + ' Z';
      s.push(hot('Revestimiento de concreto', 'Concreto del Art. 630; si el proyecto no indica otra cosa, 21 MPa a 28 días para cunetas in situ sin refuerzo que no sean berma-cuneta. Se vacía desde el extremo inferior hacia arriba, vibrado y curado.', '671.2.1 · 671.4.3.2',
        '<path d="' + dRev + '" fill="url(#zConc)" stroke="var(--z-linea)" stroke-width="1.4"/><path d="' + dRev + '" fill="url(#zLuz)"/>'));
      s.push(hot('Espesor del revestimiento', 'Mínimo 10 cm, o el del proyecto si es mayor. Tolerancia: 1 cm por defecto.', '671.4.3.2 · 671.5.2.3',
        '<path d="M' + (xb + 2) + ' ' + (yf - e * 1.2) + ' L' + (xb + 2) + ' ' + yf + '" class="z-cota"/>' + tx(xb + 10, yf - 6, 'e ≥ 10 cm', 'mini2')));
      // agua
      var yw = yC + 54, k1 = (yw - yC) / (yf - e * 1.2 - yC);
      var wl = xa + e * 1.5 + (xb - xa - e * 1.5) * k1, wr = xc - e * 1.5 - (xc - e * 1.5 - xb) * k1;
      s.push(hot('Lámina de agua', 'Flujo longitudinal hacia la entrega (descole o alcantarilla). Los descoles y bajantes revestidos se miden con la cuneta.', '671.6.1',
        '<path d="M' + wl + ' ' + yw + ' L' + xb + ' ' + (yf - e * 1.2) + ' L' + wr + ' ' + yw + ' Z" fill="url(#zAgua)"/><path d="' + onda(wl, wr, yw, 1.6) + '" class="z-agua-l"/>' +
        '<circle cx="' + xb + '" cy="' + (yw + 22) + '" r="9" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="' + xb + '" cy="' + (yw + 22) + '" r="2.6" fill="#fff"/>' + tx(xb + 16, yw + 26, 'flujo hacia el lector', 'mini2 claro')));
      // regla de 3 m sobre la cara
      s.push(hot('Acabado de superficie', 'No se permiten irregularidades mayores de 15 mm medidas con regla de 3 m.', '671.5.2.1',
        '<path d="M' + (xa + 26) + ' ' + (yC + 6) + ' L' + (xb - 18) + ' ' + (yf - 32) + '" stroke="var(--z-acento)" stroke-width="5" stroke-linecap="round"/>' + tx(xa - 10, yC + 54, 'regla 3 m · ≤ 15 mm', 'mini2', 'end')));
      // planta con juntas
      var py = 340, px0 = 470, px1 = 860;
      var j = rc(px0, py, px1 - px0, 34, 'url(#zConc)', ' stroke="var(--z-linea)"') + rc(px0, py + 11, px1 - px0, 12, 'url(#zAgua)', ' opacity=".7"');
      for (var xj = px0 + 70; xj < px1; xj += 70) j += '<line x1="' + xj + '" y1="' + py + '" x2="' + xj + '" y2="' + (py + 34) + '" stroke="var(--z-linea)" stroke-width="2"/>';
      j += cotaH(px0 + 70, px0 + 140, py - 10, '≤ 3 m') + '<path d="M' + (px1 - 130) + ' ' + (py + 17) + ' h100" stroke="#fff" stroke-width="2" marker-end="url(#zFt)"/>' + tx(px0, py + 52, 'Planta: juntas de contracción verticales y normales al eje', 'mini2');
      s.push(hot('Juntas de contracción', 'En cunetas vaciadas in situ, a intervalos no mayores de 3 m, con bordes verticales y normales al alineamiento; abertura según el proyecto.', '671.4.5', j));
      return lamina('Z-07', 'Cuneta revestida', d, s.join(''));
    }
  };

  /* ==================================================================
   * SUBDRÉN CON GEOTEXTIL Y MATERIAL GRANULAR (Art. 673)
   * Fuentes: 673.1, 673.2.1 (Tabla 673-2 nota 2), 673.2.2.1, 673.2.3,
   * 673.4.3, 673.4.4, 673.4.5, 673.4.6, 673.6, 673.8.
   * ================================================================== */
  CCV.FICHAS.subdren = {
    titulo: 'Subdrén',
    resumen: 'Zanja rellena con material granular drenante envuelto en geotextil, que capta y conduce el agua subterránea (Art. 673.1).',
    articulos: [673, 600],
    notaEsquema: 'Ilustra un subdrén longitudinal bajo la cuneta.',
    claves: [{ v: '19–75 mm', t: 'tamaño del material drenante', ref: '673.2.2.1' }, { v: '≥ 30 cm', t: 'traslapo del geotextil al cerrar', ref: '673.4.3' },
      { v: '≤ 15 cm', t: 'capas del material de cobertura', ref: '673.4.6' }, { v: '≥ 90 %', t: 'densidad seca de la cobertura (INV E-142)', ref: '673.4.6' }],
    rol: function (d) {
      return ['Abate el nivel freático y capta el agua que se infiltra bajo la calzada, para que la subrasante no pierda soporte por saturación.',
        'Se paga por partes: geotextil (673.1, m²) y material granular drenante (673.2, m³); la excavación de la zanja va por el Art. 600.' + (d.CUN === 'Sí' ? ' En este caso se ubica junto a la cuneta revestida.' : '')];
    },
    interacciones: [
      { con: 'Subrasante', txt: 'Mantiene el suelo de apoyo por encima del agua libre.' },
      { con: 'Geotextil', txt: 'Filtra: deja pasar el agua y retiene los finos del suelo (231.2.1, AASHTO M 288).' },
      { con: 'Excavación', txt: 'La zanja se paga con el Art. 600, no con el 673 (673.7).' }
    ],
    tipos: null,
    soluciones: [
      { nombre: 'Geotextil tipo ___', art: 673, item: '673.1 (m²)', activa: function () { return true; }, txt: 'Un ítem por cada tipo de geotextil. No se miden los traslapos.', ref: '673.6.1 · 673.8' },
      { nombre: 'Material granular drenante', art: 673, item: '673.2 (m³)', activa: function () { return true; }, txt: 'Longitud × ancho × altura de colocación de la zanja.', ref: '673.6.2 · 673.8' },
      { nombre: 'Material de cobertura tipo ___', art: 673, item: '673.3 (m³)', activa: function () { return false; }, txt: 'Arena de contacto y lleno; no está en el Anexo A del caso.', ref: '673.6.3 · 673.8' },
      { nombre: 'Tubería perforada', art: 673, item: '—', activa: function () { return false; }, txt: 'Si el proyecto la exige, es objeto de una especificación particular.', ref: '673.2.1' }
    ],
    normas: [
      { cod: 'AASHTO M 288 · ASTM D6707', que: 'Geotextil para drenaje subsuperficial', ref: '673.2.1' },
      { cod: 'INV E-123', que: 'Granulometría del suelo en la cara exterior del geotextil', ref: 'Tabla 673-2 · nota 1' },
      { cod: 'INV E-142 / E-143', que: 'Densidad máxima del material de cobertura', ref: '673.4.6' },
      { cod: 'ISO 9001 · ISO/IEC 17025', que: 'Calidad de producción y laboratorio del geotextil', ref: '673.2.1.3' }
    ],
    controles: [
      { que: 'Geotextil', criterio: 'Propiedades mínimas de las Tablas 673-1 y 673-2; con suelos cohesivos de IP > 7, tamaño de abertura aparente 0,30 mm', ref: '673.2.1 · Tabla 673-2' },
      { que: 'Cierre del geotextil', criterio: 'Traslapo ≥ 30 cm o costura mecánica de más de 150 puntadas por metro', ref: '673.4.3' },
      { que: 'Material drenante', criterio: 'Partículas entre 75 mm y 19 mm, limpias; en subdrenes transversales entre 25 y 19 mm y compactado', ref: '673.2.2.1' },
      { que: 'Colocación', criterio: 'Altura de caída ≤ 1 m; sin dañar el geotextil ni las paredes', ref: '673.4.5' },
      { que: 'Cobertura', criterio: 'Capas ≤ 15 cm; densidad seca ≥ 90 % de la máxima (INV E-142)', ref: '673.4.6' }
    ],
    verificar: ['Requisitos de la Tabla 673-3 (material drenante) no se extrajeron como texto del PDF [VERIFICAR EN DOCUMENTO LOCAL INVIAS].', 'Profundidad y ancho de la zanja: documentos del proyecto.'],
    esquema: function (d) {
      var s = [];
      s.push(tx(34, 34, 'Subdrén con geotextil y material granular', 'titulo') + tx(34, 52, 'Sección transversal de la zanja', 'tenue'));
      var zx0 = 330, zx1 = 450, zy0 = 160, zy1 = 400;
      s.push(rc(30, 120, 840, 290, 'url(#zSuelo)') + rc(30, 120, 840, 290, 'url(#zLuz)'));
      s.push(hot('Calzada', 'Estructura de pavimento junto al subdrén.', '—', capa(470, 96, 400, 12, 'url(#zAsf19)') + capa(470, 108, 400, 18, 'url(#zBase)') + capa(470, 126, 400, 20, 'url(#zSubb)')));
      if (d.CUN === 'Sí') s.push(hot('Cuneta revestida', 'Capta el agua superficial; el subdrén capta la subterránea.', '671', '<path d="M310 120 L390 152 L470 120 L458 120 L390 142 L322 120 Z" fill="url(#zConc)" stroke="var(--z-linea)"/>'));
      // zanja
      s.push('<rect x="' + zx0 + '" y="' + zy0 + '" width="' + (zx1 - zx0) + '" height="' + (zy1 - zy0) + '" fill="var(--z-fondo)"/>');
      s.push(hot('Material de cobertura · lleno', 'Suelo seleccionado o adecuado del Art. 220, en capas ≤ 15 cm, con densidad seca ≥ 90 % de la máxima (INV E-142, corregida por sobretamaños con E-143).', '673.2.3 · 673.4.6',
        rc(zx0, zy0, zx1 - zx0, 34, 'url(#zRelleno)', ' stroke="var(--z-linea)"') + tx(zx1 + 12, zy0 + 20, 'lleno en capas ≤ 15 cm · ≥ 90 %', 'mini2')));
      s.push(hot('Arena de contacto', 'Arena limpia de 150 mm sobre el geotextil no tejido, adecuadamente compactada.', '673.2.3',
        rc(zx0, zy0 + 34, zx1 - zx0, 22, 'url(#zArena)', ' stroke="var(--z-linea)"') + tx(zx1 + 12, zy0 + 50, 'arena de contacto 150 mm', 'mini2')));
      s.push(hot('Material granular drenante', 'Gravas limpias entre 75 mm y 19 mm, sin gradación especial; libres de finos, materia orgánica y terrones (Tabla 673-3). Altura de caída ≤ 1 m.', '673.2.2.1 · 673.4.5',
        rc(zx0 + 4, zy0 + 60, zx1 - zx0 - 8, zy1 - zy0 - 64, 'url(#zGrava)') + rc(zx0 + 4, zy0 + 60, zx1 - zx0 - 8, zy1 - zy0 - 64, 'url(#zLuz)') + tx(zx1 + 12, zy0 + 150, 'material drenante 19–75 mm', 'mini2')));
      s.push(hot('Geotextil envolvente', 'Cubre fondo y paredes sin arrugas ni vacíos; al cerrar, traslapo ≥ 30 cm o costura mecánica de más de 150 puntadas por metro. Si se daña, parche que sobrepase 75 cm la zona dañada.', '673.4.3 · 673.4.4',
        '<path d="M' + (zx0 + 3) + ' ' + (zy0 + 58) + ' V' + (zy1 - 3) + ' H' + (zx1 - 3) + ' V' + (zy0 + 58) + ' H' + (zx0 + 3) + ' l40 -6" fill="none" stroke="var(--z-geotex)" stroke-width="3.2"/>' +
        cotaH(zx0 + 3, zx0 + 43, zy0 + 44, '') + tx(zx0 - 8, zy0 + 70, 'traslapo ≥ 30 cm', 'mini2', 'end') + tx(zx0 - 8, zy0 + 86, 'geotextil', 'mini2 geo', 'end')));
      s.push(hot('Tubería perforada (opcional)', 'Si el proyecto la exige dentro del material filtrante, se rige por una especificación particular.', '673.2.1',
        '<circle cx="' + ((zx0 + zx1) / 2) + '" cy="' + (zy1 - 30) + '" r="16" fill="none" stroke="var(--z-txt)" stroke-width="2" stroke-dasharray="4 3"/>' + tx(zx1 + 12, zy1 - 26, 'tubería: solo con especificación particular', 'mini2 tenue')));
      // flujo de agua hacia el dren
      var fl = '';
      [[150, 300], [180, 372], [640, 260], [600, 340]].forEach(function (p) { var hacia = p[0] < zx0 ? zx0 - 6 : zx1 + 6; fl += '<path d="M' + p[0] + ' ' + p[1] + ' Q' + ((p[0] + hacia) / 2) + ' ' + (p[1] - 18) + ' ' + hacia + ' ' + (p[1] + 8) + '" fill="none" stroke="var(--z-agua)" stroke-width="2.4" marker-end="url(#zFa)" class="z-flujo"/>'; });
      s.push(hot('Agua subterránea', 'El agua del suelo fluye hacia la zanja, atraviesa el geotextil y se conduce por el material drenante hasta la entrega.', '673.1', fl + tx(60, 286, 'agua del suelo', 'mini2')));
      s.push(hot('Excavación de la zanja', 'Se paga con el Art. 600, excluida del precio del subdrén.', '673.7 · Art. 600', cotaV(zx0 - 26, zy0, zy1, 'h zanja', true) + cotaH(zx0, zx1, zy1 + 10, '')));
      return lamina('Z-08', 'Subdrén', d, s.join(''));
    }
  };

  /* ==================================================================
   * ALCANTARILLA DE TUBERÍA DE CONCRETO REFORZADO (Art. 661 + 600,
   * 610, 630, 640). Fuentes: 661.2.1 a 661.2.3, 661.4, 661.5.2.1, 661.8.
   * ================================================================== */
  CCV.FICHAS.alcantarilla = {
    titulo: 'Alcantarilla',
    resumen: 'Conducto transversal de tubería de concreto reforzado que pasa el agua de un lado al otro de la vía, con su excavación, solado, atraque, rellenos y cabezales.',
    articulos: [661, 600, 610, 630, 640],
    notaEsquema: 'Los diámetros salen de DIAM; la vista longitudinal cambia con TERR.',
    claves: function (d) {
      var di = String(d.DIAM || '').split(';').filter(Boolean);
      return [{ v: 'Ø ' + (di.join(' / ') || '___') + ' mm', t: 'diámetro(s) interior(es) del caso', ref: 'Dato DIAM' }, { v: 'NTC 401', t: 'tubería y su clase', ref: '661.2.1' },
        { v: '≤ 25 mm', t: 'tamaño máximo del solado y atraque', ref: '661.2.2' }, { v: '14 MPa', t: 'concreto de solado o atraque, si se exige', ref: '661.2.2' }];
    },
    rol: function (d) {
      var di = String(d.DIAM || '').split(';').filter(Boolean);
      return ['Da paso transversal al agua de cauces y cunetas bajo ' + (d.TERR === 'Sí' ? 'el terraplén' : 'la vía') + ', evitando que se represe contra la explanación.',
        'El caso tiene ' + (di.length || 'un') + ' diámetro' + (di.length > 1 ? 's' : '') + ' (' + (di.join(' y ') || '___') + ' mm): se genera un ítem 661.1 por cada clase y diámetro de tubería.',
        'Completan la obra la excavación (600.1.1), el relleno para estructuras (610.1), el concreto de cabezales y aletas (630.1) y su acero de refuerzo (640.1).'];
    },
    interacciones: [
      { con: 'Cunetas', txt: 'Entregan su caudal a la alcantarilla.' },
      { con: 'Terraplén', txt: 'Los rellenos alrededor del tubo se compactan por capas (Art. 610 y 660.4.6).' },
      { con: 'Desmonte', txt: 'El desmonte y la limpieza del sitio se pagan con el Art. 200 (661.7).' }
    ],
    tipos: null,
    soluciones: [
      { nombre: 'Tubería de concreto reforzado', art: 661, item: '661.1 (m)', activa: function () { return true; }, txt: 'Un ítem por cada clase y diámetro.', ref: '661.8' },
      { nombre: 'Excavaciones varias', art: 600, item: '600.1.1 (m³)', activa: function () { return true; }, txt: 'Excavación sin clasificar para la tubería y los cabezales.', ref: 'Art. 600' },
      { nombre: 'Rellenos para estructuras', art: 610, item: '610.1 (m³)', activa: function () { return true; }, txt: 'Suelo, recebo, SBG, BG, gravilla o arena según 610.2.', ref: '661.2.2 · Art. 610' },
      { nombre: 'Concreto de cabezales y aletas', art: 630, item: '630.1 (m³)', activa: function () { return true; }, txt: 'Un ítem por cada tipo de concreto.', ref: 'Art. 630' },
      { nombre: 'Acero de refuerzo', art: 640, item: '640.1 (kg)', activa: function () { return true; }, txt: 'Refuerzo de cabezales y aletas.', ref: 'Art. 640' }
    ],
    normas: [
      { cod: 'NTC 401', que: 'Tubería de concreto reforzado: clases, resistencia al agrietamiento y rotura', ref: '661.2.1' },
      { cod: 'ASTM C990 / C443', que: 'Empaques flexibles para juntas', ref: '661.2.3' },
      { cod: 'INV E-410 / NTC 673', que: 'Compresión del concreto de solado o atraque', ref: '661.2.2' },
      { cod: 'EAAB NP-027', que: 'Procedimiento citado en la descripción', ref: '661.1' }
    ],
    controles: [
      { que: 'Tubos', criterio: 'Se rechazan con grietas continuas ≥ 0,3 mm de ancho y ≥ 300 mm de longitud, hormigueros o extremos dañados', ref: '661.5.2.1' },
      { que: 'Solado y atraque', criterio: 'Tamaño máximo 25 mm; relleno alrededor del tubo ≤ 75 mm y ≤ mitad del espesor de capa', ref: '661.2.2' },
      { que: 'Juntas', criterio: 'Empaques ASTM C990 / C443, mortero 1:3 (cemento:arena) o lechada', ref: '661.2.3' },
      { que: 'Dimensiones', criterio: 'Tolerancias de diámetro, espesor de pared y longitud del numeral 661.5.2.2', ref: '661.5.2.2' }
    ],
    verificar: ['Clase de tubería (resistencia NTC 401) y cotas de entrada y salida: documentos del proyecto.', 'Recubrimiento mínimo sobre la clave del tubo [VERIFICAR EN DOCUMENTO LOCAL INVIAS] (Art. 660/661).'],
    esquema: function (d) {
      var s = [], di = String(d.DIAM || '').split(';').filter(Boolean), D = parseFloat(di[0]) || 900;
      s.push(tx(34, 34, 'Alcantarilla Ø ' + (di.join(' / ') || '___') + ' mm · sección y perfil', 'titulo') + tx(34, 52, 'Izquierda: sección del tubo en la zanja · derecha: perfil por el eje del tubo', 'tenue'));
      // sección transversal del tubo
      var cx = 210, cy = 280, R = Math.max(52, Math.min(78, D / 16)), tw = 12;
      s.push(rc(40, 100, 340, 310, 'url(#zSuelo)') + rc(40, 100, 340, 310, 'url(#zLuz)'));
      s.push(hot('Relleno para estructuras', 'Alrededor del tubo: tamaño máximo 75 mm y no mayor que la mitad del espesor de la capa compactada; materiales del Art. 610.', '661.2.2 · 610.1',
        '<path d="M' + (cx - R - 46) + ' 120 L' + (cx - R - 30) + ' ' + (cy + R + 30) + ' L' + (cx + R + 30) + ' ' + (cy + R + 30) + ' L' + (cx + R + 46) + ' 120 Z" fill="url(#zRelleno)" stroke="var(--z-linea)" stroke-dasharray="5 3"/>' + tx(cx + R + 52, 150, 'relleno (610)', 'mini2')));
      s.push(hot('Solado (cama de apoyo)', 'Material del Art. 610 con tamaño máximo de 25 mm, o concreto simple de 14 MPa a 28 días si el proyecto lo indica.', '661.2.2 · 661.4.2',
        rc(cx - R - 28, cy + R - 2, 2 * R + 56, 30, 'url(#zArena)', ' stroke="var(--z-linea)"') + tx(cx + R + 34, cy + R + 22, 'solado', 'mini2')));
      s.push(hot('Atraque', 'Acuña el tubo en sus costados (riñones) para que trabaje en todo su apoyo; mismos límites de tamaño que el solado.', '661.2.2 · 661.4.5',
        '<path d="M' + (cx - R - 28) + ' ' + (cy + R - 2) + ' L' + (cx - R - 28) + ' ' + (cy + 4) + ' Q' + (cx - R) + ' ' + (cy + 8) + ' ' + (cx - R * .7) + ' ' + (cy + R * .72) + ' L' + cx + ' ' + (cy + R) + ' L' + (cx + R * .7) + ' ' + (cy + R * .72) + ' Q' + (cx + R) + ' ' + (cy + 8) + ' ' + (cx + R + 28) + ' ' + (cy + 4) + ' L' + (cx + R + 28) + ' ' + (cy + R - 2) + ' Z" fill="url(#zArena)" stroke="var(--z-linea)" opacity=".9"/>' + tx(cx - R - 34, cy + 20, 'atraque', 'mini2', 'end')));
      s.push(hot('Tubería de concreto reforzado', 'NTC 401: la clase y el diámetro interior los indica el proyecto. Se rechazan tubos con grietas continuas de 0,3 mm o más y 300 mm o más de longitud.', '661.2.1 · 661.5.2.1',
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="url(#zConc)" stroke="var(--z-linea)" stroke-width="1.6"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (R - tw) + '" fill="#3c454d"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + (R - tw / 2) + '" fill="none" stroke="var(--z-malla)" stroke-width="1.4" stroke-dasharray="3 3"/>' +
        '<path d="M' + (cx - (R - tw) * .9) + ' ' + (cy + (R - tw) * .45) + ' Q' + cx + ' ' + (cy + (R - tw) * .62) + ' ' + (cx + (R - tw) * .9) + ' ' + (cy + (R - tw) * .45) + ' A' + (R - tw) + ' ' + (R - tw) + ' 0 0 1 ' + (cx - (R - tw) * .9) + ' ' + (cy + (R - tw) * .45) + ' Z" fill="url(#zAgua)"/>' +
        '<path d="M' + (cx - R + tw) + ' ' + cy + ' H' + (cx + R - tw) + '" stroke="#fff" stroke-width="1" stroke-dasharray="4 3" marker-end="url(#zFt)" marker-start="url(#zFt)" opacity=".8"/>' + tx(cx, cy - 6, 'Ø ' + D + ' mm', 'mini2 claro', 'middle')));
      // perfil longitudinal con cabezales
      var px0 = 420, px1 = 870, py = 330;
      var terr = d.TERR === 'Sí';
      s.push(hot(terr ? 'Terraplén sobre el tubo' : 'Vía sobre el tubo', 'Rellenos compactados por capas alrededor y encima del tubo.', '661.4.6 · Art. 610',
        '<path d="M' + px0 + ' ' + (py + 30) + ' L' + (px0 + 110) + ' ' + (terr ? 150 : 250) + ' L' + (px1 - 110) + ' ' + (terr ? 150 : 250) + ' L' + px1 + ' ' + (py + 30) + ' Z" fill="url(#zNucleo)" stroke="var(--z-linea)"/>' +
        capa(px0 + 110, (terr ? 150 : 250) - 18, px1 - px0 - 220, 18, 'url(#zAsf19)')));
      var ty = py - 4, th = 30;
      s.push(hot('Tubería (perfil)', 'Se coloca y se juntea según 660.4.3 y 660.4.4, con la pendiente del proyecto.', '661.4.3 · 661.4.4',
        capa(px0 + 20, ty - th / 2, px1 - px0 - 40, th, 'url(#zConc)') + rc(px0 + 20, ty - th / 2 + 5, px1 - px0 - 40, th - 10, '#3c454d') + rc(px0 + 20, ty + 2, px1 - px0 - 40, th / 2 - 7, 'url(#zAgua)') +
        (function () { var t = ''; for (var x = px0 + 80; x < px1 - 40; x += 60) t += '<line x1="' + x + '" y1="' + (ty - th / 2) + '" x2="' + x + '" y2="' + (ty + th / 2) + '" stroke="var(--z-linea)" stroke-width="1.6"/>'; return t; })() +
        '<path d="M' + (px0 + 60) + ' ' + (ty + 6) + ' h' + (px1 - px0 - 120) + '" stroke="#fff" stroke-width="1.6" marker-end="url(#zFt)"/>'));
      s.push(hot('Juntas entre tubos', 'Empaques flexibles ASTM C990 o C443, mortero (1 de cemento por 3 de arena) o lechada de cemento.', '661.2.3', rc(px0 + 138, ty - th / 2 - 4, 4, th + 8, 'var(--z-geotex)') + tx(px0 + 140, ty - th / 2 - 10, 'junta', 'mini2', 'middle')));
      s.push(hot('Cabezales y aletas', 'Concreto del Art. 630 (ítem 630.1) con acero del Art. 640 (ítem 640.1); protegen la entrada y la salida y retienen el relleno.', '630.1 · 640.1',
        rc(px0 + 6, ty - th / 2 - 34, 16, th + 64, 'url(#zConc)', ' stroke="var(--z-linea)"') + rc(px1 - 22, ty - th / 2 - 34, 16, th + 64, 'url(#zConc)', ' stroke="var(--z-linea)"') +
        tx(px0 + 14, ty - th / 2 - 42, 'cabezal', 'mini2', 'middle') + tx(px1 - 14, ty - th / 2 - 42, 'cabezal', 'mini2', 'middle')));
      s.push(hot('Excavación', 'Excavación sin clasificar para la tubería y las estructuras (600.1.1).', 'Art. 600', cotaH(px0 + 20, px1 - 20, py + 62, 'longitud de tubería (m) · ítem 661.1')));
      return lamina('Z-09', 'Alcantarilla', d, s.join(''));
    }
  };

  /* ==================================================================
   * DESMONTE Y LIMPIEZA (Art. 200)
   * Fuentes: 200.1.2, Tabla 200-1 (200.4.1), 200.4.2, 200.4.4, 200.8.
   * ================================================================== */
  CCV.FICHAS.desmonte = {
    titulo: 'Desmonte y limpieza',
    resumen: 'Retiro de vegetación, tocones, raíces, escombros y basuras de las áreas que ocupará la vía, para dejar el terreno limpio y apto para los demás trabajos (Art. 200.1.1).',
    articulos: [200],
    notaEsquema: 'La vegetación cambia con COB; las franjas de terraplén y corte aparecen según TERR y CORTE.',
    claves: [{ v: '+1 m', t: 'fuera del pie del terraplén y del borde de la excavación', ref: 'Tabla 200-1' }, { v: '≥ 60 cm', t: 'retiro de raíces bajo la subrasante en excavaciones', ref: '200.4.2' },
      { v: '≥ 30 cm', t: 'bajo la superficie en bases de terraplén y estructuras', ref: '200.4.2' }, { v: 'Sin quema', t: 'ni herbicidas, salvo permiso ambiental', ref: '200.4.1' }],
    rol: function (d) {
      var cl = { Boscosa: 'en bosque (200.1.2.1)', 'No boscosa': 'en zonas no boscosas (200.1.2.2)', Mixta: 'en bosque y en zonas no boscosas' }[d.COB] || '—';
      return ['Es la primera actividad de la obra: sin ella no se puede excavar ni construir terraplenes.', 'Por la cobertura del corredor (' + (d.COB || '—') + ') se clasifica como desmonte y limpieza ' + cl + '.',
        'Los árboles aprovechables se trozan y apilan en el derecho de vía; el resto del material se entierra en sitios aprobados con al menos 30 cm de suelo compactado encima (200.4.4).'];
    },
    interacciones: [
      { con: 'Excavación', txt: 'El descapote (200.4.3) se rige por el Art. 210, Excavación de la explanación.' },
      { con: 'Terraplén', txt: 'Limpia el área de fundación hasta 1 m fuera del pie del relleno.' },
      { con: 'Ambiente', txt: 'Rige el Art. 106, permisos de la autoridad ambiental y manejo de fauna.' }
    ],
    tipos: {
      intro: 'Clasificación del Art. 200.1.2:',
      filas: [
        { nombre: 'En bosque', criterio: 'Tala, remoción de tocones, desraíce y limpieza donde la vegetación es bosque continuo', uso: 'Ítem 200.1', ref: '200.1.2.1', nivel: 2, activa: function (d) { return d.COB === 'Boscosa' || d.COB === 'Mixta'; } },
        { nombre: 'En zonas no boscosas', criterio: 'Desraíce y limpieza de pastos, rastrojo, maleza, escombros, cultivos y arbustos; incluye árboles aislados', uso: 'Ítem 200.2', ref: '200.1.2.2', nivel: 3, activa: function (d) { return d.COB === 'No boscosa' || d.COB === 'Mixta'; } }
      ]
    },
    soluciones: [
      { nombre: 'Desmonte y limpieza en bosque', art: 200, item: '200.1 (ha o m²)', activa: function (d) { return d.COB === 'Boscosa' || d.COB === 'Mixta'; }, txt: 'El texto oficial 200.8 admite hectárea o metro cuadrado.', ref: '200.8' },
      { nombre: 'Desmonte y limpieza en zonas no boscosas', art: 200, item: '200.2 (ha o m²)', activa: function (d) { return d.COB === 'No boscosa' || d.COB === 'Mixta'; }, txt: 'El texto oficial 200.8 admite hectárea o metro cuadrado.', ref: '200.8' }
    ],
    normas: [{ cod: 'INV E-823', que: 'Redondeo de la medida del área', ref: '200.6' }, { cod: 'Art. 106', que: 'Aspectos ambientales', ref: '200.1.1 · 200.4.2' }],
    controles: [
      { que: 'Límites del área', criterio: 'Terraplenes: 1 m fuera del pie · excavaciones: 1 m fuera de los bordes superiores · canales y drenajes: 0,50 m · fundaciones de estructuras: 1 m · cercas: franja de 1 m', ref: 'Tabla 200-1' },
      { que: 'Raíces en excavaciones', criterio: 'Retiro hasta no menos de 60 cm bajo la superficie de la subrasante', ref: '200.4.2' },
      { que: 'Bajo terraplenes y estructuras', criterio: 'Tocones y raíces > 10 cm de diámetro hasta no menos de 30 cm bajo la superficie', ref: '200.4.2' },
      { que: 'Disposición', criterio: 'Enterrado por capas con al menos 30 cm de suelo compactado encima', ref: '200.4.4' },
      { que: 'Método', criterio: 'Sin quema ni herbicidas sin permiso de la autoridad ambiental', ref: '200.4.1' }
    ],
    verificar: ['Permisos de aprovechamiento forestal y plan de manejo: los emite la autoridad ambiental (fuera de la EGCC).'],
    esquema: function (d) {
      var s = [], bosque = d.COB === 'Boscosa' || d.COB === 'Mixta', pasto = d.COB !== 'Boscosa';
      s.push(tx(34, 34, 'Desmonte y limpieza · ' + (d.COB || 'cobertura sin definir'), 'titulo') + tx(34, 52, 'Límites mínimos del área por limpiar (Tabla 200-1) y profundidades de retiro (200.4.2)', 'tenue'));
      var yT = 210;
      s.push(rc(30, yT, 840, 200, 'url(#zSuelo)') + rc(30, yT, 840, 200, 'url(#zLuz)') + '<path d="M30 ' + yT + ' H870" stroke="var(--z-veg)" stroke-width="5"/>');
      // huella del corte (izq) y del terraplén (der)
      var cA = 120, cB = 360, fA = 520, fB = 800;
      if (d.CORTE === 'Sí') s.push(hot('Excavación', 'Se limpia hasta 1 m fuera de los bordes superiores de la excavación; las raíces se retiran hasta ≥ 60 cm bajo la superficie de la subrasante.', 'Tabla 200-1 · 200.4.2',
        '<path d="M' + cA + ' ' + yT + ' L' + (cA + 60) + ' ' + (yT + 90) + ' L' + (cB - 60) + ' ' + (yT + 90) + ' L' + cB + ' ' + yT + '" fill="var(--z-fondo)" fill-opacity=".55" stroke="var(--z-linea)" stroke-dasharray="6 4"/>' +
        '<path d="M' + (cA + 60) + ' ' + (yT + 90) + ' H' + (cB - 60) + '" stroke="var(--z-acento)" stroke-width="2.4"/>' + tx((cA + cB) / 2, yT + 84, 'subrasante', 'mini2', 'middle') +
        '<path d="M' + (cA + 60) + ' ' + (yT + 128) + ' H' + (cB - 60) + '" stroke="var(--z-carga)" stroke-width="1.6" stroke-dasharray="4 3"/>' + cotaV(cB - 40, yT + 90, yT + 128, '≥ 60 cm') +
        cotaH(cA - 34, cA, yT - 20, '1 m')));
      if (d.TERR === 'Sí') s.push(hot('Fundación del terraplén', 'Se limpia hasta 1 m fuera del pie del terraplén; tocones y raíces de más de 10 cm de diámetro se eliminan hasta ≥ 30 cm bajo la superficie.', 'Tabla 200-1 · 200.4.2',
        '<path d="M' + fA + ' ' + yT + ' L' + (fA + 90) + ' ' + (yT - 70) + ' L' + (fB - 90) + ' ' + (yT - 70) + ' L' + fB + ' ' + yT + ' Z" fill="url(#zNucleo)" fill-opacity=".45" stroke="var(--z-linea)" stroke-dasharray="6 4"/>' +
        '<path d="M' + fA + ' ' + (yT + 30) + ' H' + fB + '" stroke="var(--z-carga)" stroke-width="1.6" stroke-dasharray="4 3"/>' + cotaV(fB - 30, yT, yT + 30, '≥ 30 cm') + cotaH(fB, fB + 34, yT - 20, '1 m') + tx((fA + fB) / 2, yT - 26, 'terraplén (huella)', 'mini2', 'middle')));
      // vegetación que se retira (dentro del área) y que se conserva
      var veg = '';
      function arbolZ(x, y, k, op) {
        return '<g opacity="' + op + '" transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><path d="M-3 0 L-2 -40 L2 -40 L3 0 Z" fill="#6b4a2b"/><circle cx="0" cy="-52" r="22" fill="var(--z-veg)"/><circle cx="-14" cy="-40" r="14" fill="var(--z-veg)"/><circle cx="14" cy="-42" r="14" fill="var(--z-veg)"/>' +
          '<path d="M-3 0 q-12 14 -22 18 M3 0 q12 12 20 20 M0 0 v22" stroke="#6b4a2b" stroke-width="2" fill="none"/></g>';
      }
      if (bosque) { [70, 860].forEach(function (x) { veg += arbolZ(x, yT, 1, 1); }); [240, 640, 720].forEach(function (x) { veg += arbolZ(x, yT, .9, .35); }); }
      if (pasto) for (var px = 400; px < 520; px += 14) veg += '<path d="M' + px + ' ' + yT + ' l-3 -10 M' + (px + 3) + ' ' + yT + ' l0 -12 M' + (px + 6) + ' ' + yT + ' l3 -9" stroke="var(--z-veg)" stroke-width="2" fill="none" opacity=".45"/>';
      s.push(hot(bosque ? 'Vegetación: bosque' : 'Vegetación: pastos y rastrojo', 'Atenuada: lo que se retira dentro del área de la obra. Opaca: lo que se conserva fuera de los límites. Los árboles aprovechables se trozan y apilan en el derecho de vía.', '200.1.2 · 200.4.4', veg));
      // disposición enterrada
      var dx = 420, dy = 340;
      s.push(hot('Disposición de residuos', 'Se entierran en los sitios aprobados, por capas que se cubren o mezclan con suelo; encima, al menos 30 cm de suelo compactado.', '200.4.4',
        rc(dx, dy, 160, 54, 'url(#zRelleno)', ' stroke="var(--z-linea)"') + rc(dx, dy - 2, 160, 18, 'url(#zSuelo)', ' stroke="var(--z-acento)" stroke-width="2"') +
        cotaV(dx + 172, dy - 2, dy + 16, '≥ 30 cm') + tx(dx, dy - 10, 'sitio de disposición', 'mini2')));
      // sin quema
      s.push(hot('Sin quema ni herbicidas', 'No se permite el desmonte mediante quema, ni el uso de herbicidas, sin permiso de la autoridad ambiental y aprobación de la interventoría.', '200.4.1',
        '<g transform="translate(706 ' + (dy + 22) + ')"><path d="M0 22 C-16 10 -6 -6 0 -18 C4 -6 16 0 10 14 C8 20 4 22 0 22 Z" fill="#f2a900"/><circle r="26" fill="none" stroke="var(--z-carga)" stroke-width="4"/><path d="M-18 -18 L18 18" stroke="var(--z-carga)" stroke-width="4"/></g>' + tx(742, dy + 26, 'sin quema', 'mini2')));
      return lamina('Z-10', 'Desmonte y limpieza', d, s.join(''));
    }
  };

  /* Ficha básica automática para componentes que aún no tienen ficha propia. */
  CCV.fichaBasica = function (vis, etiqueta, d, r) {
    var its = r.activadas.filter(function (a) { return a.vis === vis; });
    var arts = []; its.forEach(function (a) { if (arts.indexOf(a.art) < 0) arts.push(a.art); });
    return {
      titulo: etiqueta || vis, basica: true,
      resumen: 'Ficha básica generada con los ítems y reglas del caso. Esta ficha aún no tiene contenido técnico propio.',
      articulos: arts,
      rol: function () { return its.length ? ['Se activa por: ' + its.map(function (a) { return a.item + ' (' + a.regla + ')'; }).join('; ') + '.'] : ['No hay ítems activos para este componente.']; },
      interacciones: [], tipos: null, normas: [], controles: [],
      soluciones: its.map(function (a) { return { nombre: a.d, art: a.art, item: a.item + ' (' + a.u + ')', activa: function () { return true; }, txt: 'Regla: ' + a.regla, ref: 'Art. ' + a.art + '-22' }; }),
      verificar: ['Completar esta ficha con la plantilla de js/fichas.js usando la subrasante como modelo.']
    };
  };

  /* Recomendación según CBR (simulador). Solo umbrales citados en el texto oficial. */
  CCV.evaluarCBR = function (cbr, enCorona) {
    var out = [];
    if (cbr < 1) out.push({ nivel: 'mal', t: 'CBR < 1 %: por debajo del rango de geomalla (233) y de geotextil (231). Requiere solución de diseño específica.', ref: '[VERIFICAR EN DOCUMENTO LOCAL INVIAS]' });
    else if (cbr < 3) out.push({ nivel: 'adv', t: 'Subrasante blanda (1 ≤ CBR < 3 %): la estabilización con geomalla es apropiada.', ref: '233.1' });
    if (cbr >= 1 && cbr < 3) out.push({ nivel: 'mal', t: 'El geotextil de separación no es efectivo por sí solo: requiere CBR ≥ 3 %.', ref: '231.1' });
    if (cbr >= 3) out.push({ nivel: 'ok', t: 'La separación con geotextil es efectiva (CBR ≥ 3 %).', ref: '231.1' });
    if (cbr >= 3 && cbr < 5) out.push({ nivel: 'adv', t: 'Sirve para cimiento y núcleo de terraplén (CBR ≥ 3), pero no para la corona: hay que mejorarla (230) o estabilizarla (235).', ref: '220.2.3.1 · 220.2.3.2 · 220.2.3.3' });
    if (cbr >= 5) out.push({ nivel: 'ok', t: 'Cumple el CBR mínimo de la corona (CBR ≥ 5 %). Falta comprobar que el suelo sea adecuado o seleccionado.', ref: '220.2.3.1' });
    return out;
  };
})(window.CCV);
