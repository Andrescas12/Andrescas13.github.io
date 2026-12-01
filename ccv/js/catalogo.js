/* =====================================================================
 * CATÁLOGO DE ACTIVIDADES Y REGLAS DE ACTIVACIÓN
 * Fuente: Actividad Final CCV 2026-II, Anexo A (Ing. Mario César Romero L.)
 * Normativa: Especificaciones Generales de Construcción de Carreteras
 *            INVIAS 2022 (Res. 4561 de 2022, mod. Res. 6044/2024 y 1738/2026)
 *
 * Cada actividad tiene una lista "cuando" de condiciones que deben
 * cumplirse TODAS (Y lógico). Una condición {cualquiera:[...]} se cumple
 * si al menos una de sus sub-condiciones se cumple (O lógico).
 * Operadores: en (valor dentro de la lista), mayor, menorIgual.
 *
 * Si el texto oficial vigente difiere de un ítem o unidad, CORRIJA AQUÍ
 * y deje la nota en "nota" para que aparezca en el informe.
 * ===================================================================== */

var CCV = window.CCV || {};

CCV.CAMPOS = [
  { c: 'P01', n: 'Nombre del proyecto', t: 'texto', desc: true },
  { c: 'P02', n: 'Longitud del tramo (km)', t: 'numero', desc: true },
  { c: 'P03', n: 'Ancho de calzada (m)', t: 'numero', desc: true },
  { c: 'P04', n: 'Tipo de terreno', t: 'opcion', o: ['Plano', 'Ondulado', 'Montañoso', 'Escarpado'], desc: true },
  { c: 'COB', n: 'Cobertura vegetal del corredor', t: 'opcion', o: ['Boscosa', 'No boscosa', 'Mixta'], g: 'Explanación' },
  { c: 'CORTE', n: '¿Hay cortes en la explanación?', t: 'sino', g: 'Explanación' },
  { c: 'TERR', n: '¿Hay terraplenes?', t: 'sino', g: 'Explanación' },
  { c: 'PREST', n: '¿Se requieren préstamos?', t: 'sino', g: 'Explanación' },
  { c: 'CLASEXC', n: 'Forma de pago de la excavación', t: 'opcion', o: ['Sin clasificar', 'Clasificada'], g: 'Explanación' },
  { c: 'ROCA', n: '¿Hay excavación en roca? (solo si CLASEXC = Clasificada)', t: 'sino', g: 'Explanación' },
  { c: 'DT', n: 'Distancia de transporte del material excavado (m)', t: 'numero', g: 'Explanación' },
  { c: 'SUBR', n: 'Tratamiento de la subrasante', t: 'opcion', o: ['Ninguno', 'Mejoramiento', 'Cemento', 'Geomalla'], g: 'Subrasante y pavimento' },
  { c: 'SEP', n: '¿Geotextil de separación subrasante–capas granulares?', t: 'sino', g: 'Subrasante y pavimento' },
  { c: 'ROD', n: 'Tipo de rodadura', t: 'opcion', o: ['Afirmado', 'TS', 'Flexible', 'Rígido'], ol: { TS: 'Tratamiento superficial (TS)' }, g: 'Subrasante y pavimento' },
  { c: 'NT', n: 'Categoría de tránsito', t: 'opcion', o: ['NT1', 'NT2', 'NT3'], g: 'Subrasante y pavimento' },
  { c: 'CAPAS', n: 'Capas de mezcla asfáltica (solo si ROD = Flexible)', t: 'opcion', o: ['1', '2'], opcional: true, g: 'Subrasante y pavimento' },
  { c: 'ALC', n: '¿Hay alcantarillas?', t: 'sino', g: 'Drenaje' },
  { c: 'DIAM', n: 'Diámetro(s) interior(es) de alcantarilla (mm)', t: 'lista', g: 'Drenaje', ph: 'p. ej. 900;1200' },
  { c: 'CUN', n: '¿Hay cunetas revestidas?', t: 'sino', g: 'Drenaje' },
  { c: 'SUBD', n: '¿Hay subdrenes?', t: 'sino', g: 'Drenaje' },
  { c: 'DEM', n: 'Demarcación de líneas', t: 'opcion', o: ['No', 'Pintura', 'Termoplástica'], g: 'Señalización y obras varias' },
  { c: 'TACH', n: '¿Tachas reflectivas?', t: 'sino', g: 'Señalización y obras varias' },
  { c: 'SEN', n: '¿Señalización vertical?', t: 'sino', g: 'Señalización y obras varias' },
  { c: 'DEF', n: '¿Defensas metálicas?', t: 'sino', g: 'Señalización y obras varias' },
  { c: 'PTAL', n: '¿Protección vegetal de taludes?', t: 'sino', g: 'Señalización y obras varias' },
  { c: 'CERC', n: '¿Cercas de alambre?', t: 'sino', g: 'Señalización y obras varias' }
];

