# Frontend RIDA — Documentación

**Módulo:** RIDA (Registro de Injury Assistance / ayudas humanitarias)
**Tecnología:** Vue 3 + TypeScript + Pinia + Vue Router + Axios
**Base de datos HTTP:** `/api/v2`

---

## 1. Qué hace este módulo, en pocas palabras

RIDA sirve para dos cosas:

1. **Empadronar familias** que cumplen los requisitos de un evento (un desastre o emergencia). Se registran las familias, sus integrantes y dónde viven.
2. **Abrir solicitudes de ayuda** a partir de esas familias, y luego revisar, aprobar y consolidar lo que se pidió.

La idea general es que la información fluye en cascada:

```
Evento RIDA  →  Formulario  →  Familia  →  Necesidades  →  Solicitud de ayuda
 (el evento)    (el lote)     (la casa)    (qué necesita)   (la petición)
```

Nada se escribe dos veces. Por ejemplo, los documentos no se suben de nuevo a cada solicitud: se leen del formulario del evento original.

---

## 2. Cómo está organizado el código

El código sigue cuatro capas. Cuando quieras cambiar algo, empieza por el final de esta lista:

| Capa | Carpeta | Qué hace | Ejemplo |
|---|---|---|---|
| **Tipos** | `src/types/` | Define la forma de los datos (qué campos tiene una familia, una solicitud...). | `rida.ts`, `solicitud.ts` |
| **API** | `src/api/` | Habla con el backend. Un archivo por servicio. Traduce `camelCase` ↔ `snake_case`. | `rida.ts`, `solicitudes.ts` |
| **Store** | `src/stores/` | Guarda el estado compartido entre pantallas. Cada store es "un cajón de datos" con acciones. | `rida.ts`, `solicitudes.ts` |
| **Vistas y componentes** | `src/views/`, `src/components/` | Lo que el usuario ve y toca. | `RidaEventosView.vue` |

**Regla práctica:** las vistas nunca llaman al backend directamente. Piden datos al store, el store llama a la API. Esto mantiene todo en un solo lugar.

### Archivos sueltos que vale la pena conocer

| Archivo | Para qué sirve |
|---|---|
| `src/api/config.ts` | Define el servidor y las dos versiones de API (`/api/v1` y `/api/v2`). RIDA usa v2. |
| `src/utils/rida.ts` | Reglas del empadronamiento: sexos, parentescos, cálculo de edad, etiquetas de estado. |
| `src/utils/solicitudes.ts` | Reglas de solicitudes: roles, etapas, niveles de aprobación, Checklist. |
| `src/utils/camelCase.ts` | Arregla textos que llegaron mal codificados desde la API. |
| `src/utils/scope.ts` | Agrega automáticamente el filtro geográfico según el rol del usuario. |
| `src/utils/offlineId.ts` | Genera identificadores temporales para trabajar sin conexión. |

---

## 3. Los roles y qué puede ver cada uno

El sistema tiene 9 roles. Solo algunos tocan el módulo RIDA.

| Rol | Nombre | Puede entrar a RIDA | Puede entrar a Solicitudes |
|---|---|---|---|
| 1 | Administrador | Sí | Sí |
| 2 | Administrador supervisor | No | Sí (solo consulta) |
| 3 | VIDECI Departamental | No | Sí |
| 6 | Point Municipal | Sí | Sí |
| 7 | Point Provincial | Sí | Sí |
| 8 | Point Municipal (alcance provincial) | Sí | Sí |
| 9 | VIDECI Nacional | Sí | Sí |

### Permisos por acción

Estos no son los mismos para todos. Están definidos en `src/utils/solicitudes.ts`:

| Permiso | Roles | Qué habilita |
|---|---|---|
| `puedeVerSolicitudes` | 1, 2, 3, 6, 7, 8, 9 | Abrir la bandeja y ver expedientes |
| `puedeGestionarSolicitudes` | 6, 7, 8 | Crear solicitudes, cargarlas, eliminarlas |
| `puedeRevisarSolicitud` | 3, 9 | Aprobar u observar por nivel |

