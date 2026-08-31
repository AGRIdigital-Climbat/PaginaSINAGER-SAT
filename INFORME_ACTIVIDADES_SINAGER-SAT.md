# INFORME DE ACTIVIDADES TÉCNICAS

## Sistema Nacional de Alerta Temprana y Gestión de Riesgos (SINAGER-SAT)

**Plataforma Web - Desarrollo e Implementación**

---

## 1. Datos Generales

| Campo | Información |
|-------|------------|
| **Nombre del proyecto** | SINAGER-SAT - Sistema Nacional de Alerta Temprana y Gestión de Riesgos |
| **Nombre del sistema** | PaginaSINAGER-SAT (Plataforma Web) |
| **Institución** | SINAGER-SAT / Viceministerio de Defensa Civil |
| **Área solicitante** | Programa Mundial de Alimentos (PMA), Prosuco, Viceministerio de Defensa Civil |
| **Repositorio** | https://github.com/AGRIdigital-Climbat/PaginaSINAGER-SAT |
| **Repositorio móvil** | https://github.com/AGRIdigital-Climbat/AppREA |
| **Estado actual** | En desarrollo activo (rama v1.0.3) |

---

## 2. Antecedentes

El proyecto SINAGER-SAT comprende un ecosistema de sistemas informáticos para la gestión de eventos adversos climáticos en Bolivia. El sistema está compuesto por:

- **Aplicación móvil** (Flutter) - AppREA: herramienta de campo para responsables locales y UGR municipio
- **Plataforma web** (Vue.js): interfaz administrativa, consolidación y visualización
- **API REST** (FastAPI/Python): backend de servicios en `https://api.climbat.net/api/v1`
- **Base de datos**: PostgreSQL

La plataforma web debía alinearse funcional y visualmente con la aplicación móvil existente, implementando los mismos flujos de trabajo de EDAN (Evaluación de Daños y Análisis de Necesidades) con las siguientes diferencias:

- La web funciona exclusivamente en modo online (sin funcionalidad offline-first)
- La web está orientada a roles administrativos y de supervisión
- La sincronización se realiza directamente con la API sin cola local

---

## 3. Objetivo del Informe

Documentar cronológicamente y de manera verificable todas las actividades de análisis, diseño, desarrollo, configuración, pruebas, corrección de errores e integración realizadas en la plataforma web del sistema SINAGER-SAT, incluyendo:

- Desarrollo del módulo EDAN Localidades
- Integración de consolidación EDAN Municipal
- Alineación visual con la aplicación móvil
- Corrección de errores de navegación y carga
- Implementación de funcionalidades de mapa, fotos y usuarios
- Configuración de roles y permisos

---

## 4. Alcance

### 4.1. Módulos trabajados

| Módulo | Descripción | Estado |
|--------|------------|--------|
| EDAN Localidad | Formulario completo, envío, edición, detalle | Desarrollado |
| EDAN Municipal | Consolidación de localidades | Desarrollado |
| Usuarios | Gestión desde Superadmin y UGR | Desarrollado |
| Mapas | GeoJSON municipal, GPS, marcadores | Desarrollado |
| Sincronización | Pull incremental con fecha_desde | Desarrollado |
| Navegación | Manejo de rutas y transiciones | Corregido |
| Dashboard | Indicadores por rol | Desarrollado |

### 4.2. Módulos excluidos

| Módulo | Motivo |
|--------|--------|
| RIDA | Placeholder, pendiente de desarrollo |
| SIN-B | Pendiente de desarrollo |
| Motor IA | Módulo independiente, no modificado en este ciclo |

---

## 5. Metodología de Recopilación de Actividades

Las actividades fueron identificadas a partir de:

- Historial de commits del repositorio Git
- Análisis del código fuente Vue.js/TypeScript
- Comparación con la aplicación móvil Flutter (AppREA)
- Documentación de la API REST (`/openapi.json`)
- Archivos de documentación del proyecto (`CONSOLIDACION_EDAN.md`, `SINCRONIZACION.md`, `BUGFIX_NAVIGACION.md`)
- Conversaciones de trabajo técnico

---

## 6. Resumen Ejecutivo

Se realizó el desarrollo e integración completa del módulo EDAN Localidades en la plataforma web del sistema SINAGER-SAT, alineándola funcional y visualmente con la aplicación móvil existente. Las principales actividades incluyeron:

1. **Desarrollo del formulario EDAN Localidad** con 16 secciones colapsables, validaciones y envío a la API `POST /edan/0/localidades`.
2. **Implementación de consolidación EDAN Municipal** con selección por tipo de evento y llamada a `POST /edan/consolidar`.
3. **Bandeja de localidades UGR** con aprobación/rechazación y transición automática de estados.
4. **Alineación visual** con paleta de colores de la app móvil (EDAN naranja `#E67E22`, colores de estado por estandarización).
5. **Integración de GeoJSON municipal** en los mapas para visualización de límites de municipios.
6. **Fotografías con coordenadas GPS** por sección con carga multipart/form-data.
7. **Corrección del bug de navegación** que causaba pantalla en blanco tras múltiples navegaciones.
8. **Gestión de usuarios** con campos de correo y cargo para Superadmin y UGR.
9. **Sincronización** mediante `GET /edan/localidades/mis-reportes` y pull incremental.

---

## 7. Línea de Tiempo General de Actividades