CCV.CAPITULOS = {
  2: 'Explanaciones',
  3: 'Afirmados, subbases y bases',
  4: 'Pavimentos asfálticos',
  5: 'Pavimentos de concreto',
  6: 'Estructuras y drenajes',
  7: 'Señalización y control del tránsito',
  8: 'Obras varias',
  9: 'Transporte de materiales'
};

/* Títulos de artículo usados para nombrar los PDF extraídos (R5).
 * Los marcados con confirmar:true no aparecen en el Anexo B.3 y deben
 * verificarse contra el encabezado del PDF oficial. */
CCV.ARTICULOS = {
  200: { t: 'Desmonte y limpieza' },
  210: { t: 'Excavación de la explanación, canales y préstamos' },
  220: { t: 'Terraplenes' },
  230: { t: 'Mejoramiento de la subrasante con adición de materiales' },
  231: { t: 'Separación de suelos de subrasante y capas granulares con geotextil' },
  233: { t: 'Estabilización de suelos de subrasante y refuerzo de capas granulares con geomallas' },
  235: { t: 'Estabilización de suelos de subrasante y terraplén con cemento' },
  311: { t: 'Afirmado' },
  320: { t: 'Subbase granular' },
  330: { t: 'Base granular' },
  420: { t: 'Riego de imprimación' },
  421: { t: 'Riego de liga' },
  430: { t: 'Tratamientos superficiales' },
  450: { t: 'Mezclas asfálticas en caliente de gradación continua' },
  500: { t: 'Pavimento de concreto hidráulico' },
  600: { t: 'Excavaciones varias' },
  610: { t: 'Rellenos para estructuras' },
  630: { t: 'Concreto estructural' },
  640: { t: 'Acero de refuerzo' },
  661: { t: 'Tubería de concreto reforzado' },
  671: { t: 'Cunetas revestidas en concreto' },
  673: { t: 'Subdrenes con geotextil y material granular' },
  700: { t: 'Líneas de demarcación y marcas viales' },
  701: { t: 'Tachas reflectivas' },
  710: { t: 'Señales verticales de tránsito' },
  730: { t: 'Defensas metálicas' },
  800: { t: 'Cercas de alambre' },
  810: { t: 'Protección vegetal de taludes' },
  900: { t: 'Transporte de materiales provenientes de excavaciones y derrumbes' }
};

