# Propuesta: motor de cálculo de necesidades (RIDA)

**Estado:** propuesta de contrato para backend. El frontend actual solo consume necesidades manuales del censo.

## 1. Situación actual

- Las necesidades por familia/categoría/artículo se registran manualmente en el empadronamiento RIDA (`/rida/necesidades/*`).
- El motor de cálculo (`POST /api/v2/ayuda-humanitaria/expedientes/{id}/motor-calculo`) consume esas necesidades + kits + días de asistencia para generar los **artículos a entregar** (`calculados[]`, `articulos[]`).
- No existe un cálculo automático de necesidades a partir de la población/condición.

## 2. Objetivo

Permitir que el motor calcule las necesidades por familia/categoría/artículo a partir de la población objetivo y reglas, en lugar de (o además de) las necesidades manuales del censo.

## 3. Propuesta de contrato (backend)

### 3.1 Nuevo endpoint

```
POST /api/v2/ayuda-humanitaria/expedientes/{id_solicitud}/motor-necesidades/preview
POST /api/v2/ayuda-humanitaria/expedientes/{id_solicitud}/motor-necesidades
Body: { forzar?: boolean }
```

Respuesta (camelCase tras toCamelCase):

```json
{
  "idSolicitud": 123,
  "persistido": false,
  "necesidades": [
    {
      "idFamilia": 10,
      "idLocalidad": 5,
      "localidad": "La Paz",
      "idArticulo": 7,
      "articulo": "Arroz",
      "categoria": "Alimentos",
      "cantidad": 14,
      "unidad": "kg",
      "fuente": "motor",
      "idRegla": 3
    }
  ],
  "resumen": {
    "familias": 120,
    "articulosDistintos": 5,
    "unidades": 1680
  }
}
```

### 3.2 Modelo de regla de necesidad (kit de necesidad)

Extender `ReglaCalculoKit` con un tipo de regla:

```json
{
  "tipo": "NECESIDAD" | "ARTICULO",
  "criterio_aplicacion": "POR_FAMILIA" | "POR_INTEGRANTE" | "POR_CONDICION_ESPECIAL",
  "categoria_ayuda": "Alimentos" | "...",
  "id_articulo": 7,
  "cantidad_base": 1,
  "condiciones": { "gestante": true, "discapacidad": false, "edad_min_dias": 0, "edad_max_dias": null, "sexo": null }
}
```

- `tipo=NECESIDAD`: genera filas en `rida_necesidad` (por familia).
- `tipo=ARTICULO`: comportamiento actual del motor de artículos.

### 3.3 Flujo propuesto

1. `preview` calcula sin persistir.
2. `POST` persiste en `rida_necesidad` con `fuente='motor'`.
3. Ajuste manual: `PUT /rida/necesidades/{id}` con `fuente='manual'`.
4. El motor de artículos (paso 5) consume las necesidades (manuales o motor) sin cambios.

## 4. Impacto frontend

- `src/api/ayudaHumanitaria.ts`: añadir `previewNecesidades`/`ejecutarNecesidades` y `parseNecesidades`.
- `src/types/ayudaHumanitaria.ts`: añadir `NecesidadCalculada`, `NecesidadesPreview`.
- `src/components/solicitudes/ValidacionNecesidades.vue`: botón "Calcular necesidades" + tabla editable.
- `src/views/SolicitudDetalleView.vue`: sección ya preparada para mostrar artículos; extender para necesidades.

## 5. Pendientes

- Confirmar con backend si las necesidades generadas por el motor deben reemplazar o complementar las manuales.
- Definir validación de conflictos (manual vs motor) y prioridad.

---

# Anexo: detalle del motor de cálculo (ejemplos)

## A. Motor de cálculo de artículos (actual)

### A.1 Ejemplo de kit (regla)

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

- `criterio_aplicacion = POR_FAMILIA` → la población objetivo son las **familias**.
- `cantidad_base_diaria = 2` → 2 kg de arroz por familia por día.
- `dias_duracion = 7` → cubre 7 días.
- `redondeo = techo` → redondea hacia arriba.

### A.2 Fórmula aplicada

```
Cantidad = cantidad_base_diaria × días × población
         = 2 × 7 × N familias
         = 14 × N kg
```