> **Dato importante:** estos permisos controlan botones dentro de las pantallas, **no** las rutas. Si alguien conoce la URL de un expediente, puede abrirlo directamente. El control real debe estar en el backend.

---

## 4. Las pantallas, una por una

### 4.1 Lista de eventos RIDA

**Ruta:** `/sinagersat/rida/eventos`
**Archivo:** `src/views/RidaEventosView.vue`

Es la pantalla de inicio del módulo. Muestra los eventos EDAN que ya fueron aprobados y que se pueden habilitar para empadronamiento.

**Qué muestra:**
- Indicadores: total de EDAN aprobados, habilitados, cerrados y disponibles.
- Una tabla con el nombre del evento, el departamento, el municipio y su estado.

**Qué puedes hacer:**
- **Habilitar**: convierte un EDAN aprobado en un evento RIDA. Solo disponible si el estado lo permite.
- **Abrir**: entra al detalle del evento.
- **Deshabilitar**: anula un evento que ya fue habilitado. Pide un motivo de al menos 10 caracteres.

**Detalle importante:** solo se puede anular un evento que esté en estado *habilitado*. Si ya está cerrado, el sistema lo explica en vez de dejarte intentarlo.

---

### 4.2 Detalle de un evento RIDA

**Ruta:** `/sinagersat/rida/evento/:id`
**Archivo:** `src/views/RidaEventoDetailView.vue`

Aquí se ve un evento y todas sus localidades. Cada localidad tiene su propio formulario de empadronamiento.

**Qué muestra:**
- Indicadores: localidades, familias, integrantes y necesidades registradas.
- Filtro por estado: todas, pendientes, en proceso, cerradas.
- Buscador por localidad, municipio o departamento.
- Una tarjeta por localidad con su avance.

**Qué puedes hacer:**
- **Registrar familias**: abre el formulario de la localidad para empezar a empadronar.
- **Continuar empadronamiento**: si ya hay familias, sigue donde lo dejaste.
- **Ver registro**: si la localidad ya está cerrada, solo lectura.
- **Cerrar evento**: cierra el evento completo. Es una acción irreversible; pide confirmación.
- **Nueva solicitud**: abre el modal de creación pasando las localidades del evento.

---

### 4.3 Detalle de un formulario (empadronamiento)

**Ruta:** `/sinagersat/rida/formulario/:id`
**Archivo:** `src/views/RidaFormularioDetailView.vue`

Es el corazón del empadronamiento. Un formulario pertenece a una localidad de un evento.

**Qué muestra:**
- Indicadores: familias, integrantes, jefes de hogar, personas con discapacidad, gestantes o lactantes, y necesidades.
- Lista de tarjetas de familia.
- Necesidades agrupadas por familia.

> Las solicitudes de ayuda **ya no se listan ni se crean desde aquí** (decisión
> de negocio): se gestionan desde la bandeja `/sinagersat/solicitudes` y desde
> el RIDA/evento.

**Qué puedes hacer:**
- **Registrar familia**: abre `RidaFamiliaModal`, un formulario de 3 pasos.
- **Buscar persona**: autocompletado que sugiere personas ya empadronadas.
- **Editar o eliminar** una familia o sus integrantes.
- **Registrar necesidad**: indicar qué necesita una familia concreta.
- **Reporte PDF / Excel** del formulario completo, desde el encabezado (§14).

**Los tres pasos del formulario de familia:**

```
Paso 1 — Datos de la familia      →  Paso 2 — Integrantes  →  Paso 3 — Ayuda
   (dirección, miembros)                (nombres, documentos,    (crear solicitud y
                                        parentesco, salud)       cargar carta)
```

> El paso 3 es una mejora reciente. Antes de existir, para crear una solicitud había que salir de la pantalla de empadronamiento.

---

### 4.4 Buscar Personas RIDA

**Ruta:** `/sinagersat/rida/personas`
**Archivo:** `src/views/RidaPersonasView.vue`

Motor de búsqueda para encontrar personas ya empadronadas. Útil para:
- Verificar si una persona ya está registrada (evita duplicados).
- Localizar una familia por nombre de un integrante.

