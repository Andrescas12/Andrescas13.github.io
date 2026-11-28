/* =====================================================================
 * EXTRACCIÓN AUTOMÁTICA DE ARTÍCULOS (R5)
 * Lee el PDF oficial EGCC 2022 guardado localmente, ubica el encabezado
 * «Artículo XXX – 22» de cada artículo y corta sus páginas en un PDF
 * independiente con nombre Art_XXX-22_Titulo.pdf.
 * También acepta un .zip o varios .pdf ya separados por artículo.
 * Todo ocurre en el navegador: no se sube nada a internet.
 * ===================================================================== */
(function (CCV) {
  'use strict';

  var RE_ENC = /^ART[IÍ]CULO\s*(\d{3})\s*[-–—‐‑]?\s*22\b\s*[.:\-–—]?\s*(.*)$/i;
  var RE_CAP = /^CAP[IÍ]TULO\s+\d+\b/i;

  /* ---------- pdf.js: carga perezosa compatible con file:// ---------- */
  var cargaWorker = null;
  function prepararPdfjs() {
    var lib = window.pdfjsLib;
    if (!lib) return Promise.reject(new Error('pdf.js no está cargado'));
    if (location.protocol !== 'file:') {
      lib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
      return Promise.resolve(lib);
    }
    // En file:// los Web Workers están bloqueados: se usa el worker en el hilo principal.
    if (!cargaWorker) cargaWorker = new Promise(function (ok, mal) {
      var s = document.createElement('script');
      s.src = 'lib/pdf.worker.min.js';
      s.onload = function () { ok(lib); };
      s.onerror = function () { mal(new Error('No se pudo cargar lib/pdf.worker.min.js')); };
      document.head.appendChild(s);
    });
    return cargaWorker;
  }

  CCV.prepararPdfjs = prepararPdfjs;

  /* Reconstruye las líneas de texto de una página a partir de los fragmentos de pdf.js */
  function lineasDePagina(tc, alto) {
    var items = tc.items.filter(function (i) { return i.str && i.str.trim() !== ''; }).map(function (i) {
      return { s: i.str, x: i.transform[4], y: i.transform[5], w: i.width || 0, h: Math.abs(i.transform[3]) || 10 };
    });
    items.sort(function (a, b) { return (b.y - a.y) || (a.x - b.x); });
    var lineas = [];
    items.forEach(function (it) {
      var l = lineas.length ? lineas[lineas.length - 1] : null;
      if (l && Math.abs(l.y - it.y) <= Math.max(2, it.h * 0.4)) l.its.push(it);
      else lineas.push({ y: it.y, its: [it] });
    });
    return lineas.map(function (l) {
      l.its.sort(function (a, b) { return a.x - b.x; });
      var t = '', fin = null;
      l.its.forEach(function (it) {
        if (fin != null && it.x - fin > 1.2) t += ' ';
        t += it.s; fin = it.x + it.w;
      });
      return { t: t.replace(/\s+/g, ' ').trim(), relY: alto ? 1 - l.y / alto : 0 };
    });
  }

  CCV._lineasDePagina = lineasDePagina;

  /* ---------- Lógica pura de detección (probada aparte) ----------
   * paginas: [{lineas:[{t, relY}]}]  → devuelve inicios, rangos y títulos */
  CCV.detectarPorEncabezado = function (paginas) {
    var inicios = {}, titulos = {}, orden = [], solapa = {}, actual = 0, indices = [];
    paginas.forEach(function (pg, p) {
      var encs = [];
      pg.lineas.forEach(function (l, li) {
        var m = RE_ENC.exec(l.t);
        if (!m) return;
        var resto = (m[2] || '').trim();
        if (!resto && pg.lineas[li + 1]) resto = pg.lineas[li + 1].t;
        var mayus = resto && resto === resto.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{3}/.test(resto);
        encs.push({ art: parseInt(m[1], 10), relY: l.relY, titulo: resto, mayus: mayus, li: li });
      });
      var distintos = encs.map(function (e) { return e.art; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      if (distintos.length >= 3) { indices.push(p); return; } // tabla de contenido
      encs.forEach(function (e) {
        var esEncabezado = (e.li <= 3 && e.relY <= 0.35) || e.mayus;
        if (!esEncabezado || e.art <= actual) return;
        actual = e.art;
        inicios[e.art] = p;
        orden.push(e.art);
        if (e.titulo) titulos[e.art] = e.titulo.replace(/\s+/g, ' ').slice(0, 140);
        // Si el artículo empieza a mitad de página, esa página también cierra el anterior.
        var textoAntes = pg.lineas.slice(0, e.li).filter(function (l) { return !RE_ENC.test(l.t) && !RE_CAP.test(l.t); })
          .map(function (l) { return l.t; }).join(' ');
        solapa[e.art] = e.relY > 0.35 && textoAntes.length > 200;
      });
    });
    var rangos = {};
    orden.forEach(function (art, i) {
      var ini = inicios[art];
      var fin = i + 1 < orden.length ? inicios[orden[i + 1]] - (solapa[orden[i + 1]] ? 0 : 1) : paginas.length - 1;
      // Quita al final páginas en blanco o portadas de capítulo.
      while (fin > ini) {
        var txt = paginas[fin].lineas.map(function (l) { return l.t; }).join(' ');
        var portada = paginas[fin].lineas.some(function (l) { return RE_CAP.test(l.t); }) && txt.length < 400;
        if (txt.trim().length < 25 || portada || indices.indexOf(fin) >= 0) fin--; else break;
      }
      rangos[art] = [ini, fin];
    });
    return { inicios: inicios, rangos: rangos, titulos: titulos, orden: orden, indices: indices };
  };


  /* Método principal para el PDF oficial EGCC 2022: cada página lleva
   * - arriba el encabezado de página «Capítulo N – ...   Art. NNN»
   * - abajo el folio «NNN - k» (artículo - página dentro del artículo)
   * - y la primera página del artículo el título seguido de «Artículo NNN – 22».
   * Se etiqueta cada página con su artículo y se toman los bloques contiguos. */
  var RE_FOLIO = /^(\d{3})\s*[-–]\s*(\d{1,3})$/;
  var RE_CABEZA = /\bArt\.\s*(\d{3})\b/;
  CCV.detectarArticulos = function (paginas) {
    var etiqueta = paginas.map(function (pg) {
      var ls = pg.lineas, i, m;
      for (i = ls.length - 1; i >= Math.max(0, ls.length - 4); i--) {
        m = RE_FOLIO.exec(ls[i].t); if (m) return { art: +m[1], folio: +m[2], por: 'folio' };
      }
      for (i = 0; i < Math.min(3, ls.length); i++) {
        if (ls[i].relY > 0.15) break;
        m = RE_CABEZA.exec(ls[i].t); if (m) return { art: +m[1], folio: null, por: 'encabezado' };
      }
      return null;
    });
    var con = etiqueta.filter(Boolean).length;
    if (con < paginas.length * 0.5) { var viejo = CCV.detectarPorEncabezado(paginas); viejo.metodo = 'titulo'; return viejo; }

    var inicios = {}, rangos = {}, titulos = {}, orden = [], folios = {}, avisos = [];
    etiqueta.forEach(function (e, p) {
      if (!e) return;
      if (!rangos[e.art]) { rangos[e.art] = [p, p]; inicios[e.art] = p; orden.push(e.art); }
      else if (p - rangos[e.art][1] <= 3) rangos[e.art][1] = p;  // admite páginas sin etiqueta intermedias
      if (e.folio != null) folios[e.art] = Math.max(folios[e.art] || 0, e.folio);
    });
    orden.sort(function (a, b) { return a - b; });
    orden.forEach(function (art) {
      var rg = rangos[art], pg = paginas[rg[0]];
      // título: líneas entre el encabezado de página y «Artículo NNN – 22»
      for (var li = 0; li < pg.lineas.length && li < 8; li++) {
        if (RE_ENC.test(pg.lineas[li].t)) {
          var t = pg.lineas.slice(0, li).filter(function (l) { return !RE_CABEZA.test(l.t) && !RE_CAP.test(l.t) && l.relY > 0.1; }).map(function (l) { return l.t; }).join(' ');
          if (t) titulos[art] = t.replace(/\s+/g, ' ').trim();
          break;
        }
      }
      var n = rg[1] - rg[0] + 1;
      if (folios[art] && folios[art] !== n) avisos.push('Art. ' + art + ': ' + n + ' páginas detectadas pero el folio llega a ' + art + ' - ' + folios[art] + '.');
    });
    return { inicios: inicios, rangos: rangos, titulos: titulos, orden: orden, indices: [], folios: folios, avisos: avisos, metodo: 'folio' };
  };

  /* Texto de la sección de medida y pago, para verificar ítems y unidades. */
  CCV.textoPago = function (texto) {
    var k = CCV.sinTildes(texto).toUpperCase();
    var re = /\d{3}\.\d{1,2}\.?\s*ITEM DE PAGO/g, m, i = -1;
    while ((m = re.exec(k))) i = m.index;                 // encabezado numerado «NNN.x Ítem de pago»
    if (i < 0) i = k.indexOf('ITEM DE PAGO');
    if (i < 0) i = k.lastIndexOf('PAGO');
    if (i < 0) return '';
    return texto.slice(i, i + 2500);
  };

  CCV.verificarItem = function (pago, item) {
    if (!pago) return { estado: 'sin-texto' };
    var re = new RegExp('(^|[^0-9.])' + item.replace(/\./g, '\\.') + '(?![0-9])');
    var m = re.exec(pago);
    if (!m) return { estado: 'no-encontrado' };
    var frag = pago.slice(m.index, m.index + 220).replace(/\s+/g, ' ');
    var corte = frag.search(/\s\d{3}\.\d/);
    if (corte > 10) frag = frag.slice(0, corte);
    return { estado: 'encontrado', texto: frag.trim() };
  };

  /* ---------- Indexación de un PDF único ---------- */
  CCV.indexarPDF = function (archivo, progreso) {
    return Promise.all([prepararPdfjs(), archivo.arrayBuffer()]).then(function (r) {
      var lib = r[0], buf = r[1];
      var bytes = new Uint8Array(buf);
      return lib.getDocument({ data: bytes.slice(0), disableFontFace: true, isEvalSupported: false }).promise.then(function (doc) {
        var n = doc.numPages, paginas = new Array(n), p = 0;
        function sig() {
          if (p >= n) return Promise.resolve();
          var i = p++;
          return doc.getPage(i + 1).then(function (pg) {
            var alto = pg.view[3] - pg.view[1];
            return pg.getTextContent().then(function (tc) {
              paginas[i] = { lineas: lineasDePagina(tc, alto) };
              pg.cleanup();
              if (progreso && (i % 10 === 0 || i === n - 1)) progreso(i + 1, n);
              return sig();
            });
          });
        }
        return sig().then(function () {
          var det = CCV.detectarArticulos(paginas);
          var pagos = {};
          Object.keys(det.rangos).forEach(function (a) {
            var rg = det.rangos[a], txt = '';
            for (var k = rg[0]; k <= rg[1]; k++) txt += paginas[k].lineas.map(function (l) { return l.t; }).join('\n') + '\n';
            pagos[a] = CCV.textoPago(txt);
            // la tabla de ítems está al final; en diagramación a dos columnas puede quedar antes del título
            var ult = '';
            for (var q = Math.max(rg[0], rg[1] - 1); q <= rg[1]; q++) ult += paginas[q].lineas.map(function (l) { return l.t; }).join('\n') + '\n';
            if (pagos[a].indexOf(ult) < 0) pagos[a] += '\n' + ult;
          });
          var sinTexto = paginas.filter(function (pg) { return pg.lineas.length === 0; }).length;
          doc.destroy();
          return { tipo: 'unico', nombre: archivo.name, bytes: bytes, paginas: n, sinTexto: sinTexto, det: det, pagos: pagos };
        });
      });
    });
  };

  /* ---------- Indexación de un .zip o varios PDF separados ---------- */
  CCV.indexarVarios = function (archivos, progreso) {
    var entradas = [];
    var tareas = Array.prototype.map.call(archivos, function (f) {
      if (/\.zip$/i.test(f.name)) {
        return f.arrayBuffer().then(function (b) { return JSZip.loadAsync(b); }).then(function (z) {
          var ps = [];
          z.forEach(function (ruta, e) {
            if (!e.dir && /\.pdf$/i.test(ruta)) ps.push(e.async('uint8array').then(function (u) { entradas.push({ nombre: ruta.split('/').pop(), bytes: u }); }));
          });
          return Promise.all(ps);
        });
      }
      return f.arrayBuffer().then(function (b) { entradas.push({ nombre: f.name, bytes: new Uint8Array(b) }); });
    });
    return Promise.all(tareas).then(prepararPdfjs).then(function (lib) {
      var docs = {}, i = 0;
      function sig() {
        if (i >= entradas.length) return Promise.resolve();
        var e = entradas[i++];
        if (progreso) progreso(i, entradas.length);
        return lib.getDocument({ data: e.bytes.slice(0), disableFontFace: true, isEvalSupported: false }).promise.then(function (doc) {
          var leer = Math.min(doc.numPages, 2), pags = [], txt = '';
          var cadena = Promise.resolve();
          for (var k = 1; k <= leer; k++) (function (k) {
            cadena = cadena.then(function () { return doc.getPage(k); }).then(function (pg) {
              return pg.getTextContent().then(function (tc) { pags.push({ lineas: lineasDePagina(tc, pg.view[3]) }); });
            });
          })(k);
          return cadena.then(function () {
            var det = CCV.detectarArticulos(pags);
            var art = det.orden[0];
            if (!art) { var m = /(\d{3})\s*[-_ ]?\s*22/.exec(e.nombre) || /(?:^|\D)(\d{3})(?:\D|$)/.exec(e.nombre); if (m) art = parseInt(m[1], 10); }
            // texto completo para la sección de pago (últimas 3 páginas)
            var desde = Math.max(1, doc.numPages - 2), c2 = Promise.resolve();
            for (var q = desde; q <= doc.numPages; q++) (function (q) {
              c2 = c2.then(function () { return doc.getPage(q); }).then(function (pg) {
                return pg.getTextContent().then(function (tc) { txt += lineasDePagina(tc, pg.view[3]).map(function (l) { return l.t; }).join('\n') + '\n'; });
              });
            })(q);
            return c2.then(function () {
              if (art && !docs[art]) docs[art] = { nombre: e.nombre, bytes: e.bytes, paginas: doc.numPages, titulo: det.titulos[art] || '', pago: CCV.textoPago(txt) };
              doc.destroy();
            });
          });
        }).catch(function () { /* PDF ilegible: se ignora */ }).then(sig);
      }
      return sig().then(function () {
        var det = { rangos: {}, titulos: {}, orden: Object.keys(docs).map(Number).sort(), inicios: {}, indices: [] };
        var pagos = {};
        det.orden.forEach(function (a) { det.rangos[a] = [0, docs[a].paginas - 1]; det.titulos[a] = docs[a].titulo; pagos[a] = docs[a].pago; });
        return { tipo: 'varios', nombre: entradas.length + ' archivos', docs: docs, paginas: entradas.length, sinTexto: 0, det: det, pagos: pagos };
      });
    });
  };

  /* ---------- Corte y guardado de cada artículo ---------- */
  CCV.extraerArticulos = function (indice, articulos, progreso) {
    var PDFDocument = PDFLib.PDFDocument;
    var salida = [], faltantes = [];
    if (indice.tipo === 'varios') {
      var cad = Promise.resolve();
      articulos.forEach(function (art, i) {
        cad = cad.then(function () {
          if (progreso) progreso(i + 1, articulos.length);
          var d = indice.docs[art];
          if (!d) { faltantes.push(art); return; }
          salida.push({ art: art, nombre: CCV.nombreArchivoArticulo(art), bytes: d.bytes, desde: 1, hasta: d.paginas, paginas: d.paginas });
        });
      });
      return cad.then(function () { return { archivos: salida, faltantes: faltantes }; });
    }
    return PDFDocument.load(indice.bytes, { ignoreEncryption: true, updateMetadata: false }).then(function (src) {
      var cadena = Promise.resolve();
      articulos.forEach(function (art, i) {
        cadena = cadena.then(function () {
          if (progreso) progreso(i + 1, articulos.length);
          var rg = indice.det.rangos[art];
          if (!rg) { faltantes.push(art); return; }
          return PDFDocument.create().then(function (nuevo) {
            var idx = []; for (var k = rg[0]; k <= rg[1]; k++) idx.push(k);
            return nuevo.copyPages(src, idx).then(function (pgs) {
              pgs.forEach(function (pg) { nuevo.addPage(pg); });
              nuevo.setTitle('Artículo ' + art + ' - 22 ' + ((CCV.ARTICULOS[art] || {}).t || ''));
              nuevo.setProducer('App CCV · extracción automática desde ' + indice.nombre);
              return nuevo.save();
            }).then(function (b) {
              salida.push({ art: art, nombre: CCV.nombreArchivoArticulo(art), bytes: b, desde: rg[0] + 1, hasta: rg[1] + 1, paginas: rg[1] - rg[0] + 1 });
            });
          });
        });
      });
      return cadena.then(function () { return { archivos: salida, faltantes: faltantes }; });
    });
  };
})(window.CCV);
