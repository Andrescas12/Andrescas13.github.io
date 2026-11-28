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

  /* ---------- Informe PDF ---------- */
  CCV.informePDF = function (d, r, meta, extraccion, avisos) {
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ unit: 'mm', format: 'letter' });
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 20;
    var y = M;
    var AZUL = [24, 54, 92], OCRE = [196, 140, 40], GRIS = [90, 90, 90];
    var fecha = meta.fecha || new Date();
    var fechaTxt = fecha.toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' }) + ', ' + fecha.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

    function nueva() { doc.addPage(); y = M + 4; }
    function espacio(h) { if (y + h > H - M) nueva(); }
    function h1(s) { espacio(16); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor.apply(doc, AZUL); doc.text(t(s), M, y); y += 2; doc.setDrawColor.apply(doc, OCRE); doc.setLineWidth(0.6); doc.line(M, y, M + 30, y); y += 7; doc.setTextColor(0); }
    function h2(s) { espacio(12); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor.apply(doc, AZUL); doc.text(t(s), M, y); y += 6; doc.setTextColor(0); }
    function p(s, o) {
      o = o || {}; doc.setFont('helvetica', o.b ? 'bold' : (o.i ? 'italic' : 'normal')); doc.setFontSize(o.size || 10);
      if (o.color) doc.setTextColor.apply(doc, o.color);
      var ls = doc.splitTextToSize(t(s), W - 2 * M - (o.ind || 0));
      ls.forEach(function (l) { espacio(5); doc.text(l, M + (o.ind || 0), y); y += (o.size || 10) * 0.45; });
      y += 2; doc.setTextColor(0);
    }
    function tabla(head, body, opts) {
      doc.autoTable(Object.assign({
        startY: y, head: [head.map(t)], body: body.map(function (r) { return r.map(t); }), margin: { left: M, right: M, top: M + 4, bottom: M },
        styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.6, valign: 'middle' },
        headStyles: { fillColor: AZUL, textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [245, 242, 235] }
      }, opts || {}));
      y = doc.lastAutoTable.finalY + 6;
    }

    // ---------- PORTADA ----------
    doc.setFillColor.apply(doc, AZUL); doc.rect(0, 0, W, 95, 'F');
    doc.setFillColor.apply(doc, OCRE); doc.rect(0, 95, W, 2.5, 'F');
    // franja de "vía"
    doc.setFillColor(60, 60, 60); doc.rect(0, 70, W, 14, 'F');
    doc.setFillColor(255, 255, 255); for (var xx = 6; xx < W; xx += 18) doc.rect(xx, 76.3, 9, 1.4, 'F');
    doc.setTextColor(255); doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    doc.text(t('Universidad La Gran Colombia · Facultad de Ingenierías'), M, 22);
    doc.text(t('Construcción y Conservación de Vías · 2026-II'), M, 28);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
    doc.text(doc.splitTextToSize(t('Actividades de construcción del proyecto vial'), W - 2 * M), M, 45);
    doc.setFontSize(11); doc.setFont('helvetica', 'normal');
    doc.text(t('Según las Especificaciones Generales de Construcción de Carreteras INVIAS 2022'), M, 62);
    doc.setTextColor(0);
    y = 115;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
    doc.splitTextToSize(t(d.P01 || 'Proyecto sin nombre'), W - 2 * M).forEach(function (l) { doc.text(l, M, y); y += 8; });
    y += 6;
    [['Grupo', meta.grupo], ['Caso', meta.caso], ['Integrantes', meta.integrantes || '—'], ['Docente', 'Ing. MEng. Mario César Romero López'], ['Fecha y hora de generación', fechaTxt]].forEach(function (kv) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor.apply(doc, GRIS); doc.text(t(kv[0]), M, y);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(0);
      var ls = doc.splitTextToSize(t(kv[1]), W - 2 * M - 55); doc.text(ls, M + 55, y); y += 7 * ls.length;
    });
    y += 8;
    doc.setFillColor(245, 242, 235); doc.roundedRect(M, y, W - 2 * M, 26, 2, 2, 'F');
    doc.setFontSize(10); doc.setFont('helvetica', 'bold');
    doc.text(t(r.activadas.length + ' actividades'), M + 8, y + 11); doc.text(t(r.articulos.length + ' artículos'), M + 65, y + 11); doc.text(t(r.descartadas.length + ' ítems descartados'), M + 118, y + 11);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor.apply(doc, GRIS);
    doc.text(t('identificadas por reglas'), M + 8, y + 17); doc.text(t('PDF extraídos'), M + 65, y + 17); doc.text(t('con su razón'), M + 118, y + 17);
    doc.setTextColor(0);

    // ---------- 1. DESCRIPCIÓN ----------
    nueva();
    h1('1. Descripción del proyecto');
    p('Proyecto de construcción nueva "' + (d.P01 || '') + '", con una longitud de ' + (d.P02 || '?') + ' km, ancho de calzada de ' + (d.P03 || '?') + ' m y terreno ' + String(d.P04 || '').toLowerCase() + '. Se consideran únicamente actividades de construcción nueva; quedan fuera del alcance las cantidades de obra, precios unitarios, presupuesto y programación.');
    tabla(['Código', 'Variable', 'Valor'], CCV.CAMPOS.map(function (c) { return [c.c, c.n, d[c.c] || '—']; }), { columnStyles: { 0: { cellWidth: 20, fontStyle: 'bold' }, 2: { cellWidth: 45 } } });
    if (avisos && avisos.length) {
      h2('Validación de los datos de entrada');
      avisos.forEach(function (a) { p((a.nivel === 'error' ? '[!] ' : '[i] ') + a.t, { size: 9, ind: 3 }); });
    } else p('Validación de datos: no se detectaron incoherencias en los datos de entrada.', { i: true, size: 9 });

    // ---------- 2. METODOLOGÍA ----------
    nueva();
    h1('2. Metodología');
    p('La aplicación aplica reglas de decisión explícitas y trazables, tomadas del Anexo A de la actividad. Cada actividad del catálogo tiene un conjunto de condiciones sobre los datos de entrada que deben cumplirse todas (Y lógico); "o" indica que basta con una. Los campos P01 a P04 son descriptivos y no activan actividades. Las clases de subbase y base se asignan por categoría de tránsito: NT1 -> clase C, NT2 -> clase B, NT3 -> clase A. Cuando un artículo pide un ítem por cada tipo (diámetro de tubería), se genera un ítem por cada valor del caso. No se usa inteligencia artificial en tiempo de ejecución para decidir las actividades.');
    p('Flujo: (1) lectura del caso por formulario o CSV; (2) normalización y validación de coherencia; (3) evaluación de la matriz de decisión; (4) tabla de actividades y descartes; (5) extracción automática de los artículos desde el PDF oficial local; (6) generación de este informe y de la carpeta ' + meta.carpeta + '.');
    h2('Matriz de decisión evaluada para este caso');
    tabla(['Regla', 'Ítem', 'Condición de activación', 'Evaluación con los datos del caso', 'Resultado'],
      r.matriz.map(function (m) {
        return [m.act.id, m.act.item, CCV.textoCondicion(m.act), m.trazas.map(function (x) { return (x.ok ? 'Sí: ' + x.txtOk : 'No: ' + x.txtNo); }).join(' | '), m.ok ? 'ACTIVADA' : 'Descartada'];
      }),
      {
        styles: { font: 'helvetica', fontSize: 7, cellPadding: 1.2 },
        columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 15 }, 2: { cellWidth: 55 }, 4: { cellWidth: 20, fontStyle: 'bold' } },
        didParseCell: function (c) { if (c.section === 'body' && c.column.index === 4) c.cell.styles.textColor = c.cell.raw === 'ACTIVADA' ? [20, 120, 60] : [160, 160, 160]; }
      });
    var notas = CCV.CATALOGO.filter(function (a) { return a.nota; });
    notas.forEach(function (a) { p('Nota ' + a.item + ': ' + a.nota, { size: 8.5, i: true }); });

    // ---------- 3. ACTIVIDADES ----------
    nueva();
    h1('3. Actividades identificadas');
    tabla(['N.º', 'Cap.', 'Art.', 'Ítem', 'Descripción', 'Unidad', 'Regla que la activó'],
      r.activadas.map(function (a) { return [a.n, a.cap, a.art, a.item, a.d, a.u, a.regla]; }),
      { columnStyles: { 0: { cellWidth: 9 }, 1: { cellWidth: 9 }, 2: { cellWidth: 10 }, 3: { cellWidth: 15 }, 5: { cellWidth: 14 }, 6: { cellWidth: 42 } } });
    var conf = r.activadas.filter(function (a) { return a.confirmar; });
    if (conf.length) p('Los ítems ' + conf.map(function (a) { return a.item; }).join(', ') + ' están marcados en el Anexo A para confirmarse con especial cuidado en el texto 2022, porque el artículo cambió de estructura frente a ediciones anteriores.', { size: 9, i: true });
    var difs = CCV.CATALOGO.filter(function (a) { return a.dif; });
    var difAct = difs.filter(function (a) { return r.activadas.some(function (x) { return x.item === a.item; }); });
    h2('Diferencias detectadas frente al texto oficial INVIAS 2022');
    p('Al contrastar el Anexo A con el numeral «Ítem de pago» de cada artículo del PDF oficial se encontraron las diferencias siguientes. Conforme al numeral 3 de la actividad, la aplicación usa el valor oficial.' + (difAct.length ? ' Afectan a este caso: ' + difAct.map(function (a) { return a.item; }).join(', ') + '.' : ' Ninguna afecta a este caso.'), { size: 9 });
    tabla(['Ítem', 'Diferencia y valor oficial usado'], difs.map(function (a) { return [a.item + (difAct.indexOf(a) >= 0 ? ' *' : ''), a.dif]; }), { styles: { font: 'helvetica', fontSize: 7.5, cellPadding: 1.4 }, columnStyles: { 0: { cellWidth: 16, fontStyle: 'bold' } } });
    if (extraccion && extraccion.verif) {
      var dif = extraccion.verif.filter(function (v) { return v.estado !== 'encontrado'; });
      h2('Verificación contra el texto oficial');
      p('Para cada ítem se buscó su código en la sección de pago del artículo extraído. ' + (dif.length ? 'Requieren revisión manual: ' + dif.map(function (v) { return v.item; }).join(', ') + '.' : 'Todos los ítems se encontraron en el texto oficial.'), { size: 9 });
    }

    // ---------- 4. JUSTIFICACIÓN ----------
    nueva();
    h1('4. Justificación por capítulo');
    var j = CCV.justificar(d, r);
    for (var cap = 2; cap <= 9; cap++) {
      h2('Capítulo ' + cap + ' · ' + CCV.CAPITULOS[cap]);
      p(j[cap].texto || 'Sin actividades.');
    }

    // ---------- 5. ESPECIFICACIONES ----------
    nueva();
    h1('5. Especificaciones aplicables');
    var arch = (extraccion && extraccion.archivos) || [];
    p('Los siguientes archivos se extrajeron automáticamente del PDF oficial de las Especificaciones Generales de Construcción de Carreteras 2022' + (extraccion && extraccion.fuente ? ' ("' + extraccion.fuente + '")' : '') + ', uno por artículo aunque genere varios ítems, y se guardaron en la carpeta /especificaciones.');
    tabla(['N.º', 'Artículo', 'Archivo', 'Páginas en el original', 'N.º pág.'],
      r.articulos.map(function (art, i) {
        var a = arch.find(function (x) { return x.art === art; });
        return [i + 1, art + '-22', CCV.nombreArchivoArticulo(art), a ? (extraccion.tipo === 'varios' ? 'archivo independiente' : a.desde + ' a ' + a.hasta) : 'NO EXTRAÍDO', a ? a.paginas : '—'];
      }), { columnStyles: { 0: { cellWidth: 9 }, 1: { cellWidth: 18 }, 3: { cellWidth: 30 }, 4: { cellWidth: 14 } } });
    p('Total: ' + r.articulos.length + ' archivos, uno por artículo; las ' + r.activadas.length + ' actividades salen de ' + r.articulos.length + ' artículos.', { b: true });

    // ---------- 6. CONCLUSIONES ----------
    h1('6. Conclusiones');
    var porCap = {}; r.activadas.forEach(function (a) { porCap[a.cap] = (porCap[a.cap] || 0) + 1; });
    var mayor = Object.keys(porCap).sort(function (a, b) { return porCap[b] - porCap[a]; })[0];
    var concl = [
      'Para el proyecto "' + (d.P01 || '') + '" la aplicación identificó ' + r.activadas.length + ' actividades de construcción, regidas por ' + r.articulos.length + ' artículos de las Especificaciones Generales INVIAS 2022, y descartó ' + r.descartadas.length + ' ítems del catálogo con su razón explícita.',
      'El capítulo con más actividades es el ' + mayor + ' (' + CCV.CAPITULOS[mayor] + '), con ' + porCap[mayor] + ' ítems.',
      'La estructura de pavimento queda definida por la rodadura ' + (d.ROD === 'TS' ? 'en tratamiento superficial' : String(d.ROD || '').toLowerCase()) + (d.ROD !== 'Afirmado' ? ' y el tránsito ' + d.NT + ', que fija la clase de las capas granulares' : '') + '.',
      'Cada actividad es trazable a una regla de decisión: un cambio en cualquier dato de entrada se refleja de inmediato en la tabla, en la matriz de decisión y en los artículos extraídos, sin respuestas predefinidas.',
      'Si un ítem de pago o una unidad difiere del texto oficial vigente, prevalece el texto oficial; la verificación automática contra la sección de pago de cada artículo ayuda a detectar esas diferencias.'
    ];
    if (avisos && avisos.length) concl.push('Se detectaron ' + avisos.length + ' observaciones de validación en los datos de entrada, descritas en la sección 1.');
    concl.forEach(function (c) { p('• ' + c, { ind: 2 }); });

    // encabezados y pies
    var n = doc.internal.getNumberOfPages();
    for (var i = 2; i <= n; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor.apply(doc, GRIS);
      doc.text(t('CCV 2026-II · ' + meta.carpeta + ' · ' + (d.P01 || '')), M, 11);
      doc.text(t('Página ' + i + ' de ' + n), W - M, H - 10, { align: 'right' });
      doc.text(t('Generado por la aplicación · ' + fechaTxt), M, H - 10);
      doc.setDrawColor(210); doc.setLineWidth(0.2); doc.line(M, 13, W - M, 13);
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
