# PLAN — Adaptación web EDAN a API v2 (`api.climbat.net`, OpenAPI v1.4.0, 321 paths)

> Ejecución **ruta por ruta**. Cada ruta se implementa, se verifica con `npm run build`
> y se marca como avanzada en la columna de estado. Fecha de inicio: 2026-10-20.

## 0. Estado general

| # | Ruta | Vista | Estado |
|---|---|---|---|
| 1 | `/sinagersat/edanlocal/historial` | `ReportesHistorialView.vue` + `stores/reportes.ts` | **Hecho** (build ✅ 2026-10-20) |
| 2 | `/sinagersat/edanlocal/mapa` | `MapaView.vue` | **Hecho** (build ✅ 2026-10-20) |
| 3 | `/sinagersat/edanlocal/graficos` | `DashboardEdanView.vue` + `stores/dashboardEdan.ts` + `components/dashboard-edan/*` | **Hecho** (build ✅ 2026-10-21; ajuste rol 7 → municipal §7.2) |
| 4 | `/sinagersat/edanlocal/galeria` | `EdanGaleriaView.vue` | **Hecho** (build ✅ 2026-10-21) |
| 5 | Limpieza global (fallback v1, `id_local`/`id_seccion`, tope 2000) + build final | — | Pendiente |

## 1. APIs disponibles (v1.4.0 — ya implementadas en backend)

| Endpoint | Uso en la web |
|---|---|
| `GET /edan/localidades/filtrar` | **Fuente única de documentos** de localidad (cabecera + 22 flags + secciones activas). Filtros AND: geografía, `id_usuario`, `id_tipo_evento`, `solo_huerfanas`, `fecha_llenado_*`, **`fecha_evento_*` (nuevo)**. `skip/limit(≤1000)/todos`. Alcance: 6/7 → TODO su municipio, 8 municipio, 5/9 depto, 1-4 nacional. |
| `GET /edan/formularios/estados` | Listado ligero `data={items,resumen,total}` con 9 `grup_*` y `tiene_cambios` (no usado por estas 4 vistas hoy). |
| `GET /edan/formularios` | Documentos completos (igual que filtrar pero con `fotos[]` y 7=propios). Reserva. |
| `GET /edan/fotografias` | **Galería sin N+1**: metadata + `url_descarga`, `total` real, `skip/limit(≤1000)`, filtros `id_edan_localidad`, `id_municipio`, `id_usuario`, `tipo_entidad`, `fecha_creacion_*`, `fecha_modificacion_*`. Alcance backend abierto (solo token): **el cliente aplica el alcance con los filtros**. |
| `GET /edan/fotografias/{uuid}/descargar` | Binario por uuid (respeta scope). Reemplaza a `/upload/descargar/{path}` y al fallback v1. |
| `GET /edan/resumen/formularios/contadores` | Tarjetas del dashboard (totales + `por_estado/grupo/tipo_evento/departamento/municipio` con `{label,value,color,porcentaje}`). **Sin scope por rol** → la web SIEMPRE envía el alcance. |
| `GET /edan/resumen/formularios/graficas` | Gráficas del dashboard (`incluir`, `granularidad`, `rellenar_vacios`, `nivel`, `top`, `tabla_registros` paginado). Ídem alcance. |

## 1.5 Mapa ruta → API → cómo se llama (parámetros exactos)

### Ruta 1 — `/sinagersat/edanlocal/historial` (ReportesHistorialView + stores/reportes)

| Llamada | API | Parámetros enviados | Alcance | Paginación |
|---|---|---|---|---|
| Carga principal de reportes | `GET /edan/localidades/filtrar` | `skip`, `limit` (25/50/100), `fecha_evento_desde`, `fecha_evento_hasta` (default: 1 enero año actual → hoy), `id_tipo_evento?`, `id_estado?` (chip), `id_municipio?` (si el usuario lo cambia), + alcance | 1-4: nada · 5/9: `id_departamento` · 6/8: `id_municipio` · **7: `id_usuario`** | Server-side: `{items,total}` → controles "Mostrando X–Y de Z" |
| Borrar reporte | `DELETE /edan/localidades/{id_edan_localidad}` | id en la ruta | Server (403 si ajeno) | — |
| Miniaturas/fotos en chips | `GET /edan/fotografias/{uuid}/descargar` (o `url_descarga`) | uuid de la foto | Server | — |
| Catálogos (tipo evento, estados, municipios…) | `GET /edan/tipo-evento`, `/edan/localidades-estado`, `/shared/municipios`… | `skip/limit/todos` | Lectura abierta | Sin paginación UI (catálogos) |

