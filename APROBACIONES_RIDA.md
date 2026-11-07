# SINAGERSAT — Máquina de Aprobaciones de Solicitudes de ayuda (RIDA)

Documento de referencia de la **máquina de estados de aprobaciones** de las
solicitudes de ayuda del RIDA: qué campos tendría la tabla, qué significa cada
estado y cómo debe actualizarla el servidor automáticamente, sin que el frontend
tenga que calcular nada.

> **ESTADO: especificación para backend — NO implementada aún.**
> Este documento describe el comportamiento **objetivo**, no el actual. Hoy solo
> existen 5 booleanos en la cabecera de la solicitud y un `PUT` sin reglas de
> cadena (ver §9). Mientras el backend no lo entregue, el frontend degrada a
> esos booleanos (§8).
>
> La máquina de aprobaciones del **EDAN** sí está implementada y es la
> referencia de diseño: [`APROBACIONES_EDAN.md`](./APROBACIONES_EDAN.md).

> **⚠️ ACTUALIZACIÓN v2.59.0 (contrato en vivo, `openapi.json`).** Los
> **códigos de nivel cambiaron** y la secuencia pasó a ser **estricta**. Todo lo
> que sigue (§1–§5, §8) describe el contrato **anterior**
> (`ugr/alcalde/dgr/videcid/direccion`, cadena no estricta) y se conserva como
> histórico. El contrato vigente es:
>
> - **Niveles:** `enviado → validacion → aprobado → despacho → entregado`
>   (etapas semánticas, ya no nombres de rol). `label`, `roles`, `alcance` y
>   `nom_roles` los publica el backend en `cat-cadena-aprobacion`; el frontend
>   **no** los replica (los carga con `setCatalogoNiveles`).
> - **Secuencia estricta:** sólo se aprueba el **primer nivel no aprobado**, y
>   la solicitud debe estar en la etapa que ese nivel exige (`enviado`/
>   `validacion`/`aprobado` en `EN_APROBACION`; `despacho` en `AUTORIZADA`;
>   `entregado` en `DESPACHADA`). Aprobar acopla motor y etapa:
>   `aprobado`→`APROBADA`, `despacho`→`DESPACHADA`, `entregado`→`ENTREGADA`.
> - **Permisos del servidor:** cada nivel trae `puede_aprobar`, `puede_devolver`
>   y `es_mio`; la máquina incluye `etapa` y `mi_nivel`. El frontend usa esos
>   flags y **no** deduce el turno de `estado_global`.
> - La modalidad **Ayuda Humanitaria** no se configura aquí: usa su propio motor
>   de 7 niveles.
>
> Impacto en el frontend: `src/types/solicitud.ts`, `src/utils/solicitudes.ts`
> (semilla + catálogo vivo + reglas), `src/stores/solicitudes.ts` y las vistas
> `BandejaRidaBase.vue` / `SolicitudesView.vue` / `SolicitudDetalleView.vue`.

---

## 1. Concepto general

La aprobación de una solicitud de ayuda es una **cadena de niveles con orden
de aprobación, pero NO estricta**. La cadena **canónica por defecto tiene 5
niveles**, en este orden:

```
ugr → alcalde → dgr → videcid → direccion
1      2        3      4          5
```

> **Regla de negocio: se pueden saltar niveles.** Un nivel posterior puede
> aprobar **aunque el anterior no haya aprobado todavía** (p. ej. el `dgr`
> aprueba sin que lo haya hecho el `alcalde`). El orden de la cadena no bloquea
> nada: sirve para **ordenar la pantalla** y para leer el `estado_global`
> (§4, regla 3), no para habilitar aprobaciones.
>
> Lo que sí exige orden es **devolver** (regla 2): sólo se puede devolver un
> nivel cuyo anterior esté ya `aprobado`, es decir, sólo se devuelve algo que
> efectivamente se aprobó.

Pero **la cadena es configurable** (§2.1): según la modalidad de ayuda de la
solicitud puede ser más corta — p. ej. `ugr → alcalde → dgr` (3 niveles) — y
llegar a producción definida una sola vez, sin cambiar con el tiempo.

> **Regla de diseño.** La cadena activa siempre es un **subconjunto ordenado de
> los 5 niveles canónicos**: no se inventan niveles nuevos ni se reordena fuera
> de ese orden semántico. Así el frontend puede seguir derivando el estado desde
> los 5 booleanos de la cabecera aunque solo active 3 (§8).

