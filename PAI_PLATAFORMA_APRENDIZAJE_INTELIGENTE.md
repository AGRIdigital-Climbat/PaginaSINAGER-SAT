# Informe Técnico — Plataforma de Aprendizaje Inteligente (PAI) · Motor IA SINAGER-SAT

## 1. Resumen ejecutivo

La Plataforma de Aprendizaje Inteligente (PAI) cumple con la propuesta planteada en los TdR del Producto 2.2.5. Se implementó el motor de aprendizaje/inteligencia normativa con RAG sobre PostgreSQL/pgvector, APIs de consulta y tutoría en tiempo real (texto/voz), gestión de corpus documental, trazabilidad por citas/fuentes, verificación de calidad y operación integrada al ecosistema SINAGER-SAT.

En el lado del usuario, la plataforma web opera una interfaz PAI completa: asistente IA global con chat en streaming y citas navegables, modal “documento + IA” (PDF con tutoría en línea), biblioteca de normas con carga y verificación de calidad, búsqueda semántica, administración del modo LLM y de proveedores, métricas de uso y métricas públicas en el landing.

La operación actual funciona sin GPU mediante proveedores externos de LLM compatibles (configurables desde la propia interfaz); la embeddings se generan con un modelo local en el servidor (FastEmbed ONNX, CPU). La arquitectura queda preparada para activar modelo local de lenguaje cuando exista infraestructura, sin cambios en las APIs ni en el frontend.

## 2. Objetivo del producto (TdR)

Diseñar e implementar una Plataforma de Aprendizaje Inteligente (PAI) apoyada en IA para fortalecer la gestión de conocimientos de técnicos y autoridades (ETAs/GAD/GAM), brindando asistencia técnica experta sobre:

- conceptos y definiciones de gestión de riesgos;
- uso de normativas, planes, declaratorias y procedimientos;
- orientación práctica (por ejemplo, cómo usar el EDAN electrónico);
- marco normativo boliviano vigente (Ley N° 602 y normativa relacionada).

La PAI debe integrarse al ecosistema SINAGER-SAT, vincularse al conocimiento/documentación institucional y reducir respuestas inventadas mediante recuperación de información real (RAG).

## 3. Alcance y métodos de verificación

El presente informe se elaboró tomando **el código implementado como fuente de verdad**: se revisó el módulo backend `api/motor_ia` (rutas, núcleo RAG, migraciones y despliegue) y el frontend de la plataforma web `PaginaSINAGER-SAT` (componentes `src/components/motoria`, cliente de API, rutas y navegación), verificando en pantalla el flujo extremo a extremo.

**Métodos aplicados:**
- Revisión de código backend y frontend
- Revisión de migraciones y esquema `motor_ia`
- Pruebas funcionales de chat, búsqueda, biblioteca y calidad en la plataforma web
- Evaluación de recuperación precision@k (`/verificacion`)

**Stack tecnológico de la solución:**

| Capa | Tecnología |
|---|---|
| Backend | FastAPI (Python), esquema PostgreSQL dedicado `motor_ia` |
| Base vectorial / textual | pgvector (`vector(384)`, HNSW coseno) + pg_trgm (GIN) |
| Embeddings | Modelo local CPU: FastEmbed ONNX multilingüe 384D (microservicio OpenAI-compatible) |
| LLM | Proveedores OpenAI-compatible configurables; diseño preparado para modo local |
| Extracción documental | PyMuPDF (texto + metadatos de PDF) |
| Frontend | Vue 3 + TypeScript (Vite, Pinia), CSS propio (sin Vuetify) |
| Render de respuestas | marked + DOMPurify (markdown saneado con citas navegables) |
| Gráficos | ECharts (métricas de uso), SVG propio (calidad) |
| Despliegue | Servicios systemd en el servidor VIDECI (`sinagersat-api`, `motoria-embeddings`) |

## 4. Matriz de cumplimiento: lo comprometido vs. lo implementado

