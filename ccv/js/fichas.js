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
 *     simulador: 'cbr'                                                 // opcional
 *   };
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

    esquema: function (d) {
      var W = 900, H = 430;
      var trat = d.SUBR || 'Ninguno';
      var rod = d.ROD || 'Flexible';
      var x0 = 70, x1 = 830;
      var ySub = 250;                      // superficie de subrasante
      var capas = [];
      if (rod === 'Afirmado') capas.push(['Afirmado', 34, 'var(--z-afirmado)']);
      else {
        capas.push(['Subbase granular', 34, 'var(--z-subbase)']);
        if (rod !== 'Rígido') capas.push(['Base granular', 28, 'var(--z-base)']);
        if (rod === 'Flexible') capas.push(['Mezcla asfáltica', 18, 'var(--z-asfalto)']);
        if (rod === 'TS') capas.push(['Tratamiento superficial', 8, 'var(--z-asfalto)']);
        if (rod === 'Rígido') capas.push(['Losa de concreto', 36, 'var(--z-losa)']);
      }
      var s = [];
      s.push('<defs>' +
        '<pattern id="zSuelo" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="var(--z-suelo)"/><circle cx="3" cy="3" r="1.2" fill="var(--z-suelo2)"/><circle cx="9" cy="8" r="1.4" fill="var(--z-suelo2)"/></pattern>' +
        '<pattern id="zMejor" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="var(--z-mejor)"/><path d="M0 14 L14 0" stroke="var(--z-suelo2)" stroke-width="2"/><circle cx="4" cy="4" r="1.6" fill="var(--z-grava)"/></pattern>' +
        '<pattern id="zCem" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="var(--z-cemento)"/><circle cx="2" cy="3" r="1" fill="var(--z-txt)" opacity=".35"/><circle cx="7" cy="7" r="1" fill="var(--z-txt)" opacity=".35"/></pattern>' +
        '<marker id="zFl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--z-carga)"/></marker>' +
        '</defs>');
      s.push('<rect width="' + W + '" height="' + H + '" fill="var(--z-fondo)"/>');
      // fundación: terreno natural o núcleo de terraplén
      var enRelleno = d.TERR === 'Sí' && d.CORTE !== 'Sí';
      s.push('<rect x="' + x0 + '" y="' + ySub + '" width="' + (x1 - x0) + '" height="' + (H - ySub - 20) + '" fill="url(#zSuelo)"/>');
      s.push('<text x="' + (x0 + 12) + '" y="' + (H - 34) + '" class="z-etq">' + (enRelleno ? 'Núcleo del terraplén · suelo tolerable o mejor, CBR ≥ 3 (220.2.3.3)' : (d.CORTE === 'Sí' ? 'Terreno natural del corte' : 'Terreno natural')) + '</text>');
      // capa subrasante (corona / zona tratada)
      var hz = 64, fillZ = { Mejoramiento: 'url(#zMejor)', Cemento: 'url(#zCem)', Geomalla: 'url(#zSuelo)', Ninguno: 'url(#zSuelo)' }[trat];
      s.push('<g class="z-sub"><rect x="' + x0 + '" y="' + ySub + '" width="' + (x1 - x0) + '" height="' + hz + '" fill="' + fillZ + '" stroke="var(--z-acento)" stroke-width="2.5"/>');
      if (trat === 'Geomalla') {
        var gm = ''; for (var gx = x0 + 6; gx < x1; gx += 14) gm += '<rect x="' + gx + '" y="' + (ySub - 3) + '" width="9" height="6" fill="none" stroke="var(--z-malla)" stroke-width="1.6"/>';
        s.push(gm);
      }
      var etqZ = { Mejoramiento: 'Subrasante mejorada · suelo existente + material de adición (230)', Cemento: 'Suelo-cemento · subrasante estabilizada con cemento (235)', Geomalla: 'Geomalla biaxial o multiaxial sobre la subrasante (233)', Ninguno: enRelleno ? 'Corona del terraplén · suelo adecuado o seleccionado, CBR ≥ 5' : 'Subrasante conformada y compactada' }[trat];
      s.push('<text x="' + (x0 + 12) + '" y="' + (ySub + 26) + '" class="z-etq fuerte">' + etqZ + '</text></g>');
      if (d.SEP === 'Sí') s.push('<line x1="' + x0 + '" y1="' + (ySub - 1) + '" x2="' + x1 + '" y2="' + (ySub - 1) + '" stroke="var(--z-geotex)" stroke-width="3.5" stroke-dasharray="12 5"/><text x="' + (x0 + 12) + '" y="' + (ySub + 50) + '" class="z-etq geo">Geotextil de separación sobre la subrasante (231)</text>');
      // capas superiores
      var y = ySub;
      capas.forEach(function (c) {
        y -= c[1];
        s.push('<rect x="' + x0 + '" y="' + y + '" width="' + (x1 - x0) + '" height="' + c[1] + '" fill="' + c[2] + '" stroke="var(--z-linea)" stroke-width=".8" opacity=".9"/>' +
          '<text x="' + (x0 + 12) + '" y="' + (y + c[1] / 2 + 4) + '" class="z-etq claro">' + c[0] + '</text>');
      });
      var ySup = y;
      // rueda y bulbo de presiones
      var cx = 560;
      s.push('<g class="z-carga"><circle cx="' + cx + '" cy="' + (ySup - 34) + '" r="30" fill="var(--z-llanta)"/><circle cx="' + cx + '" cy="' + (ySup - 34) + '" r="13" fill="var(--z-fondo)" opacity=".5"/>' +
        '<path d="M' + (cx - 22) + ' ' + ySup + ' L' + (cx - 120) + ' ' + (ySub + 2) + ' L' + (cx + 120) + ' ' + (ySub + 2) + ' L' + (cx + 22) + ' ' + ySup + ' Z" fill="var(--z-carga)" opacity=".13"/>' +
        [-90, -45, 0, 45, 90].map(function (dx) { return '<line x1="' + (cx + dx * 0.25) + '" y1="' + (ySup + 2) + '" x2="' + (cx + dx) + '" y2="' + (ySub - 6) + '" stroke="var(--z-carga)" stroke-width="1.6" marker-end="url(#zFl)"/>'; }).join('') +
        '<text x="' + (cx + 44) + '" y="' + (ySup - 46) + '" class="z-etq">Carga del tránsito ' + (d.NT || '') + '</text>' +
        '<text x="' + (cx - 128) + '" y="' + (ySub - 8) + '" text-anchor="end" class="z-etq">la presión llega disipada ↘</text></g>');
      // cota y tolerancia
      var tol = trat === 'Cemento' ? '± 10 mm (235.5.3)' : (trat === 'Mejoramiento' ? '0 / −30 mm, solo por debajo (230.5.2.2)' : 'según el artículo aplicable');
      s.push('<g><line x1="' + (x1 + 6) + '" y1="' + ySub + '" x2="' + (x1 + 40) + '" y2="' + ySub + '" stroke="var(--z-txt)"/><path d="M' + (x1 + 22) + ' ' + (ySub - 10) + ' l-7 -12 h14 z" fill="var(--z-acento)"/>' +
        '<text x="' + (x1 - 6) + '" y="' + (ySub - 8) + '" class="z-etq" text-anchor="end">Cota de subrasante</text>' +
        '<text x="' + (x1 - 6) + '" y="' + (ySub + hz + 18) + '" text-anchor="end" class="z-etq tenue">Tolerancia de cota: ' + tol + '</text></g>');
      // espesor
      s.push('<g><line x1="' + (x0 - 16) + '" y1="' + ySub + '" x2="' + (x0 - 16) + '" y2="' + (ySub + hz) + '" stroke="var(--z-txt)" stroke-width="1.2"/><line x1="' + (x0 - 22) + '" y1="' + ySub + '" x2="' + (x0 - 10) + '" y2="' + ySub + '" stroke="var(--z-txt)"/><line x1="' + (x0 - 22) + '" y1="' + (ySub + hz) + '" x2="' + (x0 - 10) + '" y2="' + (ySub + hz) + '" stroke="var(--z-txt)"/>' +
        '<text x="' + (x0 - 26) + '" y="' + (ySub + hz / 2 + 4) + '" text-anchor="end" class="z-etq tenue">e</text></g>');
      s.push('<text x="' + x0 + '" y="' + (ySub + hz + 18) + '" class="z-etq tenue">e = espesor según documentos del proyecto</text>');
      // ensayos en sitio
      var yE = ySub + hz + 50;
      s.push('<g class="z-ensayo"><rect x="' + (x1 - 230) + '" y="' + (ySub + 8) + '" width="8" height="' + (hz - 14) + '" fill="var(--z-txt)" opacity=".55"/>' +
        '<rect x="' + (x1 - 246) + '" y="' + (ySub - 40) + '" width="40" height="22" rx="4" fill="var(--z-acento)"/><text x="' + (x1 - 226) + '" y="' + (ySub - 25) + '" text-anchor="middle" class="z-etq mini">ρd</text>' +
        '<text x="' + (x1 - 6) + '" y="' + (yE + 4) + '" text-anchor="end" class="z-etq tenue">Densidad en el terreno · INV E-161/162/164, sitios al azar INV E-730</text></g>');
      return '<svg viewBox="0 50 ' + (W + 10) + ' ' + (H - 50) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Esquema técnico de la subrasante">' + s.join('') + '</svg>';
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