### Ruta 2 — `/sinagersat/edanlocal/mapa` (MapaView)

| Llamada | API | Parámetros enviados | Alcance | Paginación |
|---|---|---|---|---|
| Localidades del mapa | `GET /edan/localidades/filtrar` | `skip`, `limit` (1000), `fecha_evento_desde/hasta` (default: 1 enero año actual → hoy), filtros del chip de fecha, geografía del usuario | 1-4: nada · 5/9: depto · **6/7/8: `id_municipio`** (rol 7 ve TODO su municipio; **sin** `id_usuario`) | Páginas de 1000; "cargar más" si `total > skip+items` |
| Fotos de los marcadores | `GET /edan/fotografias/{uuid}/descargar` | uuid (desde `fotos[]` del documento o de `url_descarga`) | Server | Cola de 6 + caché Map |
| Contorno del municipio | `GET /shared/municipios/{id}/geojson` | id municipio | Lectura abierta | — |

### Ruta 3 — `/sinagersat/edanlocal/graficos` (DashboardEdanView + tabs + stores/dashboardEdan)

| Llamada | API | Parámetros enviados | Alcance | Paginación |
|---|---|---|---|---|
| Tarjetas KPI (totales reales) | `GET /edan/resumen/formularios/contadores` | filtros AND: geografía UI, `id_tipo_evento`, `id_edan_localidad_estado?` (nombre del server; la UI manda `id_estado` y el store lo renombra), `fecha_evento_desde/hasta` (default: 1 enero año actual → hoy, `YYYY-MM-DD` puro), `nivel` (nacional/departamental/municipal por rol), `granularidad=mes`, `rellenar_vacios=true`, `top=15` | **La web envía siempre**: 1-4: nada · 5/9: `id_departamento` · 6/8: municipio+provincia+depto · **7: municipio+provincia+depto (desde 2026-10-21)** | — (un solo JSON) |
| Gráficas (tabs Resumen/Impactos) | `GET /edan/resumen/formularios/graficas` | mismos filtros AND + fechas; **sin `incluir`** → trae TODO el catálogo disponible (49 con filtros de fecha; 65 sin filtros); backfill por píldora con `incluir=<ids>` solo si falta alguna | Ídem contadores (siempre enviado) | — |
| Tab Datos / tabla de ítems / export | `GET /edan/localidades/filtrar` (lazy) | `skip`, `limit=1000`, mismos filtros AND + alcance + `id_estado` + fechas (todo al server; docs solo si el tab/export los necesita) | Ídem (rol 7 → municipio desde 2026-10-21; antes `id_usuario`) | Una página de 1000 (total real ≤ 133); banner "X de Y" ← `contadores.totales.total` |
| Fallback si los resumen fallan | `GET /edan/localidades/filtrar` (limit 1000) | como hoy | Como hoy | Sin cambio (agregación client-side, `usandoFallback`) |

### Ruta 4 — `/sinagersat/edanlocal/galeria` (EdanGaleriaView)

| Llamada | API | Parámetros enviados | Alcance | Paginación |
|---|---|---|---|---|
| Listado de fotos | `GET /edan/fotografias` | `skip`, `limit` (24/48, selector en UI), `fecha_creacion_desde/hasta` (default: 1 enero año actual → hoy), alcance | Backend: solo token; **el cliente envía**: 1-4: nada · 5/9: nada (el endpoint **NO** acepta `id_departamento`) + defensa client-side · 6/8: `id_municipio` · **7: `id_usuario`** | Server-side: "Cargar más" acumulativo con `total` real |
| Catálogo de localidades (nombres + defensa) | `GET /edan/formularios` | `skip=0`, `limit=1000`, alcance (`alcanceResumen()`) — sin filtros UI ni fechas | Server-scoped por rol (misma familia que gráficos) | Una página de 1000 |
| Miniatura y lightbox | `GET /edan/fotografias/{uuid}/descargar` (o `url_descarga`) | uuid | Server | Caché Map + cola de 6 (`descargarFotoBlob`) |
| Enlace "Ver reporte" | (interno) Historial con query `id_edan_localidad` | — | — | — |