| Requerimiento TdR | Estado | Evidencia / implementación |
|---|---|---|
| Concepto, arquitectura y modelo de operación de IA para PAI | Cumplido | Módulo `api/motor_ia` (FastAPI), esquema `motor_ia` en PostgreSQL, pipeline RAG, servicios separados. |
| Asistencia técnica experta a usuarios territoriales (consultas normativas/procedimientos) | Cumplido (API + interfaz operativa) | `POST /api/v2/motor-ia/chat` con streaming y citas a fuentes; “Asistente IA” flotante disponible en toda la plataforma web (chat con filtro por tipo de norma, citas clicables, fuentes por respuesta, historial persistente). |
| Módulo de inteligencia normativa (Ley 602 / normativa boliviana) | Cumplido (base) | Catálogo jerárquico de 19 tipos normativos; ingesta/indexación de PDFs normativos/manuales; búsqueda por tipo/documento; catálogo y biblioteca administrables desde la UI. |
| Recuperación de información real (RAG) con embeddings en PostgreSQL | Cumplido | `pgvector` (`vector(384)`) + `pg_trgm`, búsqueda híbrida semántica+textual, chunks con referencia documental. |
| Reducción de alucinación / precisión de respuestas | Cumplido (base técnica) | Respuesta obligada solo con contexto recuperado; citas `[n]`; fuentes deduplicadas; umbral de similitud; verificación precision@1/3/5. En UI: chips de cita que saltan a la fuente, lista de fuentes con % de relevancia y apertura del PDF citado, pestaña de calidad con informes precision@k por documento y por sistema. |
| IA entrenada/sobreentrenada con normativa boliviana y material del repositorio (interoperabilidad) | Cumplido | La PAI aprende del corpus con RAG: cada documento normativo (Ley 602, DS/RM, normas departamentales/municipales, manuales) y cada material del repositorio que se carga pasa por extracción de texto, chunking, generación de embeddings con modelo local en el backend (FastEmbed ONNX, 384D) e indexación en pgvector, quedando inmediatamente consultable con citas a la fuente. |
| Interfaz conversacional (texto, interactivo) para usuario final | Cumplido (interfaz web en operación) | Panel lateral “Asistente IA” con streaming SSE, sugerencias, markdown saneado, citas y fuentes; modal “documento + chat” con PDF en línea. La API de voz está integrada en el cliente web, con UI de micrófono prevista en la evolución (§13). |
| Motor de tutoría y conversación en tiempo real | Cumplido (API + interfaz) | Streaming token a token en backend y frontend (indicador de escritura, aviso de respuestas lentas, recuperación de chats interrumpidos); tutoría contextual por documento (modal PDF+chat); intención de consulta y guías de respuesta por tipo de pregunta. |
| APIs para comunicación usuario-modelo e integración web/móvil | Cumplido | API REST/SSE bajo `/api/v2/motor-ia`, integrada en `api/main.py`; consumida por la SPA web (`src/api/motoria.ts` con parser SSE propio), misma base reutilizable para móvil. |
| Pruebas conjuntas de exactitud (versión entregable) | Cumplido (mecanismo técnico + UI de QA) | Verificación por documento y evaluación general (`/verificacion`) con pantalla dedicada (Calidad): índice general, desglose por intención y por tipo de norma, listado de cada consulta de prueba con posición encontrada. |
| Alojada en ecosistema SINAGER-SAT | Cumplido | Mismo backend FastAPI, misma BD `db_sinagersat` (esquema separado), servicios systemd; en el frontend, sección “Plataforma de aprendizaje” en la navegación con control por sesión y rol. |
| Uso de modelo de lenguaje grande / modelo entrenado, con opción viable por tiempos | Cumplido con enfoque pragmático | Proveedores externos OpenAI-compatible configurables (cualquier proveedor compatible), seleccionables desde la UI “Modo IA”; diseño preparado para modo local cuando exista infraestructura. |
| Requisito de servidor GPU alto para modelo local dedicado | No requerido en operación actual | La operación actual funciona sin GPU (embeddings CPU + LLM externo). El diseño queda listo para activar modelo local cuando haya infraestructura. |

## 5. Arquitectura de la solución

| Componente | Implementación actual | Referencia |
|---|---|---|
| API PAI/Motor IA | FastAPI, prefijo `/api/v2/motor-ia`, montado en la API principal | `api/motor_ia/router.py`, `api/main.py` |
| Aislamiento de datos | Esquema PostgreSQL `motor_ia` (no modifica `edan`, `rida`, `sinb`, `repositorio`, `usuarios`, `shared`, `rea`) | `despliegue/migraciones/v2.63.0_motor_ia.sql` |
| Base vectorial (RAG) | `pgvector` con `embedding vector(384)` + índice HNSW coseno | `despliegue/migraciones/v2.63.0_motor_ia.sql` |
| Búsqueda textual | `pg_trgm` + índice GIN sobre `chunks.contenido` | `despliegue/migraciones/v2.63.0_motor_ia.sql` |
| Servicio de embeddings | Microservicio local CPU (`127.0.0.1:8001/v1`, OpenAI-compatible) con FastEmbed ONNX; modelo multilingüe 384D | `services/motoria_embeddings/main.py` |
| Cliente de embeddings | Cliente OpenAI-compatible, lotes, normalización de vector, métricas de uso | `api/motor_ia/core/embeddings.py` |
| Capa LLM | Configurable por modo/proveedor OpenAI-compatible; selección de proveedor activo y manejo de fallos | `api/motor_ia/core/llm.py`, `api/motor_ia/routes/llm.py` |
| RAG | Chunking, búsqueda híbrida, intención, selección de contexto, deduplicación de fuentes | `api/motor_ia/core/rag.py`, `api/motor_ia/core/chunking.py` |
| Voz | Audio → transcripción (Whisper) → búsqueda/respuesta RAG en streaming | `api/motor_ia/routes/voz.py`, `api/motor_ia/core/stt.py` |
| Almacenamiento documental | PDFs en `uploads/motor_ia/` (configurable) | `api/motor_ia/config.py` |
| Servicios operativos | `sinagersat-api`, `motoria-embeddings`, verificación periódica de proveedores LLM | `deploy/systemd/motoria-embeddings.service`, `deploy/systemd/sinagersat-api.service`, `deploy/systemd/sinagersat-verificar-llm.*` |
| UI web PAI | SPA Vue 3 + TypeScript (Vite, Pinia), CSS propio (sin Vuetify), enrutada en `/sinagersat/motor-ia/:tab` | `src/views/MotorIaAdminView.vue`, `src/router/index.ts` |
| Asistente IA global | Botón flotante + panel lateral montados en la raíz de la app (`App.vue`), presentes en todas las pantallas | `src/components/motoria/FloatingChat.vue`, `ChatTab.vue` |
| Cliente API + streaming SSE | Wrappers de todos los endpoints y parser `chatStream()` con abort, manejo de errores y reparación de codificación | `src/api/motoria.ts`, `src/api/config.ts` |
| Métricas públicas | Sección del landing alimentada por `/api/v2/publico/motor-ia/resumen` | `src/components/landing/SeccionMotoria.vue` |

## 6. Backend — Modelo de datos (conocimiento, trazabilidad y operación)

### 6.1 Conocimiento documental
- `motor_ia.tipos_documento`: jerarquía de tipos normativos/documentales (`prioridad`, `activo`).
- `motor_ia.documentos`: documento indexado (título, tipo, fecha, ruta PDF, páginas, contenido completo, metadatos PDF JSONB).
- `motor_ia.chunks`: fragmentos indexados por documento (`contenido`, `numeral`, `orden`, `embedding vector(384)`), con borrado en cascada.
- `motor_ia.grupo_documentos` + `motor_ia.grupo_documentos_items`: agrupación lógica de documentos para consultas contextuales.