**Filtros disponibles:** búsqueda general, nombre, apellido, número de documento, tipo de documento, sexo, si es jefe de hogar, y parentesco.

**Detalle importante:** los resultados muestran un identificador corto, no el documento completo. Es una decisión de privacidad.

---

### 4.5 Bandeja de Solicitudes

**Ruta:** `/sinagersat/solicitudes`
**Archivo:** `src/views/SolicitudesView.vue`

La lista de todas las solicitudes de ayuda del alcance del usuario.

**Qué muestra:**
- Filtros por modalidad y por etapa.
- Paginación de 20 en 20.
- Columnas: código, modalidad, municipio, etapa, fecha de inicio y acción para abrir.

**Cómo entra el usuario desde el filtro geográfico:** el alcance (municipio o departamento) se deduce del rol, no de un filtro visible.

---

### 4.6 Expediente de una solicitud

**Ruta:** `/sinagersat/solicitud/:id`
**Archivo:** `src/views/SolicitudDetalleView.vue`

Es la pantalla más compleja del módulo. Presenta la solicitud como un expediente de cinco secciones.

**Estructura:**

```
┌─ Resumen: modalidad, municipio, fechas, estado ─┐
├─ Línea de progreso de etapas                    ┤
├─ Índice lateral (fijo al hacer scroll)          ┤
└─────────────────────────────────────────────────┘

  1. Necesidades          → qué se pidió y cuánto
  2. Familias             → quiénes son los beneficiarios
  3. Documentos EDAN      → soportes que ya existen
  4. Validación           → aprobaciones por nivel
  5. Logística            → (no disponible todavía)
```

**Reglas de la pantalla:**
- Solo se puede **eliminar** una solicitud que esté en estado `BORRADOR`.
- Solo se pueden **cargar documentos** en `BORRADOR`.
- Las notas de rechazo u observación exigen **mínimo 10 caracteres** (lo pide el backend).
- La sección 5 está marcada como *No disponible* porque el backend aún no expone los datos de entrega.

**Historial de cambios de diseño (para que no te sorprenda):**
- Se quitó el *checklist* de requisitos que estaba en la sección 3.
- Se quitó la *bitácora* de movimientos que estaba en la sección 6.
- Ambos se eliminaron a petición explícita del solicitante. El checklist volvió a aparecer dentro del flujo de creación desde la familia (paso 3), pero solo para la carta.

---

### 4.7 Consolidado de ayuda

**Ruta:** `/sinagersat/solicitudes/consolidado`
**Archivo:** `src/views/SolicitudesConsolidadoView.vue`

Muestra el total de artículos pedidos en un departamento o en todo el país. Sirve para planear la distribución de la ayuda.

**Qué muestra:**
- Indicadores: artículos distintos, familias, solicitudes, municipios y unidades totales.
- Tabla 1: un renglón por artículo, con cuántas familias lo piden y el total.
- Tabla 2: las solicitudes del alcance.

> **Limitación importante.** El backend **no tiene** un endpoint de consolidación. El frontend la calcula recorriendo las solicitudes del alcance y sumando las necesidades de cada formulario, en lotes de hasta 4 solicitudes a la vez y un máximo de 60 solicitudes.
> Si hay más de 60 solicitudes, el resultado está incompleto. La pantalla lo avisa con una barra amarilla y la variable `consolidadoParcial`. **Los números del consolidado no deben usarse para tomar decisiones oficiales hasta que exista el endpoint.**

---

## 5. Componentes reutilizables

### Del módulo RIDA (`src/components/rida/`)

