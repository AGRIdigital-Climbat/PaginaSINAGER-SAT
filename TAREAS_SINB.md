# TAREAS — Módulo SIN-B (Sistema de Información Biocultural)

> **Objeto de este documento:** recuperar el hilo de ejecución cuando la conversación se alargue.
> **Regla:** al retomar, leer este archivo, actualizar `Estado` de cada tarea y continuar con la primera `pending`.
> **Fuentes:** `propuesta/*.md` (18 archivos) · `https://api.climbat.net/openapi.v2.json` (**versión 1.4.0**) · `Paleta.md` (identidad SIN-B) · `web-referencia-SIN-B/` (solo referencia, NO copiar).
> **Spec 1.4.0 (03/10/2026):** el grupo SIN-B ya **no expone** `/sinb/observacion[/{id}]`, `/sinb/mapa/observaciones/geojson`, `/sinb/reporte/observaciones`, `/sinb/reporte/calendario-siembra`, `/sinb/dimension-recomendacion` ni `/sinb/categoria-comportamiento`. Todo lo de aquí está sincronizado con esa versión.

---

## 1. Decisiones cerradas (no re-preguntar)

| # | Decisión |
|---|----------|
| 1 | Arquitectura: **módulo independiente** en `src/sinb/` (router, api, stores, vistas, estilos propios; sin cruces con EDAN/RIDA). En `src/router/index.ts` solo **1 línea** `router.addRoute(sinbRoutes)`. |
| 2 | Login: **`POST /api/v2/auth/login`**, sesión **separada** en `localStorage` → claves `sinb_token` / `sinb_user` (nunca tocar `rea_token`/`rea_user`). |
| 3 | Portada: **dos botones, misma ventana** → `/login` (EDAN-RIDA) y `/sinb/login` (SIN-B). |
| 4 | Diseño: **estructura idéntica a EDAN/RIDA** (mismo shell que `AppLayout.vue`, mismas clases/`global.css`) pero con la **identidad de color SIN-B de `Paleta.md`** (ver §2). |
| 5 | Sidebar: **9 secciones** (§4), **menú filtrado por rol + `GET /api/v2/auth/mis-permisos`**. |
| 6 | **El registro de campo es la evidencia fotográfica** de un bioindicador (`GET /sinb/galeria/evidencias`): no existe módulo de observaciones ni asistente por pasos (decisión 30). |
| 7 | Pronósticos: **rutas separadas + verificación integrada** (pendientes → calificar → ranking de observadores). |
| 8 | Panel: incluye **las 6 piezas**: KPIs (evidencias, recomendaciones, avisos, pronósticos), ranking de observadores, serie de evidencias por mes, tendencia NDVI y mapa resumen. Tabs **Resumen · Tendencias · Mapa**. |
| 9 | Alcance: **total** — consumir las APIs v2 del grupo SIN-B del spec 1.4.0 (gráficas ECharts, mapas Leaflet, evidencia fotográfica, reporte de pronósticos dentro de Validación). |
| 10 | Reutilizar SOLO: `src/styles/global.css`, `src/composables/useChartEcharts.ts`, dependencias `echarts`+`leaflet`, patrones visuales copiados. **Nada más cruza.** |
| 11 | **El alta tiene exactamente 4 caminos** (§1.1): aviso 24-48 h, pronóstico de corto plazo, pronóstico de largo plazo y recomendación con evidencia; los 4 se eligen en `/sinb/registrar`. |
| 12 | **Un recolector puede mencionar a uno o más observadores** en el pronóstico que emite (§1.2) → selector múltiple de observadores en los formularios. |
| 13 | **El sistema entrega exactamente 5 salidas** (§1.3): avisos, pronóstico corto plazo, pronóstico largo plazo, pronóstico digital e NDVI histórico/respaldo actual. |
| 14 | **Galería de evidencias de bioindicadores con motores de búsqueda** (§1.4): buscador + filtros facetados sobre toda la cadena biocultural; es la **única fuente de observaciones de campo**. |
| 15 | **Mapa de bioindicadores** (§1.4): vista de mapa dedicada a ubicar **evidencias con GPS** por bioindicador, sobre capas de contexto de comunidades y municipios. |
| 16 | **"Predicciones"** (§1.5): sección del sidebar que agrupa TODO lo predictivo (resumen + largo plazo + corto plazo + avisos + digitales + 3 altas directas). |
| 17 | **Sin sección de Reportes** (§1.6): no existe la ruta `/sinb/reportes` ni el bloque "Reportes enriquecidos" del sidebar; el único reporte oficial es `GET /sinb/reporte/pronosticos`, mostrado como **pestaña dentro de `/sinb/validacion`**. |
| 18 | **Recomendaciones** (§1.9): sección propia con CRUD de `recomendacion-local` **con enfoque fotográfico**, catálogo `categoria-recomendacion`, comentarios y vínculo opcional con el bioindicador. |
| 19 | **Gráficas interactivas** (§1.8): todas las gráficas ECharts son interactivas — tooltips, legend, zoom, filtros por fecha/territorio que recalculan, y descarga PNG/CSV con `SinbChartTools`. |
| 20 | **"Validación de predicciones"** (§1.7): apartado propio para validar las predicciones emitidas: pendientes por vencer → calificar → **ranking de observadores** (`GET /sinb/observadores/ranking`). |
| 21 | **Reportes PDF con MISMA lógica que EDAN** (§1.10): HTML generado → modal iframe → botón "Descargar PDF" con `html2pdf` (`public/vendor-edan/js/html2pdf.bundle.min.js`), aplicado a pronósticos, avisos, recomendación y validación. |
| 22 | **Filtros geográficos + de contenido en CADA ruta SIN-B con el MISMO diseño de EDAN/RIDA** (§1.11): tarjeta `.filtros-card` → `.filtros-row` → `.filtro-group` (Depto → Prov → Mun → Comunidad), bloqueo por rol igual que EDAN; **rol 1 = vista geográfica NACIONAL sin bloqueo**. |
| 23 | **Alcance geográfico SIN-B = mismo mapeo de roles que EDAN** (`getAlcanceGeo`): 1/2/3/4 → nacional · 5/9 → departamento · 6/7/8 → municipio; `scope.ts` propio que fuerza el alcance en cada query (el backend no restringe los GET). |
| 24 | **Naming: en TODO texto (documentación, UI, comentarios, títulos) la marca se escribe `SIN-B`** (con guion). Excepción técnica: identificadores de código, rutas, claves de `localStorage` y nombres de archivo conservan `sinb`/`SINB` (`sinb_token`, `/sinb/login`, `src/sinb/`, `SINB_STORAGE_TOKEN`, `TAREAS_SINB.md`) porque renombrarlos rompería sesiones/rutas/back-compat. |
| 25 | **Paleta SIN-B en todo el módulo + fondos casi blancos**: todo color del módulo sale de las variables `--sinb*` (§2); **el fondo de página debe ser CASI BLANCO** (`--sinb-bg: #FCFDFC`) — nada de fondos verdes; el verde identitario queda SOLO en acentos, botones, iconos, barras y paneles de marca. |
| 26 | **Cada ruta del sidebar debe terminar con contenido funcional** (revisión §4.1): ninguna de las **9 secciones** ni de sus **20 rutas de menú** puede quedar en placeholder, y el QA recorre todas verificando datos reales. |
| 27 | **Una sola entrada de catálogos en el sidebar**, concentrada dentro de **Configuración** (`/sinb/catalogos`); la ruta hermana `/sinb/catalogos/otros` se alcanza desde un enlace dentro de la vista de Catálogos. |
| 28 | **NO toda ruta lleva filtros geográficos**: el bloque `.filtros-card` es único, pero su contenido depende de la ruta (tipos A/B/C de §1.11). |
| 29 | **`/sinb/registrar` es la puerta de entrada de todo alta**: selector "¿Qué reportar?" con 4 opciones, visible en el sidebar bajo **Inicio** (solo roles 1/2) y como botón en el Panel; los 3 formularios predictivos conservan además su acceso directo en **Predicciones**. |
| 30 | **Se elimina el bloque "Observaciones" de todo el sistema** (decisión del usuario, spec 1.4.0): sin `/sinb/observacion`, sin `/sinb/mapa/observaciones/geojson`, sin lista/detalle y sin asistente de registro. El **insumo de campo es la galería de evidencias fotográficas de bioindicadores** (`GET /sinb/galeria/evidencias`), única fuente de observaciones de campo. |
| 31 | **Recomendaciones rediseñadas con enfoque fotográfico + fin de la sección Reportes** (decisiones del usuario, spec 1.4.0): (a) la recomendación se apoya en la foto de un bioindicador (`id_indicador_natural` opcional), trae categoría, comunidad/municipio, participantes y comentarios, y **no permite cargar fotos**; el catálogo es `/sinb/categoria-recomendacion` (reemplaza a `dimension-recomendacion` y `categoria-comportamiento`, eliminados); (b) **no hay sección Reportes**: el reporte de pronósticos se muestra como pestaña dentro de Validación. |

