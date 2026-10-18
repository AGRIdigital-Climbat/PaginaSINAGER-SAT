# Ayuda Humanitaria — Motor de cálculo (paso 5): análisis y contrato

**Estado:** análisis de contrato + ajuste del frontend + editor guiado de reglas.
**Piezas:** `MotorDeCalculo_Ejemplo.xlsx`, `src/api/ayudaHumanitaria.ts`,
`src/types/ayudaHumanitaria.ts`, `src/components/ayuda/DeterminacionArticulos.vue`,
`src/components/ayuda/ReglaCalculoEditor.vue`, `src/views/CatalogosAdminView.vue`.
**Versión del backend observada:** SINAGERSAT API v1.4.0 (`/openapi.json`).

> Este documento guarda el relevamiento hecho para alinear el **contrato** del
> motor de cálculo con el modelo real (el OpenAPI **no** declara el schema de
> respuesta de `motor-calculo`). Se conserva por si se retoma la iteración.

---

## 1. Endpoints reales (verificados en el OpenAPI)

Prefijo: `/api/v2/ayuda-humanitaria/expedientes`.

| Método | Ruta | Cuerpo | Uso |
|---|---|---|---|
| `POST` | `/{id_solicitud}/motor-calculo/preview` | — | Calcula **sin persistir**; devuelve `calculados[]` + `articulos[]`. |
| `POST` | `/{id_solicitud}/motor-calculo` | `{ forzar?: boolean }` | Calcula, **suma por artículo** y hace upsert en `solicitud_articulo` (`fuente='motor'`). No aprueba nivel. |
| `PUT` | `/{id_solicitud}/articulos/{id_articulo}` | `{ cantidad?, aprobado?, observaciones? }` | Ajuste manual (`fuente='manual'`). |
| `GET/POST` | `/ayuda-humanitaria/reglas-calculo` | kit | CRUD de kits (`ReglaCalculoKit`). |
| `GET` | `/rida/necesidades/cat-articulos` | — | Catálogo de artículos (`CatArticulo`). |
| `PUT` | `/{id_solicitud}/aprobacion/{nivel}` | `{ aprobado, observacion? }` | Aprueba el nivel `determinacion`. |

El body de `motor-calculo` coincide con `MotorCalculoRequest { forzar: boolean = false }`.

> **Vacío documental:** la respuesta `200` de `motor-calculo[/preview]` no tiene
> `$ref` (schema `{}`). El backend devuelve un dict crudo y el frontend **asumía**
> la forma. Este documento fija la forma derivada y el frontend la consume de
> manera **tolerante**.

---

## 2. Esquemas documentados en el OpenAPI

### 2.1 `ReglaCalculoKitResponse` (kit / regla de cálculo)

| Campo (`snake_case`) | Tipo | Notas |
|---|---|---|
| `id_regla` | int | |
| `nombre_regla` | string | max 100 |
| `criterio_aplicacion` | enum | `POR_FAMILIA` / `POR_INTEGRANTE` / `POR_CONDICION_ESPECIAL` |
| `rango_edad_min_dias` | int\|null | Edad mínima en **días** (0–24 meses = 730). |
| `rango_edad_max_dias` | int\|null | Edad máxima en días. |
| `requiere_gestante` | bool | default `false` |
| `requiere_discapacidad` | bool | default `false` |
| `sexo` | enum\|null | `M` / `F` |
| `dias_duracion` | int\|null | Horizonte del kit; `null` = cálculo por día. |
| `redondeo` | enum | `ninguno` / `techo` / `piso` (default `piso`) |
| `prioridad` | int | Menor = se evalúa antes y fija la cantidad en artículos repetidos. |
| `orden` | int | |
| `activo` | bool | |
| `detalles` | `DetalleParametroKitResponse[]` | Composición del kit. |

### 2.2 `DetalleParametroKitResponse` / `DetalleParametroKitBase`

| Campo | Tipo | Notas |
|---|---|---|
| `id_articulo` | int | Artículo del catálogo. |
| `cantidad_base_diaria` | **string** decimal | Ración del artículo **por persona/día** (máx. 5 enteros, 3 decimales). |
| `cantidad_min` | string\|null | |
| `cantidad_max` | string\|null | |
| `id_detalle_regla` | int | (solo Response) |
| `articulo` | string\|null | Nombre (solo Response) |
| `unidad` | string\|null | (solo Response) |

> Los **decimales llegan como string** (p. ej. `"0.25"`), no como número.