> **Requerimiento de negocio (literal del cliente).**
> *"Necesito que mi motor de aprobaciones sea dinámico, puede que haya sectores
> o departamentos que requieran solo 3 niveles de aprobación pero inicialmente
> manejemos los 5 niveles propuestos."*
>
> Cómo se cubre con este diseño:
>
> | Pedazo del requerimiento | Dónde queda |
> |---|---|
> | *"…inicialmente manejemos los 5 niveles propuestos"* | La semilla de §2.1 (`id_modalidad IS NULL`) y la constante del frontend: producción arranca con los 5. |
> | *"motor … dinámico"* | `resolver_cadena()` de §2.1: cada solicitud resuelve su propia cadena al leerse. |
> | *"sectores o departamentos que requieran solo 3 niveles"* | Ejemplo de 3 niveles de §2.1 y el flujo de §5. |
> | **Pendiente:** la llave por la que se acorta | Hoy es `id_modalidad`. Si *sector* o *departamento* debe acortar la cadena **de forma independiente** de la modalidad, hay que añadir esas columnas a `rida.aprobacion_cadena` y ampliar la resolución — ver §9.7. |
>
> **Sin cambios de código en el frontend** para pasar de 5 a 3: la cadena ya no
> es una constante, sólo hay que cambiar filas de la tabla (§8).

Cada eslabón activo es una fila en `rida.aprobaciones_solicitud`. El servidor
aplica las reglas (quién puede aprobar/devolver, qué estado sigue, cuál es el
estado global) **automáticamente** en cada `PUT`; el frontend solo envía
"apruebo" (`aprobado: true`) o "devuelvo" (`aprobado: false` + motivo).

### Dos cosas distintas que no se confunden

| | `rida.solicitud.etapa` | esta máquina |
|---|---|---|
| Qué es | Ciclo de vida del expediente (17 etapas de `cat-etapas`) | Cadena de visaciones |
| Quién la mueve | `POST /rida/solicitudes/{id}/{accion}` (`ACCIONES`) | `PUT /rida/solicitudes/{id}/aprobacion/{nivel}` |
| Estados | `BORRADOR`…`CERRADA` | `pendiente`…`espera_correccion` |

La máquina **solo tiene sentido mientras la solicitud esté en `EN_APROBACION`**
(el grupo `REVISION_NAC` de `GRUPOS_PROCESO`). Al entrar se crean **las filas de
la cadena activa de su modalidad**; al salir (`APROBADA` o `RECHAZADA`) dejan de
poder modificarse.

> Analogía: `etapa` ≡ `edan.estado_edan`; esta máquina ≡ `edan.aprobaciones_edan`.

---

## 2. Tabla `rida.aprobaciones_solicitud`

```sql
CREATE TABLE rida.aprobaciones_solicitud (
    id_aprobacion  BIGSERIAL PRIMARY KEY,
    id_solicitud   BIGINT      NOT NULL REFERENCES rida.solicitud (id_solicitud) ON DELETE CASCADE,
    nivel          VARCHAR(20) NOT NULL
                   CHECK (nivel IN ('ugr','alcalde','dgr','videcid','direccion')),
    estado         VARCHAR(20) NOT NULL DEFAULT 'pendiente'
                   CHECK (estado IN ('pendiente','aprobado','observado','espera_correccion')),
    observacion    TEXT,
    por            INTEGER     REFERENCES usuarios.usuario (id_usuario),
    fecha          TIMESTAMP   DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (id_solicitud, nivel)
);
```

| Campo | Tipo | ¿Cómo se llena? | Descripción |
|---|---|---|---|
| `id_aprobacion` | `BIGSERIAL` | Automático | ID del registro (1 por nivel por solicitud). |
| `id_solicitud` | `BIGINT` FK | Automático | Solicitud a la que pertenece la cadena. `ON DELETE CASCADE`: al borrar la solicitud se borran sus 5 aprobaciones. |
| `nivel` | `VARCHAR(20)` | Automático (backfill) | El eslabón: `ugr`, `alcalde`, `dgr`, `videcid` o `direccion`. Es el **identificador** que ve la API. |
| `estado` | `VARCHAR(20)` | **Solo el servidor** | Uno de los 4 estados (§3). |
| `observacion` | `TEXT` | Servidor al **devolver** | Motivo de la devolución. **Solo vive en la fila del nivel `observado`** (quien debe corregir lo lee). Se limpia cuando ese nivel vuelve a aprobar. |
| `por` | `INTEGER` FK usuario | Servidor (token JWT) | `id_usuario` que hizo la **última acción** en ese nivel. |
| `fecha` | `TIMESTAMP` | Servidor | Cuándo se hizo la última acción. `CURRENT_TIMESTAMP` en cada UPDATE. |

> **Sin columna `ordinal`.** El orden de la cadena lo define el código
> (constante `NIVELES_APROBACION`), no la BD. (En EDAN sí existió `ordinal` y
> se eliminó en v2.17.2; aquí nunca se crea.)

### 2.1 Cadena configurable — tabla `rida.aprobacion_cadena`

Define **qué niveles participan y en qué orden** para cada modalidad de ayuda.
Es la pieza que hace dinámico el motor.

```sql
CREATE TABLE rida.aprobacion_cadena (
    id_cadena       BIGSERIAL PRIMARY KEY,
    id_modalidad    INTEGER NULL REFERENCES rida.cat_modalidad (id_modalidad) ON DELETE CASCADE,
    nivel           VARCHAR(20) NOT NULL
                    CHECK (nivel IN ('ugr','alcalde','dgr','videcid','direccion')),
    orden           SMALLINT NOT NULL,
    activo          BOOLEAN   NOT NULL DEFAULT TRUE,
    UNIQUE (id_modalidad, nivel)
);
```

