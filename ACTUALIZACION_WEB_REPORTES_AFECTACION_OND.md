# Actualización web — reportes de afectación OND y armado del PDF desde APIs

## 1. Alcance

Este documento indica cómo actualizar la web para consumir los datos del reporte de
afectación de la OND. **El backend NO genera PDF**: solo expone datos completos,
consistidos y auditables para que la web construya el PDF con su propio motor de
plantillas.

La fuente de verdad es la API pública v2 de OND. La web debe conservar el diseño,
los logos, las fuentes, la paginación y el armado visual del PDF; la API solo
provee los valores, la disponibilidad de cada dato y las alertas de calidad.

Fase actual de filtros OND:

- Sí quedan soportados en endpoints de afectación EDAN:
  `Departamento`, `Provincia`, `Municipio`, `Tipo de evento`, `Categoría`,
  `Procedencia`, `Rango de fechas`, `Aprobados/Todos` y `Agrupar por`.
- La búsqueda rápida (`q`) **no está implementada en esta fase**.

**No hacer en backend:**

- No agregar `reportlab`, `weasyprint`, `jinja` ni otra librería PDF.
- No guardar PDFs en `uploads/`.
- No hardcodear fechas del PDF (`01-OCT-26`, `19-NOV-26`, etc.) en la API.
- No sumar declaratorias multievento dos veces.
- No sumar láminas de familias de eventos como si fueran un único evento.

## 2. Base URL y autenticación

- Base: `http://<host>:8000`
- Prefijo: `/api/v2/ond`
- Autenticación: **ninguna** (endpoints públicos, sin JWT).
- Todas las respuestas usan el envelope estándar `SuccessResponse`:

```json
{
  "success": true,
  "message": "Datos de reporte OND generados",
  "data": { "...": "..." },
  "total": 3
}
```

La web debe leer `data`. El campo `total` del orquestador es la cantidad de módulos
devueltos en `data.modulos`; en listados/agrupaciones es la cantidad total de
agrupaciones antes de paginar.

## 3. Endpoints

| Método | Ruta | Uso en la web | Paginación |
|---|---|---|---|
| GET | `/api/v2/ond/catalogo/modulos-reporte` | Checks y orden de módulos del reporte | No (catálogo completo) |
| GET | `/api/v2/ond/catalogo/tipos-evento` | Combo canónico de `edan.tipo_evento` | No (catálogo completo) |
| GET | `/api/v2/ond/catalogo/categorias-evento` | Combo canónico de `edan.tipo_evento.categoria` | No (catálogo completo) |
| GET | `/api/v2/ond/afectacion/indicadores` | Tarjetas/KPIs nacionales | No (agregado) |
| GET | `/api/v2/ond/afectacion/por-departamento` | Tabla/agrupación por departamento | `limit`/`skip`/`todos` |
| GET | `/api/v2/ond/afectacion/por-provincia` | **Nuevo**: tabla/agrupación por provincia | `limit`/`skip`/`todos` |
| GET | `/api/v2/ond/afectacion/por-municipio` | Detalle por municipio | `limit`/`skip`/`todos` |
| GET | `/api/v2/ond/afectacion/por-evento` | Agrupación configurable con `agrupar_por` | `limit`/`skip`/`todos` |
| GET | `/api/v2/ond/afectacion/por-categoria` | Agrupación por categoría | `limit`/`skip`/`todos` |
| GET | `/api/v2/ond/reportes/afectacion` | **Orquestador**: dataset completo para armar el PDF | No (dataset completo) |

Ejemplos con los filtros UI:

```bash
BASE=http://127.0.0.1:8000/api/v2/ond

curl "$BASE/catalogo/categorias-evento"

curl "$BASE/afectacion/indicadores?id_departamento=7&id_provincia=701&id_municipio=70101&id_tipo_evento=5&categoria=Granizadas&desde=2026-01-01&hasta=2026-12-18&registros=aprobados"

curl "$BASE/afectacion/por-evento?agrupar_por=categoria&categoria=Granizadas&desde=2026-01-01&hasta=2026-12-18&registros=todos&todos=true"

curl "$BASE/afectacion/por-provincia?categoria=Granizadas&id_departamento=7&id_departamento=2&desde=2026-01-01&hasta=2026-12-18&registros=todos&todos=true"

curl "$BASE/reportes/afectacion?modulo=general&modulo=resumen_nacional&agrupar_por=categoria&categoria=Granizadas&id_provincia=701&desde=2026-01-01&hasta=2026-12-18&registros=todos"
```