| Componente | Qué hace |
|---|---|
| `RidaKpiCard.vue` | Tarjeta pequeña para los indicadores numéricos de arriba. |
| `RidaSkeleton.vue` | Barras grises de carga mientras llegan los datos. |
| `RidaEstadoBadge.vue` | Etiqueta de color según el estado (habilitado, cerrado, anulado...). |
| `RidaFamiliaCard.vue` | Tarjeta de una familia: avatares, vulnerabilidades y botones de acción. |
| `RidaFamiliaModal.vue` | Formulario de 3 pasos para crear o editar una familia con sus integrantes. |
| `RidaNecesidadModal.vue` | Formulario para registrar qué necesita una familia. |
| `RidaBuscadorPersonas.vue` | Autocompletado de personas ya empadronadas. |
| `RidaAvatarStack.vue` | Fila de iniciales que representa a los integrantes. |
| `RidaVulnerabilidadChips.vue` | Etiquetas que resaltan las vulnerabilidades de un integrante (discapacidad, gestante, etc.). |
| `RidaIntegranteForm.vue` | Formulario de un integrante. |
| `RidaIntegranteTabla.vue` | Tabla de integrantes dentro del modal de familia. |
| `RidaSegmented.vue` | Selector de opciones en línea. Uso interno. |
| `RidaToggleCard.vue` | Tarjeta con interruptor. Uso interno. |

### Del módulo Solicitudes (`src/components/solicitudes/`)

| Componente | Qué hace |
|---|---|
| `NuevaSolicitudModal.vue` | Alta de solicitud. Se abre desde un evento o desde un formulario. |
| `SubirRequisitoModal.vue` | Carga de un requisito en formato PDF. Se usa para la carta. |
| `SolicitudDesdeFamilia.vue` | Panel del paso 3: crea la solicitud y permite subir la carta. |
| `ProcesoSolicitud.vue` | Línea de progreso con las etapas por las que pasó la solicitud. |
| `SolicitudDamnificados.vue` | Lista de familias e integrantes apoiados por la solicitud. |
| `SolicitudDocumentosEdan.vue` | Lista de documentos que ya existen en el EDAN. |
| `ValidacionNecesidades.vue` | Necesidades listas para validar. Solo lectura por ahora. |

---

## 6. Los Stores

Un store es un estado compartido. Si dos pantallas necesitan el mismo dato, lo piden al mismo store y no se duplica la llamada.

### `useRidaStore` — `src/stores/rida.ts`

Estado: `formularios`, `formularioActivo`, `familiaActiva`, `loading`, `guardando`, `error`, `mensaje`, más los catálogos (parentescos, discapacidades, albergues, estados).

Acciones principales:

| Acción | Qué hace |
|---|---|
| `cargarCatalogos()` | Descarga parentescos, discapacidades, albergues y estados. |
| `cargarFormularios(filtros)` | Lista formularios. |
| `cargarMisFormularios()` | Lista solo los del usuario (según su alcance). |
| `crearFormulario(datos)` | Crea uno nuevo. |
| `abrirFormulario(id)` | Carga uno y lo deja como el activo. |
| `cerrarFormulario()` | Libera el formulario activo. |
| `crearFamilia(datos)` / `abrirFamilia(id)` / `eliminarFamilia(id)` | Gestión de familias. |
| `crearIntegrante` / `actualizarIntegrante` / `eliminarIntegrante` | Gestión de integrantes. |
| `crearUbicacion` | Registra la dirección de la familia. |

### `useSolicitudesStore` — `src/stores/solicitudes.ts`

Estado: `solicitudes`, `total`, `solicitud`, `checklist`, `documentos`, `modalidades`, `etapas`, `necesidadesFormulario`, `consolidado`, `consolidadoResumen`, `consolidadoParcial`, entre otros.

| Acción | Qué hace |
|---|---|
| `listar(filtros)` | Bandeja paginada. |
| `cargarDetalle(id)` | Carga una solicitud con su checklist y documentos. |
| `crear` / `actualizar` / `eliminar` | Alta, edición y baja. |
| `subirDocumento` / `eliminarDocumento` | Gestión de soportes. |
| `transicionar(id, accion, payload)` | Mueve la solicitud de etapa (enviar a revisión, aprobar, rechazar...). |
| `aprobarNivel(id, nivel, datos)` | Registra la aprobación u observación de un nivel. |
| `cargarNecesidades(idFormulario)` | Necesidades del formulario, para la validación. |
| `cargarConsolidado()` | Calcula el consolidado recorriendo solicitudes. |
| `limpiarConsolidado()` / `limpiar()` | Limpian memoria antes de salir de la pantalla. |