| Campo | Descripción |
|---|---|
| `id_modalidad` | Modalidad de ayuda a la que aplica. **`NULL` = cadena por defecto**, la que se usa cuando la modalidad no tiene filas propias. |
| `nivel` | Uno de los 5 códigos canónicos. No se admiten niveles nuevos (ver regla de diseño de §1). |
| `orden` | Posición dentro de la cadena (1 = primer nivel). Debe ser coherente con el orden semántico canónico. |
| `activo` | Permite **desactivar sin borrar** una fila; las inactivas se ignoran al resolver la cadena. |

**Semilla (lo que va a producción):**

| `id_modalidad` | `nivel` | `orden` | `activo` |
|---|---|---|---|
| NULL | `ugr` | 1 | TRUE |
| NULL | `alcalde` | 2 | TRUE |
| NULL | `dgr` | 3 | TRUE |
| NULL | `videcid` | 4 | TRUE |
| NULL | `direccion` | 5 | TRUE |

Ejemplo de una modalidad de **3 niveles** (los otros 2 no se insertan, o se
insertan con `activo = FALSE`):

| `id_modalidad` | `nivel` | `orden` | `activo` |
|---|---|---|---|
| 4 (p. ej. "Nutrición") | `ugr` | 1 | TRUE |
| 4 | `alcalde` | 2 | TRUE |
| 4 | `dgr` | 3 | TRUE |

**Algoritmo de resolución** (`resolver_cadena(id_modalidad)`):

1. Buscar filas `activo = TRUE` con `id_modalidad = <la de la solicitud>`.
2. Si no hay ninguna, usar las de `id_modalidad IS NULL` (por defecto).
3. Ordenar por `orden`. Ese es **la cadena** de esa solicitud.

**Edición:** se gestiona desde la pantalla de catálogos
(`src/admin/catalogConfigs.ts` → `CatalogosAdminView`), igual que las
categorías y artículos de ayuda. Como la configuración se define una vez antes
de producción, no se prevé historial de cambios ni congelación por solicitud.

### Ejemplo de filas (DGR devolvió a Alcalde)

| `id_aprobacion` | `id_solicitud` | `nivel` | `estado` | `observacion` | `por` | `fecha` |
|---|---|---|---|---|---|---|
| 1 | 142 | `ugr` | `aprobado` | NULL | 6 | 2026-10-02 09:15:00 |
| 2 | 142 | `alcalde` | `observado` | *"Falta la carta de solicitud firmada"* | 11 | 2026-10-02 11:40:00 |
| 3 | 142 | `dgr` | `espera_correccion` | NULL | 11 | 2026-10-02 11:40:00 |
| 4 | 142 | `videcid` | `pendiente` | NULL | NULL | NULL |
| 5 | 142 | `direccion` | `pendiente` | NULL | NULL | NULL |

---

## 3. Estados posibles de cada nivel

| Estado | Significado |
|---|---|
| `pendiente` | No ha decidido todavía. **Puede decidir en cualquier momento**, aunque falten niveles anteriores (la cadena no es estricta, §1). |
| `aprobado` | El nivel aprobó (con quién/cuándo en `por`/`fecha`). |
| `observado` | Le devolvieron; **debe corregir**. El motivo está en `observacion`. |
| `espera_correccion` | Devolvió al anterior y **espera** que corrija su documento. |

> No existe estado "bloqueado": con una cadena no estricta, **todos los niveles
> no aprobados de la cadena son accionables a la vez**. Lo único que restringe
> quién decide es el rol + alcance (regla 4).

---

## 4. Cómo trabaja el servidor automáticamente

Antes de aplicar cualquier regla, el servidor resuelve la cadena de la solicitud
con `resolver_cadena(id_modalidad)` (§2.1). Todo lo que sigue se lee sobre
**esa cadena**, no sobre la constante de 5 niveles:

```python
CATALOGO_NIVELES  = ["ugr", "alcalde", "dgr", "videcid", "direccion"]   # orden semántico
cadena            = resolver_cadena(id_modalidad)                        # subconjunto ordenado
# p. ej. ["ugr","alcalde","dgr"] o ["ugr","alcalde","dgr","videcid","direccion"]
```

"El nivel anterior" significa **el anterior dentro de `cadena`**, no dentro del
catálogo completo. Si `cadena = [ugr, alcalde, dgr]`, el `dgr` es el último y
tras aprobar la cadena queda `aprobado`.

### Regla 1 — `aprobar(nivel)` (`aprobado: true`)

1. Verifica que la solicitud existe (si no → **404**).
2. Verifica que la solicitud esté en `EN_APROBACION` (si no → **409**).
3. Verifica que `nivel` pertenezca a la cadena de su modalidad (si no → **400**).
4. **No comprueba el orden:** no hace falta que el nivel anterior esté
   `aprobado` (§1, cadena no estricta). Cualquier nivel de la cadena que no
   esté aprobado puede aprobar en ese momento.