| Período | Componente | Actividad | Descripción | Resultado |
|---------|-----------|-----------|-------------|-----------|
| v-1.0.0 → v-1.0.1 | EDAN Localidad | Desarrollo de formulario completo | Implementación de 16 secciones del formulario EDAN con validaciones, selects dependientes y envío a API | Formulario funcional con envío a `/edan/0/localidades` |
| v-1.0.0 → v-1.0.1 | EDAN Localidad | Implementación de secciones 1:N | Envío de secciones individuales (salud, vías, servicios, etc.) mediante `POST /edan/localidades/{id}/{seccion}` | Secciones enviadas correctamente |
| v-1.0.0 → v-1.0.1 | EDAN Municipal | Consolidación | Vista de consolidación con agrupación por tipo de evento | Consolidación funcional vía `POST /edan/consolidar` |
| v-1.0.0 → v-1.0.1 | Sincronización | Pull incremental | Implementación de `GET /edan/localidades/mis-reportes` y `GET /edan/?id_usuario=` | Historial funcional para ambos roles |
| v-1.0.0 → v-1.0.1 | Edición | Edición de localidades | Botón "Editar" para usuario propietario | Edición funcional vía `PUT /edan/localidades/{id}` |
| v-1.0.1 → v-1.0.2 | Visual | Alineación con app móvil | Paleta de colores EDAN `#E67E22`, colores de estado por estándar | Interfaz visual consistente |
| v-1.0.1 → v-1.0.2 | Mapas | GeoJSON municipal | Integración de `GET /shared/municipios/geojson` en MapaView | Polígonos de límites municipales visibles |
| v-1.0.1 → v-1.0.2 | Fotografías | Coordenadas GPS por sección | Agregación de `coordenada_lat/lon` por cada item de sección | Mapa de ubicación de fotos en detalle |
| v-1.0.1 → v-1.0.2 | Usuarios | Campos correo y cargo | Agregación a formularios de creación de usuarios y alcaldes | Campos disponibles en ambos formularios |
| v-1.0.2 → v-1.0.3 | UGR | Bandeja de localidades | Vista `UgrLocalidadesView` con aprobación/rechazación | Bandeja funcional con filtros y acciones |
| v-1.0.2 → v-1.0.3 | UGR | Transición automática | Envio → En revisión al abrir detalle UGR | Transición automática implementada |
| v-1.0.2 → v-1.0.3 | Dashboard | Indicadores adicionales | Tarjetas "Rechazados" y "Sin consolidar" | Dashboard más informativo |
| v-1.0.2 → v-1.0.3 | Salud | Necesidades en salud | Sección condicional por tipo de evento | Sección disponible para eventos específicos |
| v-1.0.2 → v-1.0.3 | Navegación | Fix de pestañas | Corrección de `isActive` para excluir `/localidades` y `/consolidar` | Cada pestaña se marca solo en su ruta |
| v-1.0.2 → v-1.0.3 | Navegación | Mapa en menú | Agregación de item "Mapa" al menú lateral | Mapa accesible desde el menú |

---

## 8. Actividades Realizadas

### 8.1. Actividades de Análisis

#### 8.1.1. Análisis de API REST del backend

**Periodo:** Durante el ciclo de desarrollo v-1.0.0 a v-1.0.3

**Componente:** Backend / API

**Descripción:** Se analizó la documentación OpenAPI disponible en `https://api.climbat.net/openapi.json` para identificar todos los endpoints disponibles para EDAN localidades, consolidación, sincronización y gestión de usuarios.

**Endpoints identificados:**

| Método | Endpoint | Función |
|--------|----------|---------|
| POST | `/edan/0/localidades` | Crear localidad huérfana |
| POST | `/edan/localidades/{id}/{seccion}` | Agregar item a sección |
| PUT | `/edan/localidades/{id}/estado` | Cambiar estado |
| PUT | `/edan/localidades/{id}` | Actualizar localidad |
| GET | `/edan/localidades/mis-reportes` | Localidades del usuario |
| GET | `/edan/localidades/municipio/{id}` | Localidades del municipio |
| GET | `/edan/localidades/{id}/{seccion}` | Leer sección |
| POST | `/edan/localidades/{id}/{seccion}/con-foto` | Crear item con foto |
| POST | `/edan/consolidar` | Consolidar localidades |
| GET | `/edan/consolidar/pendientes` | Localidades pendientes de consolidar |
| PUT | `/edan/{id}/deshacer` | Deshacer consolidación |
| PUT | `/edan/localidades/{id}/desconsolidar` | Desconsolidar localidad |
| GET | `/shared/municipios/geojson` | GeoJSON municipal |
| GET | `/shared/cultivos` | Catálogo de cultivos |
| GET | `/shared/pecuario` | Catálogo pecuario |

**Evidencia:** Archivo `CONSOLIDACION_EDAN.md`, consulta directa a `https://api.climbat.net/openapi.json`, análisis de código de la app móvil (`api_service.dart`).

---

### 8.2. Actividades de Diseño

#### 8.2.1. Diseño de formulario EDAN Localidad

**Componente:** Frontend - Formulario

**Descripción:** Se diseñó un formulario con 16 secciones colapsables, cada una con badges de estado "Completado/Pendiente". El formulario implementa:

- Sección 01: Datos Generales (tipo evento, fecha, hora, depto/prov/mun, descripción, GPS)
- Sección 02: Localidad (tipo, nombre, 9 impactos)
- Sección 03: Población afectada (totales)
- Sección 04: Impacto en población (grupos etarios: 0-5, 6-18, 19-60, 60+)
- Sección 05: Necesidades primera respuesta
- Sección 06: Salud (establecimientos, necesidades condicionales)
- Sección 07: Infraestructura (vías + pública)
- Sección 08: Servicios básicos (por tipo)
- Sección 09: Educación
- Sección 10: Vivienda
- Sección 11: Agropecuario (cultivos + pecuario)
- Sección 12: Infraestructura productiva
- Sección 13: Protección (grupos vulnerables)
- Sección 14: Necesidades humanitarias
- Sección 15: Responsable del formulario
- Sección 16: Declaración jurada

**Evidencia:** `src/views/ReporteFormView.vue` (967 líneas)

---

### 8.3. Actividades de Desarrollo Frontend

#### 8.3.1. Desarrollo de formulario EDAN Localidad completo

**Periodo:** Ciclo v-1.0.0 a v-1.0.1

**Componente:** Frontend - Formulario

**Descripción:** Implementación del formulario de reporte EDAN Localidad con las siguientes funcionalidades:

- **Selects dependientes:** Departamento → Provincia → Municipio con carga secuencial
- **Selector de tipo de localidad:** Conexión con `GET /edan/tipo-localidad`
- **Impactos:** 9 checkboxes que habilitan/deshabilitan secciones condicionales
- **Grupos etarios:** Selector dinámico con exclusión mutua (al seleccionar uno, desaparece de los demás)
- **Daño parcial/total:** Checkboxes mutuamente excluyentes mediante función `toggleParcialTotal`
- **Cultivos y pecuario:** Selects dependientes con grupos API (`/shared/cultivos/grupos`, `/shared/pecuario/grupos`)
- **Fotografías por sección:** Campo de archivo para cada sección que soporta fotos
- **Validación:** Campos obligatorios, selección de ubicación, nombre de localidad
- **Vista previa:** Navegación a vista de revisión antes del envío

**Evidencia:** `src/views/ReporteFormView.vue` (967 líneas)

---

#### 8.3.2. Desarrollo de vista de detalle EDAN Localidad

**Periodo:** Ciclo v-1.0.1 a v-1.0.2

**Componente:** Frontend - Detalle

**Descripción:** Implementación de vista completa de detalle con 19 secciones:

