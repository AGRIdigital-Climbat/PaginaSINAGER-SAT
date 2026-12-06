# Ayuda Humanitaria (RIDA) — Funcionamiento, diseño, flujos y lógica

> Documento de referencia funcional/técnica (frontend) basado en la implementación actual de `PaginaSINAGER-SAT`.
> Rutas revisadas:
> - `http://localhost:5173/sinagersat/rida/evento/15` (evento RIDA + modal de modalidad)
> - `http://localhost:5173/sinagersat/ayuda-humanitaria` (bandeja/listado de expedientes)
> - `http://localhost:5173/sinagersat/rida/evento/15/ayuda-humanitaria?solicitud=2` (expediente + motor de aprobación + guía)

---

## 1. Resumen

La Ayuda Humanitaria en RIDA es un **expediente** que nace desde un **evento RIDA** y avanza por un flujo de **documentos iniciales + envío + aprobación por niveles (motor BD) + operación (almacén/despacho/entrega/cierre)**.

La UI actual se organiza en 3 piezas:

1. **Modal de inicio** (en el evento RIDA): explica el proceso, muestra documentos obligatorios, crea el expediente, sube PDFs y lo envía.
2. **Bandeja de Ayuda Humanitaria** (`/sinagersat/ayuda-humanitaria`): lista expedientes, permite filtrar/priorizar y entrar a gestionar.
3. **Expediente de Ayuda Humanitaria** (dentro del detalle del evento RIDA): muestra contexto del evento, pasos operativos, motor E1/E2 (necesidades/stock), timeline de aprobación por niveles y guía/manual por rol.

---

## 2. Rutas y archivos principales

### Rutas (router)
- `/sinagersat/rida/evento/:id` → detalle de evento RIDA (`RidaEventoDetailView.vue`).
- `/sinagersat/rida/evento/:id/ayuda-humanitaria` → expediente de ayuda humanitaria embebido en el evento (`RidaEventoDetailView.vue`, query `?solicitud=`).
- `/sinagersat/ayuda-humanitaria` → bandeja/listado de expedientes (`AyudaHumanitariaListView.vue`).
- `/sinagersat/ayuda-humanitaria/kits` → configuración de kits geográficos (E1) (`KitsAyudaView.vue`, roles 1/2/6).

### Componentes/archivos clave
- `src/components/rida/GuiaModalidad.vue`: modal para crear/subir/enviar expediente por modalidad.
- `src/utils/guiaRida.ts`: configuración de guías por motor (AH/UMEE/Rehab), pasos, roles, cadenas y match de documentos de repositorio.
- `src/views/AyudaHumanitariaListView.vue`: bandeja/work queue de expedientes.
- `src/views/RidaEventoDetailView.vue`: vista del evento + expediente AH + timeline de aprobación + guía/manual.
- `src/components/ayuda/AsignacionNecesidades.vue`: motor E1/E2 (necesidades y asignación por stock).
- `src/views/KitsAyudaView.vue`: CRUD de kits geográficos (BOM) usados por E1.
- `src/api/ayudaHumanitaria.ts`: APIs de expedientes, estados, E1/E2, kits.
- `src/api/solicitudes.ts`: crear/subir/enviar solicitud (AH/REHAB).
- `src/api/procesos.ts`: consulta unificada de procesos por motor/evento.

---

## 3. Pantalla 1 — Evento RIDA + Modal de modalidad
**URL:** `/sinagersat/rida/evento/15`

### Propósito
Desde el evento RIDA el usuario inicia una modalidad (Ayuda Humanitaria / UMEE / Rehabilitación). Para Ayuda Humanitaria se abre el modal `GuiaModalidad` con `motor="AYUDA_HUMANITARIA"`.

### Qué muestra el modal (GuiaModalidad)
1. **Cabecera**
   - Nombre: “Ayuda Humanitaria”.
   - Resumen (Ley 602 / respuesta).
   - Color/ícono de la modalidad.

2. **Estado actual del expediente** (si existe)
   - `Expediente #idSolicitud` + estado.
   - Mensaje de faltante si aplica.

3. **Sección 1: Pasos del proceso** (guía de `guiaRida.ts`)
   - 1. Subir documentos iniciales (UGR Municipio/Alcalde)
   - 2. Enviar solicitud (UGR Municipio/Alcalde)
   - 3. Revisión departamental (VIDECI Regional/Departamental)
   - 4. Inicio del motor de aprobación (VIDECI Departamental)
   - 5. Aprobación de 7 niveles (VIDECI/Almacén/Suministro)
   - 6. Operación: PECOSA/despacho/entregas/cierre

