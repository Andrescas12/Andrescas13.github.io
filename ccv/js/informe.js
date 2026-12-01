/* =====================================================================
 * INFORME (R6), TABLA EXPORTABLE (R4) Y CARPETA DE SALIDA (R7)
 * ===================================================================== */
(function (CCV) {
  'use strict';

  function t(s) { // jsPDF con fuentes estándar solo admite WinAnsi
    return String(s == null ? '' : s).replace(/→/g, '->').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/∈/g, 'en')
      .replace(/[‐‑—]/g, '-').replace(/[^\x00-\xFF–“”‘’•…€]/g, '');
  }

  CCV.filasTabla = function (r) {
    return r.activadas.map(function (a) {
      return { 'N.º': a.n, 'Cap.': a.cap, 'Art.': a.art, 'Ítem': a.item, 'Descripción': a.d, 'Unidad': a.u, 'Regla que la activó': a.regla };
    });
  };

  CCV.tablaCSV = function (r) {
    var f = CCV.filasTabla(r), cab = Object.keys(f[0] || { 'N.º': 0 });
    var esc = function (v) { v = String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '﻿' + [cab.join(';')].concat(f.map(function (x) { return cab.map(function (k) { return esc(x[k]); }).join(';'); })).join('\r\n');
  };

  CCV.tablaXLSX = function (d, r, meta) {
    var wb = XLSX.utils.book_new();
    var ws = XLSX.utils.json_to_sheet(CCV.filasTabla(r));
    ws['!cols'] = [{ wch: 5 }, { wch: 5 }, { wch: 6 }, { wch: 9 }, { wch: 70 }, { wch: 8 }, { wch: 45 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Actividades');
    var des = r.descartadas.map(function (a) { return { 'Cap.': a.cap, 'Art.': a.art, 'Ítem': a.item, 'Descripción': a.d, 'Razón del descarte': a.razon }; });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(des), 'Descartadas');
    var ent = CCV.CAMPOS.map(function (c) { return { 'Código': c.c, 'Variable': c.n, 'Valor': d[c.c] || '' }; });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ent), 'Datos de entrada');
    var mat = r.matriz.map(function (m) {
      return { 'Regla': m.act.id, 'Ítem': m.act.item, 'Condición (Y lógico)': CCV.textoCondicion(m.act), 'Valores del caso': m.trazas.map(function (x) { return (x.ok ? '✓ ' : '✗ ') + (x.ok ? x.txtOk : x.txtNo); }).join(' | '), 'Resultado': m.ok ? 'ACTIVADA' : 'Descartada' };
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mat), 'Matriz de decisión');
    var difs = CCV.CATALOGO.filter(function (a) { return a.dif; }).map(function (a) { return { 'Ítem': a.item, 'Aplica al caso': r.activadas.some(function (x) { return x.item === a.item; }) ? 'Sí' : 'No', 'Diferencia Anexo A vs. texto oficial': a.dif }; });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(difs), 'Diferencias INVIAS');
    wb.Props = { Title: 'Tabla de actividades ' + (meta.carpeta || ''), Author: 'Grupo ' + meta.grupo };
    return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  };

  /* ---------- Informe PDF ----------
   * Estilos visuales del informe: solo cambian colores y portada; el contenido es el mismo (R6). */
  CCV.ESTILOS_INFORME = {
    bosque: { n: 'Bosque', portada: 'banda', pri: [27, 77, 46], osc: [15, 46, 27], acento: [163, 214, 64], suave: [236, 245, 232], linea: [200, 222, 192], txtAcento: [27, 77, 46] },
    esmeralda: { n: 'Esmeralda y ámbar', portada: 'lateral', pri: [6, 120, 95], osc: [4, 72, 58], acento: [245, 166, 35], suave: [232, 247, 241], linea: [190, 228, 214], txtAcento: [150, 90, 10] },
    oliva: { n: 'Oliva y tierra', portada: 'tarjeta', pri: [58, 90, 64], osc: [40, 58, 44], acento: [221, 161, 94], suave: [246, 243, 228], linea: [222, 214, 186], txtAcento: [140, 88, 34] },
    menta: { n: 'Menta moderna', portada: 'lateral', pri: [45, 106, 79], osc: [27, 67, 50], acento: [82, 183, 136], suave: [228, 246, 234], linea: [183, 228, 199], txtAcento: [45, 106, 79] },
    asfalto: { n: 'Asfalto y amarillo', portada: 'banda', pri: [43, 47, 54], osc: [24, 26, 30], acento: [242, 183, 5], suave: [243, 243, 240], linea: [214, 214, 208], txtAcento: [150, 110, 0] }
  };
  CCV.ESTILO_INFORME_DEF = 'bosque';

  CCV.informePDF = function (d, r, meta, extraccion, avisos) {
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ unit: 'mm', format: 'letter' });
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 20;
    var E = CCV.ESTILOS_INFORME[meta.estilo] || CCV.ESTILOS_INFORME[CCV.ESTILO_INFORME_DEF];
    var PRI = E.pri, OSC = E.osc, ACE = E.acento, SUA = E.suave, LIN = E.linea, GRIS = [95, 100, 98];
    var y = M;
    var fecha = meta.fecha || new Date();
    var fechaTxt = fecha.toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' }) + ', ' + fecha.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
    var fill = function (c) { doc.setFillColor(c[0], c[1], c[2]); };
    var draw = function (c) { doc.setDrawColor(c[0], c[1], c[2]); };
    var color = function (c) { doc.setTextColor(c[0], c[1], c[2]); };
    var mezcla = function (a, b, k) { return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * k); }); };
    var TOP = M + 6;

    function nueva() { doc.addPage(); y = TOP; }
    function espacio(h) { if (y + h > H - M - 4) nueva(); }
    function h1(num, s) {
      espacio(22);
      fill(PRI); doc.roundedRect(M, y - 6.5, 11, 11, 2, 2, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(255); doc.text(String(num), M + 5.5, y + 1.2, { align: 'center' });
      color(OSC); doc.setFontSize(17); doc.text(t(s), M + 15, y + 1.5);
      fill(ACE); doc.rect(M + 15, y + 4.2, 26, 1.2, 'F');
      fill(LIN); doc.rect(M + 41, y + 4.6, W - 2 * M - 41, 0.4, 'F');
      y += 13; doc.setTextColor(0);
    }
    function h2(s) {
      espacio(13);
      fill(ACE); doc.rect(M, y - 4, 1.4, 5.6, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); color(PRI); doc.text(t(s), M + 4, y);
      y += 6.5; doc.setTextColor(0);
    }
    function p(s, o) {
      o = o || {}; doc.setFont('helvetica', o.b ? 'bold' : (o.i ? 'italic' : 'normal')); doc.setFontSize(o.size || 10);
      if (o.color) color(o.color);
      var ls = doc.splitTextToSize(t(s), W - 2 * M - (o.ind || 0));
      ls.forEach(function (l) { espacio(5); doc.text(l, M + (o.ind || 0), y); y += (o.size || 10) * 0.45; });
      y += 2; doc.setTextColor(0);
    }
    function nota(s, tono) { // recuadro destacado
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      var ls = doc.splitTextToSize(t(s), W - 2 * M - 10), h = ls.length * 4.1 + 6;
      espacio(h + 2);
      fill(tono || SUA); doc.roundedRect(M, y - 4, W - 2 * M, h, 1.8, 1.8, 'F');
      fill(ACE); doc.rect(M, y - 4, 1.6, h, 'F');
      color(OSC); ls.forEach(function (l, i) { doc.text(l, M + 6, y + 0.8 + i * 4.1); });
      y += h + 2; doc.setTextColor(0);
    }
    function tabla(head, body, opts) {
      doc.autoTable(Object.assign({
        startY: y, head: [head.map(t)], body: body.map(function (r) { return r.map(t); }), margin: { left: M, right: M, top: TOP + 2, bottom: M + 2 },
        styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.7, valign: 'middle', lineColor: LIN, lineWidth: 0.15, textColor: [30, 34, 32] },
        headStyles: { fillColor: PRI, textColor: 255, fontStyle: 'bold', lineColor: PRI },
        alternateRowStyles: { fillColor: SUA }
      }, opts || {}));
      y = doc.lastAutoTable.finalY + 7;
    }
    function tarjetas(x, yy, w, items, oscuro) { // indicadores grandes
      var g = 4, cw = (w - g * (items.length - 1)) / items.length;
      items.forEach(function (it, i) {
        var cx = x + i * (cw + g);
        fill(oscuro ? mezcla(OSC, [255, 255, 255], 0.08) : SUA); doc.roundedRect(cx, yy, cw, 25, 2.5, 2.5, 'F');
        fill(ACE); doc.roundedRect(cx, yy, cw, 2.2, 1, 1, 'F');
        doc.setFont('helvetica', 'bold'); doc.setFontSize(22); oscuro ? doc.setTextColor(255) : color(PRI);
        doc.text(String(it[0]), cx + 5, yy + 14);
        doc.setFontSize(8.5); oscuro ? color(ACE) : color(OSC); doc.text(t(it[1]), cx + 5, yy + 20);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); oscuro ? doc.setTextColor(220) : color(GRIS); doc.text(t(it[2]), cx + 5, yy + 23.4);
      });
      doc.setTextColor(0);
    }
    function poly(pts, estilo) { // polígono cerrado con puntos absolutos
      var dl = []; for (var i = 1; i < pts.length; i++) dl.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]);
      doc.lines(dl, pts[0][0], pts[0][1], [1, 1], estilo || 'F', true);
    }
    function corte(x, yy, w, s) { // sección de vía estilizada para la portada
      s = s || 1;
      var ancho = w * 0.56, cx = x + (w - ancho) / 2, k = 5 * s, top = yy + 3.4 * s;
      var capas = [mezcla(PRI, [255, 255, 255], 0.55), mezcla(PRI, [255, 255, 255], 0.3), mezcla(OSC, [150, 110, 70], 0.45)], alto = [3.6 * s, 4.4 * s, 5.4 * s];
      capas.forEach(function (c, i) {
        fill(c); poly([[cx - i * k, top], [cx + ancho + i * k, top], [cx + ancho + (i + 1) * k, top + alto[i]], [cx - (i + 1) * k, top + alto[i]]]);
        top += alto[i];
      });
      fill([50, 54, 58]); poly([[cx - 1.5 * s, yy], [cx + ancho + 1.5 * s, yy], [cx + ancho + 3 * s, yy + 3.4 * s], [cx - 3 * s, yy + 3.4 * s]]);
      doc.setFillColor(255, 255, 255); for (var q = cx + 6; q < cx + ancho - 8; q += 10) doc.rect(q, yy + 1.4 * s, 5, 0.55, 'F');
      fill(ACE); doc.rect(cx + 1, yy + 0.5, 0.7, 2.4 * s, 'F'); doc.rect(cx + ancho - 1.7, yy + 0.5, 0.7, 2.4 * s, 'F');
      draw(mezcla(OSC, [255, 255, 255], 0.35)); doc.setLineWidth(0.3); doc.line(x, top + 0.5, x + w, top + 0.5);
      return top;
    }
    function barras(x, yy, w, datos) { // actividades por capítulo
      var max = Math.max.apply(null, datos.map(function (d0) { return d0[1]; }).concat([1])), fila = 6.2, etq = 66;
      datos.forEach(function (d0, i) {
        var by = yy + i * fila, bw = (w - etq - 12) * d0[1] / max;
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); color(d0[1] ? OSC : [160, 160, 160]);
        doc.text(t('Cap. ' + d0[0] + ' · ' + CCV.CAPITULOS[d0[0]]), x, by + 3.6);
        fill(SUA); doc.roundedRect(x + etq, by, w - etq - 12, 4.6, 1.2, 1.2, 'F');
        if (d0[1]) { fill(i % 2 ? PRI : mezcla(PRI, ACE, 0.45)); doc.roundedRect(x + etq, by, Math.max(bw, 2.4), 4.6, 1.2, 1.2, 'F'); }
        doc.setFont('helvetica', 'bold'); color(d0[1] ? PRI : [170, 170, 170]); doc.text(String(d0[1]), x + w - 9, by + 3.6);
      });
      y = yy + datos.length * fila + 6; doc.setTextColor(0);
    }

    var porCap = {}; for (var c0 = 2; c0 <= 9; c0++) porCap[c0] = 0;
    r.activadas.forEach(function (a) { porCap[a.cap] = (porCap[a.cap] || 0) + 1; });
    var datosCap = Object.keys(porCap).map(function (k) { return [k, porCap[k]]; });
    var kpis = [[r.activadas.length, 'actividades', 'identificadas por reglas'], [r.articulos.length, 'artículos', 'PDF extraídos'], [r.descartadas.length, 'descartadas', 'cada una con su razón']];
    var ficha = [['Grupo', meta.grupo], ['Caso', meta.caso], ['Integrantes', meta.integrantes || '-'], ['Docente', 'Ing. MEng. Mario César Romero López'], ['Generado', fechaTxt]];
    function fichaDatos(x, yy, w, claro) {
      ficha.forEach(function (kv) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8); claro ? color(ACE) : color(E.txtAcento); doc.text(t(kv[0].toUpperCase()), x, yy);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); claro ? doc.setTextColor(255) : doc.setTextColor(25);
        var ls = doc.splitTextToSize(t(kv[1]), w); doc.text(ls, x, yy + 4.8); yy += 4.8 + 5 * ls.length + 2.2;
      });
      doc.setTextColor(0); return yy;
    }
    function titulo(x, yy, w, claro) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); claro ? color(ACE) : color(E.txtAcento);
      doc.text(t('UNIVERSIDAD LA GRAN COLOMBIA · FACULTAD DE INGENIERÍAS'), x, yy);
      claro ? doc.setTextColor(230) : color(GRIS); doc.text(t('Construcción y Conservación de Vías · 2026-II · Actividad final'), x, yy + 5);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(25); claro ? doc.setTextColor(255) : color(OSC);
      var ls = doc.splitTextToSize(t('Actividades de construcción del proyecto vial'), w); doc.text(ls, x, yy + 19); yy += 19 + ls.length * 10;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); claro ? doc.setTextColor(235) : color(GRIS);
      ls = doc.splitTextToSize(t('Según las Especificaciones Generales de Construcción de Carreteras INVIAS 2022'), w); doc.text(ls, x, yy); yy += ls.length * 5 + 4;
      return yy;
    }
    function proyecto(x, yy, w, claro) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); claro ? color(ACE) : color(E.txtAcento); doc.text('PROYECTO', x, yy);
      doc.setFontSize(15); claro ? doc.setTextColor(255) : color(PRI);
      var ls = doc.splitTextToSize(t(d.P01 || 'Proyecto sin nombre'), w); doc.text(ls, x, yy + 7); yy += 7 + ls.length * 6.5;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); claro ? doc.setTextColor(225) : color(GRIS);
      doc.text(t((d.P02 || '?') + ' km · calzada de ' + (d.P03 || '?') + ' m · terreno ' + String(d.P04 || '').toLowerCase() + ' · rodadura ' + (d.ROD || '')), x, yy);
      return yy + 6;
    }

    // ---------- PORTADA ----------
    if (E.portada === 'lateral') {
      var cw = 74;
      fill(OSC); doc.rect(0, 0, cw, H, 'F');
      fill(PRI); doc.rect(cw, 0, 3, H, 'F'); fill(ACE); doc.rect(cw + 3, 0, 1.2, H, 'F');
      // eje de vía en la columna
      fill(mezcla(OSC, [255, 255, 255], 0.12)); doc.rect(cw / 2 - 9, 0, 18, H, 'F');
      doc.setFillColor(255, 255, 255); for (var vy = 4; vy < H; vy += 14) doc.rect(cw / 2 - 0.6, vy, 1.2, 7, 'F');
      fill(ACE); doc.rect(cw / 2 - 8.2, 0, 0.6, H, 'F'); doc.rect(cw / 2 + 7.6, 0, 0.6, H, 'F');
      fill(OSC); doc.roundedRect(8, 150, cw - 16, 112, 3, 3, 'F');
      fichaDatos(13, 160, cw - 26, true);
      var yy = titulo(cw + 14, 34, W - cw - 30, false);
      yy = proyecto(cw + 14, yy + 10, W - cw - 30, false);
      corte(cw + 14, yy + 10, W - cw - 30, 1.1);
      tarjetas(cw + 14, yy + 48, W - cw - 30, kpis, false);
      y = yy + 84; doc.setFont('helvetica', 'bold'); doc.setFontSize(9); color(PRI); doc.text(t('Actividades por capítulo'), cw + 14, y); y += 4;
      barras(cw + 14, y, W - cw - 30, datosCap);
    } else if (E.portada === 'tarjeta') {
      fill(SUA); doc.rect(0, 0, W, H, 'F');
      fill(PRI); doc.rect(0, 0, W, 12, 'F'); fill(ACE); doc.rect(0, 12, W, 1.6, 'F');
      doc.setFillColor(255, 255, 255); doc.roundedRect(M - 4, 26, W - 2 * M + 8, H - 48, 4, 4, 'F');
      draw(LIN); doc.setLineWidth(0.4); doc.roundedRect(M - 4, 26, W - 2 * M + 8, H - 48, 4, 4, 'S');
      var y2 = titulo(M + 6, 42, W - 2 * M - 12, false);
      corte(M + 6, y2 + 6, W - 2 * M - 12, 1.25);
      y2 = proyecto(M + 6, y2 + 44, W - 2 * M - 12, false);
      tarjetas(M + 6, y2 + 6, W - 2 * M - 12, kpis, false);
      fill(LIN); doc.rect(M + 6, y2 + 40, W - 2 * M - 12, 0.4, 'F');
      var col = (W - 2 * M - 12) / 2;
      var fa = ficha; ficha = fa.slice(0, 3); fichaDatos(M + 6, y2 + 50, col - 6, false); ficha = fa.slice(3); fichaDatos(M + 6 + col, y2 + 50, col - 6, false); ficha = fa;
      fill(PRI); doc.rect(0, H - 12, W, 12, 'F');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(255); doc.text(t('Informe generado por la aplicación Vía Nueva · ' + meta.carpeta), M, H - 4.8);
    } else { // banda
      fill(OSC); doc.rect(0, 0, W, 96, 'F');
      fill(PRI); doc.circle(W - 22, 14, 44, 'F'); fill(mezcla(PRI, ACE, 0.25)); doc.circle(W - 4, 2, 20, 'F');
      titulo(M, 22, W - 2 * M - 30, true);
      fill([48, 52, 56]); doc.rect(0, 76, W, 14, 'F');
      doc.setFillColor(255, 255, 255); for (var xx = 6; xx < W; xx += 18) doc.rect(xx, 82.3, 9, 1.4, 'F');
      fill(ACE); doc.rect(0, 77, W, 0.8, 'F'); doc.rect(0, 88.2, W, 0.8, 'F');
      fill(ACE); doc.rect(0, 96, W, 2.5, 'F');
      var y4 = proyecto(M, 112, W - 2 * M, false);
      tarjetas(M, y4 + 2, W - 2 * M, kpis, false);
      y4 += 33;
      fill(SUA); doc.roundedRect(M, y4, W - 2 * M, 40, 2.5, 2.5, 'F');
      var half = (W - 2 * M) / 2, fb = ficha;
      ficha = fb.slice(0, 3); fichaDatos(M + 6, y4 + 7, half - 12, false); ficha = fb.slice(3); fichaDatos(M + half + 2, y4 + 7, half - 10, false); ficha = fb;
      y = y4 + 49; doc.setFont('helvetica', 'bold'); doc.setFontSize(9); color(PRI); doc.text(t('Actividades por capítulo'), M, y); y += 4;
      barras(M, y, W - 2 * M, datosCap);
    }
    doc.setTextColor(0);

    // ---------- 1. DESCRIPCIÓN ----------
    nueva();
    h1(1, 'Descripción del proyecto');
    p('Proyecto de construcción nueva "' + (d.P01 || '') + '", con una longitud de ' + (d.P02 || '?') + ' km, ancho de calzada de ' + (d.P03 || '?') + ' m y terreno ' + String(d.P04 || '').toLowerCase() + '. Se consideran únicamente actividades de construcción nueva; quedan fuera del alcance las cantidades de obra, precios unitarios, presupuesto y programación.');
    tabla(['Código', 'Variable', 'Valor'], CCV.CAMPOS.map(function (c) { return [c.c, c.n, d[c.c] || '-']; }), { styles: { font: 'helvetica', fontSize: 7.8, cellPadding: 1.25, lineColor: LIN, lineWidth: 0.15, textColor: [30, 34, 32] }, columnStyles: { 0: { cellWidth: 20, fontStyle: 'bold', textColor: PRI }, 2: { cellWidth: 45, fontStyle: 'bold' } } });
    if (avisos && avisos.length) {
      h2('Validación de los datos de entrada');
      avisos.forEach(function (a) { nota((a.nivel === 'error' ? 'Incoherencia: ' : 'Aviso: ') + a.t, a.nivel === 'error' ? [252, 236, 228] : null); });
    } else nota('Validación de datos: no se detectaron incoherencias en los datos de entrada.');

    // ---------- 2. METODOLOGÍA ----------
    nueva();
    h1(2, 'Metodología');
    p('La aplicación aplica reglas de decisión explícitas y trazables, tomadas del Anexo A de la actividad. Cada actividad del catálogo tiene un conjunto de condiciones sobre los datos de entrada que deben cumplirse todas (Y lógico); "o" indica que basta con una. Los campos P01 a P04 son descriptivos y no activan actividades. Las clases de subbase y base se asignan por categoría de tránsito: NT1 -> clase C, NT2 -> clase B, NT3 -> clase A. Cuando un artículo pide un ítem por cada tipo (diámetro de tubería), se genera un ítem por cada valor del caso.');
    nota('No se usa inteligencia artificial en tiempo de ejecución para decidir las actividades: cada resultado sale de una regla escrita que se puede leer y explicar.');
    // flujo en pasos
    var pasos = ['Caso por formulario o CSV', 'Normalización y validación', 'Matriz de decisión', 'Tabla y descartes', 'Extracción de artículos', 'Informe y carpeta'];
    espacio(22);
    var pw = (W - 2 * M - 5 * 3) / 6;
    pasos.forEach(function (s, i) {
      var px = M + i * (pw + 3);
      fill(i % 2 ? SUA : mezcla(SUA, LIN, 0.5)); doc.roundedRect(px, y, pw, 15, 1.8, 1.8, 'F');
      fill(PRI); doc.circle(px + 4.2, y + 4.2, 2.6, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(255); doc.text(String(i + 1), px + 4.2, y + 5.3, { align: 'center' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.2); color(OSC); doc.text(doc.splitTextToSize(t(s), pw - 3), px + 2, y + 10);
    });
    y += 22; doc.setTextColor(0);
    h2('Matriz de decisión evaluada para este caso');
    tabla(['Regla', 'Ítem', 'Condición de activación', 'Evaluación con los datos del caso', 'Resultado'],
      r.matriz.map(function (m) {
        return [m.act.id, m.act.item, CCV.textoCondicion(m.act), m.trazas.map(function (x) { return (x.ok ? 'Sí: ' + x.txtOk : 'No: ' + x.txtNo); }).join(' | '), m.ok ? 'ACTIVADA' : 'Descartada'];
      }),
      {
        styles: { font: 'helvetica', fontSize: 7, cellPadding: 1.3, lineColor: LIN, lineWidth: 0.15 },
        columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 15, fontStyle: 'bold' }, 2: { cellWidth: 55 }, 4: { cellWidth: 21, fontStyle: 'bold', halign: 'center' } },
        didParseCell: function (c) {
          if (c.section === 'body' && c.column.index === 4) {
            if (c.cell.raw === 'ACTIVADA') { c.cell.styles.fillColor = PRI; c.cell.styles.textColor = 255; }
            else c.cell.styles.textColor = [150, 150, 150];
          }
        }
      });
    var notas = CCV.CATALOGO.filter(function (a) { return a.nota; });
    notas.forEach(function (a) { p('Nota ' + a.item + ': ' + a.nota, { size: 8.5, i: true, color: GRIS }); });

    // ---------- 3. ACTIVIDADES ----------
    nueva();
    h1(3, 'Actividades identificadas');
    tarjetas(M, y - 2, W - 2 * M, kpis, true);
    y += 30;
    tabla(['N.º', 'Cap.', 'Art.', 'Ítem', 'Descripción', 'Unidad', 'Regla que la activó'],
      r.activadas.map(function (a) { return [a.n, a.cap, a.art, a.item, a.d, a.u, a.regla]; }),
      { columnStyles: { 0: { cellWidth: 9, halign: 'center' }, 1: { cellWidth: 9, halign: 'center' }, 2: { cellWidth: 10 }, 3: { cellWidth: 15, fontStyle: 'bold', textColor: PRI }, 5: { cellWidth: 14, halign: 'center' }, 6: { cellWidth: 42, textColor: GRIS } } });
    var conf = r.activadas.filter(function (a) { return a.confirmar; });
    if (conf.length) nota('Los ítems ' + conf.map(function (a) { return a.item; }).join(', ') + ' están marcados en el Anexo A para confirmarse con especial cuidado en el texto 2022, porque el artículo cambió de estructura frente a ediciones anteriores.');
    var difs = CCV.CATALOGO.filter(function (a) { return a.dif; });
    var difAct = difs.filter(function (a) { return r.activadas.some(function (x) { return x.item === a.item; }); });
    h2('Diferencias detectadas frente al texto oficial INVIAS 2022');
    p('Al contrastar el Anexo A con el numeral «Ítem de pago» de cada artículo del PDF oficial se encontraron las diferencias siguientes. Conforme al numeral 3 de la actividad, la aplicación usa el valor oficial.' + (difAct.length ? ' Afectan a este caso (marcadas con *): ' + difAct.map(function (a) { return a.item; }).join(', ') + '.' : ' Ninguna afecta a este caso.'), { size: 9 });
    tabla(['Ítem', 'Diferencia y valor oficial usado'], difs.map(function (a) { return [a.item + (difAct.indexOf(a) >= 0 ? ' *' : ''), a.dif]; }), { styles: { font: 'helvetica', fontSize: 7.5, cellPadding: 1.5, lineColor: LIN, lineWidth: 0.15 }, columnStyles: { 0: { cellWidth: 16, fontStyle: 'bold', textColor: PRI } } });
    if (extraccion && extraccion.verif) {
      var dif = extraccion.verif.filter(function (v) { return v.estado !== 'encontrado'; });
      h2('Verificación contra el texto oficial');
      nota('Para cada ítem se buscó su código en la sección de pago del artículo extraído. ' + (dif.length ? 'Requieren revisión manual: ' + dif.map(function (v) { return v.item; }).join(', ') + '.' : 'Todos los ítems se encontraron en el texto oficial.'));
    }

    // ---------- 4. JUSTIFICACIÓN ----------
    nueva();
    h1(4, 'Justificación por capítulo');
    var j = CCV.justificar(d, r);
    for (var cap = 2; cap <= 9; cap++) {
      h2('Capítulo ' + cap + ' · ' + CCV.CAPITULOS[cap] + (porCap[cap] ? '  (' + porCap[cap] + (porCap[cap] === 1 ? ' actividad)' : ' actividades)') : ''));
      p(j[cap].texto || 'Sin actividades.', porCap[cap] ? {} : { color: GRIS, i: true });
    }

    // ---------- 5. ESPECIFICACIONES ----------
    nueva();
    h1(5, 'Especificaciones aplicables');
    var arch = (extraccion && extraccion.archivos) || [];
    p('Los siguientes archivos se extrajeron automáticamente del PDF oficial de las Especificaciones Generales de Construcción de Carreteras 2022' + (extraccion && extraccion.fuente ? ' ("' + extraccion.fuente + '")' : '') + ', uno por artículo aunque genere varios ítems, y se guardaron en la carpeta /especificaciones.');
    tabla(['N.º', 'Artículo', 'Archivo', 'Páginas en el original', 'N.º pág.'],
      r.articulos.map(function (art, i) {
        var a = arch.find(function (x) { return x.art === art; });
        return [i + 1, art + '-22', CCV.nombreArchivoArticulo(art), a ? (extraccion.tipo === 'varios' ? 'archivo independiente' : a.desde + ' a ' + a.hasta) : 'NO EXTRAÍDO', a ? a.paginas : '-'];
      }), { columnStyles: { 0: { cellWidth: 9, halign: 'center' }, 1: { cellWidth: 18, fontStyle: 'bold', textColor: PRI }, 3: { cellWidth: 30 }, 4: { cellWidth: 14, halign: 'center' } } });
    nota('Total: ' + r.articulos.length + ' archivos, uno por artículo; las ' + r.activadas.length + ' actividades salen de ' + r.articulos.length + ' artículos.');

    // ---------- 6. CONCLUSIONES ----------
    // Las redacta el grupo: se escriben en la pestaña 5 o, si se dejan vacías, quedan renglones y un campo para llenar.
    nueva();
    h1(6, 'Conclusiones');
    var propias = String(meta.conclusiones || '').trim();
    if (propias) {
      propias.split(/\n\s*\n|\n(?=\s*[-•*]\s)/).forEach(function (par) {
        par = par.replace(/^\s*[-•*]\s*/, '').replace(/\s*\n\s*/g, ' ').trim();
        if (par) p('•  ' + par, { ind: 0 });
      });
      p('Conclusiones redactadas por el grupo ' + meta.grupo + '.', { size: 8.5, i: true, color: GRIS });
    } else {
      p('Espacio para que el grupo redacte sus propias conclusiones sobre el caso analizado, a partir de la información de este informe: datos de entrada y observaciones (sección 1), actividades identificadas (sección 3), justificación por capítulo (sección 4) y especificaciones aplicables (sección 5).', { i: true, color: GRIS });
      y += 2;
      var y0 = y, yFin = H - M - 8;
      draw(LIN); doc.setLineWidth(0.25);
      for (var yl = y0 + 8; yl <= yFin; yl += 8) doc.line(M, yl, W - M, yl);
      if (doc.AcroFormTextField) { // campo rellenable: se puede escribir en el lector de PDF o imprimir y escribir a mano
        var campo = new doc.AcroFormTextField();
        campo.fieldName = 'Conclusiones'; campo.multiline = true; campo.fontSize = 10;
        campo.x = M; campo.y = y0; campo.width = W - 2 * M; campo.height = yFin - y0;
        doc.addField(campo);
      }
      y = yFin;
    }

    // encabezados y pies
    var n = doc.internal.getNumberOfPages();
    for (var i = 2; i <= n; i++) {
      doc.setPage(i);
      fill(PRI); doc.rect(0, 0, W, 3.2, 'F'); fill(ACE); doc.rect(0, 3.2, 38, 1, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); color(PRI);
      doc.text(t('VÍA NUEVA · ' + meta.carpeta), M, 12);
      doc.setFont('helvetica', 'normal'); color(GRIS);
      doc.text(doc.splitTextToSize(t(d.P01 || ''), 110)[0], W - M, 12, { align: 'right' });
      draw(LIN); doc.setLineWidth(0.25); doc.line(M, 14.5, W - M, 14.5);
      doc.text(t('CCV 2026-II · Generado por la aplicación · ' + fechaTxt), M, H - 9);
      fill(SUA); doc.roundedRect(W - M - 24, H - 13, 24, 6, 3, 3, 'F');
      doc.setFont('helvetica', 'bold'); color(PRI); doc.text(t(i + ' / ' + n), W - M - 12, H - 8.9, { align: 'center' });
    }
    return doc.output('arraybuffer');
  };

  /* ---------- Carpeta Grupo_X_Caso_Y en un ZIP (R7) ---------- */
  CCV.armarZip = function (d, r, meta, extraccion, avisos) {
    var zip = new JSZip();
    var raiz = zip.folder(meta.carpeta);
    var base = 'Tabla_actividades_' + meta.carpeta;
    raiz.folder('tabla').file(base + '.xlsx', CCV.tablaXLSX(d, r, meta));
    raiz.folder('tabla').file(base + '.csv', CCV.tablaCSV(r));
    var esp = raiz.folder('especificaciones');
    ((extraccion && extraccion.archivos) || []).forEach(function (a) { esp.file(a.nombre, a.bytes); });
    raiz.folder('informe').file('Informe_' + meta.carpeta + '.pdf', CCV.informePDF(d, r, meta, extraccion, avisos));
    raiz.file('datos_entrada_' + meta.carpeta + '.csv', '﻿' + CCV.aCSV(d));
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 3 } });
  };
})(window.CCV);
