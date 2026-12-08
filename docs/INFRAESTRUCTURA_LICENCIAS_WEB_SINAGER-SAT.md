# Infraestructura, software, frameworks y licencias — Web SINAGER-SAT

**Documento:** inventario técnico y legal de la aplicación web
**Generado:** 2026-12-07
**Alcance verificado:** repo `PaginaSINAGER-SAT` (SPA desplegable) + recursos externos consumidos en tiempo de ejecución
**Método:** lectura de `package.json`, campo `license`/`version` real de cada paquete instalado en `node_modules`, `vite.config.ts`, `src/api/apiEnv.ts`, `vite.config` proxy, greps de servicios externos (tiles, fuentes, APIs) y `README.md`

> **Cómo leer “Vigencia”:** en software libre la licencia **no vence** (es perpetua), pero está **condicionada** a cumplir sus términos (incluir el aviso de licencia / atribución). En servicios externos la vigencia **sí depende del plan/política activa** del proveedor.

---

## 1. Resumen del stack

| Componente | Software / framework | Versión instalada | Licencia | Vigencia | Estado |
|---|---|---|---|---|---|
| Framework de UI | Vue 3 | 3.5.40 | MIT | Perpetua (sin vencimiento) | Producción |
| Lenguaje | TypeScript | 6.0.3 | Apache-2.0 | Perpetua | Producción |
| Bundler / dev server | Vite | 8.1.5 | MIT | Perpetua | Producción |
| En runtime JS | Node.js (local) | 24.15.0 | ISC | Perpetua | Herramienta local |
| Gestor de paquetes | npm | 11.12.1 | Artistic-2.0 / MIT | Perpetua | Herramienta local |
| Control de versiones | Git | 2.54.0 (cliente local) | GPL-2.0 | Perpetua | Herramienta local |
| Estado global | Pinia | 4.0.2 | MIT | Perpetua | Producción |
| Enrutado | Vue Router | 4.6.4 | MIT | Perpetua | Producción |
| HTTP cliente | Axios | 1.18.1 | MIT | Perpetua | Producción |
| Mapas | Leaflet (+ markercluster) | 1.9.4 (+1.5.3) | BSD-2-Clause (+ MIT) | Perpetua | Producción |
| Gráficos | Apache ECharts | 6.1.0 | Apache-2.0 | Perpetua | Producción |
| PDF (generación) | pdfmake (+ Roboto embebido) | 0.3.11 | MIT (fuente: Apache-2.0/OFL, verificar distribución) | Perpetua | Producción |
| PDF (visualización) | pdfjs-dist | 6.3.289 | Apache-2.0 | Perpetua | Producción |
| PDF (manipulación) | pdf-lib | 1.17.1 | MIT | Perpetua | Producción |
| Firma digital / validación | pdfjs + backend (Jacobitus como app externa) | — | Propio / externo | Verificar | Ver §5 |
| Excel | xlsx (SheetJS) | 0.18.5 | Apache-2.0 (en npm) | **Riesgo**: versiones nuevas de SheetJS exigen su propio registro/licencia comercial | Ver §6 |
| Markdown (chat IA) | marked | 18.0.9 | MIT | Perpetua | Producción |
| Sanitizado HTML | DOMPurify | 3.4.13 | MPL-2.0 **o** Apache-2.0 | Perpetua | Producción |
| Utilidades reactivas | @vueuse/core | 14.3.0 | MIT | Perpetua | Producción |
| Fechas | date-fns | 4.4.0 | MIT | Perpetua | Producción |
| Efecto libro (manuales) | page-flip | 2.0.7 | MIT | Perpetua | Producción |

---

## 2. Dependencias de producción (`dependencies`)

