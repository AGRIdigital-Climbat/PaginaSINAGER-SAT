# Mapeo de Pantallas y Secciones

Documento de referencia de SINAGER-SAT: rutas↔vistas, pantallas vinculadas y el mapeo
wizard/pageview ↔ secciones del documento ↔ flags `imp_*`.

Reglas de oro:
- Una **sección** del documento consolidado se muestra si **al menos una** localidad
  seleccionada tiene en `true` alguno de los flags `imp_*` asociados a esa sección.
- Un **bloque por localidad** de una sección se muestra si **esa** localidad tiene los
  flags de la sección (el flag garantiza que existan datos; si llegara a estar vacío se
  muestra `Sin registros.`).
- Las **tablas 1:N** de cada sección viven en endpoints propios
  (`GET /edan/localidades/{id}/{seccion}`); el documento principal de la localidad
  trae flags y cabeceras.

---

## 1. Rutas y vistas

Fuente: `src/router/index.ts` (Layout autenticado = `AppLayout`).

| Ruta | Nombre | Vista | Meta |
|---|---|---|---|
| `/` | `landing` | `LandingView` | requiresGuest |
| `/login` | `login` | `LoginView` | requiresGuest |
| `/registro` | `registro` | `RegisterView` | requiresGuest |
| `/registro-ugr` | `registro-ugr` | `RegistroUgrView` | – |
| `/motor-ia` | `motor-ia` | `MotorIaView` | – |
| `/reportes` | `reportes` | `ReportesHistorialView` | auth |
| `/reportes/nuevo` | `reporte-nuevo` | `ReporteFormView` | auth |
| `/reportes/preview` | `reporte-preview` | `ReportePreviewView` | auth |
| `/reportes/:id` | `reporte-detalle` | `ReporteDetailView` | auth |
| `/perfil` | `perfil` | `PerfilView` | auth |
| `/mapa` | `mapa` | `MapaView` | auth |
| `/edan/indicadores` | `edan-indicadores` | `DashboardEdanView` | auth |
| `/edan/indicadores/galeria` | `edan-galeria` | `EdanGaleriaView` | auth |
| `/edan/consolidado` | `edan-consolidado` | `EdanConsolidadoView` | auth |
| `/edan/consolidado/preview` | `edan-consolidado-preview` | `EdanConsolidadoPreviewView` | auth |
| `/edan/consolidado/:id` | `edan-consolidado-detalle` | `EdanConsolidadoDetailView` | auth |
| `/edan/localidades` | `firma-digital` | `FirmaDigitalView` | auth |
| `/edan` | `edan` | `EdanHistorialView` | auth |
| `/edan/nuevo` | `edan-nuevo` | `EdanFormView` | auth |
| `/edan/preview` | `edan-preview` | `EdanPreviewView` | auth |
| `/edan/:id` | `edan-detalle` | `EdanDetailView` | auth |
| `/sinagersat/rida/historial` | `rida-historial` | `RidaFormulariosView` | auth |
| `/sinagersat/rida/formulario/:id` | `rida-formulario-detalle` | `RidaFormularioDetailView` | auth (1,2,6) |
| `/admin/usuarios` | `admin-usuarios` | `UsuariosAdminView` | admin |
| `/:pathMatch(.*)*` | – | redirect `/` | – |

## 2. Home por rol (`src/utils/roles.ts`)

| Rol | id | Home |
|---|---|---|
| Superadmin | 1 | `/admin-bd` (`AdminDbView`) |
| Admin | 2 | `/admin/usuarios` |
| VIDECI Regional | 3 | `/consolidado` (`ConsolidadoView`) |
| UGR Sectores | 4 | `/reportes` |
| UGR Gobernacion | 5 | `/consolidado` |
| **UGR Municipio** | **6** | `/edan/localidades` (firma digital / panel UGR) |
| Responsable Local | 7 | `/reportes` |
| Alcalde | 8 | `/consolidado` |

## 3. Menú lateral (`AppLayout`) y pantallas vinculadas