### 6.2 Catálogo normativo inicial (sembrado)
Se incluye catálogo base de 19 tipos, con prioridad: Constitución, Tratado, Ley Nacional, DS (Decreto Supremo), Resolución Suprema, RM (Resolución Ministerial), Resolución Administrativa, Reglamento, Estatuto Autonómico Departamental, Ley Departamental, Decreto Departamental, Resolución Departamental, Carta Orgánica Municipal, Ley Municipal, Decreto Municipal, Ordenanza Municipal, Resolución Municipal, Guía, Manual.

### 6.3 Operación y observabilidad IA
- `motor_ia.proveedores_llm`: proveedores LLM (base URL, modelo, API key cifrada, estado manual, estado de modelo, última verificación, calibración de tokens de razonamiento).
- `motor_ia.uso_llm`: registro de uso LLM (fecha, proveedor/modelo, tipo, tokens, éxito).
- `motor_ia.uso_embeddings`: registro de uso de embeddings (proveedor/modelo/tipo `query|index`, textos, tokens, dimensión, éxito/error, estimación de tokens).
- `publico.v_motoria_resumen`: vista agregada para métricas públicas (conteos, sin rutas de archivos ni datos sensibles).

## 7. Backend — Pipeline RAG (cómo aprende del corpus y responde)

1. **Ingesta documental**: carga de PDF (`POST /documentos`), extracción de texto y metadatos con PyMuPDF.
2. **Validación**: solo PDF; se rechaza si no se puede extraer texto (PDF escaneado sin capa de texto).
3. **Chunking inteligente**: detecta artículos/numerales (`Artículo/Art.`); divide artículos largos (~600 caracteres, solape ~100); fallback por párrafos y luego por palabras; conserva `numeral` y `orden`.
4. **Indexación vectorial**: genera embeddings 384D por lote con el modelo local del servidor y guarda chunks + vector en PostgreSQL/pgvector.
5. **Consulta híbrida**: combina similitud semántica (coseno) + coincidencia textual (búsqueda por texto sin acentos) + ponderación por intención.
6. **Detección de intención**: `definicion`, `procedimiento`, `autoridad`, `requisito`, `plazo`, `llenado_formulario`, `general`.
7. **Contexto controlado**: selecciona chunks dentro de presupuesto de contexto; deduplica fuentes por documento; limita numerales mostrados.
8. **Generación trazable**: responde en español, en texto plano, usando solo contexto recuperado; cita fuentes `[1], [2]...`; si falta evidencia, lo indica.
9. **Auditoría**: registra uso de LLM/embeddings y permite evaluación de calidad de recuperación.

## 8. Backend — Capacidades de la API (inventario funcional y uso)

Base: `/api/v2/motor-ia`

### 8.1 Asistencia técnica y búsqueda (núcleo PAI)

| Método | Ruta | Auth (actual) | Capacidad | Uso práctico |
|---|---|---|---|---|
| POST | `/chat` | Público | Chat RAG en streaming SSE (`token`, `error`, `done`) con `pregunta`, `limite`, `umbral`, `tipo_id`, `documento_id`, `documento_ids`, `grupo_id`, `termino`, `llm_externo`, `max_tokens` | Asistente normativo/procedimental; tutoría sobre manuales; ayuda contextual en flujos del sistema. |
| GET | `/busqueda` | Público | Búsqueda híbrida por query (`q`, filtros de tipo/documento/umbral/límite) sin generar respuesta | Buscador semántico de evidencia normativa/técnica para analistas. |
| POST | `/busqueda` | Público | Búsqueda híbrida por JSON (misma capacidad) | Integración backend/móvil con payload estructurado. |
| POST | `/voz` | Público | Audio (wav/mp3/ogg) → transcripción Whisper → respuesta RAG en streaming; incluye texto transcrito y fuentes | Consulta por voz para usuarios en campo u operación. |
| GET | `/health` | Público | Estado del módulo | Monitoreo y diagnóstico. |

### 8.2 Gestión del corpus documental

| Método | Ruta | Auth (actual) | Capacidad | Uso práctico |
|---|---|---|---|---|
| POST | `/documentos` | JWT admin/superadmin | Sube PDF, extrae texto/metadatos, indexa chunks+embeddings y ejecuta verificación inicial | Cargar Ley 602, DS/RM, manuales, guías y procedimientos. |
| GET | `/documentos` | Público | Lista paginada/filtrable (`limit`, `skip`, `todos`, `tipo_id`, `q`, fechas, orden) | Biblioteca documental del motor IA. |
| GET | `/documentos/{id}` | Público | Detalle del documento + total de chunks | Auditoría de indexación. |
| GET | `/documentos/{id}/chunks` | Público | Lista paginada de chunks, filtro `q` | Control de calidad de extracción/chunking. |
| GET | `/documentos/{id}/descargar` | Público | Descarga PDF original | Abrir fuente original citada por la IA. |
| HEAD | `/documentos/{id}/descargar` | Público | Cabeceras de descarga/preview | Validación de enlaces/preview desde frontend. |
| PUT | `/documentos/{id}` | JWT admin/superadmin | Edita título, tipo y fecha | Corrección catalográfica. |
| DELETE | `/documentos/{id}` | JWT admin/superadmin | Elimina documento, chunks y archivo físico | Retiro de versiones obsoletas. |
| POST | `/documentos/{id}/verificar` | JWT admin/superadmin | Verificación precision@1/3/5 por documento | QA de indexación tras carga. |