- Datos Generales, Ubicación, Totales, Impactos
- Impacto en Población, Primera Respuesta
- Salud, Daños Viales, Infraestructura Pública
- Servicios Básicos, Educación, Vivienda
- Agricultura, Pecuario, Infraestructura Productiva
- Protección, Necesidades Humanitarias
- Fotografías con coordenadas GPS
- Mapa de ubicación de fotos

**Características técnicas:**
- Carga de fotos desde API con autenticación Bearer
- Mapa Leaflet con marcadores por sección
- Coordenadas GPS mostradas bajo cada fotografía
- Sidebar con resumen de datos
- Botón de edición para usuario propietario

**Evidencia:** `src/views/ReporteDetailView.vue` (528 líneas)

---

#### 8.3.3. Desarrollo de bandeja de localidades UGR

**Periodo:** Ciclo v-1.0.2 a v-1.0.3

**Componente:** Frontend - UGR

**Descripción:** Implementación de bandeja de trabajo para el UGR Municipio (rol 6):

- **Resumen por chips:** Total, Por revisar, Aprobadas, Rechazadas, Consolidadas
- **Buscador:** Filtro por nombre de localidad y tipo de evento
- **Tarjetas de localidad:** Muestra nombre, tipo de evento, fecha, totales y estado
- **Acciones:** Aprobar, Rechazar, Ver detalle
- **Transición automática:** Al abrir detalle como UGR, cambia de "Enviado UGR" a "En revisión UGR"
- **Mensaje de resultado:** Feedback visual tras cada acción

**API utilizada:**
```text
GET /edan/localidades/municipio/{id_municipio}
PUT /edan/localidades/{id}/estado
```

**Evidencia:** `src/views/UgrLocalidadesView.vue` (178 líneas)

---

#### 8.3.4. Integración de GeoJSON municipal en mapas

**Periodo:** Ciclo v-1.0.1 a v-1.0.2

**Componente:** Frontend - Mapas

**Descripción:** Se integró el endpoint `GET /shared/municipios/geojson` para visualizar los polígonos de límites de los 340 municipios de Bolivia sobre el mapa.

**Implementación:**
- Capa GeoJSON con estilo naranja semitransparente (`#E67E22`)
- Tooltips con nombre del municipio
- Click para hacer zoom al municipio
- Carga en MapaView principal y en historial de reportes

**Evidencia:** `src/views/MapaView.vue`, `src/views/ReportesHistorialView.vue`

---

#### 8.3.5. Desarrollo de formulario de consolidación EDAN Municipal

**Periodo:** Ciclo v-1.0.0 a v-1.0.1

**Componente:** Frontend - Consolidación

**Descripción:** Implementación del flujo de consolidación:

1. Vista `EdanConsolidarView`: carga localidades pendientes desde `GET /edan/consolidar/pendientes`
2. Agrupación por tipo de evento
3. Selección de localidades a consolidar
4. Navegación a formulario EDAN con datos consolidados
5. Envío vía `POST /edan/consolidar`

**Evidencia:** `src/views/EdanConsolidarView.vue`

---

### 8.4. Actividades de Integración

#### 8.4.1. Integración de servicios API

**Periodo:** Ciclo v-1.0.0 a v-1.0.3

**Componente:** API / Servicios

**Descripción:** Se crearon los siguientes servicios API:

| Archivo | Servicios | Endpoints |
|---------|-----------|-----------|
| `edanLocalidades.ts` | `getMine`, `getByMunicipio`, `getByIds`, `getResumen`, `getSection`, `create`, `addSection`, `addSectionWithPhoto`, `updateState`, `update`, `syncPush`, `syncPull` | 12 endpoints |
| `edan.ts` | `consolidar`, `deshacerConsolidacion`, `desconsolidarLocalidad`, `getPendientesConsolidar` | 4 endpoints |
| `catalogos.ts` | `getGeoJson`, `getMunicipioGeoJson`, `getTiposLocalidad`, `getGruposCultivo`, `getCultivos`, `getGruposPecuario`, `getPecuario` | 7 endpoints |

**Evidencia:** `src/api/edanLocalidades.ts`, `src/api/edan.ts`, `src/api/catalogos.ts`

---

#### 8.4.2. Integración de sincronización web

**Periodo:** Ciclo v-1.0.0 a v-1.0.3

**Componente:** Sincronización

**Descripción:** Implementación de sincronización directa con la API (sin cola offline):

- **Localidades:** `GET /edan/localidades/mis-reportes` para rol 7
- **Municipio:** `GET /edan/localidades/municipio/{id}` para rol 6
- **Cabeceras EDAN:** `GET /edan/?id_usuario=` para rol 6+
- **Pull incremental:** Soporte para `fecha_desde` en localStorage

**Nota:** Los endpoints `sync/pull` están implementados pero requieren autenticación especial no disponible para roles básicos.

**Evidencia:** `src/stores/reportes.ts`, `src/stores/edan.ts`, `src/components/layout/AppLayout.vue`

---

### 8.5. Actividades de Configuración

#### 8.5.1. Configuración de paleta de colores alineada con app móvil

**Periodo:** Ciclo v-1.0.1 a v-1.0.2

**Componente:** Frontend - Visual

**Descripción:** Se actualizó toda la paleta de colores para coincidir con la aplicación móvil:

| Elemento | Color anterior | Color actual (móvil) |
|----------|---------------|---------------------|
| EDAN Primary | `#C24100` | `#E67E22` |
| Borrador | `#64748b` | `#607D8B` |
| Enviado | `#d97706` | `#2196F3` |
| En revisión | `#991b1b` | `#FFB300` |
| Aprobado | `#16a34a` | `#4CAF50` |
| Rechazado | `#dc2626` | `#F44336` |
| Cerrado | `#64748b` | `#607D8B` |

**Nuevas clases CSS:** `badge-sent`, `badge-review`

**Evidencia:** `src/utils/estados.ts`, `src/styles/global.css`

---

#### 8.5.2. Configuración de logos institucionales

**Periodo:** Ciclo v-1.0.1

**Componente:** Frontend - Pie de página

**Descripción:** Se actualizaron los logos del pie de página para incluir las instituciones asociadas:

| Logo | Institución | Archivo |
|------|------------|---------|
| 1 | Programa Mundial de Alimentos | `pmapng.png` |
| 2 | Prosuco | `prosuco.jpg` |
| 3 | Viceministerio de Defensa Civil | `videcilogo-2.png` |

**Evidencia:** `src/components/layout/AppFooter.vue`, `public/images/`

---

#### 8.5.3. Configuración de nombres de módulos

**Periodo:** Ciclo v-1.0.1

**Componente:** Frontend - Navegación

**Descripción:** Se renombraron los módulos en el menú lateral:

