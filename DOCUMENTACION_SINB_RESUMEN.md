# Documentación resumida — SIN-B

**Sistema de Indicadores Naturales – Bioindicadores (SIN-B)**

| Campo | Valor |
|---|---|
| Documento | Resumen de `DOCUMENTACION_SINB.md` (documentación técnica completa) |
| Producto | Revisión, actualización y documentación del sistema SIN-B |
| Repositorio | `AGRIdigital-Climbat/PaginaSINAGER-SAT` — interfaz web en `src/sinb/` |
| API que consume | `https://api.climbat.net/api/v2` (FastAPI 1.4.0) |
| Estado | Documentación inicial sobre lo encontrado en el repositorio; se completa durante el desarrollo |

---

## 1. Qué es el SIN-B

Recoge **conocimiento ancestral e indígena sobre las señales de la naturaleza** y lo convierte en información útil.

1. Los **informantes locales** anotan lo que observan en la **tierra, la vegetación, los animales, los insectos y otros indicadores naturales**.
2. Esas observaciones se usan para **prever el comportamiento del tiempo**.
3. El SIN-B comparte el resultado: avisos, pronósticos, recomendaciones, mapas y reportes.

> En una frase: **lo que la comunidad sabe de su entorno se convierte en una advertencia útil para todos.**

---

## 2. El SIN-B antiguo y el SIN-B nuevo

Hubo **dos versiones**. La primera se construyó con una tecnología vieja y funcionaba como un libro de tablas; la segunda es la que se construye y mejora hoy.

```mermaid
flowchart LR
    subgraph ANT["SIN-B antiguo"]
        A1["Se llena una tabla"] --> A2["Se guarda y ahí queda"] --> A3["Sin mapa, sin reportes,<br/>sin forma de saber si acertó"]
    end
    subgraph NUE["SIN-B nuevo"]
        B1["Se elige qué reportar<br/>aviso · corto · largo"] --> B2["Se guarda con su autor<br/>y su territorio"]
        B2 --> B3["Se comprueba si acertó<br/>(en desarrollo)"]
        B2 --> B4["Se consulta en panel,<br/>mapa y 16 días de clima"]
        B3 --> B5["Los reportes sirven<br/>para mejorar"]
        B4 --> B5
    end
```

| Qué se mira | SIN-B antiguo | SIN-B nuevo |
|---|---|---|
| Quién lo puede usar | Solo quien ya sabía del sistema | Cualquiera se informa, sin necesidad de cuenta |
| Cómo se reporta | Un formulario con todo junto | Primero se elige qué reportar; después se llena lo necesario |
| Cómo se entiende | Tablas y texto | Panel, gráficos y mapa que se leen de un vistazo |
| Avisar algo urgente | No había dónde publicarlo | Aviso con vigencia de horas (en desarrollo) |
| El futuro del clima | No existía | Cada uno de los 343 municipios, hasta 16 días |
| Saber si acertó | Se emitía y se olvidaba | Se califica y se compara (en desarrollo) |
| Sin internet | No se podía | Se guarda en el equipo y se sincroniza después (en propuesta) |
| Las fotos de la naturaleza | No se podían guardar | Fotos del bioindicador, con su lugar en el mapa |
| Quién es responsable | Sin respaldo visible | Quién lo dijo, cuándo y con qué confianza |
| Seguridad | Con hallazgos críticos | Token JWT, permisos por rol y registro de cambios |
| Tecnología | Laravel 5.8 + MariaDB (46 tablas `t_*`) | FastAPI + PostgreSQL/PostGIS, interfaz Vue 3 |

---

## 3. Qué aporta este producto

| Partida | Estado |
|---|---|
| Código fuente revisado y actualizado | Hecho |
| Migración a versiones estables | En proceso (v2.26.0 → v2.32.0) |
| Base de datos optimizada (PostgreSQL/PostGIS) | Hecha |
| Interfaz web | Funcionando en este repositorio (24 pantallas) |
| Interfaz móvil | En otro repositorio; usa la misma API |
| Consultas e indicadores | Reportes, gráficos y capas GeoJSON |
| Modo offline | Parcial (`id_off`); sincronización completa en propuesta |
| Roles de usuario | 11 roles con permisos por endpoint |
| Manual actualizado | Este documento y su resumen |
| Documentación técnica e informe de entrega | Preparados |