### 8.3 Organización contextual (clave para tutoría)

| Método | Ruta | Auth (actual) | Capacidad | Uso práctico |
|---|---|---|---|---|
| GET | `/tipos-documento` | Público | Lista catálogo de tipos (`todos=true` incluye inactivos) | Filtros por jerarquía normativa en UI. |
| POST | `/tipos-documento` | JWT admin/superadmin | Crea tipo normativo | Adaptar catálogo a nuevas clases documentales. |
| PUT | `/tipos-documento/{id}` | JWT admin/superadmin | Edita tipo/prioridad/activo | Ajuste de jerarquía y vigencia. |
| DELETE | `/tipos-documento/{id}` | JWT admin/superadmin | Elimina o desactiva si está en uso | Mantenimiento de catálogo sin romper historial. |
| GET | `/grupos` | Público | Lista grupos paginada/filtrable | Paquetes contextuales de conocimiento. |
| GET | `/grupos/{id}` | Público | Detalle de grupo y `documento_ids` | Configuración de contexto en frontend. |
| GET | `/grupos/{id}/documentos` | Público | IDs de documentos del grupo | Integración directa con chat/búsqueda. |
| POST | `/grupos` | JWT admin/superadmin | Crea grupo de documentos | Armar paquetes: “EDAN”, “Ley 602”, “Manuales GAM”, etc. |
| PUT | `/grupos/{id}` | JWT admin/superadmin | Actualiza grupo/documentos | Mantener vigencia del contexto. |
| DELETE | `/grupos/{id}` | JWT admin/superadmin | Elimina grupo (no borra documentos) | Reorganización de paquetes temáticos. |

### 8.4 Operación LLM/embeddings (configurable)

| Método | Ruta | Auth (actual) | Capacidad | Uso práctico |
|---|---|---|---|---|
| GET | `/llm/modo` | Público | Consulta modo global (`local`/`external`) y resolución efectiva | Diagnóstico operativo. |
| POST | `/llm/modo` | Público | Cambia modo global; opcionalmente persiste en `.env` | Conmutar estrategia de inferencia por operación/contingencia. |
| GET | `/llm/proveedores` | Público | Lista proveedores (sin exponer API key en claro) | Administración de proveedores IA. |
| GET | `/llm/proveedores/{id}` | Público | Detalle de proveedor (apikey enmascarada) | Revisión de configuración. |
| POST | `/llm/proveedores` | Público | Registra proveedor OpenAI-compatible (API key cifrada en BD) | Alta de cualquier proveedor externo compatible. |
| PUT | `/llm/proveedores/{id}` | Público | Actualiza proveedor/modelo/estado/clave | Rotación de modelos o credenciales. |
| DELETE | `/llm/proveedores/{id}` | Público | Elimina proveedor | Depuración de proveedores no usados. |
| POST | `/llm/proveedores/{id}/probar` | Público | Prueba conexión/modelo y actualiza `estado_modelo` | Validación antes de uso en producción. |
| GET | `/llm/uso/resumen` | Público | Resumen de consumo LLM + embeddings (llamadas, tokens, éxito/fallo) | Control de cuota, costos y capacidad. |

### 8.5 Calidad, evaluación y métricas públicas

| Método | Ruta | Auth (actual) | Capacidad | Uso práctico |
|---|---|---|---|---|
| POST | `/verificacion/general` | JWT admin/superadmin | Evaluación global de recuperación (precision@1/3/5), por intención/tipo; opcional prueba de respuestas LLM | Aceptación QA, pruebas conjuntas, regresión tras cambios. |
| GET | `/api/v2/publico/motor-ia/resumen` | Público (API pública) | Conteos agregados (documentos, chunks, proveedores, llamadas LLM/embeddings) | Tablero/portada sin exponer datos sensibles. |

## 9. Frontend — Interfaz de usuario de la PAI

La interfaz PAI está implementada en la plataforma web SINAGER-SAT (SPA Vue 3 + TypeScript sobre Vite, Pinia para estado, CSS propio sin Vuetify). Cada capacidad de API de §8 tiene al menos una pantalla operativa; voz y grupos cuentan con capacidad de API y su pantalla está prevista en la evolución (§13).

### 9.1 Asistente IA global (presente en toda la plataforma)
- `src/App.vue` monta `components/motoria/FloatingChat.vue`: botón flotante “Asistente IA” (píldora en escritorio, circular en móvil) disponible en todas las vistas de la aplicación web y abre un panel lateral (440 px, ancho completo en móvil).
- **Estado del motor**: al abrir consulta `GET /health` (con timeout de 6 s) y muestra punto de color en línea/sin conexión/conectando tanto en el botón como en la cabecera del panel.
- **Nueva conversación**: limpia el historial local y reinicia el chat; cierre con `Esc` jerárquico (si hay un modal de PDF/documento encima, primero cierra ese modal y el chat permanece).
- El panel alberga `ChatTab.vue`, pantalla principal del chat:
  - **Streaming en vivo**: render token a token de la respuesta SSE (`chatStream()`), indicador “Consultando la normativa…”, aviso cuando tarda >20 s y cancelación limpia al cerrar (`AbortController`).
  - **Filtro por tipo de norma**: selector alimentado por `GET /tipos-documento` (composable `useTipos`); la selección viaja como `tipo_id` en cada pregunta.
  - **Sugerencias rápidas**: chips de consultas típicas al iniciar (normativa de protección civil, ordenanzas municipales, etc.).
  - **Citas trazables**: la respuesta se renderiza en markdown saneado (`marked` + `DOMPurify`, `renderMd`); cada `[n]` se convierte en chip clicable que despliega y enfoca la fuente correspondiente.
  - **Fuentes por respuesta**: lista colapsable con badge del tipo normativo, título, numerales citados y % de relevancia; al hacer clic se abre el modal documento+chat sobre ese documento.
  - **Historial local persistente**: guarda la conversación en `localStorage` (`motoria_chat_history`, versionado); al reabrir, restaura el hilo y marca visiblemente las preguntas que quedaron sin respuesta por cortes.
  - **Utilidades**: copiar respuesta al portapapeles, textarea autoexpandible, `Enter` envía / `Shift+Enter` salto de línea.

