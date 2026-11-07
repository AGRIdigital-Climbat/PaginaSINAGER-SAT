# Backend: Gestión de Ayuda Humanitaria (Work Queue VIDECI)

**Versión:** v1.2
**Base URL:** `/api/v2/ayuda-humanitaria`
**Necesidad:** Centro de trabajo (Work Queue) para el personal de VIDECI donde se
listan todos los expedientes de ayuda humanitaria (RIDA habilitados) y se gestionan
los Pasos 4 al 9 de la infografía VIDECI, en patrón Maestro-Detalle.

---

## 0. Cambios respecto a la v1.0 (decisiones tomadas)

Estas dos decisiones cambian el diseño:

1. **NO se modifica la tabla `solicitud`.** No se le agregan columnas
   (`id_evento_rida`, `id_usuario_asignado`, `fecha_ultimo_cambio_estado`,
   `id_estado_rida`). El expediente de ayuda humanitaria es la propia `solicitud`
   + las tablas nuevas que se describen aquí.
2. **El estado rida no es una columna: es el resultado de un Motor de
   Aprobaciones.** Se crea un motor de niveles (mismo modelo que
   [`APROBACIONES_RIDA.md`](./APROBACIONES_RIDA.md)) donde cada paso 4–9 es un
   nivel con estado propio. El `cat_estado_rida` pasa a ser **catálogo de badges
   derivados**, no un valor almacenado en la solicitud.

Consecuencia: `estado_rida`, `dias_en_estado`, `id_usuario_asignado` y
`fecha_ultimo_cambio_estado` **no se almacenan**: se derivan del motor en cada
lectura (igual que `estado_global` en `APROBACIONES_RIDA.md` §4).

---

## 1. Mapeo del flujo de 9 pasos → niveles del motor

Los pasos 1–3 ya existen (validación departamental de la solicitud). El motor de
ayuda humanitaria arranca en el **paso 4** y termina en el **paso 9**. Cada paso
es un **nivel** del motor.

| Paso VIDECI | Nombre                     | Nivel del motor | Etapa(s) de `cat-etapas` | Estado actual |
|-------------|----------------------------|-----------------|--------------------------|---------------|
| 1           | Recepción                  | —               | `ENVIADA`                | Existe        |
| 2           | Revisión                   | —               | `EN_REVISION`, `OBSERVADA`, `CORREGIDA` | Existe |
| 3           | Validación EDAN            | —               | `VALIDADA`               | Existe        |
| 4           | Evaluación Nacional        | `evaluacion`    | `EN_APROBACION`          | **Nuevo motor** |
| 5           | Determinación de artículos | `determinacion` | `APROBADA`               | **Nuevo motor** |
| 6           | Autorización               | `autorizacion`  | `AUTORIZADA`             | **Nuevo motor** |
| 7           | Almacén / orden de despacho| `almacen` + `despacho` | `EN_PREPARACION`, `PREPARADA`, `DESPACHADA` | **Nuevo motor** |
| 8           | Entrega / acta de recepción| `entrega`       | `RECIBIDA`, `ENTREGADA`  | **Nuevo motor** |
| 9           | Cierre                     | `cierre`        | `CERRADA`                | **Nuevo motor** |

El motor tiene **7 niveles**, en este orden **secuencial**:

```
evaluacion → determinacion → autorizacion → almacen → despacho → entrega → cierre
```

> **A diferencia del motor de visaciones de solicitudes (cadena NO estricta),
> este motor es SECUENCIAL:** no se puede despachar antes de autorizar. La
> única libertad es **devolver el nivel anterior** con observación (regla 2, §4).

---

## 2. Modelo de datos

### 2.1 El expediente (sin tocar `solicitud`)

Un expediente de ayuda humanitaria **es** una `solicitud` de la modalidad
"Ayuda Humanitaria" (`id_modalidad` correspondiente). Como `solicitud` no se
modifica, el **evento RIDA** y el **municipio** se resuelven por la jerarquía ya
existente:

```
solicitud.id_formulario → formulario (empadronamiento) → localidad → evento_rida → municipio/departamento/tipo_evento
```

El endpoint de listado hace ese JOIN. No hace falta ninguna columna nueva en
`solicitud`.

### 2.2 `cat_estado_rida` — catálogo de badges (derivados)