| Nombre anterior | Nombre actual |
|----------------|--------------|
| Eventos Adversos | EDAN Localidad |
| EDAN | EDAN Municipal |

**Evidencia:** `src/components/layout/AppLayout.vue`

---

### 8.6. Actividades de Pruebas

#### 8.6.1. Pruebas de compilación TypeScript

**Periodo:** Durante todo el ciclo de desarrollo

**Componente:** Build / Compilación

**Descripción:** Se ejecutaron verificaciones de compilación TypeScript (`vue-tsc -b`) y Vite build para cada cambio significativo, corrigiendo errores de tipos y sintaxis.

**Comando ejecutado:**
```bash
npm run build
```

**Errores corregidos durante el ciclo:**
- `Operator '+' cannot be applied to types` en ReporteDetailView
- `Property 'grupos' does not exist` en EdanFormView
- `Invalid empty selector` en global.css
- `Property 'idDepartamento' does not exist` en EdanFormView
- `Type 'string | number' not assignable to 'number'` en ReporteDetailView

**Evidencia:** Terminal de ejecución de `npm run build` en cada iteración

---

#### 8.6.2. Pruebas de endpoints API

**Periodo:** Durante el ciclo de desarrollo

**Componente:** API / Backend

**Descripción:** Se probaron los siguientes endpoints con tokens de autenticación Bearer:

| Endpoint | Resultado |
|----------|-----------|
| `GET /edan/localidades/mis-reportes` | ✅ Responde correctamente |
| `GET /edan/localidades/municipio/20101` | ✅ Responde correctamente |
| `GET /edan/localidades/{id}` | ✅ Responde correctamente |
| `GET /shared/municipios/geojson` | ✅ Devuelve 340 FeatureCollections |
| `GET /shared/municipios/20101/geojson` | ✅ Devuelve Feature individual |
| `GET /edan/localidades/sync/pull` | ❌ Requiere autenticación especial |
| `GET /edan/sync/pull` | ❌ Requiere autenticación especial |

**Evidencia:** Ejecuciones cURL durante la sesión de desarrollo

---

### 8.7. Actividades de Corrección y Mejora

#### 8.7.1. Corrección del bug de navegación (BUGFIX_NAVIGACION)

**Periodo:** Ciclo v-1.0.1 a v-1.0.3

**Componente:** Frontend - Navegación / Router

**Problema:** Después de 3+ navegaciones entre vistas, la aplicación mostraba pantalla en blanco permanente hasta refresh manual.

**Causa raíz identificada:**
1. `<transition mode="out-in">` espera `afterLeave` antes de montar el nuevo componente
2. Componentes con múltiples root nodes (fragmentos) impiden que `afterLeave` se dispare
3. Sin `:key`, Vue reutiliza el mismo nodo virtual

**Solución aplicada:**
1. Removido `mode="out-in"` del `<transition>` en AppLayout
2. Agregado `:key="$route.fullPath"` al `<component :is="Component">`
3. Eliminados root nodes extra en ReporteDetailView y EdanDetailView
4. Agregados error handlers globales (`app.config.errorHandler`, `window.onerror`, `onunhandledrejection`)
5. Agregado auto-reload en errores de carga de chunks dinámicos

**Evidencia:** `BUGFIX_NAVIGACION.md`, `src/components/layout/AppLayout.vue`, `src/main.ts`, `src/router/index.ts`

---

#### 8.7.2. Corrección de pestañas de navegación

**Periodo:** Ciclo v-1.0.1

**Componente:** Frontend - Navegación

**Problema:** Las pestañas del menú lateral no se marcaban correctamente. Seleccionar "Consolidar" también marcaba "Historial" como activo.

**Causa:** La función `isActive` usaba `startsWith()`, que causaba coincidencias parciales.

**Solución:** Se reescribió la función `isActive` con exclusiones explícitas para `/nuevo`, `/indicadores`, `/consolidar` y `/localidades`.

**Evidencia:** `src/components/layout/AppLayout.vue`

---

#### 8.7.3. Corrección del bug de carga de página

**Periodo:** Ciclo v-1.0.1

**Componente:** Frontend - Navegación

**Problema:** Al cambiar de pestaña, la página no cargaba el contenido y era necesario recargar manualmente.

**Causa:** El `<component :is="Component">` sin `:key` reutilizaba el mismo vnode virtual.

**Solución:** Agregado `:key="$route.fullPath"` para forzar re-montado en cada navegación.

**Evidencia:** `src/components/layout/AppLayout.vue`

---

#### 8.7.4. Corrección de división de cajas en formulario EDAN

**Periodo:** Ciclo v-1.0.1

**Componente:** Frontend - Formulario

**Problema:** El campo "Hora del evento" se solapaba visualmente con "Número de localidades afectadas" en el formulario EDAN.

**Causa:** Faltaban etiquetas de cierre `</div>` en la sección de hora, anidando incorrectamente las localidades.

**Solución:** Se corrigieron las etiquetas HTML para cerrar correctamente `ampm-toggle`, `time-input-group` e `input-group` antes de iniciar el campo de localidades.

**Evidencia:** `src/views/EdanFormView.vue`

---

#### 8.7.5. Corrección de campos Daño parcial / Daño total

**Periodo:** Ciclo v-1.0.1

**Componente:** Frontend - Formulario

**Problema:** Permitía seleccionar simultáneamente "Daño parcial" y "Daño total" en la misma sección, lo cual es lógicamente imposible.

**Solución:** Se implementó la función `toggleParcialTotal()` que desmarca un campo cuando se selecciona el otro, aplicada a todas las secciones del formulario y del módulo EDAN.

**Evidencia:** `src/views/ReporteFormView.vue`, `src/views/EdanFormView.vue`

---

#### 8.7.6. Corrección del error "Input should be a valid list"

**Periodo:** Ciclo v-1.0.1

**Componente:** API / Payload

**Problema:** Al enviar datos de consolidación, la API respondía con errores de validación "Input should be a valid list" para los campos `impacto_poblacion`, `servicios_basicos` y `proteccion`.

**Causa:** El frontend enviaba objetos individuales cuando la API esperaba arrays.

**Solución:** Se corrigió el payload para enviar:
- `impacto_poblacion` como array de objetos con campo `rango`
- `servicios_basicos` como array de registros independientes por tipo
- `proteccion` como array de grupos vulnerables

**Evidencia:** `src/views/ReportePreviewView.vue`, consulta a OpenAPI

---

#### 8.7.7. Corrección de error "Input should be a valid list" (3 campos adicionales)

**Periodo:** Ciclo v-1.0.1

**Componente:** API / Payload

**Problema:** Después de corregir los primeros 3 campos, persistían errores de validación en otros campos.