5. Marca el nivel como `aprobado`, limpia `observacion`, guarda `por` y `fecha`.
6. **Autocorrección del flujo:** si este nivel venía de `observado` (había sido
   devuelto), el nivel **siguiente que lo había devuelto** pasa de
   `espera_correccion` → `pendiente` (ya puede volver a decidir).
7. Si **la cadena activa queda completa**, la solicitud pasa a `APROBADA` (o al
   menos deja de estar "en espera"; ver §9.4). Que la aprobación se hiciera
   fuera de orden no altera esto: al final, todos los niveles deben quedar
   `aprobado`.

### Regla 2 — `devolver(nivel)` (`aprobado: false`)

1. No se puede devolver desde el **primer nivel de la cadena** (no hay anterior)
   → **400**.
2. Verifica que la solicitud esté en `EN_APROBACION` (si no → **409**).
3. Verifica que `nivel` pertenezca a la cadena y que su **anterior en la cadena**
   esté `aprobado` (si no → **400**). Aquí **sí** aplica el orden: sólo se puede
   devolver algo que efectivamente se aprobó. Si el anterior no llegó a aprobar
   (porque se saltaron niveles), no hay nada que devolver.
4. `observacion` es **obligatoria** (si viene vacía → **422**, mínimo 10
   caracteres: el frontend ya lo exige con `OBS_MIN`).
5. El **nivel anterior** pasa a `observado` (el motivo se guarda en su fila).
6. El **nivel actual** pasa a `espera_correccion`.

### Regla 3 — `estado_global` (derivado, sin tabla)

El servidor lo calcula en cada lectura y **no se almacena**, sobre la cadena
activa:

```
1. Si algún nivel de la cadena está 'observado' → observado_{nivel}   (primer observado)
2. Si no, el primer nivel NO-aprobado          → {estado}_{nivel}     (p. ej. pendiente_dgr)
3. Toda la cadena aprobada                     → aprobado
```

Ejemplos con la cadena canónica de 5: `pendiente_ugr`, `pendiente_dgr`,
`pendiente_direccion`, `observado_alcalde`, `aprobado`.
Con `cadena = [ugr, alcalde, dgr]` los valores posibles son solo
`pendiente_ugr`, `pendiente_alcalde`, `pendiente_dgr`, `observado_{ugr|alcalde}`,
`aprobado`.

> **`estado_global` es un resumen, no un turno.** Elige el *primer* nivel no
> aprobado sólo para mostrar un texto corto; **no** implica que sea el único que
> puede actuar: al ser una cadena no estricta, en ese mismo instante hay varios
> niveles `pendiente` y cualquiera de sus roles puede aprobar. El frontend no
> debe derivar "¿quién puede actuar?" de `estado_global`, sino de "¿estoy en la
> cadena y no estoy aprobado?" (§8).

### Regla 4 — autorización (rol + alcance)

A diferencia del EDAN, donde la autorización queda delegada en
`validar_scope_edan`, aquí se explicita porque **dos niveles comparten alcance
departamental** y eso es justamente el alcance del rol 5 (DGR).

| Nivel | Roles que pueden visarlo | Alcance exigido |
|---|---|---|
| `ugr` | 4 (UGR Sectores), 6 (UGR Municipio) | mismo `id_municipio` de la solicitud |
| `alcalde` | 8 (Alcalde) | mismo `id_municipio` |
| `dgr` | 5 (DGR Gobernación) | mismo `id_departamento` |
| `videcid` | 9 (VIDECI Departamental) | mismo `id_departamento` |
| `direccion` | 3 (VIDECI Regional) | nacional |

Además de las reglas 1 y 2, el servidor debe comprobar:

1. El `id_usuario` del token pertenece a alguno de los roles del **nivel pedido**.
2. El alcance de ese usuario cubre la solicitud (municipio / departamento).
3. Que `nivel` esté en la cadena activa (`cadena[i]`). **No** se comprueba que
   `cadena[i-1]` esté aprobado (§1, cadena no estricta).

> **Decisión de negocio registrada:** el rol 5 (DGR) **sí aprueba solicitudes de
> ayuda**, a diferencia del EDAN, donde se decidió que el DGR no visaba. La
> cadena RIDA lo incluye y por eso `dgr` ocupa el nivel 3.
>
> **Pendiente de resolver (§9):** el rol 4 tiene alcance *nacional* en el
> frontend (`getAlcance(4) === 'nacional'`), por lo que no envía `id_municipio`,
> mientras que el nivel `ugr` exige municipio.

---

## 5. Flujo de ejemplo (el caso típico: DGR devuelve)

Las tablas siguientes respetan el orden de la cadena, pero **es una opción, no
una exigencia** (§1): los pasos 1 y 2 podrían venir invertidos y cualquier
respuesta sería igual de válida. La única obligación del orden es la 3ª columna
del ejemplo: `devolver` sólo puede apuntar a un nivel ya `aprobado`.

