# Arquitectura — Ayuda Humanitaria (SINAGER-SAT · VIDECI)

**Versión:** v1.0
**Ámbito:** módulo "Ayuda humanitaria" (Work Queue VIDECI) end-to-end.
**Propósito:** consolidar en un solo lugar todo lo definido en las últimas
iteraciones (frontend + backend) y servir de **checklist de alineación** con lo
que el backend expondrá.

Documentos relacionados:
- [`AYUDA_HUMANITARIA_BACKEND.md`](./AYUDA_HUMANITARIA_BACKEND.md) — spec SQL + endpoints del motor.
- [`APROBACIONES_RIDA.md`](./APROBACIONES_RIDA.md) — motor de visaciones de solicitudes (referencia de diseño).
- [`RIDA_API.md`](./RIDA_API.md) — API del RIDA.

---

## 1. Objetivo y alcance

Un **centro de trabajo (Work Queue)** para VIDECI que lista todos los expedientes
de ayuda humanitaria nacidos de un RIDA habilitado y permite gestionar los
**pasos 4–9** de la infografía (evaluación, determinación de artículos,
autorización, almacén, entrega y cierre).

Patrón **Maestro-Detalle**:

- **Listado (maestro):** `AyudaHumanitariaListView.vue` en `/sinagersat/ayuda-humanitaria`.
- **Detalle:** `/sinagersat/rida/evento/{id}/ayuda-humanitaria` (`RidaEventoDetailView.vue` en `modoAyuda`, read-only).

La solicitud ("Enviar solicitud" desde el detalle del RIDA) sigue abriendo el
**mismo detalle** de hoy, ahora en pestaña nueva.

---

## 2. Mapa de componentes

### 2.1 Frontend (creado / modificado en estas iteraciones)

| Archivo | Rol | Estado |
|---|---|---|
| `src/views/AyudaHumanitariaListView.vue` | **Work Queue** (maestro): KPIs, filtros, tabla, paginación. | Nuevo |
| `src/types/ayudaHumanitaria.ts` | Contrato TS del listado/detalle. | Nuevo |
| `src/api/ayudaHumanitaria.ts` | Cliente del API del módulo. | Nuevo |
| `src/router/index.ts` | Ruta `ayuda-humanitaria`; ruta `rida-evento-ayuda-humanitaria`. | Modificado |
| `src/components/layout/AppLayout.vue` | Ítem de menú "Ayuda humanitaria" → Work Queue. | Modificado |
| `src/views/RidaEventoDetailView.vue` | `modoAyuda`, franja de documentos fusionada, modal 2 docs, `enviarSolicitud()`. | Modificado |
| `src/components/ayuda/DeterminacionArticulos.vue` | Paso 5: preview/aplicar del motor + ajuste manual. | Nuevo |
| `src/components/ayuda/AprobacionAyudaTimeline.vue` | Motor de 7 niveles; aprobar/devolver del nivel activo (incl. Evaluación) restringido al rol del nivel. | Nuevo |
| `src/utils/ayudaHumanitaria.ts` | Roles autorizados a aprobar/devolver por nivel (Regla 4). | Nuevo |
| `src/components/ayuda/AutorizacionAyuda.vue` | Paso 6: autorizar / rechazar → `POST /autorizar` \| `/rechazar`. | Nuevo |
| `src/components/ayuda/OrdenDespachoAyuda.vue` | Paso 7: orden de despacho (almacén) + preparar/despachar. | Nuevo |
| `src/components/ayuda/EntregaAyuda.vue` | Paso 8: acta de recepción → `POST /acta-recepcion`. | Nuevo |
| `src/components/ayuda/CierreAyuda.vue` | Paso 9: cierre → `POST /cerrar`. | Nuevo |
| `src/composables/usePasoAyuda.ts` | Turno del motor por paso (lee `GET /{id}/aprobacion`). | Nuevo |
| `src/styles/ayudaPasos.css` | Estilos compartidos `ap-*` de los paneles por paso. | Nuevo |
| `src/components/ayuda/ReglaCalculoEditor.vue` | Editor guiado de kits/reglas de cálculo + simulador (solo UI). | Nuevo |
| `src/views/CatalogosAdminView.vue` | Delega «Nuevo/Editar» de `reglasCalculo` al editor guiado. | Modificado |
| `src/api/repositorio.ts` | `origenDocumento()`, `soloEdan()`, `listarDocumentosEventoRida()`. | Modificado |
| `src/views/EdanConsolidado*View.vue` (3) | Excluyen documentos de origen RIDA (`.filter(soloEdan)`). | Modificado |

### 2.2 Backend (a construir — ver spec)