Getters útiles: `esBorrador`, `esEditable`, `requisitosPendientes`, `puedeCargarDocumentos`.

### Otros dos stores

- **`useRidaEventosStore`** — eventos, estados, localities, EDAN aprobados, y la lógica de habilitar / cerrar / anular.
- **`useRidaNecesidadesStore`** — catálogos de categorías y artículos, y CRUD de necesidades.

---

## 7. Endpoints que consume el frontend

Todos cuelgan de `/api/v2`. La documentación completa del backend está en `RIDA_API.md`.

### Empadronamiento — `src/api/rida.ts`

| Método | Ruta | Para qué |
|---|---|---|
| GET | `/rida/empadronamiento/formularios` | Listar formularios |
| GET | `/rida/empadronamiento/formularios/mis` | Los formularios del usuario |
| POST | `/rida/empadronamiento/formularios` | Crear formulario |
| GET | `/rida/empadronamiento/formularios/{id}` | Ver un formulario |
| PUT / DELETE | `/rida/empadronamiento/formularios/{id}` | Editar / borrar |
| GET / POST | `/rida/empadronamiento/formularios/{id}/familias` | Listar / crear familias |
| GET / PUT / DELETE | `/rida/empadronamiento/familias/{id}` | Ver / editar / borrar familia |
| GET / POST | `/rida/empadronamiento/familias/{id}/integrantes` | Listar / crear integrantes |
| GET / PUT / DELETE | `/rida/empadronamiento/integrantes/{id}` | Ver / editar / borrar integrante |
| GET / POST | `/rida/empadronamiento/familias/{id}/ubicaciones` | Direcciones de la familia |
| PUT / DELETE | `/rida/empadronamiento/ubicaciones/{id}` | Editar / borrar dirección |
| GET | `/rida/empadronamiento/personas/buscar` | Buscar personas |
| GET | `/rida/empadronamiento/cat-parentesco` | Catálogo de parentescos |
| GET | `/rida/empadronamiento/cat-tipo-discapacidad` | Catálogo de discapacidades |
| GET | `/rida/empadronamiento/cat-tipo-albergue` | Catálogo de albergues |
| GET | `/rida/empadronamiento/cat-estado-formulario` | Estados de formulario |

### Eventos — `src/api/ridaEventos.ts`

| Método | Ruta | Para qué |
|---|---|---|
| GET | `/rida/evento/cat-estado-evento` | Catálogo de estados |
| GET | `/rida/edan-aprobados` | EDAN listos para habilitar |
| GET | `/rida/eventos` | Listar eventos |
| GET | `/rida/evento/{id}` | Ver un evento |
| POST | `/rida/evento/{idEdan}/habilitar` | Habilitar un EDAN |
| POST | `/rida/evento/{id}/cerrar` | Cerrar el evento |
| POST | `/rida/evento/{id}/anular` | Anular por error |
| GET | `/rida/evento/{id}/localidades` | Localidades del evento |

### Necesidades — `src/api/ridaNecesidades.ts`

| Método | Ruta | Para qué |
|---|---|---|
| GET | `/rida/necesidades/cat-categorias` | Categorías de ayuda |
| GET | `/rida/necesidades/cat-articulos` | Artículos |
| GET | `/rida/necesidades/familias/{id}/necesidades` | Necesidades de una familia |
| GET | `/rida/necesidades/formularios/{id}/necesidades` | Necesidades de un formulario |
| POST | `/rida/necesidades/formularios/{id}/necesidades` | Crear necesidad en bloque |
| PUT / DELETE | `/rida/necesidades/necesidades/{id}` | Editar / borrar |

### Solicitudes — `src/api/solicitudes.ts`

