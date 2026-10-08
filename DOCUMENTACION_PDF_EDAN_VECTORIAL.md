# Documentación técnica — PDF EDAN vectorial (pdfmake + pdfjs)

> Documento nuevo (25/09/2026). Resumen técnico de los códigos usados para el
> generador de PDF EDAN **vectorial**, y referencia de cómo funcionaba el
> "Exportar PDF" desde el **HTML** en la última rama recuperada de GitHub
> (`origin/fix/edan-pdf-download`). El objetivo es servir de base para continuar
> el trabajo: este documento no reemplaza ni edita ningún `.md` anterior.

---

## 1. Resumen de arquitectura

Hay **dos** formas de generar el PDF del formulario EDAN:

| Ruta | Motor | Estado |
| --- | --- | --- |
| **Vectorial (actual)** | `pdfmake` (0.3.11) genera el PDF en el JS; `pdfjs-dist` (6.3.x) lo previsualiza como páginas cuanvas en el modal | Activa |
| **HTML raster (legacy)** | El HTML con `html2pdf.bundle.min.js` (html2canvas + jsPDF) rasteriza el DOM y descarga | Respaldada como referencia/fallback |

La ruta vectorial reemplazó a la raster por:
- Mayor fidelidad tipográfica (fuentes Roboto embebidas, no captura de pantalla).
- Texto seleccionable/buscable, tamaño de archivo menor, sin "hojas blancas".
- Control de paginación por sección (bandas header/footer ajustadas a `pageMargins`).

---

## 2. Archivos clave del motor vectorial

### 2.1 `src/services/edanPdfMake.ts` (generador vectorial)
Ubicación: `src/services/edanPdfMake.ts` (≈1324 líneas).
Copia de seguridad standalone (sin dependencias): `src/services/edanPdfMake.ts.stable`.

**Constantes de paginación (críticas):**
- `M_TOP = 80` (antes `22.68`): alto de banda del `header`. El `header` de pdfmake
  está limitado por `pageMargins.top`; si el contenido supera la banda se **descarta**.
  Header hoja 1 = logos (≈42pt) + tabla título (≈73pt). Probes: `22.68`→sin header,
  `74/76/78/80`→con header; `76` recortaba el valor "EDAN-2026/001" (y≈719 vs banda en 716).
- `M_BOTTOM = 42` (antes `22.68`): alto de banda del `footer`. `pageMargins.bottom`
  limita el footer; sin este margen el sello de validez no aparece en el documento real.
  Probes: `30/32/34/36/38/40`→sin sello, `42`→sello presente en las 4 páginas.

**Anchos de columna:**
- `wPerc(n)` devuelve cadenas tipo `"47.5%"` (proporción real contra el ancho útil).
  Con esto no hay desbordes: las tablas usan porcentajes, no puntos fijos.
- `CONTENT_W` (ancho fijo en puntos) se eliminó del archivo (quedó sin uso tras `wPerc`).

**Configuración de fuentes (runtime en navegador):**
- `cargarActivos()` hace `fetch(import.meta.env.BASE_URL + 'vendor-edan/fonts/*.ttf')`
  y `fetch(BASE_URL + 'images/logo*.png')`. Es lo que permite generar en el cliente.
- Los TTF se cargan en base64 → vfs, y se registran con
  `pdfMake.addFontContainer({ vfs, fonts })`. ⚠️ **No asignar `pdfMake.vfs` directamente**:
  en pdfmake 0.3.11 esa asignación directa se ignora; usar `addFontContainer`.
- Fuentes: `Roboto` (normal/bold) y `RobotoCondensed` (normal/bold).

**API pública del módulo:**
- `generarPdfEdan(datos, catalogoEventos?)`: devuelve `{ pdf, nombreArchivo }`
  (instancia pdfmake lista para `.download()` / `.getBuffer()` / `.getBlob()`).
- `descargarEdanPdf(datos, catalogoEventos?)`: genera y descarga directo.
- `construirDocEdan(...)`: devuelve `{ doc, nombreArchivo, codigo }` (doc pdfmake puro).
- Internos: `headerTop()`, `footerBottom()` (sello, contador "N de 4", código EDAN).