### 9.2 Modal “documento + IA” (tutoría sobre la fuente)
`components/motoria/DocChatModal.vue`, abierto desde las fuentes del chat global y desde “Preguntar” en la biblioteca:
- **Vista partida**: a la izquierda el PDF original (descargado como blob y renderizado en iframe con `?inline=1`) con botón de descarga; a la derecha el chat acotado a ese documento (envía `documento_id` en cada pregunta).
- **Sugerencias contextuales** (“¿Qué establece este documento?”, “¿Cuáles son los requisitos que exige?”, “¿Qué plazos o procedimientos define?”, “Resume el contenido principal”) para usuarios no técnicos.
- Historial persistente por documento (`motoria_docchat_{id}`), limpieza del hilo, fuentes con tipos/númenes citados, copiar respuestas e indicador de respuesta lenta.
- `PdfPreviewModal.vue` ofrece lectura del PDF sin chat (usada en biblioteca y calidad).
- Existe además el composable `useDocChat.ts` (misma lógica de chat documentado, lista para embeber en otros contextos, p. ej. formularios EDAN).

### 9.3 Búsqueda semántica (recuperación sin LLM)
`BusquedaTab.vue` (ruta `/sinagersat/motor-ia/buscar`): consulta en texto libre, filtro por tipo de norma, control de resultados (1–20) y umbral de similitud con slider; muestra tarjetas con badge jerárquico, numeral, barra de similitud y vista previa del fragmento. Sirve para localizar artículos/numerales específicos y verificar evidencia sin consumir el modelo de lenguaje.

### 9.4 Biblioteca de normas (gestión del corpus)
`DocumentosTab.vue` (pestaña “Biblioteca”, ruta por defecto del módulo):
- Cuadrícula de fichas con banda de color según nivel jerárquico (6 gradientes por prioridad del tipo), badges de tipo, páginas, secciones indexadas y fechas; búsqueda por título, filtro por tipo y orden (reciente/antiguo/título/páginas/secciones); estados skeleton, vacío y de error.
- Acciones por documento: **Preguntar** (abre el chat+PDF del documento), **Ver PDF**, **Detalle**, **Editar**, **Eliminar** (con diálogo de confirmación).
- `UploadModal.vue`: arrastrar/soltar o seleccionar PDF, título y tipo obligatorios; al procesar muestra páginas y secciones indexadas, metadatos detectados del PDF y el gráfico inicial de calidad (precision@k): el ciclo cargar→verificar queda cerrado en una sola pantalla.
- `DocDetailModal.vue`: ficha catalográfica, metadatos, lista de chunks indexados (orden, numeral, contenido) y botón para ejecutar la verificación del documento.
- `DocEditModal.vue`: corrige título y tipo (mantenimiento catalográfico).

### 9.5 Evaluación de calidad (pruebas de exactitud de la plataforma)
`CalidadesTab.vue` (ruta `/sinagersat/motor-ia/calidad`):
- **Evaluación del sistema**: ejecuta `POST /verificacion/general` con 10/20/30 consultas de prueba; dona con índice general, explicación en lenguaje llano de cada métrica (primer resultado, dentro de los 3/5 mejores, similitud), desglose por intención (general, definición, procedimiento, autoridad, requisito, plazo) y por tipo de norma, y listado expandible de cada consulta de prueba con posición encontrada/aprobada.
- **Calidad por documento**: verificación individual o masiva (“Verificar todos” con progreso), badges de estado por umbral (≥80 verde / ≥50 ámbar / resto rojo / sin evaluar), filtros por título y segmento verificados/pendientes, y preguntas de prueba por documento.
- `QualityChart.vue`: dona SVG + barras de precisión sin librería de gráficos (ligero y reutilizado en carga, detalle y calidad).

### 9.6 Administración del LLM (modo, proveedores, uso)
- `LlmModoTab.vue`: estado actual del modo global y conmutador **local vs externo** (tarjetas con descripción: modelo local en CPU/GPU frente a proveedor OpenAI-compatible), verificador de si se usó proveedor externo y opción de persistir el cambio en `.env`.
- `ProveedoresTab.vue`: CRUD de proveedores (nombre, base URL, modelo, API key enmascarada, habilitar/deshabilitar), búsqueda, segmentos por estado y **prueba de conexión/modelo** con aviso de resultado; edición sin exponer la clave guardada.
- `UsoTab.vue`: resumen de consumo (`GET /llm/uso/resumen`) con rango de fechas: seis tarjetas (llamadas totales/exitosas/fallidas, tokens prompt/completados/totales) y dos gráficos ECharts (por modelo y por proveedor, dobles ejes llamadas/tokens, carga diferida).

### 9.7 Tipos de norma
`TiposTab.vue` + `TipoModal.vue`: CRUD del catálogo jerárquico (nombre, prioridad, activo), búsqueda, filtros activos/inactivos y agrupación por nivel (Constitución → leyes nacionales → decretos → departamental → reglamentos/guías → municipal). Este catálogo alimenta los selectores del chat, la búsqueda y la biblioteca.

### 9.8 Control de acceso y experiencia por rol (UI)

