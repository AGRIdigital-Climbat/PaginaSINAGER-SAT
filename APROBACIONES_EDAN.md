# SINAGERSAT — Máquina de Aprobaciones EDAN (v2.17)

Documento de referencia de la **máquina de estados de aprobaciones** del EDAN:
qué campos tiene la tabla, qué significa cada estado, y cómo el servidor la
actualiza **automáticamente** sin que el frontend tenga que calcular nada.

> **Cambio de paradigma (v2.17.1):** antes había 4 booleanos en `edan.edan`
> (`aprob_ugr/aprob_alcalde/aprob_dgr/aprob_videcid`). Ahora existe una tabla
> separada `edan.aprobaciones_edan` (1 fila por nivel) que es la **fuente única
> de verdad** de las aprobaciones. Los booleanos fueron eliminados.

---

## 1. Concepto general

La aprobación de un EDAN es una **cadena estricta de 4 niveles**, en este orden:

```
ugr → alcalde → dgr → videcid
1      2         3      4
```

Cada eslabón de la cadena es una fila en `edan.aprobaciones_edan`. El servidor
aplica las reglas (quién puede aprobar/devolver, qué estado sigue, cuál es el
estado global) **automáticamente** en cada `PUT`; el frontend solo envía
"apruebo" (`aprobado:true`) o "devuelvo" (`aprobado:false` + motivo).

`edan.estado_edan` (ciclo de vida del formulario: Borrador/Enviado/Aprobado/
Rechazado/…) **no se toca** — esta máquina es independiente del form.

---

## 2. Tabla `edan.aprobaciones_edan`

```sql
CREATE TABLE edan.aprobaciones_edan (
    id_aprobacion BIGSERIAL PRIMARY KEY,
    id_edan       BIGINT      NOT NULL REFERENCES edan.edan (id_edan) ON DELETE CASCADE,
    nivel         VARCHAR(20) NOT NULL CHECK (nivel IN ('ugr','alcalde','dgr','videcid')),
    estado        VARCHAR(20) NOT NULL DEFAULT 'pendiente'
                  CHECK (estado IN ('pendiente','aprobado','observado','espera_correccion')),
    observacion   TEXT,
    por           INTEGER     REFERENCES usuarios.usuario (id_usuario),
    fecha         TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (id_edan, nivel)
);
```

| Campo | Tipo | ¿Cómo se llena? | Descripción |
|---|---|---|---|
| `id_aprobacion` | `BIGSERIAL` | Automático | ID del registro (1 por nivel por EDAN). |
| `id_edan` | `BIGINT` FK | Automático | EDAN al que pertenece la cadena. `ON DELETE CASCADE`: si se borra el EDAN se borran sus 4 aprobaciones. |
| `nivel` | `VARCHAR(20)` | Automático (backfill) | El eslabón: `ugr`, `alcalde`, `dgr` o `videcid`. Es el **identificador** que ve la API. |
| `estado` | `VARCHAR(20)` | **Solo el servidor** | Uno de los 4 estados (ver §3). |
| `observacion` | `TEXT` | Servidor al **devolver** | Motivo de la devolución. **Solo vive en la fila del nivel `observado`** (quien debe corregir lo lee). Se limpia cuando ese nivel vuelve a aprobar. |
| `por` | `INTEGER` FK usuario | Servidor (del token JWT) | `id_usuario` que hizo la **última acción** en ese nivel (aprobó o devolvió). Se usa `_user.get("id_usuario")` del token. |
| `fecha` | `TIMESTAMP` | Servidor | Cuándo se hizo la última acción. Auto `CURRENT_TIMESTAMP` en cada UPDATE. |

> La columna `ordinal` (1–4) existió en v2.17.1 y fue **eliminada en v2.17.2**:
> el orden de la cadena lo define el código (constante `NIVELES_APROBACION`), no
> la BD. Nunca se expuso por la API.

### Ejemplo de filas (DGR devolvió a Alcalde)

| `id_aprobacion` | `id_edan` | `nivel` | `estado` | `observacion` | `por` | `fecha` |
|---|---|---|---|---|---|---|
| 1 | 76 | `ugr` | `aprobado` | NULL | 6 | 2026-09-23 09:00:00 |
| 2 | 76 | `alcalde` | `observado` | *"El croquis está desactualizado, corrijan"* | 5 | 2026-09-23 10:00:00 |
| 3 | 76 | `dgr` | `espera_correccion` | NULL | 5 | 2026-09-23 10:00:00 |
| 4 | 76 | `videcid` | `pendiente` | NULL | NULL | NULL |

---

## 3. Estados posibles de cada nivel

| Estado | Significado |
|---|---|
| `pendiente` | Aún no le toca decidir, o le toca y no ha decidido. |
| `aprobado` | El nivel aprobó (con quién/cuándo en `por`/`fecha`). |
| `observado` | Le devolvieron; **debe corregir**. El motivo está en `observacion`. |
| `espera_correccion` | Devolvió al anterior y **espera** que corrija su documento. |

---

## 4. Cómo trabaja el servidor automáticamente

El código vive en `api/edan/service.py`; la cadena fija es:

```python
NIVELES_APROBACION = ["ugr", "alcalde", "dgr", "videcid"]
```

Cada `PUT .../aprobacion/{nivel}` ejecuta una de estas dos reglas:

### Regla 1 — `aprobar(nivel)`  (`aprobado: true`)
1. Verifica que el EDAN existe (si no → 404).
2. Verifica que el **nivel anterior** esté `aprobado` (si no → **400**;
   `ugr` no tiene anterior, puede aprobar siempre).