| Paso | Acción | Resultado en BD |
|---|---|---|
| 0 | `POST /{id}/iniciar-aprobacion` (etapa `VALIDADA`) | 5 filas `pendiente`, etapa `EN_APROBACION`, global `pendiente_ugr` |
| 1 | `PUT ugr {"aprobado":true}` | `ugr=aprobado`, global `pendiente_alcalde` |
| 2 | `PUT alcalde {"aprobado":true}` | `alcalde=aprobado`, global `pendiente_dgr` |
| 3 | `PUT dgr {"aprobado":false,"observacion":"Falta la carta firmada"}` | `alcalde=observado` (+motivo), `dgr=espera_correccion`, global `observado_alcalde` |
| 4 | `PUT alcalde {"aprobado":true}` (corrige y reaprueba) | `alcalde=aprobado`, `dgr=pendiente` (vuelve a decidir), global `pendiente_dgr` |
| 5 | `PUT dgr {"aprobado":true}` | `dgr=aprobado`, global `pendiente_videcid` |
| 6 | `PUT videcid {"aprobado":true}` | `videcid=aprobado`, global `pendiente_direccion` |
| 7 | `PUT direccion {"aprobado":true}` | los 5 `aprobado`, global `aprobado` |

### Ejemplo con cadena de 3 niveles

Modalidad 4 con cadena `resolver_cadena(4) = [ugr, alcalde, dgr]` (no hay filas
de `videcid` ni `direccion` para esa modalidad):

| Paso | Acción | Resultado en BD |
|---|---|---|
| 0 | `POST /{id}/iniciar-aprobacion` | 3 filas `pendiente`, etapa `EN_APROBACION`, global `pendiente_ugr` |
| 1 | `PUT ugr {"aprobado":true}` | `ugr=aprobado`, global `pendiente_alcalde` |
| 2 | `PUT alcalde {"aprobado":true}` | `alcalde=aprobado`, global `pendiente_dgr` |
| 3 | `PUT dgr {"aprobado":true}` | toda la cadena `aprobado`, global `aprobado` |

Un `PUT …/aprobacion/videcid` sobre esta solicitud devuelve **400**: el nivel no
pertenece a su cadena.

### Ejemplo con salto de niveles (cadena no estricta)

Misma solicitud, misma cadena de 5, pero el DGR y el VIDECI deciden antes que
el Alcalde. Todos los `PUT` devuelven **200**:

| Paso | Acción | Resultado en BD |
|---|---|---|
| 0 | `POST /{id}/iniciar-aprobacion` | 5 filas `pendiente`, global `pendiente_ugr` |
| 1 | `PUT dgr {"aprobado":true}` | `dgr=aprobado`, `ugr=alcalde=videcid=direccion=pendiente`, global `pendiente_ugr` |
| 2 | `PUT videcid {"aprobado":true}` | `videcid=aprobado`, global sigue `pendiente_ugr` |
| 3 | `PUT dgr {"aprobado":false, …}` | **400**: su anterior (`alcalde`) no está `aprobado`, no hay nada que devolver |
| 4 | `PUT alcalde {"aprobado":true}` | `alcalde=aprobado`, global `pendiente_ugr` |
| 5 | `PUT dgr {"aprobado":false,"observacion":"Falta la carta firmada"}` | **200**: `alcalde=observado`, `dgr=espera_correccion`, `videcid` **sigue `aprobado`**, global `observado_alcalde` |
| 6 | `PUT ugr {"aprobado":true}` | `ugr=aprobado`, global sigue `observado_alcalde` |
| 7 | `PUT alcalde {"aprobado":true}` | `alcalde=aprobado`, `dgr=pendiente`, global `pendiente_ugr`… |
| 8 | `PUT direccion {"aprobado":true}` | los 5 `aprobado`, global `aprobado` |

Fíjate en que una **devolución no revierte** lo que otros niveles aprobaron: al
devolver, `videcid` y `ugr` mantienen su estado. Sólo el nivel devuelto pasa a
`observado` y el que devolvió a `espera_correccion`.

---

## 6. API (v2)

Prefijo real: `https://api.climbat.net/api/v2/rida/solicitudes`.

### `GET /api/v2/rida/solicitudes/{id_solicitud}/aprobacion`

**Nuevo.** Devuelve SOLO la máquina de aprobaciones (la cabecera completa ya
viene de `GET /rida/solicitudes/{id}`). Incluye la **cadena resuelta**, para que
el detalle sea auto-suficiente.

```json
{
  "success": true,
  "message": "Aprobaciones de la solicitud obtenidas correctamente",
  "data": {
    "id_solicitud": 142,
    "id_modalidad": 1,
    "cadena": ["ugr", "alcalde", "dgr", "videcid", "direccion"],
    "estado_global": "pendiente_dgr",
    "aprobaciones": {
      "ugr":       { "estado": "aprobado",         "observacion": null, "por": 6,  "fecha": "2026-10-02T13:15:00" },
      "alcalde":   { "estado": "aprobado",         "observacion": null, "por": 11, "fecha": "2026-10-02T14:02:00" },
      "dgr":       { "estado": "pendiente",        "observacion": null, "por": null, "fecha": null },
      "videcid":   { "estado": "pendiente",        "observacion": null, "por": null, "fecha": null },
      "direccion": { "estado": "pendiente",        "observacion": null, "por": null, "fecha": null }
    }
  },
  "total": null
}
```