| Pieza | Descripción |
|---|---|
| `cat_estado_rida` | Catálogo de **badges derivados** del estado del expediente. |
| `rida.aprobacion_cadena_ayuda` | Configuración de la cadena de niveles por modalidad. |
| `rida.aprobaciones_ayuda_humanitaria` | Instancia del **motor**: 1 fila por nivel por expediente. |
| `solicitud_articulo`, `solicitud_evaluacion`, `orden_despacho`, `acta_recepcion` | Detalle funcional por paso. |
| `GET /api/v2/ayuda-humanitaria/expedientes` | Listado Work Queue (deriva estado). |
| `GET/PUT .../expedientes/{id}/aprobacion[/{nivel}]` | Motor de aprobaciones. |
| `POST .../{id}/{evaluacion,motor-calculo,autorizar,orden-despacho,...}` | Acciones de paso. |

**Ninguna modificación a la tabla `solicitud`.** El evento RIDA se resuelve por
`solicitud.id_formulario → formulario → localidad → evento_rida`.

---

## 3. Flujo funcional end-to-end

```
 RIDA habilitado (detalle)                       Work Queue VIDECI
 ───────────────────────                         ─────────────────
 [Enviar solicitud]
      │  modal: subir 2 PDFs
      │  (Solicitud de asistencia + Informe de validación)
      ▼
 POST /repositorio/rida/eventos/{id}/documentos
      │  window.open(pestaña nueva)
      ▼
 /rida/evento/{id}/ayuda-humanitaria  ─────────▶  GET /ayuda-humanitaria/expedientes
 (detalle read-only: encabezado + franja           (lista expedientes + estado derivado)
  RIDA/EDAN, sin cuerpo)                                │ [Gestionar]
                                                        ▼
                                          /rida/evento/{id}/ayuda-humanitaria
                                          + motor: PUT /{id}/aprobacion/{nivel}
```

Puntos clave del detalle en `modoAyuda`:
- Encabezado: título **"Ayuda humanitaria detalle"**; **sin** botón Exportar, sin
  fases y **sin** metadatos (`hero-meta`).
- Franja de documentos con título **"Documentación de respaldo para la solicitud
  de ayuda humanitaria para el municipio"**.
- Cuerpo principal en blanco (`<template v-if="!modoAyuda">`): aquí irán los
  un panel por paso (evaluación, determinación, autorización, almacén/despacho,
  entrega y cierre); cada uno lee el turno de `GET /{id}/aprobacion` y solo se
  muestra cuando le corresponde.
- Modal de firma sigue disponible.

---

## 4. Modelo de datos backend (lo que mostrará)

### 4.1 Expediente = `solicitud` (sin cambios)

El listado cruza:

```
solicitud ⨝ formulario ⨝ localidad ⨝ evento_rida ⨝ tipo_evento ⨝ municipio ⨝ departamento
          + estados derivados del motor (§5)
```

### 4.2 Catálogo de badges (`cat_estado_rida`)

Valores **derivados** (no almacenados en `solicitud`):

`EN_APROBACION · APROBADA · AUTORIZADA · EN_PREPARACION · DESPACHADA ·
ENTREGADA · CERRADA · OBSERVADA · RECHAZADA` (con `tono` para el color del badge).

### 4.3 Motor de aprobaciones (`rida.aprobaciones_ayuda_humanitaria`)

7 niveles **secuenciales** (pasos 4–9), cada uno con
`estado ∈ {pendiente, aprobado, observado, espera_correccion}` + `observacion`,
`por`, `fecha`:

```
evaluacion → determinacion → autorizacion → almacen → despacho → entrega → cierre
```

`estado_global` (badge), `dias_en_estado`, `id_usuario_asignado`/`nombre_tecnico`
y `fecha_ultimo_cambio_estado` se **derivan** del motor.

---

## 5. Motor de aprobaciones (resumen de reglas)

| Regla | Comportamiento |
|---|---|
| **0 · iniciar** | Al pasar la solicitud a `VALIDADA` se crean las filas de la cadena activa en `pendiente`; badge `EN_APROBACION`. |
| **1 · aprobar(nivel)** | Secuencial: el nivel anterior debe estar `aprobado` (si no → 409). Al aprobar el último → `CERRADA`. |
| **2 · devolver(nivel)** | `observacion` obligatoria (≥10). El anterior pasa a `observado`; el actual a `espera_correccion`. |
| **3 · estado_global** | `observado` → `OBSERVADA`; cadena completa → `CERRADA`; si no, badge del primer nivel no aprobado. |
| **4 · autorización** | Rol + alcance por nivel (`evaluacion`/`determinacion`: 3/9; `autorizacion`/`cierre`: 3; almacén/despacho/entrega: 9 o rol de almacén). |

---

## 6. Contrato API

### 6.1 Reutilizados (ya existen)

