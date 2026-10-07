# Ã°Å¸ââ¹ APIs RIDA - DocumentaciÃÂ³n Completa

**VersiÃÂ³n:** v2.25.0  
**Fecha:** 30 de septiembre de 2026  
**Base URL:** `/api/v2/rida`

---

## Ã°Å¸ââ ÃÂndice

1. [RIDA > Padres (Eventos)](#rida--padres-eventos)
2. [RIDA > Hijos (Empadronamiento)](#rida--hijos-empadronamiento)
3. [Anular Evento por Error](#anular-evento-rida-habilitado-por-error)
4. [Empadronamiento + CatÃÂ¡logos](#empadronamiento--catÃÂ¡logos)
5. [Motor de BÃºsqueda de Personas](#motor-de-bÃÂºsqueda-potente-de-personas)
6. [RIDA > Sync (Offline)](#rida--sync-offline-first)
7. [Identidad offline (`id_*_off`)](#identidad-offline-id_off)
8. [Ejemplos de Uso](#ejemplos-de-uso)

---

## Ã°Å¸Å½Â¯ RIDA > Padres (Eventos)

Los **Eventos RIDA** representan un desastre o emergencia habilitado para empadronamiento. Son el **PADRE** en la jerarquÃÂ­a.

### Estructura JerÃÂ¡rquica

```
EVENTO RIDA (Padre)
Ã¢âÅÃ¢ââ¬Ã¢ââ¬ id_evento_rida: 1
Ã¢âÅÃ¢ââ¬Ã¢ââ¬ id_edan: 79 (EDAN aprobado que origina el RIDA)
Ã¢âÅÃ¢ââ¬Ã¢ââ¬ estado: HABILITADO (1) o CERRADO (2)
Ã¢âÅÃ¢ââ¬Ã¢ââ¬ fecha_habilitacion: 2026-09-30
Ã¢âÅÃ¢ââ¬Ã¢ââ¬ id_usuario_habilito: 2
Ã¢ââÃ¢ââ¬Ã¢ââ¬ LOCALIDADES (Hijos)
    Ã¢âÅÃ¢ââ¬Ã¢ââ¬ Localidad 1 Ã¢â â Formulario 32
    Ã¢âÅÃ¢ââ¬Ã¢ââ¬ Localidad 2 Ã¢â â Formulario 33
    Ã¢ââÃ¢ââ¬Ã¢ââ¬ Localidad 3 Ã¢â â Formulario 34
```

### Endpoints

| MÃÂ©todo | Endpoint | DescripciÃ³n |
|--------|----------|-------------|
| `GET` | `/eventos` | Listar eventos RIDA (padres) |
| `GET` | `/evento/{id_evento_rida}` | Obtener evento con localidades |
| `POST` | `/evento/{id_edan}/habilitar` | Habilitar evento desde EDAN aprobado |
| `POST` | `/evento/{id_evento_rida}/cerrar` | Cerrar evento (finalizar empadronamiento) |
| `POST` | `/evento/{id_evento_rida}/anular` | **Anular evento habilitado por error** |

### Respuesta TÃÂ­pica

```json
{
  "success": true,
  "data": {
    "id_evento_rida": 1,
    "id_edan": 79,
    "estado": {
      "id_estado_evento": 1,
      "codigo": "HABILITADO",
      "nombre": "Habilitado"
    },
    "id_usuario_habilito": 2,
    "fecha_habilitacion": "2026-09-30T10:00:00",
    "anulado": false,
    "n_familias": 45,
    "n_integrantes": 180,
    "n_necesidades": 23,
    "num_localidades": 3,
    "localidades": [...],
    "departamento": {"id": 7, "nombre": "Santa Cruz"},
    "municipio": {"id": 70101, "nombre": "Santa Cruz de la Sierra"},
    "tipo_evento": {"id_tipo_evento": 5, "nombre": "Granizadas"}
  }
}
```

---

## Ã°Å¸âÂ¨Ã¢â¬ÂÃ°Å¸âÂ©Ã¢â¬ÂÃ°Å¸âÂ§Ã¢â¬ÂÃ°Å¸âÂ¦ RIDA > Hijos (Empadronamiento)

Los **Hijos** son los datos de empadronamiento asociados a un evento RIDA.

### JerarquÃÂ­a de Hijos

```
Formulario (por localidad)
Ã¢âÅÃ¢ââ¬Ã¢ââ¬ id_formulario: 32
Ã¢âÅÃ¢ââ¬Ã¢ââ¬ id_edan_localidad: 325643
Ã¢âÅÃ¢ââ¬Ã¢ââ¬ estado: PENDIENTE (1), EN_PROCESO (2), CERRADO (3)
Ã¢ââÃ¢ââ¬Ã¢ââ¬ Familias
    Ã¢âÅÃ¢ââ¬Ã¢ââ¬ Familia 1
    Ã¢ââ   Ã¢âÅÃ¢ââ¬Ã¢ââ¬ Integrante 1 (Jefe)
    Ã¢ââ   Ã¢âÅÃ¢ââ¬Ã¢ââ¬ Integrante 2 (Esposo/a)
    Ã¢ââ   Ã¢âÅÃ¢ââ¬Ã¢ââ¬ Integrante 3 (Hijo)
    Ã¢ââ   Ã¢ââÃ¢ââ¬Ã¢ââ¬ Ubicaciones GPS
    Ã¢ââÃ¢ââ¬Ã¢ââ¬ Familia 2
        Ã¢ââÃ¢ââ¬Ã¢ââ¬ ...
```

### Endpoints de Hijos

| MÃÂ©todo | Endpoint | DescripciÃ³n |
|--------|----------|-------------|
| `GET` | `/evento/{id_evento_rida}/localidades` | Listar localidades del evento |
| `GET` | `/formularios/{id_formulario}` | Formulario con ÃÂ¡rbol completo |
| `GET` | `/formularios/{id_formulario}/familias` | Familias de un formulario |
| `GET` | `/familias/{id_familia}` | Familia con integrantes |
| `GET` | `/familias/{id_familia}/integrantes` | Integrantes de familia |
| `GET` | `/familias/{id_familia}/ubicaciones` | Ubicaciones GPS de familia |
| `GET` | `/necesidades/formularios/{id}/necesidades` | Necesidades del formulario |
| `GET` | `/necesidades/familias/{id}/necesidades` | Necesidades de familia |

### Campos de Integrantes (Nuevos)

| Campo | Tipo | DescripciÃ³n |
|-------|------|-------------|
| `numero_documento` | VARCHAR(20) | NÃÂºmero de carnet O certificado |
| `tipo_documento` | VARCHAR(20) | `CARNET` o `CERTIFICADO` |
| `nombre` | VARCHAR(100) | Nombre completo |
| `apellido` | VARCHAR(100) | Apellido completo |
| `fecha_nacimiento` | DATE | Fecha de nacimiento |
| `sexo` | CHAR(1) | `M` o `F` |

### Control de Duplicados

**Regla:** No se permite registrar la misma persona dos veces con:
- **Mismo tipo de documento** (CARNET o CERTIFICADO)
- **Mismo nÃÂºmero de documento**
- **Mismo nombre + apellido**
- **Misma fecha de nacimiento**

```
Ã¢ÂÅ DUPLICADO: CARNET 12345678 + Juan PÃÂ©rez + 1990-01-15 (ya existe)
Ã¢Åâ¦ VÃÂLIDO: CERTIFICADO 12345678 + Juan PÃÂ©rez + 1990-01-15 (distinto tipo)
Ã¢Åâ¦ VÃÂLIDO: CARNET 87654321 + Juan PÃÂ©rez + 1990-01-15 (distinto nÃÂºmero)
```

---

## Anular Evento RIDA

Contrato oficial (OpenAPI v2): POST /api/v2/rida/evento/{id_evento_rida}/anular?motivo=...

### Regla de negocio
- Solo se pueden anular eventos en estado **HABILITADO**.

### ParÃ¡metros
| ParÃ¡metro | Tipo | UbicaciÃ³n | Requerido | DescripciÃ³n |
|----------|------|-----------|----------|-------------|
| id_evento_rida | integer | path | SÃ­ | ID del evento RIDA |
| motivo | string | query | SÃ­ | Motivo de anulaciÃ³n (mÃ­nimo 10 caracteres) |

### Respuestas
- 200 OK â DataItemResponse[EventoRidaResponse]
- 422 Unprocessable Entity â HTTPValidationError (detalle con errores de validaciÃ³n)

### Notas
- El motivo debe tener al menos 10 caracteres (minLength: 10).
- No existen bloqueos documentados en OpenAPI v2 para formularios/familias/integrantes/necesidades; cualquier restricciÃ³n adicional es de negocio del backend y se devolverÃ¡ en el campo detail con cÃ³digo 422/409 segÃºn corresponda.

---
## Ã°Å¸âÂ Motor de BÃºsqueda Potente de Personas

El endpoint mÃÂ¡s potente para buscar personas (integrantes) en todo el sistema RIDA.

### Endpoint

```http
GET /api/v2/rida/empadronamiento/personas/buscar
```

### ParÃ¡metros de BÃÂºsqueda

| ParÃÂ¡metro | Tipo | DescripciÃ³n | Ejemplo |
|-----------|------|-------------|---------|
| `busqueda` | string | BÃÂºsqueda libre (nombre, apellido, documento) | `?busqueda=Juan` |
| `nombre` | string | Filtrar por nombre | `?nombre=Juan` |
| `apellido` | string | Filtrar por apellido | `?apellido=Perez` |
| `numero_documento` | string | NÃÂºmero exacto de documento | `?numero_documento=12345678` |
| `tipo_documento` | string | CARNET o CERTIFICADO | `?tipo_documento=CARNET` |
| `fecha_nacimiento` | string | Fecha exacta (YYYY-MM-DD) | `?fecha_nacimiento=1990-01-15` |
| `sexo` | string | M o F | `?sexo=M` |
| `id_departamento` | int | Filtrar por departamento | `?id_departamento=7` |
| `id_municipio` | int | Filtrar por municipio | `?id_municipio=70101` |
| `id_parentesco` | int | Filtrar por parentesco | `?id_parentesco=1` |
| `es_jefe` | bool | Jefe de familia | `?es_jefe=true` |
| `skip` | int | Offset para paginaciÃÂ³n | `?skip=0` |
| `limit` | int | LÃÂ­mite de resultados (1-200) | `?limit=50` |
| `todos` | bool | Devolver todos sin paginar | `?todos=true` |

### Ejemplos de Uso

#### 1. BÃÂºsqueda por nombre

```bash
curl "http://localhost:8000/api/v2/rida/empadronamiento/personas/buscar?nombre=Juan&limit=10" \
  -H "Authorization: Bearer {token}"
```

#### 2. BÃÂºsqueda por documento

```bash
curl "http://localhost:8000/api/v2/rida/empadronamiento/personas/buscar?numero_documento=12345678" \
  -H "Authorization: Bearer {token}"
```

#### 3. BÃÂºsqueda geogrÃÂ¡fica (municipio)

```bash
curl "http://localhost:8000/api/v2/rida/empadronamiento/personas/buscar?id_municipio=70101&limit=50" \
  -H "Authorization: Bearer {token}"
```

#### 4. BÃÂºsqueda combinada

```bash
curl "http://localhost:8000/api/v2/rida/empadronamiento/personas/buscar?apellido=Perez&sexo=M&es_jefe=true" \
  -H "Authorization: Bearer {token}"
```

### Respuesta

```json
{
  "success": true,
  "message": "BÃÂºsqueda completada correctamente",
  "data": [
    {
      "id_integrante": 8,
      "nombre": "Horacio",
      "apellido": "Perez",
      "fecha_nacimiento": "1965-02-15",
      "sexo": "M",
      "numero_documento": "12735123",
      "tipo_documento": "CARNET",
      "es_jefe": true,
      "parentesco_nombre": "Jefe/a de hogar",
      "localidad_nombre": "Zona Los Pinos",
      "municipio_nombre": "Santa Cruz de la Sierra",
      "departamento_nombre": "Santa Cruz"
    }
  ],
  "total": 1
}
```

---

## Ã°Å¸ââ RIDA > Sync (Offline-First)

SincronizaciÃÂ³n de datos para dispositivos mÃÂ³viles sin conexiÃÂ³n.

| Endpoint | MÃÂ©todo | DescripciÃ³n |
|----------|--------|-------------|
| `/empadronamiento/sync` | POST | Sincronizar formulario + familias + integrantes + ubicaciones |
| `/necesidades/sync` | POST | Sincronizar necesidades (batch offline) |

### CaracterÃÂ­sticas

- **Idempotente:** Usa `id_*_off` para UPSERT
- **Resuelve vÃÂ­nculos:** `id_familia_off` Ã¢â â `id_familia` del servidor
- **No falla completo:** Errores individuales en `errores[]`
- **Devuelve mapeos:** `off Ã¢â â server` para reenlace en dispositivo

### Ã°Å¸â â Identidad offline (`id_*_off`)

Mismo concepto que el `id_local` de EDAN (ver `SINCRONIZACION.md`): es la
**identidad estable del registro entre dispositivos** y se genera en el cliente.

| Registro RIDA | Campo offline | Equivalente EDAN |
|---|---|---|
| Familia | `id_familia_off` | `edan.edan_localidades.id_local` |
| Integrante | `id_integrante_off` | `edan.edan.id_local` |
| UbicaciÃ³n | `id_ubicacion_off` | Ã¢â¬â |
| Necesidad | `id_necesidad_off` | Ã¢â¬â |

Reglas:

- **Formato:** UUID v4 plano de 36 caracteres (cabe en `VARCHAR(64)`), idÃÂ©ntico al
  `id_local` de EDAN. Helper en `src/utils/offlineId.ts`
  (`generarIdOffline`, `esIdOfflineValido`, `resolverIdOffline`).
- **Se genera tambiÃÂ©n en altas online:** la web genera el id offline al crear, aunque
  la creaciÃÂ³n sea en lÃÂ­nea, para que el registro pueda adoptarse despuÃÂ©s desde el
  dispositivo que captura sin conexiÃÂ³n (equivalente al escenario "Web Ã¢â â App" de
  `SINCRONIZACION.md`).
- **Se genera una vez y no cambia:** los reintentos y la cola offline reutilizan el
  mismo id (`payload.idXxxOff ?? generarIdOffline()`), de modo que el push nunca
  duplica.
- **Dedupe por id offline:** el `sync` hace UPSERT por `id_*_off`; los ids del servidor
  (`id_familia`, `id_integrante`, ...) son referencias internas y nunca se usan como
  clave de comparaciÃÂ³n.
- **Formulario raÃÂ­z sin id offline:** el formulario se crea siempre online desde la web
  y se ancla a `id_edan_localidad`; la cadena offline arranca en la familia.

Campos requeridos por el esquema en los POST de alta: `id_familia_off`
(`POST /formularios/{id}/familias`), `id_integrante_off`
(`POST /familias/{id}/integrantes`), `id_ubicacion_off`
(`POST /familias/{id}/ubicaciones`) e `id_necesidad_off` (opcional) en
`POST /necesidades/...`.

---

## Ã°Å¸âÅ  Consolidados por Evento y Formulario

Todos los endpoints de lista incluyen consolidados automÃÂ¡ticos:

### En Eventos (Padre)

```json
{
  "id_evento_rida": 1,
  "n_familias": 45,
  "n_integrantes": 180,
  "n_necesidades": 23,
  "num_localidades": 3
}
```

### En Localidades (Hijos)

```json
{
  "id_formulario": 32,
  "localidad": "Comunidad San Miguel",
  "n_familias": 15,
  "n_integrantes": 60,
  "n_necesidades": 8,
  "estado_codigo": "EN_PROCESO"
}
```

### En Formularios (GET individual)

```json
{
  "id_formulario": 32,
  "n_familias": 15,
  "n_integrantes": 60,
  "n_necesidades": 8,
  "familias": [...]
}
```

---

## Ã°Å¸âÂ Roles y Permisos

### Roles para GestiÃÂ³n de Eventos

| Rol | ID | Habilitar | Cerrar | Anular |
|-----|----|-----------|--------|--------|
| Super Admin | 1 | Ã¢Åâ¦ | Ã¢Åâ¦ | Ã¢Åâ¦ |
| Admin | 2 | Ã¢Åâ¦ | Ã¢Åâ¦ | Ã¢Åâ¦ |
| DGR GobernaciÃÂ³n | 5 | Ã¢Åâ¦ | Ã¢Åâ¦ | Ã¢Åâ¦ |
| VIDECI Departamental | 9 | Ã¢Åâ¦ | Ã¢Åâ¦ | Ã¢Åâ¦ |

### Roles para Escritura (Empadronamiento)

| Rol | ID | Crear/Editar |
|-----|----|--------------|
| Super Admin | 1 | Ã¢Åâ¦ |
| Admin | 2 | Ã¢Åâ¦ |
| UGR Municipio | 6 | Ã¢Åâ¦ |
| Responsable Local | 7 | Ã¢Åâ¦ |

---

## Ã°Å¸âÂ Ejemplos de Uso Completo

### 1. Habilitar Evento RIDA

```bash
# Habilitar desde EDAN aprobado (estado 3 o 5)
curl -X POST "http://localhost:8000/api/v2/rida/evento/79/habilitar" \
  -H "Authorization: Bearer {token}"

# Respuesta:
{
  "success": true,
  "message": "Evento RIDA habilitado correctamente",
  "data": {
    "id_evento_rida": 1,
    "id_edan": 79,
    "estado": {"nombre": "HABILITADO"},
    "num_localidades": 3,
    "localidades": [
      {"localidad": "Comunidad San Miguel", "id_formulario": 32},
      {"localidad": "Barrio Nueva JerusalÃÂ©n", "id_formulario": 33},
      {"localidad": "Zona Los Pinos", "id_formulario": 34}
    ]
  }
}
```

### 2. Anular Evento por Error

```bash
# Anular evento habilitado por error (debe estar vacÃÂ­o)
curl -X POST "http://localhost:8000/api/v2/rida/evento/1/anular?motivo=Se%20habilitÃÂ³%20el%20EDAN%20incorrecto%20por%20error%20de%20digitaciÃÂ³n" \
  -H "Authorization: Bearer {token}"

# Respuesta exitosa:
{
  "success": true,
  "message": "Evento RIDA anulado correctamente",
  "data": {
    "id_evento_rida": 1,
    "anulado": true,
    "id_usuario_anulo": 2,
    "fecha_anulacion": "2026-09-30T15:30:00",
    "motivo_anulacion": "Se habilitÃÂ³ el EDAN incorrecto por error de digitaciÃÂ³n"
  }
}

# Error si hay datos:
{
  "detail": "No se puede anular: el evento tiene formularios de empadronamiento asociados. "
            "Primero elimine todos los formularios y sus datos (familias, integrantes, necesidades)."
}
```

### 3. Buscar Personas

```bash
# BÃÂºsqueda por apellido y departamento
curl "http://localhost:8000/api/v2/rida/empadronamiento/personas/buscar?apellido=Perez&id_departamento=7&limit=20" \
  -H "Authorization: Bearer {token}"

# BÃÂºsqueda por documento (evitar duplicados antes de crear)
curl "http://localhost:8000/api/v2/rida/empadronamiento/personas/buscar?numero_documento=12345678&tipo_documento=CARNET" \
  -H "Authorization: Bearer {token}"
```

### 4. Crear Integrante (con validaciÃ³n de duplicados)

```bash
# Crear integrante nuevo
curl -X POST "http://localhost:8000/api/v2/rida/empadronamiento/familias/6/integrantes" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "MarÃÂ­a",
    "apellido": "Gonzalez",
    "fecha_nacimiento": "1995-05-20",
    "sexo": "F",
    "numero_documento": "9876543",
    "tipo_documento": "CARNET",
    "id_parentesco": 2
  }'

# Error si ya existe:
{
  "detail": "Ya existe una persona registrada con CARNET 9876543, nombre MarÃÂ­a Gonzalez, fecha nacimiento 1995-05-20"
}
```

### 5. Listar Eventos con Filtros

```bash
# Listar eventos de un departamento
curl "http://localhost:8000/api/v2/rida/eventos?id_departamento=7&limit=10" \
  -H "Authorization: Bearer {token}"

# Listar TODOS los eventos (sin paginar)
curl "http://localhost:8000/api/v2/rida/eventos?todos=true" \
  -H "Authorization: Bearer {token}"
```

---

## Ã°Å¸ââ Swagger / OpenAPI

**DocumentaciÃÂ³n Interactiva:** http://localhost:8000/docs/v2

**Tags Disponibles:**
- Empadronamiento + CatÃÂ¡logos
- RIDA > Padres
- RIDA > Hijos
- RIDA > BÃÂºsqueda
- RIDA > Sync
- Repositorio > Documentos

---

## Ã°Å¸âÅ Resumen de Cambios v2.25.0

| Feature | DescripciÃ³n |
|---------|-------------|
| Ã¢Åâ¦ **Anular Evento** | endpoint `POST /evento/{id}/anular` para deshacer habilitaciÃÂ³n por error |
| Ã¢Åâ¦ **ValidaciÃÂ³n VacÃÂ­o** | No permite anular si hay familias/integrantes/necesidades |
| Ã¢Åâ¦ **Tipo Documento** | Campos `numero_documento` y `tipo_documento` (CARNET/CERTIFICADO) |
| Ã¢Åâ¦ **Control Duplicados** | ÃÂndice ÃÂºnico por tipo_documento + numero + nombre + fecha |
| Ã¢Åâ¦ **BÃÂºsqueda Potente** | `GET /empadronamiento/personas/buscar` con 12 filtros |
| Ã¢Åâ¦ **Consolidados** | `n_familias`, `n_integrantes`, `n_necesidades` en todos los GET |
| Ã¢Åâ¦ **PaginaciÃÂ³n** | `skip`, `limit`, `todos=true` en todas las listas |
| Ã¢Åâ¦ **CatÃÂ¡logos** | Todos juntos en "Empadronamiento + CatÃÂ¡logos", sin paginaciÃÂ³n |

---

**Fin de la documentaciÃÂ³n**