> La documentación inicial se hizo con lo que ya existía en el repositorio y **se irá enriqueciendo a medida que avance el desarrollo**.

---

## 4. Los tres recorridos de un usuario

### 4.1 Quien quiere reportar

```mermaid
flowchart TD
    OBS["«Quiero reportar algo»"] --> REG["/sinb/registrar<br/>¿Qué desea reportar?"]
    REG --> A["Aviso<br/>ocurre en horas, máximo 3 días"]
    REG --> B["Pronóstico de corto plazo<br/>de días a semanas"]
    REG --> C["Pronóstico de largo plazo<br/>meses o temporada"]
    A --> FORM["Cada opción abre su modal<br/>con los campos que necesita"]
    B --> FORM
    C --> FORM
    FORM --> GU["Se guarda y aparece en la lista,<br/>en el panel y en los reportes"]
```

### 4.2 Quien quiere saber qué va a ocurrir

```mermaid
flowchart TD
    U["«¿Qué va a pasar en mi zona?»"] --> P["/sinb/panel<br/>avisos, indicadores y mapa"]
    P --> Q{"¿Qué necesita saber?"}
    Q -->|"Hoy o mañana"| AV["Avisos de las próximas horas"]
    Q -->|"Los próximos 16 días"| DG["El tiempo de su municipio"]
    Q -->|"Su territorio"| MP["Mapa de comunidades,<br/>municipios y manzanos"]
    Q -->|"Señales de la naturaleza"| GL["Fotos del bioindicador<br/>y recomendaciones"]
    AV --> R["La respuesta: qué pasará,<br/>con qué confianza y hasta cuándo"]
    DG --> R
    MP --> R
    GL --> R
```

### 4.3 Quien revisa si el pronóstico acertó (en desarrollo)

```mermaid
flowchart TD
    NUE["Se emite un pronóstico<br/>corto o largo"] --> VEN["Termina su periodo"]
    VEN --> CAL["POST /verificacion/calcular<br/>(5 reglas automáticas)"]
    CAL --> D{"¿El resultado es claro?"}
    D -->|"Sí"| GR["sinb.verificacion_pronostico"]
    D -->|"Hay duda"| MAN["GET /verificacion/pendientes<br/>PUT /verificacion/{id}"]
    MAN --> GR
    GR --> REP["GET /reporte/pronosticos<br/>+ ranking de observadores"]
    REP --> AJ["Con el tiempo, los reportes<br/>sirven para ajustar reglas y pesos"]
    AJ --> NUE
```

---

## 5. Qué se puede hacer hoy

| Capacidad | Estado | Qué significa para la persona |
|---|---|---|
| Conocer el saber local | Funciona | La señal que ve la comunidad queda ordenada y a la vista de todos |
| Pronóstico de largo plazo | Funciona | Se sabe qué esperar en meses o temporadas, con probabilidades |
| Pronóstico de corto plazo | Funciona | Se entiende qué pasará en los próximos días o semanas |
| El tiempo de los 343 municipios | Funciona | Cada municipio tiene su previsión de hasta 16 días, dos veces al día |
| Mapas del territorio | Funciona | Se ve lo que pasa en el lugar, no solo en una lista |
| Recomendaciones locales | Funciona | La comunidad comparte qué hacer y cómo lo sabe |
| Fotos del bioindicador | Funciona | Conocer más al bioindicador a través de fotos |
| Saber quién dice qué | Funciona | Cada registro lleva quién lo hizo y con qué respaldo |
| Trabajar sin internet | Parcial | En zonas alejadas el registro se guarda y se sincroniza después (en propuesta) |
| **Avisos de 24 a 48 horas** | **Propuesta, en desarrollo** | Avisar a tiempo algo que va a ocurrir pronto; no está habilitado |
| **Comprobar los pronósticos** | **Propuesta, en desarrollo** | Saber si acertamos y corregir; se medirá con el tiempo |
| **Índice de vegetación (NDVI)** | **Propuesta** | Ver el estado del cultivo desde satélite; pendiente de validar |