### 2.3 `CatArticuloResponse` (`/rida/necesidades/cat-articulos`)

`id_articulo`, `id_categoria_ayuda`, `categoria_nombre`, `codigo`, `nombre`,
`unidad_de_medida`, `unidad_nombre`, **`peso_unitario_kg` (string)**,
`costo_referencia_bs` (string), `activo`.

> **No existe campo de volumen en el catálogo documentado.** El volumen del
> modelo del Excel (`MotorDeCalculo_Ejemplo.xlsx`) **no** está soportado todavía
> por el catálogo; se modela como opcional y queda a confirmar con backend.

### 2.4 `ExpedienteDetalleResponse.articulos[]`

Array de objetos genéricos (`additionalProperties: true`) — sin campos definidos
en el spec. El detalle del expediente trae `tiene_motor`, `motor_iniciado`,
`evaluacion`, `articulos`, `orden_despacho`, `acta_recepcion`, `documentos`.

---

## 3. Modelo de negocio real (`MotorDeCalculo_Ejemplo.xlsx`)

El Excel aportado por VIDECI describe el cálculo esperado:

1. **Datos consolidados del empadronamiento** — por **localidad**: `Familias`,
   `Integrantes`, `Integrantes prom/flia`, `Máximo`, `Mínimo`.
2. **Catálogo de artículos** — `Categoria`, `Articulo`, `Unidad`,
   `Peso (kg) - Unidad`, `Volumen (m³) - Unidad`.
3. **Parámetros para el cálculo automatizado** — `Regla de cálculo`,
   `Criterio de aplicación` (Familia / Individuo / Condición especial),
   `Edad mínima`, `Edad máxima`, `Requiere gestante`, `Requiere discapacidad`.
4. **Cantidades requeridas por unidad de regla** (detalle del kit) —
   `Detalle Parametro Kit` → `Artículo`, `Requerimiento por familia/día`, `Unidad`.
5. **Tiempo de asistencia (días)** — `Número de días de asistencia`.
6. **Tabla de necesidad por localidad y artículo** — `Cantidad`, `Unidad`,
   `Peso total (kg)`, `Volumen (m³)`.

Fórmula observada (fila de necesidad):

```
Cantidad        = (ración por familia/día) × (factor población) × (familias) × (días)
Peso total (kg) = Cantidad × (peso unitario del artículo)
Volumen (m³)    = Cantidad × (volumen unitario del artículo)
```

Con acotación por `cantidad_min` / `cantidad_max` y redondeo (`piso`/`techo`).

**Mapeo al backend documentado:**
- `Regla de cálculo` → `ReglaCalculoKit`.
- `Criterio de aplicación` → `criterio_aplicacion`.
- `Requerimiento por familia/día` → `DetalleParametroKit.cantidad_base_diaria`.
- `Edad mín/máx`, `gestante`, `discapacidad` → campos homónimos del kit.
- `Número de días de asistencia` → probablemente `dias_duracion` del kit
  (o un parámetro global `dias_asistencia`, a confirmar).

---

## 4. Gaps encontrados en el frontend

| Punto | Situación | Acción |
|---|---|---|
| Decimales | `CalculoDetalle.cantidadBaseDiaria`, `CalculoArticulo.cantidad` tipados `number`, pero el backend manda **string**. | Tipar `number \| string` y coaccionar en `normalizar()`. |
| Peso | No se modelaba `pesoUnitarioKg` / `pesoTotalKg` (sí existe en el catálogo). | Añadir campos opcionales y columnas. |
| Volumen | No se modelaba (ni existe en el catálogo documentado). | Añadir `volumenUnitarioM3` / `volumenTotalM3` opcionales y columnas. |
| Días de asistencia | No se exponía el parámetro global. | Añadir `diasAsistencia` opcional a `CalculoPreview`. |
| Necesidad por localidad | No se modelaba la tabla del Excel. | Añadir `CalculoLocalidad` (opcional). |
| Respuesta del motor | Sin schema en el OpenAPI. | `parseMotor()` tolerante en `src/api/ayudaHumanitaria.ts`. |

---

## 5. Contrato derivado (camelCase que consume el frontend)

