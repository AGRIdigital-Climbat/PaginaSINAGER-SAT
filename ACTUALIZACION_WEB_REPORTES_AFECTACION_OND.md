# Actualización web — reportes de afectación OND y armado del PDF desde APIs

## 1. Alcance

Este documento indica cómo actualizar la web para consumir los datos del reporte de
afectación de la OND. **El backend NO genera PDF**: solo expone datos completos,
consistidos y auditables para que la web construya el PDF con su propio motor de
plantillas.

La fuente de verdad es la API pública v2 de OND. La web debe conservar el diseño,
los logos, las fuentes, la paginación y el armado visual del PDF; la API solo
provee los valores, la disponibilidad de cada dato y las alertas de calidad.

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
devueltos en `data.modulos`; en `por-categoria` es la cantidad total de
agrupaciones antes de paginar.

## 3. Endpoints

| Método | Ruta | Uso en la web | Paginación |
|---|---|---|---|
| GET | `/api/v2/ond/catalogo/modulos-reporte` | Pintar checks y orden de módulos | No (catálogo completo) |
| GET | `/api/v2/ond/afectacion/por-categoria` | Tabla/grid agrupado por categoría | `limit`/`skip`/`todos` |
| GET | `/api/v2/ond/reportes/afectacion` | **Orquestador**: dataset completo para armar el PDF | No (dataset completo) |
| GET | `/api/v2/ond/afectacion/por-evento` | Endpoint previo, contrato intacto | Según el endpoint actual |

Ejemplos:

```bash
BASE=http://127.0.0.1:8000/api/v2/ond

curl "$BASE/catalogo/modulos-reporte"

curl "$BASE/afectacion/por-categoria?categoria=Incendios&todos=true"

curl "$BASE/reportes/afectacion?modulo=general&modulo=resumen_nacional&modulo=incendios_forestales&periodo=incendios_forestales:2026-06-01:2026-11-18&id_tipo_evento=7"
```

## 4. Parámetros

### 4.1 Filtros repetibles

Todos los filtros múltiples se envían repitiendo el parámetro en la URL:

| Parámetro | Tipo | Descripción |
|---|---|---|
| `modulo[]` | string | Checks de módulos. Sin valor = todos. |
| `periodo[]` | string | Override por módulo: `modulo:YYYY-MM-DD:YYYY-MM-DD`. |
| `id_tipo_evento[]` | int | Tipos de evento (catálogo EDAN). |
| `categoria[]` | string | Categorías de `edan.tipo_evento`. |
| `id_departamento[]` | int | Departamentos; se permiten varios. |
| `id_municipio[]` | int | Municipios; se permiten varios. |
| `id_edan[]` | int | EDAN. |
| `id_evento_rida[]` | int | Eventos RIDA (aplica a declaratorias). |
| `procedencia[]` | string | `sistema`, `excel_legacy`, `api_import`. |
| `desde`, `hasta` | `YYYY-MM-DD` | Filtro global; aplica solo a módulos sin `periodo` propio. |
| `nivel` | `departamental`/`municipal` | Nivel de declaratoria. |
| `tipo` | `emergencia`/`desastre` | Tipo de declaratoria. |
| `multievento` | bool | Filtra declaratorias multievento. |
| `incluir_historico` | bool | Incluye registros no aprobados (`false` por defecto). |
| `incluir_catalogos` | bool | Incluye `data.catalogos` (`true` por defecto). |
| `incluir_alertas` | bool | Incluye `data.alertas_calidad` (`true` por defecto). |
| `solo_con_datos` | bool | Omite módulos sin datos del array `data.modulos`. |
| `limit`, `skip`, `todos` | int/bool | Solo en `/afectacion/por-categoria`. |

Reglas de filtros:

- Los arrays se combinan con OR internamente; los distintos filtros se combinan con AND.
- Si el usuario marca módulos por evento (por ejemplo `lluvias`) y además envía
  `id_tipo_evento`, se aplica la **intersección**. Si no intersectan, el módulo
  queda sin datos.
- Los IDs de evento son los del catálogo `edan.tipo_evento`, no códigos de texto.

### 4.2 Períodos por módulo

La web debe enviar el período de cada lámina con el formato exacto:

```text
periodo=<codigo_modulo>:YYYY-MM-DD:YYYY-MM-DD
```

Ejemplo con dos láminas con fechas distintas:

```bash
curl "$BASE/reportes/afectacion?modulo=lluvias&modulo=incendios_forestales&periodo=lluvias:2026-01-01:2026-06-30&periodo=incendios_forestales:2026-06-01:2026-11-18"
```

- Si un módulo no tiene `periodo`, usa `desde`/`hasta` globales.
- Si no hay `desde`/`hasta`, no hay filtro de fecha para ese módulo.
- Un `periodo` malformado, con módulo desconocido o fecha inválida devuelve HTTP 422.
- **La API no define fechas por defecto**: la web es responsable de enviarlas.

## 5. Catálogo de módulos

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

## 6. Nulos, ceros y disponibilidad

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

## 7. Contrato del orquestador

`data` contiene:

```text
meta
  titulo
  fecha_corte
  fuente
  filtros_aplicados
  periodos
  modulos[]            # estado de cada módulo: seleccionado, tiene_datos, periodo
catalogos
  modulos
  tipo_evento
  declaratorias
general
  titulo, fecha_corte, fuente, filtros_aplicados
resumen_nacional        # indicadores + disponibilidad
por_evento              # agrupación por id_tipo_evento (todos)
por_categoria           # agrupación por categoria (todos)
modulos[codigo]
  codigo, nombre, descripcion, eventos, periodo
  resumen
  por_departamento
  por_municipio
  por_evento
  declaratorias
  alertas_calidad
alertas_calidad
```