| Sección del menú | Ítems | Visible |
|---|---|---|
| **EDAN Localidad** | Nuevo Reporte `/reportes/nuevo`, Historial `/reportes`, Mapa `/mapa`, Gráficos y tablas `/edan/indicadores`, Galería `/edan/indicadores/galeria` | roles REA (4, 7, admin) |
| **EDAN Municipal** | Consolidar `/edan`, EDAN consolidado `/edan/consolidado`, Firma digital `/edan/localidades` | rol 6 y admin |
| **RIDA** | Nuevo Registro `/sinagersat/rida/historial?nuevo=1`, Historial `/sinagersat/rida/historial` | roles 1, 2, 6 |
| **Administración** | Usuarios `/admin/usuarios`, Mi Perfil `/perfil` | admin (1, 2) |

---

## 4. Flujo EDAN Localidad (REA)

```
ReportesHistorialView   ReporteFormView (wizard 01-02 + 03..11 + 13)
  └──>"Nuevo reporte" ─►  └──> preview (localStorage) ───────────────┐
  ┌──────────────────────────────────────────────────────────────────┘
  └── ReportePreviewView
        └── guarda secciones por slug → API → router push "reportes"
              └──> ReportesHistorialView / ReporteDetailView
  ReporteDetailView ── "Editar" ─► ReporteFormView (query ?editar=N)
MapaView: marcador → /reportes/{id}
```

### Secciones de cada pantalla (EDAN Localidad)

**`EdanFormView`** (`/edan/nuevo`) — formulario: secciones 02 (impactos) condicionan 03-12.

| # | Sección | Gated por |
|---|---|---|
| 01 | Datos Generales | siempre |
| 02 | Impactos identificados | siempre |
| 03 | Información de Población Afectada y Damnificada | `impPoblacion` |
| 04 | Información del Municipio Afectado | `impPoblacion` |
| 05 | Salud | `impSalud` |
| 06 | Impacto en Infraestructuras | `impInfraestructura` |
| 07 | Impacto en Servicios Básicos | `impServicios` |
| 08 | Impacto en Educación | `impEducacion` |
| 09 | Impacto en Vivienda | `impVivienda` |
| 10 | Impacto Agropecuario | `impAgropecuario` |
| 11 | Impacto en Protección | `impProteccion` |
| 12 | Necesidades Humanitarias | `impNecesidades` |
| 13 | Responsable del Formulario | siempre |

**`EdanPreviewView`** (`/edan/preview`) — documento: 01 Datos Generales, 02 Población
Afectada y Damnificada, 03 Municipio Afectado, 04 Salud, 05 Infraestructura, 06 Servicios
Básicos, 07 Educación, 08 Vivienda, 09 Agropecuario, 10 Protección, 11 Necesidades
Humanitarias, 12 Comunidades Afectadas, 13 Responsable.

**`EdanDetailView`** (`/edan/:id`) — documento 01-14: Datos Generales, Población Afectada,
Impacto en Población, Necesidades Primera Respuesta, Salud, Infraestructura Vial,
Infraestructura Pública, Servicios Básicos, Educación, Vivienda, Agropecuario, Protección,
Necesidades Humanitarias, Responsable.

---

## 5. Flujo EDAN Consolidado (UGR Municipal, rol 6)

```
EdanHistorialView (/edan, tab "Localidades")
  └── UgrLocalidadesPanel: seleccionar localidades (mismo tipo de evento)
        └── botón anticipa → sessionStorage "edan_consolidar_preview"
             └── name "edan-consolidado-preview"
                  └── EdanConsolidadoPreviewView (01-12)
                        └── "Consolidar EDAN" → API → /edan/consolidado/{id}
                             └── EdanConsolidadoDetailView (01-12, ★ Alcaldes)
                          EdanConsolidadoView (/edan/consolidado) ── lista → detail
```

### Secciones del consolidado (web 01-12) — Preview y Detail