```
CalculoPreview {
  idSolicitud: number | null
  persistido: boolean
  diasAsistencia?: number | null
  calculados: CalculoDetalle[]
  articulos: CalculoArticulo[]
  localidades?: CalculoLocalidad[]
}

CalculoDetalle {   // una fila por detalle de kit aplicado (transparencia)
  idRegla: number
  nombreRegla: string
  criterioAplicacion: string
  idDetalleRegla: number
  idArticulo: number
  articulo: string
  unidad: string | null
  cantidadBaseDiaria: number | string
  diasDuracion: number | null
  poblacion: number
  cantidad: number | string
  pesoUnitarioKg?: number | string | null
  pesoTotalKg?: number | string | null
  volumenUnitarioM3?: number | string | null
  volumenTotalM3?: number | string | null
}

CalculoArticulo {  // total por artículo (lo que se persiste)
  idArticulo: number
  articulo: string
  unidad: string | null
  cantidad: number | string
  idRegla: number | null
  detalles: number | null
  fuente?: 'motor' | 'manual'
  aprobado?: boolean
  observaciones?: string | null
  pesoUnitarioKg?: number | string | null
  pesoTotalKg?: number | string | null
  volumenUnitarioM3?: number | string | null
  volumenTotalM3?: number | string | null
}

CalculoLocalidad { // tabla "necesidad por localidad y artículo"
  idLocalidad: number | null
  localidad: string
  idArticulo: number
  articulo: string
  unidad: string | null
  cantidad: number | string
  pesoTotalKg?: number | string | null
  volumenTotalM3?: number | string | null
}
```

**Tolerancia:** el frontend no falla si el backend no envía peso/volumen/días
(son opcionales); cuando faltan, el peso/volumen se intenta derivar como
`cantidad × (valor unitario)` y, si no se puede, se muestra `—`.

---

## 6. Pendientes / a confirmar con backend

1. ¿La respuesta de `motor-calculo[/preview]` incluye `peso`/`volumen`/`días`?
   (Hoy no está documentado.) El frontend los modela como opcionales.
2. ¿El volumen unitario se persistirá en `CatArticulo` (`volumen_unitario_m3`)?
   Hoy solo existe `peso_unitario_kg`.
3. ¿`dias_asistencia` es un parámetro global del expediente o se deriva de
   `dias_duracion` del kit?

---

## 7. Editor guiado de reglas (admin) — v2

La creación/edición de kits se hace desde **Ajustes → Catálogos → RIDA → Reglas
del motor de cálculo (kits)**. Para ese catálogo, «Nuevo» y «Editar» abren
`ReglaCalculoEditor.vue` (modal guiado + simulador) en lugar del formulario
genérico con textarea JSON.

**Campos que SÍ se envían** (payload snake_case a `POST/PUT /ayuda-humanitaria/reglas-calculo`):
`nombre_regla`, `criterio_aplicacion`, `dias_duracion`, `redondeo`, `prioridad`,
`orden`, `activo`, `requiere_gestante`, `requiere_discapacidad`, `sexo`,
`rango_edad_min_dias` (si se completa), `rango_edad_max_dias` (si se completa) y
`detalles[]` (`id_articulo`, `cantidad_base_diaria`, `cantidad_min`, `cantidad_max`).

**Campos solo de UI (NO se envían):** `codigo`, `descripcion`, `estrategia` y el
simulador. La estrategia se fija en «Multiplicación por días», que es la fórmula
que ya aplica el motor; no se persiste para no romper el contrato.

### 7.1 Ejemplo: «Ración alimentaria regional»

Regla por familia, artículo Arroz, 2 kg por familia/día, 7 días de asistencia →
14 kg por familia; con `N` familias, `14 × N` kg.

Payload que genera el editor:

```json
{
  "nombre_regla": "Ración alimentaria regional",
  "criterio_aplicacion": "POR_FAMILIA",
  "dias_duracion": 7,
  "redondeo": "techo",
  "prioridad": 100,
  "orden": 1,
  "activo": true,
  "requiere_gestante": false,
  "requiere_discapacidad": false,
  "sexo": null,
  "detalles": [
    { "id_articulo": 7, "cantidad_base_diaria": 2, "cantidad_min": null, "cantidad_max": null }
  ]
}
```

> `id_articulo` es el id real del catálogo (`GET /rida/necesidades/cat-articulos`);
> el editor lo resuelve desde un `select`, no se inventan ids.

### 7.2 Simulador (solo vista)

El panel de simulación aplica la misma fórmula del motor sin persistir nada:

```
por_unidad = cantidad_base_diaria × días            (acotada min/máx + redondeo)
total      = cantidad_base_diaria × días × N         (acotada min/máx + redondeo)
```

`N` es el número de familias, integrantes o personas con condición, según el
ámbito elegido. El resultado es de referencia: **no** es aprobación, reserva ni
entrega.
