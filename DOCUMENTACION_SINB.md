# Documentación técnica — SIN-B

**Sistema de Indicadores Naturales – Bioindicadores (SIN-B)**

| Campo | Valor |
|---|---|
| Documento | Documentación técnica y funcional del SIN-B |
| Repositorio | `AGRIdigital-Climbat/PaginaSINAGER-SAT` — interfaz web del SIN-B en `src/sinb/` |
| API que consume | `AGRIdigital-Climbat/SINAGER-SAT` — FastAPI 1.4.0 (`api/main.py`), publicada en `https://api.climbat.net/api/v2` |
| Última revisión del código | Octubre 2026 |
| Estado | Documentación inicial sobre funcionalidades y componentes encontrados en el repositorio; se complementa progresivamente durante el desarrollo |

> **Alcance de este documento.** Se documenta únicamente lo que está desarrollado para el SIN-B. Este repositorio contiene la **interfaz web SIN-B** (`src/sinb/`, capítulo 14); los capítulos 2 a 13 describen la **API que esa interfaz consume** (módulos Usuarios, Shared y SIN-B: catálogos bioculturales, pronósticos, avisos, recomendaciones, verificación, pronóstico digital, reportes, modo offline y roles), tomada de la revisión del código del backend. El módulo **NDVI se documenta como propuesta** (capítulo 11). La **firma digital no forma parte del SIN-B** y queda fuera de alcance, al igual que los módulos EDAN y RIDA.

---

## Índice

