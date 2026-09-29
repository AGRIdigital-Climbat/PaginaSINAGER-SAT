# SINAGER-SAT | REA · EDAN · RIDA

Sistema web integrado para el registro, evaluación y gestión de Eventos Adversos, Evaluación de Daños y Análisis de Necesidades, y Registro de Intervenciones del programa SINAGER-SAT (Sistema Nacional de Gestión de Riesgos).

## Descripción general

Plataforma SPA (Single Page Application) con login único y acceso dividido por roles. Permite a funcionarios registrar incidentes con geolocalización GPS y fotografías (REA), realizar evaluaciones de daños y necesidades post-evento (EDAN), y próximamente registrar intervenciones (RIDA).

## Arquitectura

| Componente | Tecnología |
|------------|-----------|
| Frontend | Vue 3 + TypeScript + Vite |
| Estado | Pinia |
| Router | Vue Router 4 |
| Mapas | Leaflet + ArcGIS Satellite |
| API HTTP | Axios |
| Backend | FastAPI (Python) |
| Base de datos | PostgreSQL |

## Roles del sistema

| Rol | id_rol | Acceso |
|-----|--------|--------|
| **Superadmin** | 1 | Acceso total: REA, EDAN, RIDA, usuarios, configuración |
| **Admin** | 2 | Gestión de usuarios y reportes del sistema |
| **VIDECI Regional** | 3 | Reportes y seguimiento regional |
| **UGR Sectores** | 4 | Reportes y seguimiento por sectores |
| **UGR Gobernación** | 5 | Reportes y seguimiento departamental |
| **UGR Municipio** | 6 | REA de su municipio + EDAN + creación de Responsables Locales |
| **Responsable Local** | 7 | Solo registro de reportes REA en su comunidad |

## Módulos principales

### REA — Reporte de Eventos Adversos

- **Formulario de reporte**: tipo de evento, fecha, hora, descripción, coordenadas GPS (auto/manual), fotografía, categorías de afectación
- **Todos los campos son obligatorios** con validación en tiempo real
- **Vista previa** antes de enviar
- **Dashboard**: estadísticas por estado, reportes recientes, sincronización con el servidor
- **Historial**: tabla filtrable por estado + **pestaña Mapa** con marcadores coloreados
- **Popups de mapa**: info básica + "Ver reporte" (navega al detalle) + "Abrir en Google Maps"
- **Detalle del reporte**: documento completo con ubicación, mapa miniatura, foto, categorías

#### Flujo de estados REA (UGR Municipio)
```
Enviado → (auto) → En revisión → [Crear EDAN] → Aprobado
                                → [Rechazado]  → Rechazado
```
- Rol 6 al abrir reporte "Enviado" → cambia automáticamente a "En revisión"
- En revisión aparecen botones **Crear EDAN** (aprueba y redirige a formulario EDAN con datos precargados) y **Rechazado**
- Ambos botones muestran confirmación antes de ejecutar

### EDAN — Evaluación de Daños y Análisis de Necesidades

Formulario completo con 13 secciones colapsables y badges **Completado / Pendiente**:

| # | Sección | Campos destacados |
|---|---------|-------------------|
| 01 | Datos Generales | Alcalde, fono, departamento → provincia → municipio, fecha/hora, localidades afectadas |
| 02 | Población Afectada | Total población, familias afectadas y damnificadas |
| 03 | Municipio Afectado | Tipo de evento, impacto en población, necesidades primera respuesta |
| 04 | Salud | Establecimientos de salud (según N° de localidades), necesidades |
| 05 | Infraestructura | Vías/puentes (tabla), infraestructura pública (tabla) |
| 06 | Servicios Básicos | Luz, agua, alcantarillado, gas, telecomunicaciones |
| 07 | Educación | Unidades educativas (tabla), afectación a alumnos/profesores |
| 08 | Vivienda | Comunidades con daño parcial/total (tabla) |
| 09 | Agropecuario | Cultivos, animales, infraestructura productiva (tablas) |
| 10 | Protección | Población vulnerable por grupo etario |
| 11 | Necesidades Humanitarias | Alimentos, refugio, higiene, herramientas, etc. |
| 12 | Comunidades Afectadas | Listado de comunidades/localidades/barrios |
| 13 | Responsable | Nombre, cargo, fono, correo |
| — | Declaración Jurada | Texto legal de responsabilidad |

