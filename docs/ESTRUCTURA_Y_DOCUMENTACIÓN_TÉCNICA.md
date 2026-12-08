# Estructura del Sistema y Documentación Técnica — SINAGER-SAT

**Versión:** 3.0 · **Fecha:** 2026-12-07
**Ramas desplegadas:** Web `respaldo/todo-2026-12-06` · API `VIDECI` (v1.4.0) · App `v1.2.0`

---

## 1. Componentes del sistema

```mermaid
flowchart LR
    WEB[Portal web] --> API[API FastAPI]
    APP[App móvil] --> API
    API --> BD[(PostgreSQL)]
    API --> IA[Motor IA]
```

| Componente | Repositorio | Tecnología |
|---|---|---|
| Portal web | PaginaSINAGER-SAT | Vue 3 + Vite |
| API backend | SINAGER-SAT | FastAPI 1.4.0 + PostgreSQL/PostGIS |
| App móvil EDAN/RIDA | AppREA | Flutter (offline-first) |

---

## 2. Flujo institucional

```mermaid
flowchart LR
    EDAN[EDAN municipio] --> APR[UGR aprueba]
    APR --> CON[Consolidado]
    CON --> RIDA[RIDA habilitado]
    RIDA --> ATN[Módulos de atención]
    ATN --> DOC[Repositorio + firma]
```

| Etapa | Dónde ocurre |
|---|---|
| Registro EDAN | App móvil o web (`/edanlocal/nuevo`) |
| Aprobación UGR | `/edanmunicipal/consolidar` |
| Consolidación | `/edanmunicipal/consolidado` |
| Habilitación RIDA | `/rida/eventos` |
| Atención | Ayuda Humanitaria · UMEE · Rehabilitación · Almacenes/Kits |
| Cierre | Repositorio con firma digital |

---

## 3. Portal web (PaginaSINAGER-SAT)

```mermaid
flowchart TD
    SRC[src/] --> VIEWS[vistas por módulo]
    SRC --> API[clientes HTTP]
    SRC --> STORES[estado Pinia]
    SRC --> ROUTER[rutas con control por rol]
```

| Carpeta | Contenido |
|---|---|
| `views/` (53 + bandejas) | EDAN, RIDA, AH/UMEE/Rehab, almacenes, kits, censo, admin |
| `components/` | UI por dominio: rida, motoria (IA), solicitudes, edan, wizard |
| `api/` (29) | Un cliente por dominio + `apiEnv.ts` (ambiente) |
| `stores/` (12) | auth, reportes, catálogos, dashboard, almacén, censos |
| `router/` | `/sinagersat/*` con guard `meta.soloRoles` |
| `ond/` · `sinb/` · `repositorio_nacional/` | Módulos de informe OND, beneficiarios y documentos |
| `utils/` | Roles/alcance y fechas (rango por defecto 01/01 → hoy) |

Convenciones: alcance geográfico por rol (nacional / departamento / municipio) y búsqueda rápida (Dpto/Provincia/Municipio/Evento) en todas las listas.

---

## 4. API backend (SINAGER-SAT)

```mermaid
flowchart LR
    JWT[Auth JWT] --> DOM[Rutas de dominio]
    DOM --> BD[(PostgreSQL)]
```

| Ruta | Qué cubre |
|---|---|
| `api/auth/` | Login, tokens, sesiones |
| `api/edan/` | Formularios, localidades, consolidación, reportes |
| `api/usuarios/` | Usuarios, roles, permisos, auditoría, filtros server-side |
| `api/repositorio/` | Documentos y firma digital |
| `api/shared/` | Catálogos (geografía, eventos) |
| `services/motoria_embeddings/` | Microservicio RAG |
| `database/` | 32 migraciones SQL + backup/restore |
| `deploy/` | Scripts, configs PostgreSQL, servicio systemd |

Seguridad: JWT + RBAC de 15 roles con alcance por departamento/municipio.

---

## 5. App móvil (AppREA)

```mermaid
flowchart LR
    FORM[Formulario EDAN] --> LOC[BD local]
    LOC --> SYNC[Sincronización]
    SYNC --> API[API SINAGER-SAT]
```

| Carpeta (`REA/lib/`) | Contenido |
|---|---|
| `screens/` | Pantallas por rol y wizard EDAN |
| `services/edan/` (26) | Lógica del formulario por sección |
| `services/sync/` | Cola de cambios y resolución de conflictos |
| `services/ai/` · `edan_ia/` | Asistente de llenado IA (Groq) y tutor |
| `services/api/` | Cliente HTTP (Oficial/Pruebas) |
| `REA/installer/` | Instalador Windows (Inno Setup) |

Patrón: funciona sin internet; al conectarse sincroniza secciones y fotos.

---

## 6. Documentación técnica

| Tema | Documento |
|---|---|
| Despliegue | `DESPLIEGUE_API.md`, `DESPLIEGUE_API_V2.md` |
| Dominio y proxy | `APACHE_PROXY.md`, `DOMINIO_API.md` |
| BD y conexión | `CONECTAR.md`, `EDAN_BD.md`, `GEOESPACIALES.md` |
| Permisos | `PERMISOS_API.md`, `ENDPOINTS_PROTECCION.md` |
| Flujos EDAN/RIDA | `FLUJO_EDAN_UGR.md`, `CONSOLIDACION_EDAN.md` |
| Sincronización | `SINCRONIZACION.md`, `SINCRONIZACION_SECCIONES_FOTOS.md` |
| IA | `SERVICIOS.md` |
| Licencias web | `INFRAESTRUCTURA_LICENCIAS_WEB_SINAGER-SAT.md` |
| Manual de usuario | `MANUAL_USUARIO_WEB_SINAGER-SAT.pdf` |

(Todos en `SINAGER-SAT/docs/` salvo los marcados en web.)

Nota: los docs y scripts contienen credenciales de pruebas (`12345678`); no usarlas en producción — rotación descrita en `ENTREGABLES_TÉCNICOS_SINAGER-SAT.md`.

---

## 7. Entornos

```mermaid
flowchart LR
    DEV[Local/LAN] --> PRB[Pruebas climbat.net] --> PRD[Produccion sinagersat.defensacivil.gob.bo]
```

| Entorno | URL | Condición |
|---|---|---|
| Producción | `https://sinagersat.defensacivil.gob.bo/` | **Entregado** (VIDECI) |
| Pruebas | `sat.climbat.net` · `api.climbat.net/api/v2` | No entregado |
| Desarrollo | `localhost:5173` · IP LAN | No entregado |