## 4. Parámetros

### 4.1 Filtros repetibles

Los filtros múltiples se envían repitiendo el **mismo nombre** del parámetro:

```text
?id_departamento=2&id_departamento=7&id_tipo_evento=5&id_tipo_evento=7
```

Un valor simple también sigue funcionando:

```text
?id_departamento=2
```

| Parámetro | Tipo | Descripción |
|---|---|---|
| `id_departamento` | `int` repetido | Departamentos; `Todos` = omitirlo. |
| `id_provincia` | `int` repetido | Provincias; `Todas` = omitirlo. |
| `id_municipio` | `int` repetido | Municipios; `Todos` = omitirlo. |
| `id_tipo_evento` | `int` repetido | Tipos de evento del catálogo `edan.tipo_evento`. |
| `categoria` | `string` repetido | Categorías del catálogo `edan.tipo_evento.categoria`. |
| `procedencia` | `string` repetido | `sistema`, `excel_legacy`, `api_import`. |
| `id_edan` | `int` repetido | EDAN concretos. |
| `id_evento_rida` | `int` repetido | Eventos RIDA; afecta declaratorias asociadas. |
| `desde` | `YYYY-MM-DD` | Inicio del rango de fechas. |
| `hasta` | `YYYY-MM-DD` | Fin del rango de fechas, inclusivo en el día. |
| `registros` | `aprobados` / `todos` | Selector UI “Aprobados / Todos”. |
| `incluir_historico` | bool | Parámetro legacy; si no llega `registros`, se mantiene compatible. |
| `agrupar_por` | enum | Selector de agrupación: `tipo_evento`, `categoria`, `departamento`, `provincia`, `municipio`. |
| `limit`, `skip`, `todos` | int/bool | En endpoints de tabla/agrupación. |

Regla de `registros` / `incluir_historico`:

```text
registros=aprobados  -> incluir_historico=false
registros=todos      -> incluir_historico=true
registros omitido    -> se usa incluir_historico actual
```

En endpoints nuevos se recomienda enviar siempre `registros=aprobados` o
`registros=todos`, y dejar `incluir_historico` como compatibilidad.

Regla de “Aprobados”:

- Aprobados = EDAN con `edan.edan.id_estado IN (3, 5)`.
- Todos = incluye registros no consolidados, huérfanos, observados/rechazados y
  legados según el endpoint.
- Por eso, el mismo filtro `id_tipo_evento=5` con rango `2026-01-01` a
  `2026-12-18` da valores distintos según `Aprobados` o `Todos`.

Reglas de filtros:

- Los valores repetidos de un mismo parámetro se combinan con OR internamente.
- Los distintos filtros se combinan con AND.
- Si el usuario marca módulos por evento (por ejemplo `lluvias`) y además envía
  `id_tipo_evento`, se aplica la **intersección**. Si no intersectan, el módulo
  queda sin datos.
- Los IDs de evento son los del catálogo `edan.tipo_evento`, no códigos de texto.
- La búsqueda rápida `q` no forma parte de esta fase.

### 4.2 Fechas conservadas

Los endpoints de afectación EDAN mantienen el contrato de fechas:

- `desde`/`hasta` se aplican sobre `edan.edan_localidades.fecha_evento`.
- El rango es `fecha_evento >= desde` y `fecha_evento < hasta + 1 día`.
- Para `/reportes/afectacion`, un `periodo=modulo:YYYY-MM-DD:YYYY-MM-DD`
  **sobrescribe** `desde`/`hasta` solo para ese módulo.
- Los módulos sin `periodo` usan `desde`/`hasta` globales.
- Las declaratorias dentro del reporte siguen filtrando por
  `ond.v_declaratorias.fecha_promulgacion` con el mismo rango `desde`/`hasta`.
- No hay fechas por defecto en la API; la web manda el rango visible.

### 4.3 Períodos por módulo

La web debe enviar el período de cada lámina con el formato exacto:

```text
periodo=<codigo_modulo>:YYYY-MM-DD:YYYY-MM-DD
```

Ejemplo con dos láminas con fechas distintas:

```bash
curl "$BASE/reportes/afectacion?modulo=lluvias&modulo=incendios_forestales&periodo=lluvias:2026-01-01:2026-06-30&periodo=incendios_forestales:2026-06-01:2026-11-18"
```

- Un `periodo` malformado, con módulo desconocido o fecha inválida devuelve HTTP 422.
- **La API no define fechas por defecto**: la web es responsable de enviarlas.