| Método | Endpoint | Uso en el módulo |
|---|---|---|
| `GET` | `/repositorio/rida/eventos/{id}/documentos` | Documentos del RIDA (franja + detección de slots). |
| `POST` | `/repositorio/rida/eventos/{id}/documentos` | Subida de los 2 PDFs del modal. |
| `GET` | `/repositorio/edan/{id_edan}/documentos` | Documentos EDAN (read-only, filtrados por `soloEdan`). |
| `GET` | `/repositorio/tipos` | Tipos de documento del modal. |
| `GET` | `/rida/evento/{id_evento_rida}` | Cargar el evento en el detalle. |
| `GET` | `/rida/solicitudes/cat-cadena-aprobacion` | Catálogo de cadenas (patrón de diseño del motor). |
| `GET/POST` | `/rida/solicitudes/*` | Solicitudes existentes (rol/supervisión). |
| `GET` | `/rida/solicitudes/cat-modalidades` | Filtro por tipo de solicitud. |

### 6.2 Nuevos (Work Queue + motor)

| Método | Endpoint | Cuerpo | Respuesta |
|---|---|---|---|
| `GET` | `/ayuda-humanitaria/expedientes` | — | `{ success, total, data: Expediente[] }` |
| `GET` | `/ayuda-humanitaria/expedientes/{id_solicitud}` | — | `{ success, data: ExpedienteDetalle }` |
| `GET` | `/ayuda-humanitaria/expedientes/{id}/aprobacion` | — | Máquina completa del motor |
| `PUT` | `/ayuda-humanitaria/expedientes/{id}/aprobacion/{nivel}` | `{ aprobado, observacion? }` | Máquina completa |
| `GET` | `/ayuda-humanitaria/aprobacion/cadena` | — | Niveles/roles/alcance + cadenas |
| `POST` | `/ayuda-humanitaria/expedientes/{id}/evaluacion` | `{ id_usuario_tecnico, observaciones }` | Detalle |
| `POST` | `/ayuda-humanitaria/expedientes/{id}/motor-calculo/preview` | — | `CalculoPreview` (sin persistir) |
| `POST` | `/ayuda-humanitaria/expedientes/{id}/motor-calculo` | `{ forzar? }` | `CalculoPreview` (persiste en `solicitud_articulo`) |
| `PUT` | `/ayuda-humanitaria/expedientes/{id}/articulos/{id_articulo}` | `{ cantidad, aprobado, observaciones? }` | Artículo |
| `POST` | `/ayuda-humanitaria/expedientes/{id}/autorizar \| rechazar` | `{ observaciones? }` | Detalle |
| `POST/GET` | `/ayuda-humanitaria/expedientes/{id}/orden-despacho` | — | Detalle |
| `POST` | `/ayuda-humanitaria/expedientes/{id}/preparar \| despachar` | `{ observaciones? }` | Detalle |
| `POST/GET` | `/ayuda-humanitaria/expedientes/{id}/acta-recepcion` | multipart | Detalle |
| `POST` | `/ayuda-humanitaria/expedientes/{id}/cerrar` | `{ observaciones?, fecha_cierre? }` | Detalle |
| `GET` | `/ayuda-humanitaria/estados` | — | `cat_estado_rida` |

Parámetros del listado: `estado, id_municipio, id_departamento, id_modalidad,
tipo_evento, fecha_desde, fecha_hasta, q, skip, limit, todos`.

> El servicio `src/api/ayudaHumanitaria.ts` ya implementa **todas** las llamadas
> de §6.2 salvo `GET/PUT .../aprobacion` (se añadirán cuando el backend exponga
> el motor).

---

## 7. Contrato de datos: campos que espera el frontend y su origen

Esta es la tabla que el backend debe validar contra lo que devolverá.

### 7.1 `Expediente` (fila del listado)

| Campo (camelCase) | Tipo | Origen backend |
|---|---|---|
| `idSolicitud` | number | `solicitud.id_solicitud` |
| `idEventoRida` | number | `evento_rida.id_evento_rida` (vía formulario→localidad) |
| `codigoRida` | string\|null | `evento_rida.codigo` |
| `formulario` | number\|null | `solicitud.id_formulario` |
| `idModalidad` / `nombreModalidad` | number\|null / string\|null | `cat_modalidad` |
| `idMunicipio` / `nombreMunicipio` | number\|null / string\|null | `municipio` |
| `idDepartamento` / `nombreDepartamento` | number\|null / string\|null | `departamento` |
| `tipoEvento` | string\|null | `cat_tipo_evento.nombre` |
| `fechaSolicitud` | string\|null | `solicitud.fecha_inicio` |
| `estado` | `{ codigo, nombre, tono, idEstadoRida }` | **derivado** del motor → `cat_estado_rida` |
| `diasEnEstado` | number\|null | **derivado**: hoy − `fecha` del nivel accionable |
| `idUsuarioAsignado` / `nombreTecnico` | number\|null / string\|null | **derivado**: `por` del nivel accionable |
| `tieneMotor` | boolean\|null | `EXISTS solicitud_articulo` |