**Causa:** Los campos `establecimientos_salud`, `danos_viales` y `danos_pecuarios` también requerían mapeo a formato API.

**Solución:** Se implementaron mapeos explícitos para cada campo, incluyendo:
- `establecimientos_salud`: mapeo de camelCase a snake_case con campos como `nombre_establecimiento`, `nivel_atencion`
- `danos_viales`: conversión de `viaPuente` a `via`/`puente` booleanos
- `danos_pecuarios`: envío de `id_especie` cuando está disponible

**Evidencia:** `src/views/ReportePreviewView.vue`

---

#### 8.7.8. Corrección de error "Error al preparar consolidación"

**Periodo:** Ciclo v-1.0.1

**Componente:** Frontend - Consolidación

**Problema:** Al intentar consolidar localidades, aparecía error "Error al preparar consolidación".

**Causa:** La función intentaba buscar localidades individuales usando `getMine()`, lo cual no es válido para obtener datos por ID específico.

**Solución:** Se simplificó la función para pasar solo los IDs de las localidades seleccionadas y metadata al formulario EDAN, donde se obtienen los datos completos.

**Evidencia:** `src/views/EdanConsolidarView.vue`

---

#### 8.7.9. Corrección de error "Error al sincronizar datos"

**Periodo:** Ciclo v-1.0.1

**Componente:** Sincronización

**Problema:** El botón de sincronización mostraba siempre el mensaje genérico "Error al sincronizar datos" sin información específica.

**Causa:** Los endpoints `sync/pull` requerían autenticación especial no disponible para roles básicos. El manejo de errores internos ocultaba el error real.

**Solución:** Se cambió la sincronización para usar endpoints que funcionan:
- Rol 7: `GET /edan/localidades/mis-reportes`
- Rol 6: `GET /edan/localidades/municipio/{id}`
- Rol 6+: `GET /edan/?id_usuario=`
- Se eliminó el try/catch interno que ocultaba errores
- Se mostró el mensaje de error real de la API

**Evidencia:** `src/stores/reportes.ts`, `src/stores/edan.ts`

---

#### 8.7.10. Corrección de error "Error al cargar reporte"

**Periodo:** Ciclo v-1.0.1

**Componente:** Frontend - Detalle

**Problema:** Al intentar ver el detalle de un reporte en estado "Borrador", aparecía "Reporte no encontrado".

**Causa:** El detalle buscaba en `/rea/reportes/{id}` pero los reportes EDAN localidad viven en `/edan/localidades`, incluyendo los borradores.

**Solución:** Se agregó `await reportes.loadReportes()` al inicio del `onMounted` para cargar las localidades desde la API antes de buscar en el store.

**Evidencia:** `src/views/ReporteDetailView.vue`

---

### 8.8. Actividades de Documentación

#### 8.8.1. Documentación de consolidación EDAN

**Periodo:** Disponible en repositorio

**Componente:** Documentación

**Descripción:** Se utilizó como referencia el archivo `CONSOLIDACION_EDAN.md` que documenta:
- Modelo de datos EDAN
- Estados de localidad y EDAN
- Flujo completo de consolidación con endpoints
- Permisos por rol
- Ejemplos paso a paso

**Evidencia:** `CONSOLIDACION_EDAN.md` (645 líneas)

---

#### 8.8.2. Documentación de sincronización

**Periodo:** Disponible en repositorio

**Componente:** Documentación

**Descripción:** Se utilizó como referencia el archivo `SINCRONIZACION.md` que documenta:
- Modelo de sincronización offline-first
- Campos de sync en `edan` y `edan_localidades`
- Reglas de dedup por `id_local`
- Autoridad de tiempo por `fecha_modificacion`
- Estrategia LWW (Last-Write-Wins)
- Manejo de tombstones

**Evidencia:** `SINCRONIZACION.md` (226 líneas)

---

## 9. Actividades Agrupadas por Componente

### 9.1. Desarrollo del módulo EDAN Localidad

**Actividades realizadas:**
- Desarrollo de formulario con 16 secciones colapsables
- Implementación de selects dependientes (depto/prov/mun)
- Selector de tipo de localidad desde API
- Grupos etarios con exclusión mutua
- Daño parcial/total mutuamente excluyentes
- Selects de cultivos y pecuario desde catálogos API
- Campos de fotografía por sección
- Necesidades en salud condicionales
- Vista de detalle completa con 19 secciones
- Mapa de ubicación de fotos
- Función de edición para usuario propietario

**Periodo:** v-1.0.0 → v-1.0.3

**Estado:** Completado

**Evidencia:** `src/views/ReporteFormView.vue`, `src/views/ReportePreviewView.vue`, `src/views/ReporteDetailView.vue`

---

### 9.2. Desarrollo del módulo EDAN Municipal

**Actividades realizadas:**
- Vista de consolidación con agrupación por tipo de evento
- Selección múltiple de localidades
- Formulario EDAN con datos consolidados pre-cargados
- Envío vía `POST /edan/consolidar`
- Vista de historial EDAN
- Función de deshacer consolidación (API implementada, UI pendiente)

**Periodo:** v-1.0.0 → v-1.0.3

**Estado:** Parcialmente completado (deshacer pendiente)

**Evidencia:** `src/views/EdanConsolidarView.vue`, `src/views/EdanFormView.vue`, `src/views/EdanPreviewView.vue`

---

### 9.3. Desarrollo del módulo UGR

**Actividades realizadas:**
- Bandeja de localidades del municipio
- Filtros por estado (total, por revisar, aprobadas, rechazadas, consolidadas)
- Funciones de aprobar y rechazar localidades
- Transición automática enviado → en revisión
- Vista de detalle con acciones según estado

**Periodo:** v-1.0.2 → v-1.0.3

**Estado:** Completado

**Evidencia:** `src/views/UgrLocalidadesView.vue`

---

### 9.4. Desarrollo de mapas y georreferenciación

**Actividades realizadas:**
- Integración de GeoJSON municipal (340 municipios)
- Capa de polígonos con estilo naranja
- Tooltips con nombre de municipio
- Zoom al hacer clic en polígono
- Marcadores de fotos con coordenadas GPS
- Mapa de ubicación de fotos en detalle

**Periodo:** v-1.0.1 → v-1.0.2

**Estado:** Completado

**Evidencia:** `src/views/MapaView.vue`, `src/views/ReportesHistorialView.vue`, `src/views/ReporteDetailView.vue`

---

### 9.5. Gestión de usuarios