4. **Sección 2: Documentos iniciales obligatorios**
   - Carga catálogo de requisitos por modalidad (`solicitudesService.requisitos(idModalidad)`).
   - Para AH filtra a los documentos iniciales definidos para el modal (incluye Formulario RIDA id 74 si falta).
   - Cruza con repositorio (docs del evento RIDA y del EDAN origen) para marcar “Ya en repositorio”.
   - Permite subir PDF por requisito (si hay evento y el expediente está en edición).
   - Permite reemplazar documento de repositorio **solo al uploader** (cuando aplica).
   - Muestra progreso `subidos/obligatorios`.

5. **Sección 3: Quién interviene**
   - Roles y responsabilidad general.

### Lógica del modal (importante)
- **Detección de expediente existente**:
  - Consulta `procesosService.listar({ motor, idEventoRida, todos:true })`.
  - Si es AH y la vista ya pasó `expedienteAh`, prioriza ese ID.
  - Fallback: consulta `solicitudesService.listar` por evento/modalidad.
- **Modo edición** (`enEdicion`):
  - Editable si no hay expediente o está en `BORRADOR` / `ENVIADA`.
  - Si entra al motor (`EN_APROBACION`, etc.) la guía pasa a modo consulta/apertura.
- **Botón principal (CTA)**:
  - Sin expediente/docs: “Crear, enviar y abrir expediente”.
  - Con docs: “Crear, subir y enviar” / “Subir documentos y enviar”.
  - UMEE usa texto de “enviar y abrir expediente”.
- **Acción `continuar()` (flujo real)**:
  1. `asegurarExpediente()` crea solicitud si no existe.
  2. `subirPendientes()` sube PDFs seleccionados.
  3. `enviarExpediente()`:
     - AH/REHAB: `solicitudesService.transicion(idSol, 'enviar')`.
     - UMEE: puente específico.
  4. Si todo sale bien: navega al expediente y cierra modal.
  5. Si falla (409/403/validación): muestra el mensaje real del backend y **no navega**.
- **Redirección al abrir expediente AH**:
  - `/sinagersat/rida/evento/{idEventoRida}/ayuda-humanitaria?solicitud={idSol}`

### Diseño/UX del modal
- Overlay centrado, panel ancho (máx. 920px), cabecera con color de modalidad.
- Cuerpo por secciones numeradas (1 pasos, 2 documentos, 3 roles).
- Lista de pasos con estado “Estás aquí”.
- Documentos con badges/estado: subido, ya en repositorio, pendiente.
- Footer con acción secundaria (cancelar/abrir sin subir) y CTA principal.

---

## 4. Pantalla 2 — Bandeja de Ayuda Humanitaria (listado)
**URL:** `/sinagersat/ayuda-humanitaria`

### Propósito
Es la **bandeja/work queue** de expedientes de Ayuda Humanitaria. Sirve para monitorear y entrar a gestionar casos (no es el formulario de creación).

### Qué muestra
- Encabezado: “Gestión de Ayuda Humanitaria”.
- KPIs clicables:
  - Requieren acción
  - En proceso
  - Observadas / rechazadas
  - Cerradas
- Filtros:
  - búsqueda (código RIDA, solicitud, municipio, evento, técnico, estado)
  - estado
  - municipio
  - orden (más reciente / más antiguo / más días en estado)
- Chips rápidos de filtro.
- Lista de tarjetas por expediente con:
  - estado (badge/tono)
  - # solicitud y código RIDA
  - municipio + tipo de evento/modalidad
  - departamento / fecha / técnico
  - “Siguiente paso” calculado en frontend
  - botón “Gestionar”

### Lógica de datos
- Carga expedientes con `ayudaHumanitariaService.listar(...)`.
- Pagina en frontend (limit 100) para traer más de 100 registros.
- Carga catálogo de estados con `ayudaHumanitariaService.estados()`.
- Soporta filtro por query `?evento=` (muestra solo expedientes del evento).
- Calcula KPIs y “siguiente paso” según estado (`normEstado` / reglas locales).

### Redirección
- Al abrir/gestionar un expediente:
  - `router.push('/sinagersat/rida/evento/{idEventoRida}/ayuda-humanitaria?solicitud={idSolicitud}')`
- Si no hay expedientes: botón “Ir a eventos RIDA” → `/sinagersat/rida/eventos`.

### Nota sobre “motor de aprobaciones”
- Esta pantalla es la **cola de gestión** (entrada operativa).
- El **motor de aprobación por niveles** (timeline, gates, aprobar/devolver) se gestiona dentro del **expediente** (pantalla 3).

---

## 5. Pantalla 3 — Expediente de Ayuda Humanitaria (evento + solicitud)
**URL:** `/sinagersat/rida/evento/15/ayuda-humanitaria?solicitud=2`

Esta vista reutiliza `RidaEventoDetailView.vue` en modo Ayuda Humanitaria (expediente específico por `solicitud`).