Si el evento tiene **50 familias**:

```
Cantidad = 2 × 7 × 50 = 700 kg de arroz
```

Si el kit tuviera `cantidad_min = 100` y `cantidad_max = 500`, y el resultado fuera 700, se acotaría a 500.

### A.3 Peso y volumen

Si el artículo "Arroz" tiene `peso_unitario_kg = 1` y `volumen_unitario_m3 = 0.0015`:

```
Peso total    = 700 × 1 = 700 kg
Volumen total = 700 × 0.0015 = 1.05 m³
```

### A.4 Transparencia (calculados)

El motor devuelve `calculados[]` con una fila por detalle de kit aplicado:

```json
{
  "idRegla": 3,
  "nombreRegla": "Ración alimentaria regional",
  "criterioAplicacion": "POR_FAMILIA",
  "idArticulo": 7,
  "articulo": "Arroz",
  "unidad": "kg",
  "cantidadBaseDiaria": 2,
  "diasDuracion": 7,
  "poblacion": 50,
  "cantidad": 700,
  "pesoUnitarioKg": 1,
  "pesoTotalKg": 700,
  "volumenUnitarioM3": 0.0015,
  "volumenTotalM3": 1.05
}
```

Y `articulos[]` con el total por artículo (kits repetidos suman):

```json
{
  "idArticulo": 7,
  "articulo": "Arroz",
  "unidad": "kg",
  "cantidad": 700,
  "fuente": "motor",
  "aprobado": true,
  "pesoTotalKg": 700,
  "volumenTotalM3": 1.05
}
```

### A.5 Flujo en pantalla

1. **Calcular artículos** → `POST /motor-calculo/preview` (no persiste). Muestra tablas de detalle y artículos.
2. **Editar** cantidad/observaciones en la tabla (solo si ya persistido; si no, pide "Aplicar cálculo").
3. **Aplicar cálculo** → `POST /motor-calculo` con `forzar`. Persiste en `solicitud_articulo` con `fuente='motor'`.
4. **Aprobar determinación** → `PUT /aprobacion/determinacion {aprobado:true}`. Habilita autorización.

### A.6 Ajuste manual

Si se edita la cantidad de Arroz a 650 y se guarda:

- `PUT /{id}/articulos/7 {cantidad: 650}` → `fuente='manual'`.
- El chip muestra "1 artículo — 1 manual".

### A.7 PDF del estimado

El PDF combina:

- Motor (artículos por kit) + reporte RIDA (censo por localidad: familias, integrantes, necesidades).
- Genera:
  - Resumen: localidades, familias, integrantes, artículos, unidades, días.
  - Consolidado por localidad.
  - Estimado por familia/integrante: `porUnidad` (cantidad por una familia/integrante).
  - Por cada localidad: tabla de familias con su detalle estimado.

Ejemplo de distribución por familia (kit POR_FAMILIA, porUnidad = 14 kg):

```
Familia #12 → Arroz: 14 kg
Familia #15 → Arroz: 14 kg
```

Kit POR_INTEGRANTE (porUnidad = 2 kg por integrante):

```
Familia #12 (3 integrantes) → Arroz: 6 kg
Familia #15 (5 integrantes) → Arroz: 10 kg
```

---

## B. Necesidades: manual vs motor (propuesta)

### B.1 Actual (manual)

En `SolicitudDetalleView`, la sección "Necesidades" muestra lo que cada familia pidió en el censo:

```
Familia #12 → Arroz: 20 kg, Aceite: 5 L
Familia #15 → Arroz: 15 kg, Agua: 10 L
```

Estas necesidades son el **insumo** del motor.

### B.2 Propuesta: motor calcula necesidades

Se añadiría un endpoint `POST .../motor-necesidades` que, a partir de reglas (kits de necesidad), genera las necesidades por familia automáticamente.

Ejemplo de regla de necesidad:

```json
{
  "tipo": "NECESIDAD",
  "nombre": "Necesidad básica alimentaria por familia",
  "criterio_aplicacion": "POR_FAMILIA",
  "categoria_ayuda": "Alimentos",
  "id_articulo": 7,
  "cantidad_base": 1,
  "condiciones": { "gestante": false, "discapacidad": false }
}
```

Resultado generado:

```json
{
  "necesidades": [
    { "idFamilia": 12, "idArticulo": 7, "articulo": "Arroz", "cantidad": 1, "unidad": "kit", "fuente": "motor", "idRegla": 5 },
    { "idFamilia": 15, "idArticulo": 7, "articulo": "Arroz", "cantidad": 1, "unidad": "kit", "fuente": "motor", "idRegla": 5 }
  ],
  "resumen": { "familias": 2, "articulosDistintos": 1, "unidades": 2 }
}
```

Luego el motor de artículos (paso 5) consume estas necesidades (manuales o motor) sin cambios.

### B.3 Conflicto manual vs motor

- Si una familia ya tiene necesidad manual de Arroz (20 kg) y el motor genera 1 kit, se debe definir prioridad:
  - Opción A: motor sobrescribe (`forzar: true`).
  - Opción B: se mantienen ambas y se marca `fuente` para distinguir.
  - Opción C: manual tiene prioridad; motor solo llena vacíos.

---

## C. Ejemplo completo de flujo (evento con 2 localidades)

**Censo:**

- Localidad A: 30 familias, 120 integrantes.
- Localidad B: 20 familias, 80 integrantes.

**Kits:**

- Kit 1 (POR_FAMILIA): Arroz 2 kg/día × 7 días → 14 kg/familia.
- Kit 2 (POR_INTEGRANTE): Agua 3 L/día × 7 días → 21 L/integrante.

**Motor (preview):**

```
Arroz:  2 × 7 × 50 familias = 700 kg
Agua:   3 × 7 × 200 integrantes = 4200 L
```

**PDF estimado:**

- Resumen: 2 localidades, 50 familias, 200 integrantes, 2 artículos, 4900 unidades, 7 días.
- Consolidado por localidad: A (30 fam, 120 int, 2 art, 2940 u), B (20 fam, 80 int, 2 art, 1960 u).
- Por familia: cada familia recibe 14 kg Arroz; por integrante 21 L Agua.

---

## D. Archivos clave

| Archivo | Rol |
|---|---|
| `src/api/ayudaHumanitaria.ts` | `previewMotor`, `ejecutarMotor`, `parseMotor` |
| `src/types/ayudaHumanitaria.ts` | `CalculoPreview`, `CalculoDetalle`, `CalculoArticulo`, `ReglaCalculo` |
| `src/components/ayuda/DeterminacionArticulos.vue` | UI del paso 5 |
| `src/components/ayuda/ReglaCalculoEditor.vue` | Editor guiado de kits + simulador |
| `src/services/ridaPdfMake.ts` | `construirDatosMotorCalculo`, `construirDocMotorCalculo` |
| `src/views/RidaEventoDetailView.vue` | Orquesta motor + PDF del estimado |
| `src/views/SolicitudDetalleView.vue` | Muestra necesidades (manual) + artículos del motor (nuevo) |
| `PROPUESTA_MOTOR_CALCULO_NECESIDADES.md` | Contrato propuesto para motor de necesidades |

## E. Redondeo (siempre hacia arriba)

El redondeo **siempre** se aplica hacia arriba (techo/ceil), nunca hacia abajo (piso/floor). En el frontend se eliminó la opción "Piso" del editor de reglas; No existe la opcion "Piso" ni "Ninguno": todo redondeo es techo.

```ts
function calcularCantidad(cantidad, min, max) {
  let n = cantidad
  if (min !== null && n < min) n = min
  if (max !== null && n > max) n = max
  n = Math.ceil(n)   // siempre hacia arriba
  return n
}
```

Ejemplo: cantidad = 14.3, min = 10, max = 20 → 15 (techo).

## F. Condición especial (gestante)

Kit con `criterio_aplicacion = POR_CONDICION_ESPECIAL`, `requiere_gestante = true`:

- Población = número de integrantes gestantes en el censo.
- Si hay 8 gestantes y base = 1 kit/día × 7 días → 56 kits.

## G. Cruce de localidades en el PDF

`construirDatosMotorCalculo` normaliza nombres de localidad (`normLoc`) para comparar sin acentos/mayúsculas. Así, "La Paz" y "la paz" se consolidan en una sola fila. Localidades que solo aparecen en el motor (sin censo) se agregan al final.