| Método | Ruta | Para qué |
|---|---|---|
| GET | `/rida/solicitudes` | Listar (paginado) |
| GET | `/rida/solicitudes/{id}` | Ver detalle |
| POST / PUT / DELETE | `/rida/solicitudes[/{id}]` | Crear / editar / borrar |
| GET | `/rida/solicitudes/{id}/checklist` | Requisitos de la modalidad |
| GET / POST | `/rida/solicitudes/{id}/documentos` | Listar / subir soportes |
| DELETE | `/rida/solicitudes/{id}/documentos/{idDoc}` | Borrar un soporte |
| POST | `/rida/solicitudes/{id}/{accion}` | Cambiar de etapa |
| PUT | `/rida/solicitudes/{id}/aprobacion/{nivel}` | Aprobar u observar |
| GET | `/rida/solicitudes/repositorio/rida/formularios/{id}/documentos` | Documentos que ya trae el EDAN |

---

## 8. Reglas de negocio

### Las etapas de una solicitud

Una solicitud avanza por etapas. La línea de progreso de arriba del expediente las muestra agrupadas en tres bloques: preparación, análisis y decisión.

Definidas en `src/utils/solicitudes.ts` como `GRUPOS_PROCESO`.

Estados finales: `RECHAZADA` y `CERRADA`. Una vez en uno de ellos, la solicitud ya no se mueve.

### Los niveles de aprobación

| Nivel | Quién aprueba |
|---|---|
| `ugr` | Unidad de Gestión Regional |
| `alcalde` | Alcalde |
| `dgr` | Director de Gestión Regional |
| `videcid` | VIDECI Departamental |
| `direccion` | Dirección |

Solo los niveles de revisión departamental y nacional usan la acción de *Observar* con nota obligatoria.

> Esta es la **cadena canónica por defecto**. La cadena real es **configurable
> por modalidad de ayuda** y puede ser más corta (p. ej. 3 niveles): ver
> `rida.aprobacion_cadena` y la resolución `resolver_cadena()` en
> [`APROBACIONES_RIDA.md`](./APROBACIONES_RIDA.md) §2.1.
>
> La especificación completa (estados, reglas, API) está en ese mismo documento
> — **pendiente para el backend**. Mientras no exista `GET …/aprobacion`, el
> frontend deriva los estados de los 5 booleanos `aprobUgr`…`aprobDireccion` de
> la cabecera (`estadoNiveles()` en `src/utils/solicitudes.ts`), recorriéndolos
> según la cadena activa (semilla de 5 si el backend aún no la expone).

### Los requisitos de una modalidad

Cada modalidad de ayuda define qué documentos hay que presentar. Sestor de dos tipos:

- **Documentos del EDAN**: se muestran, pero no se suben aquí. Ya existen en el EDAN.
- **La carta/nota de solicitud**: es el único documento que el usuario sube desde SINAGER-SAT.

La función `esRequisitoNotaSolicitud()` identifica cuál de los requisitos es la carta. Es la que se abre en `SubirRequisitoModal`.

### Formato del código de solicitud

```
SOL-AAAA-000000
│    │       └── número consecutivo
│    └────────── año
└────────────── siempre empieza con SOL
```

---

## 9. Estilos

No hay librería de componentes. Toda la interfaz es CSS propio más algunos SVG dibujados a mano.

**Paleta RIDA** (definida en `src/styles/global.css`):

| Variable | Valor | Uso |
|---|---|---|
| `--rida` | `#2980B9` | Azul principal del módulo |
| `--rida-accent` | `#0284C7` | Azul de apoyo |
| `--rida-light` | `#F0F9FF` | Fondos suaves |
| `--rida-dark` | `#0C4A6E` | Textos y bordes fuertes |

Además se usan las variables globales `--gray-*`, `--radius*`, `--shadow*`, `--success-*`, `--danger-*`, `--warning-*`, `--info-*`.

Cada vista lleva su propio `<style scoped>`. Los modales y botones compartidos (`mi-modal`, `mi-field`, `btn-primary`, `btn-danger`) vienen de estilos globales.

---

## 10. Cómo levantar el proyecto

```bash
npm install
npm run dev          # servidor de desarrollo
npm run build        # compilar para producción
```

**Verificación de tipos** (conviene correrla antes de entregar):

```bash
npx vue-tsc --noEmit -p tsconfig.app.json
```

> **Si el build se queda sin memoria**, agrégale más espacio a Node antes de correrlo:
> ```powershell
> $env:NODE_OPTIONS="--max-old-space-size=8192"
> npm run build
> ```
> Esto ya pasó en este proyecto varias veces; no es un error del código.