### Estructura general (de arriba hacia abajo)
1. **Hero/encabezado del expediente**
   - “RIDA / EVENTO / AYUDA HUMANITARIA / EXPEDIENTE”
   - Título: “Expediente de Ayuda Humanitaria”
   - Municipio, tipo de evento, código RIDA, solicitud, estado.
   - Botón “Actualizar”.

2. **Contexto (RIDA + resumen)**
   - Resumen de evento (familias, personas, viviendas, fuente).
   - Contexto EDAN (si hay EDAN origen) y documentos.
   - Sección documental (subir/agregar documentos, reemplazar/eliminar según regla de uploader en frontend).

3. **Flujo de ayuda humanitaria (operativo por pasos)**
   - Panel de pasos (Paso 2 visible en la sección de determinación, etc.).
   - En **Paso 2 “Determinación de necesidades y artículos”**:
     - Nota de estado del paso (pendiente/activo/completado).
     - CTA contextual **“Configurar kits”** (roles 1,2,6) → `/sinagersat/ayuda-humanitaria/kits`.
     - Componente `AsignacionNecesidades` (motor E1/E2).

4. **Aprobación por niveles (motor)**
   - Timeline horizontal de niveles (Evaluación, Determinación, Autorización, etc.).
   - Detalle del nivel seleccionado (rol responsable, alcance, gates, formulario/acción según estado).
   - Acciones de aprobar / devolver con observación (según permisos y estado).

5. **Trazabilidad / auditoría** (según datos disponibles)
   - Historial de acciones, observaciones, documentos/operación relacionada.

6. **Guía / Manual (cuaderno)**
   - Manual lateral por rol con páginas (portada, resumen, pasos).

---

## 6. Motor de necesidades y asignación (E1/E2) — Paso 2

### Componente
`AsignacionNecesidades.vue` (dentro del Paso 2).

### E1. Qué se necesita
- Botón: **“Consultar reporte”**.
- Llama a `ayudaHumanitariaService.reporteQueSeNecesita(idEventoRida)`.
- Muestra:
  - KPIs (familias, personas, requerido, peso, volumen).
  - Bloque visible **“Kit usado para el cálculo (E1)”**:
    - muestra kit(s) si el reporte los devuelve;
    - si no, indica que se usa el kit configurado por territorio.
  - Desglose por prioridad (P1/P2/P3) si existe.
  - Tabla por localidad.
  - Tabla de artículos requeridos (incluye columna “Kit” solo si el reporte trae kit por artículo).

**Significado funcional:** E1 responde “qué necesita la población” (base: kit × empadronamiento).

### E2. Qué puedo entregar
- Botón: **“Previsualizar asignación”**.
- Filtros:
  - nivel de stock a considerar
  - prioridad máxima
  - solo necesidades pendientes
- Llama a `ayudaHumanitariaService.previewAsignacion(idSolicitud, payload)`.
- Muestra:
  - KPIs (requerido, asignado, faltante, cobertura, asignado por nivel).
  - Brecha por nivel.
  - Consolidado para despacho (picking).
  - Solicitudes de apoyo por faltante.
  - Detalle por localidad.

**Significado funcional:** E2 responde “cuánto se puede cubrir con stock real” y qué faltantes quedan.

### Kits (configuración usada por E1)
- Se gestionan en `/sinagersat/ayuda-humanitaria/kits`.
- El Paso 2 incluye botón **“Configurar kits”** (roles 1,2,6) para ir a esa pantalla.
- El kit es geográfico (municipal/departamental/zona/nacional) y define artículos/cantidades base (BOM).

---

## 7. Flujo end-to-end (Ayuda Humanitaria)

### Flujo resumido
1. **Evento RIDA existe** (`/sinagersat/rida/evento/15`).
2. Usuario abre modal **Ayuda Humanitaria**.
3. Modal crea expediente (si no existe), sube documentos iniciales y ejecuta **Enviar**.
4. Backend valida/inicia flujo (según estado/gates) y el frontend redirige al expediente.
5. El expediente entra a seguimiento/aprobación por niveles (motor BD).
6. En **Paso 2** se revisan necesidades (E1) y cobertura de stock (E2); se usa kit del territorio.
7. Continúa aprobación: autorización → almacén/orden → despacho → entrega/acta → cierre.
8. La bandeja `/sinagersat/ayuda-humanitaria` permite monitorear y entrar a cada caso.

### Flujo de redirecciones (frontend)
- Evento RIDA → (modal AH, continuar OK) → `/sinagersat/rida/evento/{idEvento}/ayuda-humanitaria?solicitud={idSolicitud}`
- Bandeja AH → (Gestionar) → `/sinagersat/rida/evento/{idEventoRida}/ayuda-humanitaria?solicitud={idSolicitud}`
- Paso 2 (botón Configurar kits) → `/sinagersat/ayuda-humanitaria/kits`
- Bandeja vacía → (CTA) → `/sinagersat/rida/eventos`