### 7.2 `ExpedienteDetalle`

`Expediente` + `evaluacion`, `articulos[]`, `ordenDespacho`, `actaRecepcion`,
`bitacora[]`, `documentos[]` y la máquina `aprobacion` (cadena + niveles).

### 7.3 Documentos (franja del detalle)

`RepositorioDoc` con `origen: 'edan'|'rida'`. Regla de la vista:
- **RIDA** muestra **ambos** (RIDA + EDAN read-only).
- **EDAN consolidado** muestra **solo** `origen === 'edan'`.

---

## 8. Semáforo de alineación (para revisar con backend)

| Pieza | Existe en backend | Nota |
|---|:---:|---|
| `solicitud` (tabla) | ✅ | **No se modifica.** |
| Crear solicitud desde RIDA | ✅ | `POST /rida/solicitudes` con `id_formulario`, `id_modalidad`. |
| Repositorio de docs RIDA | ✅ | `/repositorio/rida/eventos/{id}/documentos`. |
| Repositorio de docs EDAN | ✅ | `/repositorio/edan/{id}/documentos`. |
| Motor de visaciones de solicitud | ✅ | `aprobaciones_solicitud` + `aprobacion_cadena`. |
| `cat_estado_rida` | ❌ | A crear (catálogo de badges). |
| `rida.aprobacion_cadena_ayuda` | ❌ | A crear. |
| `rida.aprobaciones_ayuda_humanitaria` | ❌ | A crear (motor ayuda humanitaria). |
| `GET /ayuda-humanitaria/expedientes` | ❌ | A crear. |
| `/ayuda-humanitaria/expedientes/{id}/aprobacion` | ❌ | A crear. |
| Acciones paso 4 (`evaluacion`) | ⚠️ | Se aprueba/devuelve desde el timeline (`PUT /aprobacion/evaluacion`); panel `POST /evaluacion` descartado. |
| Motor de cálculo (`sp_EjecutarMotorCalculo`) | ❌ | A crear. |
| `solicitud_articulo`, `orden_despacho`, `acta_recepcion` | ❌ | A crear. |
| Pasos 6–9 (autorización/almacén/entrega/cierre) | ⚠️ | UI lista (`AutorizacionAyuda`, `OrdenDespachoAyuda`, `EntregaAyuda`, `CierreAyuda`); endpoints pendientes. |

---

## 9. Riesgos y decisiones a confirmar con backend

1. **Tipo de solicitud / modalidad.** El Work Queue debe filtrar solo los
   expedientes de **Ayuda Humanitaria** (`id_modalidad`) o de todas las
   modalidades que pasen por los pasos 4–9. *El cliente indicó que creará un
   endpoint que filtre por tipo de solicitud.* → Confirmar `id_modalidad`.
2. **Cadena estricta vs. no estricta.** Este motor se definió **secuencial**
   (no se despacha sin autorizar); el de solicitudes es no estricto. Confirmar.
3. **Quién mueve `VALIDADA → EN_APROBACION`.** ¿`iniciar-aprobacion` explícito o
   automático al aprobar la visación? Afecta la regla 0.
4. **Badge `APROBADA` (paso 5).** Se aprueba por `PUT .../aprobacion/determinacion`
   tras revisar artículos del motor; confirmar si tiene acción propia.
5. **`dias_en_estado`/`fecha_ultimo_cambio_estado`.** Derivados del motor; si el
   backend los devuelve directos, no cambia el frontend.
6. **`nombreTecnico`.** Requiere JOIN a `usuarios`; confirmar que el listado lo
   trae sin coste alto (si no, el frontend lo oculta).
7. **Documentos: `origen`.** El frontend depende de `origen` (`edan`/`rida`) o,
   en su defecto, `id_formulario_rida`. Confirmar que el repositorio lo expone
   en `GET /repositorio/edan/{id}/documentos`.
8. **Rechazo.** `POST .../rechazar` congela el motor; confirmar que la solicitud
   pasa a `RECHAZADA` y ya no admite `PUT` de niveles.

---

## 10. Resumen de una línea

> RIDA habilita → **Enviar solicitud** sube 2 PDFs y abre el detalle read-only →
> el **Work Queue VIDECI** lista los expedientes con su estado **derivado de un
> motor de aprobaciones** (pasos 4–9) → "Gestionar" vuelve al mismo detalle para
> operar el motor. **Sin tocar la tabla `solicitud`.**