### 1.1 Cómo se registra la información (regla de negocio central)

| Forma | Modelo / endpoint | Claves |
|---|---|---|
| **① Aviso — corto plazo (24-48 h)** | `avisos` → `GET/POST /sinb/avisos` · `DELETE /sinb/avisos/{id}` (el detalle es **solo lectura**: no hay PUT) | `mensaje`, `vigencia_horas` (1-168), `codigo_comunidad`, `id_municipio`, `id_campo_pronostico`, `id_usuario_subio`, `id_aviso_off` |
| **② Pronóstico de corto plazo** | `pronostico_corto` → `GET/POST/PUT/DELETE /sinb/pronostico-corto[/{id}]` | `texto_observador` (va **primero** en el formulario), `id_categoria`, `id_campo_pronostico`, `fecha_emision`, `fecha_inicio/fin`, `confianza`, `id_pt_off` |
| **③ Pronóstico de largo plazo (estacional)** | `pronostico_largo` → `GET/POST/PUT/DELETE /sinb/pronostico-largo[/{id}]` + `POST /{id}/escenario` + `DELETE /{id}/escenario/{id_escenario}` | `id_campo_pronostico`, `fecha_emision`, `periodo_inicio/fin`, `id_usuario_subio`, `notas`, `escenarios[]`, `id_pe_off` |
| **④ Recomendación con evidencia** | `recomendacion_local` → `GET/POST /sinb/recomendacion-local` · `GET/PUT/DELETE /sinb/recomendacion-local/{id}` · `GET/POST /sinb/recomendacion-local/{id}/comentarios` | `titulo` + `id_categoria` (obligatorios), `id_indicador_natural` (opcional), `id_municipio`, `codigo_comunidad`, `participantes[]`, `texto`, `id_rec_off` |

- Las 4 se eligen desde **`/sinb/registrar`** (`RegistroView`, solo roles 1/2); ①②③ alimentan mapa, gráficas del panel y verificación.
- **El insumo de campo es la foto:** al elegir el bioindicador, la recomendación muestra las fotos **ya registradas** en la galería de evidencias (`GET /sinb/galeria/evidencias?id_indicador_natural=…`). **No hay carga de fotos desde la recomendación** (decisión 31).
- Digitales Open-Meteo (`/sinb/pronostico-digital/*`) son **solo lectura/complemento**, una fuente automática etiquetada aparte (sin confianza asignada).

### 1.2 El recolector menciona a uno o más observadores

- Quien emite un pronóstico (**recolector/observador**) puede vincular **uno o varios observadores**:
  `POST /sinb/pronostico/{id}/observadores` → `PronosticoObservadorCreate` (`id_pronostico`, `tipo_pronostico` = `estacional`|`temporal`, `id_observadores[]`, `confianza` opcional) · `DELETE /sinb/pronostico/{id}/observador/{id_usuario}?tipo_pronostico=` (query obligatorio).
- En UI: **selector múltiple de observadores** (búsqueda por nombre desde `GET /usuarios/`) en el formulario de pronóstico de largo plazo, con chips editables.
- Esa relación alimenta después el **ranking de observadores** (`GET /sinb/observadores/ranking`), que se muestra en el Panel, en **Validación → Índice observadores** y en la ficha de recomendación/verificación.

### 1.3 Las 5 salidas del sistema (productos de información entregados)

Las 4 altas (§1.1) se procesan y el sistema **publica exactamente 5 salidas**:

| # | Salida | Fuente / endpoints | Dónde se muestra en UI |
|---|--------|--------------------|-------------------------|
| ① | **Aviso** (alerta 24-48 h) | `GET/POST /sinb/avisos` · `DELETE /sinb/avisos/{id}` | Panel (avisos vigentes), Predicciones → Avisos, Mapa (capa pronósticos) |
| ② | **Pronóstico de corto plazo** | `/sinb/pronostico-corto[/{id}]` | Panel (KPIs), Predicciones → Corto plazo, Validación |
| ③ | **Pronóstico de largo plazo (estacional)** | `/sinb/pronostico-largo[/{id}]` + escenarios | Panel (KPIs), Predicciones → Largo plazo, Validación |
| ④ | **Pronóstico digital (Open-Meteo)** | `GET /sinb/pronostico-digital/{diario, diario/{id_municipio}, consultar, hourly/{lat}/{lon}}` | Vista Digitales, Predicciones → Resumen (etiquetado aparte, sin confianza) |
| ⑤ | **NDVI histórico y respaldo actual** | `GET /ndvi/{estadisticas/resumen, alertas, comunidad, comunidad/{cod}/serie, comunidad/{cod}/evolucion, escenas, procesamiento/log, geojson/mapa-calor, geojson/bbox}` | Panel (tendencia NDVI), Satélite NDVI |

Reglas de UI derivadas:
- El **Panel** y el **Mapa** deben poder segmentarse/leyendarse por las 5 salidas (una tarjeta/capa por salida).
- **Validación** (§1.7) aplica a ①②③ (con ranking de observadores); ④ se consulta sin verificar/confianza; ⑤ se verifica por evidencia satelital (`agregado_satelital`, alertas).
- El **reporte de pronósticos** (pestaña de Validación) agrega las salidas ①②③ con su estado de verificación; no hay reporte de salidas ④⑤.

### 1.4 Galería de evidencias de bioindicadores (con buscadores) + Mapa de bioindicadores

**Galería** (`/sinb/bioindicadores/galeria`) — es el **catálogo visual consultable** de las evidencias fotográficas y la **única fuente de observaciones de campo**:
- **Motores de búsqueda:**
  - Búsqueda por indicador, comunidad, municipio y descripción (en cliente sobre el corte ya paginado).
  - **Filtros del endpoint** (`GET /sinb/galeria/evidencias`): `id_indicador_natural` · `id_grupo` · `id_municipio` · `codigo_comunidad` · `id_usuario_subio` · `formato` (JPG/PNG/MP3/WAV) · `fecha_desde` / `fecha_hasta` · `con_gps` · `skip` / `limit`.
  - Geo en cascada (Depto → Prov → Mun → Comunidad) con el bloque `.filtros-card` de §1.11, más `Indicadores destacados` (`GET /sinb/galeria/indicadores-destacados`) como píldoras de filtro de un clic.
- **Tarjeta de evidencia:** miniatura (`sinbDownloadUrl`), grupo, indicador, comunidad/municipio, fecha, formato y marca GPS; enlace a la **ficha** (`/sinb/bioindicadores/indicador/:id`) con la galería 1:N del indicador y botón "Ver en mapa".
- Endpoints: `GET /sinb/galeria/{evidencias, indicadores-destacados, indicator/{id_indicador}, municipio/{id_municipio}}` · catálogos de búsqueda `GET /sinb/{grupo, indicador-natural, caracteristica, comportamiento, significado, zona-geografica}`.
- Paginación `skip`/`limit` server-side con total del envelope.

**Mapa de bioindicadores** (`/sinb/bioindicadores/mapa`):
- Leaflet con 3 capas: **evidencias con GPS** (marcadores solo si la fila trae lat/lon), **comunidades** (`/sinb/mapa/comunidades/geojson`) y **municipios** (`/sinb/mapa/municipios/geojson`) de contexto.
- Selector de **bioindicador** → recorta el listado de evidencias y, si traen coordenadas, los plota; **cuando no hay GPS la vista lo dice explícitamente y muestra el contexto territorial sin estimar posiciones**.
- Panel lateral con la lista de evidencias del corte (indicador, comunidad, fecha) y KPIs de evidencias/comunidades/municipios.
- No hay capa de observaciones: la evidencia es la que se ubica.

### 1.5 "Predicciones" — sección agregadora

