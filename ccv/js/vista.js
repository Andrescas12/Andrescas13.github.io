/* =====================================================================
 * CORTE TRANSVERSAL INTERACTIVO
 * Dibuja la sección de la vía con solo los elementos que activan las
 * reglas. Cada elemento lleva data-vis para enlazarlo con sus ítems.
 * ===================================================================== */
(function (CCV) {
  'use strict';

  var PEND = { Plano: 0.04, Ondulado: 0.14, 'Montañoso': 0.28, Escarpado: 0.45 };

  function g(vis, contenido, etiqueta) {
    return '<g class="el" data-vis="' + vis + '"' + (etiqueta ? ' data-etq="' + etiqueta + '"' : '') + '>' + contenido + '</g>';
  }
  function arbol(x, y, s, extra) {
    s = s || 1;
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"' + (extra || '') + '>' +
      '<rect x="-2.5" y="-22" width="5" height="22" fill="#6b4a2b"/>' +
      '<circle cx="0" cy="-30" r="13" fill="#2f7a3b"/><circle cx="-8" cy="-24" r="9" fill="#3a8c45"/><circle cx="8" cy="-25" r="9" fill="#2b6e35"/></g>';
  }
  function pasto(x, y) {
    return '<path d="M' + x + ' ' + y + ' l-3 -9 M' + (x + 3) + ' ' + y + ' l0 -11 M' + (x + 6) + ' ' + y + ' l3 -8" stroke="#6aa84f" stroke-width="1.6" fill="none"/>';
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
    if (rod === 'Afirmado') capas.push({ vis: 'afirmado', h: 30, c: '#b08a5a', n: 'Afirmado' });
    else if (rod) {
      capas.push({ vis: 'subbase', h: 28, c: '#c9b28a', n: 'Subbase granular' });
      if (rod !== 'Rígido') capas.push({ vis: 'base', h: 24, c: '#a8977a', n: 'Base granular' });
      if (rod === 'Flexible' && d.CAPAS === '2') capas.push({ vis: 'mdc25', h: 13, c: '#4a4a4a', n: 'MDC-25' });
      if (rod === 'Flexible') capas.push({ vis: 'mdc19', h: 11, c: '#2b2b2b', n: 'MDC-19' });
      if (rod === 'TS') capas.push({ vis: 'ts', h: 6, c: '#3a3530', n: 'Tratamiento superficial' });
      if (rod === 'Rígido') capas.push({ vis: 'losa', h: 32, c: '#bfc3c7', n: 'Losa de concreto' });
    }
    var total = capas.reduce(function (a, c) { return a + c.h; }, 0);
    var yTop = ys - total;

    // --- terreno natural ---
    var yNatL = corte ? ys - 120 - s * 160 : ys + 6;
    var yNatR = terr ? ys + 95 + s * 60 : ys + 6;
    var out = [];
    out.push('<defs>' +
      '<linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe3f2"/><stop offset="1" stop-color="#eef4f6"/></linearGradient>' +
      '<pattern id="suelo" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#c7a77d"/><circle cx="3" cy="4" r="1.1" fill="#a9875c"/><circle cx="10" cy="10" r="1.3" fill="#a9875c"/></pattern>' +
      '<pattern id="relleno" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#d8bf95"/><line x1="0" y1="0" x2="0" y2="10" stroke="#b89a6c" stroke-width="2"/></pattern>' +
      '<pattern id="rocaP" width="26" height="18" patternUnits="userSpaceOnUse"><rect width="26" height="18" fill="#8d8a86"/><path d="M0 9 L8 4 L16 11 L26 6 M6 18 L12 12 M18 0 L20 6" stroke="#6c6965" fill="none"/></pattern>' +
      '<pattern id="grava" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#d9d4c7"/><circle cx="2" cy="2" r="1.6" fill="#9b9484"/><circle cx="6" cy="6" r="1.4" fill="#aaa393"/></pattern>' +
      '<pattern id="malla" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0 L8 8 M8 0 L0 8" stroke="#1f6fb2" stroke-width="1"/></pattern>' +
      '</defs>');
    out.push('<rect width="' + W + '" height="' + H + '" fill="url(#cielo)"/>');

    // perfil de terreno natural (antes de la obra)
    var cxL = xL - 30;                          // pie del corte (después de cuneta)
    var yb = ys + 6;                            // fondo de la explanación
    var topCut = corte ? { x: cxL - (ys - yNatL) * 0.75, y: yNatL } : { x: cxL - 40, y: yb };
    var pieFill = terr ? { x: xR + 20 + (yNatR - yb) * 1.5, y: yNatR } : { x: xR + 60, y: yb };
    var nat = [{ x: 0, y: yNatL - 30 * s }, topCut, { x: 600, y: (yNatL + yNatR) / 2 }, pieFill, { x: W, y: yNatR + 20 * s }];
    var natPath = 'M' + nat.map(function (q) { return q.x + ' ' + q.y; }).join(' L');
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
    out.push('<path d="' + suelo + '" fill="url(#suelo)" stroke="#8a6a44" stroke-width="1"/>');

    // roca en el fondo del corte
    if (corte) {
      var rocaD = 'M0 ' + (ys + 60) + ' L' + (cxL - 40) + ' ' + (ys + 40) + ' L' + (cxL + 80) + ' ' + (ys + 70) + ' L' + (cxL + 80) + ' ' + H + ' L0 ' + H + ' Z';
      if (on.roca) out.push(g('roca', '<path d="' + rocaD + '" fill="url(#rocaP)" opacity=".95"/><text x="40" y="' + (ys + 95) + '" class="etq">Roca</text>', 'Excavación en roca'));
    }

    // masa excavada (corte) mostrada como zona retirada
    if (corte) {
      var sobre = nat.filter(function (q) { return q.x > topCut.x && q.x < xInt; });
      var masaCorte = 'M' + topCut.x + ' ' + topCut.y + sobre.map(function (q) { return ' L' + q.x + ' ' + q.y; }).join('') + ' L' + xInt + ' ' + yb + ' L' + cxL + ' ' + yb + ' Z';
      out.push(g('corte', '<path d="' + masaCorte + '" fill="#e9c9a0" fill-opacity=".35" stroke="#b5651d" stroke-dasharray="6 4" stroke-width="1.5"/>' +
        '<text x="' + (topCut.x + 70) + '" y="' + (topCut.y + 34) + '" class="etq naranja">Volumen de corte</text>', 'Excavación de la explanación'));
    }

    // terraplén
    if (terr) {
      var bajo = nat.filter(function (q) { return q.x > xInt && q.x < pieFill.x; }).reverse();
      var fill = 'M' + xInt + ' ' + yb + ' L' + (xR + 20) + ' ' + yb + ' L' + pieFill.x + ' ' + pieFill.y + bajo.map(function (q) { return ' L' + q.x + ' ' + q.y; }).join('') + ' Z';
      out.push(g('terraplen', '<path d="' + fill + '" fill="url(#relleno)" stroke="#8a6a44"/><text x="' + (xR + 30) + '" y="' + (ys + 60) + '" class="etq">Terraplén</text>', 'Terraplén'));
    }

    // línea de terreno natural
    out.push('<path d="' + natPath + '" fill="none" stroke="#5b4630" stroke-width="1.2" stroke-dasharray="3 5" opacity=".7"/>');
    out.push('<text x="' + 90 + '" y="' + (yNatL - 30 * s - 14) + '" class="etq tenue">Terreno natural (' + (d.P04 || '—') + ')</text>');

    // vegetación: fuera del corredor (se conserva) y dentro (se retira)
    var cob = d.COB;
    var veg = [];
    var conArbol = cob === 'Boscosa' || cob === 'Mixta', conPasto = cob === 'No boscosa' || cob === 'Mixta';
    if (conArbol) { veg.push(arbol(60, yNatL - 30 * s + 8, 1)); veg.push(arbol(W - 60, pieFill.y + 18 * s, 1.1)); }
    if (conPasto) for (var px = 120; px < 260; px += 22) veg.push(pasto(px, yNatL - 30 * s + (px / 260) * 30 * s));
    if (conPasto) for (var qx = W - 230; qx < W - 100; qx += 22) veg.push(pasto(qx, pieFill.y + 14 * s));
    out.push(veg.join(''));
    if (on.desmonte) {
      var fant = '';
      if (conArbol) { fant += arbol(topCut.x + 30, topCut.y + 5, 0.9, ' opacity=".35"') + arbol(600, (yNatL + yNatR) / 2, 0.9, ' opacity=".35"'); }
      if (conPasto) { fant += '<g opacity=".45">' + pasto(520, (yNatL + yNatR) / 2 - 4) + pasto(680, (yNatL + yNatR) / 2 + 4) + '</g>'; }
      var yD = Math.min(topCut.y - 52, 130);
      fant += '<path d="M' + (topCut.x - 10) + ' ' + yD + ' h' + (pieFill.x - topCut.x + 20) + '" class="cota"/>' +
        '<text x="' + ((topCut.x + pieFill.x) / 2) + '" y="' + (yD - 6) + '" text-anchor="middle" class="etq verde">Desmonte y limpieza (' + (cob || '') + ')</text>';
      out.push(g('desmonte', fant, 'Desmonte y limpieza'));
    }

    // tratamiento de subrasante
    var anchoSub = { x1: xL - 18, x2: xR + 18 };
    if (on.subrasante) {
      var cs = { Mejoramiento: '#9c7b52', Cemento: '#9aa0a6', Geomalla: 'url(#malla)' }[d.SUBR];
      out.push(g('subrasante', '<rect x="' + anchoSub.x1 + '" y="' + ys + '" width="' + (anchoSub.x2 - anchoSub.x1) + '" height="' + (d.SUBR === 'Geomalla' ? 6 : 22) + '" fill="' + cs + '" stroke="#5a4630" stroke-width=".8"/>' +
        '<text x="' + (anchoSub.x1 + 10) + '" y="' + (ys + 36) + '" class="etq">Subrasante: ' + d.SUBR + ' 🔍</text>', 'Subrasante'));
    } else {
      out.push(g('subrasante', '<rect x="' + anchoSub.x1 + '" y="' + ys + '" width="' + (anchoSub.x2 - anchoSub.x1) + '" height="12" fill="#b8956a" stroke="#5a4630" stroke-width=".8" stroke-dasharray="4 3"/>' +
        '<text x="' + (anchoSub.x1 + 10) + '" y="' + (ys + 28) + '" class="etq">Subrasante 🔍</text>', 'Subrasante'));
    }
    if (on.geotextil) out.push(g('geotextil', '<line x1="' + (anchoSub.x1 - 4) + '" y1="' + ys + '" x2="' + (anchoSub.x2 + 4) + '" y2="' + ys + '" stroke="#d6336c" stroke-width="3" stroke-dasharray="10 4"/>', 'Geotextil de separación'));

    // capas de pavimento (trapecios)
    var yy = ys, ens = 0;
    capas.forEach(function (c, i) {
      var y2 = yy - c.h;
      var x1 = xL - 14 + ens, x2 = xR + 14 - ens, x3 = xR + 14 - ens - c.h * 0.6, x4 = xL - 14 + ens + c.h * 0.6;
      var juntas = '';
      if (c.vis === 'losa') for (var jx = x4 + 60; jx < x3 - 20; jx += 80) juntas += '<line x1="' + jx + '" y1="' + y2 + '" x2="' + jx + '" y2="' + (y2 + c.h) + '" stroke="#7d8287" stroke-dasharray="3 2"/>';
      out.push(g(c.vis, '<path d="M' + x1 + ' ' + yy + ' L' + x2 + ' ' + yy + ' L' + x3 + ' ' + y2 + ' L' + x4 + ' ' + y2 + ' Z" fill="' + c.c + '" stroke="#3b3b3b" stroke-width=".6"/>' + juntas +
        '<text x="' + (xR + 40 + i * 0) + '" y="' + (yy - c.h / 2 + 4) + '" class="etq capa">' + c.n + '</text>' +
        '<line x1="' + (x2 - 10) + '" y1="' + (yy - c.h / 2) + '" x2="' + (xR + 36) + '" y2="' + (yy - c.h / 2) + '" class="guia"/>', c.n));
      if (c.vis === 'base' && on.imprimacion) out.push(g('imprimacion', '<line x1="' + x4 + '" y1="' + y2 + '" x2="' + x3 + '" y2="' + y2 + '" stroke="#e07b00" stroke-width="2.4"/>', 'Riego de imprimación'));
      if (c.vis === 'mdc25' && on.liga) out.push(g('liga', '<line x1="' + x4 + '" y1="' + y2 + '" x2="' + x3 + '" y2="' + y2 + '" stroke="#ffb703" stroke-width="2.2" stroke-dasharray="5 3"/>', 'Riego de liga'));
      yy = y2; ens += c.h * 0.6;
    });
    var supL = xL - 14 + ens, supR = xR + 14 - ens, ySup = yy;

    // demarcación y tachas
    if (on.demarcacion) {
      var colB = d.DEM === 'Termoplástica' ? '#ffffff' : '#f4f4f4';
      out.push(g('demarcacion', '<rect x="' + (supL + 6) + '" y="' + (ySup - 2.5) + '" width="12" height="2.5" fill="' + colB + '" stroke="#999" stroke-width=".4"/>' +
        '<rect x="' + (supR - 18) + '" y="' + (ySup - 2.5) + '" width="12" height="2.5" fill="' + colB + '" stroke="#999" stroke-width=".4"/>' +
        '<rect x="594" y="' + (ySup - 2.5) + '" width="5" height="2.5" fill="#f2c200"/><rect x="601" y="' + (ySup - 2.5) + '" width="5" height="2.5" fill="#f2c200"/>' +
        '<text x="600" y="' + (ySup - 34) + '" text-anchor="middle" class="etq">Demarcación (' + d.DEM + ')</text>' +
        '<line x1="600" y1="' + (ySup - 30) + '" x2="600" y2="' + (ySup - 5) + '" class="guia"/>', 'Demarcación'));
    }
    if (on.tachas) out.push(g('tachas', '<path d="M592 ' + (ySup - 2.5) + ' q8 -7 16 0 z" fill="#ffd60a" stroke="#946c00" stroke-width=".6"/>' +
      '<text x="640" y="' + (ySup - 14) + '" class="etq">Tacha</text>', 'Tachas reflectivas'));

    // cunetas y subdrén (lado del corte o izquierdo)
    if (on.cuneta) {
      out.push(g('cuneta', '<path d="M' + (xL - 46) + ' ' + (ys - 4) + ' L' + (xL - 32) + ' ' + (ys + 14) + ' L' + (xL - 16) + ' ' + (ys - 4) + ' L' + (xL - 20) + ' ' + (ys - 4) + ' L' + (xL - 32) + ' ' + (ys + 8) + ' L' + (xL - 42) + ' ' + (ys - 4) + ' Z" fill="#a7abaf" stroke="#555"/>' +
        (terr ? '' : '<path d="M' + (xR + 16) + ' ' + (ys - 4) + ' L' + (xR + 32) + ' ' + (ys + 14) + ' L' + (xR + 46) + ' ' + (ys - 4) + ' L' + (xR + 42) + ' ' + (ys - 4) + ' L' + (xR + 32) + ' ' + (ys + 8) + ' L' + (xR + 20) + ' ' + (ys - 4) + ' Z" fill="#a7abaf" stroke="#555"/>') +
        '<text x="' + (xL - 120) + '" y="' + (ys - 20) + '" class="etq">Cuneta</text>', 'Cuneta revestida'));
    }
    if (on.subdren) {
      out.push(g('subdren', '<rect x="' + (xL - 42) + '" y="' + (ys + 16) + '" width="20" height="74" fill="url(#grava)" stroke="#d6336c" stroke-width="2" stroke-dasharray="5 3"/>' +
        '<circle cx="' + (xL - 32) + '" cy="' + (ys + 80) + '" r="5" fill="#fff" stroke="#555"/>' +
        '<text x="' + (xL - 150) + '" y="' + (ys + 70) + '" class="etq">Subdrén</text>', 'Subdrén'));
    }

    // alcantarilla bajo el terraplén o la vía
    if (on.alcantarilla) {
      var yA = terr ? pieFill.y - 14 : ys + 70;
      var x1a = 520, x2a = terr ? pieFill.x + 10 : xR + 120;
      var diam = String(d.DIAM || '').split(';').filter(Boolean);
      var hA = Math.max(14, Math.min(30, (parseFloat(diam[0]) || 900) / 45));
      out.push(g('alcantarilla',
        '<rect x="' + (x1a - 20) + '" y="' + (yA - hA / 2 - 12) + '" width="' + (x2a - x1a + 40) + '" height="' + (hA + 24) + '" fill="#e4d2b4" stroke="#8a6a44" stroke-dasharray="4 3"/>' +
        '<rect x="' + x1a + '" y="' + (yA - hA / 2) + '" width="' + (x2a - x1a) + '" height="' + hA + '" rx="3" fill="#b7bbbf" stroke="#4d5257" stroke-width="1.5"/>' +
        '<rect x="' + (x1a + 3) + '" y="' + (yA - hA / 2 + 3) + '" width="' + (x2a - x1a - 6) + '" height="' + (hA - 6) + '" fill="#5d6770"/>' +
        '<rect x="' + (x2a - 2) + '" y="' + (yA - hA / 2 - 16) + '" width="12" height="' + (hA + 30) + '" fill="#9da2a7" stroke="#4d5257"/>' +
        '<rect x="' + (x1a - 10) + '" y="' + (yA - hA / 2 - 16) + '" width="12" height="' + (hA + 30) + '" fill="#9da2a7" stroke="#4d5257"/>' +
        '<text x="' + ((x1a + x2a) / 2) + '" y="' + (yA + hA / 2 + 26) + '" text-anchor="middle" class="etq">Alcantarilla Ø ' + (diam.join(' / ') || '___') + ' mm · cabezales, rellenos y excavación</text>', 'Alcantarilla'));
    }

    // hidrosiembra en taludes
    if (on.hidrosiembra) {
      var hs = '';
      if (corte) hs += '<path d="M' + topCut.x + ' ' + topCut.y + ' L' + cxL + ' ' + (ys + 6) + '" stroke="#3fa34d" stroke-width="5" stroke-dasharray="2 3" stroke-linecap="round"/>';
      if (terr) hs += '<path d="M' + (xR + 20) + ' ' + (ys + 6) + ' L' + pieFill.x + ' ' + pieFill.y + '" stroke="#3fa34d" stroke-width="5" stroke-dasharray="2 3" stroke-linecap="round"/>';
      if (!corte && !terr) hs += '<path d="M' + (xL - 60) + ' ' + (ys + 6) + ' h-60 M' + (xR + 60) + ' ' + (ys + 6) + ' h60" stroke="#3fa34d" stroke-width="5" stroke-dasharray="2 3"/>';
      hs += '<text x="' + (corte ? topCut.x - 10 : xR + 80) + '" y="' + (corte ? (topCut.y + ys) / 2 : pieFill.y - 20) + '" class="etq verde" text-anchor="end">Hidrosiembra</text>';
      out.push(g('hidrosiembra', hs, 'Protección vegetal de taludes'));
    }

    // señal vertical (borde izquierdo de la corona)
    if (on.senal) out.push(g('senal', '<line x1="' + (xL - 4) + '" y1="' + (ySup + 2) + '" x2="' + (xL - 4) + '" y2="' + (ySup - 80) + '" stroke="#555" stroke-width="3"/>' +
      '<path d="M' + (xL - 4) + ' ' + (ySup - 112) + ' l20 20 l-20 20 l-20 -20 z" fill="#ffd400" stroke="#111" stroke-width="2"/>' +
      '<text x="' + (xL + 22) + '" y="' + (ySup - 92) + '" class="etq">Señal vertical</text>', 'Señal vertical'));

    // defensa metálica (borde derecho)
    if (on.defensa) out.push(g('defensa', '<line x1="' + (xR + 4) + '" y1="' + (ys + 10) + '" x2="' + (xR + 4) + '" y2="' + (ySup - 30) + '" stroke="#555" stroke-width="4"/>' +
      '<path d="M' + (xR - 6) + ' ' + (ySup - 34) + ' h14 v6 h-14 v6 h14 v6 h-14 z" fill="#c8ced3" stroke="#5c6166"/>' +
      '<text x="' + (xR - 10) + '" y="' + (ySup - 44) + '" text-anchor="end" class="etq">Defensa metálica</text>', 'Defensa metálica'));

    // cercas en los extremos del derecho de vía
    if (on.cerca) {
      var cerca = function (x, y) {
        return '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y - 40) + '" stroke="#8d8f91" stroke-width="5"/>' +
          '<path d="M' + (x - 14) + ' ' + (y - 34) + ' h28 M' + (x - 14) + ' ' + (y - 24) + ' h28 M' + (x - 14) + ' ' + (y - 14) + ' h28" stroke="#444" stroke-width="1" stroke-dasharray="2 2"/>';
      };
      out.push(g('cerca', cerca(topCut.x - 40, topCut.y - 4) + cerca(pieFill.x + 50, pieFill.y + 8) + '<text x="' + (pieFill.x + 50) + '" y="' + (pieFill.y - 38) + '" text-anchor="middle" class="etq">Cerca</text>', 'Cerca de alambre'));
    }

    // préstamo
    if (on.prestamo) {
      out.push(g('prestamo', '<path d="M' + (W - 150) + ' ' + (pieFill.y + 16 * s) + ' q 40 40 100 0" fill="#e9c9a0" fill-opacity=".5" stroke="#b5651d" stroke-dasharray="6 4" stroke-width="1.5"/>' +
        '<text x="' + (W - 100) + '" y="' + (pieFill.y + 52 * s + 34) + '" text-anchor="middle" class="etq naranja">Fuente de préstamo</text>', 'Préstamo'));
    }

    // transporte
    if (on.transporte) {
      var dt = parseFloat(d.DT) || 0;
      out.push(g('transporte', '<g transform="translate(860,70)"><rect x="0" y="0" width="70" height="30" rx="3" fill="#f2a900" stroke="#704d00"/><path d="M0 0 l14 -12 h56 l0 12 z" fill="#c98700"/>' +
        '<rect x="72" y="6" width="28" height="24" rx="3" fill="#2f5d8a"/><rect x="80" y="10" width="14" height="9" fill="#cfe3f2"/>' +
        '<circle cx="18" cy="34" r="7" fill="#222"/><circle cx="56" cy="34" r="7" fill="#222"/><circle cx="88" cy="34" r="7" fill="#222"/></g>' +
        '<path d="M960 92 h170" class="flecha"/><text x="1045" y="84" text-anchor="middle" class="etq naranja">DT = ' + dt + ' m' + (dt > 1000 ? ' (> 1 km)' : '') + '</text>', 'Transporte'));
    }

    // cota de calzada
    out.push('<path d="M' + supL + ' ' + (ySup - 60) + ' h' + (supR - supL) + '" class="cota"/><text x="600" y="' + (ySup - 66) + '" text-anchor="middle" class="etq tenue">Calzada ' + (d.P03 || '?') + ' m · ' + (d.P02 || '?') + ' km</text>');
    if (!rod) out.push('<text x="600" y="' + (ys - 20) + '" text-anchor="middle" class="etq tenue">Elija el tipo de rodadura</text>');

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Corte transversal de la vía">' + out.join('') + '</svg>';
  };
})(window.CCV);