Catálogo de los estados visibles de la Work Queue. **No se guarda en la
solicitud**: es el conjunto de valores que el motor puede derivar (§4, regla 3).

```sql
CREATE TABLE cat_estado_rida (
  id_estado_rida   INT AUTO_INCREMENT PRIMARY KEY,
  codigo           VARCHAR(40) NOT NULL UNIQUE,   -- code que deriva el motor
  nombre           VARCHAR(80) NOT NULL,
  tono             VARCHAR(20) NOT NULL DEFAULT 'neutral',  -- warning|success|info|danger|neutral
  orden            INT NOT NULL DEFAULT 0,
  activo           TINYINT(1) NOT NULL DEFAULT 1
);
```

Semilla:

| `codigo`        | `nombre`         | `tono`    |
|-----------------|------------------|-----------|
| `EN_APROBACION` | En aprobación    | warning   |
| `APROBADA`      | Aprobada         | info      |
| `AUTORIZADA`    | Autorizada       | success   |
| `EN_PREPARACION`| En preparación   | warning   |
| `DESPACHADA`    | Despachada       | info      |
| `ENTREGADA`     | Entregada        | success   |
| `CERRADA`       | Cerrada          | neutral   |
| `OBSERVADA`     | Observada        | warning   |
| `RECHAZADA`     | Rechazada        | danger    |

### 2.3 El Motor de Aprobaciones

Dos tablas, mismo diseño que `APROBACIONES_RIDA.md` (§2). **La config es por
modalidad**; la instancia es **por solicitud**.

**a) Configuración de la cadena** (qué niveles participan y en qué orden):

```sql
CREATE TABLE rida.aprobacion_cadena_ayuda (
  id_cadena     BIGSERIAL PRIMARY KEY,
  id_modalidad  INTEGER NULL REFERENCES rida.cat_modalidad (id_modalidad) ON DELETE CASCADE,
  nivel         VARCHAR(20) NOT NULL
                CHECK (nivel IN ('evaluacion','determinacion','autorizacion',
                                 'almacen','despacho','entrega','cierre')),
  orden         SMALLINT NOT NULL,
  activo        BOOLEAN  NOT NULL DEFAULT TRUE,
  UNIQUE (id_modalidad, nivel)
);
```

> `id_modalidad = NULL` = cadena por defecto (los 7 niveles). Si una modalidad
> de ayuda necesita menos hitos, se define su propia cadena. El orden debe
> respetar el orden semántico de §1.

**b) Instancia del motor** (una fila por nivel por expediente):

```sql
CREATE TABLE rida.aprobaciones_ayuda_humanitaria (
  id_aprobacion  BIGSERIAL PRIMARY KEY,
  id_solicitud   BIGINT      NOT NULL REFERENCES rida.solicitud (id_solicitud) ON DELETE CASCADE,
  nivel          VARCHAR(20) NOT NULL
                 CHECK (nivel IN ('evaluacion','determinacion','autorizacion',
                                  'almacen','despacho','entrega','cierre')),
  estado         VARCHAR(20) NOT NULL DEFAULT 'pendiente'
                 CHECK (estado IN ('pendiente','aprobado','observado','espera_correccion')),
  observacion    TEXT,
  por            INTEGER     REFERENCES usuarios.usuario (id_usuario),
  fecha          TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (id_solicitud, nivel)
);
```

| Campo | Cómo se llena | Descripción |
|---|---|---|
| `id_solicitud` | Automático | El expediente. `ON DELETE CASCADE`. |
| `nivel` | Al iniciar el motor | Uno de los 7 códigos de §1. |
| `estado` | **Solo el servidor** | `pendiente` / `aprobado` / `observado` / `espera_correccion` (§3). |
| `observacion` | Servidor al **devolver** | Motivo; solo vive en el nivel `observado`. |
| `por` | Servidor (token JWT) | Quién hizo la última acción en ese nivel. |
| `fecha` | Servidor | Cuándo. `CURRENT_TIMESTAMP` en cada UPDATE. |

> **Secciones opcionales por paso:** las tablas de §2.4 (`solicitud_evaluacion`,
> `solicitud_articulo`, `orden_despacho`, `acta_recepcion`) guardan el detalle
> funcional de cada paso; el **estado** del paso vive en el motor, no en ellas.

