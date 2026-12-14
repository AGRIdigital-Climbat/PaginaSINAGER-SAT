# QA EDAN Local - Fotos (RESP rol 7)

Fecha: 2026-12-14
Usuario de prueba (RESP, rol 7): CI `7051296` (Luis Miguel Quenta Herrera, id_usuario 30, Santa Cruz/Andrés Ibáñez/Santa Cruz de la Sierra).

## Pruebas realizadas (web + API)

- Login web como RESP y navegación a `/sinagersat/edanlocal/nuevo`.
- Creación de formulario con secciones combinadas (Datos generales + Población + Salud + Servicios básicos) y foto en Salud/Servicios.
- Guardado en borrador (no envío) y verificación de subida de foto.
- Verificación por API de registro guardado y foto asociada (`GET /api/v2/edan/formularios/{id}/completo`).
- Prueba de edición: se intentó abrir `http://localhost:5173/sinagersat/edanlocal/nuevo?editar=343830` con RESP; la API respondió `403 "Formulario fuera de su municipio"` (el registro no pertenece al municipio/alcance del RESP). Para la prueba de edición con RESP se usó un borrador propio del mismo usuario (creado y luego eliminado tras la verificación).

## Hallazgos

1. **Foto de Salud no se guardaba/subía (causa raíz backend-schema):** el payload enviaba campos no aceptados por `salud_establecimientos` en v2.
   - Error observado (POST `/api/v2/edan/formularios/completo`, resultado por fila): `"Campo desconocido o no escribible para salud_establecimientos: 'necesidades_inmediatas'"`.
   - Tras corregirlo, apareció el siguiente rechazo: `"Campo desconocido o no escribible para salud_establecimientos: 'observaciones'"`.
   - Efecto: la fila de salud no se aplicaba (`errores` en resultado), por eso la foto no podía asociarse/subirse (`POST /api/v2/edan/fotografias` devolvía "La fila dueña... no existe"). Esto explica el reporte "no se envia en salud / no se muestran las imagenes".

2. **Fotos no visibles (URL de visualización):** el visor usaba `API_HOST + /uploads/...` en vez del endpoint de descarga v2.
   - Afectaba `WizardFotoItem` y la vista previa/resumen (`ReporteFormView`).

3. **Filas con solo foto podían descartarse antes de enviarse:** `filaConDatos` no consideraba la foto como dato real; si la fila quedaba "vacía" por el criterio, no se emitía y no se subía la foto.

4. **Faltaba modal de subida/reintentos de fotos:** solo había aviso inline; se requería modal con progreso y reintento.

5. **UX/flujo observado:** al haber error parcial de guardado, el guardado marcaba error y (en una corrida con HMR) la UI quedó atascada en "Guardando datos..."; además el toast/modal mostró el detalle de la foto rechazada. Con el schema corregido, la foto de salud sube correctamente (verificado por API: `foto status 200` y fila con `fotografia` + registro en `fotos`).

## Correcciones aplicadas

- `src/utils/edanPayloadV2.ts`
  - Se quitó `necesidades_inmediatas` y `observaciones` del serializador de `establecimientosSalud` (backend v2 no los acepta).
  - `filaConDatos(...)` ahora considera foto/referencia de foto (`fotografia`/`uuidFotografia`, incluyendo `pend:`) como dato real para no descartar filas con evidencia fotográfica (salud y demás secciones con foto; vivienda hija también).
- `src/components/wizard/WizardFotoItem.vue`
  - Visualización de foto de servidor vía `downloadUrl(ruta, 2)` (endpoint descarga v2 / proxy dev) en lugar de `API_HOST + ruta`.
- `src/views/ReporteFormView.vue`
  - `fotoUrl()` usa `downloadUrl(..., 2)` para mostrar fotos guardadas.
  - Se agregó modal de subida de fotos con estado por foto, progreso y botón "Reintentar pendientes" (se abre al subir y cuando hay fallidas/pendientes).

## Resultado esperado tras fix

- Guardar borrador/enviar (rol 1/6/7) guarda datos y luego sube fotos; la foto de Salud se persiste y se visualiza al reabrir/editar.
- Si una foto falla (red/5xx), queda pendiente con reintento; si el servidor la rechaza, se muestra motivo en modal.
- 343830: no validable con RESP por restricción de municipio ("Formulario fuera de su municipio"); probar edición con un registro propio del RESP o con rol con acceso.