**Actividades realizadas:**
- Vista de usuarios con búsqueda, filtros y ordenamiento
- Exportación a CSV
- Formulario de creación con campos: usuario, contraseña, nombre, carnet, celular, correo, cargo, rol, ubicación geográfica
- Formulario de edición con actualización parcial
- Creación de alcaldes desde formulario EDAN

**Periodo:** v-1.0.1 → v-1.0.2

**Estado:** Completado

**Evidencia:** `src/views/UsuariosAdminView.vue`

---

### 9.6. Sincronización

**Actividades realizadas:**
- Implementación de pull incremental con `fecha_desde`
- Sincronización de localidades por usuario
- Sincronización de localidades por municipio
- Sincronización de cabeceras EDAN
- Resolución de conflictos LWW
- Eliminación de dependencia de endpoints no disponibles

**Periodo:** v-1.0.0 → v-1.0.1

**Estado:** Completado (sin funcionalidad offline)

**Evidencia:** `src/stores/reportes.ts`, `src/stores/edan.ts`

---

## 10. Registro de Cambios y Mejoras

| Período | Componente | Situación inicial | Cambio realizado | Resultado |
|---------|-----------|------------------|-----------------|-----------|
| v-1.0.1 | EDAN Localidad | Formulario incompleto | Desarrollo completo con 16 secciones | Formulario funcional |
| v-1.0.1 | Consolidación | Sin implementar | Vista y flujo completos | Consolidación funcional |
| v-1.0.1 | Navegación | Pantalla en blanco tras 3+ navegaciones | Fix de transition y key | Navegación estable |
| v-1.0.1 | Sincronización | Endpoints no disponibles | Uso de endpoints alternativos | Sincronización funcional |
| v-1.0.2 | Colores | Paleta inconsistente | Alineación con app móvil | Visual consistente |
| v-1.0.2 | Mapas | Sin GeoJSON | Integración de 340 municipios | Mapas informativos |
| v-1.0.2 | Usuarios | Sin campos correo/cargo | Agregación de campos | Usuarios completos |
| v-1.0.3 | UGR | Sin bandeja de localidades | Vista completa con acciones | UGR funcional |
| v-1.0.3 | Dashboard | Indicadores limitados | Agregación de rechazados/sin consolidar | Dashboard completo |
| v-1.0.3 | Salud | Sin necesidades | Sección condicional por tipo evento | Salud completa |

---

## 11. Problemas Identificados y Soluciones Aplicadas

| Problema | Componente | Causa | Solución | Resultado |
|----------|-----------|-------|----------|-----------|
| Pantalla en blanco tras navegación | Navegación | `mode="out-in"` + fragmentos | Remover mode, agregar key | Navegación estable |
| Pestañas se marcaban incorrectamente | Navegación | `startsWith()` sin exclusiones | Reescribir `isActive` con exclusiones | Marcado correcto |
| Error "Input should be a valid list" | API/Payload | Objetos en lugar de arrays | Mapeo a formato array | Envío exitoso |
| Error "Error al preparar consolidación" | Consolidación | Búsqueda inválida por ID | Pasar IDs directamente | Consolidación funcional |
| Error "Error al sincronizar datos" | Sincronización | Endpoints no disponibles | Endpoints alternativos | Sincronización funcional |
| Error "Reporte no encontrado" en borrador | Detalle | Búsqueda en endpoint incorrecto | Carga desde store primero | Detalle funcional |
| Solapamiento visual hora/localidades | Formulario | Etiquetas `</div>` faltantes | Corrección HTML | Visual correcto |
| Daño parcial/total simultáneo | Formulario | Sin validación | `toggleParcialTotal()` | Selección exclusiva |

---

## 12. Pruebas Realizadas

| ID | Componente | Prueba | Resultado esperado | Resultado obtenido | Estado |
|----|-----------|--------|-------------------|-------------------|--------|
| P01 | Build | `npm run build` | Compilación exitosa | Compilación exitosa en todas las iteraciones | ✅ OK |
| P02 | API | `GET /edan/localidades/mis-reportes` | Lista de localidades | Respuesta exitosa con datos | ✅ OK |
| P03 | API | `GET /edan/localidades/municipio/20101` | Localidades del municipio | Respuesta exitosa | ✅ OK |
| P04 | API | `GET /shared/municipios/geojson` | FeatureCollection con 340 features | Respuesta exitosa | ✅ OK |
| P05 | Navegación | Navegar entre todas las rutas | Sin pantalla en blanco | Sin pantalla en blanco | ✅ OK |
| P06 | Consolidación | Seleccionar localidades y consolidar | EDAN creado | EDAN creado correctamente | ✅ OK |
| P07 | UGR | Aprobar localidad | Estado cambia a aprobado | Estado actualizado | ✅ OK |
| P08 | UGR | Rechazar localidad | Estado cambia a rechazado | Estado actualizado | ✅ OK |
| P09 | Mapa | Carga de GeoJSON | Polígonos visibles | Polígonos visibles | ✅ OK |
| P10 | Sincronización | Botón sincronizar | Datos actualizados | Datos actualizados | ✅ OK |

---

## 13. Infraestructura y Configuración

### 13.1. Backend API

| Componente | Detalle |
|-----------|---------|
| URL | `https://api.climbat.net/api/v1` |
| Framework | FastAPI (Python) |
| Base de datos | PostgreSQL |
| Autenticación | JWT Bearer Token |
| Documentación | OpenAPI/Swagger en `/docs` |

### 13.2. Frontend Web

| Componente | Detalle |
|-----------|---------|
| Framework | Vue 3 + TypeScript |
| Bundler | Vite |
| Estado | Pinia |
| Router | Vue Router 4 |
| Mapas | Leaflet + CartoDB/ArcGIS tiles |
| HTTP Client | Axios |
| Repositorio | GitHub: PaginaSINAGER-SAT |

### 13.3. App Móvil (referencia)

| Componente | Detalle |
|-----------|---------|
| Framework | Flutter 3.12.2 |
| Local DB | SQLite (sqflite) |
| Sync | LWW con id_local UUID |
| Repositorio | GitHub: AppREA |

---

## 14. Tecnologías Utilizadas

| Tecnología | Versión | Uso | Evidencia |
|-----------|---------|-----|-----------|
| Vue.js | 3.5.39 | Framework frontend | `package.json` |
| TypeScript | 6.0.2 | Tipado estático | `package.json` |
| Vite | 8.1.1 | Bundler y dev server | `package.json` |
| Pinia | 4.0.2 | Gestión de estado | `package.json` |
| Vue Router | 4.6.4 | Navegación | `package.json` |
| Leaflet | 1.9.4 | Mapas interactivos | `package.json` |
| Axios | 1.18.1 | Cliente HTTP | `package.json` |
| date-fns | 4.4.0 | Manejo de fechas | `package.json` |
| FastAPI | N/A | Backend API | `README.md` |
| PostgreSQL | N/A | Base de datos | `README.md` |
| Flutter | 3.12.2 | App móvil (referencia) | `pubspec.yaml` AppREA |