- **Contador automático**: N° secuencial por municipio/año (se reinicia cada 1° de enero)
- **Precarga desde REA**: al hacer clic en "Crear EDAN" desde un reporte, tipo de evento, fecha, hora, coordenadas y ubicación se bloquean automáticamente
- **Campos bloqueados** del reporte no pueden modificarse
- **Vista previa** con todas las secciones antes de enviar

### RIDA — Registro y Empadronamiento de Familias
Núcleo **Formulario RIDA → Familia → Integrante** (API `/api/v2/rida/empadronamiento/*`). Roles 1, 2 y 6.

- **Formulario RIDA**: se deriva de una localidad EDAN (consolidada). `POST /formularios { id_edan_localidad, id_edan }`.
- **Familias**: 1:N dentro del formulario (`id_familia` autogenerado por BD, sin código `FAM-*`).
- **Integrantes**: datos personales, parentesco, jefe/a de hogar y condiciones (gestante/lactante/discapacidad).
- **Ubicaciones**: sub-entidad de la familia (coordenadas + tipo de albergue).
- Catálogos: `cat-parentesco`, `cat-tipo-discapacidad`, `cat-tipo-albergue`, `cat-estado-formulario` (con fallback local provisional). Enfermedad crónica pendiente de catálogo backend.
- Vistas: `RidaFormulariosView`, `RidaFormularioDetailView`; registro de familia/integrantes en modal `src/components/rida/RidaFamiliaModal.vue`; servicio `src/api/rida.ts`; store `src/stores/rida.ts`.
- Entrada desde `EdanConsolidadoDetailView`: botón **RIDA** por localidad.
- **Necesidades** (modal `RidaNecesidadModal`): desde la tarjeta de familia → "Registrar necesidad". Carrito de artículos, listado con estado (booleano Pendiente/Entregada) y prioridad (1–5). API `/api/v2/rida/necesidades/*` (`cat-categorias`, `cat-articulos`, `familias/{id}/necesidades`, `necesidades/{id}`). Servicio `src/api/ridaNecesidades.ts`, store `src/stores/ridaNecesidades.ts`. Catálogos administrables en `Configuración › Catálogos › RIDA`.
- Necesidades a nivel formulario, solicitudes, entregas, aprobaciones y sync quedan para fases posteriores.

### Administración de Usuarios
- CRUD completo de usuarios con asignación de roles
- UGR Municipio solo puede crear Responsables Locales (rol 7) en su municipio
- Ubicación geográfica con selects en cascada (departamento → provincia → municipio)

## Estados del sistema

| id_estado | Nombre | Uso |
|-----------|--------|-----|
| 1 | Enviado | REA: reporte nuevo pendiente |
| 2 | En revisión | REA: en proceso de revisión |
| 3 | Aprobado | REA: verificado, EDAN creado |
| 4 | Rechazado | REA: no procede |
| 5 | Cerrado | Caso resuelto |

## API Backend

API base: configuración en `src/api/config.ts`

### Autenticación
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/auth/login` | Login con usuario/contrasena → devuelve JWT |

### REA
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/rea/reportes` | Listar reportes (filtros: id_municipio, id_estado) |
| GET | `/rea/reportes/{id}` | Obtener un reporte por ID |
| GET | `/rea/reportes/mis-reportes` | Reportes del usuario autenticado |
| POST | `/rea/reportes` | Crear reporte |
| POST | `/rea/reportes/con-foto` | Crear reporte con fotografía (multipart) |
| PUT | `/rea/reportes/{id}/estado` | Cambiar estado del reporte `{ id_estado }` |
| GET | `/rea/estados` | Listar estados |