| Pantalla | Visitante (sin sesión) | Usuario autenticado | Roles admin (1–4, 18) | Superadmin (1, 18) |
|---|---|---|---|---|
| Asistente IA flotante (chat, fuentes, PDF, modal documento+IA) | Visible (la app la monta a nivel raíz; endpoints de lectura son públicos) | Uso | Uso | Uso |
| Biblioteca (listar, ver, preguntar, detalle/chunks) | — | Consulta | + editar/eliminar documentos | + subir documentos |
| Búsqueda semántica / Calidad | — | Consulta/verificación (vía ruta del módulo) | Igual | Igual |
| Tipos de norma / Modo IA / Proveedores / Métricas de uso | — | Oculto (ítem de menú y vista restringidos) | Oculto | Gestión completa |

- La ruta `/sinagersat/motor-ia/:tab` cuelga del área autenticada (`requiresAuth`); `/sinagersat/motor-ia` redirige a "Biblioteca". La sección "Plataforma de aprendizaje" del menú lateral solo expone a roles no-superadmin la biblioteca; `MotorIaAdminView` degrada a "Biblioteca" si se pide una pestaña restringida.
- El cliente web adjunta el JWT de sesión (`localStorage rea_token`) en todas las escrituras (subir/editar/borrar documentos, tipos, grupos, modo, proveedores, verificaciones); ante 401/403 muestra mensajes amigables (reinicio de sesión o aviso de bloqueo WAF/proxy cuando la respuesta no es JSON).
- Diálogo global “Sin permiso” (`usePermiso` + `SinPermisoModal`) al intentar acciones fuera del rol (p. ej. subir documentos sin ser superadmin).

### 9.9 Métricas públicas (landing)
`components/landing/SeccionMotoria.vue` (dentro de `LandingView.vue`) consume `GET /api/v2/publico/motor-ia/resumen`: tarjetas animadas (documentos indexados, fragmentos vectorizados, proveedores LLM activos) y barras con % de éxito de llamadas de embeddings y de LLM, con degradación silenciosa si la API falla (el landing no se rompe). Visibilidad institucional del esfuerzo PAI sin exponer datos sensibles.

### 9.10 Base técnica compartida del frontend
- **Cliente de API**: `src/api/motoria.ts` centraliza el prefijo `/api/v2/motor-ia` (`API_MOTORIA_BASE_URL` en `src/api/config.ts`) con un wrapper por endpoint y el parser `chatStream()`: lee SSE `data:` línea a línea, separa eventos `token/done/error`, soporta `AbortSignal`, tolera cortes conservando lo recibido y descarta bloques de razonamiento interno del modelo antes de pintar.
- **Codificación robusta**: corrección transparente de mojibake (`deepFixMojibake` en JSON, `fixMojibake` token a token) para que los textos normativos con acentos se muestren correctos.
- **Render seguro**: markdown saneado con `marked` + `DOMPurify` y renderer propio de citas (`src/utils/motoria.ts`); badges jerárquicos de 6 niveles por prioridad normativa; utilidades de fechas/importes en `es-BO`.
- **Sistema visual propio**: íconos SVG inline (`src/icons/motoria.ts`), hoja compartida `src/styles/motoria-shared.css` (cargada en `main.ts`) y modales gestionados por `useModals` (estado global: detalle/edición de documento, tipos, PDF, chat de documento).
- **Reuso transversal en la plataforma**: `ConfirmDialog` y `AppIcon` del módulo motoria ya se consumen fuera de la PAI (RIDA, solicitudes, usuarios), consolidándolos como biblioteca de UI compartida.

## 10. Vinculación con documentos específicos e interoperabilidad

### 10.1 Vinculación ya operativa (Motor IA + interfaz web)
- **Trazabilidad por fuente**: cada respuesta incluye fuentes con `documento_id`, título, tipo, numerales y similitud; además mapa de citas por fragmento. En la UI esto se materializa en chips de cita `[n]` navegables, lista de fuentes por respuesta y apertura directa del documento citado.
- **Consulta dirigida a documento específico**: `documento_id` en chat/búsqueda. Operativo desde la UI en el modal “documento + chat” (biblioteca y fuentes del chat global).
- **Consulta sobre conjunto definido**: `documento_ids` y/o `grupo_id` (combinables, deduplicados), disponible en la API de chat/búsqueda y prevista para selectores de contexto en la UI (§13).
- **Consulta contextual por sección/pantalla**: `termino` + grupo/documento (orientado a ayuda dentro de formularios como EDAN), disponible en la API y prevista su integración en las pantallas de formulario (§13).
- **Acceso al original**: descarga/preview del PDF indexado (`/documentos/{id}/descargar`) con vista en línea y botón de descarga en chat de documento, biblioteca y detalle.
- **Inspección de evidencia**: chunks visibles por documento (`/documentos/{id}/chunks`) para auditoría, expuestos en el modal de detalle.

### 10.2 Vinculación con Repositorio institucional (estado actual)
- El módulo `repositorio` (`/api/v2/repositorio`) gestiona documentos administrativos/casos con metadatos, origen (`EDAN`, `RIDA`, `DOC_PRECEDENTE`), tipo documental y archivo físico (`path_archivo`).
- Motor IA opera con su propio acervo (`motor_ia.documentos/chunks` + `uploads/motor_ia/`) para garantizar un pipeline RAG controlado y medible.
- La vinculación es funcional y está operativa: cualquier documento del repositorio se incorpora al corpus de la PAI mediante carga, extracción de texto, chunking, embeddings con modelo local e indexación en pgvector, quedando consultable con citas a la fuente.
- Como evolución natural de esta interoperabilidad, se contempla una ingesta sincronizada automática `repositorio.documentos` -> `motor_ia.documentos/chunks` con ID de origen común, para trazabilidad institucional aún más directa (compatible con la arquitectura actual).