| # | Sección | Flags `imp_*` por localidad (FLAGS_POR_SECCION) |
|---|---|---|
| 01 | Datos generales | siempre |
| 02 | Información total población afectada y damnificada | siempre (suma totals) |
| ★ | Alcaldes del municipio (solo Detail) | siempre |
| 03 | Impacto en la población | `impPoblacion`, `impImpactoPoblacion`, `impPrimeraRespuesta` |
| 04 | Impacto en la salud | `impSalud`, `impSaludEstablecimientos`, `impNecesidadSalud` |
| 05 | Impacto en infraestructuras | `impInfraestructura`, `impDanosViales`, `impDanosInfraPublica` |
| 06 | Impacto en servicios básicos | `impServicios`, `impServiciosBasicos` |
| 07 | Impacto en educación | `impEducacion`, `impUnidadesEducativas` |
| 08 | Impacto en viviendas | `impVivienda`, `impDanosVivienda` |
| 09 | Impacto agropecuario | `impAgropecuario`, `impDanosAgricultura`, `impDanosPecuarios`, `impInfraProductiva` |
| 10 | Impacto en protección | `impProteccion` |
| 11 | Necesidades humanitarias | `impNecesidadHumanitaria`, `impNecesidades` |
| 12 | Responsable | siempre |

El bloque de cada localidad dentro de una sección se muestra si **esa** localidad tiene
cualquiera de esos flags; la sección completa si **alguna** localidad lo tiene.

---

## 6. Mapeo wizard/pageview ↔ secciones del documento ↔ flags `imp_*`

Espejo de `CHECKBOX_SECCIONES` y `SECCION_FLAGS` en `src/utils/edanDocumento.ts`
(registro `edan_secciones_registry.dart` en Flutter).

Checkbox del paso "Impactos identificados" → subsecciones que activa → flags `imp_*` que setea:

| Checkbox | Subsecciones | Flags `imp_*` activados |
|---|---|---|
| **Población** | `impacto_poblacion` | `imp_impacto_poblacion`, `imp_poblacion` |
| | `primera_respuesta` | `imp_primera_respuesta`, `imp_poblacion` |
| **Salud** | `salud_establecimientos` | `imp_salud_establecimientos`, `imp_salud` |
| | `necesidad_salud` | `imp_necesidad_salud`, `imp_salud`, `imp_necesidades` |
| **Infraestructura** | `danos_viales` | `imp_danos_viales`, `imp_infraestructura` |
| | `danos_infra_publica` | `imp_danos_infra_publica`, `imp_infraestructura` |
| **Servicios** | `servicios_basicos` | `imp_servicios_basicos`, `imp_servicios` |
| **Educación** | `unidades_educativas` | `imp_unidades_educativas`, `imp_educacion` |
| **Vivienda** | `danos_vivienda` | `imp_danos_vivienda`, `imp_vivienda` |
| **Agropecuario** | `danos_agricultura` | `imp_danos_agricultura`, `imp_agropecuario` |
| | `danos_pecuarios` | `imp_danos_pecuarios`, `imp_agropecuario` |
| | `infra_productiva` | `imp_infra_productiva`, `imp_agropecuario` |
| **Protección** | `proteccion` | `imp_proteccion` |
| **Necesidades** | `necesidad_humanitaria` | `imp_necesidad_humanitaria`, `imp_necesidades` |

Los 22 flags (snake/camel) son: `imp_poblacion`, `imp_salud`, `imp_infraestructura`,
`imp_servicios`, `imp_educacion`, `imp_vivienda`, `imp_agropecuario`, `imp_proteccion`,
`imp_necesidades`, `imp_impacto_poblacion`, `imp_salud_establecimientos`,
`imp_danos_viales`, `imp_danos_infra_publica`, `imp_servicios_basicos`,
`imp_unidades_educativas`, `imp_danos_vivienda`, `imp_danos_agricultura`,
`imp_danos_pecuarios`, `imp_infra_productiva`, `imp_primera_respuesta`,
`imp_necesidad_salud`, `imp_necesidad_humanitaria`.

Regla de consistencia (dispositivo + web): si una localidad tiene un flag `imp_*` en
`true`, debe existir información real en algún punto (registros 1:N, checkbox de
necesidades, observaciones o fotos). El formulario marca los flags finos solo si hay
datos (`seccionTieneDatos()` y `recalcularFlagsImpacto()`).

---

## 6a. Registro público de GRUPOS, PÁGINAS y helpers reutilizables

