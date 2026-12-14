# Cambios / hallazgos QA EDAN (RESP)

Fecha: 2026-12-14
Contexto: pruebas web + API con usuario RESP (rol 7, CI 7051296, Santa Cruz de la Sierra).

## Hallazgos y correcciones

### 1) Fotos de Salud no se guardaban / no se mostraban
- **Hallazgo (causa real):** el guardado de `salud_establecimientos` fallaba por schema v2 del backend.
  - Error real: `Campo desconocido o no escribible para salud_establecimientos: 'necesidades_inmediatas'`
  - Luego: `Campo desconocido o no escribible para salud_establecimientos: 'observaciones'`
- **Efecto:** la fila de salud no se aplicaba (error parcial en `/edan/formularios/completo`), por eso la foto no podía subir (`/edan/fotografias` respondía que la fila dueña no existe) y no aparecía al editar.
- **Corrección:** se quitaron `necesidades_inmediatas` y `observaciones` del serializador de `establecimientosSalud` (`src/utils/edanPayloadV2.ts`). Verificado por API: creación + foto salud = 200 y fila/foto asociadas.

### 2) Fotos guardadas no se visualizaban
- **Hallazgo:** el visor armaba URL como `API_HOST + /uploads/...` (no compatible con flujo de descarga/proxy).
- **Corrección:** usar `downloadUrl(ruta, 2)` en `WizardFotoItem.vue` y `ReporteFormView.vue`.

### 3) Filas con solo foto podían descartarse
- **Hallazgo:** `filaConDatos` no consideraba la foto como dato real; una fila con evidencia podía no emitirse.
- **Corrección:** `filaConDatos` considera foto/referencia (`fotografia`/`uuidFotografia`, incluye `pend:`) como dato real (`src/utils/edanPayloadV2.ts`).

### 4) Faltaba modal de subida/reintentos de fotos
- **Corrección:** modal en `ReporteFormView.vue` con progreso, estado por foto, error y botón “Reintentar pendientes”. Flujo: guardar datos primero, luego subir fotos.

### 5) Control de familias damnificadas (Población damnificada y afectada)
- **Requerimiento:** las familias damnificadas no deben superar los hogares/familias del lugar según Censo 2024 (no se limita por familias afectadas).
  - Ejemplo: población lugar 100, pph 5 => 20 hogares; afectadas 50 => 10 familias afectadas; damnificadas puede ser cualquier valor <= 20.
- **Corrección aplicada:**
  - Máximo de referencia (caso 1): `hogaresCenso` del lugar seleccionado (manzano/comunidad).
  - Máximo de referencia (caso 2, sin hogares pero con población del lugar): `ceil(poblacionCensoLugar / pph_referencia)` (pph sector/lugar > municipio > nacional 5).
  - Caso 3 (sin referencia censo): advertencia suave para verificación manual.
  - UI: muestra referencia Censo 2024 y aviso en rojo cuando se supera el máximo, pero **NO bloquea Siguiente/Enviar** (es advertencia para corregir; el usuario puede continuar). Implementado en `ReporteFormView.vue` (aviso) y `edanWizardRules.ts` (sin bloqueo).

## Verificación
- `vue-tsc --noEmit`: OK.
- API RESP: salud + foto OK; agricultura + foto OK; vivienda hija + foto OK (200, ruta asociada).
- Nota: `http://localhost:5173/sinagersat/edanlocal/nuevo?editar=343830` no fue editable con RESP por alcance de municipio (`Formulario fuera de su municipio`); se validó edición con registro propio del RESP.

## Commits locales
- `ffe92b3` fix: mostrar/subir fotos EDAN y modal de reintentos
- `9d3f826` fix: compat salud v2 y nota QA fotos RESP
- `ba73b1b` / `74d7e58` / (actual) ajuste control familias damnificadas por hogares censo