## 5. Catálogos

### 5.1 Catálogo de módulos

`GET /catalogo/modulos-reporte` devuelve la lista completa y ordenada:

| `codigo` | `nombre` | `orden` | `tipo` | IDs de evento |
|---|---|---:|---|---|
| `general` | General | 1 | `metadatos` | — |
| `resumen_nacional` | Resumen nacional | 2 | `datos` | — |
| `lluvias` | Lluvias | 3 | `datos` | `17` |
| `nevadas_heladas_granizadas` | Nevadas / Heladas / Granizadas | 4 | `datos` | `12, 4, 5` |
| `sequias` | Sequías | 5 | `datos` | `6, 18, 24, 25` |
| `incendios_forestales` | Incendios forestales | 6 | `datos` | `7` |
| `vientos_fuertes` | Vientos fuertes | 7 | `datos` | `15` |
| `solo_resumen_evento` | Solo resumen de evento | 8 | `presentacion` | — |
| `solo_detalle_evento` | Solo detalle de evento | 9 | `presentacion` | — |

Notas:

- `incendios_forestales` usa **solo** `7`. No incluir `45` (incendios industriales)
  ni `46` (incendios estructurales).
- `nevadas_heladas_granizadas` son tres eventos del mismo evento categorial; el
  PDF debe mostrar las láminas que la plantilla defina, sin fusionar sus valores.
- Los módulos `presentacion` son variantes visuales; no traen indicadores propios.

### 5.2 Catálogos de evento y categoría

```text
GET /catalogo/tipos-evento
GET /catalogo/categorias-evento
```

Ambos son catálogos completos y sin paginación.

`categorias-evento` devuelve objetos como:

```json
{
  "nombre": "Granizadas",
  "tipos": 46,
  "localidades": 46
}
```

La web debe pintar:

- `Tipo de evento` usando `id_tipo_evento`/`nombre` de `/catalogo/tipos-evento`.
- `Categoría` usando `nombre` de `/catalogo/categorias-evento`.
- `id_provincia` usando el catálogo geográfico existente del sistema o
  `shared.provincia` (esta fase OND no inventa un combo geográfico propio).

## 6. Selector “Agrupar por”

Endpoints afectados:

```text
GET /afectacion/por-evento?agrupar_por=...
GET /reportes/afectacion?agrupar_por=...
```

Valores:

```text
tipo_evento
categoria
departamento
provincia
municipio
```

Comportamiento:

- `agrupar_por=tipo_evento` conserva el agrupamiento clásico por evento.
- `agrupar_por=categoria` agrupa automáticamente por `edan.tipo_evento.categoria`.
- `agrupar_por=departamento|provincia|municipio` agrupa por geografía.
- En `/afectacion/por-evento`, si `agrupar_por=tipo_evento` o `evento`, se
  conserva la forma legacy del endpoint (por ejemplo `id_tipo_evento` y
  `evento`).
- Si se elige otra agrupación, cada fila incluye `grupo`, `id`, `nombre` y el
  objeto geográfico o categorial correspondiente, además de los indicadores.

Ejemplos:

```bash
curl "$BASE/afectacion/por-evento?agrupar_por=categoria&categoria=Granizadas&desde=2026-01-01&hasta=2026-12-18&registros=aprobados"
curl "$BASE/afectacion/por-evento?agrupar_por=provincia&id_departamento=7&desde=2026-01-01&hasta=2026-12-18&registros=todos"
```

## 7. Nulos, ceros y disponibilidad

Cada indicador numérico tiene un campo hermano en `disponibilidad`:

| `disponibilidad[campo].estado` | Valor en el campo | Cómo pintarlo en la web/PDF |
|---|---|---|
| `reportado` | número > 0 | Número con formato normal |
| `cero_reportado` | `0` | **Mostrar `0`**, nunca `-` |
| `sin_registros` | `null` | Mostrar `-` |
| `no_disponible` | `null` | Mostrar `-` y, si la plantilla lo permite, nota breve |
| `parcial` | número | Mostrar número y aviso de cobertura parcial |

`disponibilidad[campo].razon` explica los estados `no_disponible` y `parcial`.

Campos sin fuente oficial, siempre `null` + `no_disponible`:

- `umee_efectivos`
- `focos_calor_referencia`
- `porcentaje_declaratorias`
- `superficie_incendios`

**Regla crítica:** `-` significa dato no reportado o no disponible; `0` significa
que el dato existe y es cero. No convertir `null` en `0`.