`aprobaciones` contiene **solo los niveles de `cadena`**; los demás no tienen
fila. Con una cadena de 3, la respuesta trae 3 entradas.

### `GET /api/v2/rida/solicitudes/cat-cadena-aprobacion` (catálogo de configuración)

Ruta real verificada contra el backend (`cat-cadena-aprobacion`; la documentación
previa usaba `GET /rida/aprobacion/cadena`, que **no existe**).

Devuelve todas las cadenas definidas. Se consume **una vez** y se cachea: sirve
para el listado (donde no hay `GET …/{id}/aprobacion` por fila) y para el
editor de catálogos.

```json
{
  "success": true,
  "message": "Cadenas de aprobación obtenidas correctamente",
  "data": {
    "niveles": [
      { "codigo": "ugr",       "label": "UGR",                "roles": [4, 6],      "alcance": "municipio",    "orden": 1 },
      { "codigo": "alcalde",   "label": "Alcalde",            "roles": [8],         "alcance": "municipio",    "orden": 2 },
      { "codigo": "dgr",       "label": "DGR Gobernación",    "roles": [5],         "alcance": "departamento", "orden": 3 },
      { "codigo": "videcid",   "label": "VIDECI Departamental","roles": [9],        "alcance": "departamento", "orden": 4 },
      { "codigo": "direccion", "label": "VIDECI Regional",    "roles": [3],         "alcance": "nacional",     "orden": 5 }
    ],
    "default": ["ugr", "alcalde", "dgr", "videcid", "direccion"],
    "por_modalidad": {
      "4": ["ugr", "alcalde", "dgr"]
    }
  },
  "total": null
}
```

- `niveles`: catálogo semilla (label, roles y alcance **vienen del backend**,
  para que el frontend no tenga que replicarlos).
- `default`: cadena usada cuando la modalidad no tiene entrada en
  `por_modalidad`.
- `por_modalidad`: solo las modalidades con cadena **distinta** del default.

### `PUT /api/v2/rida/solicitudes/{id_solicitud}/aprobacion/{nivel}`

`nivel` = uno de los códigos de `niveles` (en la semilla:
`ugr` | `alcalde` | `dgr` | `videcid` | `direccion`). Si no pertenece a la
cadena de la solicitud → **400**.

**Cuerpo canónico** (misma forma que el EDAN):

```json
// APROBAR
{ "aprobado": true }

// DEVOLVER (observacion obligatoria, ≥10 caracteres)
{ "aprobado": false, "observacion": "Falta la carta de solicitud firmada" }
```

**Cuerpo legado (obsoleto):** versiones anteriores del frontend enviaban
`{ "aprobar": true|false, "observaciones": "..." }`. El frontend ya envía el
canónico (`src/api/solicitudes.ts` → `aprobarNivel`); el legado se documenta
sólo por compatibilidad, por si quedan consumidores antiguos.

La respuesta reutiliza el `data` del GET (máquina completa + `estado_global`).

| Código | ¿Cuándo? |
|---|---|
| **400** | `nivel` fuera de la cadena de la modalidad; devolver desde el primer nivel; **devolver** cuando el nivel anterior no está `aprobado`. Aprobar **no** exige el orden (§1). |
| **401** | Sin token (auth `Bearer`). |
| **403** | Rol sin permiso para ese nivel, o alcance (municipio/departamento) fuera del del usuario. |
| **404** | `id_solicitud` no existe. |
| **409** | La solicitud no está en `EN_APROBACION` (etapa cerrada o ya `APROBADA`/`RECHAZADA`). |
| **422** | `aprobado:false` con `observacion` vacía o con menos de 10 caracteres. |

> No hay `DELETE` ni edición manual del estado: la única forma de cambiarlo es
> pasar por las reglas anteriores.

### Relación con los endpoints de etapa

| Endpoint | Efecto sobre esta máquina |
|---|---|
| `POST /{id}/iniciar-aprobacion` | Crea las filas de la cadena activa (§2.1) en `pendiente` y pone la solicitud en `EN_APROBACION`. |
| `POST /{id}/rechazar` | Cierra la solicitud (`RECHAZADA`); las filas quedan congeladas. |
| `POST /{id}/autorizar` | Solo tras `estado_global = "aprobado"`; avanza a `AUTORIZADA`. |
| `POST /{id}/observar`, `/corregir`, `/validar` | Operan **antes** de la cadena (validación departamental) y no tocan estas filas. |

### `GET /{id}/bitacora` — auditoría, no es la máquina