| Paquete | Especificación | Instalado | Licencia | Uso en la web |
|---|---|---|---|---|
| `@types/pdfmake` | ^0.3.3 | 0.3.3 | MIT | Tipos TS de pdfmake (solo compilación) |
| `@types/xlsx` | ^0.0.35 | 0.0.35 | MIT | Tipos TS (paquete stub/legado) |
| `@vueuse/core` | ^14.3.0 | 14.3.0 | MIT | Composables (clipboard, media query, etc.) |
| `axios` | ^1.18.1 | 1.18.1 | MIT | Clientes `api` / `apiV2` (v1 y v2) + interceptor 401 |
| `date-fns` | ^4.4.0 | 4.4.0 | MIT | Formateo de fechas/horas |
| `dompurify` | ^3.4.13 | 3.4.13 | MPL-2.0 OR Apache-2.0 | Limpieza de HTML del chat IA (`renderMd`) |
| `echarts` | ^6.1.0 | 6.1.0 | Apache-2.0 | Gráficos EDAN/OND/almacenes |
| `leaflet` | ^1.9.4 | 1.9.4 | BSD-2-Clause | Mapas (REA, EDAN, RIDA, SIN-B, OND, calor) |
| `leaflet.markercluster` | ^1.5.3 | 1.5.3 | MIT | Agrupación de marcadores |
| `marked` | ^18.0.9 | 18.0.9 | MIT | Render markdown de respuestas IA |
| `page-flip` | ^2.0.7 | 2.0.7 | MIT | Manuales tipo libro en modal |
| `pdf-lib` | ^1.17.1 | 1.17.1 | MIT | Manipulación de PDF (firma/marques) |
| `pdfjs-dist` | ^6.3.289 | 6.3.289 | Apache-2.0 | Vista previa de PDF en navegador |
| `pdfmake` | ^0.3.11 | 0.3.11 | MIT | Generación de PDF (EDAN, RIDA, motor de cálculo, manual) |
| `pinia` | ^4.0.2 | 4.0.2 | MIT | Stores (auth, reportes, catálogos, dashboard, etc.) |
| `vue` | ^3.5.39 | 3.5.40 | MIT | Framework principal |
| `vue-router` | ^4.6.4 | 4.6.4 | MIT | Rutas y guardas por rol |
| `xlsx` | ^0.18.5 | 0.18.5 | Apache-2.0 (publicado en npm) | Exportación Excel (reportes, motor, usuarios) |

## 3. Dependencias de desarrollo (`devDependencies`)

| Paquete | Especificación | Instalado | Licencia | Uso |
|---|---|---|---|---|
| `@types/dompurify` | ^3.0.5 | 3.0.5 | MIT | Tipos |
| `@types/leaflet` | ^1.9.21 | 1.9.21 | MIT | Tipos |
| `@types/node` | ^24.13.2 | 24.13.3 | MIT | Tipos Node |
| `@vitejs/plugin-vue` | ^6.0.7 | 6.0.8 | MIT | Plugin SFC |
| `@vue/tsconfig` | ^0.9.1 | 0.9.1 | MIT | Base tsconfig |
| `typescript` | ~6.0.2 | 6.0.3 | Apache-2.0 | Compilación/tipado |
| `vite` | ^8.1.1 | 8.1.5 | MIT | Dev server + build |
| `vue-tsc` | ^3.3.5 | 3.3.7 | MIT | Chequeo de tipos de `.vue` |

**Scripts del proyecto** (`package.json`): `dev` = `vite` · `build` = `vue-tsc -b && vite build` · `preview` = `vite preview`.

---

## 4. Servicios y recursos externos usados en tiempo de ejecución