Fuente: `src/utils/edanGrupos.ts` (importa `CHECKBOX_SECCIONES` / `SECCION_FLAGS` de
`edanDocumento.ts`; espejo de `edan_secciones_registry.dart`). Pensado para reutilizarse
en formularios, previews, detalle y reportes. **Cuando se mencione un grupo
("poblacion", "salud", …) este es el mapeo de referencia.**

### Grupo → página del wizard → secciones → flags `imp_*`

| Grupo (web) | Flutter (`claveFlutter`) | Página | Secciones v2 | Flags `imp_*` |
|---|---|---|---|---|
| `poblacion` | `impPoblacion` | 03 | `impacto_poblacion`, `primera_respuesta` | `imp_impacto_poblacion`, `imp_primera_respuesta`, `imp_poblacion` |
| `salud` | `impSalud` | 04 | `salud_establecimientos`, `necesidad_salud` | `imp_salud_establecimientos`, `imp_necesidad_salud`, `imp_salud`, `imp_necesidades` |
| `infraestructura` | `impInfraestructura` | 05 | `danos_viales`, `danos_infra_publica` | `imp_danos_viales`, `imp_danos_infra_publica`, `imp_infraestructura` |
| `servicios` | `impServicios` | 06 | `servicios_basicos` | `imp_servicios_basicos`, `imp_servicios` |
| `educacion` | `impEducacion` | 07 | `unidades_educativas` | `imp_unidades_educativas`, `imp_educacion` |
| `vivienda` | `impVivienda` | 08 | `danos_vivienda` | `imp_danos_vivienda`, `imp_vivienda` |
| `agropecuario` | `impAgropecuario` | 09 | `danos_agricultura`, `danos_pecuarios`, `infra_productiva` | `imp_danos_agricultura`, `imp_danos_pecuarios`, `imp_infra_productiva`, `imp_agropecuario` |
| `proteccion` | `impProteccion` | 10 | `proteccion` | `imp_proteccion` |
| `necesidades` | `impNecesidades` | 11 | `necesidad_humanitaria` | `imp_necesidad_humanitaria`, `imp_necesidades` |

### Páginas del wizard (orden de navegación)

`intro · 01 · 02 · 03 · 04 · 05 · 06 · 07 · 08 · 09 · 10 · 11 · 13 · resumen`

- Siempre visibles: `intro`, `01` (datos generales + checkboxes), `02` (población),
  `13` (responsable), `resumen`.
- Condicionales (solo si el grupo está activo): `03…11`, cada uno mapeado a su grupo
  en la tabla anterior.

### Helpers exportados

| Helper | Descripción | Ejemplo |
|---|---|---|
| `GRUPOS` / `GRUPO_LIST` | Registro completo de grupos (orden page01). | `GRUPOS.poblacion.secciones` |
| `PAGINAS_WIZARD` | Lista ordenada de páginas. | `PAGINAS_WIZARD` |
| `grupoDePagina(p)` | Grupo de una página. | `grupoDePagina('05').clave === 'infraestructura'` |
| `paginaDeGrupo(g)` | Página de un grupo. | `paginaDeGrupo('salud') === '04'` |
| `seccionesDeGrupo(g)` | Secciones v2 que activa el grupo. | `seccionesDeGrupo('agropecuario')` |
| `flagsDeGrupo(g)` | Flags `imp_*` que setea el grupo. | `flagsDeGrupo('poblacion')` |
| `seccionesDePagina(p)` | Secciones de las páginas condicionales de `p`. | `seccionesDePagina('09')` |
| `flagsDeSeccion(s)` | Flags de una sección. | `flagsDeSeccion('necesidad_salud')` |
| `paginasVisiblesDeImpactos(imp)` | Páginas visibles según checkboxes activos. | `paginasVisiblesDeImpactos({poblacion:true})` |
| `normalizarImpactosConAcople(imp)` | Acople Población⇔Protección (paridad Flutter page01). | ver nota abajo |

**Acople Población ⇔ Protección** (`normalizarImpactosConAcople`, paridad
`edan_page01.dart`): marcar uno de los dos activa el otro automáticamente; desmarcar
uno desactiva ambos. Siempre aplicar este normalizador antes de usar los impactos de un
formulario para mostrar/ocultar páginas.