## 8. Contratos de endpoints de afectación EDAN

### 8.1 `GET /afectacion/indicadores`

Tarjetas nacionales. Conserva las claves existentes y agrega:

```json
{
  "departamentos_con_afectacion": 6,
  "provincias_afectadas": 13,
  "municipios": 15,
  "comunidades": 23,
  "familias_afectadas": 2045,
  "familias_damnificadas": 860
}
```

Valores observados para `categoria/evento=Granizadas`, rango `2026-01-01` a
`2026-12-18`:

- Con `registros=todos`: `municipios=15`, `comunidades=23`,
  `familias_afectadas=2045`, `familias_damnificadas=860`.
- Con `registros=aprobados`: `municipios=1`, `comunidades=3`,
  `familias_afectadas=117`, `familias_damnificadas=48`.

Si la web muestra los primeros valores con el radio “Aprobados” activo, el front
está enviando `registros=todos`, `incluir_historico=true`, o no está traduciendo
correctamente el radio a la query.

### 8.2 `GET /afectacion/por-departamento`

Mantiene la forma legacy del endpoint y agrega:

```json
{
  "id_departamento": 1,
  "departamento": {
    "id": 1,
    "codigo_ine": "01",
    "nombre": "Chuquisaca"
  },
  "provincias_afectadas": 1,
  "municipios": 1,
  "comunidades": 1
}
```

### 8.3 `GET /afectacion/por-provincia`

Endpoint nuevo. Devuelve filas con `grupo="provincia"`:

```json
{
  "grupo": "provincia",
  "id": 701,
  "nombre": "Andrés Ibáñez",
  "provincia": {
    "id": 701,
    "codigo_ine": "0701",
    "nombre": "Andrés Ibáñez"
  },
  "departamento": {
    "id": 7,
    "codigo_ine": "07",
    "nombre": "Santa Cruz"
  },
  "departamentos_con_afectacion": 1,
  "provincias_afectadas": 1,
  "municipios": 1,
  "comunidades": 7,
  "familias_afectadas": 152,
  "disponibilidad": {
    "provincias_afectadas": {"estado": "reportado"}
  }
}
```

### 8.4 `GET /afectacion/por-municipio`

Conserva la forma legacy y agrega `provincia` a cada fila:

```json
{
  "municipio": {
    "id": 70101,
    "codigo_ine": "070101",
    "nombre": "Santa Cruz de la Sierra"
  },
  "departamento": {
    "id": 7,
    "codigo_ine": "07",
    "nombre": "Santa Cruz"
  },
  "provincia": {
    "id": 701,
    "codigo_ine": "0701",
    "nombre": "Andrés Ibáñez"
  }
}
```

### 8.5 `GET /afectacion/por-evento`

Por defecto (`agrupar_por=tipo_evento`) mantiene su forma legacy y agrega
`provincias_afectadas`:

```json
{
  "id_tipo_evento": 5,
  "evento": {
    "id": 5,
    "nombre": "Granizadas"
  },
  "departamentos_con_afectacion": 6,
  "provincias_afectadas": 13,
  "municipios": 15,
  "comunidades": 23,
  "familias_afectadas": 2045
}
```

Con `agrupar_por=categoria`, cada fila es una categoría y expone:

```json
{
  "grupo": "categoria",
  "id": null,
  "nombre": "Granizadas",
  "categoria": "Granizadas",
  "provincias_afectadas": 13,
  "municipios": 15,
  "comunidades": 23
}
```

### 8.6 `GET /afectacion/por-categoria`

Ahora recibe todos los filtros UI de afectación, incluyendo `id_provincia` y
`registros`. Mantiene `disponibilidad`.

## 9. Contrato del orquestador

`data` contiene:

```text
meta
  titulo
  fecha_corte
  fuente
  filtros_aplicados
  periodos
  agrupar_por
  agrupacion_principal
  modulos[]            # estado de cada módulo: seleccionado, tiene_datos, periodo
catalogos
  modulos
  tipo_evento
  categorias_evento
  declaratorias
general
  titulo, fecha_corte, fuente, filtros_aplicados, agrupar_por
resumen_nacional        # indicadores + disponibilidad
por_evento              # agrupación por id_tipo_evento (todos)
por_categoria           # agrupación por categoria (todos)
por_provincia           # agrupación por provincia (todos)
agrupacion_principal    # agrupación elegida por meta.agrupar_por
modulos[codigo]
  codigo, nombre, descripcion, eventos, periodo
  resumen
  por_departamento
  por_provincia
  por_municipio
  por_evento
  declaratorias
  alertas_calidad
alertas_calidad
```