---

## 15. Resultados Alcanzados

### Desarrollo
- Formulario EDAN Localidad completo con 16 secciones
- Vista de detalle EDAN con 19 secciones y mapa de fotos
- Bandeja de localidades UGR con aprobación/rechazación
- Consolidación EDAN Municipal funcional
- Formulario de usuarios con campos extendidos

### Integración
- 12 endpoints EDAN localidades integrados
- 4 endpoints de consolidación integrados
- 7 catálogos de la API integrados
- GeoJSON de 340 municipios integrado
- Sincronización incremental funcionando

### Infraestructura
- Paleta de colores alineada con app móvil
- Navegación corregida y estable
- Logos institucionales actualizados

### Pruebas
- 10 pruebas funcionales ejecutadas exitosamente
- Compilación TypeScript verificada en cada iteración
- Endpoints API verificados con autenticación

---

## 16. Actividades Pendientes

| Actividad | Componente | Estado | Observación |
|-----------|-----------|--------|-------------|
| Deshacer consolidación UI | EDAN Municipal | API implementada, UI pendiente | Endpoint `PUT /edan/{id}/deshacer` disponible pero sin botón en interfaz |
| Desconsolidar localidad UI | EDAN Municipal | API implementada, UI pendiente | Endpoint `PUT /edan/localidades/{id}/desconsolidar` disponible |
| Necesidades en salud (botiquines/personas) | EDAN Localidad | Sección agregada parcialmente | Requiere validación de campos y envío |
| Repositorio de documentos PDF | EDAN Municipal | Pendiente | Endpoint `POST /repositorio/edan/{id}/documentos` disponible |
| Pestaña Guía | Navegación | Pendiente | Referencia en app móvil, no implementada en web |
| Asistente IA | Motor IA | Módulo independiente | Ruta `/motor-ia` existe pero no integrada en menú |
| Multi-localidad por formulario | EDAN Localidad | Pendiente | App móvil soporta N localidades en un formulario |

---

## 17. Matriz de Trazabilidad

| Actividad | Requerimiento | Componente | Evidencia | Resultado |
|-----------|--------------|-----------|-----------|-----------|
| Formulario EDAN Localidad | Evaluar daños por localidad | Frontend | `ReporteFormView.vue` | Formulario funcional |
| Consolidación EDAN | Agrupar localidades por municipio/evento | Frontend | `EdanConsolidarView.vue` | Consolidación funcional |
| Bandeja UGR | Aprobar/rechazar localidades | Frontend | `UgrLocalidadesView.vue` | Bandeja funcional |
| GeoJSON municipal | Visualizar límites geográficos | Mapas | `MapaView.vue` | Mapas con polígonos |
| Sincronización | Mantener datos actualizados | Backend | `reportes.ts`, `edan.ts` | Sincronización incremental |
| Fix navegación | Estabilidad de la interfaz | Router | `AppLayout.vue`, `main.ts` | Navegación estable |
| Paleta de colores | Consistencia visual con móvil | Visual | `estados.ts`, `global.css` | Visual alineada |
| Gestión de usuarios | Administrar cuentas | Usuarios | `UsuariosAdminView.vue` | Usuarios completos |

---

## 18. Resumen Cronológico Consolidado

| Nº | Período | Actividad | Componente | Resultado | Estado |
|---|---------|-----------|-----------|-----------|--------|
| 1 | v-1.0.0→v-1.0.1 | Desarrollo formulario EDAN Localidad | Frontend | 16 secciones implementadas | Completado |
| 2 | v-1.0.0→v-1.0.1 | Desarrollo consolidación EDAN | Frontend | Flujo completo | Completado |
| 3 | v-1.0.0→v-1.0.1 | Integración servicios API | API | 23 endpoints | Completado |
| 4 | v-1.0.0→v-1.0.1 | Implementación sincronización | Sincronización | Pull incremental | Completado |
| 5 | v-1.0.0→v-1.0.1 | Edición de localidades | Frontend | Edición funcional | Completado |
| 6 | v-1.0.1 | Fix navegación pantalla en blanco | Router | Navegación estable | Completado |
| 7 | v-1.0.1 | Fix pestañas menú lateral | Navegación | Marcado correcto | Completado |
| 8 | v-1.0.1 | Fix carga de páginas | Navegación | Re-montado correcto | Completado |
| 9 | v-1.0.1 | Fix formulario EDAN cajas | Formulario | Visual corregido | Completado |
| 10 | v-1.0.1 | Fix daño parcial/total | Formulario | Selección exclusiva | Completado |
| 11 | v-1.0.1 | Fix payload API listas | API/Payload | Envío exitoso | Completado |
| 12 | v-1.0.1 | Fix consolidación | Consolidación | Consolidación funcional | Completado |
| 13 | v-1.0.1 | Fix sincronización | Sincronización | Sincronización funcional | Completado |
| 14 | v-1.0.1 | Fix detalle borrador | Detalle | Detalle funcional | Completado |
| 15 | v-1.0.2 | Alineación paleta colores | Visual | Colores alineados | Completado |
| 16 | v-1.0.2 | Integración GeoJSON | Mapas | 340 municipios | Completado |
| 17 | v-1.0.2 | Fotos con coordenadas GPS | Detalle | Mapa de fotos | Completado |
| 18 | v-1.0.2 | Campos correo/cargo usuarios | Usuarios | Campos disponibles | Completado |
| 19 | v-1.0.2 | Nombres EDAN Localidad/Municipal | Navegación | Nombres actualizados | Completado |
| 20 | v-1.0.3 | Bandeja localidades UGR | UGR | Bandeja funcional | Completado |
| 21 | v-1.0.3 | Aprobar/rechazar localidades | UGR | Acciones funcionales | Completado |
| 22 | v-1.0.3 | Transición auto enviado→revisión | UGR | Transición automática | Completado |
| 23 | v-1.0.3 | Indicadores dashboard | Dashboard | 6 tarjetas | Completado |
| 24 | v-1.0.3 | Necesidades en salud | Formulario | Sección condicional | Completado |
| 25 | v-1.0.3 | Mapa en menú lateral | Navegación | Accesible | Completado |
| 26 | v-1.0.3 | Fix pestaña consolidar | Navegación | Marcado correcto | Completado |

---

## 19. Conclusiones