## 2. Reglas de alcance (no romper el comportamiento actual "solo sus datos")

| Rol | Historial | Mapa | Gráficos | Galería |
|---|---|---|---|---|
| 1-4 (nacional) | sin filtros | sin filtros | sin filtros | sin filtros |
| 5/9 (departamento) | server depto | server depto | enviar `id_departamento` | **nada al server** (el endpoint no acepta `id_departamento`) + defensa client-side con catálogo server-scopado |
| 8 (municipio) | server municipio | server municipio | enviar `id_municipio` | enviar `id_municipio` |
| 6 (UGR municipio) | server municipio | server municipio | enviar `id_municipio` | enviar `id_municipio` |
| 7 (Responsable local) | **enviar `id_usuario`** (solo suyos) | server municipio (TODO su municipio) | **enviar municipio** (`id_municipio`+provincia+depto; antes `id_usuario`) — decisión 2026-10-21 | **enviar `id_usuario`** |

- El server ya aplica alcance en `filtrar`/`formularios`; el cliente **nunca puede ampliarlo**
  (`mergeScopeParams` conserva el alcance si el filtro viene vacío).
- Los 4 endpoints de resumen y el listado de fotos NO tienen scope server-side: la web
  manda siempre el alcance (`alcanceResumen()`).
- **Alcance del rol 7 por ruta** (decisión 2026-10-21): en **gráficos** el rol 7 ve
  TODO su municipio (mismo criterio que el mapa y que el scope server de
  `formularios`, que ya le devuelve las 38 localidades municipales e ignora
  `id_usuario`); en **historial y galería** sigue viendo solo lo suyo
  (`id_usuario` + barrera client fail-closed). Motivo: antes los KPIs del rol 7
  sumaban solo sus 5 formularios mientras el Tab Datos (server-scoped) mostraba
  38 — inconsistente.

## 3. Filtros de fechas (última gestión)

- Al abrir cualquier vista con filtro de fechas, el rango por defecto (visible
  y pre-marcado en los inputs Desde/Hasta) es **`desde` = 1 de enero del año
  actual, `hasta` = hoy**. Ej. hoy 2026-10-20: `2026-01-01` → `2026-10-20`.
  Helper: `rangoUltimoAnio()` en `src/utils/fechas.ts`. "Limpiar" vuelve a
  este default. Cambiar un input dispara refetch (`@change`).
- Se envían al server como `fecha_evento_desde/hasta` (historial/mapa),
  inclusivos.
- **Formato obligatorio: `YYYY-MM-DD` puro** (`format: date` en el OpenAPI).
  Enviar hora (`T00:00:00`/`T23:59:59`) devuelve **422** (verificado en vivo
  2026-10-20; también variantes con espacio/fracción).

### Pruebas en vivo contra `api.climbat.net` (2026-10-20, token rol 7)

| Prueba | Resultado |
|---|---|
| `desde=hasta=2026-09-16` | total=2 → **el día final SÍ se incluye** (inclusivo) |
| `hasta=2026-09-16` solo | 24 → incluye registros del 16 |
| `2026-09-16..2026-09-17` | 2 → respeta el rango |
| `hasta=...T23:59:59` (y variantes) | **422** → no enviar hora |
| Registros con `fecha_evento = NULL` | quedan fuera ante cualquier filtro de fechas (SQL NULL) |

### Bug de zona horaria "día antes" (cliente) — corregido 2026-10-20

- `new Date('2026-09-15')` (date-only) se parsea en **UTC** → en Bolivia
  (UTC-4) renderiza **"14 sept 2026"**. Afectaba: `formatDate` de historial
  y mapa (tarjetas/popup/sheet), **etiquetas de los chips horizontales** y
  `matchRangoFecha` del mapa (con "Desde = día X" ocultaba en el mapa los
  registros del día X aunque el server los traía).
- Solución: `parseFechaLocal()` en `src/utils/fechas.ts` (date-only →
  medianoche **local**; con hora → hora local). Usado en: `formatDate`
  (historial + mapa), etiqueta de chips y `matchRangoFecha` (fe/desde/hasta
  todos en hora local, hasta = 23:59:59.999 local).

## 4. Módulos nuevos compartidos