var SI = ['Sí'];
CCV.CATALOGO = [
  // ---------------- CAPÍTULO 2 · EXPLANACIONES ----------------
  { id: 'R01', cap: 2, art: 200, item: '200.1', d: 'Desmonte y limpieza en bosque', u: 'ha', cuando: [{ f: 'COB', en: ['Boscosa', 'Mixta'] }], vis: 'desmonte' },
  { id: 'R02', cap: 2, art: 200, item: '200.2', d: 'Desmonte y limpieza en zonas no boscosas', u: 'ha', cuando: [{ f: 'COB', en: ['No boscosa', 'Mixta'] }], vis: 'desmonte' },
  { id: 'R03', cap: 2, art: 210, item: '210.1.1', d: 'Excavación sin clasificar de la explanación y canales', u: 'm³', cuando: [{ f: 'CORTE', en: SI }, { f: 'CLASEXC', en: ['Sin clasificar'] }], vis: 'corte' },
  { id: 'R04', cap: 2, art: 210, item: '210.1.2', d: 'Excavación sin clasificar de préstamos', u: 'm³', cuando: [{ f: 'PREST', en: SI }, { f: 'CLASEXC', en: ['Sin clasificar'] }], vis: 'prestamo' },
  { id: 'R05', cap: 2, art: 210, item: '210.2.1', d: 'Excavación en roca de la explanación y canales', u: 'm³', cuando: [{ f: 'CORTE', en: SI }, { f: 'CLASEXC', en: ['Clasificada'] }, { f: 'ROCA', en: SI }], vis: 'roca' },
  { id: 'R06', cap: 2, art: 210, item: '210.2.2', d: 'Excavación en material común de la explanación y canales', u: 'm³', cuando: [{ f: 'CORTE', en: SI }, { f: 'CLASEXC', en: ['Clasificada'] }], vis: 'corte' },
  { id: 'R07', cap: 2, art: 210, item: '210.2.4', d: 'Excavación en material común de préstamos', u: 'm³', cuando: [{ f: 'PREST', en: SI }, { f: 'CLASEXC', en: ['Clasificada'] }], vis: 'prestamo' },
  { id: 'R08', cap: 2, art: 220, item: '220.1', d: 'Terraplenes', u: 'm³', cuando: [{ f: 'TERR', en: SI }], vis: 'terraplen' },
  { id: 'R09', cap: 2, art: 230, item: '230.1', d: 'Mejoramiento de la subrasante con adición de materiales', u: 'm²', cuando: [{ f: 'SUBR', en: ['Mejoramiento'] }], vis: 'subrasante' },
  { id: 'R10', cap: 2, art: 231, item: '231.1', d: 'Geotextil para separación de suelos de subrasante y capas granulares', u: 'm²', cuando: [{ f: 'SEP', en: SI }], vis: 'geotextil' },
  { id: 'R11', cap: 2, art: 233, item: '233.1', d: 'Geomalla para estabilización de suelos de subrasante', u: 'm²', cuando: [{ f: 'SUBR', en: ['Geomalla'] }], vis: 'subrasante' },
  { id: 'R12', cap: 2, art: 235, item: '235.1', d: 'Subrasante estabilizada con cemento (incluye suministro del cemento)', u: 'm³', cuando: [{ f: 'SUBR', en: ['Cemento'] }], vis: 'subrasante' },
  // ---------------- CAPÍTULO 3 · AFIRMADOS, SUBBASES Y BASES ----------------
  { id: 'R13', cap: 3, art: 311, item: '311.1', d: 'Afirmado', u: 'm³', cuando: [{ f: 'ROD', en: ['Afirmado'] }], vis: 'afirmado' },
  { id: 'R14a', cap: 3, art: 320, item: '320.1', d: 'Subbase granular clase A', u: 'm³', cuando: [{ f: 'ROD', en: ['TS', 'Flexible', 'Rígido'] }, { f: 'NT', en: ['NT3'], etq: 'NT3 → clase A' }], vis: 'subbase' },
  { id: 'R14b', cap: 3, art: 320, item: '320.2', d: 'Subbase granular clase B', u: 'm³', cuando: [{ f: 'ROD', en: ['TS', 'Flexible', 'Rígido'] }, { f: 'NT', en: ['NT2'], etq: 'NT2 → clase B' }], vis: 'subbase' },
  { id: 'R14c', cap: 3, art: 320, item: '320.3', d: 'Subbase granular clase C', u: 'm³', cuando: [{ f: 'ROD', en: ['TS', 'Flexible', 'Rígido'] }, { f: 'NT', en: ['NT1'], etq: 'NT1 → clase C' }], vis: 'subbase' },
  { id: 'R15a', cap: 3, art: 330, item: '330.1', d: 'Base granular clase A', u: 'm³', cuando: [{ f: 'ROD', en: ['TS', 'Flexible'] }, { f: 'NT', en: ['NT3'], etq: 'NT3 → clase A' }], vis: 'base' },
  { id: 'R15b', cap: 3, art: 330, item: '330.2', d: 'Base granular clase B', u: 'm³', cuando: [{ f: 'ROD', en: ['TS', 'Flexible'] }, { f: 'NT', en: ['NT2'], etq: 'NT2 → clase B' }], vis: 'base' },
  { id: 'R15c', cap: 3, art: 330, item: '330.3', d: 'Base granular clase C', u: 'm³', cuando: [{ f: 'ROD', en: ['TS', 'Flexible'] }, { f: 'NT', en: ['NT1'], etq: 'NT1 → clase C' }], vis: 'base' },
  // ---------------- CAPÍTULO 4 · PAVIMENTOS ASFÁLTICOS ----------------
  { id: 'R16', cap: 4, art: 420, item: '420.1', d: 'Riego de imprimación con emulsión asfáltica CRL-40', u: 'm²', dif: 'Anexo A: «CRL-0». Texto oficial 420.8: «Riego de imprimación con emulsión asfáltica CRL-40».', cuando: [{ f: 'ROD', en: ['TS', 'Flexible'] }], vis: 'imprimacion' },
  { id: 'R17', cap: 4, art: 421, item: '421.1', d: 'Riego de liga con emulsión asfáltica CRR-60', u: 'm²', dif: 'Anexo A: «CRR-1». Texto oficial 421.8: «Riego de liga con emulsión asfáltica CRR-60» (421.2 es CRR-65).', cuando: [{ f: 'ROD', en: ['Flexible'] }, { f: 'CAPAS', en: ['2'] }], vis: 'liga' },
  { id: 'R18', cap: 4, art: 430, item: '430.1', d: 'Tratamiento superficial simple con emulsión CRR-65', u: 'm²', dif: 'Anexo A: «CRR-2». Texto oficial 430.8: «Tratamiento superficial simple con emulsión CRR-65».', cuando: [{ f: 'ROD', en: ['TS'] }], vis: 'ts', confirmar: true },
  { id: 'R19', cap: 4, art: 450, item: '450.2', d: 'Mezcla densa en caliente tipo MDC-19 (rodadura)', u: 'm³', cuando: [{ f: 'ROD', en: ['Flexible'] }], vis: 'mdc19' },
  { id: 'R20', cap: 4, art: 450, item: '450.1', d: 'Mezcla densa en caliente tipo MDC-25 (capa intermedia)', u: 'm³', cuando: [{ f: 'ROD', en: ['Flexible'] }, { f: 'CAPAS', en: ['2'] }], vis: 'mdc25' },
  // ---------------- CAPÍTULO 5 · PAVIMENTOS DE CONCRETO ----------------
  { id: 'R21', cap: 5, art: 500, item: '500.1', d: 'Pavimento de concreto hidráulico', u: 'm³', cuando: [{ f: 'ROD', en: ['Rígido'] }], vis: 'losa' },
  // ---------------- CAPÍTULO 6 · ESTRUCTURAS Y DRENAJES ----------------
  { id: 'R22', cap: 6, art: 600, item: '600.1.1', d: 'Excavaciones varias sin clasificar', u: 'm³', cuando: [{ f: 'ALC', en: SI }], vis: 'alcantarilla' },
  { id: 'R23', cap: 6, art: 610, item: '610.1', d: 'Rellenos para estructuras con suelo', u: 'm³', cuando: [{ f: 'ALC', en: SI }], vis: 'alcantarilla' },
  { id: 'R24', cap: 6, art: 630, item: '630.1', d: 'Concreto clase ___ (cabezales y aletas)', u: 'm³', dif: 'Texto oficial 630.8: «630.1 Tipo de concreto», un ítem por cada tipo de concreto del proyecto.', cuando: [{ f: 'ALC', en: SI }], vis: 'alcantarilla' },
  { id: 'R25', cap: 6, art: 640, item: '640.1', d: 'Acero de refuerzo fy = 420 MPa', u: 'kg', dif: 'Texto oficial 640.8: «Acero de refuerzo fy = ____ MPa»; 420 MPa es el valor del proyecto indicado en el Anexo A.', cuando: [{ f: 'ALC', en: SI }], vis: 'alcantarilla' },
  { id: 'R26', cap: 6, art: 661, item: '661.1', d: 'Tubería de concreto reforzado clase ___, de {DIAM} mm de diámetro interior', u: 'm', cuando: [{ f: 'ALC', en: SI }], porCada: 'DIAM', vis: 'alcantarilla' },
  { id: 'R27', cap: 6, art: 671, item: '671.3', d: 'Cuneta de concreto vaciada in situ; incluye la conformación de la superficie de apoyo', u: 'm³', cuando: [{ f: 'CUN', en: SI }], vis: 'cuneta' },
  { id: 'R28', cap: 6, art: 673, item: '673.1', d: 'Geotextil tipo ___ (subdrén)', u: 'm²', cuando: [{ f: 'SUBD', en: SI }], vis: 'subdren' },
  { id: 'R29', cap: 6, art: 673, item: '673.2', d: 'Material granular drenante', u: 'm³', cuando: [{ f: 'SUBD', en: SI }], vis: 'subdren' },
  // ---------------- CAPÍTULO 7 · SEÑALIZACIÓN ----------------
  { id: 'R30', cap: 7, art: 700, item: '700.1', d: 'Línea de demarcación con pintura en frío', u: 'm', cuando: [{ f: 'DEM', en: ['Pintura'] }], vis: 'demarcacion' },
  { id: 'R31', cap: 7, art: 700, item: '700.2', d: 'Línea de demarcación con resina termoplástica', u: 'm', cuando: [{ f: 'DEM', en: ['Termoplástica'] }], vis: 'demarcacion' },
  { id: 'R32', cap: 7, art: 701, item: '701.1', d: 'Tacha reflectiva (A, B o E)', u: 'u', dif: 'Texto oficial 701.8: «Tacha reflectiva (A, B o E)», un ítem por cada tipo de tacha.', cuando: [{ f: 'TACH', en: SI }], vis: 'tachas' },
  { id: 'R33', cap: 7, art: 710, item: '710.1', d: 'Señal vertical de tránsito tipo ___ (SP, SI, SR u otros), dimensiones ___, con lámina retrorreflectiva tipo ___', u: 'u', dif: 'Anexo A: «Señal vertical de tránsito tipo ___». Texto oficial 710.8 precisa tipo, dimensiones (60, 75, 90 o 120) y tipo de lámina retrorreflectiva; la unidad (u) coincide.', cuando: [{ f: 'SEN', en: SI }], vis: 'senal', confirmar: true },
  { id: 'R34', cap: 7, art: 730, item: '730.1', d: 'Defensa metálica', u: 'm', cuando: [{ f: 'DEF', en: SI }], vis: 'defensa' },
  { id: 'R35', cap: 7, art: 730, item: '730.2', d: 'Terminal de barrera abatida y esviada', u: 'm', dif: 'Anexo A: «Sección final», unidad u. Texto oficial 730.8: el ítem 730.2 es «Terminal de barrera abatida y esviada», en metro (m). El artículo 730 cambió de estructura en 2022 (730.3 terminal empotrada en talud, 730.4 terminal absorbente de energía).', cuando: [{ f: 'DEF', en: SI }], vis: 'defensa' },
  // ---------------- CAPÍTULO 8 · OBRAS VARIAS ----------------
  { id: 'R36', cap: 8, art: 800, item: '800.2', d: 'Cerca de alambre de púas con postes de concreto', u: 'm', cuando: [{ f: 'CERC', en: SI }], vis: 'cerca' },
  { id: 'R37', cap: 8, art: 810, item: '810.3', d: 'Protección de taludes con hidrosiembra controlada', u: 'm²', cuando: [{ f: 'PTAL', en: SI }], vis: 'hidrosiembra' },
  // ---------------- CAPÍTULO 9 · TRANSPORTE ----------------
  { id: 'R38', cap: 9, art: 900, item: '900.1', d: 'Transporte de materiales provenientes de la excavación de la explanación, canales y préstamos, entre 100 m y 1000 m', u: 'm³-E',
    cuando: [{ cualquiera: [{ f: 'CORTE', en: SI }, { f: 'PREST', en: SI }] }, { f: 'DT', mayor: 100 }, { f: 'DT', menorIgual: 1000 }], vis: 'transporte',
    nota: 'El Anexo A indica DT ≤ 1000 m; la descripción del ítem precisa "entre 100 m y 1000 m", por eso se exige además DT > 100 m (los primeros 100 m son acarreo libre, incluido en la excavación).' },
  { id: 'R39', cap: 9, art: 900, item: '900.2', d: 'Transporte de materiales provenientes de la excavación de la explanación, canales y préstamos, para distancias mayores de 1000 m (medido a partir de 100 m)', u: 'm³-km',
    cuando: [{ cualquiera: [{ f: 'CORTE', en: SI }, { f: 'PREST', en: SI }] }, { f: 'DT', mayor: 1000 }], vis: 'transporte' }
];