Existe hoy y devuelve el historial de pasos (`pasoOrden`, `pasoNombre`, `accion`,
`estadoResultante`, `observaciones`, `fecha`). Es **complementaria**: sirve para
pintar "quién aprobó y cuándo", pero **no** es la fuente de verdad de los estados.
La fuente de verdad es `rida.aprobaciones_solicitud`.

---

## 7. Migraciones

En el repo del backend, bajo `database/migrations/` (nombres por numerar según
el controlador de migraciones; ambos idempotentes):

| Fase | Migración | Qué hace |
|---|---|---|
| 1 | `…_aprobaciones_solicitud.sql` | Crea `rida.aprobacion_cadena` con la **semilla de 5 niveles** (`id_modalidad = NULL`), crea `rida.aprobaciones_solicitud` y hace **backfill**: una fila por nivel de la cadena por solicitud existente en `EN_APROBACION`/`APROBADA`/…, derivando `aprobado` desde los 5 booleanos de `rida.solicitud` y `fecha` desde las columnas de fecha. |
| 2 | `…_drop_aprob_solicitud.sql` | **Retira** los booleanos y sus fechas de `rida.solicitud`, dejando la tabla como fuente única. |

> La fase 1 debe respetar `resolver_cadena(id_modalidad)` al hacer el backfill:
> si ya existen modalidades con cadena corta, solo se crean esas filas. Si no,
> se usan los 5 niveles del default (que es el estado a producción).

> **Diferencia deliberada con el EDAN:** en `APROBACIONES_EDAN.md` los 4
> booleanos se eliminaron **en la misma migración** que creó la tabla. Aquí se
> hacen en **dos fases**, porque los 5 booleanos de RIDA se leen hoy en el
> detalle y en la bandeja (`GET /rida/solicitudes`). Hasta la fase 2, los
> booleanos se mantienen **derivados de solo lectura**: se recalculan en cada
> `PUT` de la máquina y **no** se aceptan en el cuerpo de `PUT /{id}`.

---

## 8. Notas para el frontend

- **Fuente de verdad en el detalle (implementado).** El detalle usa
  `GET …/{id}/aprobacion`, auto-suficiente (trae su `cadena`, su
  `estado_global` y el estado real por nivel, `observado`/
  `espera_correccion` incluidos). El `PUT` devuelve la misma máquina, así que
  aprobar/devolver no dispara otra petición. `estado_global` se pinta como
  etiqueta de resumen, **nunca** como "turno" (§4, regla 3).
- **La cadena no es una constante del frontend.** El catálogo semilla vive en
  `CATALOGO_NIVELES` / `CADENA_POR_DEFECTO` de `src/utils/solicitudes.ts`
  (`NIVELES_APROBACION` queda como alias deprecado), y es **fallback**, no la
  cadena. Toda función que recorra niveles (`estadoNiveles`, `esMiTurno`,
  `nivelDeRol`, `estadoGlobalAprobacion`) recibe la cadena como parámetro:

  | Origen | Cuándo usarlo |
  |---|---|
  | `data.cadena` de `GET …/{id}/aprobacion` | Detalle de una solicitud (auto-suficiente). |
  | `GET /rida/solicitudes/cat-cadena-aprobacion` cacheado | Bandeja, KPIs, cualquier lista de filas. |
  | `CADENA_POR_DEFECTO` (5 semilla) | Fallback si el backend aún no expone ninguno de los dos. |
- **Degradación si el GET falla (implementada).** Si `GET …/{id}/aprobacion`
  no responde, el detalle cae a los 5 booleanos de la cabecera y sigue
  funcionando. Funciona **también con cadenas cortas**, porque la cadena
  siempre es subconjunto de los 5 canónicos: se resuelve la cadena (o la
  semilla) y sobre ella:

  | Estado derivado | Condición con los 5 booleanos |
  |---|---|
  | `aprobado` | flag del nivel `=== true` |
  | `pendiente` | flag distinto de `true` (o no es un nivel del catálogo) |
  | `observado` / `espera_correccion` | **no derivables** → se pintan como `pendiente` |

  No hay estado `bloqueado`: la cadena no es estricta, así que **todos** los
  niveles no aprobados de la cadena se pintan `pendiente` y son accionables.
- **`observaciones` (cabecera) ≠ `observacion` (por nivel).** `s.observaciones`
  es el texto de observación de la solicitud en su etapa de validación;
  `observacion` es el motivo de devolución de un nivel concreto. No mezclarlos.