| Módulo | Contenido |
|---|---|
| `src/utils/edanGrupos.ts` (ya existe; en otros docs aparece como `edanFlags.ts`) | `GRUPOS[9]` (`grup_*` ↔ etiqueta ↔ secciones) y secciones por grupo. Fuente única (espejo MAPA §4.6). |
| `src/utils/fechas.ts` | `rangoUltimoAnio()` (default 1 enero año actual → hoy), `aFechaISO()`, `parseFechaLocal()`; fechas al server en `YYYY-MM-DD` puro (`format: date`). |
| `src/utils/scope.ts` | `alcanceResumen()` (siempre envía el alcance para resumen/fotos) — **creado 2026-10-21**. |
| `src/api/resumenEdan.ts` | `contadoresFormularios()`, `graficasFormularios()` con normalizadores defensivos — **creado 2026-10-21**. |
| `src/utils/graficasServer.ts` | `opcionGraficaServer()` (ECharts genérico por `tipo`), `esAnchaGrafica()`, `COLORES_GRAFICAS` — **creado 2026-10-21** (compartido por TabResumen/TabImpactos). |
| `src/api/fotosEdan.ts` | `listarFotos(params)` (items+total), `descargarFoto(uuid)` → blob con caché `Map<uuid,objectURL>` y cola de 6 peticiones. |
| `src/api/edanLocalidades.ts` | Nuevo `getFiltradasServer({params, skip, limit})` → `{items, total}` (una sola llamada, sin bucle ni tope 2000). |

## 5. Ruta 1 — `/sinagersat/edanlocal/historial` (ReportesHistorialView)

**Objetivo:** paginación server-side real, filtros de fecha enviados al servidor con
default "última gestión", alcance "solo sus datos" intacto.

| Paso | Detalle |
|---|---|
| 1.1 Fuente | Sigue siendo `GET /edan/localidades/filtrar` (ahora con `fecha_evento_*`); añadir `getFiltradasServer()` con `{items,total}`. |
| 1.2 Paginación | Estado `pagina`/`porPagina` (25/50/100) + `total` del envelope; botones Anterior/Siguiente y "Mostrando X–Y de Z". Sin tope 2000. |
| 1.3 Fechas | Inputs Desde/Hasta con default **1 enero año actual → hoy** (visible y pre-marcado) → `fecha_evento_desde/hasta` al servidor (no más filtrado client-side de fechas); "Limpiar" vuelve al default. |
| 1.4 Alcance | `mergeScopeParams` + para rol 7 enviar `id_usuario=<auth.userId>` **y** defensa client-side (fail-closed): la vista oculta todo documento cuyo `id_usuario` no coincida con el usuario logueado (`soloSusDatos()`), de modo que el rol 7 nunca ve datos ajenos aunque el server ignore el filtro. Subtítulo "Sus reportes EDAN (solo sus datos)". |
| 1.5 Fotos | Chips/miniaturas por `downloadUrl(ruta, 2)` con caché de `fotosEdan.ts`; sin fallback v1. |
| 1.6 Borrado | Se mantiene `DELETE /edan/localidades/{id}`; tras borrar, refetch de la página actual. |

**Verificación:** `npm run build`; prueba manual con rol 7 (solo sus reportes), rol 8 (municipio) y rol 1 (nacional).

## 6. Ruta 2 — `/sinagersat/edanlocal/mapa` (MapaView) — EJECUTADA

- **Loader propio** (`loadLocalidadesMapa` en `stores/reportes.ts`): páginas de
  1000 (`limit` máx de la API) con `total` del envelope y **"Cargar más"**
  (`cargarMasMapa()`, sin tope duro); barra "Mostrando N de Z localidades".
  Se arregló la regresión de la Ruta 1 (el mapa usaba el loader paginado de 25
  del historial).
- Fuente: `GET /edan/localidades/filtrar` con `fecha_evento_*` (default 1 enero
  año actual → hoy, visible y pre-marcado; "Limpiar" lo restaura) e
  `id_tipo_evento` (el select ahora refetch + filtro client defensa).
- Alcance: igual que servidor — 1-4 nacional · 5/9 depto · 6/7/8 municipio
  (**rol 7 en el mapa ve TODO su municipio**, sin `id_usuario`: decisión del
  usuario 2026-10-20, distinto del historial). Chips de fecha visibles (client).