### 2.4 Tablas de detalle por paso (no tocan `solicitud`)

**Paso 5 — `solicitud_articulo`** (determinación de artículos / motor de cálculo):

```sql
CREATE TABLE solicitud_articulo (
  id_solicitud_articulo INT AUTO_INCREMENT PRIMARY KEY,
  id_solicitud          INT NOT NULL,
  id_articulo           INT NOT NULL,
  cantidad              DECIMAL(12,2) NOT NULL DEFAULT 0,
  unidad                VARCHAR(30) NULL,
  aprobado              TINYINT(1) NOT NULL DEFAULT 0,
  fuente                VARCHAR(20) NOT NULL DEFAULT 'motor',  -- motor | manual
  observaciones         VARCHAR(500) NULL,
  fecha                 TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_sa_solicitud FOREIGN KEY (id_solicitud) REFERENCES solicitud(id_solicitud),
  CONSTRAINT fk_sa_articulo  FOREIGN KEY (id_articulo)  REFERENCES rida_articulo(id_articulo),
  UNIQUE KEY uq_sa_solicitud_articulo (id_solicitud, id_articulo)
);
```

**Paso 4 — `solicitud_evaluacion`** (evaluación nacional):

```sql
CREATE TABLE solicitud_evaluacion (
  id_solicitud_evaluacion INT AUTO_INCREMENT PRIMARY KEY,
  id_solicitud            INT NOT NULL,
  id_usuario_tecnico      INT NULL,      -- técnico VIDECI a cargo
  observaciones           TEXT NULL,
  fecha                   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_se_solicitud FOREIGN KEY (id_solicitud) REFERENCES solicitud(id_solicitud)
);
```

**Paso 7 — `orden_despacho`**:

```sql
CREATE TABLE orden_despacho (
  id_orden_despacho  INT AUTO_INCREMENT PRIMARY KEY,
  id_solicitud       INT NOT NULL,
  nro_orden          VARCHAR(40) NOT NULL,   -- OD-2026-0001
  id_almacen         INT NULL,
  estado             VARCHAR(30) NOT NULL DEFAULT 'GENERADA', -- GENERADA|EN_PREPARACION|PREPARADA|DESPACHADA
  serie              VARCHAR(200) NULL,      -- JSON de artículos a despachar
  fecha_generacion   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_od_solicitud FOREIGN KEY (id_solicitud) REFERENCES solicitud(id_solicitud)
);
```

**Paso 8 — `acta_recepcion`**:

```sql
CREATE TABLE acta_recepcion (
  id_acta_recepcion INT AUTO_INCREMENT PRIMARY KEY,
  id_orden_despacho INT NOT NULL,
  id_documento      INT NULL,              -- PDF en el repositorio
  firmas            JSON NULL,             -- [{nombre, ci, cargo, fecha}]
  observaciones     TEXT NULL,
  fecha             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ar_orden FOREIGN KEY (id_orden_despacho) REFERENCES orden_despacho(id_orden_despacho)
);
```

### 2.5 Valores derivados (NO son columnas)

| Campo del contrato | Cómo se deriva |
|---|---|
| `estado` (badge)        | `estado_global` del motor (§4, regla 3). |
| `dias_en_estado`        | Días desde `fecha` del **nivel no aprobado** actual (o `MAX(fecha)` si ya cerró). |
| `fecha_ultimo_cambio_estado` | `MAX(fecha)` de `aprobaciones_ayuda_humanitaria` del expediente. |
| `id_usuario_asignado` / `nombre_tecnico` | `por` del nivel actualmente accionable (primer `pendiente`/`observado`). |
| `tiene_motor`           | `EXISTS` una fila en `solicitud_articulo` del expediente. |

> Reiniciar `dias_en_estado` es automático: al moverse a otro nivel cambia el
> nivel accionable y con él su `fecha`.

### 2.6 Motor de cálculo (paso 5) — contrato de `motor-calculo`

> El OpenAPI **no declara** el schema de respuesta de `motor-calculo`. La forma
> de abajo es la que consume el frontend (`src/types/ayudaHumanitaria.ts`),
> derivada del modelo de `MotorDeCalculo_Ejemplo.xlsx` y de los esquemas de kits.
> Análisis completo en `AYUDA_HUMANITARIA_MOTOR_CALCULO.md`.