**Guardar archivos:** siempre en **UTF-8 sin BOM**. En Windows PowerShell 5.1 el comando `Set-Content -Encoding UTF8` introduce basura y rompe los acentos. Si ves textos donde una palabra de tres o cuatro letras aparece con caracteres raros, es eso.

---

## 11. Lo que todavía no funciona

Estas limitaciones están documentadas en el propio código, no son errores del frontend:

| # | Qué falta | Efecto en pantalla | Qué haría falta |
|---|---|---|---|
| 1 | **Endpoint de consolidación** | El consolidado se calcula en el navegador y se corta a 60 solicitudes. Puede estar incompleto. | `GET /rida/solicitudes/consolidado` |
| 2 | **Validación de necesidades** | La sección 4 es solo lectura; no se puede marcar una necesidad como válida u observada. | `PATCH /rida/solicitudes/{id}/necesidades/{idNecesidad}` |
| 3 | **Logística de entrega** | La sección 5 dice "No disponible". | Módulos de orden de atención, almacén, inventario, despacho y recepción. |
| 4 | **Familias por formulario** | `GET /formularios/{id}/familias` devuelve error 500. Se usa el formulario completo como atajo. | Corregir en el backend. |
| 5 | **Menú del consolidado** | El ítem del consolidado incluye al rol 5, pero la sección completa se oculta para ese rol. | Ajustar `canRida` o el `visible` del ítem en `AppLayout.vue`. |
| 6 | **Rutas sin protección** | Cualquier usuario con la URL puede abrir un expediente que no le corresponde. | Agregar `meta.excluirRoles` o validar el alcance en el router. |

---

## 12. Cómo se escriben cosas nuevas en este módulo

**Reglas que conviene seguir:**

1. **No llames al backend desde una vista.** Crea el método en `src/api/`, la acción en el store, y desde la vista llama a la acción.
2. **Usa `toCamelCase` / `toSnakeCase`.** El backend habla en `snake_case`; el frontend trabaja en `camelCase`. La capa API hace la traducción. No la hagas a mano.
3. **Respeta el alcance geográfico.** Usa `alcance()` en el store de solicitudes o `mergeScopeParams()` en las búsquedas. Así el usuario nunca ve datos fuera de su zona.
4. **Muestra los errores al usuario.** Todo store tiene `error` y `mensaje`; acción `notificar` / `avisar`. No dejes silencios.
5. **Protege las acciones destructivas** con `ConfirmDialog`.
6. **Cierra el store al salir.** Llama a `limpiar()` o `cerrarFormulario()` en `onBeforeUnmount` para no dejar datos de un usuario en memoria al ver el siguiente.

---

## 13. Glosario

| Término | Significado |
|---|---|
| **RIDA** | El módulo de empadronamiento y ayuda. |
| **EDAN** | Registro previo de damnificados. Viene de otra aplicación y es la fuente de los eventos. |
| **Evento** | Un desastre o emergencia habilitada para empadronamiento. Es el nivel más alto. |
| **Formulario** | El empadronamiento de una localidad dentro de un evento. |
| **Familia** | Un grupo de personas empadronado en un formulario. |
| **Integrante** | Una persona dentro de una familia. |
| **Necesidad** | La categoría de ayuda que una familia requiere (artículo, cantidad, prioridad y estado se quitaron del alta). |
| **Modalidad** | El tipo de ayuda que se está solicitando. |
| **Etapa** | En qué punto del proceso está la solicitud. |
| **Nivel de aprobación** | Quién tiene que autorizar antes de continuar. |
| **Consolidado** | La suma de todo lo que se pidió en un departamento o en el país. |
| **Alcance** | La zona geográfica que le corresponde ver a un usuario según su rol. |
| **Punto municipal / provincial** | Los roles que empadronan en campo (6, 7 y 8). |
| **VIDECI** | La oficina que coordina la ayuda. Departamental (3) y Nacional (9). |

---

## 14. Reporte de necesidades e integrantes por familia (PDF + Excel)