---

## 6. Quiénes lo usan y qué pueden hacer

| Quién | Qué puede hacer |
|---|---|
| Autoridades nacionales | Todo: catálogos, pronósticos y verificación |
| Responsables departamentales | Pronósticos y revisión de los que ya vencieron |
| Municipios y alcaldes | Avisos, recomendaciones y seguimiento de observadores |
| Recolectores y observadores en campo | Registrar lo que ven en su comunidad |
| Consulta general | Ver pronósticos, mapas y reportes sin escribir nada |

Cada persona solo ve y hace **lo que le corresponde**, y solo del **territorio que le toca**: el país, su departamento o su municipio.

---

## 7. Qué lo hace valioso

- **Información abierta:** los GET son públicos; el pronóstico y el mapa se consultan sin cuenta.
- **Se reporta con forma:** tres tipos de registro, cada uno con su propio formulario.
- **Se entiende de un vistazo:** panel con indicadores, gráficos y mapa.
- **Alcance nacional a un clic:** 343 municipios con la previsión de 16 días.
- **Cierre del ciclo:** lo pronosticado se puede comparar con lo ocurrido (en desarrollo).
- **Preparado para el campo:** funciona donde no hay buena señal.
- **Conocimiento ordenado:** el saber de la comunidad queda estructurado y georreferenciado.

---

## 8. Estado del trabajo

| Tema | Estado |
|---|---|
| Documentación técnica del SIN-B | Hecha, en revisión |
| Interfaz web: 24 pantallas reales | Hecha |
| Compilación sin errores (`npm run build`, `vue-tsc`) | Hecha |
| Prueba navegable con sesión iniciada | **Pendiente** |
| Motor de reportes PDF | **Pendiente** (los botones no tienen receptor) |
| Pantalla del pronóstico digital | Parcial: hoy solo muestra el mapa |
| Avisos de 24–48 horas | **En desarrollo** |
| Verificación de pronósticos | **En desarrollo; se ajustará con el tiempo** |
| NDVI | **Propuesta**, no cuenta como terminado |
| Sincronización offline completa | **Propuesta** |
| App móvil | Fuera de este repositorio |
| Avances | `TAREAS_SINB.md` e informe de avances |

---

## 9. Detalles técnicos (solo lo necesario)

### 9.1 Arquitectura

```mermaid
flowchart TD
    W["Interfaz web SIN-B<br/>src/sinb (Vue 3)"] -->|"JWT"| API["API SINB<br/>/api/v2/sinb — 85 endpoints"]
    M["App móvil"] --> API
    C["Swagger, scripts"] --> API
    API --> SQL["service.py<br/>(SQL crudo)"]
    SQL --> BD[("PostgreSQL/PostGIS<br/>esquemas: shared · usuarios · sinb")]
```

| Capa | Qué se usa | Dónde está |
|---|---|---|
| Interfaz | Vue 3 + TypeScript (Vite), 24 vistas, 15 módulos de API, 11 componentes | `src/sinb/` (57 archivos) |
| Rutas | 27 rutas bajo `/sinb/*` con guard `requiereSesionSinb` | `src/sinb/router.ts` |
| Sesión | `sinb_token` y `sinb_user` en `localStorage` | `src/sinb/stores/auth.ts` |
| API | FastAPI, prefijo `/api/v2/sinb` | `api/sinb/router_v2.py` |
| Lógica y esquemas | SQL crudo, validación y control de acceso | `service.py`, `schemas.py`, `utils.py` |
| Mapas | Leaflet con capas GeoJSON | `MapaView.vue` |
| Gráficos | ECharts con exportación PNG/CSV | `useChartEcharts.ts` |
| Clima | Open-Meteo sin clave | `service.py` |

### 9.2 Base de datos