---

## 8. Diseño y lógica de UI (criterios aplicados)

### Diseño
- **Modal**: enfoque guiado por pasos (qué hacer + qué documentos + quién interviene).
- **Bandeja**: enfoque de gestión (KPIs, filtros, estado, siguiente paso).
- **Expediente**: enfoque operativo y trazable (contexto + pasos + motor + timeline + guía).
- **Paso 2 / E1-E2**: enfoque de decisión (necesidad vs stock disponible) con KPIs y tablas.

### Lógica
- Separación entre:
  - **configuración** (kits),
  - **cálculo/consulta** (E1),
  - **asignación/previsualización de stock** (E2),
  - **aprobación por niveles** (motor BD/timeline).
- El frontend evita navegar cuando falla el envío (`enviar`): muestra error real del backend.
- Reglas de documentos en modal:
  - edición solo en estados iniciales (BORRADOR/ENVIADA),
  - reemplazo de documento de repositorio condicionado al uploader (cuando corresponde).
- Bandeja calcula “siguiente paso” con reglas de estado para orientar la gestión.

---

## 9. Guía / Manual del expediente (explicación final)

La guía lateral del expediente (en `RidaEventoDetailView.vue`) funciona como **manual operativo por rol**.

### Estructura de la guía
1. **Portada**
   - Identifica el documento como manual del expediente (RIDA / Ayuda Humanitaria).
2. **Resumen (personalizado por rol)**
   - Regla general: proceso secuencial, observaciones con motivo claro.
   - Prerrequisito real: solicitud ENVIADA + checklist instancia 1 completo; luego iniciar motor.
   - Kits y necesidades (E1/E2): kits por territorio, gestión en “Kits de ayuda”, uso de E1/E2 en Paso 2.
   - “Qué te corresponde” según rol (UGR, VIDECI 3, VIDECI 9, Almacén, etc.).
   - Quién aprueba cada paso (cadena BD).
3. **Páginas por paso (1 a 6)**
   - Cada paso incluye: cuándo inicia, prerrequisito/gate (si aplica), qué hacer, resultado esperado y ejemplo.

### Guía de pasos (contenido actual)

#### Paso 1 — Evaluación
- **Cuándo inicia:** solicitud ENVIADA y lista para iniciar motor.
- **Prerrequisito:** ENVIADA + checklist instancia 1 completo; luego iniciar motor (no hay paso aparte de “validar solicitud”).
- **Qué hacer:** verificar documentos/gate checklist, iniciar motor si corresponde, registrar evaluación, aprobar o devolver con observación.
- **Resultado:** evaluación aprobada, habilita Determinación.

#### Paso 2 — Determinación de necesidades y artículos
- **Cuándo inicia:** evaluación aprobada.
- **Prerrequisito:** kit configurado para el territorio + empadronamiento; gate BD `calculo_operativo`.
- **Qué hacer:**
  - Verificar/configurar kit (botón “Configurar kits”).
  - Consultar **E1 (Qué se necesita)**: kit × empadronamiento.
  - Previsualizar **E2 (Qué puedo entregar)**: stock real, cobertura y faltantes.
  - Revisar consolidado y aprobar nivel cuando corresponda.
- **Resultado:** necesidades/artículos determinados (referencia de kit y cobertura), habilita Autorización.

#### Paso 3 — Autorización
- **Cuándo inicia:** determinación completa.
- **Qué hacer:** revisar sustento/coherencia; autorizar o devolver con observación clara.
- **Resultado:** autorizada (pasa a aprobada para operación) o devuelta para corrección.

#### Paso 4 — Preparación y despacho en almacén
- **Cuándo inicia:** solicitud autorizada.
- **Gates:** orden de despacho/PECOSA y despacho registrado con salida en almacén.
- **Qué hacer:** generar orden, preparar físicamente, registrar salida/despacho y transporte.
- **Resultado:** ayuda despachada y registrada.

#### Paso 5 — Entrega / acta de recepción
- **Cuándo inicia:** despacho realizado.
- **Gate:** acta de recepción registrada.
- **Qué hacer:** coordinar entrega, registrar recepción/acta y evidencia.
- **Resultado:** entrega confirmada (ENTREGADA).

#### Paso 6 — Cierre
- **Cuándo inicia:** entrega confirmada.
- **Qué hacer:** verificar cadena completa y evidencia; cerrar expediente.
- **Resultado:** expediente CERRADO con trazabilidad.

### Cómo leer la guía (recomendación práctica)
- Usarla como checklist operativo por rol.
- Antes de aprobar un paso, validar su **gate**.
- Si se devuelve, registrar observación concreta (motivo claro) para que el responsable corrija.
- En Paso 2, usar **E1** para necesidad y **E2** para viabilidad logística (stock/faltantes) antes de continuar.