`meta.modulos` siempre enumera los módulos solicitados, aunque `solo_con_datos=true`
haya omitido alguno de `data.modulos`; así la web puede decidir si pinta una lámina
vacía con `-` o la omite.

Ejemplo reducido:

```json
{
  "success": true,
  "message": "Datos de reporte OND generados",
  "total": 2,
  "data": {
    "meta": {
      "titulo": "EVENTO - Afectaciones",
      "fecha_corte": "2026-12-17 15:18:24.234425",
      "fuente": "EDAN + Repositorio (OND)",
      "periodos": {
        "incendios_forestales": {"desde": "2026-06-01", "hasta": "2026-11-18"}
      },
      "modulos": [
        {
          "codigo": "incendios_forestales",
          "nombre": "Incendios forestales",
          "orden": 6,
          "seleccionado": true,
          "tiene_datos": false,
          "periodo": {"desde": "2026-06-01", "hasta": "2026-11-18"}
        }
      ]
    },
    "resumen_nacional": {
      "familias_afectadas": 3,
      "total_poblacion_afectada": 0,
      "umee_efectivos": null,
      "disponibilidad": {
        "total_poblacion_afectada": {"estado": "cero_reportado"},
        "umee_efectivos": {"estado": "no_disponible", "razon": "Sin fuente oficial en BD/API OND"}
      }
    },
    "modulos": {}
  }
}
```

## 8. Flujo de actualización web

1. Llamar a `/catalogo/modulos-reporte` al cargar la pantalla y pintar los checks
   en orden por `orden`.
2. Enviar los checks seleccionados como `modulo=<codigo>` repetido.
3. Enviar el período de cada lámina seleccionada como
   `periodo=<codigo>:YYYY-MM-DD:YYYY-MM-DD` repetido.
4. Enviar filtros geográficos y de evento como parámetros repetidos.
5. Llamar una sola vez a `/reportes/afectacion` antes de generar el PDF.
6. Usar `meta.filtros_aplicados` y `meta.periodos` para el pie de página.
7. Usar `disponibilidad` para formatear cada celda; no inferir de `null`.
8. Usar `alertas_calidad` para el recuadro de observaciones o log de la web.
9. Si `solo_con_datos=true`, respetar `meta.modulos` para decidir láminas omitidas.

## 9. Armado del PDF desde las APIs

La web arma el PDF con sus plantillas. Correspondencia recomendada:

| Parte del PDF | Bloque de la API |
|---|---|
| Título, fecha de corte, fuente, filtros | `data.general` + `data.meta` |
| Resumen nacional / cuadro comparativo | `data.resumen_nacional` |
| Tabla por tipo de evento | `data.por_evento` |
| Tabla por categoría | `data.por_categoria` |
| Lámina “Lluvias” | `data.modulos.lluvias` |
| Lámina “Nevadas / Heladas / Granizadas” | `data.modulos.nevadas_heladas_granizadas` |
| Lámina “Sequías” | `data.modulos.sequias` |
| Lámina “Incendios forestales” | `data.modulos.incendios_forestales` |
| Lámina “Vientos fuertes” | `data.modulos.vientos_fuertes` |
| Tablas departamento/municipio dentro de una lámina | `resumen.por_departamento`, `resumen.por_municipio` |
| Cuadro de declaratorias y enlaces a documentos | `resumen.declaratorias` / `modulo.declaratorias` |
| Catálogos auxiliares | `data.catalogos` |
| Observaciones / calidad de datos | `data.alertas_calidad` y `modulo.alertas_calidad` |

### 9.1 Reglas de cálculo visual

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

### 9.2 Reglas de presentación

- `null` + `sin_registros` o `no_disponible` → guion `-`.
- `0` + `cero_reportado` → `0`.
- Redondear solo al pintar: la API devuelve enteros o decimales sin formato de miles.
- Los decimales de hectáreas (`has_afectadas`, `has_perdidas`) se pintan con la
  precisión definida en la plantilla; el valor API es numérico.
- `fecha_corte` de `general` es la fecha global; la de cada `resumen` corresponde
  al máximo `fecha_modificacion` dentro de sus filtros.
- `documento` en cada declaratoria trae URLs de descarga; la web decide si las
  convierte en hipervínculo dentro del PDF.

### 9.3 Alertas que la web debe mostrar o registrar

- `DATO_SIN_REGISTROS_*`: campo sin filas en la fuente; pintar `-`.
- `DATO_NO_DISPONIBLE_*`: campo sin fuente oficial; pintar `-` y nota breve.
- `MULTIEVENTO_NO_SUMAR`: recordatorio para no duplicar declaratorias.
- Las alertas están limitadas a 25 por módulo; `data.alertas_calidad` acumula
  todas las del reporte con el campo `modulo`.

## 10. Verificación rápida

```bash
BASE=http://127.0.0.1:8000/api/v2/ond

curl -s -o /tmp/modulos.json -w '%{http_code}\n' "$BASE/catalogo/modulos-reporte"
curl -s -o /tmp/categoria.json -w '%{http_code}\n' "$BASE/afectacion/por-categoria?categoria=Incendios&todos=true"
curl -s -o /tmp/reporte.json -w '%{http_code}\n' "$BASE/reportes/afectacion?modulo=general&modulo=resumen_nacional&modulo=incendios_forestales&periodo=incendios_forestales:2026-06-01:2026-11-18&id_tipo_evento=7"
```

Checks esperados:

- Las tres llamadas devuelven HTTP 200.
- `catalogo` devuelve 9 módulos.
- `reporte.total` coincide con la cantidad de entradas de `data.modulos`.
- Un `modulo` inválido devuelve HTTP 422.
- Un `periodo` malformado devuelve HTTP 422.
- Ningún indicador sin fuente cambia de `null` a `0`.