1. [Introducción y alcance](#1-introducción-y-alcance)
2. [Arquitectura general](#2-arquitectura-general)
3. [Stack tecnológico](#3-stack-tecnológico)
4. [Base de datos](#4-base-de-datos)
5. [Módulo Usuarios](#5-módulo-usuarios)
6. [Módulo Shared: geografía, catálogos y Censo 2024](#6-módulo-shared-geografía-catálogos-y-censo-2024)
7. [Módulo SIN-B](#7-módulo-sin-b)
8. [Modo offline](#8-modo-offline)
9. [Roles y permisos del SIN-B](#9-roles-y-permisos-del-sin-b)
10. [Consultas e indicadores](#10-consultas-e-indicadores)
11. [NDVI — propuesta](#11-ndvi--propuesta)
12. [Migración y carga de datos](#12-migración-y-carga-de-datos)
13. [Despliegue y operación](#13-despliegue-y-operación)
14. [Interfaz web SIN-B (este repositorio)](#14-interfaz-web-sin-b-este-repositorio)
15. [Glosario](#15-glosario)

---

## 1. Introducción y alcance

### 1.1 ¿Qué es el SIN-B?

El nombre correcto es **Sistema de Indicadores Naturales – Bioindicadores (SIN-B)**. Es el módulo del sistema SINAGERSAT que **recoge conocimiento ancestral e indígena sobre las señales de la naturaleza** y lo convierte en información consultable y oportuna.

Cómo funciona, en tres pasos:

1. Los **informantes locales** registran observaciones relacionadas con **tierra, vegetación, animales, insectos y otros indicadores naturales**, junto con el significado cultural que les asigna su comunidad.
2. Esas observaciones se utilizan para **generar previsiones sobre condiciones meteorológicas**.
3. El SIN-B publica el resultado como avisos, pronósticos de corto y largo plazo, recomendaciones locales, mapas y reportes, con verificación de los pronósticos emitidos —avisos y verificación en proceso de desarrollo—.

En el código aparece con el nombre corto **SIN-B**: rutas `/sinb/*`, esquema de base de datos `sinb` y aplicación `SINB` en `usuarios.aplicacion`.

En términos prácticos, el SIN-B permite:

- Mantener **catálogos bioculturales** (grupo → indicador natural → característica → comportamiento → significado) y zonas geográficas donde aparecen.
- Registrar **pronósticos a largo plazo** (estacionales) y **corto plazo** (temporales) elaborados por observadores.
- Publicar **avisos tempranos** a 24–48 horas — **módulo en propuesta / desarrollo** (§7.5).
- Generar **recomendaciones locales** por indicador, con comentarios de la comunidad.
- **Verificar y calificar** los pronósticos de corto y largo plazo una vez cumplido su periodo — **propuesta nueva, en desarrollo** (se medirá con el tiempo; ver §1.5 y 7.6).
- Consultar el **pronóstico digital a 16 días** de cualquier municipio (fuente Open-Meteo).
- Publicar **reportes, mapas GeoJSON** y una **galería de fotos** para conocer más al bioindicador, con los indicadores destacados.
- Operar en **modo offline** mediante identificadores locales (`id_off`) que luego se sincronizan.

### 1.2 ¿Dónde encaja en SINAGERSAT?

SINAGERSAT es una API REST única que agrupa varios módulos de negocio bajo dos versiones de rutas (`/api/v1` y `/api/v2`):

| Módulo | Prefijo típico | Esquema BD | En este documento |
|---|---|---|---|
| Auth / Usuarios | `/api/v2/auth`, `/api/v2/usuarios` | `usuarios` | Capítulos 5 y 9 |
| Shared (geografía, censo, catálogos) | `/api/v2/shared` | `shared` | Capítulo 6 |
| **SIN-B** | `/api/v2/sinb` | `sinb` | Capítulos 7, 8, 9, 10 |
| NDVI (propuesta) | `/api/v2/ndvi` | `sinb` | Capítulo 11 |
| EDAN / RIDA / Repositorio | `/api/v1..2/...` | `edan`, `rida`, `repositorio` | Fuera de alcance |

### 1.3 Estado del código de referencia

Este documento se elabora sobre el **árbol de trabajo actual**, que incluye cambios todavía sin commitear:

- Código SIN-B actualizado: `api/sinb/router_v2.py`, `service.py`, `schemas.py`, `service_ndvi.py`, `utils.py`.
- Migraciones nuevas de BD: `database/migrations/v2.29.0` … `v2.32.0` (SIN-B), además de `v2.33.0`…`v2.35.0` (otros módulos).
- Scripts de cron y migración de datos sin commitear en `scripts/`.
- Carpeta `docs/` con documentación de apoyo (`docs/pronostico_digital_16_dias.md`).

Las migraciones se enumeran con su estado en el capítulo 4 (tabla 4.5).

### 1.4 Qué NO cubre este documento

- Firma digital (módulo `api/firma_digital`, ajeno al SIN-B).
- Módulos EDAN, RIDA, Repositorio y REA (se mencionan solo como contexto).
- La app móvil nativa (consume la misma API; su código no está en este repositorio).
- Correcciones o hallazgos de código: este documento describe funcionalidad, no incluye un inventario de bugs.

### 1.5 El SIN-B nuevo frente al SIN-B antiguo

El SIN-B existe en dos versiones. La **anterior** fue construida en Laravel y su documentación sigue disponible como referencia en `SINB/docs/` (`FUNCIONALIDAD.md`, `BASE_DE_DATOS.md`, `FLUJOS.md`, `AUDITORIA.md`). La **nueva** es la que se construye y mejora hoy: una API + una interfaz web propia (este repositorio). En lenguaje simple: **lo viejo era un formulario de tablas; lo nuevo es un sistema de trabajo con mapa, gráficos y validación.** Esta sección explica esa diferencia con palabras, antes de verla en la tabla.

#### a) Cómo era el SIN-B anterior

Era una herramienta de **captura y consulta**, no de seguimiento. Sus pantallas eran tablas: llenar campos y leer filas, sin gráficos ni mapas que ayudaran a interpretar lo registrado. Quien entraba tenía que saber de antemano qué buscaba; el sistema no orientaba.

El conocimiento quedaba guardado, pero poco aprovechado. Un pronóstico de corto plazo era una nota de texto atada a una observación, sin categoría ni forma de comprobar si había acertado; el de largo plazo dependía de esa observación previa. Y no había avisos con vigencia: si alguien detectaba una señal que iba a ocurrir en las próximas horas, **no existía un lugar para publicarla**.

El territorio estaba presente solo como coordenadas sueltas, sin PostGIS ni capas: no se podía preguntar «¿qué está pasando en mi municipio?» y verlo en un mapa. Las fotos no se podían guardar (el almacenamiento de evidencias estaba roto), la exportación se reducía a un Excel de usuarios sin protección y una auditoría dejó **6 hallazgos críticos** de seguridad. En resumen: **se podía registrar, pero casi no se podía actuar ni comprobar.**

#### b) Cómo es el SIN-B nuevo

Es una API + una interfaz pensada para **dos tiempos**: el de quien reporta y el de quien consulta.

El primero llega a `/sinb/registrar` y elige entre **aviso** (horas, máximo 3 días), **pronóstico de corto plazo** (días a semanas) y **pronóstico de largo plazo** (meses o temporada); cada opción abre su propio formulario con los campos que necesita, en lugar de una sola pantalla con todo mezclado (§1.6).

El segundo llega al panel y encuentra los avisos vigentes (módulo de avisos en propuesta), indicadores, un mapa con las capas del territorio y gráficos exportables. Y ya no hace falta ser usuario para informarse: la mayoría de los GET son públicos, así que el pronóstico digital de cualquier municipio y el mapa se consultan sin sesión.

El dato quedó **estructurado y conectado**: la cadena biocultural de cinco niveles (grupo → indicador natural → característica → comportamiento → significado) con sus zonas geográficas, dentro de un esquema `sinb` sobre PostgreSQL/PostGIS, donde comunidades, municipios y manzanos son geografía real y no texto. Cada escritura queda auditada y protegida por JWT y grupos de roles.

Por último, el ciclo empezó a cerrarse: un pronóstico se puede **verificar y calificar** cuando su periodo termina, y el resultado queda en un reporte con el ranking de observadores. Es la parte más nueva y todavía en proceso de desarrollo (§7.6).

#### c) La diferencia en cualidades, flujos y procesos (sin tecnicismos)

| Qué se mira | Antes (SIN-B viejo) | Hoy (SIN-B nuevo) | Ventaja que se gana |
|---|---|---|---|
| Quién lo puede usar | Solo quien conocía el sistema y tenía usuario | Cualquiera puede consultar avisos, pronósticos y mapas sin iniciar sesión | La información llega a quien la necesita, no solo a quien sabe del sistema |
| Cómo se empieza a reportar | Una sola pantalla con todo el formulario | Primero se elige qué se va a reportar (aviso, corto plazo, largo plazo) y cada opción abre su propio formulario | Menos errores y menos tiempo llenando campos |
| Qué tan rápido se avisa | No había dónde publicar algo que iba a ocurrir en las próximas horas | El aviso nace con su vigencia y se difunde por territorio (módulo en propuesta) | Se puede alertar a tiempo |
| Cómo se entiende lo registrado | Tablas y texto para quien ya sabía qué buscar | Panel con indicadores, gráficos y mapa que se leen de un vistazo | Se entiende sin explicación previa |
| Cómo se consulta el futuro | No existía | Mapa del país con los próximos 16 días y detalle municipio por municipio | Cada persona sabe qué esperar en su zona |
| Cómo se aprende de los pronósticos | Se emitía y se olvidaba; no había forma de saber si acertó | Cuando el periodo termina se califica y se compara (en desarrollo) | Los aciertos y errores quedan a la vista y sirven para corregir |
| Cómo se mira el territorio | Coordenadas sueltas, sin mapa | Mapa con comunidades, municipios y manzanos | Las decisiones se toman viendo el lugar |
| Qué pasa sin internet | No se podía trabajar | El registro se guarda con clave local y se sincroniza después (sincronización completa en propuesta) | Sirve en zonas alejadas |
| Quién responde por los datos | Auditoría con hallazgos críticos de seguridad | Sesión con token, permisos por rol y registro de quién escribió | Menos riesgo y trazabilidad |
| Cómo se llevan los datos | Un Excel de usuarios | Reportes, gráficos descargables y mapas que se exportan | Se puede compartir y presentar sin volver a capturar |

#### d) Ventajas del SIN-B nuevo (en corto)

- **Información abierta:** el pronóstico y el mapa se consultan sin cuenta de usuario.
- **Se reporta con forma:** tres tipos de registro con su propio formulario, en lugar de una tabla genérica.
- **Se mira, no se adivina:** panel, gráficos y mapa del territorio en una sola pantalla.
- **Alcance nacional a un clic:** 343 municipios con la previsión de los próximos 16 días.
- **Cierre del ciclo:** la verificación permite comparar lo pronosticado con lo ocurrido (en desarrollo).
- **Preparado para el campo:** registros con clave local para zonas sin conexión.
- **Conocimiento ordenado:** la cadena biocultural y las fotos del bioindicador quedan estructuradas y georreferenciadas.

#### e) La diferencia, en la tabla técnica

| Aspecto | SIN-B anterior (Laravel) | SIN-B nuevo (actual) |
|---|---|---|
| Tecnología | Laravel 5.8 + Blade, MariaDB (46 tablas `t_*`) | API FastAPI (Python) + PostgreSQL/PostGIS, interfaz Vue 3 |
| Pantallas | Tablas HTML, sin gráficos | Panel con KPIs, gráficos, filtros por territorio y mapas |
| Avisos 24–48 h | No existía | **Propuesta, en proceso de desarrollo:** alta, vigencia, lista y detalle (las pantallas ya están escritas, el módulo aún no está habilitado) |
| Reporte de avisos | No existía | **Propuesta:** lista por territorio/vigencia + detalle en pantalla |
| Pronóstico corto plazo | 7 registros con texto suelto, sin categoría | Formulario con el texto del observador al frente, confianza y verificación |
| Pronóstico largo plazo | 237 registros atados a una observación | Escenarios anidados y observadores asignados |
| Pronóstico digital por municipio | No existía | **16 días para los 343 municipios de Bolivia** (Open-Meteo) |
| Verificación/calificación de pronósticos | No existía | **Propuesta, en proceso de desarrollo:** calificación 0–100, reporte de pronósticos y ranking de observadores; se validará en el tiempo a partir de los registros que vayan entrando |
| Conocer el bioindicador con fotos | No (el almacenamiento de fotos estaba roto) | Galería de bioindicadores: **conocer más al bioindicador a través de fotos**, con mapa de dónde se observó |
| Reportes y exportación | Solo Excel de usuarios (sin protección) | Reporte de pronósticos, gráficos con PNG/CSV, capas GeoJSON |
| Geografía | Coordenadas sueltas, sin PostGIS | PostGIS: comunidades, municipios y manzanos en GeoJSON |
| Seguridad | Auditoría con 6 hallazgos críticos | JWT + grupos de roles por endpoint + auditoría de escrituras |
| Trabajo sin conexión | No existía | Identificadores locales `id_off` (sincronización completa: propuesta) |

#### f) Lo que cambió de verdad (en corto)

1. **Avisos tempranos a 24–48 horas:** antes no había; hoy está **diseñado y en propuesta** (pantalla `/sinb/registrar` → aviso, lista con filtro de vigencia y territorio), **aún no habilitado**.
2. **Pronóstico de corto plazo:** antes se guardaba como texto sin relación con ninguna categoría; ahora es un formulario con el texto del observador al frente, nivel de confianza y paso de verificación.
3. **Pronóstico de largo plazo:** antes dependía de una observación previa; ahora es una ficha con escenarios (cada escenario con su probabilidad) y los observadores que lo respaldan.
4. **Pronóstico digital a 16 días:** nuevo y automático; un trabajo programado trae la previsión de los **343 municipios** dos veces al día y la interfaz la muestra en mapa (§7.10).
5. **Verificación de pronósticos (corto y largo plazo), nueva y en proceso de desarrollo:** cuando el periodo del pronóstico termina, el sistema lo pone en pendientes, lo califica (0–100) y lo refleja en un reporte con el ranking de observadores. Aún no está probada en el tiempo: **se validará y ajustará con los registros y reportes que vayan apareciendo**.
6. **Interfaz pensada para mirar, no solo para cargar:** panel con indicadores, gráficos exportables, filtros geográficos que se ajustan al rol del usuario y mapas con las capas del territorio.

#### g) Qué cambia en el día a día, según quién lo use

- **Para quien reporta:** antes llenaba una tabla y no sabía si el registro tenía sentido; ahora elige el tipo de reporte, el sistema le pide solo lo necesario y el registro aparece en su lista, en el panel y en los reportes. Pasa de *escribir en un sistema* a *decir qué observó, con su estructura*.
- **Para quien quiere saber qué pasará:** antes abría listas y tenía que buscar su caso a mano; ahora filtra por su territorio, toca su municipio en el mapa y obtiene los próximos 16 días; los avisos de las siguientes horas se consultarán cuando el módulo esté habilitado (propuesta).
- **Para quien valida:** antes la validación simplemente no existía; ahora los pronósticos cuyo periodo venció pasan por un proceso de calificación y quedan en un reporte con el ranking de observadores —función **nueva, todavía sin medir en el tiempo**.
- **Para quien administra el sistema:** antes la seguridad tenía hallazgos críticos y la geografía eran coordenadas sueltas; ahora hay JWT, roles por endpoint, auditoría de escrituras y PostGIS con capas listas para exportar.

Lo que **todavía no está** del todo: la sincronización offline completa, el motor de reportes PDF y la verificación probada en el tiempo (§14.9).

```mermaid
flowchart LR
    subgraph ANTES["SIN-B anterior"]
        A1["Observación / pronóstico<br/>(tabla HTML)"] --> A2["Se guarda en MariaDB"] --> A3["Sin validación<br/>sin reportes"]
    end
    subgraph HOY["SIN-B nuevo"]
        B1["Registro guiado<br/>aviso · corto · largo · recomendación"] --> B2["API + PostgreSQL/PostGIS"]
        B2 --> B3["Verificación (en desarrollo)<br/>calificación 0-100"]
        B2 --> B4["Pronóstico digital<br/>343 municipios × 16 días"]
        B3 --> B5["Panel, reportes,<br/>mapas y galería"]
        B4 --> B5
    end
```

> Las cifras del SIN-B anterior provienen de `SINB/docs/` (46 tablas, 75 rutas, 237 pronósticos estacionales y 7 temporales en su última carga). Aquí solo se usan para explicar el salto; ese sistema queda fuera de este documento.

### 1.6 Flujos de uso (lo que se ve en pantalla)

Todo lo que sigue corresponde al SIN-B nuevo. Tres recorridos explicados sin tecnicismos; los detalles técnicos están en los capítulos 7 y 14.

#### a) «Quiero reportar»: tres salidas, tres formularios

```mermaid
flowchart TD
    OBS["Un observador: «quiero reportar algo»"] --> REG["/sinb/registrar<br/>¿Qué desea reportar?"]
    REG --> A["1 · Aviso (en desarrollo)<br/>en horas, máximo 3 días (72 h)"]
    REG --> B["2 · Pronóstico de corto plazo<br/>de días a semanas"]
    REG --> C["3 · Pronóstico de largo plazo<br/>meses o temporada"]
    A --> MA["Modal de aviso<br/>comunidad y municipio · mensaje ·<br/>vigencia 1–72 h · categoría"]
    B --> MB["Modal de corto plazo<br/>texto del observador al frente ·<br/>vigencia desde/hasta · confianza"]
    C --> MC["Modal de largo plazo<br/>cadena biocultural · periodo ·<br/>escenarios con probabilidad · observadores"]
    MA --> API["POST /sinb/avisos · /sinb/pronostico-corto · /sinb/pronostico-largo"]
    MB --> API
    MC --> API
    API --> BD[("sinb.aviso · pronostico_corto<br/>pronostico_largo")]
    BD --> LISTA["Aparece en su lista, en el panel<br/>y en los reportes"]
    BD --> VER["Cuando vence el periodo<br/>pasa a verificación (§7.6)"]
```

- La pantalla es un **selector**, no un formulario: cada tarjeta abre su propio modal con los campos que necesita.
- Solo ven `/sinb/registrar` los roles con permiso de escritura (`puedeEscribir`, roles 1 y 2); los demás entran directo al panel.
- Las reglas de temporalidad están fijadas en la misma pantalla: **aviso** = horas (máx. 72 h), **corto plazo** = días a semanas, **largo plazo** = meses o temporada.
- La evidencia fotográfica se carga en **Bioindicadores** y las recomendaciones en su propia sección: no salen de «Registrar».
- La tarjeta de **aviso** y la de los otros dos tipos pertenecen al SIN-B nuevo; el módulo de avisos está **en propuesta / desarrollo**, igual que la verificación (§7.5 y §7.6).

#### b) «Quiero saber qué va a ocurrir»: el usuario común

```mermaid
flowchart TD
    U["Un vecino, una autoridad o un técnico:<br/>«¿qué va a ocurrir en mi zona?»"] --> LOGIN["/sinb/login"]
    LOGIN --> PANEL["/sinb/panel<br/>avisos vigentes, conteos y mapa resumen"]
    PANEL --> Q{"¿Qué necesita saber?"}
    Q -->|"Hoy o mañana"| AV["Avisos (hasta 3 días)<br/>módulo en propuesta"]
    Q -->|"Los próximos 16 días"| DG["Pronóstico digital<br/>mapa de los 343 municipios (§7.10)"]
    Q -->|"El panorama de su territorio"| MP["Mapa general<br/>comunidades, municipios, manzanos, pronósticos"]
    Q -->|"Qué señales dio la naturaleza"| GL["Galería de bioindicadores<br/>y recomendaciones locales"]
    AV --> R["Respuesta: qué pasará, con qué confianza<br/>y hasta cuándo vale"]
    DG --> R
    MP --> R
    GL --> R
```

#### c) «¿Fue correcto lo que se pronosticó?»

La verificación de los pronósticos de corto y largo plazo es la **propuesta nueva, en proceso de desarrollo**; su ciclo completo (registro → periodo vencido → calificación → reporte → ajuste con el tiempo) está en **§7.6**.


---

## 2. Arquitectura general

El SIN-B tiene dos partes: una **API REST sobre FastAPI** que habla con PostgreSQL/PostGIS, y la **interfaz web** que la consume, desarrollada en este repositorio (`src/sinb/`, capítulo 14).

```mermaid
flowchart TB
    subgraph Clientes
        W["Interfaz web SIN-B<br/>(este repo, src/sinb)"]
        M["App móvil<br/>(fuera del repo)"]
        C["Consumidores API<br/>(Swagger, scripts)"]
    end

    subgraph API["API SINAGERSAT — FastAPI (uvicorn, 4 workers)"]
        M1["Montaje /api/v1"]
        M2["Montaje /api/v2"]
        AU["AuditMiddleware<br/>(escrituras → usuarios.auditoria)"]
        R_US["api/usuarios<br/>api/auth"]
        R_SH["api/shared<br/>(geografía, censo, catálogos)"]
        R_SB["api/sinb (SIN-B)<br/>85 endpoints"]
    end

    subgraph BD["PostgreSQL 16 + PostGIS"]
        S1[("esquema shared")]
        S2[("esquema usuarios")]
        S3[("esquema sinb")]
    end

    subgraph CRON["Tareas programadas (root crontab)"]
        CP["cron_pronostico_digital_auto.py<br/>6:10 y 18:10"]
        CN["cron_ndvi_ingest.py<br/>18:00 (propuesta)"]
    end

    subgraph EXT["Servicios externos"]
        OM["api.open-meteo.com<br/>(pronóstico 16 días)"]
        ES["EarthSearch STAC<br/>Sentinel-2 (NDVI)"]
    end

    W --> M2
    M --> M2
    C --> M1
    C --> M2
    M1 --> AU
    M2 --> AU
    AU --> R_US
    AU --> R_SH
    AU --> R_SB
    R_US --> S2
    R_SH --> S1
    R_SB --> S3
    R_SB --> S1
    CP --> S3
    CP --> S1
    CP --> OM
    CN --> S3
    CN --> ES
```

**Puntos clave de la arquitectura:**

- **La interfaz web está en este repositorio.** `src/sinb/` es una aplicación Vue 3 que se conecta al router global con una sola línea (`src/router/index.ts:237`) y consume la API en `https://api.climbat.net/api/v2` (capítulo 14).
- **Una sola app, dos versiones de rutas.** Los routers se registran dos veces: `V1_ROUTERS` bajo `/api/v1` y `V2_ROUTERS` bajo `/api/v2` (`api/main.py:115-119`). El módulo SIN-B solo existe en **v2** (`api/main.py:24`, montado en `api/main.py:119`).
- **Sin ORM mapeado.** Se usa SQLAlchemy solo como puente de conexión: todas las consultas son SQL escrito con `sqlalchemy.text()` en los archivos `service.py` de cada módulo.
- **Auditoría global.** `AuditMiddleware` (`api/audit.py:80`, montado en `api/main.py:113`) registra toda escritura (POST/PUT/DELETE) exitosa en `usuarios.auditoria`.
- **Documentación OpenAPI** en `/docs`, `/docs/v1`, `/docs/v2` con Swagger UI personalizado (`api/main.py:196-350`).
- **Salud del servicio:** `GET /health` (`api/main.py:364`).

---

## 3. Stack tecnológico

| Capa | Tecnología | Versión / nota | Fuente |
|---|---|---|---|
| Lenguaje | Python | 3.12 | `requirements.txt` |
| Framework web | FastAPI | >= 0.115 | `requirements.txt:1` |
| Servidor ASGI | Uvicorn | >= 0.30, 4 workers | `requirements.txt:2`, `start_api.sh:17` |
| Acceso a BD | SQLAlchemy + psycopg2-binary | >= 2.0 / >= 2.9 (SQL crudo) | `requirements.txt:3-4` |
| Validación | Pydantic + pydantic-settings | >= 2.0 | `requirements.txt:5-6` |
| Autenticación | python-jose (JWT HS256) + bcrypt | >= 3.3 / == 4.2.1 | `requirements.txt:7-8` |
| HTTP externo | httpx | >= 0.27 (Open-Meteo, EarthSearch) | `requirements.txt:10` |
| Excel | openpyxl + python-multipart | >= 3.1 / >= 0.0.9 | `requirements.txt:9,11` |
| Base de datos | PostgreSQL + PostGIS | 16.15 (extensión PostGIS activada) | `config/postgresql.conf`, `database/migration_v1.5.0.sql:17` |
| Geo | PostGIS | `geometry(MultiPolygon/Point, 4326)`, índices GiST | capítulos 4 y 6 |
| Docs API | OpenAPI 3.1 + Swagger UI 5 | CDN jsdelivr, UI custom | `api/main.py:196-350` |
| Despliegue | systemd + shell | sin Docker | `deploy/`, `deploy/systemd/sinagersat-api.service` |

---

## 4. Base de datos

Base de datos `db_sinagersat`, usuario `sinagersat` (`api/config.py:12`). Multi-esquema: los módulos documentados usan `shared`, `usuarios` y `sinb`.

### 4.1 Diagrama general de esquemas

```mermaid
flowchart TB
    subgraph SH["esquema shared — base geográfica y catálogos"]
        T1["departamento · provincia · municipio (geom)<br/>comunidades · manzanos (Censo 2024)<br/>cultivo · pecuario"]
    end
    subgraph US["esquema usuarios — identidad y control"]
        T2["usuario · rol · aplicacion · accion · permiso<br/>sesion · auditoria"]
    end
    subgraph SB["esquema sinb (SIN-B)"]
        T3["catálogos · pronósticos · avisos · recomendaciones<br/>verificación · pronóstico digital · evidencias"]
    end
    SH -->|"usuarios.ubica → dep/prov/mun"| US
    SH -->|"FK a comunidades y municipios"| SB
```

| Esquema | Módulo | Tablas | Capítulo |
|---|---|---|---|
| `shared` | Geografía, catálogos, Censo 2024 | 7 | 6 |
| `usuarios` | Identidad, RBAC, auditoría | 7 | 5 |
| `sinb` | Indicadores bioculturales | 39 + 6 vistas | 7 |

### 4.2 Esquema `shared` (7 tablas)

Base geográfica y de catálogos usada por todos los módulos.

| Tabla | Clave principal | Contenido | Volumen real |
|---|---|---|---|
| `departamento` | `id` | 9 departamentos de Bolivia (`codigo_ine`, `nombre`) | 9 |
| `provincia` | `id` | 113 provincias, FK a `departamento` | 113 |
| `municipio` | `id` | 343 municipios, FK dep/prov, **`geom geometry(MultiPolygon,4326)`** con índice GiST | 343 |
| `comunidades` | `codigo_ine` | Unidades del Censo 2024 tipo Comunidad; `personas`, `viviendas`, `lat/lon`, `area_oficial`, FK `id_municipio`, **`geom (Point,4326)`** | 21.175 |
| `manzanos` | `codigo_ine` | Unidades del Censo 2024 tipo Manzano; mismas columnas, **`geom (MultiPolygon,4326)`** | 247.429 |
| `cultivo` | `id` | Catálogo de cultivos (SIIP) con `grupo` CHECK (7 grupos) | 73 |
| `pecuario` | `id` | Catálogo de especies pecuarias con `grupo` CHECK (6 grupos) | 29 |

Origen del DDL: `database/edan_db_backup.sql`, `database/migration_v1.3.1.sql` (cultivos), `database/migration_v1.3.2.sql` (pecuario), `database/migration_v1.5.0.sql` (PostGIS en `municipio`), `database/migrations/v2.15.0_shared_censo2024.sql` y `v2.16.0_shared_censo2024_estandar.sql` (manzanos/comunidades).

**Nota semántica importante del Censo 2024:** `tipo_unidad` (Manzano/Comunidad) es una clasificación **cartográfica**, mientras que `area_oficial` (Urbana/Rural/Mixto) es la **clasificación oficial del INE a nivel municipio**. Para reportar población urbana/rural debe usarse `area_oficial` (`datos_censo2024/documentacion/README_censo2024.md:235-299`).

### 4.3 Esquema `usuarios` (7 tablas)

```mermaid
erDiagram
    rol ||--o{ usuario : "asignado en"
    rol ||--o{ permiso : "tiene"
    aplicacion ||--o{ permiso : "agrupo"
    accion ||--o{ permiso : "permite"
    usuario ||--o{ sesion : "inicia"
    usuario ||--o{ auditoria : "ejecuta"

    usuario {
        int id_usuario PK
        string usuario UK
        string contrasena "bcrypt"
        string nombre
        string carnet UK
        int id_rol FK
        int id_departamento FK
        int id_provincia FK
        int id_municipio FK
        bool activo
    }
    rol {
        int id_rol PK
        string nombre UK
        string descripcion
    }
    aplicacion {
        int id_aplicacion PK
        string codigo UK "EDAN,RIDA,SINB,REA,SISTEMA,REPOSITORIO"
    }
    accion {
        int id_accion PK
        string codigo UK "CREATE,READ,UPDATE,DELETE"
    }
    permiso {
        int id_permiso PK
        int id_rol FK
        int id_aplicacion FK
        int id_accion FK
    }
    sesion {
        int id_sesion PK
        int id_usuario
        string token UK
        timestamp fecha_expiracion
        bool activo
    }
    auditoria {
        bigint id_auditoria PK
        int id_usuario
        int id_aplicacion
        string accion
        string modulo
        jsonb detalle
        string ip_origen
        timestamp fecha
    }
```

### 4.4 Esquema `sinb` (39 tablas y 6 vistas)

Agrupadas por subdominio. Las tablas marcadas con † son creadas/recreadas por migraciones nuevas del árbol de trabajo (tabla 4.5).

#### a) Catálogos biofísicos y bioculturales (7)

| Tabla | Propósito |
|---|---|
| `grupo` | Grupos de indicadores (nivel superior del catálogo) |
| `indicador_natural` | Indicador natural observado (ej. comportamiento de ríos, fauna) |
| `caracteristica` | Características asociadas al indicador |
| `comportamiento` | Comportamientos observados |
| `significado` | Significado cultural otorgado al comportamiento |
| `categoria_pronostico` | Categorías de pronóstico (antes `categoria_pronostico_temporal`, unificada en v2.31.0) |
| `escenario` | Escenarios posibles de un pronóstico |

#### b) Pronósticos (7)

| Tabla | Propósito |
|---|---|
| `pronostico_largo` † | Pronóstico estacional/largo plazo (antes `pronostico_estacional`) |
| `pronostico_largo_item` † | Ítems internos del pronóstico largo (estructura anidada, v2.32.0) |
| `escenario_estacional` † | Escenarios por ítem del pronóstico largo (recreada en v2.32.0) |
| `pronostico_corto` † | Pronóstico temporal/corto plazo (antes `pronostico_temporal`) |
| `pronostico_observador` | Vínculo pronóstico ↔ observador (antes `observacion_pronostico`) |
| `observador_indice` | Índice/calificación de desempeño del observador |
| `aviso` → `avisos` † | Avisos a 24–48 h (renombrada en v2.29.0) |

#### c) Recomendaciones y normas (4)

| Tabla | Propósito |
|---|---|
| `recomendacion_local` | Recomendación por indicador en una comunidad (FK a `shared.comunidades` y `shared.municipio`) |
| `categoria_comportamiento` | Categorías de recomendación (semilla en v2.30.0) |
| `recomendacion` † | Nueva tabla de recomendaciones del modelo anidado (v2.32.0) |
| `comportamiento_recomendacion` † | Relación comportamiento ↔ recomendación (v2.32.0) |

#### d) Observación de campo y evidencias (4)

| Tabla | Propósito |
|---|---|
| `observacion` / `observacion_registro` | Registro de observaciones de campo (**eliminadas por la migración v2.30.0 del árbol de trabajo**) |
| `observacion_recomendacion` | Vínculo observación ↔ recomendación |
| `evidencia` | Fotos/evidencias con coordenadas (FK comunidades/municipio añadidas en v2.30.0) |

#### e) Verificación de pronósticos (1)

| Tabla | Propósito |
|---|---|
| `verificacion_pronostico` | Resultado de la verificación automática/manual de cada pronóstico (FK `shared.comunidades`) |

#### f) Pronóstico digital Open-Meteo (3) — v2.27.0

| Tabla | Propósito |
|---|---|
| `pronostico_diario_municipal` | Pronóstico diario 16 días por municipio (FK `shared.municipio`) |
| `pronostico_hourly_punto` | Serie horaria por punto/municipio |
| `pronostico_minutely_cache` | Caché minutería/consultas rápidas |

#### g) Satelital / NDVI (4) — v2.28.0 (propuesta, capítulo 11)

| Tabla | Propósito |
|---|---|
| `escena_satelital` | Escenas Sentinel-2 (id, fecha, cobertura de nubes, metadata) |
| `agregado_satelital` | NDVI agregado por comunidad y escena |
| `serie_ndvi_comunidad` | Serie temporal NDVI por comunidad |
| `ndvi_procesamiento_log` | Log de ingesta/procesamiento |

#### h) Zonas geográficas del SIN-B (3)

| Tabla | Propósito |
|---|---|
| `zona_geografica` | Catálogo de zonas geográficas del SIN-B |
| `zona_comunidad` | Zona ↔ comunidad (`FK shared.comunidades(codigo_ine)`) — eliminada en v2.31.2 |
| `zona_manzano` | Zona ↔ manzano (`FK shared.manzanos(codigo_ine)`) — eliminada en v2.31.2 |

#### i) Climatología y series de indicadores (6)

| Tabla | Propósito |
|---|---|
| `variable_climatica` | Variables climáticas de referencia |
| `serie_climatica` | Series climáticas por comunidad (eliminada en v2.31.2) |
| `norma_climatica` | Normales climáticas por comunidad (eliminada en v2.31.2) |
| `ventana_observacion` | Ventanas de observación (eliminada en v2.31.2) |
| `serie_indicador` / `desviacion_indicador` / `calificacion_indicador` | Series y desviaciones de indicadores (eliminadas en v2.31.2) |

#### j) Vistas (6)

| Vista | Utilidad |
|---|---|
| `v_verificaciones_pendientes` | Pronósticos cerrados sin verificar (`estado='NO_VERIFICABLE'` y fecha fin vencida); base de `GET /verificacion/pendientes` |
| `v_registro_territorial`, `v_primera_observacion`, `v_tendencia_fenologia` | Consolidados de observación (eliminadas en v2.30.0) |
| `v_indicador_confiabilidad`, `v_calificacion_vigente` | Confiabilidad/calificación de indicadores (caen con v2.31.2) |
| `vw_alertas_ndvi`, `vw_evolucion_mensual_ndvi`, `vw_ultimo_ndvi_comunidad` | NDVI (propuesta) |

### 4.5 Migraciones del SIN-B (v2.26.0 → v2.32.0)

Migraciones SQL aplicadas con un orden fijo. Estado según el árbol de trabajo actual:

| Versión | Archivo | Qué hace | Estado git |
|---|---|---|---|
| v2.26.0 | `database/migrations/v2.26.0_sinb_id_off.sql` | Añade `id_off bigint` + índices parciales a `observacion`, `observacion_registro`, `pronostico_estacional`, `pronostico_temporal`, `recomendacion_local`, `aviso` (base del modo offline) | Commiteada |
| v2.27.0 | `v2.27.0_pronosticos_digitales_tablas.sql` | Crea `pronostico_diario_municipal`, `pronostico_hourly_punto`, `pronostico_minutely_cache` + vistas de resumen (pronóstico digital Open-Meteo) | Commiteada |
| v2.28.0 | `v2.28.0_ndvi_satelital.sql` | Crea `escena_satelital`, `agregado_satelital`, `serie_ndvi_comunidad`, `ndvi_procesamiento_log` e INSERTs semilla (NDVI) | Commiteada |
| v2.29.0 | `v2.29.0_renombrar_pronosticos.sql` | Renombra `pronostico_estacional → pronostico_largo`, `pronostico_temporal → pronostico_corto`, `aviso → avisos`; unifica columnas de usuario; recrea `v_verificaciones_pendientes` | Sin commitear |
| v2.30.0 | `v2.30.0_reestructurar_sinb.sql` | Elimina `observacion`/`observacion_registro` y vistas; amplía `recomendacion_local` (indicador, título, participantes, comentarios); crea semilla `categoria_recomendacion`; añade `id_municipio` a pronósticos; índices de ranking | Sin commitear |
| v2.31.0 | `v2.31.0_unificar_categoria_pronostico.sql` | Unifica `categoria_pronostico_temporal` + `campo_pronostico` en `categoria_pronostico`; remapea IDs; elimina `campo_pronostico` | Sin commitear |
| v2.31.1 | `v2.31.1_catalogos_offline.sql` + `v2.31.1_revertir_offline.sql` | Par aplicación/revert de columnas offline en catálogos | Sin commitear |
| v2.31.2 | `v2.31.2_eliminar_tablas_obsoletas.sql` + `v2.31.2_revertir_off_catalogos.sql` | Elimina tablas obsoletas (`serie_climatica`, `serie_indicador`, `calificacion_indicador`, `zona_comunidad`, `zona_manzano`, etc.) y revierte `id_escenario_off` | Sin commitear |
| v2.32.0 | `v2.32.0_pronostico_largo_anidado.sql` | Nuevo modelo de pronóstico largo anidado: `pronostico_largo`, `pronostico_largo_item`, `escenario_estacional`, tablas de relación, `recomendacion`; recrea `v_verificaciones_pendientes` | Sin commitear |

**Orden de aplicación:** de menor a mayor número de versión, incluyendo los pares *aplicar/revertir* en el orden en que fueron escritos.

### 4.6 Relaciones con `shared`

Las tablas del SIN-B se anclan al territorio mediante claves foráneas a `shared`:

```mermaid
erDiagram
    comunidades ||--o{ recomendacion_local : "codigo_comunidad"
    municipio ||--o{ recomendacion_local : "id_municipio"
    comunidades ||--o{ aviso : "codigo_comunidad"
    municipio ||--o{ aviso : "id_municipio"
    municipio ||--o{ pronostico_digital : "id_municipio"
    comunidades ||--o{ verificacion_pronostico : "codigo_comunidad"
    municipio ||--o{ pronostico_largo : "id_municipio"
    comunidades ||--o{ evidencia : "codigo_comunidad"
    municipio ||--o{ evidencia : "id_municipio"
    comunidades ||--o{ agregado_satelital : "codigo_comunidad (NDVI)"
```

Además, los 4 endpoints de mapas del SIN-B leen directamente `shared.comunidades`, `shared.municipio` y `shared.manzanos` (capítulo 7.9).

---

## 5. Módulo Usuarios

Autenticación, control de acceso basado en roles (RBAC) y auditoría. Archivos: `api/auth/*`, `api/usuarios/*`, `api/dependencies.py`, `api/audit.py`.

### 5.1 Autenticación (JWT)

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/v{1,2}/auth/login` | Devuelve token JWT + perfil + permisos |
| POST | `/api/v{1,2}/auth/register` | Alta de usuario |
| POST | `/api/v{1,2}/auth/verificar-identidad` | Verifica identidad por carnet+celular+geografía+comunidad |
| POST | `/api/v{1,2}/auth/cambiar-contrasena` | Cambio de contraseña |
| GET | `/api/v{1,2}/auth/mis-permisos` | Devuelve los permisos del usuario autenticado |

**Cómo funciona el login** (`api/auth/service.py:47`):

1. Busca el usuario y valida que esté activo.
2. Compara la contraseña con **bcrypt** (`api/auth/jwt.py:9-14`).
3. Calcula la expiración del token (`api/auth/service.py:13-17`):
   - **Roles 6 (UGR Municipio) y 7 (Responsable Local):** token de larga duración (fecha 2099-12-31), reutilizando la sesión activa si existe — pensado para equipos de campo que trabajan sin reconexión.
   - **Resto de roles:** **72 horas**, revocando las sesiones anteriores.
4. Registra la sesión en `usuarios.sesion` y devuelve el token.

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as POST /auth/login
    participant S as api/auth/service.py
    participant D as PostgreSQL (usuarios)

    C->>A: {usuario, contrasena}
    A->>S: authenticate_user()
    S->>D: SELECT usuario + JOIN rol y geografía
    D-->>S: fila
    S->>S: bcrypt.checkpw()
    alt contraseña inválida o inactivo
        S-->>C: 401 "Usuario o contraseña incorrectos"
    else OK
        S->>S: calcular expiración (72h o rol 6/7)
        S->>S: crear JWT HS256 {sub, usuario, id_rol, jti, exp}
        S->>D: INSERT/UPDATE usuarios.sesion
        S-->>C: access_token + perfil + permisos + expires_at
    end
```

**JWT:** firmado HS256 con `JWT_SECRET` (`api/config.py:15-16`). Claims: `sub` (id_usuario), `usuario`, `id_rol`, `jti` y `exp` (solo para roles distintos de 6/7). En cada petición, `get_current_user` (`api/dependencies.py:19-44`) valida el token **y vuelve a consultar la BD** para confirmar que el usuario exista y esté activo.

### 5.2 Control de acceso (RBAC)

El modelo es una triple combinación **rol × aplicación × acción**:

- **Aplicación** = módulo de negocio: `EDAN`, `RIDA`, `SINB`, `REA`, `SISTEMA`, `REPOSITORIO` (tabla `usuarios.aplicacion`).
- **Acción** = operación CRUD: `CREATE`, `READ`, `UPDATE`, `DELETE` (tabla `usuarios.accion`).
- **Permiso** = fila en `usuarios.permiso(id_rol, id_aplicacion, id_accion)`.

Reglas de evaluación (`api/auth/permisos.py:7-61`):

1. Si el rol es **1 (superadmin)** → siempre pasa; su respuesta de permisos es `full_access` (`api/auth/service.py:41-44`).
2. Si la acción es **READ** → siempre pasa (el RBAC solo restringe escritura).
3. En otro caso, consulta `usuarios.permiso` cruzando `aplicacion` y `accion`; sin fila → **403**.

Se aplica de dos formas:

- `module_permiso(modulo)` — deduce la acción del método HTTP (GET→READ, POST→CREATE, PUT→UPDATE, DELETE→DELETE) y se inyecta a nivel de router (módulos EDAN, RIDA, Repositorio).
- `permiso_required(modulo, accion)` — acción explícita (geografía en `api/shared/router.py:24-27`, usuarios en `api/usuarios/router.py`).

**El módulo SIN-B no usa este RBAC genérico:** aplica sus propios filtros por rol (`require_rol`) descritos en el capítulo 9.

### 5.3 Catálogo de roles (11 roles)

| id | Rol | Orientación |
|---|---|---|
| 1 | superadmin | Acceso total y gestión de usuarios |
| 2 | admin | Gestiona usuarios y datos de su sistema |
| 3 | VIDECI Regional | Carga y edita formularios propios |
| 4 | UGR Sectores | Carga y edita formularios propios |
| 5 | DGR Gobernación | Carga y edita formularios propios |
| 6 | UGR Municipio | Carga y edita formularios propios (token largo) |
| 7 | Responsable Local | Carga y edita formularios propios (token largo) |
| 8 | Alcalde | Revisa formularios EDAN |
| 9 | VIDECI Departamental | Gestión a nivel departamental |
| 12 | Usuario recolector | Recolección de datos en comunidades para SIN-B |
| 13 | Observador local | Generación de datos a nivel comunitario SIN-B |

### 5.4 Endpoints del módulo Usuarios

Prefijo `/api/v{1,2}/usuarios` (30 rutas, `api/usuarios/router.py`; se montan en v1 y v2 — en v2 los catálogos abren escritura a cualquier autenticado, `api/usuarios/router.py:49-52`):

| Área | Métodos y rutas | Líneas |
|---|---|---|
| Cuentas | `GET /`, `GET /{id}`, `POST /`, `POST /importar` (Excel), `PUT /{id}` (perfil), `PUT /{id}/cuenta` (contraseña/rol/estado), `DELETE /{id}` (baja lógica) | `router.py:259-354` |
| Roles | `GET /roles`, `GET /roles/{id}`, `POST /roles`, `PUT /roles/{id}`, `DELETE /roles/{id}` | `router.py:58-83` |
| Aplicaciones | `GET/POST/PUT/DELETE /aplicaciones[/{id}]` | `router.py:93-118` |
| Acciones | `GET/POST/PUT/DELETE /acciones[/{id}]` | `router.py:128-153` |
| Permisos | `GET /permisos/estructura` (matriz rol×app×acción), `GET /permisos/rol/{id}`, `PUT /roles/{id_rol}/permisos` (reemplazo total), `GET /permisos`, `POST /permisos/{rol}/{app}/{accion}`, `DELETE /permisos/{rol}/{app}/{accion}` | `router.py:163-199` |
| Sesiones | `GET /sesiones?id_usuario=` | `router.py:210` |
| Auditoría | `GET /auditoria` (filtros por usuario, aplicación, acción, fechas, geografía, módulo, búsqueda) | `router.py:215-253` |

### 5.5 Auditoría

`AuditMiddleware` (`api/audit.py:80-139`) registra automáticamente cada **POST/PUT/DELETE** con respuesta < 400:

| Elemento | Cómo se determina |
|---|---|
| Acción | Método HTTP (`POST→CREATE`, `PUT→UPDATE`, `DELETE→DELETE`) |
| Aplicación | Prefijo de la URL (`/api/v2/edan/`→EDAN, `/api/v2/rida/`→RIDA, `/api/v2/usuarios/` y `/shared/`→SISTEMA, etc.) — `URL_APP_MAP` (`api/audit.py:8-22`) |
| Módulo | Sub-prefijo (`rida/eventos`, `edan/localidades`, `usuarios`, `shared`…) — `URL_MODULO_MAP` (`api/audit.py:25-41`) |
| Usuario | Claim `sub` del token Bearer (NULL en logins, pues aún no hay token) |
| Detalle | JSON con `path`, `method`, `modulo`, `body` (**la contraseña se elimina**) y `params` |
| IP | `X-Forwarded-For` si existe, si no la IP directa |

Resultado: tabla `usuarios.auditoria` indexada por `(id_aplicacion, modulo, fecha DESC)`.

---

## 6. Módulo Shared: geografía, catálogos y Censo 2024

Archivo único: `api/shared/router.py` (549 líneas) + `api/shared/service.py` (929 líneas). Se crea dos instancias: v1 (`open_writes=False`) y v2 (`open_writes=True`) — `api/shared/router.py:548-549`.

**Autorización:** los GET son **públicos**; las escrituras en v1 exigen permiso `SISTEMA` y en v2 requieren solo estar autenticado (`api/shared/router.py:24-27`).

### 6.1 Geografía administrativa

| Recurso | Métodos | Rutas | Líneas |
|---|---|---|---|
| Departamentos | GET/POST/PUT/DELETE | `/departamentos[/{id}]` | `router.py:31-59` |
| Provincias | GET/POST/PUT/DELETE | `/provincias[/{id}]` (filtro `?id_departamento=`) | `router.py:67-98` |
| Municipios | GET/POST/PUT/DELETE | `/municipios[/{id}]` (filtros dep/prov) | `router.py:194-226` |

### 6.2 Funciones geográficas (PostGIS)

| Método | Ruta | Qué hace | Línea |
|---|---|---|---|
| GET | `/municipios/geojson` | FeatureCollection RFC 7946 con `bbox` y `area_km2` por municipio (transforma a EPSG:4326) | `router.py:114` |
| GET | `/municipios/geom` | `GeometryCollection` con WKT y SRID | `router.py:138` |
| GET | `/municipios/ubicacion?lat&lon` | Punto dentro de polígono (`ST_Contains`) → devuelve el municipio | `router.py:161` |
| GET | `/municipios/{id}/geojson` y `/{id}/geom` | Geometría de un municipio | `router.py:234,247` |

> Estos cinco endpoints devuelven JSON "crudo", sin el envoltorio `{success, message, data, total}` del resto de la API (`api/response.py:7-28`).

### 6.3 Catálogos productivos

| Recurso | Rutas | Notas |
|---|---|---|
| Cultivos | `GET /cultivos/grupos`, `GET /cultivos?grupo&q`, `GET/POST/PUT/DELETE /cultivos[/{id}]` | 73 registros, 7 grupos (`router.py:261-294`) |
| Pecuario | `GET /pecuario/grupos`, `GET /pecuario?grupo&q`, `GET/POST/PUT/DELETE /pecuario[/{id}]` | 29 registros, 6 grupos (`router.py:303-336`) |

### 6.4 Censo 2024

Rutas generadas por una factoría (`_definir_rutas_censo`, `api/shared/router.py:347-442`) aplicada a `manzanos` y `comunidades` → **16 endpoints** con clave `codigo_ine`:

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/manzanos` y `/comunidades` | Listado con filtros `id_municipio`, `codigo_ine`, `q`, `area_oficial`, paginación |
| GET | `/…/geojson` | GeoJSON con `bbox` (operador `&&` sobre índice GiST; límite 50.000) |
| GET | `/{codigo_ine}` | Unidad por código INE |
| GET | `/{codigo_ine}/geojson` | Geometría de la unidad |
| GET | `/{codigo_ine}/poblacion` | Personas y viviendas de la unidad |
| POST / PUT / DELETE | `/…` | Escritura (v1: permiso SISTEMA; v2: autenticado) |

### 6.5 Resúmenes de población

| Ruta | Calcula |
|---|---|
| `GET /censo/poblacion/nacional` | Totales del país (manzanos + comunidades) |
| `GET /censo/poblacion/departamentos` | Resumen por departamento (filtros opcionales) |
| `GET /censo/poblacion/provincias` | Resumen por provincia |
| `GET /censo/poblacion/municipios` | Resumen por municipio |
| `GET /censo/poblacion/departamento/{id}` · `/provincia/{id}` · `/municipio/{id}` | Resumen de un territorio concreto (404 si sin datos) |

Implementación: CTE que agrupa `manzanos` y `comunidades` por el nivel pedido y los suma (`api/shared/service.py:808-917`). Los territorios sin unidades aparecen con ceros.

**Totales nacionales actuales (Censo 2024):**

| Indicador | Valor |
|---|---|
| Manzanos | 247.429 |
| Comunidades | 21.175 |
| Población total | 11.365.333 |
| Viviendas totales | 4.480.201 |

### 6.6 Pipeline del Censo 2024 (carga de datos)

```mermaid
flowchart LR
    F["fuentes/<br/>unidad.parquet,<br/>geometrías, microdatos INE"] --> P1["scripts/01_descargar_fuentes.py"]
    P1 --> P2["scripts/02_procesar_universo.py<br/>jerarquía, lat/lon, area_oficial,<br/>CSV + GeoPackage"]
    P2 --> P3["scripts/03_generar_graficas.py<br/>PNG/CSV de control"]
    P2 --> C["scripts/cargar_censo2024_shared.py<br/>COPY temporal + UPSERT ON CONFLICT"]
    C --> DB[("shared.manzanos<br/>shared.comunidades<br/>+ geom WKB→PostGIS")]
```

| Etapa | Archivo | Resultado |
|---|---|---|
| Descarga | `datos_censo2024/scripts/01_descargar_fuentes.py` | Universo + geometrías + microdatos (geoportal INE / release `censosbo`) |
| Proceso | `datos_censo2024/scripts/02_procesar_universo.py` | CSV (`manzanos_censo2024.csv`, `comunidades_censo2024.csv`, …) y GeoPackage con 3 capas |
| Gráficas | `datos_censo2024/scripts/03_generar_graficas.py` | 12 PNG + 3 CSV de control |
| Carga | `scripts/cargar_censo2024_shared.py` | `COPY` a tabla temporal → `INSERT … ON CONFLICT (codigo_ine) DO UPDATE` → `ST_GeomFromWKB`; transaccional e idempotente (`--simular` / `--importar`) |

Documentación complementaria: `datos_censo2024/documentacion/README_censo2024.md` y `POSTGRES_censo2024.md`.

---

## 7. Módulo SIN-B

**Router:** `api/sinb/router_v2.py` (prefijo `/sinb`, montado en `/api/v2` → rutas bajo **`/api/v2/sinb/…`**). **85 endpoints** agrupados en 12 áreas funcionales.

**Lógica de negocio:** `api/sinb/service.py` (SQL crudo) · **Esquemas:** `api/sinb/schemas.py` · **Control de acceso:** `api/sinb/utils.py`.

### 7.1 Tabla maestra de endpoints

| # | Área | Método | Ruta (`/api/v2/sinb`) | Rol de acceso | Línea |
|---|---|---|---|---|---|
| **Catálogos bioculturales (34)** | | | | | |
| 1 | Catálogos | GET/POST | `/grupo[/{id}]` | público / ADMIN | `64,72` |
| 2 | Catálogos | GET/PUT/DELETE | `/grupo/{id}` | público / ADMIN | `82,91,101` |
| 3 | Catálogos | GET/POST | `/indicador-natural[/{id}]` | público / ADMIN | `111,125` |
| 4 | Catálogos | GET/PUT/DELETE | `/indicador-natural/{id}` | público / ADMIN | `134,143,153` |
| 5 | Catálogos | GET/POST | `/caracteristica[/{id}]` | público / ADMIN | `163,174` |
| 6 | Catálogos | PUT/DELETE | `/caracteristica/{id}` | ADMIN | `182,192` |
| 7 | Catálogos | GET/POST | `/comportamiento[/{id}]` | público / ADMIN | `202,214` |
| 8 | Catálogos | PUT/DELETE | `/comportamiento/{id}` | ADMIN | `222,232` |
| 9 | Catálogos | GET/POST | `/significado[/{id}]` | público / ADMIN | `242,255` |
| 10 | Catálogos | PUT/DELETE | `/significado/{id}` | ADMIN | `263,273` |
| 11 | Catálogos | GET/POST | `/zona-geografica[/{id}]` | público / ADMIN | `283,291` |
| 12 | Catálogos | PUT/DELETE | `/zona-geografica/{id}` | ADMIN | `299,309` |
| 13 | Catálogos | GET/POST | `/categoria-pronostico[/{id}]` | público / ADMIN | `319,330` |
| 14 | Catálogos | PUT/DELETE | `/categoria-pronostico/{id}` | ADMIN | `338,348` |
| 15 | Catálogos | GET/POST | `/escenario[/{id}]` | público / ADMIN | `358,370` |
| 16 | Catálogos | PUT/DELETE | `/escenario/{id}` | ADMIN | `379,390` |
| **Pronóstico largo plazo (7)** | | | | | |
| 17 | Pronóstico largo | GET | `/pronostico-largo`, `/pronostico-largo/{id}` | público | `406,435` |
| 18 | Pronóstico largo | POST/PUT/DELETE | `/pronostico-largo[/{id}]` | PRONOSTICO | `446,497,509` |
| 19 | Pronóstico largo | POST/DELETE | `/pronostico-largo/{id}/item/{id_item}/escenario[/{id_escenario}]` | PRONOSTICO | `517,529` |
| **Pronóstico corto plazo (5)** | | | | | |
| 20 | Pronóstico corto | GET | `/pronostico-corto`, `/pronostico-corto/{id}` | público / autenticado | `540,564` |
| 21 | Pronóstico corto | POST/PUT/DELETE | `/pronostico-corto[/{id}]` | PRONOSTICO | `572,581,592` |
| **Observadores — asignación (2)** | | | | | |
| 22 | Observadores | POST/DELETE | `/pronostico/{id}/observadores`, `/pronostico/{id}/observador/{id_usuario}` | LOCAL | `604,626` |
| **Verificación (3)** | | | | | |
| 23 | Verificación | POST | `/verificacion/calcular` | público | `643` |
| 24 | Verificación | GET | `/verificacion/pendientes` | público | `664` |
| 25 | Verificación | PUT | `/verificacion/{id_pronostico}` | VALIDACION | `672` |
| **Recomendaciones (12)** | | | | | |
| 26 | Recomendaciones | GET | `/recomendacion-local[/{id}]`, `/indicador-natural/{id}/recomendaciones` | público | `707,758,891` |
| 27 | Recomendaciones | POST/PUT/DELETE | `/recomendacion-local[/{id}]` | LOCAL | `781,803,835` |
| 28 | Recomendaciones | GET/POST | `/recomendacion-local/{id}/comentarios` | público / autenticado | `880,853` |
| 29 | Recomendaciones | GET/POST/PUT/DELETE | `/categoria-recomendacion[/{id}]` | público / ADMIN | `911,923,938,956` |
| **Observadores — ranking e índice (3)** | | | | | |
| 30 | Observadores | GET | `/observadores/ranking` | público | `974` |
| 31 | Observadores | GET/POST | `/observador-indice` | público / LOCAL | `1181,1221` |
| **Avisos (3)** | | | | | |
| 32 | Avisos | GET | `/avisos` | público | `1097` |
| 33 | Avisos | POST/DELETE | `/avisos[/{id}]` | LOCAL | `1137,1166` |
| **Reportes (1)** | | | | | |
| 34 | Reportes | GET | `/reporte/pronosticos` | público | `1243` |
| **Mapas GeoJSON (4)** | | | | | |
| 35 | Mapas | GET | `/mapa/comunidades/geojson` | público | `1260` |
| 36 | Mapas | GET | `/mapa/municipios/geojson` | público | `1311` |
| 37 | Mapas | GET | `/mapa/manzanos/geojson` | público | `1357` |
| 38 | Mapas | GET | `/mapa/pronosticos/geojson` | público | `1399` |
| **Pronóstico digital Open-Meteo (7)** | | | | | |
| 39 | Digital | GET | `/pronostico-digital/diario` | autenticado (+ alcance geográfico) | `1452` |
| 40 | Digital | GET | `/pronostico-digital/diario/{id_municipio}` | público | `1515` |
| 41 | Digital | GET | `/pronostico-diario/historico` | autenticado | `1555` |
| 42 | Digital | GET | `/pronostico-digital/consultar` | público | `1618` |
| 43 | Digital | GET | `/pronostico-digital/mapa` | público | `1707` |
| 44 | Digital | GET | `/pronostico-digital/hourly/{lat}/{lon}` | público | `1764` |
| 45 | Digital | POST | `/pronostico-digital/actualizar-municipio/{id_municipio}` | público | `1789` |
| **Galería de evidencias (4)** | | | | | |
| 46 | Galería | GET | `/galeria/evidencias` | autenticado | `1840` |
| 47 | Galería | GET | `/galeria/indicadores-destacados` | público | `1905` |
| 48 | Galería | GET | `/galeria/municipio/{id_municipio}` | público | `1934` |
| 49 | Galería | GET | `/galeria/indicator/{id_indicador}` | público | `1962` |

Todas las líneas corresponden a `api/sinb/router_v2.py`. "público" = no exige token; "autenticado" = requiere JWT válido; "ADMIN/PRONOSTICO/VALIDACION/LOCAL" = grupos de roles definidos en `api/sinb/utils.py:8-11` (detallados en capítulo 9).

### 7.2 Catálogos bioculturales

Son el corazón del dominio: describen el conocimiento local como una jerarquía.

```mermaid
flowchart TB
    G["grupo<br/>(ej. Aguas, Fauna, Cultivos)"] --> IN["indicador_natural<br/>(señal natural observada)"]
    IN --> CH["caracteristica<br/>(qué rasgo presenta)"]
    CH --> CO["comportamiento<br/>(qué hace)"]
    CO --> SI["significado<br/>(qué significa para la comunidad)"]
    IN --> ZG["zona_geografica<br/>(dónde aparece)"]
    CP["categoria_pronostico<br/>(categoría temporal)"] --> ES["escenario<br/>(escenario posible)"]
```

- **Lectura libre:** todos los GET son públicos, de modo que cualquier cliente puede consultar el catálogo sin token.
- **Escritura reservada** a `ROLES_SINB_ADMIN` (roles 1 y 2): POST/PUT/DELETE.
- **Jerarquía de gestión:** las migraciones v2.30.0 y v2.31.0 unifican categorías de pronóstico y añaden la semilla `categoria_recomendacion`.

### 7.3 Pronóstico largo plazo (estacional)

Estructura **anidada** (migración v2.32.0): un pronóstico contiene uno o varios **ítems**, y cada ítem contiene sus **escenarios**.

```mermaid
erDiagram
    pronostico_largo ||--o{ pronostico_largo_item : "contiene"
    pronostico_largo_item ||--o{ escenario_estacional : "tiene escenarios"
    pronostico_largo }o--|| municipio : "id_municipio"
    escenario }o--|| categoria_pronostico : "categoría"

    pronostico_largo {
        int id PK
        int id_municipio FK
        int id_categoria FK
        string estado
        date periodo_inicio
        date periodo_fin
        int id_usuario_subio
        bool es_ingesta
    }
    pronostico_largo_item {
        int id PK
        int id_pronostico FK
        string descripcion
    }
    escenario_estacional {
        int id PK
        int id_item FK
        string escenario
        string texto_observador
    }
```

- **Endpoints:** listado/detalle públicos; altas y bajas para `ROLES_SINB_PRONOSTICO`; añadir/quitar escenarios por ítem (`router_v2.py:517,529`).
- Los campos `id_item_off` y `id_pe_off` habilitan el registro offline (capítulo 8).

### 7.4 Pronóstico corto plazo (temporal)

CRUD sobre `pronostico_corto` (antes `pronostico_temporal`): lectura pública (detalle exige token), escritura para `ROLES_SINB_PRONOSTICO` (`router_v2.py:572-592`). Soporta `id_pt_off` para offline.

### 7.5 Avisos tempranos (24–48 h)

> **Estado:** **módulo en propuesta / proceso de desarrollo.** Aunque las pantallas (`/sinb/pronostico/avisos`) y los endpoints ya están escritos en el código, **los avisos no están habilitados por el momento**: se documenta como propuesta del SIN-B nuevo, igual que la verificación (§7.6) y el NDVI (capítulo 11).

| Método | Ruta | Rol | Línea |
|---|---|---|---|
| GET | `/avisos` | público | `1097` |
| POST | `/avisos` | LOCAL | `1137` |
| DELETE | `/avisos/{id}` | LOCAL | `1166` |

Los avisos se vinculan a comunidad y municipio (`FK` a `shared`), y se asocian a observadores mediante `aviso_observador`.

### 7.6 Verificación y calificación de pronósticos

> **Estado:** funcionalidad **nueva, en proceso de desarrollo**. Verifica los pronósticos de **corto y largo plazo**; todavía no se ha medido en el tiempo y **se ajustará a medida que vayan existiendo reportes** (calificación, reporte de pronósticos y ranking de observadores).

Es el ciclo de control de calidad del SIN-B:

```mermaid
flowchart LR
    P["Pronóstico<br/>(largo o corto)"] --> V["POST /verificacion/calcular<br/>verificación automática<br/>(5 reglas)"]
    V --> T[("sinb.verificacion_pronostico")]
    L["Periodo vencido"] --> VP["Vista v_verificaciones_pendientes<br/>(estado NO_VERIFICABLE)"]
    VP --> GP["GET /verificacion/pendientes"]
    GP --> VM["PUT /verificacion/{id}<br/>calificación manual<br/>ROLES_SINB_VALIDACION"]
    VM --> T
```

- **Automática** (`api/sinb/service.py:1414+`): aplica 5 reglas sobre el pronóstico y escribe el resultado en `verificacion_pronostico`.
- **Pendientes:** `GET /verificacion/pendientes` se apoya en la vista `v_verificaciones_pendientes`, que filtra los pronósticos cuyo periodo ya venció.
- **Manual:** `PUT /verificacion/{id}` permite a los roles VALIDACION (1, 2, 9) cerrar la verificación con observaciones.

#### Cómo se madura con el tiempo (propuesta en desarrollo)

La idea no es cerrar un pronóstico y olvidarse, sino **alimentarse de los registros que siguen llegando**: cada periodo vencido produce un resultado, los resultados se acumulan en reportes y esos reportes sirven para ajustar el propio mecanismo.

```mermaid
flowchart TD
    NUE["Nuevo registro de pronóstico<br/>(corto o largo plazo)"] --> PUB["Se publica y se consulta"]
    PUB --> VEN["Se acerca el fin del periodo"]
    VEN --> CAL["POST /verificacion/calcular<br/>5 reglas automáticas"]
    CAL --> DEC{"¿El resultado es claro?"}
    DEC -->|"Sí"| GRB[("sinb.verificacion_pronostico")]
    DEC -->|"No, o hay duda"| PEN["GET /verificacion/pendientes<br/>PUT /verificacion/{id}<br/>calificación manual + observaciones"]
    PEN --> GRB
    GRB --> REP["Reporte de pronósticos<br/>+ ranking de observadores"]
    REP --> MAS["Llegan más registros y más reportes"]
    MAS --> AJ["Ajuste en el tiempo (pendiente):<br/>revisar reglas, umbrales y pesos<br/>de la calificación según lo que muestren los reportes"]
    AJ --> NUE
```

Dos lecturas de este diagrama:

- **Lo ya construido:** los tres bloques de la derecha (calcular, pendientes, reporte) existen en la API y en las pantallas `/sinb/validacion`.
- **Lo que falta:** el ciclo de retroalimentación (el nodo *Ajuste en el tiempo*). La verificación es nueva y **aún no está probada en el tiempo**: su efectividad se medirá con los reportes y se ajustará a partir de ellos.

### 7.7 Recomendaciones locales

| Función | Endpoint | Rol |
|---|---|---|
| Listar/detalle de recomendaciones por comunidad | `GET /recomendacion-local[/{id}]` | público |
| Recomendaciones de un indicador natural | `GET /indicador-natural/{id}/recomendaciones` | público |
| Crear / editar / eliminar recomendación | `POST/PUT/DELETE /recomendacion-local[/{id}]` | LOCAL |
| Comentarios de la comunidad | `GET/POST /recomendacion-local/{id}/comentarios` | público / autenticado |
| Catálogo de categorías de recomendación | `GET/POST/PUT/DELETE /categoria-recomendacion[/{id}]` | público / ADMIN |

`recomendacion_local` guarda comunidad y municipio (FK a `shared`) y, tras v2.30.0, también indicador natural, título, participantes, comentarios y el marcador `es_ingesta`.

### 7.8 Observadores

Dos funciones complementarias:

- **Asignación:** `POST /pronostico/{id}/observadores` y `DELETE /pronostico/{id}/observador/{id_usuario}` permiten vincular observadores a un pronóstico (roles LOCAL).
- **Desempeño:** `GET /observadores/ranking` (público) devuelve el ranking; `GET/POST /observador-indice` consulta o registra el índice del observador (`observador_indice`).

### 7.9 Reportes y mapas

| Endpoint | Devuelve |
|---|---|
| `GET /reporte/pronosticos` | Resumen consolidado de pronósticos |
| `GET /mapa/comunidades/geojson` | Comunidades en GeoJSON (lee `shared.comunidades`) |
| `GET /mapa/municipios/geojson` | Municipios con geometría (lee `shared.municipio.geom`) |
| `GET /mapa/manzanos/geojson` | Manzanos (lee `shared.manzanos.geom`) |
| `GET /mapa/pronosticos/geojson` | Pronósticos georreferenciados (join con `shared.municipio`) |

Los cuatro mapas son públicos y están pensados para alimentar visores (Leaflet/OpenLayers/QGIS) sin necesidad de backend propio.

### 7.10 Pronóstico digital a 16 días (Open-Meteo)

Funcionalidad estrella para consulta ciudadana: el clima diario de cualquier municipio, sin API key.

#### Flujo completo

```mermaid
flowchart TB
    subgraph CRON["Tarea programada (root crontab: 6:10 y 18:10)"]
        C1["scripts/cron_pronostico_digital_auto.py"]
    end
    M[("shared.municipio<br/>ST_Centroid(geom)")] --> C1
    C1 --> OM["GET api.open-meteo.com/v1/forecast<br/>daily + hourly, timezone America/La_Paz,<br/>forecast_days ≤ 16"]
    OM --> G["service.guardar_pronostico_diario_municipal()"]
    G --> D[("sinb.pronostico_diario_municipal")]
    G --> H[("sinb.pronostico_hourly_punto")]
    G --> MN[("sinb.pronostico_minutely_cache")]
    D --> A1["GET /pronostico-digital/diario<br/>(por departamento/alcance geográfico)"]
    D --> A2["GET /pronostico-digital/diario/{id_municipio}"]
    D --> A3["GET /pronostico-digital/consultar"]
    D --> A4["GET /pronostico-digital/mapa"]
    D --> A5["GET /pronostico-diario/historico"]
    OM --> A6["GET /pronostico-digital/hourly/{lat}/{lon}<br/>(consulta en vivo)"]
    A7["POST /pronostico-digital/actualizar-municipio/{id}"] --> G
```

#### Detalles operativos

| Aspecto | Detalle |
|---|---|
| Fuente | `https://api.open-meteo.com/v1/forecast` (`api/sinb/service.py:1681`), plan gratuito sin clave |
| Variables diarias | `temperature_2m_max/min`, `precipitation_sum`, `wind_speed_10m_max`, `weathercode` |
| Variables horarias | `temperature_2m`, `relative_humidity_2m`, `precipitation_probability`, `weathercode` |
| Horizonte | hasta **16 días** (`min(horizonte, 16)`) |
| Persistencia | UPSERT por municipio/fecha en `pronostico_diario_municipal` + tablas hijas horarias y de caché |
| Sincronización | `scripts/cron_pronostico_digital_auto.py` itera los 343 municipios; variante `_manual.py` con `LIMIT 10` para pruebas; launcher `cron_pronostico_digital.sh` |
| Fichero de apoyo | `docs/pronostico_digital_16_dias.md` |

#### De un municipio a una comunidad y a la hora

La consulta puede ir del país entero hasta un punto concreto. Cada nivel tiene su endpoint:

| Nivel de detalle | Endpoint | Qué devuelve |
|---|---|---|
| Todos los municipios (mapa) | `GET /pronostico-digital/mapa` | 343 municipios × 16 días, para la coropleta |
| Territorio del usuario + fechas | `GET /pronostico-digital/diario` | filas día a día respetando el alcance geográfico |
| Un municipio | `GET /pronostico-digital/diario/{id_municipio}` | los 16 días de ese municipio |
| Un municipio, en detalle | `GET /pronostico-digital/consultar` | lo mismo, en forma `daily` u `hourly` (parámetros `id_municipio` y `tipo`) |
| Una comunidad o un punto | `GET /pronostico-digital/hourly/{lat}/{lon}` | serie por hora (la pantalla usa hasta 72 h) |
| Histórico | `GET /pronostico-diario/historico` | comparación con fechas pasadas |
| Actualización al vuelo | `POST /pronostico-digital/actualizar-municipio/{id_municipio}` | vuelve a pedir a Open-Meteo solo ese municipio |

```mermaid
flowchart TD
    MAPA["Mapa nacional<br/>343 municipios × 16 días"] -->|"clic en un municipio"| M1["GET /pronostico-digital/diario/{id_municipio}"]
    M1 --> M2["Tabla día a día:<br/>fecha, temp máx/mín, lluvia y probabilidad"]
    MAPA -->|"filtros de territorio y fechas"| D1["GET /pronostico-digital/diario<br/>(alcance geográfico del usuario)"]
    COM["Comunidad con lat/lon<br/>(GET /shared/comunidades)"] --> H1["GET /pronostico-digital/hourly/{lat}/{lon}"]
    M2 -->|"bajar al detalle horario"| H1
    H1 --> H2["Serie por hora:<br/>temperatura, humedad,<br/>probabilidad de lluvia y código de clima"]
```

En palabras simples: se empieza **mirando el mapa por municipio** y, con las mismas APIs, se puede bajar a **una comunidad en particular** (usan su `lat`/`lon`) e incluso a **un día concreto con sus horas**.

**Estado en la interfaz:** por pedido, la pantalla `/sinb/pronostico/digitales` muestra **solo el mapa** (con el modal de detalle al hacer clic). Los filtros, los KPIs, la gráfica, la tabla y la consulta por coordenadas ya están escritos pero vienen **desactivados** con `mostrarPronostico = false` (`src/sinb/views/pronostico/DigitalesView.vue:15-18`); se recuperan cambiando esa bandera.

### 7.11 Galería de fotos del bioindicador

Su propósito es **conocer más al bioindicador a través de fotos**: reúne las imágenes registradas por el campo, las ordena por indicador o municipio y las sitúa en el mapa. En el código aparecen como `evidencia`.

| Endpoint | Contenido |
|---|---|
| `GET /galeria/evidencias` | Evidencias (fotos) — autenticado |
| `GET /galeria/indicadores-destacados` | Indicadores con más evidencias |
| `GET /galeria/municipio/{id_municipio}` | Evidencias de un municipio |
| `GET /galeria/indicator/{id_indicador}` | Evidencias de un indicador concreto |

Las evidencias se almacenan en `sinb.evidencia` con coordenadas y vínculo a comunidad/municipio.

---

## 8. Modo offline

El SIN-B está pensado para capturar información en zonas sin conectividad. El mecanismo es **offline-first**: el cliente genera identificadores locales y luego sincroniza.

### 8.1 Mecanismo

- Cada registro transaccional puede llevar un **`id_off`** (identificador generado en el dispositivo) con un índice parcial (`WHERE id_off IS NOT NULL`) para búsquedas rápidas (`database/migrations/v2.26.0_sinb_id_off.sql`).
- El cliente envía registros con su `id_off`; el servidor hace *upsert* por ese campo, de modo que la sincronización es **idempotente** (reenviar lo mismo no duplica).

### 8.2 Estado por tabla

| Tabla | Columna offline | Origen |
|---|---|---|
| `observacion` | `id_off` | v2.26.0 (tabla eliminada en v2.30.0) |
| `observacion_registro` | `id_off` | v2.26.0 (eliminada en v2.30.0) |
| `pronostico_estacional` → `pronostico_largo` | `id_off` | v2.26.0 |
| `pronostico_temporal` → `pronostico_corto` | `id_off`, `id_pt_off` (esquema) | v2.26.0 / esquemas |
| `recomendacion_local` | `id_off`, `id_rec_off` (esquema) | v2.26.0 / esquemas |
| `aviso` → `avisos` | `id_off`, `id_aviso_off` (esquema) | v2.26.0 / esquemas |
| `pronostico_largo_item` | `id_item_off` (esquema) | esquema, `api/sinb/schemas.py:252` |
| `pronostico_observador` | `id_observador_off` (esquema) | esquema, `api/sinb/schemas.py:282` |
| `escenario_estacional` | `id_pe_off` | v2.32.0 |

### 8.3 Contexto de sincronización

Los endpoints de sincronización del sistema residen sobre todo en EDAN y RIDA (`POST /api/v1/edan/sync`, `GET /edan/sync/pull`, `POST /api/v2/rida/empadronamiento/sync`, `POST /api/v2/rida/necesidades/sync`). El SIN-B aporta el lado de los identificadores `id_off` en sus tablas, compatible con el mismo patrón. La propuesta de sincronización completa (push/pull con cursor y resolución de conflictos) está en `propuesta/08-OFFLINE-SINCRONIZACION.md`.

### 8.4 Lado cliente (interfaz web de este repositorio)

La interfaz hoy usa identificadores locales; todavía no usa una cola de sincronización:

| Dato | Campo que se genera | Dónde se crea |
|---|---|---|
| Aviso | `id_aviso_off` | `src/sinb/components/modales/SinbAvisoModal.vue` |
| Pronóstico de corto plazo | `id_pt_off` | `src/sinb/components/modales/SinbTemporalModal.vue` |
| Pronóstico de largo plazo | `id_pe_off` | `src/sinb/components/modales/SinbEstacionalModal.vue` |
| Ítem del pronóstico largo | `id_item_off` | `SinbEstacionalModal.vue`, `EstacionalFormView.vue` |
| Escenario | `id_escenario_off` | `SinbEstacionalModal.vue`, `EstacionalFormView.vue` |
| Observador asignado | `id_observador_off` | `SinbEstacionalModal.vue` |
| Recomendación | `id_rec_off` | `src/sinb/views/recomendaciones/RecomendacionFormView.vue` |

Cómo funciona, en corto:

- El ID se genera **una sola vez** al crear el registro; si el envío se repite, se reutiliza el mismo, así que no se duplican filas.
- El generador está en `src/utils/offlineId.ts` (UUID con `crypto.randomUUID()`).
- La sesión vive en `localStorage` (`sinb_token`, `sinb_user`) y el detalle del aviso pasa por `sessionStorage` porque la API no expone `GET /avisos/{id}`.
- **Hoy no hay cola de trabajo sin conexión ni service worker en el módulo**: si no hay internet, la interfaz no guarda borradores. La sincronización completa sigue siendo propuesta (§8.3).

---

## 9. Roles y permisos del SIN-B

### 9.1 Grupos de roles propios del SIN-B

Definidos en `api/sinb/utils.py:8-11` y aplicados con `require_rol(...)` en cada endpoint:

| Constante | Roles | Quiénes son | Uso |
|---|---|---|---|
| `ROLES_SINB_ADMIN` | 1, 2 | superadmin, admin | Escritura de catálogos bioculturales |
| `ROLES_SINB_PRONOSTICO` | 1, 2, 9 | + VIDECI Departamental | Crear/editar pronósticos largo y corto |
| `ROLES_SINB_VALIDACION` | 1, 2, 9 | (igual que anterior) | Cerrar verificaciones manualmente |
| `ROLES_SINB_LOCAL` | 1, 6, 7, 8, 12, 13 | UGR Municipio, Responsable Local, Alcalde, Usuario recolector, Observador local | Avisos, recomendaciones locales, índice y asignación de observadores |

### 9.2 Reparto de los 85 endpoints

| Tipo de acceso | Cantidad | Ejemplos |
|---|---|---|
| Restringido por rol (ADMIN/PRONOSTICO/VALIDACION/LOCAL) | 44 | Escritura de catálogos (24), pronósticos (8), avisos (2), recomendaciones (6), observadores (3), validación (1) |
| Requiere solo token (cualquier usuario autenticado) | 5 | `GET /pronostico-corto/{id}`, `GET /galeria/evidencias`, comentarios de recomendación |
| Sin token (lecturas públicas) | 36 | Catálogos (10), pronósticos largo/corto (3), recomendaciones (5), pronóstico digital (5), mapas (4), galería (3), verificación (2), ranking e índice (2), avisos (1), reportes (1) |

Total: 44 + 5 + 36 = **85 endpoints**.

```mermaid
flowchart LR
    P["Petición SIN-B"] --> Q{"¿Requiere token?"}
    Q -->|No| PUB["Lectura pública (36)"]
    Q -->|Sí| T["JWT válido"]
    T --> R{"¿Rol en el grupo?"}
    R -->|Sí| OK["Acceso (44)"]
    R -->|Solo token| S5["Acceso (5)"]
    R -->|No| E403["403 Sin permiso"]
```

### 9.3 Alcance geográfico

- `scope_geografico(user)` (`api/sinb/utils.py:26`) devuelve el territorio asignado al usuario y se aplica en `GET /pronostico-digital/diario` (`router_v2.py:1489`).
- El resto de endpoints del SIN-B no filtran por territorio: su restricción es por rol, no territorial.
- Complemento: `validar_scope_localidad` (`api/sinb/utils.py:78`) se emplea en el módulo EDAN.

### 9.4 Relación con el RBAC general

Aunque la tabla `usuarios.aplicacion` incluye la aplicación `SINB` con sus permisos CRUD (usada por la matriz de permisos del capítulo 5), el router del SIN-B aplica directamente `require_rol` en lugar de `module_permiso`. Son dos mecanismos convivientes: el RBAC genérico para los módulos EDAN/RIDA/Repositorio y los grupos de roles para el SIN-B.

### 9.5 Qué ve cada rol en la interfaz

La interfaz traduce esos grupos en menú y botones (`src/sinb/utils/roles.ts`). Es una **apariencia**: quien decide al final es el backend.

| Roles | Secciones del menú (de 9) | Acciones visibles |
|---|---|---|
| 1 (superadmin), 2 (admin) | Las 9 | Todo: registrar, validar, editar catálogos |
| 4, 6, 8 (UGR y municipal) | Las 9 | Validar y recomendar; las altas de pronóstico solo las ven 1 y 2 |
| 3, 5, 7, 9 | 7 (sin *Validación* ni *Recomendaciones*) | Solo consulta y perfil |
| Sin rol | 5 básicas (Inicio, Pronóstico, Catálogos, Bioindicadores, Configuración) | Solo consulta |

Alcance geográfico que aplica el filtro de la interfaz (`src/sinb/utils/scope.ts`):

| Roles | Territorio que ven |
|---|---|
| 1, 2, 3, 4 | Todo el país |
| 5, 9 | Su departamento |
| 6, 7, 8 | Su municipio |

Dos detalles prácticos: el menú **oculta** (no solo deshabilita) las opciones que el rol no puede usar, y el filtro geográfico nunca amplía lo que el rol ya tiene asignado. La API devuelve 403 si igualmente se intenta.

---

## 10. Consultas e indicadores

Conjunto de endpoints pensados para consumo de tableros, reportes y consultorios. Todos existen en el repositorio. La última columna indica desde qué pantalla de la interfaz (capítulo 14) se consultan.

| Familia | Endpoint | Qué entrega | Pantalla que lo consume |
|---|---|---|---|
| **SIN-B** | `GET /api/v2/sinb/reporte/pronosticos` | Resumen de pronósticos | Validación → pestaña "Reporte de pronósticos" |
| | `GET /api/v2/sinb/observadores/ranking` | Ranking de observadores | `/sinb/validacion/observadores` y panel |
| | `GET /api/v2/sinb/verificacion/pendientes` | Pronósticos pendientes de verificación | `/sinb/validacion` |
| | `GET /api/v2/sinb/mapa/{comunidades,municipios,manzanos,pronosticos}/geojson` | Capas geográficas | `/sinb/mapa` y pestaña *Mapa* del panel |
| | `GET /api/v2/sinb/galeria/indicadores-destacados` | Indicadores destacados por evidencias | `/sinb/bioindicadores/galeria` y ficha del indicador |
| **Población** | `GET /api/v2/shared/censo/poblacion/{nacional,departamentos,provincias,municipios,…}` | Totales y resúmenes del Censo 2024 | Consultas externas (la interfaz SIN-B no lo usa aún) |
| | `GET /api/v2/shared/{manzanos,comunidades}/{codigo_ine}/poblacion` | Población de una unidad | Consultas externas |
| **Geo** | `GET /api/v2/shared/municipios/geojson`, `/geom`, `/ubicacion` | Cartografía y consulta punto-polígono | `/sinb/mapa` y coropleta de digitales |
| **Pronóstico digital** | `GET /api/v2/sinb/pronostico-digital/{diario,mapa,consultar}` | Serie de 16 días por municipio | `/sinb/pronostico/digitales` |
| **NDVI (propuesta)** | `GET /api/v2/ndvi/{alertas,estadisticas/resumen,geojson/mapa-calor}` | Índice de vegetación por satélite | `/sinb/ndvi` (ver capítulo 11) |

**Nota de formato:** la mayoría de respuestas usan el envoltorio `{success, message, data, total}` (`api/response.py:7-28`); los GeoJSON geográficos y las consultas de censo devuelven estructura propia (ver 6.2 y 6.4). La interfaz normaliza ambos casos en `src/sinb/api/env.ts`.

---

## 11. NDVI — propuesta

> **Estado:** componente **en fase de propuesta/implementación**. Existe código en el repositorio y una migración commiteada, pero su integración completa no está concluida. Este capítulo describe la propuesta tal como está definida en el repositorio, para su seguimiento durante el desarrollo.
>
> **Interfaz:** existe la pantalla `/sinb/ndvi` (`src/sinb/views/ndvi/NdviView.vue`) y su capa API (`src/sinb/api/ndvi.ts`), pero **se documenta también como propuesta**: depende de que la ingesta satelital esté validada en producción. No se cuenta como funcionalidad terminada.

### 11.1 ¿Qué propone?

Calcular el **índice de vegetación NDVI** por comunidad a partir de imágenes Sentinel-2, para detectar estrés vegetal y apoyar la observación biocultural.

```
NDVI = (NIR − Red) / (NIR + Red)
```

### 11.2 Componentes de la propuesta

| Componente | Archivo | Contenido |
|---|---|---|
| API | `api/sinb/router_ndvi.py` | 11 endpoints bajo `/api/v2/ndvi` |
| Lógica | `api/sinb/service_ndvi.py` | Consulta EarthSearch STAC (Sentinel-2 L2A), filtro por nubes, cálculo NDVI |
| Migración | `database/migrations/v2.28.0_ndvi_satelital.sql` | Tablas `escena_satelital`, `agregado_satelital`, `serie_ndvi_comunidad`, `ndvi_procesamiento_log` + datos semilla |
| CRON | `scripts/cron_ndvi_ingest.py` | Ingesta diaria por comunidad (cobertura de nubes ≤ 25%) |
| Ingesta masiva | `scripts/ndvi_ingesta_masiva.py` | Carga histórica |
| Pruebas | `scripts/test_ndvi_simple.py`, `test_ndvi_final.py`, `test_earthsearch_debug.py` | Validaciones manuales |
| Documentación | `propuesta/09-SINB-NDVI-SATELITAL.md`, `propuesta/10-SINB-NDVI-CRON.md` | Diseño detallado y plan de CRON |

### 11.3 Flujo propuesto

```mermaid
flowchart LR
    CR["CRON diario<br/>scripts/cron_ndvi_ingest.py"] --> C["shared.comunidades<br/>(codigo_ine, lat, lon)"]
    C --> ST["EarthSearch STAC<br/>Sentinel-2 L2A"]
    ST --> F["Filtro de nubes ≤ 25%"]
    F --> N["Cálculo NDVI<br/>(NIR−Red)/(NIR+Red)"]
    N --> A[("sinb.agregado_satelital")]
    N --> S[("sinb.serie_ndvi_comunidad")]
    A --> V["Vistas vw_alertas_ndvi,<br/>vw_evolucion_mensual_ndvi,<br/>vw_ultimo_ndvi_comunidad"]
    V --> E["GET /ndvi/alertas"]
    V --> H["GET /ndvi/estadisticas/resumen"]
    V --> G["GET /ndvi/geojson/mapa-calor"]
```

### 11.4 Endpoints previstos (`/api/v2/ndvi`)

| Método | Ruta | Propósito |
|---|---|---|
| GET | `/comunidad` | NDVI de una comunidad |
| GET | `/comunidad/{codigo}/evolucion` | Evolución mensual |
| GET | `/comunidad/{codigo}/serie` | Serie histórica |
| GET | `/alertas` | Comunidades con NDVI crítico |
| GET | `/escenas`, `/escenas/consultar` | Escenas disponibles |
| GET | `/geojson/mapa-calor`, `/geojson/bbox` | Capas para visores |
| POST | `/ingestar` | Disparar ingesta |
| GET | `/procesamiento/log`, `/estadisticas/resumen` | Operación y resumen |

### 11.5 Qué falta (trabajo pendiente declarado)

- Alinear el esquema de `escena_satelital` / `agregado_satelital` con el diseño de v2.28.0.
- Validar la ingesta completa sobre el entorno de producción y los CRON programados.
- Cerrar el control de acceso del endpoint de ingesta.

---

## 12. Migración y carga de datos

Inventario de los scripts reales que cargan o migran datos hacia la base del sistema.

| Script | Origen → Destino | Contenido | Estado |
|---|---|---|---|
| `scripts/cargar_municipios_343.py` | `MUNICIPIOS_343.zip` → `shared.departamento/provincia/municipio` | 9/113/343 municipios con geometría PostGIS; control de calidad (conteos, `ST_IsValid`, huérfanos) | En repo |
| `scripts/cargar_censo2024_shared.py` | `datos_censo2024/procesado/*.csv` + GeoPackage → `shared.manzanos`, `shared.comunidades` | UPSERT por `codigo_ine` + geometría WKB; `--simular`/`--importar` | En repo |
| `datos_censo2024/scripts/01..03_*.py` | Geoportal INE → CSV/GeoPackage/PNG | Descarga, procesado y gráficas de control del Censo 2024 | En repo |
| `scripts/migrate_pronostico_largo.py` | `SINB/sinb_20260714.sql` (MariaDB legado) → `sinb.*` | Migración de pronósticos de largo plazo desde el SIN-B legado | Sin commitear |
| `scripts/migrate_pronostico_largo_relacional.py` | Idem → `categoria_pronostico`, `escenario`, `escenario_estacional` | Catálogos relacionales del pronóstico largo | Sin commitear |
| `scripts/update_pronostico_corto.py` | Dump legado → `pronostico_corto` | Actualización de pronósticos cortos | Sin commitear |
| `scripts/ndvi_ingesta_masiva.py` | EarthSearch → `sinb.agregado_satelital` | Ingesta masiva NDVI (propuesta) | Sin commitear |
| `scripts/cron_pronostico_digital_auto.py` | Open-Meteo → `sinb.pronostico_diario_municipal` | Sincronización diaria del pronóstico digital | Sin commitear |
| `SINB/sinb_20260714.sql` | Dump MariaDB del SIN-B legado (46 tablas `t_*`) | Fuente de las migraciones de datos | Sin commitear |

**Migraciones SQL de esquema:** ver capítulo 4.5. Las migraciones semilla de catálogos (acciones y aplicaciones del RBAC) están en `database/migration_v1.2.5_permisos.sql`; las de catálogos productivos en `database/migration_v1.3.1.sql` (73 cultivos) y `v1.3.2.sql` (29 especies pecuarias).

---

## 13. Despliegue y operación

### 13.1 Instalación y arranque

| Acción | Comando / archivo |
|---|---|
| Despliegue completo | `deploy/desplegar_todo.sh` (9 pasos: SO, PostgreSQL, BD, venv, migraciones, `.env`, systemd, arranque) — modos `--db-only`, `--api-only`, `--update` |
| Solo base de datos | `deploy/desplegar_bd.sh` |
| Arranque local | `start_api.sh` (uvicorn, 4 workers, puerto 8000) |
| Detener | `stop.sh` |
| Servicio systemd | `deploy/systemd/sinagersat-api.service` (`uvicorn api.main:app --host 0.0.0.0 --port 8000`, depende de `postgresql.service`) |

### 13.2 Tareas programadas (crontab de root)

| Horario | Script | Función |
|---|---|---|
| `10 6,18 * * *` | `scripts/cron_pronostico_digital_auto.py` | Sincroniza el pronóstico digital de los 343 municipios (log: `/var/log/sinb/pronostico_cron.log`) |
| `0 18 * * *` | `scripts/cron_ndvi_ingest.py` | Ingesta NDVI por comunidad — propuesta (log: `/var/log/sinb/ndvi_cron.log`) |

### 13.3 Copias de seguridad

| Acción | Script |
|---|---|
| Backup diario (pg_dump, retención 14 días, 03:00) | `database/hacer_backup.sh` |
| Restauración | `database/restore_db.sh` |
| Restauración de geometrías de municipios | `database/restaurar_geom.sh` |
| Ejemplo de dump | `backups/db_sinagersat_*.dump` (formato `pg_dump` custom) |

### 13.4 Verificación básica

```bash
curl -s http://127.0.0.1:8000/health      # {"status":"ok"}
systemctl status sinagersat-api
systemctl status postgresql
```

Documentación de apoyo: `README.md`, `propuesta/12-INFRAESTRUCTURA.md`, `deploy/verificar.sh`.

---

## 14. Interfaz web SIN-B (este repositorio)

El SIN-B nuevo incluye su propia interfaz: la carpeta `src/sinb/` con **57 archivos** (24 vistas, 15 módulos de API, 11 componentes). Es una aplicación Vue 3 que se monta bajo las rutas `/sinb/*` y consume la API descrita en los capítulos 5 a 11. En lenguaje simple: **es la pantalla donde el observador registra, el validador califica y cualquiera consulta el mapa y los gráficos.**

### 14.1 Stack y estructura

| Capa | Qué se usa | Dónde está |
|---|---|---|
| Framework | Vue 3 + TypeScript, compilado con Vite | `src/sinb/` |
| Rutas | Router propio, montado en el router global | `src/sinb/router.ts`, `src/router/index.ts:237` |
| Estado | Pinia (sesión y catálogos) | `src/sinb/stores/auth.ts`, `stores/catalogos.ts` |
| HTTP | axios con JWT y manejo de errores | `src/sinb/api/client.ts`, `api/env.ts` |
| Mapas | Leaflet | `views/MapaView.vue`, `components/mapa/SinbMapaDigitales.vue` |
| Gráficos | ECharts (carga diferida) | `src/composables/useChartEcharts.ts` |
| Estilos | CSS propio sobre los estilos globales | `src/sinb/styles/sinb.css` |
| IDs sin conexión | UUID local | `src/utils/offlineId.ts` |

```
src/sinb/                     57 archivos
├── router.ts                 27 rutas bajo /sinb/* + guard de sesión
├── api/                      15 módulos (client, env, crud, auth, catalogos,
│                              pronosticos, avisos, verificacion, recomendaciones,
│                              galeria, mapas, ndvi, reportes, shared, usuarios)
├── views/                    24 pantallas en 6 grupos
├── components/               11 (layout, filtros, modales, mapa, gráficos)
├── stores/                   auth.ts, catalogos.ts
├── utils/                    roles.ts, scope.ts
├── types/index.ts            DTOs de la API
└── styles/sinb.css           identidad verde SIN-B
```

### 14.2 Cómo se conecta al sistema

```mermaid
flowchart LR
    L["LandingView<br/>botón Acceder SIN-B"] --> LO["/sinb/login"]
    LO -->|"POST /auth/login"| A["stores/auth.ts<br/>sinb_token + sinb_user"]
    A -->     G["Guard requiereSesionSinb<br/>(router.ts)"]
    G -->|"sin token"| LO
    G -->|OK| S["SinbLayout<br/>menú por rol"]
    S --> V["Vistas (/sinb/panel, /sinb/pronostico/…, /sinb/mapa…)"]
    V --> API["api/*.ts → client.ts<br/>Authorization: Bearer"]
    API --> B["API SIN-B<br/>api.climbat.net/api/v2"]
    B --> BD[("PostgreSQL/PostGIS")]
```

Tres reglas sencillas:

- El módulo se **instala o desinstala con una línea** (`src/router/index.ts:237`); no toca el resto de la aplicación.
- Tiene **su propia sesión**: las claves `sinb_token` y `sinb_user` no se mezclan con las del resto de SINAGERSAT, y un error 401 solo saca del SIN-B.
- Si no hay sesión, el guard manda a `/sinb/login` guardando a dónde iba el usuario.

### 14.3 Rutas, menú y pantallas

El menú agrupa sus opciones en **8 títulos** (Inicio, Pronóstico, Validación de pronóstico, Mapa, Satélite NDVI, Recomendaciones, Bioindicadores, Configuración), con **16 entradas** en total; con las rutas de detalle se registran **27 rutas** bajo `/sinb/*`.

| Grupo del menú | Rutas | Pantallas | Qué se hace ahí |
|---|---|---|---|
| **Inicio** | `/sinb/panel` | `PanelView` | KPIs, gráficos y mapa resumen; botón "Registrar" |
| **Pronóstico** | `/sinb/registrar`, `/sinb/pronostico`, `/sinb/pronostico/{avisos,temporales,estacionales}[/:id]`, `/sinb/pronostico/digitales` | `RegistroView` + 8 vistas de `pronostico/` | Puerta de entrada "¿Qué desea reportar?" y luego: **avisos 24–48 h (en propuesta)**, **pronóstico de corto plazo**, **pronóstico de largo plazo** y **pronóstico digital a 16 días** |
| **Validación de pronóstico** | `/sinb/validacion`, `/sinb/validacion/observadores` | `PendientesView`, `ObservadoresView` | Calificar (0–100), ver el **reporte de pronósticos** y el ranking de observadores — **funcionalidad nueva, en desarrollo** (§7.6) |
| **Mapa** | `/sinb/mapa` | `MapaView` | Cuatro capas GeoJSON: comunidades, municipios, manzanos y pronósticos |
| **Satélite NDVI** | `/sinb/ndvi` | `NdviView` | Resumen, alertas y series (propuesta, capítulo 11) |
| **Recomendaciones** | `/sinb/recomendaciones`, `/sinb/recomendaciones/nueva`, `/sinb/recomendaciones/:id`, `/sinb/recomendaciones/:id/editar` | 3 vistas | Recomendaciones con foto del bioindicador y comentarios |
| **Bioindicadores** | `/sinb/bioindicadores/{galeria,mapa,indicador/:id}` | `GaleriaView`, `MapaBioindicadoresView`, `FichaIndicadorView` | Galería de evidencias con filtros y mapa de fotos georreferenciadas |
| **Configuración** | `/sinb/catalogos` (+ `/sinb/catalogos/otros`), `/sinb/perfil` | `CadenaView`, `OtrosView`, `PerfilView` | Cadena biocultural (grupo → … → significado), catálogos auxiliares y datos del usuario |
| (acceso) | `/sinb/login` | `LoginView` | Acceso, fuera del menú |

Nota: la ruta `/sinb/pronostico` (resumen de pronósticos) existe pero **no tiene entrada en el menú**; se llega escribiendo la dirección directamente.

Detalle de las pantallas que más cambian respecto al SIN-B anterior:

| Pantalla | Qué muestra hoy | Endpoints |
|---|---|---|
| **Avisos** (`/sinb/pronostico/avisos`) | Lista con filtro de vigente/no vigente, alta con ID local y detalle en solo lectura (la API no tiene edición) — **módulo en propuesta / desarrollo** | `GET/POST/DELETE /sinb/avisos` |
| **Pronóstico corto** (`/pronostico/temporales`) | Lista + formulario vertical donde lo primero es el texto del observador y su confianza | `GET/POST/PUT/DELETE /sinb/pronostico-corto` |
| **Pronóstico largo** (`/pronostico/estacionales`) | Lista + ficha con escenarios anidados (probabilidad por escenario) y observadores asignados | `GET/POST/PUT/DELETE /sinb/pronostico-largo`, `/escenario`, `/observadores` |
| **Pronóstico digital** (`/pronostico/digitales`) | Mapa coroplético de los 343 municipios con la previsión a 16 días | `GET /sinb/pronostico-digital/{diario,mapa}` |
| **Validación** (`/sinb/validacion`) | Pendientes, calificación 0–100, reporte de pronósticos y ranking — **nueva y en proceso de desarrollo** | `POST /sinb/verificacion/calcular`, `PUT /sinb/verificacion/{id}`, `GET /sinb/reporte/pronosticos` |

Los tres recorridos de usuario están dibujados en **§1.6** (reportar, consultar) y **§7.6** (verificar); la consulta del pronóstico digital, de país a comunidad y por hora, en **§7.10**.

### 14.4 La capa API del cliente

Cada grupo de pantallas tiene su módulo de conexión. Todos hablan contra `https://api.climbat.net/api/v2` (`src/sinb/api/client.ts:12-13`) y normalizan la respuesta en `api/env.ts` (acepta envoltorio o lista).

| Archivo | Endpoints que usa |
|---|---|
| `auth.ts` | `POST /auth/login`, `GET /auth/mis-permisos` |
| `catalogos.ts` + `crud.ts` | 9 catálogos CRUD (`/sinb/grupo`, `/indicador-natural`, `/caracteristica`, `/comportamiento`, `/significado`, `/zona-geografica`, `/categoria-pronostico`, `/escenario`, `/categoria-recomendacion`) |
| `pronosticos.ts` | Pronóstico largo, corto, escenarios, observadores y digital |
| `avisos.ts` | `GET/POST/DELETE /sinb/avisos` y municipios |
| `verificacion.ts` | Pendientes, cálculo, cierre y ranking de observadores |
| `recomendaciones.ts` | `recomendacion-local`, comentarios y categorías |
| `galeria.ts` | Evidencias, indicadores destacados y recomendaciones por indicador |
| `mapas.ts` | Los cuatro GeoJSON del SIN-B + municipios de `shared` |
| `reportes.ts` | `GET /sinb/reporte/pronosticos` |
| `shared.ts` | Departamentos, provincias, municipios y comunidades |
| `usuarios.ts` | `GET/PUT /usuarios/{id}` (perfil) |
| `ndvi.ts` | `GET /ndvi/...` (propuesta, capítulo 11) |

### 14.5 Roles en la interfaz

La traducción de roles a menú, botones y filtros está descrita en **§9.5**. Los archivos que la implementan son `src/sinb/utils/roles.ts` (qué se ve) y `src/sinb/utils/scope.ts` con `components/filtros/SinbFiltrosGeo.vue` (qué territorio se filtra). Recuerde: eso decide la apariencia; la autorización real la hace el backend.

### 14.6 Sin conexión

Lo descrito en **§8.4**: la interfaz genera los IDs locales (`id_aviso_off`, `id_pt_off`, `id_pe_off`, `id_item_off`, `id_escenario_off`, `id_observador_off`, `id_rec_off`) al crear un registro. No hay cola de sincronización ni service worker en el módulo.

### 14.7 Gráficos, mapas y exportación

| Recurso | Dónde | Qué permite |
|---|---|---|
| Gráficos ECharts | Panel (3), Resumen de pronóstico, Digitales, NDVI | Ver tendencias, cobertura y series con `tooltip` y leyenda |
| Exportar PNG + CSV | `components/common/SinbChartTools.vue` (3 vistas) | Bajar lo que se ve en pantalla, con datos en CSV (UTF-8) |
| Mapas Leaflet | `MapaView` (4 capas), `MapaBioindicadoresView`, coropleta de Digitales | Explorar comunidades, municipios, manzanos, pronósticos y fotos |
| Fotos de evidencias | `sinbDownloadUrl` → `GET /upload/descargar/{ruta}` | Ver las fotos de la galería y de las recomendaciones |
| Descarga de PDF | Botones "Exportar PDF" en los formularios de pronóstico | **Pendiente:** emiten un evento que todavía nadie escucha (§14.9) |

### 14.8 Identidad visual

| Variable | Color | Uso |
|---|---|---|
| `--sinb` | `#2ECC71` (verde) | Encabezado, elemento activo del menú |
| `--sinb-accent` | `#15803D` (verde oscuro) | Botón principal |
| `--sinb-bg` | `#FCFDFC` (casi blanco) | Fondo del módulo |
| `--riesgo-bajo / medio / alto / crítico` | `#2ECC71` / `#f39c12` / `#f97316` / `#e74c3c` | Escala de riesgo, siempre **color + icono + texto** |

Todo vive en `src/sinb/styles/sinb.css` bajo las clases `.sinb-*`, sin tocar el resto de la aplicación. Referencias de diseño: `Paleta.md` y `paleta_sinb.md`.

### 14.9 Estado y pendientes

| Tema | Estado |
|---|---|
| 24 vistas reales (ninguna de relleno) | Hecho — ninguna ruta del menú queda en placeholder |
| Construir (`npm run build`, `vue-tsc`) | Hecho |
| QA con sesión iniciada (navegar las 20 rutas del menú) | **Pendiente** |
| Motor de reportes PDF | **Pendiente** (los botones "Exportar PDF" no tienen receptor) |
| Pronóstico digital: filtros y gráfica | Parcial — la pantalla muestra solo el mapa |
| `/sinb/pronostico` (Resumen) | Existe pero no tiene entrada en el menú (solo por URL) |
| `SinbPlaceholderView.vue` | Archivo sin uso, se puede eliminar |
| URL de la API | Fija en `src/sinb/api/client.ts:12` (no usa variables de entorno) |
| Avisos 24–48 h | **Propuesta en desarrollo** — pantallas y endpoints escritos, módulo no habilitado todavía (§7.5) |
| Verificación de pronósticos (corto y largo) | **Propuesta en desarrollo** — se validará y ajustará con el tiempo a partir de los registros y reportes que vayan existiendo (§7.6) |
| NDVI | **Propuesta**, no cuenta como terminado (capítulo 11) |
| App móvil | Fuera de este repositorio (capítulo 8) |
| Diseño original | `propuesta/06-FRONTEND.md` y `propuesta/02-COMPONENTES-VISUALES.md` (propuestas, no implementadas aquí) |

---

## 15. Glosario

| Sigla / término | Significado |
|---|---|
| **SIN-B** | Sistema de Indicadores Naturales – Bioindicadores (módulo de este documento) |
| **SINAGERSAT** | Sistema de alerta temprana y gestión de riesgos que contiene al SIN-B |
| **EDAN** | Evaluación de Daños y Análisis de Necesidades |
| **RIDA** | Registro de Intervención a Damnificados |
| **UGR** | Unidad de Gestión Regional |
| **VIDECI** | Viceministerio de Defensa Civil y Emergencias |
| **DGR** | Dirección General de Gobernación |
| **INE** | Instituto Nacional de Estadística |
| **CPV-2024** | Censo de Población y Vivienda 2024 |
| **SIIP** | Sistema de Información Agropecuaria (origen del catálogo de cultivos) |
| **NDVI** | Normalized Difference Vegetation Index — índice de vegetación por satélite |
| **STAC** | SpatioTemporal Asset Catalog (catálogo de assets satelitales, p.ej. EarthSearch) |
| **PostGIS** | Extensión geoespacial de PostgreSQL |
| **GiST** | Índice espacial de PostGIS usado en `geom` |
| **GeoJSON** | Formato geográfico en JSON (RFC 7946) |
| **RBAC** | Control de acceso basado en roles |
| **JWT** | JSON Web Token (autenticación) |
| **CRON** | Programador de tareas de Linux |
| **Offline-first** | Diseño que permite trabajar sin conexión y sincronizar después |
| **`id_off`** | Identificador generado en el dispositivo para sincronización offline |
| **Open-Meteo** | API meteorológica gratuita usada por el pronóstico digital |
| **Sentinel-2** | Satélites Copernicus de observación terrestre (fuente NDVI) |
| **UPSERT** | `INSERT … ON CONFLICT … DO UPDATE` (escritura idempotente) |

---

*Fin del documento. Este documento se actualizará progresivamente conforme avance el desarrollo del SIN-B en este repositorio.*