**Motor interno de pdfmake consultado (no se modifica, solo se lee):**
- `node_modules/pdfmake/src/PageElementWriter.js` y `LayoutBuilder.js`: confirman que
  `header`/`footer` se resuelven dentro de la banda definida por `pageMargins.top/bottom`.

### 2.2 `src/components/edan/EdanPdfPreview.vue` (modal de vista previa)
Ubicación: `src/components/edan/EdanPdfPreview.vue`.
Copia de seguridad standalone: `src/components/edan/EdanPdfPreview.vue.stable`.

Flujo actual del modal:
1. `watch(visible)` → si hay `props.pdfRaw` llama `renderVistaVectorial()`; si no, usa
   el iframe HTML (raster) con `iniciarPollingListo()` (busca `__edanPdfReady`).
2. `renderVistaVectorial()`:
   - Aumenta `renderToken` (evita carreras) y destruye el documento pdfjs anterior.
   - `generarPdfEdan({ ...pdfRaw, modoPrueba: !props.modoPrueba }, pdfTiposEvento)`
     → `pdf.getBuffer()` → `new Uint8Array(buf)`.
   - `pdfjsLib.getDocument({ data })` → por página: `getPage(i)` → `getViewport({ scale })`
     → `<canvas>` → `page.render({ canvasContext, viewport })`.
   - `scale = Math.min(1.1, contW / 612)` (ancho LETTER ≈ 612pt al ancho del contenedor).
   - El contenedor `.pdf-pages` **siempre está montado** en la rama vectorial (si se
     montaba solo al final, `pagesRef` quedaba `null` durante el render y abortaba).
3. El botón "Descargar PDF" se habilita cuando `pdfListo`. El toggle de modo prueba
   re-genera el mismo PDF (vista == descarga). Mensaje de error real vía `errorPreview`.

**pdfjs (worker):**
```ts
const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl
```
Patrón de worker autocontenido de Vite (`new URL(..., import.meta.url)`).

### 2.3 Versiones en `package.json`
- `pdfmake`: ^0.3.11
- `pdfjs-dist`: ^6.3.289
- `vite`: ^8.1.1
- `vue-tsc`: ^3.3.5

---

## 3. Cómo funcionaba "Exportar PDF" desde el HTML (referencia)

Última rama recuperada de GitHub: **`origin/fix/edan-pdf-download`**
Top commit: `9c87093 fix: PDF download exacto al preview - eliminar hojas blancas`.

Archivos de referencia en esa rama:
- `src/services/edanFormulario.html` (plantilla completa, corre dentro de un `<iframe>`).
- `src/components/edan/EdanPdfPreview.vue` (modal que embebe el HTML).
- `src/services/edanFormularioHtml.ts` (`generarHtmlFormularioEdan()` → `{ html, nombreArchivo }`).
- `public/vendor-edan/js/html2pdf.bundle.min.js`.

**Mecánica:**
1. La vista (`EdanConsolidadoDetailView.vue`) obtiene el EDAN "detallado" vía
   `edanV2Service.getEdan(id, 'detallado')`, arma el HTML con
   `generarHtmlFormularioEdan({ ...raw, modoPrueba }, tiposEvento)` y lo pone en
   `:srcdoc="html"` del iframe del modal.
2. El HTML registra en su `window`:
   - `__edanPdfReady` (booleano): `true` cuando el DOM del formulario terminó de montarse.
   - `__edanDownloadPDF()`: función que dispara la descarga.
   - `__edanIsGenerating` (objeto con `.value`): barrido durante la generación.
3. El botón "Descargar PDF" del modal hace:
   - `win.__edanDownloadPDF()` (si no existe la función: alert "El generador PDF no está listo").
   - `setInterval` cada 300ms leyendo `win.__edanIsGenerating.value === false` para
     desbloquear el botón.