Rutas bajo `/sinb/predicciones/`:
| Item | Ruta | Contenido |
|---|---|---|
| Resumen de predicciones | `/sinb/predicciones` | KPIs de las 4 salidas predictivas + gráfica de cobertura (ECharts + export PNG/CSV) |
| Pronóstico de largo plazo | `/sinb/predicciones/estacionales` (+`/nuevo`, `/:id`) | lista + form vertical con escenarios anidados y observadores (§1.2) |
| Pronóstico de corto plazo | `/sinb/predicciones/temporales` (+`/nuevo`, `/:id`) | lista + form vertical (`texto_observador` primero, confianza, estado) |
| Avisos 24-48 h | `/sinb/predicciones/avisos` (+`/nuevo`, `/:id`) | lista con filtro de vigencia + alta + detalle solo lectura con eliminar |
| Pronósticos digitales | `/sinb/predicciones/digitales` | consulta Open-Meteo (diario + on-demand por lat/lon) con geo y gráfica exportable |
| 3 altas directas (solo rol 1/2) | `/avisos/nuevo` · `/temporales/nuevo` · `/estacionales/nuevo` | acceso directo a cada formulario, además de `/sinb/registrar` |

### 1.6 Sin sección Reportes — el reporte de pronósticos vive en Validación

- **No existe la ruta `/sinb/reportes`**, ni el bloque "Reportes enriquecidos" del sidebar, ni el subdirectorio `views/reportes/` (decisión 17/31).
- El **único reporte oficial** del spec 1.4.0 es `GET /sinb/reporte/pronosticos`: totales por tipo, por estado y verificaciones (coinciden / no coinciden / pendientes).
- Se muestra como **segunda pestaña de `/sinb/validacion`** ("Reporte de pronósticos"), con KPIs y bloques tabulares derivados del objeto devuelto, botón "Actualizar" y estado de error con "Reintentar".
- El spec ya no expone `GET /sinb/reporte/observaciones` ni `GET /sinb/reporte/calendario-siembra`: no hay descarga oficial de esos cortes. `api/reportes.ts` solo envuelve `reportePronosticos()`.

### 1.7 "Validación de predicciones" (`/sinb/validacion`) — apartado propio

Flujo completo (aplica a las salidas ①②③), en **2 pestañas**:
1. **Pendientes** — `GET /sinb/verificacion/pendientes` (sin parámetros): fichas de predicción con periodo vencido por validar (campo, periodo objetivo, estado, confianza, observadores).
2. **Calcular** — `POST /sinb/verificacion/calcular` con body `{ tipo, id_pronostico }` (pone/actualiza los pendientes).
3. **Calificación** — `PUT /sinb/verificacion/{id_pronostico}` **con query params** `tipo`, `estado` (`COINCIDE` | `NO_COINCIDE`), `observacion` y `calificacion` (0-100, opcional): coincide / no coincide / sin datos, con color + texto + ícono (estados `PENDIENTE_VERIFICACION` · `EN_VERIFICACION` · `COINCIDE` · `NO_COINCIDE` · `SIN_DATOS` · `USABLE` · `REVISAR`).
4. **Reporte de pronósticos** — segunda pestaña (§1.6).
5. **Índice de observadores** — `GET /sinb/observadores/ranking` con filtros `rol` (12 = recolector · 13 = observador), `id_municipio`, `desde`, `hasta`, `limite` (Top N, 1-100, def. 20). Cada fila trae **posición** y el conteo de **pronósticos (largo/corto plazo), avisos, recomendaciones y evidencias**, más `total`; la paginación de la tabla es local (el endpoint no tiene `skip`). Vista de solo lectura con aviso si el rol no valida.
- Rutas: `/sinb/validacion` (pendientes + reporte) · `/sinb/validacion/observadores` (ranking).

### 1.8 Gráficas interactivas (requisito transversal)

Todas las gráficas del módulo usan ECharts vía `src/composables/useChartEcharts.ts` (reutilizado) y deben ser **interactivas**:
- **Tooltip** con detalle al hover · **legend** para ocultar/mostrar series · **dataZoom** (zoom/scroll) en series temporales · **brush/selección** para rangos.
- **Filtros acoplados** (territorio, rango de fechas, tipo de salida) que **recalculan** la gráfica.
- **Export**: botón PNG (ECharts `getDataURL`) + CSV de los datos visibles, mediante `components/common/SinbChartTools.vue`.
- Gráficas presentes: **Panel** (totales del corte, evidencias por mes, tendencia NDVI) · **Predicciones → Resumen** (cobertura por salida) · **Predicciones → Digitales** (serie diaria) · **Satélite NDVI** (serie por comunidad). Verificar el resto contra C13.

### 1.9 Recomendaciones (`/sinb/recomendaciones`) — enfoque fotográfico

- CRUD `GET/POST /sinb/recomendacion-local` · `GET/PUT/DELETE /sinb/recomendacion-local/{id}` · comentarios `GET/POST /sinb/recomendacion-local/{id}/comentarios` · **recomendaciones de un bioindicador** `GET /sinb/indicador-natural/{id}/recomendaciones` (sección "Recomendaciones" de la ficha del indicador).
- Catálogo oficial: **`/sinb/categoria-recomendacion`** (CRUD admin en `/sinb/catalogos/otros`). Reemplaza a los recursos `dimension-recomendacion` y `categoria-comportamiento`, eliminados en el spec 1.4.0.
- **Diseño:** la recomendación **se apoya en la foto de un bioindicador** — se elige `id_indicador_natural` (opcional) y la vista muestra sus fotos de referencia desde la galería; **no hay carga directa de fotos**. Campos: `titulo` + `id_categoria` (obligatorios), `texto`, `id_municipio`, `codigo_comunidad`, `participantes[]`, `id_rec_off` (UUID v4 generado una sola vez al crear). El autor lo toma el backend del token (**nunca** se envía `id_usuario_subio`).
- **Lista** (`/sinb/recomendaciones`): filtros geo + `id_categoria` + `id_indicador_natural` + municipio/comunidad, miniatura de la foto de referencia y acceso a detalle, edición y borrado (rol 1/2).
- **Detalle** (`/sinb/recomendaciones/:id`): ficha, foto del bioindicador, participantes y **hilo de comentarios** (`?texto=` en el POST, obligatorio).
- Filtros del listado (spec): `skip`, `limit`, `id_indicador_natural`, `id_categoria`, `id_municipio`, `codigo_comunidad`.

### 1.10 Reportes PDF — misma lógica que EDAN (decisión 21)

Patrón EDAN a replicar (ver `src/services/edanFormularioHtml.ts` + `src/components/edan/EdanPdfPreview.vue`) — **pendiente (C14/C15)**:
1. **Generador de HTML**: `src/sinb/services/sinbPdfHtml.ts` → funciones que devuelven un string HTML completo (placeholder `__BASE_URL__` → `import.meta.env.BASE_URL`), cargando `vendor-edan/js/html2pdf.bundle.min.js` y logos compartidos del dominio.
2. El HTML incluye `downloadPDF()` → `html2pdf().set({jsPDF:{unit:'mm',format:'letter'}...}).from(el).save()` y expone `window.__edanDownloadPDF` / `__edanPdfReady`.
3. **Modal de vista previa**: `src/sinb/components/SinbPdfPreview.vue` (clón de `EdanPdfPreview.vue`: iframe `srcdoc` + botón Descargar + polling `__edanPdfReady`), escuchando los eventos `sinb-pdf-estacional` / `sinb-pdf-temporal` que ya emite el formulario de pronóstico.
4. **Fichas a generar** (encabezado verde SIN-B `#2ECC71`, pie con código+fecha+contador, tablas estilo formulario):
   - Ficha de **pronóstico de largo plazo** (con escenarios y observadores §1.2) y de **corto plazo**.
   - Ficha de **aviso 24-48 h** (vigencia, zona, estado).
   - Ficha de **recomendación** (bioindicador + foto, categoría, participantes, comentarios).
   - Ficha de **validación de predicción** (resultado, estado, calificación, ranking del observador).
5. Botones "Exportar PDF" en: detalle de cada predicción (ya emitidos, sin destino todavía), detalle de recomendación y vista de validación.

### 1.11 Filtros geográficos y de contenido en cada ruta (decisión 22/23 — MISMO diseño que EDAN)

