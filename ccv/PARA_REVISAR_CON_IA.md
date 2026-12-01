# Vía Nueva · Guía de traspaso para revisar la app (Grupo 7)

Este archivo sirve para que otra persona del grupo revise la aplicación y, si hace falta, la siga
mejorando con su propia IA (ChatGPT, Gemini, Claude u otra). Tiene cuatro partes:

1. Un mensaje corto para enviarle al compañero.
2. Qué archivos enviarle.
3. El prompt que el compañero pega en su IA.
4. Cómo devolver lo que encuentre.

---

## 1. Mensaje para el compañero (copiar y enviar)

> Hola. Te paso la app de la actividad final de Vías (Vía Nueva). Ya funciona completa: genera la
> tabla, los PDF por artículo y el informe sin internet. Necesito que la **revises**, no que la
> rehagas. Abre `index.html` con Chrome o Edge, prueba el botón **Caso Anexo B**, carga el PDF del
> INVIAS en la pestaña 4 y pulsa **Revisión previa a la entrega** en la pestaña 5. Luego abre el archivo
> `PARA_REVISAR_CON_IA.md`, copia el prompt de la sección 3 en tu IA y adjúntale lo que ahí se indica.
> Lo que encuentres me lo mandas como lista (sección 4). La entrega es el martes 1 de diciembre a las 7:30 p. m.

---

## 2. Qué enviarle

| Archivo | Para qué |
|---|---|
| `ViaNueva_CCV.zip` (la carpeta de la app completa) | Es la aplicación. Se descomprime y se abre `index.html`. |
| `Actividad_Final_CCV_2026-II.pdf` | El enunciado con los requisitos R1 a R8 y los Anexos A y B. |
| PDF oficial *Especificaciones Generales de Construcción de Carreteras 2022* (INVIAS) | Para probar la extracción de artículos. Pesa unos 22 MB en la versión comprimida. |
| `entrega/Manual_de_uso_Grupo_7.pdf` y `entrega/Declaracion_uso_IA_Grupo_7.pdf` | Para revisar también los documentos de la entrega previa. |

---

## 3. Prompt para pegar en la IA

Copiar todo lo que está dentro del recuadro. Adjuntar a la IA, como mínimo, el enunciado en PDF y los
archivos `js/catalogo.js`, `js/reglas.js` e `js/informe.js` (si la IA acepta un ZIP, mejor adjuntar la
carpeta completa sin `lib/`).