**Request:** `POST /{id_solicitud}/motor-calculo` con
`MotorCalculoRequest { forzar: boolean = false }` (`forzar` = recalcular también
sobre filas `fuente='manual'`). `POST /{id_solicitud}/motor-calculo/preview`
calcula **sin persistir**.

**Response (`CalculoPreview`, camelCase):**

```json
{
  "id_solicitud": 101,
  "persistido": false,
  "dias_asistencia": 30,
  "calculados": [
    {
      "id_regla": 3, "nombre_regla": "Ración alimentaria estándar Altiplano",
      "criterio_aplicacion": "POR_FAMILIA", "id_detalle_regla": 12,
      "id_articulo": 7, "articulo": "Arroz", "unidad": "kilo",
      "cantidad_base_diaria": "0.25", "dias_duracion": 30,
      "poblacion": 45, "cantidad": "337.5",
      "peso_unitario_kg": "1", "peso_total_kg": "337.5",
      "volumen_unitario_m3": "0.001", "volumen_total_m3": "0.3375"
    }
  ],
  "articulos": [
    {
      "id_articulo": 7, "articulo": "Arroz", "unidad": "kilo",
      "cantidad": "337.5", "id_regla": 3, "detalles": 1,
      "fuente": "motor", "aprobado": true, "observaciones": null,
      "peso_total_kg": "337.5", "volumen_total_m3": "0.3375"
    }
  ]
}
```

| Campo | Tipo | Origen |
|---|---|---|
| `id_solicitud` | int\|null | `solicitud.id_solicitud`. |
| `persistido` | bool | `true` en el `POST` sin `/preview`. |
| `dias_asistencia` | int\|null | **Parámetro global** (días del cálculo). Confirmar con backend. |
| `calculados[]` | fila por detalle de kit | Transparencia del motor. |
| `articulos[]` | total por artículo | Lo que se persiste en `solicitud_articulo`. |
| `localidades[]` | opcional | Tabla por localidad+artículo del Excel. |

**Decimales:** el backend los envía como **string** (p. ej. `"0.25"`), tanto en
`cantidad_base_diaria` (kits) como en `peso_unitario_kg` (catálogo de artículos).
El frontend coacciona con `Number()` y tolera campos ausentes.

**Fórmula** (modelo del Excel):

```
cantidad        = cantidad_base_diaria × factor_población × días   (acotada min/máx + redondeo)
peso_total_kg   = cantidad × peso_unitario_kg
volumen_total_m3= cantidad × volumen_unitario_m3
```

- `factor_población` según `criterio_aplicacion`: familias (`POR_FAMILIA`),
  integrantes (`POR_INTEGRANTE`) o integrantes con condición (`POR_CONDICION_ESPECIAL`).
- Kits/reglas: `GET/POST /ayuda-humanitaria/reglas-calculo`
  (`ReglaCalculoKitResponse` + `DetalleParametroKitResponse`).
- Catálogo de artículos: `GET /rida/necesidades/cat-articulos`
  (`CatArticuloResponse`, incluye `peso_unitario_kg`; **sin** volumen).

**Administración de reglas (frontend):** el catálogo «Reglas del motor de cálculo
(kits)» usa un editor guiado (`ReglaCalculoEditor.vue`) con simulador. Envía
exactamente los campos de `ReglaCalculoKit` + `detalles[]`; **no** persiste
`codigo`, `descripcion` ni la «estrategia de cálculo» (son solo de UI). Ver
`AYUDA_HUMANITARIA_MOTOR_CALCULO.md` §7.

---

## 3. Estados de cada nivel (idénticos al motor de visaciones)

| Estado | Significado |
|---|---|
| `pendiente` | No ha decidido todavía. |
| `aprobado` | El nivel aprobó (quién/cuándo en `por`/`fecha`). |
| `observado` | Le devolvieron; **debe corregir**. Motivo en `observacion`. |
| `espera_correccion` | Devolvió al anterior y **espera** la corrección. |

---

## 4. Reglas del motor (secuencial)

### Regla 0 — `iniciar(solicitud)`

Se dispara al completar el paso 3 (solicitud `VALIDADA`). Crea una fila
`pendiente` por cada nivel de `resolver_cadena(id_modalidad)` y avanza la
solicitud a `EN_APROBACION`. El nivel accionable inicial es `evaluacion`.