### 10.3 Potencial de vinculación (evolución natural, compatible con la arquitectura)
- Crear puente de ingesta desde Repositorio (por `id_documento`, `origen`, tipo, municipio/gestión) hacia indexación RAG.
- Guardar referencia de origen (`id_documento_repositorio`/ruta/hash) en metadatos o columna de vínculo para trazabilidad cruzada.
- Reutilizar el pipeline existente (extracción -> chunking -> embeddings -> pgvector) sin cambiar el contrato de chat.
- Habilitar paquetes por contexto operativo (ej. grupo “EDAN”, grupo “Declaratorias”, grupo “Normativa municipal”) con pantalla de administración en el frontend.

## 11. Modelo de IA y estrategia de infraestructura

### 11.1 Operación actual (viable sin GPU)
- **Embeddings**: servicio local en CPU (ONNX), separado de la API, con cache persistente y configuración de hilos/lotes; adecuado para servidores sin GPU.
- **LLM**: consumo por API de proveedores externos compatibles con formato OpenAI-compatible. La plataforma permite registrar cualquier proveedor compatible (base URL + modelo + credencial).
- **Selección y resiliencia**: proveedores habilitados se seleccionan aleatoriamente; ante fallos se aplica cooldown temporal y se intenta con otros proveedores activos.
- **Configuración flexible**: por variables de entorno y/o registro en BD (`proveedores_llm`), con modo global `local`/`external` y opción por petición (`llm_externo`).

### 11.2 Diseño preparado para infraestructura futura (modelo local)
- La arquitectura incluye modo `local` y parámetro de selección por solicitud (`llm_externo=false` o modo global local); la UI “Modo IA” permite conmutarlo y persistirlo.
- El cambio de proveedor/modo no altera el contrato de las APIs de chat/búsqueda, y por tanto no requiere cambios en el frontend.
- Esto permite migración gradual a modelo local cuando exista infraestructura (CPU/GPU/recursos del VIDECI) o esquema híbrido (local + externo), manteniendo el mismo frontend y las mismas integraciones.

### 11.3 Seguridad operativa de credenciales
- Las API keys de proveedores LLM se almacenan cifradas (AES-256-GCM) y no se devuelven en texto plano por la API; la UI solo muestra indicador de clave configurada y campo para reemplazarla.
- La llave maestra se maneja como archivo de servidor (`.keys/`, fuera de git).

## 12. Resultados — Capacidades diferenciales logradas

- **RAG híbrido** (semántico + texto + intención), no solo búsqueda por palabras clave.
- **Citas y evidencia** por documento/chunk para validar respuestas, con navegación clicable desde la interfaz hasta la fuente y el PDF original.
- **Interfaz web completa en operación**: asistente global, modal documento+IA, biblioteca, búsqueda semántica, evaluación de calidad, administración de LLM/proveedores y métricas — integrada a la navegación y roles de SINAGER-SAT.
- **Asistencia contextual** por documento, grupo y término/sección (útil para tutoría guiada en formularios), disponible en API y en progresiva explotación desde la UI.
- **Jerarquía normativa configurable** (tipos/prioridad) alineable a normativa boliviana, administrable visualmente.
- **Multicanal**: texto (chat/búsqueda) con UI operativa; voz disponible a nivel API con UI prevista en la evolución.
- **Evaluación de calidad** (precision@1/3/5 por documento y evaluación general) con pantalla dedicada y explicación amigable de métricas.
- **Observabilidad de consumo** (LLM y embeddings) con tablero de uso filtrable por fechas.
- **Aislamiento** en esquema `motor_ia` y convivencia con módulos SINAGER-SAT.
- **Métrica pública agregada** para visibilidad institucional sin exponer información sensible.

## 13. Estado de madurez y recomendaciones

### Fortalezas listas
- Flujo extremo a extremo operativo: cargar PDF -> indexar -> consultar -> citar fuente -> verificar calidad, íntegramente operable desde la interfaz web (biblioteca, chat, calidad).
- Integración al ecosistema SINAGER-SAT por API y por navegación (sección “Plataforma de aprendizaje”, asistente flotante transversal, métricas públicas en el landing).
- Base para administración de conocimiento normativo/técnico con control de acceso por rol en la UI.

### Recomendaciones y evolución prevista
- **Enriquecimiento continuo del corpus**: los documentos del Repositorio/SINB se integran a la PAI vía RAG (carga -> embeddings locales -> indexación pgvector); como siguiente paso se contempla una ingesta sincronizada automática con ID de origen común para trazabilidad institucional aún más directa.
- **OCR** para ampliar la ingesta a PDFs escaneados (la carga actual opera sobre PDFs con capa de texto).
- **Política de acceso unificada**: alinear los endpoints de consulta/gestión LLM a la política institucional por perfil/rol (hoy la UI los oculta por rol; la verificación adicional a nivel API queda como refuerzo recomendado).
- **UI de voz**: el endpoint `/voz` ya está envuelto en el cliente web (`motoriaApi.voz`); se prevé añadir captura de micrófono (MediaRecorder) y botón de consulta por voz en el chat para usuarios en campo.
- **UI de grupos y contexto por pantalla**: `grupo_id`, `documento_ids` y `termino` están disponibles en la API de chat/búsqueda; se prevé la pantalla de administración de grupos y el cableado de ayuda contextual en formularios (p. ej. EDAN).
- **Memoria conversacional y feedback**: evolución del historial (hoy persistente en el navegador, `localStorage`) a sesiones en servidor con calificación de respuestas para mejora continua.
- **Reindexación masiva administrativa**: operación controlada cuando cambie el modelo de embeddings.
- **Pruebas conjuntas con VIDECI/SINAGER-SAT**: protocolo formal de validación de exactitud por dominios (Ley 602, EDAN, declaratorias, manuales), ejecutable desde la pestaña Calidad con evidencia por consulta de prueba.

