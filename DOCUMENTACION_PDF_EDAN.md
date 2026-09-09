# Generación de PDF del EDAN — Formulario Oficial Bolivia

> Documentación exclusiva del flujo "Exportar PDF" del EDAN consolidado.
> Incluye: cómo funciona, archivos implicados, mapeo de datos y cómo pedirme cambios a detalle.

---

## 1. ¿Funciona desplegado en una URL pública?

**Sí.** El PDF se genera 100% en el navegador (cliente), sin servidor. Al desplegar solo estás publicando la app web normal.

**Importante:**
- Ejecuta `npm run build` y sube la carpeta `dist/` a cualquier hosting estático (Netlify, Vercel, S3, servidor Apache, IIS, etc.).
- **No requiere internet:** todas las librerías de la plantilla (Tailwind, Vue, FontAwesome, html2pdf.js y las fuentes Roboto) están descargadas en el proyecto en `public/vendor-edan/` y se copian a `dist/vendor-edan/` al compilar. Funciona en intranet/red sin internet.
- La plantilla arma las rutas de esas librerías con `__BASE_URL__`, que en tiempo de ejecución se reemplaza por el origen real de la app (funciona en raíz o en una subcarpeta).

---

## 2. ¿Cómo funciona el flujo?

```
Botón "Exportar PDF" (EdanConsolidadoDetailView.vue)
        │
        ▼
edanV2Service.getEdan(id, 'detallado')   → payload real del backend (snake_case)
        │
        ▼
generarHtmlFormularioEdan(payload)   (src/services/edanFormularioHtml.ts)
        │  · envuelve el payload: { success, message, data, total }
        │  · transforma campos (salud ↔ establecimientos, educación, pecuario)
        │  · inyecta el JSON en la plantilla reemplazando __EDAN_DATA_JSON__
        ▼
html completo de la plantilla oficial (src/services/edanFormulario.html)
        │
        ▼
Modal de vista previa con <iframe :srcdoc> (EdanPdfPreview.vue)
        │
        ▼
La plantilla renderiza con Vue 3 CDN y el usuario puede:
   · Zoom (+ / -)
   · "Imprimir / Guardar PDF"  → window.print()
   · "Descargar PDF"           → html2pdf.js (4 hojas A4)
```

---

## 3. Archivos implicados

| Archivo | Rol |
|---|---|
| `src/services/edanFormulario.html` | La plantilla del formulario EDAN 4 hojas (HTML + Vue CDN). Contiene el marcador `__EDAN_DATA_JSON__` que se reemplaza por los datos reales. |
| `src/services/edanFormularioHtml.ts` | Generador: recibe el payload real del backend, lo transforma, lo inyecta en la plantilla y devuelve `{ html, nombreArchivo }`. |
| `src/components/edan/EdanPdfPreview.vue` | Modal de vista previa. Muestra el HTML en un iframe `srcdoc`. Solo tiene botón cerrar (Imprimir/Descargar están dentro de la propia plantilla). |
| `src/views/EdanConsolidadoDetailView.vue` | La vista del EDAN consolidado. El botón "Exportar PDF" (línea ~9) llama a `exportarPdf()` (~línea 1090). |
| `src/services/edanPdf.ts` | Generador PDF anterior con pdf-lib. **Ya NO se usa** para este flujo (se mantiene para otros usos/legado). |
| `public/vendor-edan/` | Librerías locales de la plantilla (Vue, Tailwind, FontAwesome, html2pdf.js, Roboto/Roboto Condensed). Se copian automáticamente a `dist/vendor-edan/` en el build. |

---

## 4. Mapeo de datos (campos reales → plantilla)

La API real usa ciertos nombres; la plantilla espera otros. `generarHtmlFormularioHtml` los traduce automáticamente:

### 4.1 Servicios de Salud (sección 4.1)
| API real (`establecimientos_salud`) | Plantilla (`danos_salud`) |
|---|---|
| `nombre_establecimiento` | `nombre` |
| `comunidad` | `localidad` |
| `nivel_atencion` ("1er/2do/3er Nivel") | `nivel1` / `nivel2` / `nivel3` (X automático) |
| `dano_parcial`, `dano_total` | iguales |
| `medicos_afectados` | `medicos` |
| `enfermeras_afectadas` | `enfermeras` |
| `otros_afectados` | `otros` |