### Regla 1 — `aprobar(nivel)` (`aprobado: true`)

1. La `solicitud` existe (si no → **404**).
2. El `nivel` pertenece a la cadena de su modalidad (si no → **400**).
3. **Cadena secuencial:** el nivel anterior en la cadena debe estar `aprobado`
   (si no → **409**, salvo que sea el primer nivel).
4. Marca el nivel `aprobado`, limpia `observacion`, guarda `por`/`fecha`.
5. Si este nivel venía de `observado`, el nivel anterior que había devuelto pasa
   de `espera_correccion` → `pendiente`.
6. Si **toda la cadena** queda `aprobado` → la solicitud pasa a `CERRADA`.

Cada acción de paso (§5.4) internamente ejecuta `aprobar(nivel)`; por eso el
backend del paso debe registrar también la fila del motor.

### Regla 2 — `devolver(nivel)` (`aprobado: false`)

1. No se puede devolver desde el **primer nivel** de la cadena → **400**.
2. `observacion` obligatoria (≥10 caracteres; si no → **422**).
3. El **nivel anterior** pasa a `observado` (motivo en su fila).
4. El **nivel actual** pasa a `espera_correccion`.

### Regla 3 — `estado_global` derivado → badge (`cat_estado_rida`)

```
1. Si algún nivel está 'observado'              → OBSERVADA
2. Si la solicitud fue rechazada                → RECHAZADA
3. Si toda la cadena está 'aprobado'            → CERRADA
4. Si no, el primer nivel NO-aprobado define    → badge del nivel:
     evaluacion       → EN_APROBACION
     determinacion    → APROBADA
     autorizacion     → AUTORIZADA
     almacen          → EN_PREPARACION
     despacho         → DESPACHADA
     entrega          → ENTREGADA
```

### Regla 4 — autorización (rol + alcance)

| Nivel | Roles | Alcance |
|---|---|---|
| `evaluacion`   | 3 (VIDECI Regional), 9 (VIDECI Departamental) | nacional / departamento |
| `determinacion`| 3, 9 | nacional / departamento |
| `autorizacion` | 3 (Dirección VIDECI) | nacional |
| `almacen`      | 9 (VIDECI Departamental), rol de almacén | departamento |
| `despacho`     | 9, rol de almacén | departamento |
| `entrega`      | 9 (VIDECI Departamental) | departamento |
| `cierre`       | 3 (VIDECI Regional) | nacional |

Además: el `id_usuario` del token debe tener el rol del nivel; el alcance debe
cubrir el municipio/departamento del expediente.

---

## 5. Endpoints REST

Prefijo completo: `/api/v2/ayuda-humanitaria/expedientes`.

### 5.1 Listado (Work Queue) — `GET /api/v2/ayuda-humanitaria/expedientes`

JOIN: `solicitud ⨝ formulario ⨝ localidad ⨝ evento_rida ⨝ tipo_evento ⨝ municipio ⨝ departamento`,
más el `estado_global` derivado del motor (§2.5).

| Query param       | Tipo    | Descripción |
|-------------------|---------|-------------|
| `estado`          | string  | Código de `cat_estado_rida` (ej. `EN_APROBACION`) |
| `id_municipio`    | int     | Filtro por municipio |
| `id_departamento` | int     | Filtro por departamento |
| `id_modalidad`    | int     | Filtro por tipo de solicitud (modalidad) |
| `tipo_evento`     | string  | Filtro por tipo de evento RIDA (texto) |
| `fecha_desde`     | date    | Rango inicial de `fecha_inicio` |
| `fecha_hasta`     | date    | Rango final de `fecha_inicio` |
| `q`               | string  | Búsqueda por código RIDA o municipio |
| `skip` / `limit`  | int     | Paginación (`limit` default 20, máx 100) |
| `todos`           | bool    | `true` para omitir paginación (lotes/KPIs) |

Respuesta `200`:

```json
{
  "success": true,
  "total": 12,
  "data": [
    {
      "id_solicitud": 101,
      "id_evento_rida": 45,
      "codigo_rida": "RIDA-2026-045",
      "formulario": 32,
      "id_modalidad": 1,
      "nombre_modalidad": "Ayuda Humanitaria",
      "id_municipio": 70101,
      "nombre_municipio": "Santa Cruz de la Sierra",
      "id_departamento": 7,
      "nombre_departamento": "Santa Cruz",
      "tipo_evento": "Granizadas",
      "fecha_solicitud": "2026-09-30T10:00:00",
      "estado": { "id_estado_rida": 1, "codigo": "EN_APROBACION", "nombre": "En aprobación", "tono": "warning" },
      "dias_en_estado": 4,
      "id_usuario_asignado": 14,
      "nombre_tecnico": "Lic. Ana Roca",
      "tiene_motor": false
    }
  ]
}
```

### 5.2 Detalle — `GET /api/v2/ayuda-humanitaria/expedientes/{id_solicitud}`

```json
{
  "success": true,
  "data": {
    "...campos del listado...",
    "aprobacion": {
      "cadena": ["evaluacion","determinacion","autorizacion","almacen","despacho","entrega","cierre"],
      "estado_global": "EN_APROBACION",
      "niveles": {
        "evaluacion":    { "estado": "pendiente", "observacion": null, "por": null, "fecha": null },
        "determinacion": { "estado": "pendiente", "observacion": null, "por": null, "fecha": null }
      }
    },
    "evaluacion": { "id_usuario_tecnico": 14, "observaciones": "...", "fecha": "2026-10-01T09:00:00" },
    "articulos": [
      { "id_articulo": 12, "articulo": "Carpa familiar", "cantidad": 45, "unidad": "unidad", "aprobado": true }
    ],
    "orden_despacho": { "id_orden_despacho": 3, "nro_orden": "OD-2026-0001", "estado": "GENERADA" },
    "acta_recepcion": { "id_acta_recepcion": 1, "id_documento": 900, "firmas": [] },
    "documentos": [ "...repositorio del evento RIDA y del EDAN (solo lectura)" ]
  }
}
```

### 5.3 Motor de aprobaciones

```
GET  /api/v2/ayuda-humanitaria/expedientes/{id_solicitud}/aprobacion
PUT  /api/v2/ayuda-humanitaria/expedientes/{id_solicitud}/aprobacion/{nivel}
GET  /api/v2/ayuda-humanitaria/aprobacion/cadena
```

- El `GET` devuelve la máquina completa (igual forma que el `aprobacion` de §5.2).
- El `PUT` recibe el cuerpo canónico:

```json
// APROBAR
{ "aprobado": true }

// DEVOLVER (observacion obligatoria, ≥10 caracteres)
{ "aprobado": false, "observacion": "Falta la firma del acta de recepción" }
```

- `GET /aprobacion/cadena` es el catálogo de configuración (niveles, labels,
  roles, alcance y la cadena por modalidad), igual que
  `APROBACIONES_RIDA.md` §6.

| Código | ¿Cuándo? |
|---|---|
| **400** | `nivel` fuera de la cadena; devolver desde el primer nivel. |
| **401** | Sin token. |
| **403** | Rol/alcance insuficiente para ese nivel. |
| **404** | `id_solicitud` no existe. |
| **409** | El nivel anterior no está `aprobado` (cadena secuencial). |
| **422** | `aprobado:false` con `observacion` vacía o < 10 caracteres. |

### 5.4 Acciones de paso (cada una marca su nivel en el motor)

Estas acciones ejecutan su lógica de negocio **y** el `aprobar(nivel)`
correspondiente (regla 1). La devolución/observación se hace por el `PUT` de §5.3.

```
POST /{id_solicitud}/evaluacion        → guarda evaluación + aprueba 'evaluacion'
POST /{id_solicitud}/motor-calculo     → sp_EjecutarMotorCalculo + puebla solicitud_articulo (no aprueba)
PUT  /{id_solicitud}/articulos/{id_articulo}  → ajuste manual (cantidad, aprobado)
POST /{id_solicitud}/autorizar         → aprueba 'autorizacion'
POST /{id_solicitud}/rechazar          → solicitud RECHAZADA (congela las filas del motor)
POST /{id_solicitud}/orden-despacho    → genera orden + aprueba 'almacen'
GET  /{id_solicitud}/orden-despacho     → lee la orden
POST /{id_solicitud}/preparar          → mueve la orden a EN_PREPARACION/PREPARADA
POST /{id_solicitud}/despachar         → aprueba 'despacho'
POST /{id_solicitud}/acta-recepcion    → sube acta + aprueba 'entrega'
POST /{id_solicitud}/cerrar            → aprueba 'cierre' → solicitud CERRADA
```