**Decisión 28 — NO toda ruta lleva filtros geográficos.** El bloque `.filtros-card` es único (mismo markup EDAN), pero su contenido depende de la ruta:

| Tipo | Qué se muestra | Rutas |
|---|---|---|
| **A. Geo + contenido** (endpoint SÍ acepta parámetros territoriales) | Depto→Prov→Mun→Comunidad + filtros de contenido | Panel · Predicciones Resumen · Avisos · Digitales (municipio) · Mapa · NDVI · Recomendaciones (lista) · Bioindicadores galería |
| **B. Solo contenido — SIN geo** (`soloContenido`, endpoint SIN parámetros territoriales) | Solo filtros de contenido (mismo `.filtros-card`) | **Catálogos** (`/sinb/catalogos` y `/otros`: grupo/estado — son globales) · Estacionales (`id_campo_pronostico`, fechas, estado) · Temporales (idem) · Validación pendientes (`GET /verificacion/pendientes` sin params) · Índice observadores (`rol`, `id_municipio`, `desde`, `hasta`, `limite`) |
| **C. Sin bloque de filtros** (`sin-filtros`) | Solo page-header/segmentos | Formularios (estacional, temporal, aviso, recomendación) · Detalle/ficha · Perfil · `/sinb/registrar` |

Cómo se aplica en código: `SinbFiltrosGeo` acepta `soloContenido` (omite las ramas geo, no precarga catálogos territoriales y `obtenerParams()` devuelve `{}`); las vistas lo usan directamente en su slot `extra` (`components/common/SinbPlaceholderView.vue` quedó sin uso al convertir todas las vistas a contenido real).

**En TODA ruta de tipo A** va el bloque de filtros con el **mismo markup, clases y orden de EDAN/RIDA** (patrón `ReportesHistorialView.vue` / `EdanHistorialView.vue`):

```
page-header  →  .filtros-card (geo + contenido + fechas)  →  .filtros-bar (segmentos/estado)  →  .toolbar (búsqueda + conteo)
```

Markup exacto a replicar (CSS idéntico al de EDAN, definido UNA vez en `sinb.css` bajo `.sinb-app` para no tocar las vistas EDAN):

```html
<div class="filtros-card">
  <div class="filtros-row">
    <div class="filtro-group"><label>Departamento</label><select class="input">…</select></div>
    <div class="filtro-group"><label>Provincia</label>   <select class="input" :disabled="!filtroDepto">…</select></div>
    <div class="filtro-group"><label>Municipio</label>   <select class="input" :disabled="!filtroProv">…</select></div>
    <div class="filtro-group"><label>Comunidad</label>   <select class="input" :disabled="!filtroMun">…</select>  <!-- 4to nivel SIN-B -->
    … filtros de CONTENIDO propios de cada ruta (estado/tipo/fecha/categoría/indicador) …
    <div class="filtros-actions"><button class="btn btn-ghost btn-sm">Limpiar</button></div>
  </div>
</div>
```

**Cascada:** Depto → Prov → Mun → Comunidad vía `/shared/{departamentos,provincias,municipios,comunidades}` (store `catalogos` propio de `src/sinb/`), con `@change` que limpia los niveles inferiores y dispara refetch con debounce 300-350 ms.

**Bloqueo por rol (idéntico a EDAN, `getAlcanceGeo`):**

| Alcance | Roles | UI del `.filtros-card` |
|---|---|---|
| **nacional** | **1, 2, 3, 4** → **rol 1 = vista geográfica NACIONAL completa** (sin bloqueo, ve todo y el mapa/panel nace centrado en Bolivia) | 3-4 selects libres |
| departamento | 5, 9 | Depto `disabled` (valor del usuario) + Prov/Mun/Comunidad editables |
| municipio | 6, 7, 8 | Depto+Prov+Mun bloqueados (input con nombre del municipio del usuario) + Comunidad editable |

Reglas de datos (espejo de `src/utils/scope.ts` → `src/sinb/utils/scope.ts`):
- `scopeParamsPorRol()` fuerza `id_departamento`/`id_provincia`/`id_municipio` del usuario en **cada** query SIN-B (el backend no restringe los GET).
- `mergeScopeParams(params)` **nunca amplía** el alcance: una geo-key del componente solo gana si trae valor; `null/undefined` conserva la del scope.
- **"Limpiar" no borra el alcance** (los selects bloqueados se reponen con los valores del usuario).
- `onMounted` precarga el alcance (`filtroDepto = auth.idDepartamento` + `fetchProvincias` si es departamento).

**Filtros de contenido por ruta** (junto al geo, mismas clases EDAN `.filtros-bar`/`.filtro-item`/`.toolbar`+`.search-box`):
- Predicciones: tipo de salida ①②③④, estado/vigencia, confianza, rango de fechas, campo de pronóstico.
- Avisos: vigentes / no vigentes.
- Validación: estado (`EN_VERIFICACION`/`COINCIDE`/`NO_COINCIDE`/`USABLE`/`REVISAR`), tipo (largo/corto plazo), "se verifica el" desde/hasta.
- Índice de observadores: rol, municipio, rango de fechas y Top N.
- Catálogos: grupo/estado (ACTIVO/INACTIVO) y buscador por nombre.
- NDVI: rango de fechas, comunidad.
- Recomendaciones: categoría, bioindicador, municipio, comunidad, fecha.
- Bioindicadores (galería): grupo, indicador, formato, con/sin GPS, rango de fechas → conviven con el `.filtros-card` geo.

**Componente único reutilizable** (a diferencia de EDAN, que duplica el markup en 9 vistas): `src/sinb/components/filtros/SinbFiltrosGeo.vue` → renderiza el bloque geo completo con el bloqueo por rol, emite `@cambio` (params mergeados con `mergeScopeParams`) y `@limpiar`, y expone slot `extra` para los filtros de contenido de cada ruta + `obtenerParams()` vía `defineExpose`. Así **cada ruta del SIN-B usa exactamente el mismo diseño sin re-copiar CSS**.

### 1.12 Cambio de alcance del spec 1.4.0 (decisiones 30 y 31)

Estas dos decisiones son **del usuario** y rigen sobre cualquier texto anterior de este documento:

| Decisión | Qué cambió | Qué lo reemplaza |
|---|---|---|
| **30 — Cero observaciones** | El registro de campo es la **evidencia fotográfica** (`GET /sinb/galeria/evidencias`) y la **recomendación se apoya en ella**. No hay módulo, lista, detalle, mapa ni asistente de registro de observaciones. | Todo el bloque "Observaciones": `views/observaciones/*`, `api/observaciones.ts`, `/sinb/observacion[/{id}]`, `/sinb/mapa/observaciones/geojson` y la capa de observaciones del mapa. |
| **31 — Recomendaciones fotográficas + fin de Reportes** | (a) Recomendaciones con foto de bioindicador, categoría (`/sinb/categoria-recomendacion`), comunidad/municipio, participantes y comentarios; **sin carga de fotos**. (b) **No hay sección Reportes**: el reporte de pronósticos vive como pestaña en `/sinb/validacion`. | `dimension-recomendacion`, `categoria-comportamiento`, la sección "Reportes enriquecidos" (`/sinb/reportes`), `views/reportes/*` y los reportes de observaciones/calendario. |

También en 1.4.0 el **índice de observadores** pasa de `/sinb/observador-indice` a **`GET /sinb/observadores/ranking`** (posición + conteo de pronósticos, avisos, recomendaciones y evidencias), que es lo que consumen el Panel y Validación.

---

## 2. Identidad visual SIN-B (de `Paleta.md` — §5 y Variables CSS)

```css
--sinb: #2ECC71;          /* Encabezado / principal (verde) */
--sinb-accent: #15803D;   /* Acción primaria (verde oscuro) */
--sinb-bg: #FCFDFC;       /* Fondo de página del módulo — CASI BLANCO, sin tinte (decisión 25) */
--sinb-dark: #14532D;     /* Footer / textos oscuros */
```
- Mismo layout/estructura que EDAN-RIDA: sidebar 260→72px colapsable, content-header con migas + user-chip + Salir, topbar móvil, `<router-view>` con transición `fade`.
- Aplicar verde SIN-B a: item activo del sidebar, botones primarios del módulo, acentos, fondos de tarjetas (`#F0FDF4`), badges. El resto de tokens (`--gray-*`, `--radius`, sombras) son los de `global.css`.
- Riesgo (escala Paleta/proyecto): BAJO `#2ECC71` · MEDIO `#f39c12` · ALTO `#f97316` · CRÍTICO `#e74c3c` · SIN DATO `#9ca3af` — siempre **color + ícono + texto**.