- Para "ver qué me toca aprobar": **"mi nivel está en la cadena y aún puede
  decidir"** (`pendiente` o `observado`), con `esMiTurno(s, idRol, cadena,
  reales?)`. En la bandeja (sin máquina por fila) se usa la **cadena derivada**
  que el backend manda en el listado (`Solicitud.aprobaciones`, ver más abajo);
  sólo si esa respuesta no llega se degrada a los flags. No usar
  `estado_global`.
- **La bandeja consume la cadena derivada, no los flags.** El listado no trae la
  máquina por fila, pero el backend ya incluye `Solicitud.aprobaciones` (array de
  `AprobacionNivelDerivada` con `nivel`/`estado`/`observacion`/`por`/`fecha`,
  fase 2, v2.45+). `estadoNiveles()` la indexa por nivel y `esMiTurno()` la usa
  con **prioridad** sobre los booleanos `aprob_*` de la cabecera; así la bandeja
  ya distingue `observado`/`espera_correccion`. Los flags quedan **sólo como
  fallback legado** mientras alguna respuesta no traiga `aprobaciones`.

---

## 9. Puntos sin confirmar con el backend

1. ~~**Comportamiento actual del `PUT …/aprobacion/{nivel}`.**~~ **Resuelto:** el
   backend implementó las reglas de §4 y las rutas/cuerpo de §6 tal cual este
   spec (rutas verificadas con el equipo). El frontend ya envía el cuerpo
   canónico `{aprobado, observacion}`.
2. **Alcance del rol 4 en `ugr`.** El nivel `ugr` exige municipio, pero
   `getAlcance(4) === 'nacional'` y el rol 4 no envía `id_municipio`. Definir si
   el 4 (UGR Sectores) puede visar cualquier municipio del país o si sale de la
   cadena.
3. **Qué registra `GET …/bitacora`.** ¿`pasoNombre`/`pasoOrden` corresponden a
   los 5 niveles de aprobación o a las acciones del flujo (`enviar`, `validar`,
   `iniciar-aprobacion`…)? De ello depende usarla como fuente de "quién aprobó".
4. **Transición de etapa al completar la cadena.** ¿Quién mueve la solicitud de
   `EN_APROBACION` a `APROBADA`: el **último `PUT`** de la cadena automáticamente,
   o un `POST /{id}/autorizar` posterior? Afecta al paso 7 de la regla 1.
5. **Nombres de las columnas booleanas actuales.** El contrato expuesto por la
   API es camelCase (`aprobUgr`, `aprobUgrFecha`, … `aprobDireccion`,
   `aprobDireccionFecha`); confirmar el nombre real en `rida.solicitud` antes de
   escribir el backfill.
6. **¿Los roles y el alcance también deben ser configurables?** Ahora mismo
   `rida.aprobacion_cadena` solo decide **qué niveles entran y en qué orden**;
   *quién* aprueba cada nivel (roles y alcance) sale del catálogo `niveles` de
   la API, que a su vez se respalda en el código. Si un departamento necesita
   que `videcid` lo firme otro rol, hay que añadir `roles`/`alcance` a la tabla
   de configuración y ampliar el editor.
7. **Granularidad de la configuración.** Se eligió `id_modalidad` porque es lo
   que toda solicitud tiene y es un valor único por fila. Llaves consideradas y
   descartadas / pendientes:

   | Llave | Estado | Motivo |
   |---|---|---|
   | `id_modalidad` | **Elegida** | Toda solicitud la tiene; unívoca por fila. |
   | `id_categoria_ayuda` | Descartada | Habría que resolverla desde las necesidades y una solicitud puede mezclar categorías: la resolución deja de ser unívoca. |
   | `id_departamento` / **sector** | **Pendiente (§1, requerimiento literal)** | El cliente pide que *"haya sectores o departamentos que requieran solo 3 niveles"*. Si esa acortación ha de ser **independiente** de la modalidad, `rida.aprobacion_cadena` necesita una columna más y `resolver_cadena` una precedencia fijada, p. ej.: (1) modalidad + departamento/sector → (2) modalidad → (3) departamento/sector → (4) `NULL` (default). Si en cambio *"sector/departamento"* sólo describía **quién aprueba** cada nivel (los `roles`/`alcance` de §2.1), no hace falta nada: eso ya es configurable por fila de `niveles`. |

   **Pregunta al backend/cliente:** ¿cuál de los dos sentidos aplica? De ello
   depende añadir columnas o no.
8. **Permiso `CREATE` en `RIDA` para el rol 8 (Alcalde).** El frontend trata al
   alcalde como rol de **gestión** (`ROLES_GESTION_SOLICITUDES = [6, 7, 8]` en
   `src/utils/solicitudes.ts`), por lo que le ofrece "Enviar a revisión"
   (`POST /rida/solicitudes/{id}/enviar`). El endpoint exige la acción `CREATE`
   sobre la aplicación `RIDA`, que el rol 8 **hoy no tiene**: responde **403**
   `Sin permiso: CREATE en RIDA`. Falta la fila
   `usuarios.permiso (id_rol = 8, id_aplicacion = RIDA, id_accion = CREATE)`
   (modelo en `DOCUMENTACION_SINB.md` §4.3). Se recomienda otorgarle al 8 el
   **mismo set RIDA que a los municipales 6/7** (`CREATE, READ, UPDATE,
   DELETE`), porque además de `enviar` debe poder `corregir` los borradores
   observados. Verificación: `GET /auth/mis-permisos` con la sesión del alcalde
   debe incluir `RIDA:CREATE`. No exige cambios de rol en el frontend: el 8 ya
   participa asimismo en el motor de aprobación como nivel `alcalde` (§4,
   regla 4).