> El nivel `determinacion` se aprueba con `PUT /{id}/aprobacion/determinacion`
> (§5.3) una vez revisados los artículos del motor. Los pasos sin endpoint
> propio usan siempre el `PUT` genérico del motor.
>
> **Frontend:** la **Evaluación** (paso 4) se aprueba o devuelve desde el
> timeline (botones «Aprobar»/«Devolver», visibles solo al rol del nivel); el
> resto de pasos tiene su panel en el detalle (`DeterminacionArticulos`,
> `AutorizacionAyuda`, `OrdenDespachoAyuda`, `EntregaAyuda`, `CierreAyuda`).

### 5.5 Catálogos

| Método | Endpoint | Uso |
|--------|----------|-----|
| `GET`  | `/api/v2/ayuda-humanitaria/estados` | Badges del listado (`cat_estado_rida`) |
| `GET`  | `/api/v2/ayuda-humanitaria/aprobacion/cadena` | Niveles/roles/alcance y cadenas |
| `GET`  | `/api/v2/usuarios?roles=3,9` | Técnicos VIDECI a asignar |
| `GET`  | `/api/v2/rida/solicitudes/cat-modalidades` | Filtro por tipo de solicitud |
| `GET`  | `/api/v2/rida/articulos/cat-articulos` | Artículos del motor |

---

## 6. Flujo de ejemplo

Cadena por defecto (7 niveles). El expediente `#101` avanza normal hasta que
VIDECI devuelve desde `autorizacion`:

| Paso | Acción | Resultado |
|---|---|---|
| 0 | `iniciar(101)` (solicitud `VALIDADA`) | 7 filas `pendiente`, badge `EN_APROBACION` |
| 1 | `POST /101/evaluacion` | `evaluacion=aprobado`, badge `APROBADA` |
| 2 | `POST /101/motor-calculo` + ajuste manual | `articulos` poblados (aún `determinacion` pendiente) |
| 3 | `PUT /101/aprobacion/determinacion {"aprobado":true}` | `determinacion=aprobado`, badge `AUTORIZADA` |
| 4 | `PUT /101/aprobacion/autorizacion {"aprobado":false,"observacion":"Falta informe de daños"}` | `determinacion=observado` (+motivo), `autorizacion=espera_correccion`, badge `OBSERVADA` |
| 5 | `PUT /101/aprobacion/determinacion {"aprobado":true}` (corrige y reaprueba) | `determinacion=aprobado`, `autorizacion=pendiente`, badge `AUTORIZADA` |
| 6 | `PUT /101/aprobacion/autorizacion {"aprobado":true}` | `autorizacion=aprobado`, badge `EN_PREPARACION` |
| 7 | `POST /101/orden-despacho` | orden `OD-…` creada, `almacen=aprobado`, badge `DESPACHADA` |
| 8 | `POST /101/despachar` | `despacho=aprobado` |
| 9 | `POST /101/acta-recepcion` | `entrega=aprobado`, badge `ENTREGADA` |
| 10 | `POST /101/cerrar` | `cierre=aprobado`, badge `CERRADA` |

> El **badge** siempre sale de la regla 3, nunca de una columna.

---

## 7. Notas para el frontend

- El listado consume `GET /expedientes`; la vista ya existe:
  `AyudaHumanitariaListView.vue`. Los campos `estado`, `dias_en_estado`,
  `nombre_tecnico`, `tiene_motor` llegan derivados y **no requieren cambios** en
  el frontend.
- El detalle se abre en `/sinagersat/rida/evento/{id_evento_rida}/ayuda-humanitaria`
  (`RidaEventoDetailView` en modo `modoAyuda`).
- El motor se puede exponer al frontend con `GET /{id}/aprobacion` y
  `PUT /{id}/aprobacion/{nivel}`; conviene añadir esos dos métodos a
  `src/api/ayudaHumanitaria.ts` cuando el backend los entregue.
- Los pasos aún sin endpoint se muestran como "pendiente de backend"
  (`GRUPOS_PROCESO`).