- **Fotos solo v2** (`prefetchFotos` reescrito + `src/api/fotosEdan.ts`):
  1. `GET /edan/fotografias` geo-scopado (1 página de 1000, **sin fechas**: la
     foto puede ser posterior al evento) → índices `ruta_archivo`/`uuid_fotografia`/`uuid_registro`.
  2. Localidades no cubiertas → `id_edan_localidad` (lazy, una vez c/u; rol 5/9
     va directo por aquí porque el listado no tiene `id_departamento`).
  3. Blobs con `descargarFotoBlob` (caché + **cola de 6**), resolución por
     ruta → uuid de foto → uuid de fila dueña. **Sin `/upload/descargar` v1**
     (eliminado `V1_FOTOS` y `fotoUrlV2` del mapa; foto sin resolver = placeholder).
- Expedientes (`extractLocalidadExpediente`) ahora conservan `fotoUuids[]` y
  `uuidRegistro` por ítem para poder bajar por uuid.
- Verificado: `npm run build` (vue-tsc + vite) ✅.

## 7. Ruta 3 — `/sinagersat/edanlocal/graficos` (DashboardEdanView + tabs) — EJECUTADA

- **Módulo nuevo** `src/api/resumenEdan.ts`: `contadoresFormularios()` y
  `graficasFormularios()` con normalizadores defensivos (`ItemConteo`,
  `GraficaServidor` con `id/titulo/tipo/unidad/categorias/series/items/suma/grupo/tabla_registros`),
  params limpios (sin null/'' → fechas siempre `YYYY-MM-DD` puro).
- **Alcance** `alcanceResumen()` en `utils/scope.ts` (1-4 `{}` · 5/9 depto ·
  6/8/7 municipio+provincia+depto — **rol 7 pasó de `id_usuario` a municipal
  el 2026-10-21**, §7.2); el store lo mezcla con los
  filtros UI en `paramsFiltros()` (AND) y `paramsResumen()` agrega
  `id_edan_localidad_estado` (rename de `id_estado`), `nivel` por rol,
  `granularidad=mes`, `rellenar_vacios=true`, `top=15`.
- **Store** (`stores/dashboardEdan.ts`):
  - Estado nuevo: `contadores`, `graficas` (mapa id→gráfica, **fetch completo
    sin `incluir`** → todas las que da el server: 65 sin filtros, 49 con fechas;
    nuevas gráficas del server aparecen solas vía `graficasResumen`),
    `isLoadingResumen`, `isLoadingGraficas`, `usandoFallback`.
  - `fetchResumen()` al montar (2 llamadas en paralelo); `fetchGraficas(ids)`
    backfill pereoso por píldora; `ensureDocs()`/`fetchSecciones()` **lazy**
    (solo tabs Datos/Impactos/export); `aplicarFiltrosDashboard()` en cada
    cambio de filtro (refresca resumen + docs); `refreshAll()` = ambos (sync).
  - KPIs: `kpisDashboard` ← `contadores.totales` + sumas de `secciones_activas`
    (ítems) y `serie_fotos` (fotos) con respaldo de los computeds locales.
  - Píldoras: `pilas` ← `contadores.por_grupo` (`grup_x` → `SECCIONES_IMPACTO`)
    con respaldo local; `totalRegistros` ← `contadores.totales.total`.
  - `initFilters()` ahora incluye el **rango por defecto 1 enero año actual →
    hoy** (`rangoUltimoAnio()`); "Limpiar" lo restaura.
  - `fetchSecciones()` manda geo+tipo+`id_estado`+fechas+alcance al server
    (antes saltaba fechas); `filtrarDocumentos()` pierde el filtro client por
    nombre de estado (descartaba "En revisión UGR") y usa `parseFechaLocal`.