| Esquema | Contenido |
|---|---|
| `usuarios` | Usuarios, roles, auditoría y aplicación (`SINB`) |
| `shared` | Departamentos, provincias, municipios, comunidades y censo |
| `sinb` | 39 tablas y 6 vistas: catálogos, pronósticos, avisos, recomendaciones, verificación, clima y satélite |

Tablas donde se guarda lo nuevo: `pronostico_largo`, `pronostico_corto`, `avisos`, `verificacion_pronostico`, `evidencia` y `pronostico_diario_municipal`. Migraciones SIN-B: `v2.26.0` → `v2.32.0`.

### 9.3 Endpoints que sostienen los cambios nuevos

| Área | Rutas (`/api/v2/sinb`) | Acceso |
|---|---|---|
| Pronóstico digital | `/pronostico-digital/{diario,consultar,mapa,hourly/{lat}/{lon}}` | Público; `diario` aplica el territorio del usuario |
| Verificación (en desarrollo) | `POST /verificacion/calcular`, `GET /verificacion/pendientes`, `PUT /verificacion/{id}` | Público / VALIDACION |
| Reportes | `/reporte/pronosticos`, `/observadores/ranking` | Público |
| Avisos (en propuesta) | `/avisos` | Lectura pública, escritura LOCAL |

La lista completa de los 85 endpoints está en la documentación técnica (`DOCUMENTACION_SINB.md`, cap. 7).

### 9.4 Roles y permisos

La interfaz traduce los grupos de permisos en menú y botones (`src/sinb/utils/roles.ts`), pero quien autoriza siempre es el backend (`require_rol`).

Alcance geográfico (`scope_geografico`): roles 1, 2, 3 y 4 → **país**; 5 y 9 → **departamento**; 6, 7 y 8 → **municipio**.

### 9.5 Modo offline

| Tabla | Identificador local |
|---|---|
| `avisos` | `id_aviso_off` |
| `pronostico_corto` | `id_pt_off` |
| `pronostico_largo` | `id_pe_off` |
| Ítem, escenario y observador del pronóstico largo | `id_item_off`, `id_escenario_off`, `id_observador_off` |
| `recomendacion_local` | `id_rec_off` |

Los IDs se generan en el navegador (`src/utils/offlineId.ts`) y viajan en el alta para no duplicar registros. **No hay aún cola de sincronización ni service worker**: eso queda como propuesta.

### 9.6 Pronóstico digital (16 días)

| Aspecto | Detalle |
|---|---|
| Fuente | Open-Meteo (`daily` + `hourly`), sin clave |
| Frecuencia | Cron a las **6:10 y 18:10**, iterando los **343 municipios** |
| Guarda | `pronostico_diario_municipal`, `pronostico_hourly_punto`, `pronostico_minutely_cache` |
| Consulta | Por país/departamento, por municipio (`/diario/{id}`), por punto (`/hourly/{lat}/{lon}`) e histórico |
| Pantalla | `/sinb/pronostico/digitales` (hoy muestra solo el mapa; filtros, tabla y gráfica desactivados) |

### 9.7 Operación

| Tema | Detalle |
|---|---|
| Servidor | FastAPI (uvicorn, 4 trabajadores) |
| Tareas programadas | Pronóstico digital dos veces al día; ingesta NDVI (propuesta) |
| Pendientes técnicos | Reportes PDF, prueba con sesión iniciada y sincronización offline completa |

---

## 10. Documentos relacionados

| Documento | Contenido |
|---|---|
| `DOCUMENTACION_SINB.md` | Documentación técnica completa (15 capítulos) |
| `TAREAS_SINB.md` | Tareas y avances |
| `paleta_sinb.md`, `Paleta.md` | Colores de la interfaz |
| `propuesta/` | Diseños propuestos (NDVI, offline, componentes) |
| `SINB/docs/` | El SIN-B anterior, solo como referencia |

---

*Resumen elaborado a partir de `DOCUMENTACION_SINB.md`. Se actualizará conforme avance el desarrollo del SIN-B.*
