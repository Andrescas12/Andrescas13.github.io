# Vía Nueva · CCV 2026-II

Aplicación para identificar las actividades de construcción de un proyecto vial nuevo según las
Especificaciones Generales de Construcción de Carreteras INVIAS 2022 (Actividad Final CCV 2026-II).

## Cómo usarla sin internet
1. Copie la carpeta `ccv` completa al computador.
2. Abra `index.html` con Chrome o Edge (doble clic). No necesita instalar nada.
3. Pestaña 1: cargue el caso (formulario o `Cargar CSV`, formato `campo;valor` como `ejemplos/caso_anexo_B.csv`).
4. Pestaña 4: seleccione el PDF oficial EGCC 2022 guardado localmente (o el .zip de artículos).
5. Pestaña 5: escriba grupo y caso, pulse **Revisión previa a la entrega** y luego **Generar Grupo_X_Caso_Y.zip**
   (o descargue directamente el ZIP que la revisión ya armó y comprobó).

## Documentos de la entrega previa
- `docs/manual.html`: manual de uso de una página.
- `docs/declaracion_ia.html`: declaración de uso de inteligencia artificial (numeral 9).
Se abren desde la pestaña 5 (toman grupo e integrantes de allí) y se guardan en PDF con **Imprimir**.

## Dónde está cada cosa
- `js/catalogo.js`: catálogo del Anexo A y reglas de activación (editar aquí si el texto oficial difiere).
- `js/reglas.js`: motor de reglas, lectura de CSV, validación (R3) y justificación por capítulo.
- `js/extractor.js`: extracción automática de artículos del PDF oficial (R5).
- `js/informe.js`: tabla Excel/CSV (R4), informe PDF (R6) y carpeta ZIP (R7).
- `js/vista.js`: corte transversal interactivo.
- `lib/`: librerías incluidas para trabajar sin conexión (pdf.js, pdf-lib, JSZip, SheetJS, jsPDF).