- **Componentes**:
  - `TabResumenEdan`: grid dinámico con TODAS las gráficas server en orden
    curado (`GRAFICAS_RESUMEN` + extras nuevas al final), renderizador
    genérico por `tipo` (util compartido `utils/graficasServer.ts`:
    torta/donut, línea/área con ancho, barras/verticales/horizontales/
    apiladas; indicador/lollipop/treemap → barras), títulos/colores/totales
    del server, PNG por tarjeta; layout clásico de 6 como fallback local.
  - `TabImpactos`: píldoras con conteo server, **grid de gráficas server por
    píldora** (`GRAFICAS_POR_PILL`, subset `incluir` solo al faltar), chips de
    sub-sección + 3 charts clásicos solo en fallback; tabla de ítems
    conservada (docs lazy, `fechaCorta` con `parseFechaLocal`).
  - `EdanFiltrosBar`: fechas default visibles/pre-marcadas, select de estado
    desde `GET /edan/localidades-estado` (mismo `id_edan_localidad_estado` que
    el filtro), strip "X de Y" ← `totalRegistros`, `Limpiar` restaura rango.
  - `EdanKpiCards` ← `kpisDashboard`; `TabDatosEdan` (`kpiInfo`, `formatDate`
    con `parseFechaLocal`, "X de Y" ← server); `DashboardEdanView` monta con
    `fetchResumen()` (docs lazy), sync con `refreshAll()` y export con
    `ensureDocs()`.
- Verificado: `npm run build` (vue-tsc + vite) ✅ 2026-10-21 + pruebas en vivo
  de los 3 endpoints con los parámetros exactos del store (contadores total=127
  con rango; graficas=49 con filtros; filtrar aplica alcance+fechas).

### 7.1 Tab Datos — columnas: uuid + 9 `grup_*` × 14 `imp_*` — EJECUTADA (2026-10-21)

- **Fuente de la tabla = familia nueva** `GET /edan/formularios` (§20, "listar
  formularios COMPLETOS"): cada fila trae `cabecera` (con
  **`uuid_edan_localidad`**, las 9 columnas crudas `grup_*` y las 14 `imp_*` de
  sección) + las 14 secciones (null si ausentes) + `fotos[]`. Se aplana a un
  solo documento y se deriva el nodo `grupos` (verificado en vivo: 38/38 filas
  con uuid+grup+imp). La ruta legacy `filtrar` ya **no** se usa: no expone el
  uuid (solo `id_local`, que en filas antiguas difiere, p. ej. id 295
  `id_local=1a0439…` vs `uuid=eef496e5…`).
- `fetchSecciones()` manda geo+fechas al server; `id_tipo_evento` e `id_estado`
  **no son parámetros** de `/formularios`, así que `filtrarDocumentos()` los
  filtra client-side (`tipoEvento.id` y `estadoLocalidad.idEdanLocalidadEstado`).
- Ajustes de la familia nueva en el store: 1:1 (`necesidad_*`) llegan como
  **arreglo** (lo maneja `granuleItems`); fotos viven en `fotos[]` top-level
  (`fotosDeGranule` por `tipo_entidad`, `fotosDeItemEn` por `uuid_registro`,
  y la columna Fotos usa `doc.fotos.length`); `impacto_poblacion`/`proteccion`
  ya no traen `rango`/`grupo` → se completan desde los catálogos
  `/edan/grupo-etario` y `/edan/grupo-vulnerable` (cacheados en el servicio).
- **Identidad** (§20.16: "solo uuid + id", sin `id_local`/`id_seccion`): se
  retira la columna `ID Local` y se añade **`UUID EDAN local`**
  (`uuid_edan_localidad`). Columnas de ID visibles: `ID Localidad` (id) +
  `ID EDAN` + `UUID EDAN local`.
- **Disgregación de flags** (contrato: **14 `imp_*` de sección + 9 `grup_*`**,
  `PLAN_APIS_V2_EDAN.md` §20): los 13 badges `imp_*` planos pasan a 9 bloques
  `grupo → su(s) imp(s)`, **9 `grup` + 14 `imp` = 23 badges** en orden:
  Población (grup · impacto pob. · 1ra resp.) · Salud (grup · estab. salud ·
  nec. salud) · Infraestructura (grup · vías · infra púb.) · Servicios (grup ·
  serv. básicos) · Educación (grup · unid. educ.) · Vivienda (grup · vivienda) ·
  Agropecuario (grup · agricultura · pecuario · infra prod.) · Protección (grup
  · `imp_proteccion`) · Necesidades (grup · nec. humanitaria).
  Fuente: nodo `grupos.grup_*` derivado de las `grup_*` crudas de `cabecera`
  (fresco; puede divergir de los flags gruesos legacy) con fallback a `imp_*`
  gruesos cuando `grupos` falte.