```ts
import { paginasVisiblesDeImpactos, normalizarImpactosConAcople } from '@/utils/edanGrupos'
const imp = normalizarImpactosConAcople({ poblacion: true })
const paginas = paginasVisiblesDeImpactos(imp) // ['intro','01','02','03','10','13','resumen']
```

---

## 7. Secciones 1:N y slugs de API

`GET /edan/localidades/{idLocalidad}/{slug}` — `getSection()` (con `con_foto=true`)

| Subsección | Slug | Colección en el documento (camel) |
|---|---|---|
| Impacto en la población | `impacto-poblacion` | `impactoPoblacion` |
| Salud: establecimientos | `salud-establecimientos` | `establecimientosSalud` |
| Infraestructura: vías/puentes | `danos-viales` | `danosViales` |
| Infraestructura pública | `danos-infra-publica` | `danosInfraPublica` |
| Servicios básicos | `servicios-basicos` | `serviciosBasicos` |
| Educación | `unidades-educativas` | `unidadesEducativas` |
| Vivienda | `danos-vivienda` | `danosVivienda` |
| Agricultura | `danos-agricultura` | `danosAgricultura` |
| Pecuarios | `danos-pecuarios` | `danosPecuarios` |
| Infraestructura productiva | `infra-productiva` | `infraProductiva` |
| Protección | `proteccion` | `proteccion` |

Objetos únicos (van dentro del documento principal, no 1:N): `necesidad_primera_respuesta`,
`necesidad_salud`, `necesidad_humanitaria`.

---

## 8. Flujo Reportes (REA)

```
ReportesHistorialView (/reportes, tabs + mapa)
  └── "Nuevo reporte" ─► ReporteFormView (wizard) ─► preview ─► API ─► /reportes
  └── item ─► /reportes/{id} ─► ReporteDetailView ── "Editar" ─► ReporteFormView
```

**`ReporteFormView`** (`/reportes/nuevo`) — pasos (03-11 solo si el impacto marcado):

| # | Paso | Id | Condicional |
|---|---|---|---|
| – | Introducción | `intro` | – |
| 01 | Datos generales | `datos` | – |
| 02 | Población damnificada y afectada | `poblacion` | – |
| 03 | Impacto en la población | `impacto-poblacion` | `imp.poblacion` |
| 04 | Impacto en la salud | `salud` | `imp.salud` |
| 05 | Impacto en infraestructuras | `infraestructura` | `imp.infraestructura` |
| 06 | Impacto en servicios básicos | `servicios` | `imp.servicios` |
| 07 | Impacto en educación | `educacion` | `imp.educacion` |
| 08 | Impacto en viviendas | `vivienda` | `imp.vivienda` |
| 09 | Impacto agropecuario | `agropecuario` | `imp.agropecuario` |
| 10 | Necesidades de protección | `proteccion` | `imp.proteccion` |
| 11 | Necesidades humanitarias | `necesidades` | `imp.necesidades` |
| 13 | Responsable del formulario | `responsable` | – |
| – | Resumen y envío | `resumen` | – |

**`ReportePreviewView`** (`/reportes/preview`): 01 Ubicación, 02 Datos del Evento,
03 Coordenadas GPS, 04 Evidencia Fotográfica, 05 Categorías de Afectación.

**`ReporteDetailView`** (`/reportes/:id`): 01 Datos generales, 02 Información total
población afectada y damnificada, 03 Impacto en la población, 04 Impacto en la salud,
05 Impacto en infraestructuras, 06 Impacto en servicios básicos, 07 Impacto en educación,
08 Impacto en viviendas, 09 Impacto agropecuario, 10 Impacto en protección,
11 Necesidades humanitarias, 12 Responsable.

El payload del reporte envía las secciones por slug (`getSectionPayloads` en
`ReportePreviewView`), con los impactos como `imp_*` en el documento base.

---

## 9. Store de selección UGR

`src/stores/ugr.ts`:
- `seleccionadas`: localidades marcadas para consolidar.
- `consolidarSeleccion` / `seleccionar(id)`: gestión de la selección (ids con
  `idEdanLocalidad`).
- `salir()`: limpia la selección tras consolidar.
- `nombreLocalidad(idLoc)`: etiqueta de una localidad.