---

## 3. Inventario de archivos (estado real de `src/sinb/`)

```
src/sinb/
├── router.ts                      # árbol /sinb/* + guard propio (sin sinb_token → /sinb/login)
├── api/
│   ├── client.ts                  # axios propio base https://api.climbat.net/api/v2
│   │                              #   Bearer sinb_token; 401 → limpiar sinb_* y /sinb/login
│   │                              #   SINB_STORAGE_TOKEN / SINB_STORAGE_USER / sinbDownloadUrl
│   ├── env.ts                     # extraerData / extraerLista / extraerTotal / mensajeError
│   ├── crud.ts                    # crearCrudSinb → {listar,obtener,crear,actualizar,eliminar} con {items,total}
│   ├── auth.ts                    # POST /auth/login, GET /auth/mis-permisos
│   ├── catalogos.ts               # 9 catálogos CRUD + listarTodoCatalogo (paginación por páginas)
│   ├── pronosticos.ts             # largo/corto + escenarios + observadores + digital
│   ├── avisos.ts                  # GET/POST/DELETE /sinb/avisos + listarMunicipios
│   ├── verificacion.ts            # pendientes/calcular/PUT + observadores/ranking
│   ├── recomendaciones.ts         # recomendacion-local + comentarios + categoria-recomendacion
│   ├── galeria.ts                 # /sinb/galeria/* + /sinb/indicador-natural/{id}/recomendaciones
│   ├── mapas.ts                   # /sinb/mapa/{comunidades,municipios,manzanos,pronosticos}/geojson
│   ├── ndvi.ts                    # /ndvi/* (resumen, alertas, series, evolución, escenas, heat, bbox)
│   ├── reportes.ts                # GET /sinb/reporte/pronosticos (único reporte del spec 1.4.0)
│   ├── shared.ts                  # /shared/{departamentos,provincias,municipios,comunidades}
│   └── usuarios.ts                # GET/PUT /usuarios/{id} (perfil)
├── components/
│   ├── layout/SinbLayout.vue      # shell (copia visual de AppLayout) + sidebar por rol
│   ├── filtros/SinbFiltrosGeo.vue # bloque .filtros-card geo (mismo diseño EDAN) + slot extra
│   └── common/
│       ├── SinbChartTools.vue     # export PNG (getDataURL) + CSV de lo visible (§1.8)
│       └── SinbPlaceholderView.vue# pieza de B4; SIN uso desde que todas las vistas son reales
├── stores/
│   ├── auth.ts                    # sinb_token/sinb_user, permisos, geo del usuario, asegurarCargado
│   └── catalogos.ts               # cascada Depto→Prov→Mun→Comunidad
├── types/index.ts                 # DTOs del openapi.v2.json
├── utils/
│   ├── roles.ts                   # 9 secciones, puedeEscribir/puedeValidar, getAlcanceGeo, rutaInicio
│   └── scope.ts                   # scopeParamsPorRol / mergeScopeParams (§1.11)
├── styles/sinb.css                # vars --sinb-* + clases .sinb-*, .filtros-card, badges
└── views/
    ├── LoginView.vue
    ├── PanelView.vue              # 3 tabs + botón "Registrar"
    ├── RegistroView.vue           # /sinb/registrar — "¿Qué desea reportar?" (4 opciones)
    ├── MapaView.vue               # 4 capas GeoJSON conmutables
    ├── PerfilView.vue             # GET/PUT /usuarios/{id} + alcance geográfico
    ├── predicciones/{ResumenView, EstacionalesView, EstacionalFormView,
    │                TemporalesView, TemporalesFormView,
    │                AvisosView, AvisoFormView, DigitalesView}.vue
    ├── validacion/{PendientesView, ObservadoresView}.vue
    ├── catalogos/{CadenaView, OtrosView}.vue
    ├── ndvi/NdviView.vue
    ├── recomendaciones/{RecomendacionesView, RecomendacionFormView,
    │                   RecomendacionDetalleView}.vue
    └── bioindicadores/{GaleriaView, FichaIndicadorView,
                        MapaBioindicadoresView}.vue
```

**No existe** (eliminado por el cambio de alcance, §1.12): `views/observaciones/`, `views/reportes/`, `api/observaciones.ts`, `services/sinbPdfHtml.ts`, `components/SinbPdfPreview.vue` (los dos últimos siguen **pendientes**, ver C14/C15).

**Archivos EXISTENTES a editar (únicos):**
1. `src/router/index.ts` → +1 línea: `router.addRoute(sinbRoutes)` (import de `../sinb/router`).
2. `src/views/LandingView.vue` → 4 puntos (navbar ~26, menú móvil ~43, hero ~53, footer ~103): reemplazar ternario por dos botones:
   - "Acceder EDAN-RIDA" → `to="/login"` (o `/sinagersat` si `rea_token`)
   - "Acceder SIN-B" → `to="/sinb/login"` (o `/sinb` si `sinb_token`)

---

## 4. Sidebar (9 secciones, orden fijo) y rutas

> Las 9 secciones son las claves de `utils/roles.ts` (`inicio`, `predicciones`, `validacion`, `catalogos`, `mapa`, `ndvi`, `recomendaciones`, `bioindicadores`, `configuracion`) y el orden del router. Por decisión 27 los catálogos **no tienen grupo colapsable propio**: su entrada vive dentro de **Configuración** y `/sinb/catalogos/otros` se alcanza desde el enlace "Otros catálogos" de la vista de Catálogos (y viceversa).

| # | Sección | Items → ruta | Rol mínimo |
|---|---------|--------------|------------|
| 1 | Inicio | Panel `/sinb/panel` (redirect de `/sinb`) · **Registrar `/sinb/registrar`** (decisión 29, solo rol 1/2) | todos |
| 2 | Predicciones (§1.5) | Resumen `/sinb/predicciones` · Largo plazo `/sinb/predicciones/estacionales` · Corto plazo `/sinb/predicciones/temporales` · Avisos 24-48 h `/sinb/predicciones/avisos` · Digitales `/sinb/predicciones/digitales` · **+ 3 altas (solo rol 1/2): `Nuevo aviso` · `Nuevo pron. corto` · `Nuevo pron. largo`** | todos; las 3 altas: 1/2 |
| 3 | Validación de predicciones (§1.7) | Pendientes `/sinb/validacion` (incluye la pestaña del reporte de pronósticos) · Índice observadores `/sinb/validacion/observadores` | municipal+ (1, 2, 4, 6, 8, 9) |
| 4 | Catálogos bioculturales | Cadena `/sinb/catalogos` (grupo → indicador → característica → comportamiento → significado) · Otros `/sinb/catalogos/otros` (zona, campo de pronóstico, escenario, categoría de recomendación) | todos (CRUD solo 1/2) |
| 5 | Mapa | Mapa general `/sinb/mapa` (comunidades · municipios · manzanos · pronósticos) | municipal+ |
| 6 | Satélite NDVI | Resumen y series `/sinb/ndvi` (resumen/alertas · serie y evolución por comunidad · escenas) | municipal+ |
| 7 | Recomendaciones (§1.9) | Lista `/sinb/recomendaciones` · Nueva `/sinb/recomendaciones/nueva` (solo 1/2) | municipal+ (1, 2, 4, 6, 8, 9) |
| 8 | Bioindicadores | Galería `/sinb/bioindicadores/galeria` (evidencias + buscadores §1.4) · Mapa de indicadores `/sinb/bioindicadores/mapa` | todos |
| 9 | Configuración | **Catálogos** `/sinb/catalogos` (entrada única, decisión 27) · Mi perfil `/sinb/perfil` | catálogos: todos (CRUD 1/2); perfil: todos |

Matriz rol (`utils/roles.ts`, refinable con `mis-permisos`):
- **1 (superadmin): SIEMPRE las 9 secciones** — acceso total garantizado.
- **2 (admin), 4/6/8 (UGR/municipal):** las 9 (captura + validación; alcance automático a su departamento/municipio).
- **3/5/7/9:** Inicio, Predicciones, Catálogos, Mapa, NDVI, Bioindicadores, Configuración — sin Validación ni Recomendaciones.
- **resto / sin rol:** Inicio, Predicciones, Catálogos, Bioindicadores, Configuración.
- Escrituras `/sinb/*` en backend: **solo id_rol 1/2** → las altas se **ocultan** (no solo deshabilitan): Registrar, las 3 altas de Predicciones y Nueva recomendación.