3. Marca el nivel como `aprobado`, limpia `observacion`, guarda `por` y `fecha`.
4. **Autocorrección del flujo:** si este nivel venía de `observado` (había sido
   devuelto), el nivel **siguiente que lo había devuelto** pasa de
   `espera_correccion` → `pendiente` (ya puede volver a decidir).

### Regla 2 — `devolver(nivel)`  (`aprobado: false`)
1. No se puede devolver desde `ugr` (no hay nivel anterior) → **400**.
2. Verifica que el **nivel anterior** esté `aprobado` (if no → **400**).
3. `observacion` es **obligatoria** (si viene vacía → **422**).
4. El **nivel anterior** pasa a `observado` (se guarda el motivo en su fila).
5. El **nivel actual** pasa a `espera_correccion`.

### Regla 3 — `estado_global` (derivado, SIN tabla)
El servidor lo calcula en cada lectura y **no se almacena**:

```
1. Si algún nivel está 'observado'  → observado_{nivel}   (primer observado de la cadena)
2. Si no, el primer nivel NO-aprobado → {estado}_{nivel}   (p. ej. pendiente_dgr)
3. Los 4 aprobados                  → aprobado
```

Ejemplos: `pendiente_ugr`, `pendiente_dgr`, `observado_alcalde`, `aprobado`.

> El turno visible para el usuario está en el `estado_global`: si el frontend
> lee `pendiente_dgr`, quiere decir que "le toca al DGR".

---

## 5. Flujo de ejemplo (el caso típico: DGR devuelve)

| Paso | Acción | Resultado en BD |
|---|---|---|
| 1 | Estado inicial (backfill) | todos `pendiente`, global `pendiente_ugr` |
| 2 | `PUT ugr {"aprobado":true}` | `ugr=aprobado`, global `pendiente_alcalde` |
| 3 | `PUT alcalde {"aprobado":true}` | `alcalde=aprobado`, global `pendiente_dgr` |
| 4 | `PUT dgr {"aprobado":false,"observacion":"Falta el plano"}` | `alcalde=observado` (+motivo), `dgr=espera_correccion`, global `observado_alcalde` |
| 5 | `PUT alcalde {"aprobado":true}` (corrige y vuelve a aprobar) | `alcalde=aprobado`, `dgr=pendiente` (vuelve a decidir), global `pendiente_dgr` |
| 6 | `PUT dgr {"aprobado":true}` | `dgr=aprobado`, global `pendiente_videcid` |
| 7 | `PUT videcid {"aprobado":true}` | `videcid=aprobado`, global `aprobado` |

---

## 6. API (solo V2)

### `GET /api/v2/edan/{id_edan}/aprobacion`
Devuelve SOLO la máquina de aprobaciones (sin cabecera completa ni localidades).

```json
{
  "success": true,
  "message": "Aprobaciones del EDAN obtenidas correctamente",
  "data": {
    "id_edan": 76,
    "estado_global": "pendiente_ugr",
    "aprobaciones": {
      "ugr":     { "estado": "pendiente", "observacion": null, "por": null, "fecha": "2026-09-23T13:45:42.608472" },
      "alcalde": { "estado": "pendiente", "observacion": null, "por": null, "fecha": "2026-09-23T13:45:42.608472" },
      "dgr":     { "estado": "pendiente", "observacion": null, "por": null, "fecha": "2026-09-23T13:45:42.608472" },
      "videcid": { "estado": "pendiente", "observacion": null, "por": null, "fecha": "2026-09-23T13:45:42.608472" }
    }
  },
  "total": null
}
```

### `PUT /api/v2/edan/{id_edan}/aprobacion/{nivel}`  (`nivel` = `ugr` | `alcalde` | `dgr` | `videcid`)

Body (schema `AprobacionEdan`):

```json
// APROBAR
{ "aprobado": true }

// DEVOLVER (observacion obligatoria)
{ "aprobado": false, "observacion": "El croquis está desactualizado, corrijan" }
```

La respuesta reutiliza el `data` del GET (máquina completa + `estado_global`).
Errores controlados por el servidor:

| Código | ¿Cuándo? |
|---|---|
| **400** | Devolver desde `ugr`; aprobar/devolver salteando un anterior no aprobado. |
| **404** | `id_edan` no existe. |
| **422** | `aprobado:false` sin `observacion` (vacía o en blanco). |
| **401** | Sin token (auth `Bearer`). |
| **403** | Token sin permiso (`validar_scope_edan`). |

> No hay `DELETE` ni edición del estado manual: la única forma de cambiar un
> estado es pasar por las reglas anteriores.

---

## 7. Migraciones relacionadas

| Migración | Qué hace |
|---|---|
| `database/migrations/v2.17.1_aprobaciones_edan.sql` | Crea la tabla, backfill desde los 4 booleanos y elimina esos booleanos de `edan.edan`. Idempotente. |
| `database/migrations/v2.17.2_drop_ordinal_aprobaciones.sql` | Elimina la columna `ordinal` (el orden lo define el código). Idempotente. |

---

## 8. Notas para el frontend (en construcción)

- **No calcular nada**: los estados de transición y el `estado_global` los
  resuelve el servidor; el frontend solo refleja `estado_global` y pinta el
  motivo de `observacion` del nivel que lo tenga.
- **`PUT /edan/{id}` (v2) ya no acepta `aprob_*`** (fueron eliminados);
  las aprobaciones se manejan SOLO por `/aprobacion/{nivel}`.
- El campo `observacion` aparece **vacío salvo en el nivel `observado`**.
- Para "ver qué me toca aprobar": mirar `estado_global` (ej. `pendiente_dgr`)
  → es el nivel cuyo nombre está en el sufijo.
- Los 4 niveles arrancan en `pendiente` para todo EDAN nuevo (no existe EDAN
  con aprobaciones "vacíos": el backfill + la creación implícita garantizan
  siempre 4 filas).