/* Orden de la secuencia constructiva (para la animación del corte vial). */
CCV.SECUENCIA = [
  { vis: ['desmonte'], t: 'Desmonte y limpieza del corredor' },
  { vis: ['corte', 'roca', 'prestamo'], t: 'Excavación de cortes y préstamos' },
  { vis: ['transporte'], t: 'Transporte del material excavado' },
  { vis: ['terraplen'], t: 'Construcción de terraplenes' },
  { vis: ['alcantarilla'], t: 'Alcantarillas: excavación, tubería, rellenos y cabezales' },
  { vis: ['subdren'], t: 'Subdrenes' },
  { vis: ['subrasante'], t: 'Tratamiento de la subrasante' },
  { vis: ['geotextil'], t: 'Geotextil de separación' },
  { vis: ['afirmado', 'subbase'], t: 'Afirmado o subbase granular' },
  { vis: ['base'], t: 'Base granular' },
  { vis: ['imprimacion'], t: 'Riego de imprimación' },
  { vis: ['mdc25', 'liga'], t: 'Capa intermedia y riego de liga' },
  { vis: ['mdc19', 'ts', 'losa'], t: 'Capa de rodadura' },
  { vis: ['cuneta'], t: 'Cunetas revestidas' },
  { vis: ['hidrosiembra'], t: 'Protección vegetal de taludes' },
  { vis: ['demarcacion', 'tachas', 'senal', 'defensa'], t: 'Señalización y defensas' },
  { vis: ['cerca'], t: 'Cercas' }
];

window.CCV = CCV;