`meta.modulos` siempre enumera los módulos solicitados, aunque `solo_con_datos=true`
haya omitido alguno de `data.modulos`; así la web puede decidir si pinta una lámina
vacía con `-` o la omite.

Cada declaratoria dentro de `modulos[codigo].declaratorias` ahora incluye
`provincia`:

```json
{
  "id_documento": 123,
  "departamento": {
    "id": 7,
    "codigo_ine": null,
    "nombre": "Santa Cruz"
  },
  "provincia": {
    "id": 701,
    "codigo_ine": "0701",
    "nombre": "Andrés Ibáñez"
  },
  "municipio": {
    "id": 70101,
    "codigo_ine": "070101",
    "nombre": "Santa Cruz de la Sierra"
  }
}
```

## 10. Flujo de actualización web

1. Llamar a `/catalogo/modulos-reporte`, `/catalogo/tipos-evento` y
   `/catalogo/categorias-evento` al cargar la pantalla.
2. Pintar los checks de módulos en orden por `orden`.
3. Traducir el filtro UI a query string con el mismo nombre repetido:
   - Departamento: `id_departamento=<id>`.
   - Provincia: `id_provincia=<id>`.
   - Municipio: `id_municipio=<id>`.
   - Evento adverso: `id_tipo_evento=<id>`.
   - Categoría: `categoria=<categoria>`.
   - Procedencia: `procedencia=<valor>`.
   - Rango: `desde=<YYYY-MM-DD>&hasta=<YYYY-MM-DD>`.
   - Registros: `registros=aprobados` o `registros=todos`.
4. Enviar el selector de agrupación como `agrupar_por=tipo_evento|categoria|...`.
5. Enviar el período de cada lámina como `periodo=<codigo>:YYYY-MM-DD:YYYY-MM-DD`.
6. Llamar una sola vez a `/reportes/afectacion` antes de generar el PDF, o al
   endpoint específico de tabla si la web solo necesita una vista.
7. Usar `meta.filtros_aplicados`, `meta.periodos` y `meta.agrupar_por` para el
   pie de página.
8. Usar `disponibilidad` para formatear cada celda; no inferir de `null`.
9. Usar `alertas_calidad` para el recuadro de observaciones o log de la web.
10. Si `solo_con_datos=true`, respetar `meta.modulos` para decidir láminas omitidas.

## 11. Armado del PDF desde las APIs

La web arma el PDF con sus plantillas. Correspondencia recomendada:

| Parte del PDF | Bloque de la API |
|---|---|
| Título, fecha de corte, fuente, filtros | `data.general` + `data.meta` |
| Selector de agrupación | `data.meta.agrupar_por` + `data.meta.agrupacion_principal` |
| Resumen nacional / cuadro comparativo | `data.resumen_nacional` |
| Tabla por tipo de evento | `data.por_evento` |
| Tabla por categoría | `data.por_categoria` o `data.agrupacion_principal` |
| Tabla por departamento | `data.modulos[codigo].por_departamento` o `/afectacion/por-departamento` |
| Tabla por provincia | `data.por_provincia`, `data.agrupacion_principal` o `/afectacion/por-provincia` |
| Tabla por municipio | `data.modulos[codigo].por_municipio` o `/afectacion/por-municipio` |
| Lámina “Lluvias” | `data.modulos.lluvias` |
| Lámina “Nevadas / Heladas / Granizadas” | `data.modulos.nevadas_heladas_granizadas` |
| Lámina “Sequías” | `data.modulos.sequias` |
| Lámina “Incendios forestales” | `data.modulos.incendios_forestales` |
| Lámina “Vientos fuertes” | `data.modulos.vientos_fuertes` |
| Tablas geo dentro de una lámina | `modulo.por_departamento`, `modulo.por_provincia`, `modulo.por_municipio` |
| Cuadro de declaratorias y enlaces a documentos | `modulo.declaratorias` (incluye `provincia`) |
| Catálogos auxiliares | `data.catalogos` |
| Observaciones / calidad de datos | `data.alertas_calidad` y `modulo.alertas_calidad` |

### 11.1 Reglas de cálculo visual

- El total nacional debe tomarse de `data.resumen_nacional`, no de sumar láminas.
- `total_familias = familias_afectadas + familias_damnificadas` ya viene calculado.
- Los contadores de declaratorias ya vienen separados por `nivel` y `tipo`:
  `desastre_departamental`, `emergencia_departamental`,
  `desastre_municipal`, `emergencia_municipal`.
