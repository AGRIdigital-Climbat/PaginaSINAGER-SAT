# Entregables Técnicos del Sistema SINAGER-SAT

**Versión:** 3.0 · **Fecha:** 2026-12-07
Sistema: portal web + API + app móvil EDAN/RIDA. La rama más reciente de cada repositorio es la versión desplegada (verificado 2026-12-07).

---

## 1. Mapa de entregables

```mermaid
flowchart LR
    REPOS[3 repositorios] --> RAMAS[rama más reciente]
    RAMAS --> PAQUETE[código + scripts + docs + binarios]
    PAQUETE --> VIDECI[Servidores VIDECI]
```

---

## 2. Código fuente

| Repositorio | Componente | Rama desplegada | Commit | Fecha |
|---|---|---|---|---|
| github.com/AGRIdigital-Climbat/AppREA | App móvil (Flutter) | `v1.2.0` | `4bb6e7e` | 2026-10-02 |
| github.com/AGRIdigital-Climbat/SINAGER-SAT | API (FastAPI 1.4.0) | `VIDECI` | `eb9c9e1` | 2026-11-24 |
| github.com/AGRIdigital-Climbat/PaginaSINAGER-SAT | Portal web (Vue 3) | `respaldo/todo-2026-12-06` | `27777ed` | 2026-12-07 |

Cada repo conserva el historial completo de ramas y etiquetas.

---

## 3. Scripts e infraestructura como código

```mermaid
flowchart LR
    SETUP[setup.sh] --> PG[instalar_postgresql.sh] --> BD[desplegar_bd.sh] --> TODO[desplegar_todo.sh] --> SRV[systemd] --> VER[verificar.sh]
```

| Elemento | Ubicación | Descripción |
|---|---|---|
| Migraciones SQL (32) | `SINAGER-SAT/database/` | Esquema, seeds y versionado |
| Backup/restore | `database/hacer_backup.sh` · `restore_db.sh` | `pg_dump` y restauración |
| Config declarativa | `deploy/config/postgresql.conf` · `pg_hba.conf` | Parámetros de BD y accesos |
| Servicio | `deploy/systemd/sinagersat-api.service` | Arranque y reinicio de la API |
| Despliegue integral | `deploy/desplegar_todo.sh` | BD + API + front, autodetección de IP |
| Arranque web LAN | `PaginaSINAGER-SAT/iniciar.bat` | Dev server con `--host` |
| Generador de manual | `scripts/manual-web.mjs` | Produce el PDF de usuario |

---

## 4. Documentación técnica

| Repositorio | Cantidad | Ejemplos |
|---|---|---|
| SINAGER-SAT `docs/` | 19 | despliegue, dominio, conexión, permisos, sincronización, flujos EDAN |
| AppREA `REA/docs/` | 28 | arquitectura offline-first, sync, BD local |
| PaginaSINAGER-SAT `docs/` | 3 | licencias, entregables, estructura |

---

## 5. Manuales

- `MANUAL_USUARIO_WEB_SINAGER-SAT.pdf` (en `PaginaSINAGER-SAT/docs/`); se regenera con `scripts/manual-web.mjs`.
- Pendiente reeditar el PDF con los últimos cambios de interfaz.

---

## 6. Binarios

| Artefacto | Origen | Estado |
|---|---|---|
| Instalador Windows | `AppREA/REA/installer/edan.iss` | Entregado (script + guía) |
| APK Android | build Flutter `v1.2.0` | Por adjuntar con hash SHA-256 |
| iOS | — | No aplica en esta fase |

---

## 7. Llaves y credenciales

```mermaid
flowchart LR
    PUB[credenciales de pruebas en repos] --> ENT[entrega VIDECI] --> ROT[rotación post-entrega] --> FIN[lo publicado queda sin validez]
```

| Credencial visible en el entregable | Dónde |
|---|---|
| BD `sinagersat / 12345678` | `api/config.py`, `README`, `setup.sh`, `docs/CONECTAR.md`, scripts `deploy/` y `database/`, `AppREA docs/EDAN_BD.md` |
| Secreto JWT | `api/auth/` |
| Groq API key | builds (`--dart-define`) |
| Keystore Android | firma del APK |
| Cuentas demo (`7051296/…`) | ejemplos curl en `docs/` |

Rotar tras la entrega; las nuevas se transfieren por medio cifrado o presencial, nunca por repositorio ni correo.

---

## 8. Accesos transferidos

| Acceso | Pasa a | Evidencia |
|---|---|---|
| Servidor de producción | Personal VIDECI | Acta de credenciales |
| DNS `sinagersat` | Administración institucional | Ticket/captura DNS |
| Certificado SSL | VIDECI | Ficha vigente (emisor y vencimiento) |
| GitHub | Cuentas institucionales (rol Admin) | Captura de roles |

No se entregan: `sat.climbat.net`, `api.climbat.net`, túnel `trycloudflare.com` (solo desarrollo/pruebas).

---

## 9. Documentos relacionados

- `ACTA_ENTREGA_ACTIVOS_SINAGER-SAT.md` (URL, dominios y certificado)
- `ESTRUCTURA_Y_DOCUMENTACIÓN_TÉCNICA.md` (arquitectura por rama desplegada)