- **Archivos**: `utils/columnasEdan.ts` (60 columnas), `types/dashboardEdan.ts`
  (`LocalidadPlana`: −`idLocal` +`uuid` +9 `grup*` +`impProteccion`;
  `LocalidadDocumento`: +`grupos` +`uuidEdanLocalidad`), `api/dashboardEdan.ts`
  (`filtrarLocalidades` → familia `/formularios` + aplanado + catálogos),
  `stores/dashboardEdan.ts` (`filtrarDocumentos` con estado/tipo client-side;
  fotos por `fotos[]`; `localidadesPlanas` lee `grupos.grup* ?? imp*`),
  `TabDatosEdan.vue` (panel con 9 grupos `Impacto — …`, preset Impactos,
  localStorage **v3** `edan-datos-columnas-full` que agrega `uuid`+`grup*` a
  sets v1/v2 sin pisar ocultados previos).
- Exports CSV/XLSX (hoja Localidades) heredan el orden vía `LOCALIDADES_COLS`.
- Verificado: `npm run build` ✅ 2026-10-21 + E2E en vivo del aplanado
  (`grup=9 imp=14 uuid=1`, 38/38 filas con valores, divergencia grup/imp
  correcta p. ej. id 278: `grupPoblacion=true` con `impPoblacion=false`).

### 7.2 Ajuste de alcance rol 7 → nivel municipal + etiquetas — EJECUTADA (2026-10-21)

- **Problema reportado**: en `/graficos` el rol 7 debía ver su municipio, no
  solo sus formularios. Diagnóstico en vivo (token 7051296, rol 7, user_id=30,
  municipio 70101): `contadores` con `id_usuario=30` → total=**5** (solo suyos);
  con `id_municipio=70101` → total=**38**; sin params → 133 (nacional: el
  endpoint NO escopea). El `GET /edan/formularios` server-scoped ya devuelve
  las **38** municipales e **ignora** `id_usuario` → los KPIs (5) contradecían
  el Tab Datos (38).
- **Cambio** `alcanceResumen()` (`utils/scope.ts`): rol 7 → municipio
  (`id_municipio`+`id_provincia`+`id_departamento`), mismo criterio que 6/8 y
  que el mapa. Guardia: si el auth no trae municipio, cae a `{id_usuario}`
  (nunca nacional). `paramsResumen()` ya mandaba `nivel='municipal'` para
  rol ≥ 6 (incluye al 7) — sin cambio.
- **UI**: `isLockedByRole` del store suma al rol 7 → los selects
  Departamento/Provincia/Municipio se reemplazan por el input bloqueado con el
  municipio del usuario (`EdanFiltrosBar`), como en 6/8/5/9.
- **Etiquetas "EDANs" → "localidades EDAN"**: el strip del `EdanFiltrosBar`
  ("Mostrando X de Y EDANs" / "Todos los datos cargados — Y EDANs") y el título
  del chart "EDANs por Tipo de Evento" (`TabResumenEdan`) contaban
  localidades, no EDANs padre → renombrados.
- **Sin efectos colaterales**: historial usa `alcancePropioParams()` (sigue
  `id_usuario`) y la galería su `alcanceFotosParams()` local (sigue
  `id_usuario`); el catálogo de defensa de la galería envía ahora
  `id_municipio`, pero el resultado es idéntico (el server ya devolvía las
  mismas 38 docs municipales) y la barrera por `idUsuario` del rol 7 se
  mantiene.
- Verificado: `npm run build` ✅ (vue-tsc + vite) 2026-10-21.

## 8. Ruta 4 — `/sinagersat/edanlocal/galeria` (EdanGaleriaView) — EJECUTADA (2026-10-21)

- **Fuente**: `GET /edan/fotografias` (`fotosEdan.ts`) con paginación
  server-side acumulativa ("Cargar más", selector 24/48, `total` real);
  fechas `fecha_creacion_desde/hasta` (default: 1 enero año actual → hoy).
  El componente ya **no** deriva fotos de `GET /edan/formularios` ni usa el
  store `dashboardEdan` (solo la constante `SECCIONES_IMPACTO`).
- **Alcance por rol** (`alcanceFotosParams()`): 1-4 `{}` · **7 `{id_usuario}`**
  · 6/8 `{id_municipio}` · **5/9 `{}`** — verificado en vivo: el endpoint NO
  acepta `id_departamento` (parámetros: `skip/limit/todos/id_edan_localidad/
  id_municipio/id_usuario/tipo_entidad/fecha_*`).