### 4.1 Revisión — cada ruta del sidebar DEBE tener contenido funcional (decisión 26)

> **Regla de aceptación:** ninguna ruta del sidebar puede quedar en placeholder al cerrar la Fase C.
> Auditoría hecha (router ↔ sidebar ↔ archivos): **20 ítems de menú → 20 rutas** y **27 rutas registradas** en `router.ts` (las 20 del menú + 7 hijas: `catalogos/otros`, `predicciones/{estacionales,temporales,avisos}/:id`, `recomendaciones/:id`, `recomendaciones/:id/editar`, `bioindicadores/indicador/:id`). **Todas resuelven a una vista existente y ninguna es placeholder** (C1-C12 completadas). Lo que falta es el **QA visual con sesión iniciada** (D2).

| # | Sección | Rutas | Vista | Contenido funcional requerido | Estado | Tarea |
|---|---------|-------|-------|------------------------------|--------|-------|
| 1 | Inicio | `/sinb/panel` | PanelView | KPIs reales (evidencias, recomendaciones, avisos, pronósticos) + ranking de observadores + 3 tabs (Resumen/Tendencias/Mapa) con ECharts y Leaflet, con `Promise.allSettled` y botón "Registrar" | funcional | C1 |
| 1 | Inicio | `/sinb/registrar` | RegistroView | Selector "¿Qué desea reportar?" con 4 tarjetas → los 4 formularios; redirige al panel si el rol no escribe | funcional | C16 |
| 2 | Predicciones | `/sinb/predicciones` | predicciones/ResumenView | KPIs de las 4 salidas + gráfica de cobertura con export PNG/CSV | funcional | C3 |
| 2 | Predicciones | `/sinb/predicciones/estacionales` (+`/nuevo`,`/:id`) | Estacionales* | Lista + form vertical con escenarios (`POST /{id}/escenario`) y observadores (§1.2) | funcional | C3 |
| 2 | Predicciones | `/sinb/predicciones/temporales` (+`/nuevo`,`/:id`) | Temporales* | Lista + form (`texto_observador` primero) → CRUD de corto plazo | funcional | C3 |
| 2 | Predicciones | `/sinb/predicciones/avisos` (+`/nuevo`,`/:id`) | Avisos* | Lista con filtro de vigencia + alta (`id_aviso_off`) + detalle solo lectura con eliminar | funcional | C4 |
| 2 | Predicciones | `/sinb/predicciones/digitales` | DigitalesView | Consulta Open-Meteo (diario + on-demand) con geo + gráfica exportable | funcional | C4 |
| 3 | Validación | `/sinb/validacion` | validacion/PendientesView | Pendientes → calcular → `PUT /verificacion/{id}` con calificación 0-100 + **pestaña "Reporte de pronósticos"** (`GET /sinb/reporte/pronosticos`) | funcional | C5 |
| 3 | Validación | `/sinb/validacion/observadores` | validacion/ObservadoresView | Ranking por posición y aportes (pronósticos, avisos, recomendaciones, evidencias) con filtros `rol`/`id_municipio`/`desde`/`hasta`/`limite` | funcional | C5 |
| 4 | Catálogos bioculturales | `/sinb/catalogos` | catalogos/CadenaView | Cadena de 5 niveles con drill-down + CRUD (rol 1/2) + enlace a "Otros catálogos" | funcional | C6 |
| 4 | Catálogos bioculturales | `/sinb/catalogos/otros` (hija) | catalogos/OtrosView | Zona geográfica · Campo de pronóstico · Escenario · Categoría de recomendación, con CRUD | funcional | C6 |
| 5 | Mapa | `/sinb/mapa` | MapaView | Leaflet: 4 capas GeoJSON conmutables (comunidades, municipios, manzanos, pronósticos) + leyenda con conteo/error + "Limpiar capas" | funcional | C7 |
| 6 | Satélite NDVI | `/sinb/ndvi` | ndvi/NdviView | Resumen/alertas + serie y evolución por comunidad (ECharts + export) + escenas | funcional | C8 |
| 7 | Recomendaciones | `/sinb/recomendaciones` (+`/nueva`,`/:id/editar`,`/:id`) | recomendaciones/* | Lista con foto del bioindicador, filtros de categoría/indicador/territorio, alta/edición/borrado y detalle con comentarios | funcional | C9 |
| 8 | Bioindicadores | `/sinb/bioindicadores/galeria` | bioindicadores/GaleriaView | Evidencias con buscador + facetas (grupo, indicador, formato, GPS, fechas) + indicators destacados + ficha 1:N | funcional | C10 |
| 8 | Bioindicadores | `/sinb/bioindicadores/mapa` | bioindicadores/MapaBioindicadoresView | Leaflet: evidencias con GPS + contexto comunidades/municipios + panel lateral | funcional | C10 |
| 8 | Bioindicadores | `/sinb/bioindicadores/indicador/:id` (hija) | bioindicadores/FichaIndicadorView | Ficha con galería 1:N + pestaña "Recomendaciones" del indicador + "Ver en mapa" | funcional | C10 |
| 9 | Configuración | `/sinb/perfil` | PerfilView | `GET/PUT /usuarios/{id}` + alcance geográfico visible | funcional | C12 |

- **QA explícito (D2):** navegar las 20 rutas del menú (más las 7 hijas y los enlaces internos, p.ej. "Otros catálogos") y verificar que MUESTRA DATOS REALES, que los filtros geo responden al rol, que cada `/:id` abre desde su lista y que `/sinb/registrar` llega a los 4 formularios.

---

## 5. Endpoints v2 del grupo SIN-B que consume el código (spec 1.4.0)

Lista real extraída de `src/sinb/api/*.ts` (base `https://api.climbat.net/api/v2`):

| Área | Endpoints (archivo) |
|---|---|
| Auth (`auth.ts`) | `POST /auth/login` · `GET /auth/mis-permisos` |
| Catálogos ×9 (`catalogos.ts`, `crud.ts`) | `GET/POST /sinb/{grupo, indicador-natural, caracteristica, comportamiento, significado, zona-geografica, campo-pronostico, escenario, categoria-recomendacion}` · `PUT/DELETE /sinb/{...}/{id}` — **GET por id solo existe en `grupo` e `indicador-natural`**; en los demás la edición se precarga desde la fila |
| Pronósticos largo (`pronosticos.ts`) | `GET/POST /sinb/pronostico-largo` · `GET/PUT/DELETE /sinb/pronostico-largo/{id}` · `POST /sinb/pronostico-largo/{id}/escenario` (query `id_escenario`, `probabilidad`) · `DELETE /sinb/pronostico-largo/{id}/escenario/{id_escenario}` |
| Pronósticos corto (`pronosticos.ts`) | `GET/POST /sinb/pronostico-corto` · `GET/PUT/DELETE /sinb/pronostico-corto/{id}` |
| Observadores del pronóstico (`pronosticos.ts`) | `POST /sinb/pronostico/{id}/observadores` · `DELETE /sinb/pronostico/{id}/observador/{id_usuario}?tipo_pronostico=` |
| Digitales Open-Meteo (`pronosticos.ts`) | `GET /sinb/pronostico-digital/diario` · `GET /sinb/pronostico-digital/diario/{id_municipio}` · `GET /sinb/pronostico-digital/consultar` |
| Avisos (`avisos.ts`) | `GET /sinb/avisos` (`skip`, `limit`, `id_municipio`, `codigo_comunidad`, `vigente`) · `POST /sinb/avisos` · `DELETE /sinb/avisos/{id}` — **sin PUT** |
| Verificación (`verificacion.ts`) | `GET /sinb/verificacion/pendientes` · `POST /sinb/verificacion/calcular` (body `{tipo, id_pronostico}`) · `PUT /sinb/verificacion/{id_pronostico}` (query `tipo`, `estado`, `observacion`, `calificacion`) |
| Ranking de observadores (`verificacion.ts`) | `GET /sinb/observadores/ranking` (`rol`, `id_municipio`, `desde`, `hasta`, `limite`) |
| Recomendaciones (`recomendaciones.ts`) | `GET/POST /sinb/recomendacion-local` · `GET/PUT/DELETE /sinb/recomendacion-local/{id}` · `GET/POST /sinb/recomendacion-local/{id}/comentarios` (POST con query `texto`) · `GET /sinb/indicador-natural/{id}/recomendaciones` |
| Categorías de recomendación (`recomendaciones.ts`, `catalogos.ts`) | `GET/POST /sinb/categoria-recomendacion` · `PUT/DELETE /sinb/categoria-recomendacion/{id}` — **sin GET por id** |
| Mapas GeoJSON (`mapas.ts`) | `GET /sinb/mapa/comunidades/geojson` · `GET /sinb/mapa/municipios/geojson` · `GET /sinb/mapa/manzanos/geojson` · `GET /sinb/mapa/pronosticos/geojson` |
| Galería / bioindicadores (`galeria.ts`) | `GET /sinb/galeria/evidencias` (`id_indicador_natural`, `id_grupo`, `id_municipio`, `codigo_comunidad`, `id_usuario_subio`, `formato`, `fecha_desde`, `fecha_hasta`, `con_gps`, `skip`, `limit`) · `GET /sinb/galeria/indicadores-destacados` · `GET /sinb/galeria/indicator/{id_indicador}` · `GET /sinb/galeria/municipio/{id_municipio}` |
| Reportes (`reportes.ts`) | `GET /sinb/reporte/pronosticos` (**único** del spec 1.4.0; se muestra en la pestaña de Validación) |
| NDVI (`ndvi.ts`) | `GET /ndvi/estadisticas/resumen` · `GET /ndvi/alertas` · `GET /ndvi/comunidad` · `GET /ndvi/comunidad/{codigo_comunidad}/serie` · `GET /ndvi/comunidad/{codigo_comunidad}/evolucion` · `GET /ndvi/escenas` · `GET /ndvi/procesamiento/log` · `GET /ndvi/geojson/mapa-calor` · `GET /ndvi/geojson/bbox` |
| Territorio (shared) (`shared.ts`, `avisos.ts`) | `GET /shared/{departamentos, provincias, municipios, comunidades}` (+ `GET /shared/comunidades/{codigo_ine}`) |
| Perfil y usuarios (`usuarios.ts`, `EstacionalFormView.vue`) | `GET/PUT /usuarios/{id}` · `GET /usuarios/` (selector de observadores del pronóstico de largo plazo) |

**Endpoints del spec SIN-B que la capa API todavía no envuelve** (disponibles si hacen falta): `GET /sinb/pronostico-digital/hourly/{lat}/{lon}` · `POST /sinb/pronostico-digital/actualizar-municipio/{id_municipio}` · `GET/POST /sinb/observador-indice` · `POST /ndvi/ingestar`.

**Convenciones backend:** envolvente `{success, message, data, total}`; errores FastAPI `{detail:[{loc,msg}]}` (422); paginación `skip`/`limit`; **varios GET SIN-B declaran schema `{}`** → `env.ts` acepta envolvente|array|objeto y las vistas acceden a los campos de forma tolerante; **sin refresh token** → expiración = re-login.

**Panel (6 piezas):** KPIs (`GET /sinb/galeria/evidencias` · `/sinb/recomendacion-local` · `/sinb/avisos` · `/sinb/pronostico-{largo,corto}` con `limit: 1` para leer el total del envelope) · ranking de observadores (`/sinb/observadores/ranking?limite=8`) · serie de evidencias por mes (agregado en cliente, rango acotado) · tendencia NDVI (`/ndvi/estadisticas/resumen`, `/ndvi/comunidad/{cod}/serie`, `/ndvi/comunidad/{cod}/evolucion`) · mapa resumen (comunidades + manzanos + pronósticos GeoJSON). Tabs estilo `DashboardEdanView`: **Resumen | Tendencias | Mapa**.

---

## 6. Tareas (estado de ejecución)

> Formato: `[x]` completada · `[~]` parcial · `[ ]` pendiente · `[x] (cancelada)`cancelada por cambio de alcance. **Actualizar este bloque en cada sesión.**

### Fase A — Fundamentos
- [x] A1. `api/client.ts` + `env.ts` (axios propio, interceptor 401 → `/sinb/login`, `sinbDownloadUrl`, `SINB_STORAGE_TOKEN`/`SINB_STORAGE_USER`)
- [x] A2. `api/auth.ts` + `stores/auth.ts` (login v2, envolvente `data.access_token`, claves `sinb_token`/`sinb_user`)
- [x] A3. `types/index.ts` + `utils/roles.ts` (9 secciones; **rol 1 = siempre todas**; `getAlcanceGeo` espejo de EDAN)
- [x] A4. `styles/sinb.css` (vars §2 + clases `.sinb-*`, `.filtros-card`, badges sobre `global.css`)
- [x] A5. `router.ts` (27 rutas + guard: sin `sinb_token` → `/sinb/login`) + 1 línea en `src/router/index.ts`
- [x] A6. **Filtros geográficos por rol en cada ruta** (§1.11): `api/shared.ts` + `stores/catalogos.ts` (cascada `/shared/*`) + `utils/scope.ts` (`scopeParamsPorRol`/`mergeScopeParams`) + geo en `stores/auth.ts` + `components/filtros/SinbFiltrosGeo.vue` (prop `soloContenido` de la decisión 28)
- [x] A7. **Capa API del módulo**: `crud.ts`, `avisos.ts`, `catalogos.ts`, `pronosticos.ts`, `galeria.ts`, `mapas.ts`, `ndvi.ts`, `recomendaciones.ts`, `reportes.ts`, `shared.ts`, `usuarios.ts`, `verificacion.ts` — sincronizada con el spec **1.4.0**

### Fase B — Puerta de entrada y shell
- [x] B1. `views/LoginView.vue` (textos "Sistema de Información Biocultural — SIN-B", verde `--sinb`)
- [x] B2. `components/layout/SinbLayout.vue` (sidebar por rol con las 9 secciones, catálogos como entrada única en Configuración, content-header con migas, topbar móvil, logout)
- [x] B3. Portada dual en `src/views/LandingView.vue` (4 puntos de §3)
- [x] B4. Vistas placeholder de todas las secciones (B4) — **hoy ninguna vista usa `SinbPlaceholderView`**: las 24 vistas son reales
- [x] B5. **Cada vista incluye `SinbFiltrosGeo`** (§1.11) con los filtros de contenido de su ruta, o la omite por tipo B/C

### Fase C — Contenido
- [x] C0. **Sincronía OpenAPI (spec 1.4.0):** renombres `aviso → avisos`, `pronostico-temporal → pronostico-corto`, `pronostico-estacional → pronostico-largo`; campos `id_usuario_emite/elabora → id_usuario_subio` (Aviso · Largo) y `valor_esperado → texto_observador` (Corto, **primero** en el formulario); ids offline reutilizando `src/utils/offlineId.ts` (`id_aviso_off`, `id_pt_off`, `id_pe_off`, `id_rec_off`: **se generan UNA sola vez al crear**, nunca al editar ni en reintentos). `npm run build` ✓
- [~] C1. Panel `/sinb/panel` (3 tabs: KPIs + ranking · serie de evidencias + NDVI · mapa resumen): `Promise.allSettled` (un endpoint caído no tumba el panel), contenedores ECharts siempre presentes, botón "Registrar", alcance por rol. **Funcional; falta QA visual con sesión iniciada.**
- [x] C2. ~~Observaciones (lista + detalle + asistente de 7 pasos)~~ — **CANCELADA** por el cambio de alcance (decisión 30): el spec 1.4.0 eliminó `/sinb/observacion`, su mapa y su capa; el registro de campo es la evidencia fotográfica. No se conserva código ni ruta de este bloque.
- [x] C3. **Predicciones** §1.5: **Resumen** (KPIs de 4 salidas + gráfica de cobertura con export PNG/CSV) + **Estacionales** (lista + form vertical con escenarios anidados y observadores §1.2) + **Temporales** (lista + form con `texto_observador` primero y confianza)
- [x] C4. **Avisos** (lista con filtro vigente/no vigente + alta con `id_aviso_off` e `id_usuario_subio` + detalle solo lectura con eliminar, ya que no hay PUT) + **Digitales** (listado por territorio + consulta on-demand por lat/lon + gráfica con export)
- [x] C5. **Validación** §1.7: pendientes → calcular → `PUT /verificacion/{id}` con calificación 0-100 y estados mapeados a color/texto + **pestaña "Reporte de pronósticos"** con `GET /sinb/reporte/pronosticos` + **Ranking de observadores** (`GET /sinb/observadores/ranking`, filtros `rol`/`id_municipio`/`desde`/`hasta`/`limite`, acceso defensivo a las claves de conteo, paginación local)
- [x] C6. **Catálogos**: `catalogos/CadenaView.vue` con la cadena de 5 niveles (grupo → indicador → característica → comportamiento → significado) y drill-down + CRUD; `catalogos/OtrosView.vue` con zona geográfica, campo de pronóstico, escenario y **categoría de recomendación** (`sinDetalle: true`, se precarga desde la fila) + CRUD
- [x] C7. **Mapa** `MapaView.vue`: Leaflet con 4 capas conmutables (comunidades, municipios, manzanos, pronósticos), leyenda con conteo/estado/error, "Limpiar capas" y reintento por capa
- [x] C8. **NDVI** `ndvi/NdviView.vue`: resumen + alertas por territorio, selector de comunidad con serie y evolución (ECharts + export PNG/CSV) y escenas
- [x] C9. **Recomendaciones** §1.9: lista con miniatura de la foto del bioindicador y filtros de categoría/indicador/territorio; alta/edición vertical que elige bioindicador y muestra sus fotos de referencia; detalle con participantes, foto y **hilo de comentarios**; borrado. Catálogo `categoria-recomendacion` en "Otros catálogos"
- [x] C10. **Bioindicadores**: `GaleriaView.vue` (evidencias con buscador, facetas geo/grupo/indicador/formato/GPS/fechas, indicadores destacados y ficha 1:N), `MapaBioindicadoresView.vue` (marcadores solo con GPS + contexto comunidades/municipios + panel lateral) y `FichaIndicadorView.vue` (galería 1:N + "Recomendaciones" del indicador + "Ver en mapa")
- [x] C11. ~~Reportes enriquecidos (3 descargas + preview con gráfica/filtros/tabla/export)~~ — **CANCELADA** por el cambio de alcance (decisiones 17/31): no hay sección Reportes; el reporte de pronósticos vive en la pestaña de Validación (C5)
- [x] C12. **Perfil** `PerfilView.vue`: `GET/PUT /usuarios/{id}` (datos personales y geografía) + alcance geográfico visible
- [~] C13. **Auditoría de gráficas interactivas** §1.8: `tooltip` en las 4 gráficas y `legend` en Resumen/Digitales/NDVI; export PNG+CSV con `SinbChartTools` en Resumen, Digitales y NDVI. **Pendiente:** `SinbChartTools` en las 3 gráficas del Panel y `dataZoom`/brush en las series largas
- [ ] C14. **Motor de reportes PDF** §1.10: `services/sinbPdfHtml.ts` (generadores HTML: pronóstico largo/corto, aviso, recomendación, validación) + `components/SinbPdfPreview.vue` (modal iframe + html2pdf, escuchando `sinb-pdf-estacional` / `sinb-pdf-temporal`)
- [~] C15. **Botones "Exportar PDF"**: emitidos en `EstacionalFormView.vue` y `TemporalesFormView.vue` (dispatch `sinb-pdf-*`), **pero sin listener ni generación real** hasta C14; faltan en aviso, recomendación y validación
- [x] C16. **Puerta de entrada del alta (decisión 29 + 30):** `views/RegistroView.vue` en **`/sinb/registrar`** con el selector "¿Qué desea reportar?" y sus 4 opciones (Aviso 24-48 h · Pronóstico de corto plazo · Pronóstico de largo plazo · **Recomendación con evidencia**), visible en el sidebar bajo **Inicio** (solo `puedeEscribir`) y como botón en el Panel; los 3 formularios predictivos mantienen su acceso directo en Predicciones

### Fase D — Verificación
- [x] D1. `npm run build` (`vue-tsc -b && vite build`) sin errores — verificado, `✓ built`
- [ ] D2. QA manual con `npm run dev`: portada dual · login SIN-B · ambas sesiones sin pisarse · 401 SIN-B no cierra EDAN · menú por rol · altas solo rol 1/2 · las 20 rutas de §4.1 con datos reales · `/sinb/registrar` → 4 formularios

---

## 7. Estado actual

- **Sesiones previas:** exploración completa (app Vue 3, `propuesta/`, OpenAPI v2, `web-referencia-SINB`, `Paleta.md`) + decisiones cerradas (§1, **ahora 31 decisiones**, las 30 y 31 del cambio de alcance al spec 1.4.0).
- **Completado:** A1-A7 (fundamentos + **capa API** sincronizada con 1.4.0) · B1-B5 (login, shell con sidebar por rol, portada dual, filtros por tipo de ruta) · **C0 sincronía OpenAPI 1.4.0** · **C1 Panel funcional** · C3 Predicciones · C4 Avisos + Digitales · C5 Validación (incluye el reporte de pronósticos y el ranking de observadores) · C6 Catálogos (cadena + otros, con `categoria-recomendacion`) · C7 Mapa · C8 NDVI · C9 Recomendaciones con enfoque fotográfico · C10 Bioindicadores (galería de evidencias, mapa, ficha) · C12 Perfil · C16 `/sinb/registrar` · **D1 build sin errores**.
- **Cancelado por el cambio de alcance:** C2 (módulo de observaciones) y C11 (Reportes enriquecidos) — ver decisiones 30 y 31.
- **Parcial:** C1 (QA visual), C13 (export en Panel, `dataZoom`/brush), C15 (botones sin destino PDF).
- **Pendiente:** C14 (motor PDF) y D2 (QA con sesión autenticada).
- **Reglas activas:** nombre **SIN-B** en todo texto (decisión 24) · paleta SIN-B y **fondo casi blanco `#FCFDFC`** (decisión 25) · **ninguna ruta del sidebar en placeholder** (decisión 26) · **entrada única de Catálogos en Configuración** (decisión 27) · **geo solo donde el endpoint lo acepta** (decisión 28) · **`/sinb/registrar` antes de cualquier formulario** (decisiones 29/30) · **recomendación con foto, sin carga de imágenes** (decisión 31) · **ids `*_off` se generan UNA sola vez al crear** (nunca en edición ni reintentos).
- **Build:** `npm run build` = `vue-tsc -b && vite build` → **verde** (verificado en esta sesión, `✓ built`).

## 8. Riesgos conocidos

1. **Varios GET SIN-B devuelven schema `{}`** en el spec (`/sinb/observadores/ranking`, `/sinb/reporte/pronosticos`, `/sinb/galeria/evidencias`, `/sinb/categoria-recomendacion`) → normalización defensiva obligatoria (`env.ts` + accesos tolerantes a las claves en Panel, Observadores, Pendientes y Catálogos).
2. **El backend ya no expone `GET /sinb/categoria-recomendacion/{id}`** (y tampoco en `caracteristica`, `comportamiento`, `significado`, `zona-geografica`, `campo-pronostico`, `escenario`) → la edición se **precarga desde la fila** de la tabla (`sinDetalle` en `OtrosView`, precarga + refresco opcional en `CadenaView`); si la fila quedó desactualizada, el PUT parte de datos viejos.
3. **QA visual pendiente con sesión autenticada**: sin token no se puede validar el alcance por rol, el filtrado geográfico real ni el render de datos; todo el contenido está verificado solo por build y lectura de código.
4. Sin refresh token v2 → expiración = re-login (igual que EDAN).
5. Escrituras `/sinb/*` restringidas a rol 1/2 → altas ocultas por rol; un rol sin escritura ve el sistema en solo lectura.
6. Comentarios de recomendación: el `texto` va como **query param** (obligatorio en el POST) y el GET no lo declara en el spec → puede ser ignorado o rechazado.
7. Avisos sin `PUT` → el detalle es solo lectura + eliminar; cualquier corrección obliga a borrar y recrear.
8. Evidencias sin coordenadas: el mapa de bioindicadores no puede plotearlas y **no estima posiciones**; muestra contexto territorial (puede leerse como "faltan datos" si no se explica el badge).
9. Serie de evidencias agregada en cliente → rangos de fecha acotados para no traer la galería completa.
10. El ranking y el reporte se construyen recorriendo objetos de forma desconocida → pueden aparecer bloques genéricos si el backend cambia la forma de la respuesta.