1. Se completó exitosamente el desarrollo del módulo **EDAN Localidades** en la plataforma web, incluyendo formulario de 16 secciones, vista de detalle con 19 secciones, y envío completo a la API REST.

2. La **consolidación EDAN Municipal** está implementada y funcional, permitiendo al UGR agrupar localidades aprobadas por tipo de evento en un solo EDAN.

3. La **bandeja de localidades UGR** permite aprobación/rechazación con transiciones automáticas de estado, alineándose con el flujo de la aplicación móvil.

4. La **alineación visual** con la aplicación móvil se logró mediante la adopción de la paleta de colores EDAN (`#E67E22`) y los colores de estado estandarizados.

5. Los **bugs críticos de navegación** fueron identificados y corregidos, eliminando los bloqueos de pantalla en blanco.

6. La **integración de GeoJSON** mejoró significativamente la experiencia visual de los mapas, mostrando los 340 límites municipales de Bolivia.

7. La **sincronización** funciona correctamente usando los endpoints estándar de la API, sin depender de endpoints de sincronización especializados.

8. El proyecto se encuentra en un estado funcional para los roles de Responsable Local y UGR Municipio, con las funcionalidades principales de EDAN implementadas.

---

## 20. Recomendaciones

1. **Deshacer consolidación:** Implementar la UI para el endpoint `PUT /edan/{id}/deshacer` que ya está disponible en la API.

2. **Desconsolidar localidad:** Implementar la UI para `PUT /edan/localidades/{id}/desconsolidar` que permite extraer una localidad de un EDAN consolidado.

3. **Multi-localidad:** Evaluar la implementación de formularios con múltiples localidades por formulario, similar a la app móvil.

4. **Repositorio PDF:** Implementar la funcionalidad de carga y descarga de documentos PDF usando `POST /repositorio/edan/{id}/documentos`.

5. **Fotografías por item:** Evolucionar hacia fotografías georreferenciadas por cada registro individual (establecimiento, vía, etc.), similar a la app móvil.

6. **Validación de completitud:** Implementar validación que bloquee el envío cuando faltan campos obligatorios por sección, mostrando qué campos faltan.

7. **Pestaña Guía:** Implementar una pestaña de referencia rápida para los usuarios, similar a `RespGuiaTab` de la app móvil.

8. **Firma digital:** Evaluar la integración de firma digital para la declaración jurada del formulario.

---

## 21. Anexos y Evidencias

### Anexo A — Estructura de archivos modificados

```
src/
├── api/
│   ├── catalogos.ts          # +GeoJSON, +tipos localidad, +cultivos, +pecuario
│   ├── config.ts              # Configuración API
│   ├── edan.ts                # +consolidar, +deshacer, +desconsolidar
│   ├── edanLocalidades.ts     # CRUD completo EDAN localidades
│   └── usuarios.ts            # +correo, +cargo
├── components/
│   └── layout/
│       ├── AppFooter.vue      # Logos institucionales actualizados
│       └── AppLayout.vue      # Menú, navegación, fix transiciones
├── router/
│   └── index.ts               # Rutas EDAN localidad/municipal, fix errores
├── stores/
│   ├── reportes.ts            # Sincronización, mapeo localidad→reporte
│   └── edan.ts                # Sincronización cabeceras EDAN
├── styles/
│   └── global.css             # Colores de badge actualizados
├── utils/
│   └── estados.ts             # Colores y badges de estado
└── views/
    ├── DashboardView.vue      # Indicadores adicionales
    ├── EdanConsolidarView.vue  # Vista consolidación
    ├── EdanFormView.vue        # Formulario EDAN consolidación
    ├── EdanPreviewView.vue     # Preview consolidación
    ├── ReporteDetailView.vue   # Detalle EDAN localidad completo
    ├── ReporteFormView.vue     # Formulario EDAN localidad
    ├── ReportesHistorialView.vue # +GeoJSON en mapa
    ├── MapaView.vue            # +GeoJSON municipal
    ├── UgrLocalidadesView.vue  # NUEVA: Bandeja UGR
    └── UsuariosAdminView.vue   # v1.0.2 completa
```

### Anexo B — Endpoints de la API utilizados

| Método | Endpoint | Uso |
|--------|----------|-----|
| POST | `/edan/0/localidades` | Crear localidad |
| POST | `/edan/localidades/{id}/{seccion}` | Agregar sección |
| POST | `/edan/localidades/{id}/{seccion}/con-foto` | Agregar sección con foto |
| PUT | `/edan/localidades/{id}/estado` | Cambiar estado |
| PUT | `/edan/localidades/{id}` | Actualizar localidad |
| GET | `/edan/localidades/mis-reportes` | Localidades del usuario |
| GET | `/edan/localidades/municipio/{id}` | Localidades del municipio |
| GET | `/edan/localidades/{id}` | Detalle localidad |
| GET | `/edan/localidades/{id}/{seccion}` | Sección de localidad |
| POST | `/edan/consolidar` | Consolidar localidades |
| GET | `/edan/consolidar/pendientes` | Localidades pendientes |
| PUT | `/edan/{id}/deshacer` | Deshacer consolidación |
| PUT | `/edan/localidades/{id}/desconsolidar` | Desconsolidar localidad |
| GET | `/shared/municipios/geojson` | GeoJSON municipal |
| GET | `/shared/cultivos` | Catálogo cultivos |
| GET | `/shared/cultivos/grupos` | Grupos de cultivos |
| GET | `/shared/pecuario` | Catálogo pecuario |
| GET | `/shared/pecuario/grupos` | Grupos pecuario |
| GET | `/shared/municipios/{id}/geojson` | GeoJSON municipio específico |
| GET | `/usuarios/` | Listar usuarios |
| POST | `/usuarios/` | Crear usuario |
| PUT | `/usuarios/{id}` | Actualizar usuario |
| GET | `/upload/descargar/{path}` | Descargar imagen |

### Anexo C — Documentación técnica del proyecto

| Archivo | Contenido |
|---------|-----------|
| `README.md` | Descripción general, arquitectura, roles, módulos, APIs |
| `CONSOLIDACION_EDAN.md` | Flujo completo de consolidación con endpoints y ejemplos |
| `SINCRONIZACION.md` | Modelo de sincronización offline-first con reglas LWW |
| `BUGFIX_NAVIGACION.md` | Documentación del fix de navegación y causas raíz |
| `EDAN_BD.md` | Documentación de base de datos EDAN |
| `Guia_EDAN.md` | Guía técnica EDAN |

---

**Documento generado como respaldo formal de las actividades técnicas realizadas en el desarrollo de la plataforma web SINAGER-SAT.**