## 14. Potencial de uso institucional

- Asistente normativo para técnicos/autoridades sobre Ley 602 y normativa de gestión de riesgos (ya accesible desde cualquier pantalla de la plataforma).
- Tutor operativo para llenado y comprensión de procesos EDAN y flujos asociados (modal documento+chat sobre manuales, con ayuda contextual en formulario en roadmap).
- Buscador semántico de manuales, guías, planes y resoluciones con evidencia verificable.
- Mesa de ayuda técnica 24/7 para GAD/GAM/ETAs (web operativa; voz y móvil sobre la misma API).
- Base de aprendizaje continuo: incorporar nuevos documentos oficiales y medir calidad antes de publicar, todo desde la interfaz.

## 15. Conclusiones

1. **El Producto 4 de los TdR está entregado**: la PAI funciona de extremo a extremo dentro del ecosistema SINAGER-SAT, con backend de inteligencia normativa (RAG + pgvector + embeddings locales) y una interfaz web completa en operación (asistente global, biblioteca, tutoría sobre documentos, búsqueda semántica, calidad y administración del LLM).
2. **La promesa de asistencia técnica experta con reducción de alucinación está materializada**: las respuestas se generan solo sobre el corpus normativo boliviano indexado, con citas navegables a la fuente y acceso inmediato al PDF original; la exactitud es medible (precision@1/3/5 por documento y por sistema) y verificable por VIDECI/SINAGER-SAT desde la pestaña Calidad.
3. **El requisito de infraestructura se cubre de forma pragmática**: la solución opera sin GPU (embeddings locales en CPU + LLM externo configurable), y la arquitectura permite conmutar a modelo local (o híbrido) cuando el servidor del VIDECI disponga de los recursos, sin cambios de contrato en APIs ni en la interfaz.
4. **La Base de Datos Nacional y el repositorio documental quedan integrados al acceso al conocimiento**: interoperan con la PAI a través del pipeline RAG (ingesta → chunking → embeddings → pgvector), cumpliendo el propósito de facilitar el uso del conocimiento disponible, la toma de decisiones y el aprendizaje continuo en el ecosistema institucional.

## 16. Anexo A — Evidencia técnica (archivos clave)

### A.1 Backend
- API Motor IA: `api/motor_ia/router.py`, `api/motor_ia/routes/chat.py`, `api/motor_ia/routes/busqueda.py`, `api/motor_ia/routes/documentos.py`, `api/motor_ia/routes/grupos.py`, `api/motor_ia/routes/tipos.py`, `api/motor_ia/routes/llm.py`, `api/motor_ia/routes/verificacion.py`, `api/motor_ia/routes/voz.py`
- Núcleo RAG/IA: `api/motor_ia/core/rag.py`, `api/motor_ia/core/chunking.py`, `api/motor_ia/core/embeddings.py`, `api/motor_ia/core/llm.py`, `api/motor_ia/core/verificacion.py`, `api/motor_ia/core/stt.py`
- Datos/config: `api/motor_ia/db/queries.py`, `api/motor_ia/db/connection.py`, `api/motor_ia/config.py`, `api/motor_ia/security.py`
- Migraciones: `despliegue/migraciones/v2.63.0_motor_ia.sql`, `despliegue/migraciones/v2.63.1_motor_ia_uso_embeddings.sql`, `despliegue/migraciones/v2.66.0_publico_metricas.sql`
- Embeddings local: `services/motoria_embeddings/main.py`, `deploy/systemd/motoria-embeddings.service`
- Despliegue/operación: `deploy/desplegar_todo.sh`, `deploy/verificar.sh`, `deploy/systemd/sinagersat-api.service`, `deploy/systemd/sinagersat-verificar-llm.service`, `deploy/systemd/sinagersat-verificar-llm.timer`
- Integración pública: `api/publico/router.py`, `api/publico/service.py`
- Documentación existente: `docs/motor_ia/README.md`, `docs/motor_ia/API_IA.md`, `docs/motor_ia/PLAN_INTEGRACION.md`

### A.2 Frontend (Plataforma Web PaginaSINAGER-SAT)
- Cliente API y streaming: `src/api/motoria.ts` (wrappers + `chatStream` SSE), `src/api/config.ts` (`API_MOTORIA_BASE_URL`), `src/api/publico.ts` (`obtenerMotoriaResumen`)
- Enrutamiento y navegación: `src/router/index.ts` (rutas `motor-ia/:tab`), `src/components/layout/AppLayout.vue` (sección “Plataforma de aprendizaje”, títulos y control por rol)
- Asistente y chats: `src/App.vue` (montaje global), `src/components/motoria/FloatingChat.vue`, `ChatTab.vue`, `DocChatModal.vue`, `PdfPreviewModal.vue`
- Pantallas de gestión: `src/views/MotorIaAdminView.vue`, `src/components/motoria/BusquedaTab.vue`, `DocumentosTab.vue`, `UploadModal.vue`, `DocDetailModal.vue`, `DocEditModal.vue`, `CalidadesTab.vue`, `QualityChart.vue`, `TiposTab.vue`, `TipoModal.vue`, `LlmModoTab.vue`, `ProveedoresTab.vue`, `UsoTab.vue`, `ConfirmDialog.vue`, `AppIcon.vue`
- Composables y utilidades: `src/composables/useModals.ts`, `useTipos.ts`, `useDocChat.ts`, `useConfirm.ts`, `usePermiso.ts`, `src/utils/motoria.ts` (markdown saneado, citas, badges), `src/icons/motoria.ts`, `src/styles/motoria-shared.css`
- Métricas públicas: `src/components/landing/SeccionMotoria.vue`, `src/views/LandingView.vue`