```text
Actúa como revisor técnico de una aplicación universitaria ya terminada. Tu trabajo es REVISAR y
encontrar errores con evidencia, no reescribirla ni cambiar su diseño.

CONTEXTO DE LA ACTIVIDAD
- Universidad La Gran Colombia, Construcción y Conservación de Vías 2026-II. Docente: Ing. Mario César
  Romero López. Somos el Grupo 7.
- Entrega y evaluación: martes 1 de diciembre de 2026, 7:30 p. m. Ese día se sortea un caso, lo cargamos
  y la app debe generar todo en menos de 60 minutos, en el salón y SIN internet. Después hay 5 minutos
  de sustentación donde el docente pregunta por las reglas que activaron o descartaron actividades, y
  puede pedir un segundo caso para comprobar que no hay respuestas predefinidas.
- Requisitos del enunciado (adjunto el PDF; si no puedes abrirlo, dímelo):
  R1 plataforma libre (usamos una app web en HTML/JS); R2 reglas de decisión explícitas y trazables,
  sin lista fija y sin consultar una IA en ejecución; R3 validación de datos de entrada; R4 tabla de
  actividades en Excel/CSV; R5 extracción automática de cada artículo del PDF oficial como
  Art_XXX-22_Titulo_del_articulo.pdf; R6 informe generado con portada, descripción, metodología con la
  matriz de decisión, tabla, justificación por capítulo (2 a 9), listado de PDF extraídos y
  conclusiones; R7 carpeta Grupo_X_Caso_Y con /tabla, /especificaciones e /informe; R8 todo en menos
  de una hora sin internet. Si un ítem o unidad del Anexo A difiere del texto oficial INVIAS 2022,
  prevalece el texto oficial y se informa la diferencia.

LA APLICACIÓN "VÍA NUEVA"
- HTML y JavaScript puro, sin servidor ni instalación; se abre index.html con doble clic. Librerías
  incluidas localmente en lib/: pdf.js 3.11.174, pdf-lib, JSZip, SheetJS y jsPDF + autoTable.
- Archivos:
  js/catalogo.js  campos de entrada (CCV.CAMPOS), artículos (CCV.ARTICULOS) y las reglas del Anexo A
                  (CCV.CATALOGO: cada regla tiene id, capítulo, artículo, ítem, descripción, unidad y
                  "cuando", la condición que la activa; el campo "dif" anota diferencias con el texto oficial).
  js/reglas.js    motor que evalúa las reglas, lectura del CSV, validación (R3) y justificación.
  js/extractor.js lee el PDF oficial, ubica cada artículo por el encabezado «Art. NNN» y el folio
                  «NNN - k» de cada página, y lo recorta en un PDF aparte (R5).
  js/informe.js   tabla Excel/CSV (R4), informe PDF (R6) y ZIP con la carpeta (R7).
  js/app.js       interfaz por pestañas (Caso, Matriz, Actividades, Especificaciones, Entregables),
                  zoom técnico y el botón "Revisión previa a la entrega".
  js/vista.js     corte transversal de la vía dibujado en SVG.
  js/fichas.js    fichas técnicas por componente con esquemas SVG.
  docs/           manual de uso de una página y declaración de uso de IA (imprimibles).
- Resultados ya comprobados: con el caso del Anexo B la app activa 25 actividades de 22 artículos. Con
  el PDF oficial comprimido (1.569 páginas) ubica 121 artículos y arma la carpeta completa en pocos
  segundos. Diferencias detectadas entre el Anexo A y el texto oficial: 420.1, 421.1, 430.1, 730.2 y la
  redacción de 630.1, 640.1, 701.1 y 710.1. Interpretación adoptada: 900.1 (transporte) se activa con
  100 m < DT <= 1.000 m, porque hasta 100 m es acarreo libre.

REGLAS QUE NO SE PUEDEN ROMPER
1. Nada puede depender de internet: sin CDN, sin fuentes ni imágenes externas, sin peticiones de red.
2. La IA no decide nada en ejecución (R2). Las actividades salen solo de las reglas de js/catalogo.js.
3. No inventes valores normativos. Si un dato no está verificado en el texto INVIAS 2022, márcalo como
   [VERIFICAR EN DOCUMENTO LOCAL INVIAS] y cita el numeral cuando lo tengas.
4. No cambies nombres de carpetas ni de archivos de salida, ni los identificadores que usa la interfaz.
5. Cualquier cambio de código debe ser mínimo, en el mismo estilo (JavaScript clásico, sin módulos ni
   herramientas de compilación) y explicado.

QUÉ TE PIDO, EN ESTE ORDEN
1. Compara cada regla de CCV.CATALOGO con el Anexo A del enunciado: condición, artículo, ítem y unidad.
   Lista solo las diferencias, indicando si ya están anotadas en "dif".
2. Revisa la validación de js/reglas.js (CCV.validar) contra la tabla de campos del numeral 4: valores
   posibles, campos que dependen de otros (ROCA, CAPAS, DIAM, DT, NT) e incoherencias que deberían
   detectarse y no se detectan.
3. Revisa que el informe de js/informe.js cumple todo el contenido mínimo de R6.
4. Propón 3 casos de prueba distintos al Anexo B (formato CSV campo;valor, con los 26 campos), elegidos
   para forzar reglas poco comunes (roca clasificada, préstamos, rígido, afirmado, TS, dos capas, varios
   diámetros). Para cada caso calcula a mano, con el Anexo A, qué actividades deberían activarse. Yo los
   cargo en la app y te paso lo que sale para compararlo.
5. Señala riesgos para el día de la evaluación (navegador, permisos de descarga, formato del archivo
   oficial de unos 87 MB que menciona el enunciado, tiempo) y cómo prevenirlos.
6. Prepara 5 preguntas difíciles que el docente podría hacer en la sustentación sobre las reglas, con
   la respuesta correcta según el Anexo A.

CÓMO RESPONDER
- Entrega los hallazgos en una tabla: severidad (alta, media, baja), archivo y línea o regla, qué está
  mal, evidencia (cita del Anexo A, del enunciado o del código) y la corrección propuesta.
- No modifiques código si no te lo pido. Si propones un cambio, muéstralo como fragmento antes/después.
- Si no puedes abrir un archivo o ejecutar algo, dilo y pídeme el dato; no lo supongas.
- Si algo está bien, dilo en una línea y sigue; prioriza lo que puede costar nota.
```

---

## 4. Cómo devolver lo encontrado

- Enviar a Andrés la tabla de hallazgos que entregue la IA, más los resultados de los 3 casos de prueba
  (captura de la pestaña 3 o el ZIP generado).
- Si se cambió algún archivo, enviar solo los archivos cambiados y una nota con qué se cambió y por qué.
  No cambiar nada en `lib/`.
- Antes de enviar cambios: abrir la app, cargar **Caso Anexo B** y el PDF oficial, y pulsar
  **Revisión previa a la entrega**. Debe quedar todo en verde (25 actividades, 22 artículos).

### Revisión rápida sin IA (15 minutos)

- [ ] La app abre con doble clic en `index.html`, con el wifi apagado.
- [ ] **Caso Anexo B** da 25 actividades y 22 artículos.
- [ ] Cambiar un dato (por ejemplo ROD = Rígido) cambia las actividades y la matriz explica por qué.
- [ ] Con el PDF oficial cargado, la revisión previa queda en verde y el ZIP descarga.
- [ ] Abrir 3 PDF de `especificaciones/`: cada uno empieza y termina en su artículo.
- [ ] El informe tiene portada, metodología con la matriz, tabla, justificación por capítulo, PDF extraídos y conclusiones.
- [ ] El manual y la declaración de IA se imprimen en una hoja cada uno.