- **Defensa fail-closed** (rol ≠ nacional): catálogo propio vía
  `GET /edan/formularios` con `alcanceResumen()` (server-scoped por rol, SIN
  filtros UI ni fechas para no estrechar el set de defensa; para rol 7 desde
  2026-10-21 envía `id_municipio` — mismo resultado, el server ya devolvía las
  38 docs municipales, §7.2); set de
  `id_edan_localidad` permitidos; para **rol 7** se estrecha además por
  `doc.idUsuario === auth.userId` (doble barrera §2). Si el catálogo está
  vacío/falla → no se muestra nada (fail-closed) + estado de reintento.
- **Join por localidad** (nombres, tipo evento, geo client-side, detalle y
  coordenadas vía índice `uuid_registro`): el catálogo aporta
  localidad/municipio/provincia/departamento/tipoEvento; las coordenadas y el
  detalle del ítem dueño se resuelven por `uuid_registro` (best-effort).
- **Píldoras de sección**: mapeo `tipo_entidad` (tabla canónica snake) →
  píldora/granule con alias (`salud_establecimientos`,
  `proteccion_por_grupo_vulnerable`, `necesidades_humanitarias`,
  `primera_respuesta`, `vivienda`→`danos_vivienda`); filtros client-side.
- **Binario solo v2**: `urlDescargaFoto()` + `descargarFotoBlob()` (caché +
  cola de 6); prefetch solo de la página visible; `limpiarFotoCache()` al
  desmontar. **Eliminados `V1_FOTOS` (fallback v1) y `fotoUrlV2`** de la vista.
- **UI**: se conservan los paneles por localidad + lightbox (zoom/pan/
  teclado); se agregan "Cargar más" (con contador de restantes), selector
  24/48, estados de error con "Reintentar", y en el lightbox el botón
  "Ver reporte" → `edanlocal-historial?id_edan_localidad=…` (el consumo del
  query en el historial queda como follow-up).
- **Sin cambios** en `stores/dashboardEdan.ts` (el guard de `fetchSecciones`
  ya no afecta a la galería: no comparte filtros ni docs con gráficos).
- Verificado: `npm run build` ✅ 2026-10-21 + E2E en vivo: `total` real
  (110), paginación `skip/limit` (24+24), filtros `id_usuario`/`id_municipio`/
  `fecha_creacion_desde` escopan el `total`, descarga por `url_descarga`
  resuelve 200 `image/jpeg` (bytes completos).

## 9. Ruta 5 — Limpieza global

- `config.ts`: `downloadUrl()` sin fallback v1 (solo v2 + http/data:).
- `edanGrupos.ts`/tipos: eliminar referencias a `id_local`/`id_seccion` en lecturas (GET usan uuid|id). *(Columna `idLocal` del Tab Datos ya retirada → §7.1.)*
- `getFiltradasPaginado` (tope 2000): reemplazado por `getFiltradasServer`; retirar el bucle.
- Build final + prueba con roles 1, 7 y 8.

## 10. Riesgos y verificación

- **Resuelto (2026-10-21):** los esquemas de `contadores`/`graficas` fueron
  verificados en vivo (OpenAPI + muestras) y cableados con normalizadores
  defensivos en `resumenEdan.ts`; se re-verificaron con los parámetros exactos
  del store (fechas+`nivel`+`top` → 200).
- Riesgos abiertos de la Ruta 3:
  - El catálogo de gráficas **baja de 65 a 49** al aplicar filtros de fecha
    (las no disponibles desaparecen): el grid muestra las que llegan; faltantes
    en una píldora → "Sin gráficas para esta sección" (backfill con `incluir`
    tampoco las devuelve si el server las excluye bajo ese filtro).
  - `por_estado` puede traer un `label` vacío para algún estado (visible solo
    en fallback); `por_grupo` usa `grup_*` → mapeado a `SECCIONES_IMPACTO`.
  - Semántica de conteos: `por_grupo` = formularios por grupo (server) vs
    ítems por sección (fallback local) pueden diferir en la píldora.
  - `todos=true` con >1000 filas no está implementado (hoy: 1 página de 1000;
    total real ≤ 133).
- `total` del envelope de `filtrar` se usa si existe; si no, se deriva
  (`skip + items.length` cuando `items.length < limit`).