### 4.2 Necesidades en Salud (sección 4.2)
La plantilla espera un resumen agregado `resumen_secciones.necesidad_salud` con `incendio`, `inundacion`, `sequia`, `otras`, `otras_necesidades`, `observaciones`.
El generador lo arma automáticamente sumando el `numero_personas` de cada localidad (`necesidad_salud`) según el tipo de evento del EDAN.

### 7. Educación (secciones 7.1 y 7.2)
| API real (`unidades_educativas`) | Plantilla |
|---|---|
| `nombre_establecimiento` | `nombre` (alias agregado) |
| `estudiantes`, `profesores`, `administrativos`, `observaciones` | se copian a la lista `afectacion_educacion` (7.2) |

### 9.2 Pecuarios
- La API puede mandar `especie` como texto o como objeto; el generador lo normaliza a `{ nombre }`.

### El resto de secciones (población, primera respuesta, viales, infra. pública, servicios básicos, vivienda, agricultura, protección, humanitaria) usan el MISMO nombre de campo en la API real y en la plantilla, así que pasan tal cual.

---

## 5. Cómo pedirme cambios a detalle

Para que yo haga un cambio exacto, dime lo siguiente (copia la plantilla y complétala):

```
SECCIÓN DEL FORMULARIO:   (ej: "4. SALUD / 4.1 Daños en Servicios de Salud")
HOJA (#/4):               (ej: "Hoja 1 de 4")
ELEMENTO A MODIFICAR:     (ej: título de la tabla / columna / fila / dato / color / distribución)
CAMBIO DESEADO:           (describe el cambio con exactitud, texto literal si aplica)
CUÁNDO DEBE VERSE:        (ej: "siempre" / "solo cuando…" / "si no hay datos mostrar…")
DATOS DE EJEMPLO:         (si necesitas verificar con datos reales, consúltame el EDAN)
```

### Ejemplos de peticiones bien hechas

**Ejemplo 1 — texto estático:**
> SECCIÓN: 7.2 Afectación a Alumnos, Profesores y Administrativos. / HOJA 3.
> Quiero que el encabezado de la columna "N° Adminis." diga "N° Administrativos".
> Debe verse siempre. 

**Ejemplo 2 — demostración condicional:**
> SECCIÓN: 4.2 Necesidades en Salud / HOJA 1.
> Cuando no haya registros de necesidades, quiero que la fila muestre "Sin necesidades reportadas" en lugar de todo en 0.
> Solo cuando no haya datos.

**Ejemplo 3 — mapeo de datos:**
> SECCIÓN: 8.1 Daños en Vivienda / HOJA 3.
> La columna "Comunidad" se llena con `item.comunidad`, pero quiero que use el nombre de la localidad del EDAN si la comunidad está vacía.

**Ejemplo 4 — todo el documento:**
> Todo el formulario: cambiar el color naranja del encabezado de secciones (bg-edan-orange) de #D9531E a #C4470F y el tamaño de letra de las tablas de 8.5pt a 8pt. Debe verse siempre.

### Buenas prácticas
- **Identifica la sección por su número** (ej. "9.1 Daños y Necesidades en Agricultura") — así sé exactamente qué tabla tocar en `edanFormulario.html`.
- Si el cambio es de **datos** (qué valor aparece) casi siempre se resuelve ajustando `edanFormularioHtml.ts`.
- Si el cambio es de **apariencia/disposición** (texto, colores, columnas, tamaño, hojas) se resuelve en `edanFormulario.html`.
- Si no sabes por dónde va, solo dime "SECCIÓN + CAMBIO DESEADO" y yo reviso el código para ubicarlo.

---

## 6. Verificación después de un cambio

```bash
cd PaginaSINAGER-SAT
npm run build        # valida TypeScript + genera dist/
```

Si agregas/editas columnas o cambios visuales, no olvides revisar que la tabla se vea bien al partir entre hojas (comportamiento en cascada tipo Word: si una tabla crece, el contenido fluye a hojas extra automáticamente, tanto en impresión como en "Descargar PDF").