# RIDA — Diagramas de flujo (estado actual)

Documento de referencia visual del módulo **RIDA** de SINAGER-SAT: cómo nace un
evento, cómo se crea una solicitud de ayuda, cómo avanza por etapas y cómo
funcionan los dos motores de aprobación (visaciones de la solicitud y flujo de
ayuda humanitaria).

> **Fuente:** este documento refleja el **código y los contratos actuales** del
> frontend (`src/views/Rida*.vue`, `src/utils/solicitudes.ts`,
> `src/utils/bandejasRida.ts`, `src/api/solicitudes.ts`) y los contratos de
> backend en `APROBACIONES_RIDA.md`, `AYUDA_HUMANITARIA_BACKEND.md` y
> `ARQUITECTURA_AYUDA_HUMANITARIA.md`.
>
> **Convención de color de los nodos:** en los diagramas de flujo, los nodos con
> la marca _(pendiente backend)_ corresponden a piezas que el backend todavía no
> expone y que el frontend muestra como "pendiente".

---

## 0. Índice

1. [Jerarquía de datos del RIDA](#1-jerarquía-de-datos-del-rida)
2. [Habilitación del RIDA y creación de la solicitud](#2-habilitación-del-rida-y-creación-de-la-solicitud)
3. [Ciclo de vida de la solicitud (etapas y acciones)](#3-ciclo-de-vida-de-la-solicitud-etapas-y-acciones)
4. [Motor de visaciones RIDA (5 niveles, cadena no estricta)](#4-motor-de-visaciones-rida)
5. [Motor de Ayuda Humanitaria (7 niveles, secuencial) y motor de cálculo](#5-motor-de-ayuda-humanitaria)
6. [Bandejas por rol](#6-bandejas-por-rol)
7. [Secuencia API (frontend → backend)](#7-secuencia-api)
8. [Mapa de rutas del frontend](#8-mapa-de-rutas-del-frontend)
9. [Pendientes y notas](#9-pendientes-y-notas)

---

## 1. Jerarquía de datos del RIDA

El RIDA (Registro de Daños y Análisis de Necesidades) es un **evento** que agrupa
formularios de empadronamiento por localidad; estos contienen las familias y sus
integrantes/necesidades. Sobre ese universo se crean **solicitudes de ayuda**.

```mermaid
flowchart TD
    EDAN["EDAN — evaluación de daños"]
    RIDA["RIDA — evento de atención"]
    FORM["Formulario de empadronamiento (por localidad)"]
    FAM["Familia empadronada"]
    INT["Integrante"]
    NEC["Necesidad registrada"]
    SOL["Solicitud de ayuda (1 por municipio y modalidad)"]
    MOT["Motor de aprobaciones (cadena de niveles)"]
    DET["Detalle funcional por paso (evaluación, artículos, orden, acta)"]

    EDAN -->|"aprobado (4 niveles EDAN)"| RIDA
    RIDA --> FORM
    FORM --> FAM
    FAM --> INT
    FAM --> NEC
    RIDA --> SOL
    SOL --> MOT
    SOL --> DET

    classDef motor fill:#eef,stroke:#557,stroke-width:1px;
    class MOT motor;
```

- El **expediente de ayuda** *es* una `solicitud` (no hay tabla nueva); el evento
  RIDA y el municipio se resuelven por
  `solicitud → formulario → localidad → evento_rida → municipio/departamento`.
- `RidaEventosView.vue` lista los eventos RIDA; `RidaEventoDetailView.vue` muestra
  el detalle por evento y sus formularios.

---

## 2. Habilitación del RIDA y creación de la solicitud

Un evento RIDA queda **habilitado** cuando su EDAN está aprobado. Desde el
detalle del evento se abre la fase **"Ayuda humanitaria"**, se suben dos PDFs
(Solicitud de asistencia + Informe de validación) y se crea la solicitud, que
entra al circuito de revisión.

```mermaid
flowchart TD
    A["EDAN aprobado"] --> B["RIDA habilitado"]
    B --> C["RidaEventosView — lista de eventos RIDA"]
    C --> D["RidaEventoDetailView — rida/evento/:id"]
    D --> E{"Fase de atención:<br/>Crear solicitud a"}
    E -->|"Ayuda humanitaria"| F["Modal: subir 2 PDFs<br/>(Solicitud de asistencia + Informe de validación)"]
    E -->|"Respuesta inmediata"| E
    F --> G["enviarSolicitud()"]
    G --> H{"¿Ya existe solicitud<br/>para el municipio?"}
    H -->|"sí (desde ?solicitud=)"| K["Reutiliza el idSolicitud existente"]
    H -->|"no"| I["crear({ idEventoRida, idModalidad: 'Ayuda Humanitaria' })"]
    I --> J["transicionar(idSolicitud, 'enviar')<br/>(roles de gestión 6 / 7 / 8)"]
    J --> K
    K --> L["irAlMotor() → rida/evento/:id/ayuda-humanitaria?solicitud=…"]
    L --> M["Detalle en modoAyuda: encabezado + documentos, sin botones de acción"]
```

**Puntos clave** (`RidaEventoDetailView.vue`):

- `modoAyuda` se activa con la ruta `rida-evento-ayuda-humanitaria` (`:563`).
- Una **sola solicitud por evento/municipio**: si ya existe, se reutiliza en vez
  de duplicarla (`:906`).
- La modalidad "Ayuda Humanitaria" se resuelve del catálogo, nunca se asume
  (`:912`).
- Al crear, si el rol es de gestión (`6`, `7`, `8`) se envía a revisión
  automáticamente (`:933`).

---

## 3. Ciclo de vida de la solicitud (etapas y acciones)

La solicitud recorrió el flujo de 17 etapas de `cat-etapas`, agrupadas para el
usuario en **8 grupos de proceso** (`GRUPOS_PROCESO`). Cada transición se dispara
con `POST /rida/solicitudes/{id}/{accion}`.

### 3.1 Máquina de etapas

```mermaid
stateDiagram-v2
    [*] --> BORRADOR
    BORRADOR --> ENVIADA: enviar (gestión 6/7/8)
    ENVIADA --> EN_REVISION: revisar (revisión 3/9)
    ENVIADA --> OBSERVADA: observar
    EN_REVISION --> VALIDADA: validar
    EN_REVISION --> OBSERVADA: observar
    OBSERVADA --> ENVIADA: corregir (gestión 6/7/8)
    VALIDADA --> EN_APROBACION: iniciar-aprobacion (revisión 3/9)
    VALIDADA --> RECHAZADA: rechazar
    EN_APROBACION --> APROBADA: toda la cadena de visaciones aprobada
    EN_APROBACION --> RECHAZADA: rechazar
    APROBADA --> AUTORIZADA: autorizar (revisión)
    AUTORIZADA --> CERRADA: cerrar
    ENTREGADA --> CERRADA: cerrar
    RECHAZADA --> [*]
    CERRADA --> [*]
```

> Las etapas `EN_PREPARACION`, `PREPARADA`, `DESPACHADA`, `EN_TRANSITO`,
> `RECIBIDA`, `EN_DISTRIBUCION` existen en `cat-etapas` pero **el backend aún no
> expone los pasos 7–8** que las mueven (`GRUPOS_PROCESO[].pendienteBackend`).
>
> `CORREGIDA` es una etapa intermedia del grupo de validación departamental; el
> frontend no ofrece acciones sobre ella, así que en el diagrama el reingreso a
> revisión se muestra directo desde `OBSERVADA`.

### 3.2 Grupos de proceso (lo que ve el usuario)

```mermaid
flowchart LR
    G1["Necesidades<br/>BORRADOR · ENVIADA"]
    G2["Validación departamental<br/>EN_REVISION · OBSERVADA · CORREGIDA · VALIDADA"]
    G3["Revisión nacional<br/>EN_APROBACION"]
    G4["Orden de atención<br/>APROBADA (pendiente backend)"]
    G5["Almacén<br/>EN_PREPARACION · PREPARADA (pendiente backend)"]
    G6["Despacho<br/>DESPACHADA · EN_TRANSITO (pendiente backend)"]
    G7["Recepción<br/>RECIBIDA · EN_DISTRIBUCION (pendiente backend)"]
    G8["Cierre<br/>ENTREGADA · CERRADA (pendiente backend)"]

    G1 --> G2 --> G3 --> G4 --> G5 --> G6 --> G7 --> G8
```

### 3.3 Acciones por etapa y quién puede ejecutarlas

| Etapa actual | Acción (`endpoint`) | Ámbito | Observaciones | Variante |
|---|---|---|---|---|
| `BORRADOR` | Enviar a revisión (`enviar`) | gestión | no | primary |
| `ENVIADA` | Iniciar revisión (`revisar`) | revisión | no | primary |
| `ENVIADA` | Observar (`observar`) | revisión | **sí** | secondary |
| `EN_REVISION` | Validar (`validar`) | revisión | no | primary |
| `EN_REVISION` | Observar (`observar`) | revisión | **sí** | secondary |
| `OBSERVADA` | Corregir (`corregir`) | gestión | no | primary |
| `VALIDADA` | Iniciar aprobaciones (`iniciar-aprobacion`) | revisión | no | primary |
| `VALIDADA` | Rechazar (`rechazar`) | revisión | **sí** | danger |
| `EN_APROBACION` | Rechazar (`rechazar`) | revisión | **sí** | danger |
| `APROBADA` | Autorizar ayuda (`autorizar`) | revisión | no | success |
| `AUTORIZADA` | Cerrar (`cerrar`) | revisión | no | secondary |
| `ENTREGADA` | Cerrar (`cerrar`) | revisión | no | secondary |

**Roles** (`src/utils/solicitudes.ts`):

| Constante | Valor | Rol |
|---|---|---|
| `ROLES_GESTION_SOLICITUDES` | 6, 7, 8 | UGR Municipio, Responsable local, Alcalde |
| `ROLES_REVISION_SOLICITUDES` | 3, 9 | VIDECI Regional, VIDECI Departamental |
| `ROLES_CONSULTA_SOLICITUDES` | 1, 2, 3, 5, 6, 7, 8, 9 | consulta/supervisión |

---

## 4. Motor de visaciones RIDA

Cuando la solicitud pasa a `EN_APROBACION` se crea una fila por nivel de la
**cadena activa de su modalidad** y cada rol visa su nivel con
`PUT /rida/solicitudes/{id}/aprobacion/{nivel}` con el cuerpo
`{ aprobado, observacion? }`.

### 4.1 Cadena de niveles

- **5 niveles canónicos:** `ugr → alcalde → dgr → videcid → direccion`.
- **La cadena es configurable**: un subconjunto ordenado de esos 5 canónicos
  resuelto por `id_modalidad` (`resolver_cadena`). La semilla es la de 5 niveles.
- **Cadena NO estricta:** se pueden **saltar niveles**; el orden solo ordena la
  pantalla y alimenta `estado_global`. Lo único que exige orden es **devolver**.

| Nivel | Label | Roles | Alcance |
|---|---|---|---|
| `ugr` | UGR | 4, 6 | municipio |
| `alcalde` | Alcalde | 8 | municipio |
| `dgr` | DGR Gobernación | 5 | departamento |
| `videcid` | VIDECI Departamental | 9 | departamento |
| `direccion` | VIDECI Regional | 3 | nacional |

### 4.2 Estados de un nivel

```mermaid
stateDiagram-v2
    [*] --> pendiente: iniciar-aprobacion crea la fila
    pendiente --> aprobado: aprobar (aprobado: true)
    pendiente --> observado: otro nivel me devuelve
    observado --> aprobado: corrige y reaprueba
    pendiente --> espera_correccion: devolver al nivel anterior
    aprobado --> espera_correccion: devolver al nivel anterior
    espera_correccion --> pendiente: el nivel anterior reaprueba
    aprobado --> [*]
```

| Estado | Significado |
|---|---|
| `pendiente` | No ha decidido. **Puede decidir en cualquier momento** (cadena no estricta). |
| `aprobado` | El nivel aprobó (`por`/`fecha`). |
| `observado` | Le devolvieron; debe corregir. El motivo está en `observacion`. |
| `espera_correccion` | Devolvió al anterior y espera su corrección. |

### 4.3 Reglas del servidor en cada acción

```mermaid
flowchart TD
    START["PUT /{id}/aprobacion/{nivel}"] --> S1{"¿La solicitud existe?<br/>404 si no"}
    S1 --> A{"¿Está en EN_APROBACION?"}
    A -->|"no — 409"| FIN["Error"]
    A -->|"sí"| B{"¿nivel pertenece a la cadena?<br/>(si no → 400)"}
    B --> C{"aprobado?"}
    C -->|"true (APROBAR)"| D["Marca nivel = aprobado<br/>limpia observacion, guarda por/fecha"]
    C -->|"false (DEVOLVER)"| E{"¿es el primer nivel?<br/>→ 400"}
    E -->|"no"| F{"¿el anterior está aprobado?"}
    F -->|"no → 400"| X1["No hay nada que devolver"]
    F -->|"sí"| O{"observacion >= 10 caracteres?"}
    O -->|"no → 422"| X2["Rechazado"]
    O -->|"sí"| P["anterior → observado<br/>actual → espera_correccion"]

    D --> Q{"¿Toda la cadena aprobada?"}
    Q -->|sí| R["estado_global = aprobado → etapa APROBADA"]
    Q -->|no| S["estado_global = primer nivel no aprobado"]
```

- **Aprobar** un nivel que estaba `observado` devuelve a `pendiente` al nivel que
  lo había devuelto (que quedó en `espera_correccion`).
- **Devolver** no revierte lo que otros niveles aprobaron: solo cambia el nivel
  anterior (a `observado`) y el actual (a `espera_correccion`).
- `estado_global` es **solo un resumen de texto** (el primer nivel no aprobado),
  **no** indica quién puede actuar: con cadena no estricta hay varios a la vez.

### 4.3.1 Ejemplo de flujo (DGR devuelve a Alcalde)

```mermaid
sequenceDiagram
    autonumber
    participant OP as "rol de un nivel"
    participant API as "API /aprobacion"
    participant BD as "rida.aprobaciones_solicitud"

    Note over BD: iniciar-aprobacion → 5 filas 'pendiente'
    OP->>API: PUT ugr {aprobado:true}
    API->>BD: ugr = aprobado
    OP->>API: PUT alcalde {aprobado:true}
    API->>BD: alcalde = aprobado
    OP->>API: PUT dgr {aprobado:false, observacion:"Falta la carta firmada"}
    API->>BD: alcalde = observado · dgr = espera_correccion
    OP->>API: PUT alcalde {aprobado:true} (corrige)
    API->>BD: alcalde = aprobado · dgr = pendiente
    OP->>API: PUT dgr {aprobado:true}
    API->>BD: dgr = aprobado
    Note over BD: …videcid y direccion aprueban → estado_global = aprobado
```

---

## 5. Motor de Ayuda Humanitaria

El expediente de ayuda humanitaria (una `solicitud` de modalidad "Ayuda
Humanitaria") pasa por los **pasos 4–9** de la infografía VIDECI, modelados como
un **motor secuencial de 7 niveles**. El badge de estado es **derivado**, nunca
una columna.

### 5.1 Niveles (secuenciales)

```mermaid
flowchart LR
    E["evaluacion<br/>paso 4"] --> D["determinacion<br/>paso 5"]
    D --> AU["autorizacion<br/>paso 6"]
    AU --> AL["almacen<br/>paso 7a"]
    AL --> DE["despacho<br/>paso 7b"]
    DE --> EN["entrega<br/>paso 8"]
    EN --> CI["cierre<br/>paso 9"]
```

> **A diferencia del motor de visaciones (no estricto)**, este motor es
> **secuencial**: no se puede despachar antes de autorizar. La única libertad es
> **devolver el nivel anterior** con observación.

### 5.2 Reglas

| Regla | Comportamiento |
|---|---|
| **0 · iniciar** | Al pasar la solicitud a `VALIDADA` se crean las filas de la cadena activa en `pendiente`; badge `EN_APROBACION`. |
| **1 · aprobar(nivel)** | El nivel anterior debe estar `aprobado` (si no → `409`). Al aprobar el último → solicitud `CERRADA`. |
| **2 · devolver(nivel)** | `observacion` obligatoria (≥10 caracteres → `422`). El nivel anterior pasa a `observado`; el actual a `espera_correccion`. No se puede devolver desde el primer nivel. |
| **3 · estado_global** | Algún nivel `observado` → `OBSERVADA`; cadena completa → `CERRADA`; si no, badge del primer nivel no aprobado. |

```mermaid
stateDiagram-v2
    [*] --> pendiente: iniciar(solicitud)
    pendiente --> aprobado: aprobar (anterior ya aprobado)
    aprobado --> espera_correccion: devolver al anterior (≥10 caracteres)
    pendiente --> observado: me devolvió el siguiente
    observado --> aprobado: corrige y reaproba
    espera_correccion --> pendiente: el anterior reaprueba
    aprobado --> [*]: toda la cadena → CERRADA
```

**Autorización (rol + alcance):**

| Nivel | Roles | Alcance |
|---|---|---|
| `evaluacion` | 3, 9 | nacional / departamento |
| `determinacion` | 3, 9 | nacional / departamento |
| `autorizacion` | 3 | nacional |
| `almacen` | 9, rol de almacén | departamento |
| `despacho` | 9, rol de almacén | departamento |
| `entrega` | 9 | departamento |
| `cierre` | 3 | nacional |

### 5.3 Motor de cálculo (kits, paso 5)

Tras la evaluación, el **motor de cálculo** determina los artículos por familia
según los kits configurados. El cálculo es transparente (una fila por detalle de
kit) y su resultado se puede ajustar a mano antes de aprobar `determinacion`.
Cuando el backend lo envía, incluye **peso (kg)**, **volumen (m³)** y los
**días de asistencia** (`MotorDeCalculo_Ejemplo.xlsx`).

```mermaid
flowchart TD
    A["POST /expedientes/{id}/motor-calculo"] --> B["sp_EjecutarMotorCalculo<br/>aplica kits de cálculo"]
    B --> C{"Criterio de aplicación del kit"}
    C -->|"POR_FAMILIA"| D["Población = familias"]
    C -->|"POR_INTEGRANTE"| D2["Población = integrantes"]
    C -->|"POR_CONDICION_ESPECIAL"| D3["Población = con condición"]
    D --> E["cantidad = base/día × días × población<br/>(acotada min/máx + redondeo)"]
    D2 --> E
    D3 --> E
    E --> F["Peso/Volumen = cantidad × unitario del artículo"]
    F --> CALC2["CalculoPreview { diasAsistencia, calculados[], articulos[] }"]
    CALC2 --> AP["PUT /{id}/articulos/{id_articulo}<br/>ajuste manual (cantidad, aprobado)"]
    AP --> AP2["Aprobar determinación<br/>PUT /{id}/aprobacion/determinacion"]
```

> `preview` (sin persistir) permite ver el cálculo antes de confirmarlo; el
> `POST` sin `/preview` lo persiste en `solicitud_articulo`.

### 5.4 Acciones de paso (endpoints)

| Acción | Endpoint | Efecto sobre el motor |
|---|---|---|
| Evaluación | `POST /{id}/evaluacion` | aprueba `evaluacion` |
| Cálculo de artículos | `POST /{id}/motor-calculo` | puebla `solicitud_articulo` (no aprueba) |
| Ajuste de artículo | `PUT /{id}/articulos/{id_articulo}` | ajuste manual |
| Autorizar | `POST /{id}/autorizar` | aprueba `autorizacion` |
| Rechazar | `POST /{id}/rechazar` | solicitud `RECHAZADA` (congela el motor) |
| Orden de despacho | `POST /{id}/orden-despacho` | genera orden + aprueba `almacen` |
| Preparar | `POST /{id}/preparar` | mueve la orden a `EN_PREPARACION`/`PREPARADA` |
| Despachar | `POST /{id}/despachar` | aprueba `despacho` |
| Acta de recepción | `POST /{id}/acta-recepcion` | sube acta + aprueba `entrega` |
| Cerrar | `POST /{id}/cerrar` | aprueba `cierre` → solicitud `CERRADA` |

> La **Evaluación** (paso 4) se aprueba o devuelve desde el timeline (botones
> «Aprobar»/«Devolver», visibles solo al rol del nivel). El resto de acciones se
> ejecuta desde un **panel por paso** en el detalle de la solicitud
> (`DeterminacionArticulos`, `AutorizacionAyuda`, `OrdenDespachoAyuda`,
> `EntregaAyuda`, `CierreAyuda`), que lee el turno de `GET /{id}/aprobacion`.

> El nivel `determinacion` se aprueba con
> `PUT /{id}/aprobacion/determinacion {aprobado:true}` tras revisar los artículos.

---

## 6. Bandejas por rol

Cada rol tiene una bandeja en `/sinagersat/rida/bandeja/{slug}` con sus
capacidades (`gestion`, `revision`, `visacion`, `consulta`).

```mermaid
flowchart TD
    LOGIN["Inicio de sesión"] --> ROL{"Rol del usuario"}
    ROL -->|1| B1["admin — Supervisión nacional<br/>(consulta)"]
    ROL -->|2| B2["supervisor — Supervisión nacional<br/>(consulta)"]
    ROL -->|3| B3["videci-regional — Revisión y visación nacional<br/>(revisión + visación)"]
    ROL -->|4| B4["ugr-sectores — Visación UGR<br/>(visación)"]
    ROL -->|5| B5["dgr — Visación DGR<br/>(visación)"]
    ROL -->|6| B6["ugr-municipio — Gestión municipal y visación UGR<br/>(gestión + visación)"]
    ROL -->|7| B7["responsable-local — Gestión municipal<br/>(gestión)"]
    ROL -->|8| B8["alcalde — Gestión municipal y visación UGR<br/>(gestión + visación)"]
    ROL -->|9| B9["videci-departamental — Revisión y visación dep.<br/>(revisión + visación)"]

    B3 --> TURNO["Filtro «A mi turno»:<br/>esMiTurno(s, idRol, cadena) → nivel pendiente/observado"]
    B4 --> TURNO
    B5 --> TURNO
    B6 --> TURNO
    B8 --> TURNO
    B9 --> TURNO
```

**Alcance territorial de las bandejas** (`BandejaRidaBase.vue`):

- Roles `[6, 7, 8]` → **municipio**.
- Roles `[5, 9]` → **departamento**.
- Resto → **nacional**.

---

## 7. Secuencia API

### 7.1 Crear y enviar una solicitud (ROL municipal)

```mermaid
sequenceDiagram
    autonumber
    participant UI as "RidaEventoDetailView"
    participant ST as "stores/solicitudes"
    participant API as "api/solicitudes"

    UI->>ST: cargarCatalogos()
    ST->>API: GET /rida/solicitudes/cat-modalidades
    UI->>ST: crear({ idEventoRida, idModalidad })
    ST->>API: POST /rida/solicitudes
    API-->>ST: Solicitud (idSolicitud)
    UI->>ST: transicionar(idSolicitud, 'enviar')
    ST->>API: POST /rida/solicitudes/{id}/enviar
    UI->>UI: irAlMotor() → modoAyuda
```

### 7.2 Visar una solicitud (ROL de un nivel)

```mermaid
sequenceDiagram
    autonumber
    participant B as "Bandeja (por rol)"
    participant ST as "stores/solicitudes"
    participant API as "api/solicitudes"

    B->>ST: cargarCadena(modalidad)
    ST->>API: GET /rida/solicitudes/cat-cadena-aprobacion
    Note over B: esMiTurno() con la cadena derivada del listado
    B->>ST: aprobarNivel(idSolicitud, nivel, {aprobado:true})
    ST->>API: PUT /rida/solicitudes/{id}/aprobacion/{nivel}
    API-->>ST: máquina completa (cadena, estado_global, aprobaciones)
```

> El listado no trae la máquina por fila: el backend expone la **cadena derivada**
> en `Solicitud.aprobaciones` (fase 2, v2.45+), que es la que consume
> `estadoNiveles` / `esMiTurno`.

---

## 8. Mapa de rutas del frontend

```mermaid
flowchart TD
    EVENTOS["/sinagersat/rida/eventos<br/>RidaEventosView"]
    DETALLE["/sinagersat/rida/evento/:id<br/>RidaEventoDetailView"]
    AYUDA["/sinagersat/rida/evento/:id/ayuda-humanitaria<br/>RidaEventoDetailView (modoAyuda)"]
    FORM["/sinagersat/rida/formulario/:id<br/>RidaFormularioDetailView"]
    MUN["/sinagersat/rida/municipio/:id<br/>RidaMunicipioResumenView"]
    PERSONAS["/sinagersat/rida/personas<br/>RidaPersonasView"]
    AH["/sinagersat/ayuda-humanitaria<br/>AyudaHumanitariaListView (Work Queue)"]
    SOLICITUDES["/sinagersat/solicitudes<br/>SolicitudesView"]
    DETALLE_SOL["/sinagersat/solicitud/:id<br/>SolicitudDetalleView"]
    BANDEJA["/sinagersat/rida/bandeja/:slug<br/>Bandeja del rol"]

    EVENTOS --> DETALLE
    DETALLE --> AYUDA
    DETALLE --> FORM
    DETALLE --> MUN
    PERSONAS --> DETALLE
    AH --> AYUDA
    SOLICITUDES --> DETALLE_SOL
    DETALLE_SOL --> AYUDA

    classDef waiver fill:#ffe,stroke:#aa8;
    class BANDEJA waiver;
```

---

## 9. Pendientes y notas

### 9.1 Pendientes de backend

| Pieza | Estado |
|---|---|
| Motor de visaciones RIDA (`aprobaciones_solicitud`) | **Implementado** |
| Catálogo de cadenas (`cat-cadena-aprobacion`) | **Implementado** |
| Pasos 7–8 de ayuda (almacén, entrega) | **Pendiente** |
| `cat_estado_rida` (badges) y motor de ayuda humanitaria | **Pendiente** |
| Motor de cálculo (`sp_EjecutarMotorCalculo`) | **Pendiente** |

### 9.2 Notas de implementación del frontend

- **`src/api/solicitudes.ts`**: `cadenas()` consume
  `/rida/solicitudes/cat-cadena-aprobacion`; `aprobarNivel()` envía el cuerpo
  canónico `{ aprobado, observacion }`.
- **`src/utils/solicitudes.ts`**: `estadoNiveles()` prioriza
  `reales.aprobaciones` → `solicitud.aprobaciones` (derivada) → flags `aprob_*`
  (legado). `esMiTurno()` detecta el nivel del rol pendiente u observado.
- **Degradación**: si no llega ninguna máquina, se cae a los 5 booleanos
  `aprob_*` de la cabecera; `observado`/`espera_correccion` no son derivables y se
  pintan como `pendiente`.
- **Código muerto** en `SolicitudDetalleView.vue`: el modal "Devolver desde
  {nivel}" ya no se abre y el listado por nivel dejó de renderizarse; solo
  sobrevive el KPI "Validación X/Y".

### 9.3 Documentos alineados

- `APROBACIONES_RIDA.md` §6 y §8 se actualizaron: el endpoint real es
  **`/rida/solicitudes/cat-cadena-aprobacion`** y la bandeja ya consume la
  cadena derivada del listado.
- `ARQUITECTURA_AYUDA_HUMANITARIA.md` §6.1 se actualizó con la ruta real del
  catálogo de cadenas.