| Servicio / recurso | Endpoint o proveniencia | Tipo | Licencia / términos | Vigencia | Obligaciones |
|---|---|---|---|---|---|
| API SINAGER-SAT v1 | `${API_PREFIX}/api/v1` | Backend propio | Propio (AGRIdigital-Climbat / VIDECI) | Según contrato interno | — |
| API SINAGER-SAT **v2** | `${API_PREFIX}/api/v2` | Backend propio | Propio | Según contrato interno | Base real de Motor IA |
| Motor IA | `${API_PREFIX}/api/v2/motor-ia` (health, documentos, tipos-documento, busqueda, chat SSE, llm/*) | Backend propio + LLM | Propio | Según contrato interno | — |
| **OpenStreetMap** (tiles ráster) | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Teselas de mapa | Datos **ODbL** · Imágenes CC-BY-SA · uso sujeto a *Tile Usage Policy* | **Depende de la política de OSMF** y del volumen | **Atribución obligatoria** a © OpenStreetMap |
| **Esri World Imagery** (satélite) | `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/...` | Teselas de mapa | Términos de Esri (uso con atribución; licenciamiento según plan) | **Requiere suscripción/licencia activa** | Atribución + cumplimiento de términos Esri |
| **CARTO** (basemap claro) | `https://{s}.basemaps.cartocdn.com/light_all/...` | Teselas de mapa | CARTO Basemaps (atribución requerida; límites de plan gratuito) | Según plan | Atribución a CARTO + OSM |
| **Google Fonts** (Inter 300-800) | `@import https://fonts.googleapis.com/css2?family=Inter...` | Tipografía | Fuente: **SIL Open Font License 1.1** · servicio: términos de Google | Fuente perpetua; servicio según términos de Google | Conservar aviso OFL; el servicio puede requerir revisión de política de privacidad |
| **Roboto** (empaquetada en pdfmake `vfs_fonts`) | `node_modules/pdfmake/build/vfs_fonts.js` | Tipografía embebida en PDFs | Distribuida por pdfmake (Apache-2.0/OFL según versión) | Perpetua | Incluir aviso de la fuente en PDFs generados |
| Datos Censo 2024 | Pantalla “Datos Censo 2024” + `censoMunicipioCache` | Dato estadístico | INE (Bolivia) — datos públicos con fuente | Según publicación/vigencia del INE | Citar fuente INE y año |
| Jacobitus (firma digital) | Descarga desde la app (`FirmaDigitalView`) | Software de terceros | **A verificar** (open source del Estado Plurinacional) | **A verificar** | Revisar licencia y requisitos de instalación |
| Proveedores LLM (Motor IA) | Configurados en backend (pestaña “Proveedores de IA”) | API externa de IA | Contrato/comercial de cada proveedor | **Por contrato/créditos: sí vence** | Claves, cuotas y vigencia dependen del proveedor |

---

## 5. Backend, datos e infraestructura declarada

| Elemento | Tecnología declarada | Licencia | Verificación desde este repo |
|---|---|---|---|
| API | **FastAPI (Python)** | MIT | No está en este repo (repo front-end); endpoints probados vía proxy |
| Base de datos | **PostgreSQL** | PostgreSQL License (libre, perpetua) | Externa al repo |
| Proxy / servidor inverso | **OpenResty** (nginx+Lua, citado en comentarios de `vite.config.ts` y `apiEnv.ts`) | BSD-2-Clause | Externo al repo |
| Host producción | `https://sinagersat.defensacivil.gob.bo` (activo: `API_ENV = 'prod'`) | — | **Certificado TLS / vigencia: no verificado aquí** |
| Host desarrollo | `https://api.climbat.net` | — | Probado: `motor-ia/health` → 200 |
| Autenticación | JWT en `localStorage` (`rea_token`) + interceptor 401 | Propio | Verificado en `src/api/config.ts` |
| Migraciones SQL | `migrations/001_motor_necesidades.sql` | Propio | Presente |
| Pruebas backend | `tests/test_motor.py` (pytest → MIT) | Propio | Presente (no ejecutado aquí) |
| CI/CD | No se encontró configuración de pipeline en el repo | — | Despliegue por `dist/` / `dist.zip` |

---

## 6. Riesgos y puntos a resolver (de licencias/vigencia)

| # | Hallazgo | Impacto | Acción recomendada |
|---|---|---|---|
| 1 | **`attributionControl: false`** en varios mapas (`MapaView.vue:1056`, `CensoPoblacionView.vue:1375`, `MapaCalorView.vue:438`, `FichaIndicadorView.vue:1030`, `ReportePreviewView.vue:287`, `SinbMunicipioModal.vue:465`) | OSM/Esri/CARTO **exigen atribución**; ocultarla incumple sus términos | Reactivar atribución o añadir crédito visible (p. ej. “© OpenStreetMap, © Esri”) |
| 2 | **Esri World Imagery** como capa satelital | Uso institucional suele requerir **licencia/suscripción Esri** | Confirmar contrato Esri o sustituir por alternativa libre |
| 3 | **`xlsx` 0.18.5** (SheetJS) | SheetJS ya no publica versiones nuevas en npm; su distribución actual es bajo licencia propia/comercial | Congelar 0.18.5 con aviso, o migrar a `exceljs`/`write-excel-file` |
| 4 | **Google Fonts vía `@import`** en `global.css` | Carga desde terceros; en la UE/BO puede haber reparos de privacidad | Autohospedar Inter (OFL 1.1 lo permite) |
| 5 | `@types/xlsx` es un paquete **stub/deprecado** | Puede dar tipos erróneos | Quitarlo y usar los tipos del paquete |
| 6 | Sin `LICENSE` ni `NOTICE` en el repo | Falta aviso consolidado de licencias | Añadir `LICENSE` + `THIRD-PARTY-NOTICES.md` |
| 7 | **Vigencia TLS / hosting** de `sinagersat.defensacivil.gob.bo` | No verificada desde el repo | Revisar certificado y plan de renovación |
| 8 | **Claves/cuotas de proveedores LLM** (Motor IA) | Vencen o se agotan (falla el chat con “Connection error”) | Monitoreo de uso + contrato con margen |
| 9 | `web-referencia-SINB/` con **65 librerías vendorizadas** (jQuery, Bootstrap 4, DataTables, Flot, morris, raphael, font-awesome, moment, jszip, pdfmake antiguo…) | No se despliega, pero **viaja en el repo** y mezcla licencias (GPL/MIT/Apache) | Aislar en otro repo o borrar del historial si no es referencia viva |

---

## 7. Módulos que forman “toda la web” (dentro del mismo SPA)

| Módulo | Ruta en el repo | Montaje |
|---|---|---|
| REA / EDAN / RIDA (núcleo operativo) | `src/views`, `src/components` | `src/router/index.ts` |
| SIN-B (Biodiversidad) | `src/sinb/` | `...sinbRouteList` en el router |
| OND (Objetivos de Desarrollo) | `src/ond/` | `...ondRouteList` en el router |
| Repositorio Nacional | `src/repositorio_nacional/` | rutas + `repoAuth` |
| Administración | `src/admin/` | rutas `ajustes/*`, `usuarios`, `catalogos` |
| Motor IA / Plataforma de aprendizaje | `src/components/motoria`, `src/views/MotorIaAdminView.vue` | grupo lateral “Plataforma de aprendizaje” |
| Docs y manuales | `src/docs/manualWeb/*` + `scripts/manual-web.mjs` | genera `docs/MANUAL_USUARIO_WEB_SINAGER-SAT.pdf` (v1.2, 36 págs) |

---

## 8. Estado del repositorio

| Campo | Valor |
|---|---|
| Nombre del proyecto (package) | `rea-web` (private, `version 0.0.0`) |
| Remoto | `https://github.com/AGRIdigital-Climbat/PaginaSINAGER-SAT.git` |
| Rama actual | `respaldo/todo-2026-12-06` |
| Salida de build | `dist/` (también `dist.zip` en el repo) |

---

## 9. Verificación funcional realizada (2026-12-07)

Pruebas reales de Motor IA sobre **API v2** (vía proxy de Vite en `localhost:5173`):

| Prueba | Resultado |
|---|---|
| `GET /api-proxy/api/v2/motor-ia/health` | **200** `{"status":"ok","module":"motor-ia"}` |
| `GET /api-proxy/api/v2/motor-ia/documentos` | **200** (lista con documento “Manual usuario”, id 7) |
| `GET /api-proxy/api/v2/motor-ia/tipos-documento` | **200** (Constitución, Tratado, Ley Nacional, DS…) |
| `POST /api-proxy/api/v2/motor-ia/busqueda` | **200** con resultado semántico |
| `POST /api-proxy/api/v2/motor-ia/chat` | **200** `text/event-stream` (SSE con tokens) |
| Modal “Preguntar” en Biblioteca (PDF + chat) | PDF cargado y respuesta real del asistente |

---

## 10. Fuentes de esta información

- `package.json`, `node_modules/*/package.json` (campos `version` y `license`)
- `vite.config.ts` (proxy `/api-proxy`, `/api/v1`, `/api/v2`, `/uploads`)
- `src/api/apiEnv.ts`, `src/api/config.ts`, `src/api/motoria.ts`
- `src/views/*` (uso de Leaflet/tile layers y `attributionControl`)
- `src/styles/global.css` (Google Fonts Inter)
- `README.md` (tabla de arquitectura: FastAPI, PostgreSQL, Leaflet + ArcGIS)
- `scripts/manual-web.mjs` (pdfmake + fuente embebida)