Generado **100% en el cliente** con el mismo motor vectorial del EDAN
(`DOCUMENTACION_PDF_EDAN_VECTORIAL.md`), con tema RIDA «Azul Humanitario».
Hay **tres niveles** de reporte:

| Nivel | Entrada | Archivo generado | Contenido |
|---|---|---|---|
| **Formulario (comunidad)** | `RidaFormularioDetailView` → hero "Reporte PDF" / "Excel" (única entrada del nivel; sin botones por familia) | `RIDA_Formulario_{id}_necesidades_familias.pdf/.xlsx` | ① datos ② resumen ③ necesidades por categoría ④ detalle por familia. |
| **RIDA (nivel comunidad)** | `RidaEventoDetailView` → "Reporte PDF a nivel comunidad"; botón "PDF" por fila de comunidad | `RIDA_Evento_{id}_comunidades.pdf` | ① datos del RIDA ② resumen ③ resumen por comunidad ④ necesidades por categoría ⑤ bloque por comunidad con todas sus familias. |
| **Municipio (por tipo de evento)** | `RidaEventosView` (`/sinagersat/rida/eventos`) → "Reporte municipal PDF" (usa el municipio del filtro o pide elegir si hay varios); también `RidaEventoDetailView` → "Resumen municipal" → `RidaMunicipioResumenView` (`/sinagersat/rida/municipio/{id}`) → "Reporte PDF" | `RIDA_Municipio_{nombre}.pdf` | ① datos del municipio ② resumen municipal ③ resumen por tipo de evento ④ por tipo: sus RIDAs (tabla) + necesidades por categoría. |

| Pieza | Archivo | Qué hace |
|---|---|---|
| Motor PDF | `src/services/ridaPdfMake.ts` | pdfmake 0.3.11; LETTER con bandas de header (logos + título, parametrizable por reporte) y footer (etiqueta + código + `N de M` + sello); fuentes Roboto vía `addFontContainer` (no `pdfMake.vfs`). |
| Datos de reportes | `src/services/ridaReporteDatos.ts` | Carga compartida: `cargarComunidad(idFormulario)` (familias embebidas + necesidades `todos: true`), `comunidadesDeEvento(evento)`, `gruposPorTipo(...)`. Tolerante: una comunidad que falla se omite. |
| Vista previa | `src/components/rida/RidaReporteModal.vue` | pdfjs-dist → canvas por página (worker `new URL(...)`), botón "Descargar PDF". |
| Excel | `src/utils/exportExcelRida.ts` | xlsx (`aoa_to_sheet`): hojas *Resumen*, *Familias*, *Integrantes*, *Necesidades*. |
| Resumen municipal | `src/views/RidaMunicipioResumenView.vue` | La misma información de todo el municipio: KPIs + por tipo de evento (tabla de RIDAs + chips de categorías), con su propio PDF. Ruta `rida/municipio/:id` (llegada desde el detalle de un RIDA). |

- **Datos**: `ridaService.obtenerFormulario(id)` (familias embebidas; el
  endpoint `/familias` da 500, §11.4) + necesidades completas por
  `listarPorFormularioPaginado(id, { todos: true })`. A nivel RIDA/municipio se
  cargan las comunidades de todas las localidades en paralelo, con fallos
  silenciosos por comunidad.
- **Necesidades = sólo categorías** (modelo actual); todos los reportes
  agregan por categoría (`resumenPorCategoria`).
- **API del módulo**: `generar/descargar PdfReporte{Formulario,Familia,Evento,Municipio}`;
  helpers exportados (`edadAnos`, `condicionIntegrante`, `categoriasPorFamilia`,
  `resumenPorCategoria`) reutilizados por el Excel y la vista municipal.
- Nota: pdfmake + pdfjs + xlsx viven en el chunk compartido `ridaPdfMake`
  (carga perezosa, sólo en las vistas RIDA).

---

## Archivos relacionados

| Documento | Contenido |
|---|---|
| `RIDA_API.md` | Documentación de los endpoints del backend. |
| `README.md` | Descripción general del proyecto. |
| `EDAN_V2.md` | Documentación del módulo EDAN. |