4. Dentro del HTML, `__edanDownloadPDF()` hace:
   ```js
   element.classList.add('is-exporting');   // quita márgenes: 1 hoja = 1 página
   const opt = {
     margin: 0,
     filename: `EDAN_${codigo_edan}.pdf`,
     image: { type: 'jpeg', quality: 0.98 },
     html2canvas: { scale: 2, useCORS: true, logging: false },
     jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' },
     pagebreak: { mode: [], avoid: ['tr'] }
   };
   await html2pdf().set(opt).from(element).save();
   ```
   - Uso de `#pdf-container.is-exporting` para forzar márgenes 0 y altura de hoja
     `279.4mm` (hoja carta vertical) → evita bandas y cortes.
   - CSS `@page { size: letter portrait; margin: 0 }` para impresión.

**Por qué se incluye aquí:** aunque el vectorial ya está activo, esta rama documenta
el flujo raster si se necesita comparar comportamiento (paginación, encabezados,
nombre de archivo `EDAN_CODIGO.pdf`) o como fallback de emergencia.

---

## 4. Toggle "Modo prueba" (secciones con datos)

Estados que aplican el toggle tanto a vista previa como a descarga:

```ts
// Vista:  EdanConsolidadoDetailView.vue -> pdfModoPrueba
// Preview: EdanPdfPreview.vue
{ ...pdfRaw, modoPrueba: !props.modoPrueba }
```
- Interruptor OFF (default): muestra TODAS las secciones completas (tablas sin datos
  se rellenan con filas en blanco).
- Interruptor ON: solo secciones con datos.

---

## 5. Pendientes / detalles para continuar

- [ ] Verificación visual de página completa (las 4 páginas) en el modal en
      navegador real (`npm run dev`), no solo extracción de texto.
- [ ] Confirmar escalado/calidad de los canvas según `devicePixelRatio` (por ahora
      `scale` fijo <= 1.1; para pantallas retina conviene multiplicar por `dpr`).
- [ ] Probar sello de validez (footer) en descarga real por navegador.
- [ ] Comparar paginación raster vs vectorial cuando haya cortes en secciones largas
      (p. ej. tabla de comunidades/la sección 12 que termina en la página 4).
- [ ] Documentar posibles rutas de assets en despliegue (no `/vendor-edan` en dev).
- [ ] Git: la rama actual es `feat/edan-pdf-todas-secciones` (ahead 3 de origin,
      trabajo **local**; no se hace push por decisión del usuario).

---

## 6. Códigos usados recientemente (registro)

| Código | Tipo | Propósito |
| --- | --- | --- |
| `wPerc(n)` → `"47.5%"` | Función (edanPdfMake.ts) | Anchos de columna sin desbordes |
| `M_TOP=80`, `M_BOTTOM=42` | Constantes | Bandas header/footer dentro de `pageMargins` |
| `pdfMake.addFontContainer({vfs,fonts})` | API pdfmake | Registrar fuentes Roboto (TTF→base64) |
| `generarPdfEdan()` / `descargarEdanPdf()` | API | Generar/descargar PDF vectorial |
| `pdf.getBuffer()` → `Uint8Array` | API pdfmake | Alimentar `pdfjsLib.getDocument` |
| `new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url)` | Vite + pdfjs | Fijar worker de pdfjs |
| `pdfjsLib.getDocument({data})` / `page.render(...)` | API pdfjs | Render páginas en canvas |
| `generarHtmlFormularioEdan(...)` | Servicio legacy | Generar HTML raster (fallback) |
| `html2pdf().set(opt).from(el).save()` | lib html2pdf | Descarga raster (referencia) |
| `__edanDownloadPDF` / `__edanIsGenerating` / `__edanPdfReady` | Contrato iframe | Comunicación raster modal↔iframe |

---

## 7. Comandos útiles

```powershell
# Typecheck
npx vue-tsc -b

# Build
npx vite build

# Dev (para probar el modal con el PDF vectorial)
npm run dev

# Rebuild del bundle de pdfmake para Node (smoke) — requiere esbuild
$env:ESBUILD_PATH = 'C:\Users\ASUS\AppData\Local\npm-cache\_npx\beb367dfa21eb3f5\node_modules\esbuild'
node _bundle_edan_pdfmake.mjs
```