### EDAN
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/edan/evaluaciones` | Listar evaluaciones (filtro: id_municipio) |
| GET | `/edan/evaluaciones/{id}` | Obtener evaluación por ID |
| GET | `/edan/evaluaciones/mis-evaluaciones` | Evaluaciones del usuario autenticado |
| POST | `/edan/evaluaciones` | Crear evaluación |
| PUT | `/edan/evaluaciones/{id}` | Actualizar evaluación |
| DELETE | `/edan/evaluaciones/{id}` | Eliminar evaluación |

### Usuarios
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/usuarios/` | Listar usuarios |
| GET | `/usuarios/{id}` | Obtener usuario |
| POST | `/usuarios/` | Crear usuario |
| PUT | `/usuarios/{id}` | Actualizar usuario |

### Catálogos
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/catalogos/departamentos` | Lista de departamentos |
| GET | `/catalogos/provincias/{id_depto}` | Provincias por departamento |
| GET | `/catalogos/municipios/{id_prov}/{id_depto}` | Municipios por provincia |

## Estructura del proyecto

```
rea-web/
├── public/images/              # Logos institucionales
├── src/
│   ├── api/                    # Servicios HTTP
│   │   ├── config.ts           # Axios instance + interceptors
│   │   ├── auth.ts             # Login, register
│   │   ├── reportes.ts         # REA CRUD + cambio de estado
│   │   ├── edan.ts             # EDAN CRUD + case conversion
│   │   ├── usuarios.ts         # Usuarios CRUD
│   │   └── catalogos.ts        # Departamentos, provincias, municipios, etc.
│   ├── components/layout/      # AppLayout (sidebar, header, footer)
│   ├── composables/            # useGeolocation
│   ├── router/                 # Vue Router + guards de autenticación
│   ├── stores/                 # Pinia stores
│   │   ├── auth.ts             # Auth state (token, user, roles)
│   │   ├── reportes.ts         # REA state (CRUD, filtros, sync)
│   │   ├── edan.ts             # EDAN state
│   │   └── catalogos.ts        # Catálogos cacheados
│   ├── styles/                 # Estilos globales CSS
│   ├── types/                  # Interfaces TypeScript
│   ├── utils/                  # Helpers
│   │   ├── estados.ts          # Colores/badges por estado
│   │   └── camelCase.ts        # camelCase ↔ snake_case
│   └── views/                  # Componentes de página
│       ├── LoginView.vue
│       ├── RegisterView.vue
│       ├── DashboardView.vue
│       ├── MapaView.vue
│       ├── ReporteFormView.vue
│       ├── ReportePreviewView.vue
│       ├── ReporteDetailView.vue
│       ├── ReportesHistorialView.vue  # Tabla + pestaña Mapa
│       ├── EdanFormView.vue
│       ├── EdanPreviewView.vue
│       ├── EdanDetailView.vue
│       ├── EdanHistorialView.vue
│       ├── PerfilView.vue
│       ├── UsuariosAdminView.vue
│       └── RidaPlaceholderView.vue
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Instalación

```bash
git clone <url-del-repositorio>
cd rea-web
npm install
npm run dev
```

## Scripts

| Script | Descripción |
|--------|------------|
| `npm run dev` | Servidor de desarrollo con hot reload |
| `npm run build` | Build de producción (vue-tsc + vite build) |
| `npm run preview` | Vista previa del build |

## Funcionalidades técnicas

- **Conversión camelCase ↔ snake_case**: el frontend usa camelCase, el backend snake_case — conversión automática en el servicio EDAN
- **Autenticación JWT**: token almacenado en `localStorage`, interceptor de Axios inyecta `Authorization: Bearer`
- **Manejo de errores**: mensajes específicos de la API; redirección al login en 401
- **Mapa Leaflet**: capa satelital ArcGIS + etiquetas, marcadores coloreados por estado, popups con navegación interna
- **Geolocalización**: captura GPS automática con `navigator.geolocation` y opción manual
- **Diseño responsivo**: sidebar colapsable, vistas adaptadas a móvil
- **Fotografías**: carga vía Axios blob + `URL.createObjectURL` por requerir autenticación

## Licencia

Proyecto interno — SINAGER-SAT