- Una declaratoria `multievento=true` aparece en cada evento relacionado, pero
  **no debe sumarse dos veces** al total nacional.
- No sumar `nevadas`, `heladas` y `granizadas` como un evento único; son eventos
  distintos aunque compartan lámina/categoría.
- No mezclar universos: familias afectadas, fallecidos, evacuados, UMEE y focos
  de calor no son la misma población ni la misma fuente.
- Si la agrupación es por categoría, la tabla debe agrupar por `categoria`; no
  volver a agrupar por `id_tipo_evento`.
- Si la agrupación es por provincia, usar `grupo="provincia"`, `id`/`nombre` o
  el objeto `provincia`.

### 11.2 Reglas de presentación

- `null` + `sin_registros` o `no_disponible` → guion `-`.
- `0` + `cero_reportado` → `0`.
- Redondear solo al pintar: la API devuelve enteros o decimales sin formato de miles.
- Los decimales de hectáreas (`has_afectadas`, `has_perdidas`) se pintan con la
  precisión definida en la plantilla; el valor API es numérico.
- `fecha_corte` de `general` es la fecha global; la de cada `resumen` corresponde
  al máximo `fecha_modificacion` dentro de sus filtros.
- `documento` en cada declaratoria trae URLs de descarga; la web decide si las
  convierte en hipervínculo dentro del PDF.
- En tablas geográficas:
  - departamento → `departamento.nombre` / `departamento.codigo_ine`;
  - provincia → `provincia.nombre` / `provincia.codigo_ine`;
  - municipio → `municipio.nombre` / `municipio.codigo_ine`.

### 11.3 Alertas que la web debe mostrar o registrar

- `DATO_SIN_REGISTROS_*`: campo sin filas en la fuente; pintar `-`.
- `DATO_NO_DISPONIBLE_*`: campo sin fuente oficial; pintar `-` y nota breve.
- `MULTIEVENTO_NO_SUMAR`: recordatorio para no duplicar declaratorias.
- Las alertas están limitadas a 25 por módulo; `data.alertas_calidad` acumula
  todas las del reporte con el campo `modulo`.

## 12. Verificación rápida

```bash
BASE=http://127.0.0.1:8000/api/v2/ond

curl -s -o /tmp/cats.json -w '%{http_code}\n' "$BASE/catalogo/categorias-evento"
curl -s -o /tmp/ind_todos.json -w '%{http_code}\n' "$BASE/afectacion/indicadores?id_tipo_evento=5&desde=2026-01-01&hasta=2026-12-18&registros=todos"
curl -s -o /tmp/ind_aprobados.json -w '%{http_code}\n' "$BASE/afectacion/indicadores?id_tipo_evento=5&desde=2026-01-01&hasta=2026-12-18&registros=aprobados"
curl -s -o /tmp/por_prov.json -w '%{http_code}\n' "$BASE/afectacion/por-provincia?categoria=Granizadas&desde=2026-01-01&hasta=2026-12-18&registros=todos&todos=true"
curl -s -o /tmp/rep.json -w '%{http_code}\n' "$BASE/reportes/afectacion?modulo=general&modulo=resumen_nacional&agrupar_por=categoria&categoria=Granizadas&id_provincia=701&desde=2026-01-01&hasta=2026-12-18&registros=todos"
```

Checks esperados:

- Las llamadas devuelven HTTP 200.
- `catalogo` de módulos devuelve 9 módulos.
- `catalogo` de categorías devuelve las 24 categorías actuales.
- `registros=todos` reproduce el ejemplo: `municipios=15`, `comunidades=23`,
  `familias_afectadas=2045`, `familias_damnificadas=860`.
- `registros=aprobados` para el mismo filtro devuelve `municipios=1`,
  `comunidades=3`, `familias_afectadas=117`, `familias_damnificadas=48`.
- `id_provincia=701` con Granizadas devuelve `municipios=1`,
  `comunidades=7`, `familias_afectadas=152`.
- `agrupar_por=categoria` o `agrupar_por=provincia` devuelve agrupaciones con
  `grupo` correctamente seteado.
- Un `registros` inválido devuelve HTTP 422.
- Un `modulo` inválido devuelve HTTP 422.
- Un `periodo` malformado devuelve HTTP 422.
- Ningún indicador sin fuente cambia de `null` a `0`.
