import { CHECKBOX_SECCIONES, SECCION_FLAGS } from './edanDocumento'
import { toCamelCase } from './camelCase'

/**
 * Registro público y reusable de los GRUPOS de impacto de la EDAN.
 *
 * Cada "grupo" es la casilla de page01 del wizard (Población, Salud, …). El
 * mapeo centraliza, para cada grupo: la página del wizard que lo edita, las
 * secciones v2 que activa (`CHECKBOX_SECCIONES`) y los flags `imp_*` que setea
 * (`SECCION_FLAGS`). Sirve de espejo de `edan_secciones_registry.dart`
 * (claveFlutter: checkbox de la app móvil).
 *
 * Uso típico:
 * ```ts
 * import { GRUPOS, seccionesDeGrupo, flagsDeGrupo, paginasVisiblesDeImpactos } from '@/utils/edanGrupos'
 * const secs = seccionesDeGrupo('poblacion') // ['impacto_poblacion', 'primera_respuesta']
 * const esVisible = paginasVisiblesDeImpactos(impactos) // ['intro','01',...]
 * ```
 */

export interface GrupoEdan {
  /** Clave web del checkbox (p. ej. `localidad.impactos.poblacion`). */
  clave: string
  /** Clave equivalente en la app Flutter (checkbox page01). */
  claveFlutter: string
  /** Etiqueta corta del grupo. */
  etiqueta: string
  /** Página del wizard que edita este grupo. */
  pagina: string
  /** Secciones v2 que activa el grupo. */
  secciones: string[]
}

export interface PaginaWizard {
  /** Key de la página (intro, 01…13, resumen). */
  pagina: string
  /** Título de la página en el wizard. */
  etiqueta: string
  /** `true` si la página solo aparece cuando algún grupo está activo. */
  condicional: boolean
  /** Grupos que activan la página (solo si `condicional`). */
  grupos?: string[]
}

/* ---------- Metadatos por grupo (fuente: edan_secciones_registry.dart) ---------- */

const GRUPO_META: Record<string, { claveFlutter: string; etiqueta: string; pagina: string }> = {
  poblacion: { claveFlutter: 'impPoblacion', etiqueta: 'Población', pagina: '03' },
  salud: { claveFlutter: 'impSalud', etiqueta: 'Salud', pagina: '04' },
  infraestructura: { claveFlutter: 'impInfraestructura', etiqueta: 'Infraestructura', pagina: '05' },
  servicios: { claveFlutter: 'impServicios', etiqueta: 'Servicios básicos', pagina: '06' },
  educacion: { claveFlutter: 'impEducacion', etiqueta: 'Educación', pagina: '07' },
  vivienda: { claveFlutter: 'impVivienda', etiqueta: 'Vivienda', pagina: '08' },
  agropecuario: { claveFlutter: 'impAgropecuario', etiqueta: 'Agropecuario', pagina: '09' },
  proteccion: { claveFlutter: 'impProteccion', etiqueta: 'Protección', pagina: '10' },
  necesidades: { claveFlutter: 'impNecesidades', etiqueta: 'Necesidades humanitarias', pagina: '11' }
}

/** Orden estable de los grupos (mismo orden que las casillas de page01). */
const ORDEN_GRUPOS = Object.keys(GRUPO_META)

/** Registro completo de grupos: derivado de CHECKBOX_SECCIONES / SECCION_FLAGS. */
export const GRUPOS: Record<string, GrupoEdan> = {}
for (const clave of ORDEN_GRUPOS) {
  const meta = GRUPO_META[clave]
  GRUPOS[clave] = {
    clave,
    claveFlutter: meta.claveFlutter,
    etiqueta: meta.etiqueta,
    pagina: meta.pagina,
    secciones: [...(CHECKBOX_SECCIONES[clave] ?? [])]
  }
}

/** Grupos en orden estable de page01. */
export const GRUPO_LIST: GrupoEdan[] = ORDEN_GRUPOS.map((clave) => GRUPOS[clave])

/** Páginas del wizard EDAN (orden de navegación). Espejo de `edan_form_wizard.dart`. */
export const PAGINAS_WIZARD: PaginaWizard[] = [
  { pagina: 'intro', etiqueta: 'Introducción', condicional: false },
  { pagina: '01', etiqueta: 'Datos generales', condicional: false },
  { pagina: '02', etiqueta: 'Población damnificada y afectada', condicional: false },
  { pagina: '03', etiqueta: 'Impacto en la población', condicional: true, grupos: ['poblacion'] },
  { pagina: '04', etiqueta: 'Impacto en la salud', condicional: true, grupos: ['salud'] },
  { pagina: '05', etiqueta: 'Impacto en infraestructuras', condicional: true, grupos: ['infraestructura'] },
  { pagina: '06', etiqueta: 'Impacto en servicios básicos', condicional: true, grupos: ['servicios'] },
  { pagina: '07', etiqueta: 'Impacto en educación', condicional: true, grupos: ['educacion'] },
  { pagina: '08', etiqueta: 'Impacto en viviendas', condicional: true, grupos: ['vivienda'] },
  { pagina: '09', etiqueta: 'Impacto agropecuario', condicional: true, grupos: ['agropecuario'] },
  { pagina: '10', etiqueta: 'Necesidades de protección', condicional: true, grupos: ['proteccion'] },
  { pagina: '11', etiqueta: 'Necesidades humanitarias', condicional: true, grupos: ['necesidades'] },
  { pagina: '13', etiqueta: 'Responsable del formulario', condicional: false },
  { pagina: 'resumen', etiqueta: 'Resumen y envío', condicional: false }
]

/* ---------- Helpers de consulta ---------- */

export function grupoDePagina(pagina: string): GrupoEdan | undefined {
  return GRUPO_LIST.find((g) => g.pagina === pagina)
}

export function paginaDeGrupo(clave: string): string {
  return GRUPOS[clave]?.pagina ?? ''
}

export function seccionesDeGrupo(clave: string): string[] {
  return [...(CHECKBOX_SECCIONES[clave] ?? [])]
}

/** Flags imp_* que setea un grupo (unión de los flags de sus secciones). */
export function flagsDeGrupo(clave: string): string[] {
  const flags = new Set<string>()
  for (const sec of seccionesDeGrupo(clave)) {
    for (const f of SECCION_FLAGS[sec] ?? []) flags.add(f)
  }
  return [...flags]
}

export function seccionesDePagina(pagina: string): string[] {
  const page = PAGINAS_WIZARD.find((p) => p.pagina === pagina)
  if (!page?.grupos) return []
  const secciones = new Set<string>()
  for (const g of page.grupos) {
    for (const sec of seccionesDeGrupo(g)) secciones.add(sec)
  }
  return [...secciones]
}

/** Flags imp_* de una sección v2 (incluye flag fino + flags gruesos). */
export function flagsDeSeccion(seccion: string): string[] {
  return [...(SECCION_FLAGS[seccion] ?? [])]
}

/**
 * Páginas del wizard visibles según los checkboxes activos de page01.
 * `impactos` usa las claves web: `{ poblacion: true, … }`.
 */
export function paginasVisiblesDeImpactos(impactos: Record<string, boolean>): string[] {
  return PAGINAS_WIZARD.filter((p) => {
    if (!p.condicional) return true
    return (p.grupos ?? []).some((g) => impactos[g] === true)
  }).map((p) => p.pagina)
}

/**
 * Aplica el acople "Población ⇔ Protección" de page01 (paridad
 * `edan_page01.dart`): marcar un grupo activa el otro y desmarcar
 * desactiva ambos. Devuelve un objeto nuevo, sin mutar el de entrada.
 */
export function normalizarImpactosConAcople(impactos: Record<string, boolean>): Record<string, boolean> {
  const resultado: Record<string, boolean> = { ...impactos }
  const poblacion = resultado.poblacion === true || resultado.proteccion === true
  resultado.poblacion = poblacion
  resultado.proteccion = poblacion
  return resultado
}

/* ---------- Estructura JSON de las secciones (fuente: OpenAPI FastAPI /openapi.json) ---------- */

/**
 * Estructura JSON de cada sección v2 según el swagger de FastAPI
 * (SINAGERSAT API v1.4.0, `openapi.json` de http://10.10.0.24:8000).
 *
 * Las secciones se guardan como arrays de items en la raíz del documento
 * (`LocalidadDocumentoCreate`). Cada item corresponde al esquema `*Doc` del
 * servicio (`ImpactoPoblacionDoc`, `DanoVialDoc`, …): `id_seccion` es el único
 * campo requerido; el resto es opcional y nullable (`anyOf`: tipo | null).
 */
export type TipoJsonCampo = 'string' | 'integer' | 'number' | 'boolean' | 'object' | 'array'

export interface CampoJson {
  /** Nombre del atributo en el JSON (snake_case). */
  campo: string
  /** Tipo del atributo. `object` = objeto anidado; `array` remite a `seccion`. */
  tipo: TipoJsonCampo
  /** `true` si el campo es opcional/nullable en el payload. */
  opcional: boolean
  /** Sección v2 con la estructura de los items (solo cuando `tipo === 'array'`). */
  seccion?: string
}

type ParJson = readonly [campo: string, tipo: TipoJsonCampo, opcional?: boolean]

/** Campos de cada sección, ordenados como en el esquema `*Doc` del swagger. */
const CAMPOS_POR_SECCION: Record<string, ParJson[]> = {
  impacto_poblacion: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['id_grupo_etario', 'integer', true],
    ['rango', 'string', true], ['fallecidos', 'integer', true], ['heridos', 'integer', true],
    ['desaparecidos', 'integer', true], ['observaciones', 'string', true]
  ],
  primera_respuesta: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['busqueda', 'boolean', true],
    ['salvamento', 'boolean', true], ['evacuacion', 'boolean', true], ['observaciones', 'string', true]
  ],
  establecimientos_salud: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['nombre_establecimiento', 'string', true],
    ['comunidad', 'string', true], ['nivel_atencion', 'string', true], ['dano_parcial', 'boolean', true],
    ['dano_total', 'boolean', true], ['medicos_afectados', 'integer', true], ['enfermeras_afectadas', 'integer', true],
    ['otros_afectados', 'integer', true], ['fotografia', 'string', true], ['coordenada_lat', 'number', true],
    ['coordenada_lon', 'number', true]
  ],
  necesidad_salud: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['numero_personas', 'integer', true],
    ['otras_necesidades', 'string', true], ['observaciones', 'string', true]
  ],
  danos_viales: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['via', 'boolean', true],
    ['puente', 'boolean', true], ['tramo', 'string', true], ['dano_parcial', 'boolean', true],
    ['dano_total', 'boolean', true], ['km_danio', 'number', true], ['necesidades_inmediatas', 'string', true],
    ['observaciones', 'string', true], ['fotografia', 'string', true], ['coordenada_lat', 'number', true],
    ['coordenada_lon', 'number', true]
  ],
  danos_infra_publica: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['comunidad', 'string', true],
    ['tipo_estructura', 'string', true], ['dano_parcial', 'boolean', true], ['dano_total', 'boolean', true],
    ['observaciones', 'string', true], ['fotografia', 'string', true], ['coordenada_lat', 'number', true],
    ['coordenada_lon', 'number', true]
  ],
  servicios_basicos: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['tipo', 'string', true],
    ['dano_parcial', 'boolean', true], ['dano_total', 'boolean', true], ['necesidades_inmediatas', 'string', true],
    ['observaciones', 'string', true], ['fotografia', 'string', true], ['coordenada_lat', 'number', true],
    ['coordenada_lon', 'number', true]
  ],
  unidades_educativas: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['nombre_establecimiento', 'string', true],
    ['comunidad', 'string', true], ['dano_parcial', 'boolean', true], ['dano_total', 'boolean', true],
    ['suspension_clases', 'boolean', true], ['perdida_material', 'boolean', true], ['funciona_albergue', 'boolean', true],
    ['estudiantes', 'integer', true], ['profesores', 'integer', true], ['administrativos', 'integer', true],
    ['observaciones', 'string', true], ['fotografia', 'string', true], ['coordenada_lat', 'number', true],
    ['coordenada_lon', 'number', true]
  ],
  danos_vivienda: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['comunidad', 'string', true],
    ['dano_parcial', 'integer', true], ['dano_total', 'integer', true], ['necesidades_inmediatas', 'string', true],
    ['observaciones', 'string', true], ['fotografia', 'string', true], ['coordenada_lat', 'number', true],
    ['coordenada_lon', 'number', true]
  ],
  danos_agricultura: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['tipo_cultivo', 'string', true],
    ['id_cultivo', 'integer', true], ['hectareas_afectadas', 'number', true], ['hectareas_perdidas', 'number', true],
    ['necesidades_inmediatas', 'string', true], ['observaciones', 'string', true], ['fotografia', 'string', true],
    ['coordenada_lat', 'number', true], ['coordenada_lon', 'number', true]
  ],
  danos_pecuarios: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['especie', 'string', true],
    ['id_especie', 'integer', true], ['raza', 'string', true], ['animales_afectados', 'integer', true],
    ['animales_muertos', 'integer', true], ['necesidades_inmediatas', 'string', true], ['fotografia', 'string', true],
    ['coordenada_lat', 'number', true], ['coordenada_lon', 'number', true]
  ],
  infra_productiva: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['tipo', 'string', true],
    ['dano_parcial', 'integer', true], ['dano_total', 'integer', true], ['fotografia', 'string', true],
    ['coordenada_lat', 'number', true], ['coordenada_lon', 'number', true]
  ],
  proteccion: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['id_grupo_vulnerable_catalogo', 'integer', true],
    ['grupo', 'object', true], ['mujeres', 'integer', true], ['hombres', 'integer', true], ['total', 'integer', true],
    ['apoyo_psicologico', 'boolean', true], ['reposicion_documentos', 'boolean', true], ['observaciones', 'string', true]
  ],
  necesidad_humanitaria: [
    ['id_seccion', 'string'], ['fecha_modificacion', 'string', true], ['alimentos', 'boolean', true],
    ['refugio_vivienda', 'boolean', true], ['ropa_cama', 'boolean', true], ['articulos_higiene', 'boolean', true],
    ['articulos_cocina', 'boolean', true], ['prendas_vestir', 'boolean', true], ['herramientas', 'boolean', true],
    ['almacenamiento_agua', 'boolean', true], ['banos', 'boolean', true], ['obs_alimentos', 'string', true],
    ['obs_refugio_vivienda', 'string', true], ['obs_ropa_cama', 'string', true], ['obs_articulos_higiene', 'string', true],
    ['obs_articulos_cocina', 'string', true], ['obs_prendas_vestir', 'string', true], ['obs_herramientas', 'string', true],
    ['obs_almacenamiento_agua', 'string', true], ['obs_banos', 'string', true]
  ]
}

/** Estructura JSON de cada sección v2 (campo → tipo → opcional). */
export const ESTRUCTURA_SECCIONES_JSON: Record<string, CampoJson[]> = {}
for (const [seccion, campos] of Object.entries(CAMPOS_POR_SECCION)) {
  ESTRUCTURA_SECCIONES_JSON[seccion] = campos.map(([campo, tipo, opcional]) => ({
    campo,
    tipo,
    opcional: opcional ?? false
  }))
}

/** Flags `imp_*` que viven en la raíz del documento (orden del swagger). */
export const FLAGS_DOCUMENTO: string[] = [
  'imp_poblacion', 'imp_salud', 'imp_infraestructura', 'imp_servicios', 'imp_educacion', 'imp_vivienda',
  'imp_agropecuario', 'imp_proteccion', 'imp_necesidades', 'imp_impacto_poblacion', 'imp_salud_establecimientos',
  'imp_danos_viales', 'imp_danos_infra_publica', 'imp_servicios_basicos', 'imp_unidades_educativas',
  'imp_danos_vivienda', 'imp_danos_agricultura', 'imp_danos_pecuarios', 'imp_infra_productiva',
  'imp_primera_respuesta', 'imp_necesidad_salud', 'imp_necesidad_humanitaria'
]

/**
 * Campos array de la raíz del documento (`LocalidadDocumentoCreate`) → sección v2.
 * Nota: el array de la raíz se llama `necesidad_primera_respuesta` pero la
 * sección v2 es `primera_respuesta`.
 */
export const SECCIONES_DOCUMENTO: ReadonlyArray<{ campo: string; seccion: string }> = [
  { campo: 'impacto_poblacion', seccion: 'impacto_poblacion' },
  { campo: 'necesidad_primera_respuesta', seccion: 'primera_respuesta' },
  { campo: 'establecimientos_salud', seccion: 'establecimientos_salud' },
  { campo: 'necesidad_salud', seccion: 'necesidad_salud' },
  { campo: 'danos_viales', seccion: 'danos_viales' },
  { campo: 'danos_infra_publica', seccion: 'danos_infra_publica' },
  { campo: 'servicios_basicos', seccion: 'servicios_basicos' },
  { campo: 'unidades_educativas', seccion: 'unidades_educativas' },
  { campo: 'danos_vivienda', seccion: 'danos_vivienda' },
  { campo: 'danos_agricultura', seccion: 'danos_agricultura' },
  { campo: 'danos_pecuarios', seccion: 'danos_pecuarios' },
  { campo: 'infra_productiva', seccion: 'infra_productiva' },
  { campo: 'proteccion', seccion: 'proteccion' },
  { campo: 'necesidad_humanitaria', seccion: 'necesidad_humanitaria' }
]

/** Campos escalares de la cabecera del documento (todos opcionales/nullable). */
export const CAMPOS_CABECERA: CampoJson[] = (
  [
    ['id_tipo_localidad', 'integer'], ['id_edan_localidad_estado', 'integer'], ['tipo_localidad', 'string'],
    ['id_tipo_evento', 'integer'], ['id_departamento', 'integer'], ['id_provincia', 'integer'],
    ['id_municipio', 'integer'], ['fecha_llenado', 'string'], ['fecha_evento', 'string'], ['hora_evento', 'string'],
    ['total_poblacion_afectada', 'integer'], ['total_familias_afectadas', 'integer'],
    ['total_familias_damnificadas', 'integer'], ['id_local', 'string'], ['id_usuario', 'integer'],
    ['fecha_modificacion', 'string'], ['pendiente_actualizacion', 'boolean'], ['pendiente_eliminacion', 'boolean'],
    ['localidad', 'string']
  ] as ParJson[]
).map(([campo, tipo]) => ({ campo, tipo, opcional: true }))

/** Campos de la sección v2 en el mismo orden del swagger. */
export function estructuraJsonDeSeccion(seccion: string): CampoJson[] {
  return ESTRUCTURA_SECCIONES_JSON[seccion] ? [...ESTRUCTURA_SECCIONES_JSON[seccion]] : []
}

/** Nombre del array en la raíz del documento que guarda una sección v2. */
export function campoDocumentoDeSeccion(seccion: string): string | undefined {
  return SECCIONES_DOCUMENTO.find((s) => s.seccion === seccion)?.campo
}

/** Estructura JSON completa de la raíz: cabecera + flags `imp_*` + arrays por sección. */
export function camposDeDocumento(): CampoJson[] {
  return [
    ...CAMPOS_CABECERA,
    ...FLAGS_DOCUMENTO.map((campo) => ({ campo, tipo: 'boolean' as const, opcional: true })),
    ...SECCIONES_DOCUMENTO.map((s) => ({ campo: s.campo, tipo: 'array' as const, opcional: true, seccion: s.seccion }))
  ]
}

/* ---------- Cardinalidad por sección ---------- */

/** Relación del documento con la tabla de cada sección v2. */
export type RelacionSeccion = '1:1' | '1:N'

/**
 * Cardinalidad de cada sección en el modelo/SQLite (paridad con la app
 * Flutter): las 1:1 guardan UN registro por localidad (la app usa
 * `filas.first`); las 1:N guardan varios items (uno por grupo etario, tramo,
 * comunidad, cultivo, …).
 */
export const RELACION_SECCIONES: Record<string, RelacionSeccion> = {
  impacto_poblacion: '1:N',
  primera_respuesta: '1:1',
  establecimientos_salud: '1:N',
  necesidad_salud: '1:1',
  danos_viales: '1:N',
  danos_infra_publica: '1:N',
  servicios_basicos: '1:N',
  unidades_educativas: '1:N',
  danos_vivienda: '1:N',
  danos_agricultura: '1:N',
  danos_pecuarios: '1:N',
  infra_productiva: '1:N',
  proteccion: '1:N',
  necesidad_humanitaria: '1:1'
}

export function relacionDeSeccion(seccion: string): RelacionSeccion {
  return RELACION_SECCIONES[seccion] ?? '1:N'
}

/** Secciones que se guardan como objeto único en la localidad (1:1). */
export const SECCIONES_UNO_UNO: string[] = Object.entries(RELACION_SECCIONES)
  .filter(([, r]) => r === '1:1')
  .map(([s]) => s)

/** Secciones que se guardan como listas de items (1:N). */
export const SECCIONES_UNO_N: string[] = Object.entries(RELACION_SECCIONES)
  .filter(([, r]) => r === '1:N')
  .map(([s]) => s)

/* ---------- EDAN consolidado vs EDAN localidad ---------- */

export type NivelEdan = 'consolidado' | 'localidad'

export interface EdanNivelMeta {
  nivel: NivelEdan
  etiqueta: string
  tabla: string
  llave: string
  llaveWeb: string
  llaveJson: string
  estado: string
  /** FK hacia la cabecera (solo en `localidad`). */
  fk?: string
}

/**
 * Los DOS niveles del modelo EDAN (referencia: `CONSOLIDACION_EDAN.md`).
 * El CONSOLIDADO (`edan.edan`) es la CABECERA; la LOCALIDAD
 * (`edan.edan_localidades`) es el ÍTEM. Un consolidado agrupa N localidades a
 * través de `edan_localidades.id_edan → edan.id_edan` (FK nullable):
 * `id_edan = NULL` significa que la localidad es HUÉRFANA.
 *
 * Las secciones v2 (véase `RELACION_SECCIONES`) viven SIEMPRE en la
 * localidad; el consolidado solo las agrega (sumatorias).
 */
export const EDAN_NIVELES: Record<NivelEdan, EdanNivelMeta> = {
  consolidado: {
    nivel: 'consolidado',
    etiqueta: 'EDAN consolidado (cabecera)',
    tabla: 'edan.edan',
    llave: 'id_edan',
    llaveWeb: 'idEdan',
    llaveJson: 'id_edan',
    estado: 'id_estado'
  },
  localidad: {
    nivel: 'localidad',
    etiqueta: 'EDAN localidad (ítem)',
    tabla: 'edan.edan_localidades',
    llave: 'id_edan_localidad',
    llaveWeb: 'idLocalidad',
    llaveJson: 'id_edan_localidad',
    estado: 'id_edan_localidad_estado',
    fk: 'id_edan'
  }
}

/** Total del consolidado = SUMA de la localidad homónima vinculadas (snapshot). */
export const TOTALES_EDAN: ReadonlyArray<{ campo: string; campoWeb: string; etiqueta: string }> = [
  { campo: 'total_poblacion_afectada', campoWeb: 'totalPoblacionAfectada', etiqueta: 'Población afectada' },
  { campo: 'total_familias_afectadas', campoWeb: 'totalFamiliasAfectadas', etiqueta: 'Familias afectadas' },
  { campo: 'total_familias_damnificadas', campoWeb: 'totalFamiliasDamnificadas', etiqueta: 'Familias damnificadas' }
]

/**
 * Requisitos que DEBE cumplir una localidad para entrar a un consolidado
 * (doc `CONSOLIDACION_EDAN.md` §2.2): huérfana, aprobada por el UGR, del
 * mismo municipio y del mismo tipo de evento.
 */
export const REQUISITOS_CONSOLIDAR: ReadonlyArray<{ requisito: string; campo: string }> = [
  { requisito: 'Localidad huérfana (id_edan IS NULL)', campo: 'id_edan' },
  { requisito: 'Estado de localidad = aprobado', campo: 'id_edan_localidad_estado' },
  { requisito: 'Mismo municipio', campo: 'id_municipio' },
  { requisito: 'Mismo tipo de evento', campo: 'id_tipo_evento' }
]

/** Campos mínimos de una localidad para decidir su vínculo con un EDAN. */
export interface DocLocalidadV2 {
  id_edan?: unknown
  idEdan?: unknown
  es_huerfana?: unknown
  esHuerfana?: unknown
  id_edan_localidad_estado?: unknown
  idEdanLocalidadEstado?: unknown
  estado?: unknown
  estadoLocalidad?: unknown
  id_municipio?: unknown
  idMunicipio?: unknown
  id_tipo_evento?: unknown
  idTipoEvento?: unknown
}

function _idEdan(doc: DocLocalidadV2): unknown {
  return doc?.id_edan ?? doc?.idEdan
}

function _valorObjecto(o: unknown, clave: string): unknown {
  return typeof o === 'object' && o !== null ? (o as Record<string, unknown>)[clave] : undefined
}

/**
 * `true` si la localidad aún no pertenece a ningún EDAN consolidado.
 * Regla de la app rol 6 (`ugr_localidades_tab.dart`): huérfana =
 * `idEdan == null || idEdan == 0`. Si el servidor devuelve `es_huerfana`
 * (calculado, doc `CONSOLIDACION_EDAN.md` §2.1), se usa ese valor.
 */
export function esHuerfana(doc: DocLocalidadV2): boolean {
  const flagApi = doc?.es_huerfana ?? doc?.esHuerfana
  if (flagApi !== undefined && flagApi !== null) return Boolean(flagApi)
  const v = _idEdan(doc)
  return v === null || v === undefined || v === '' || v === 0
}

/** `true` si la localidad ya está vinculada a un EDAN cabecera (`id_edan > 0`). */
export function esConsolidada(doc: DocLocalidadV2): boolean {
  return !esHuerfana(doc)
}

/**
 * `true` si la localidad fue aprobada por el UGR (estado de localidad =
 * `aprobado`, id 3). Prerequisito para consolidar (app: `estadoLocalidad ==
 * UgrLocalidadEstado.aprobadoUgr`). `aprobado_ajuste` NO cuenta.
 */
export function esAprobadaUgr(doc: DocLocalidadV2): boolean {
  const id = Number(doc?.id_edan_localidad_estado ?? doc?.idEdanLocalidadEstado ?? 0)
  if (id > 0) return id === 3
  const nombre = (() => {
    if (typeof doc?.estado === 'string') return doc.estado
    const n = _valorObjecto(doc?.estado, 'nombre')
    return typeof n === 'string' ? n : ''
  })()
  const nombreLocalidad = typeof doc?.estadoLocalidad === 'string' ? doc.estadoLocalidad : ''
  const normalizado = (s: string) => s.replace(/[_\-\s]/g, '').toLowerCase()
  return normalizado(nombre) === 'aprobado' || normalizado(nombreLocalidad) === 'aprobado'
}

/** `true` si la localidad puede entrar a un EDAN: huérfana Y aprobada por el UGR. */
export function esConsolidable(doc: DocLocalidadV2): boolean {
  return esHuerfana(doc) && esAprobadaUgr(doc)
}

/**
 * Filtra localidades consolidables (huérfanas + aprobadas). Con `opts`
 * admite además exigir mismo municipio y/o tipo de evento (requisitos de
 * `CONSOLIDACION_EDAN.md` §2.2 y de `_toggleSeleccion` en la app rol 6).
 */
export function localidadesConsolidables(
  localidades: DocLocalidadV2[],
  opts: { idMunicipio?: unknown; idTipoEvento?: unknown } = {}
): DocLocalidadV2[] {
  return localidades.filter((l) => {
    if (!esConsolidable(l)) return false
    if (opts.idMunicipio !== undefined && Number(l?.id_municipio ?? l?.idMunicipio) !== Number(opts.idMunicipio)) return false
    if (opts.idTipoEvento !== undefined && Number(l?.id_tipo_evento ?? l?.idTipoEvento) !== Number(opts.idTipoEvento)) return false
    return true
  })
}

/** `true` si el documento parece una cabecera consolidada (tiene `codigo_edan`/`localidades`). */
export function esDocumentoConsolidado(doc: Record<string, unknown>): boolean {
  return 'codigo_edan' in doc || 'codigoEdan' in doc || Array.isArray(doc.localidades)
}

/** `true` si el documento parece una localidad (tiene `id_edan_localidad`). */
export function esDocumentoLocalidad(doc: Record<string, unknown>): boolean {
  return 'id_edan_localidad' in doc || 'idLocalidad' in doc
}

/* ---------- Grupos activos derivados de las secciones ---------- */

export interface GrupoActivo {
  clave: string
  etiqueta: string
  pagina: string
  activo: boolean
}

/**
 * `true` si una sección v2 está activa en un documento de localidad (ya
 * normalizado a camelCase). Una sección activa = flag fino `imp_*` de la
 * sección (`SECCION_FLAGS[seccion][0]`, el que gobierna su
 * inclusión/exclusión en el documento) es `true`, ó trae datos reales
 * (array 1:N con ítems / objeto 1:1 con contenido). Los flags gruesos
 * compartidos (`imp_poblacion`, `imp_necesidades`, …) no se usan aquí:
 * son ambiguos entre secciones.
 */
export function seccionActivaEnDocumento(reporte: Record<string, unknown>, seccion: string): boolean {
  const flags = SECCION_FLAGS[seccion] ?? []
  const fino = flags[0]
  if (fino) {
    const finoCamel = _snakeToCamel(fino)
    if (reporte[finoCamel] === true || reporte[fino] === true) return true
  }
  const campo = campoDocumentoDeSeccion(seccion)
  if (!campo) return false
  const camel = _snakeToCamel(campo)
  const valor = reporte[camel] ?? reporte[campo]
  if (Array.isArray(valor)) return valor.length > 0
  return valor !== null && valor !== undefined && typeof valor === 'object' && Object.keys(valor as Record<string, unknown>).length > 0
}

/**
 * Arma el true/false de cada GRUPO según sus secciones: un grupo está activo
 * si ALGUNA de las secciones que lo componen está activa. No depende de los
 * flags "agrupado" legacy (`imp_poblacion`, …), sino de las secciones reales.
 */
export function gruposActivosDeDocumento(reporte: Record<string, unknown>): GrupoActivo[] {
  return GRUPO_LIST.map((g) => ({
    clave: g.clave,
    etiqueta: g.etiqueta,
    pagina: g.pagina,
    activo: g.secciones.some((sec) => seccionActivaEnDocumento(reporte, sec))
  }))
}

/* ---------- Matriz de grupos por localidad (agregación reutilizable) ---------- */

export interface SeccionMatriz {
  clave: string
  activo: boolean
  localidades: Record<string, boolean>
}

export interface GrupoMatriz {
  clave: string
  etiqueta: string
  pagina: string
  totalSecciones: number
  seccionesActivas: number
  activo: boolean
  secciones: SeccionMatriz[]
  datos?: Record<string, any>
}

export interface MatrizSecciones {
  localidades: string[]
  totalGruposActivos: number
  grupos: GrupoMatriz[]
}

export interface CatalogosAgregacion {
  gruposEtario?: Array<{ id: number; nombre: string }>
  serviciosBasicos?: Array<{ key: string; name: string }>
  proteccion?: Array<{ id: number; nombre: string }>
  humanitariasIzq?: Array<[string, string, string]>
  humanitariasDer?: Array<[string, string, string]>
}

function _catalogosPorDefecto(): CatalogosAgregacion {
  return {
    gruposEtario: [
      { id: 1, nombre: 'Niño (a) 0-5 años' },
      { id: 2, nombre: 'Escolar de 6-18 años' },
      { id: 3, nombre: 'Adulto de 19-60 años' },
      { id: 4, nombre: 'Adulto mayor de 60 años adelante' }
    ],
    serviciosBasicos: [
      { key: 'energia_electrica', name: 'Luz eléctrica' },
      { key: 'agua_potable', name: 'Agua Potable' },
      { key: 'alcantarillado', name: 'Alcantarillado' },
      { key: 'gas_domiciliario', name: 'Gas domiciliario' },
      { key: 'telecomunicaciones', name: 'Telecomunicaciones' }
    ],
    proteccion: [
      { id: 1, nombre: 'Niñas y Niños' },
      { id: 2, nombre: 'Adolescentes' },
      { id: 3, nombre: 'Mujeres Lactantes' },
      { id: 4, nombre: 'Mujeres Embarazadas' },
      { id: 5, nombre: 'Adultos Mayores' },
      { id: 6, nombre: 'Per. con Discapacidad' },
      { id: 7, nombre: 'Per. con Enfermedad Inhabilitante' }
    ],
    humanitariasIzq: [
      ['alimentos', 'Alimentos', 'obs_alimentos'],
      ['refugio_vivienda', 'Refugio y Vivienda', 'obs_refugio_vivienda'],
      ['ropa_cama', 'Ropa de Cama', 'obs_ropa_cama'],
      ['articulos_higiene', 'Artículos de Higiene', 'obs_articulos_higiene'],
      ['articulos_cocina', 'Artículos de Cocina', 'obs_articulos_cocina']
    ],
    humanitariasDer: [
      ['prendas_vestir', 'Prendas de Vestir', 'obs_prendas_vestir'],
      ['herramientas', 'Herramientas y Accesorios', 'obs_herramientas'],
      ['almacenamiento_agua', 'Almacenamiento de Agua', 'obs_almacenamiento_agua'],
      ['banos', 'Baños', 'obs_banos']
    ]
  }
}

const CLAVES_META = new Set([
  'id_seccion', 'idSeccion', 'fecha_modificacion', 'fechaModificacion',
  'id_localidad', 'idLocalidad', 'id_edan_localidad', 'idEdanLocalidad'
])

function _leerItem(item: any, campo: string): unknown {
  return item?.[campo] ?? item?.[_snakeToCamel(campo)]
}

function _num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function _join(lista?: Array<string | null | undefined>): string {
  const unicos = new Set((lista ?? []).map((s) => String(s ?? '').trim()).filter(Boolean))
  return [...unicos].join('; ')
}

function _itemTieneDatos(item: any): boolean {
  if (!item || typeof item !== 'object') return false
  return Object.entries(item).some(([k, v]) => {
    if (CLAVES_META.has(k)) return false
    if (v === null || v === undefined) return false
    if (typeof v === 'string') return v.trim() !== ''
    if (typeof v === 'number') return v !== 0
    if (Array.isArray(v)) return v.length > 0
    if (typeof v === 'object') return Object.keys(v).length > 0
    return true
  })
}

function _flattenItems(localidades: Record<string, any>[], seccion: string): any[] {
  const campo = campoDocumentoDeSeccion(seccion) ?? seccion
  const vistos = new Set<string>()
  const out: any[] = []
  for (const loc of localidades || []) {
    const valor = _leerItem(loc, campo)
    const items = Array.isArray(valor) ? valor : valor && typeof valor === 'object' ? [valor] : []
    for (const it of items) {
      if (!_itemTieneDatos(it)) continue
      const id = it?.id_seccion ?? it?.idSeccion
      if (id !== undefined && id !== null) {
        if (vistos.has(String(id))) continue
        vistos.add(String(id))
      }
      out.push(it)
    }
  }
  return out
}

function _flagFinoExplicito(reporte: Record<string, any>, seccion: string): boolean | undefined {
  const flags = SECCION_FLAGS[seccion] ?? []
  const fino = flags[0]
  if (!fino) return undefined
  if (reporte[fino] === true || reporte[fino] === false) return reporte[fino] === true
  const camel = _snakeToCamel(fino)
  if (reporte[camel] === true || reporte[camel] === false) return reporte[camel] === true
  return undefined
}

function _seccionActivaFina(reporte: Record<string, any>, seccion: string): boolean {
  const explicito = _flagFinoExplicito(reporte, seccion)
  if (explicito !== undefined) return explicito
  const campo = campoDocumentoDeSeccion(seccion)
  if (!campo) return false
  const valor = _leerItem(reporte, campo)
  if (Array.isArray(valor)) return valor.some((it) => _itemTieneDatos(it))
  if (valor && typeof valor === 'object') return _itemTieneDatos(valor)
  return false
}

function _agregarSeccion(
  seccion: string,
  localidades: Record<string, any>[],
  cat: CatalogosAgregacion
): any {
  switch (seccion) {
    case 'impacto_poblacion': {
      const filas = (cat.gruposEtario ?? []).map((g) => ({
        id: g.id,
        nombre: g.nombre,
        fallecidos: 0,
        heridos: 0,
        desaparecidos: 0,
        observaciones: ''
      }))
      const obs: Record<number, string[]> = {}
      for (const it of _flattenItems(localidades, 'impacto_poblacion')) {
        const id = Number(_leerItem(it, 'id_grupo_etario'))
        const fila = filas.find((f) => f.id === id)
        if (!fila) continue
        fila.fallecidos += _num(_leerItem(it, 'fallecidos'))
        fila.heridos += _num(_leerItem(it, 'heridos'))
        fila.desaparecidos += _num(_leerItem(it, 'desaparecidos'))
        const o = String(_leerItem(it, 'observaciones') ?? '').trim()
        if (o) (obs[id] ??= []).push(o)
      }
      filas.forEach((f) => { f.observaciones = _join(obs[f.id]) })
      return filas
    }
    case 'primera_respuesta': {
      const out: any = { busqueda: false, salvamento: false, evacuacion: false, observaciones: '' }
      const obs: string[] = []
      for (const loc of localidades || []) {
        const valor = _leerItem(loc, 'necesidad_primera_respuesta')
        const pr = Array.isArray(valor) ? valor[0] : valor
        if (!pr) continue
        if (pr.busqueda) out.busqueda = true
        if (pr.salvamento) out.salvamento = true
        if (pr.evacuacion) out.evacuacion = true
        if (String(pr.observaciones || '').trim()) obs.push(String(pr.observaciones).trim())
      }
      out.observaciones = _join(obs)
      return out
    }
    case 'necesidad_salud': {
      const filas = (localidades || []).map((loc) => {
        const valor = _leerItem(loc, 'necesidad_salud')
        const ns = Array.isArray(valor) ? valor[0] : valor
        return {
          id_edan_localidad: loc?.id_edan_localidad ?? loc?.idEdanLocalidad ?? null,
          localidad: String(loc?.localidad ?? loc?.localidad_nombre ?? '').trim(),
          numero_personas: _num(ns ? _leerItem(ns, 'numero_personas') : 0),
          otras_necesidades: ns ? String(_leerItem(ns, 'otras_necesidades') ?? '').trim() : '',
          observaciones: ns ? String(_leerItem(ns, 'observaciones') ?? '').trim() : ''
        }
      })
      return { localidades: filas, total_personas: filas.reduce((acc, f) => acc + f.numero_personas, 0) }
    }
    case 'danos_agricultura': {
      const items = _flattenItems(localidades, 'danos_agricultura')
      return {
        items,
        totales_agricultura: {
          hectareas_afectadas: items.reduce((acc, it) => acc + _num(_leerItem(it, 'hectareas_afectadas')), 0),
          hectareas_perdidas: items.reduce((acc, it) => acc + _num(_leerItem(it, 'hectareas_perdidas')), 0)
        }
      }
    }
    case 'servicios_basicos': {
      const filas = (cat.serviciosBasicos ?? []).map((s) => ({
        key: s.key,
        name: s.name,
        dano_parcial: false,
        dano_total: false,
        necesidades: '',
        observaciones: ''
      }))
      const nec: Record<string, string[]> = {}
      const obs: Record<string, string[]> = {}
      for (const it of _flattenItems(localidades, 'servicios_basicos')) {
        const tipo = String(_leerItem(it, 'tipo') ?? '')
        const fila = filas.find((f) => f.key === tipo)
        if (!fila) continue
        if (it.dano_parcial) fila.dano_parcial = true
        if (it.dano_total) fila.dano_total = true
        const n = String(_leerItem(it, 'necesidades_inmediatas') ?? '').trim()
        const o = String(_leerItem(it, 'observaciones') ?? '').trim()
        if (n) (nec[tipo] ??= []).push(n)
        if (o) (obs[tipo] ??= []).push(o)
      }
      filas.forEach((f) => { f.necesidades = _join(nec[f.key]); f.observaciones = _join(obs[f.key]) })
      return filas
    }
    case 'proteccion': {
      const filas = (cat.proteccion ?? []).map((g) => ({
        id: g.id,
        nombre: g.nombre,
        mujeres: 0,
        hombres: 0,
        total: 0,
        apoyo_psicologico: false,
        reposicion_documentos: false,
        observaciones: ''
      }))
      const obs: Record<number, string[]> = {}
      for (const it of _flattenItems(localidades, 'proteccion')) {
        const id = Number(_leerItem(it, 'id_grupo_vulnerable_catalogo') ?? _leerItem(it, 'id_grupo_vulnerable'))
        const fila = filas.find((f) => f.id === id)
        if (!fila) continue
        fila.mujeres += _num(_leerItem(it, 'mujeres'))
        fila.hombres += _num(_leerItem(it, 'hombres'))
        if (it.apoyo_psicologico) fila.apoyo_psicologico = true
        if (it.reposicion_documentos) fila.reposicion_documentos = true
        const o = String(_leerItem(it, 'observaciones') ?? '').trim()
        if (o) (obs[id] ??= []).push(o)
      }
      filas.forEach((f) => { f.total = f.mujeres + f.hombres; f.observaciones = _join(obs[f.id]) })
      return filas
    }
    case 'necesidad_humanitaria': {
      const out: any = {}
      ;[...(cat.humanitariasIzq ?? []), ...(cat.humanitariasDer ?? [])].forEach(([key, name, _obsKey]) => {
        out[key] = { key, name, active: false, observaciones: '' }
      })
      const obs: Record<string, string[]> = {}
      for (const loc of localidades || []) {
        const valor = _leerItem(loc, 'necesidad_humanitaria')
        const nh = Array.isArray(valor) ? valor[0] : valor
        if (!nh) continue
        for (const k of Object.keys(out)) {
          if (nh[k] === true) out[k].active = true
          const o = String(nh[`obs_${k}`] || '').trim()
          if (o) (obs[k] ??= []).push(o)
        }
      }
      Object.keys(out).forEach((k) => { out[k].observaciones = _join(obs[k]) })
      return out
    }
    default: {
      return _flattenItems(localidades, seccion)
    }
  }
}

export function agregarDatosDeGrupo(
  clave: string,
  localidades: Record<string, any>[],
  catalogos?: CatalogosAgregacion
): Record<string, any> {
  const cat: CatalogosAgregacion = { ..._catalogosPorDefecto(), ...(catalogos || {}) }
  const list = localidades || []
  const datos: Record<string, any> = {}
  for (const seccion of seccionesDeGrupo(clave)) {
    const activa = list.length > 0 && list.some((loc) => _seccionActivaFina(loc, seccion))
    if (activa) datos[seccion] = _agregarSeccion(seccion, list, cat)
  }
  return datos
}

export function matrizGruposPorLocalidad(
  localidades: Record<string, any>[],
  catalogos?: CatalogosAgregacion
): MatrizSecciones {
  const list = localidades || []
  const etiquetas = list.map((loc, i) => {
    const cab = (loc as any)?.cabecera || {}
    const n = String(loc?.localidad ?? loc?.localidad_nombre ?? cab?.localidad ?? cab?.nombre_localidad ?? '').trim()
    return n || `Localidad ${i + 1}`
  })
  const grupos = GRUPO_LIST.map((g) => {
    const secciones: SeccionMatriz[] = g.secciones.map((sec) => {
      const porLoc: Record<string, boolean> = {}
      list.forEach((loc, i) => { porLoc[etiquetas[i]] = _seccionActivaFina(loc, sec) })
      const activo = list.length > 0 && Object.values(porLoc).some(Boolean)
      return { clave: sec, activo, localidades: porLoc }
    })
    const activo = secciones.some((s) => s.activo)
    const grupo: GrupoMatriz = {
      clave: g.clave,
      etiqueta: g.etiqueta,
      pagina: g.pagina,
      totalSecciones: g.secciones.length,
      seccionesActivas: secciones.filter((s) => s.activo).length,
      activo,
      secciones
    }
    if (activo) grupo.datos = agregarDatosDeGrupo(g.clave, list, catalogos)
    return grupo
  })
  return {
    localidades: etiquetas,
    totalGruposActivos: grupos.filter((g) => g.activo).length,
    grupos
  }
}

/* ---------- Deserialización del documento localidad (paridad app models/edan.dart) ---------- */

/**
 * Estados de LOCALIDAD (`edan.edan_localidades_estado.nombre`). Referencia:
 * `CONSOLIDACION_EDAN.md` §1 + `UgrLocalidadEstado` de la app (ids 1-6).
 * Nombres alineados a los que consume la web (`ESTADO_FILTRO_MAP`).
 */
export const ESTADOS_LOCALIDAD_EDAN: Record<number, string> = {
  1: 'Borrador',
  2: 'Enviado UGR',
  3: 'Aprobado',
  4: 'Rechazado UGR',
  5: 'Aprobado con ajustes',
  6: 'En revisión'
}

/** Estados de EDAN cabecera (`edan.estado_edan`). */
export const ESTADOS_EDAN: Record<number, string> = {
  1: 'Borrador',
  2: 'Enviado',
  3: 'Aprobado',
  4: 'Rechazado',
  5: 'Cerrado',
  6: 'En revisión'
}

/** Nombre web del estado de localidad a partir del id (1-6). */
export function nombreEstadoLocalidad(id: unknown): string | undefined {
  const n = Number(id)
  return Number.isInteger(n) && n in ESTADOS_LOCALIDAD_EDAN ? ESTADOS_LOCALIDAD_EDAN[n] : undefined
}

/** Alias de nombre de estado localidad por nombre normalizado del server. */
const NOMBRES_ESTADO_LOCALIDAD_ALIAS: Record<string, string> = {
  borrador: 'Borrador',
  enviadougr: 'Enviado UGR',
  enrevision: 'En revisión',
  enrevisión: 'En revisión',
  aprobado: 'Aprobado',
  rechazadougr: 'Rechazado UGR',
  aprobadoajusteugr: 'Aprobado con ajustes'
}

function _snakeToCamel(s: string): string {
  return s.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())
}

function _val(doc: Record<string, unknown>, ...nombres: string[]): unknown {
  for (const n of nombres) {
    const v = doc[n]
    if (v !== undefined) return v
  }
  return undefined
}

function _esObj(v: unknown, descartarArray = true): boolean {
  return v !== null && typeof v === 'object' && (descartarArray ? !Array.isArray(v) : true)
}

/** `true` si un objeto 1:1 no porta ningún valor sustantivo (solo metadatos/ceros). */
function _1a1Vacio(v: unknown): boolean {
  if (v === null || v === undefined || typeof v !== 'object' || Array.isArray(v)) return v === null || v === undefined
  for (const k of Object.keys(v)) {
    if (k === 'id_seccion' || k === 'fecha_modificacion') continue
    const campoVal = (v as Record<string, unknown>)[k]
    if (campoVal !== null && campoVal !== undefined && campoVal !== '' && campoVal !== 0 && campoVal !== false) return false
  }
  return true
}

/**
 * Deserializa un documento "EDAN localidad" (respuesta de `/documento`,
 * `mis-reportes` o `municipio/{id}`, v1 o v2) al shape canónico camelCase que
 * consume la web. Paridad con `EdanLocalidad.fromJson` de la app:
 *
 * - **1:1** (`primera_respuesta`, `necesidad_salud`, `necesidad_humanitaria`):
 *   objeto único; si el server las devuelve como array (1 ítem) se desenvuelve.
 * - **1:N**: array; si viene un único objeto (con `id_seccion`) se envuelve.
 * - **estado**: `estado_localidad`/`estado` {id, nombre} ó `id_edan_localidad_estado`.
 * - **id_edan**: del FK o del objeto anidado `edan.id_edan`.
 * - **nombre**: `localidad`/`nombre`/`comunidad`; responsable desde
 *   `responsable` ó `usuario` (nombre/cargo/fono/correo).
 * - Emite además alias snake (`tipo_evento`, `departamento`, …) que siguen
 *   leyendo listados y detalle existentes.
 */
export function normalizarLocalidadDocumento(doc: Record<string, unknown>): Record<string, unknown> {
  // Camps todos los keys a camelCase (recursivo) para tolerar payloads v1/v2 y
  // cualquier terminal que NO esté pre-camelizado (p. ej. obtenerDocumento).
  const c = toCamelCase(doc ?? {}) as Record<string, unknown>
  const out: Record<string, unknown> = { ...c }

  /* ---------- IDs cabecera ---------- */
  const idLocalidad = Number(_val(c, 'id_edan_localidad', 'idEdanLocalidad', 'id_localidad', 'idLocalidad') ?? 0) || 0
  if (idLocalidad) {
    out.id_reporte = idLocalidad
    out.id_edan_localidad = idLocalidad
    out.idEdanLocalidad = idLocalidad
  }

  const edanObj = _esObj(_val(c, 'edan')) ? (_val(c, 'edan') as Record<string, unknown>) : {}
  const idEdan = _val(c, 'id_edan', 'idEdan') ?? edanObj.id_edan
  if (idEdan !== undefined && idEdan !== null) {
    out.idEdan = Number(idEdan) || idEdan
    out.id_edan = idEdan
  }

  const idUsuario = _val(c, 'id_usuario', 'idUsuario')
  if (idUsuario !== undefined && idUsuario !== null) {
    out.idUsuario = Number(idUsuario) || idUsuario
    out.id_usuario = out.idUsuario
  }

  const idEstadoLocalidad = _val(c, 'id_edan_localidad_estado', 'idEdanLocalidadEstado')
  if (idEstadoLocalidad !== undefined && idEstadoLocalidad !== null) {
    out.idEdanLocalidadEstado = Number(idEstadoLocalidad) || idEstadoLocalidad
    out.id_edan_localidad_estado = out.idEdanLocalidadEstado
  }

  /* ---------- Nombre (comunidad/localidad) ---------- */
  const nombreRaw = _val(c, 'localidad', 'nombre', 'comunidad')
  const nombre = typeof nombreRaw === 'string' ? nombreRaw : ''
  if (nombre) {
    out.localidad = nombre
    out.nombre = nombre
    out.comunidad = nombre
  }

  /* ---------- Estado (badge/filtros) ---------- */
  const estadoObj = _val(c, 'estado_localidad', 'estadoLocalidad', 'estado')
  let estado: { id_estado: number; nombre: string } | undefined
  if (_esObj(estadoObj, false)) {
    const e = estadoObj as Record<string, unknown>
    const id = Number(e.id_edan_localidad_estado ?? e.id_edan_localidad_estado_id ?? e.id ?? e.id_estado ?? idEstadoLocalidad ?? 0)
    const nombreEstado = e.nombre ?? e.nombre_estado
    const idOk = Number.isInteger(id) && id > 0
    const nombreFinal = (() => {
      if (typeof nombreEstado === 'string' && nombreEstado.trim()) {
        const alias = NOMBRES_ESTADO_LOCALIDAD_ALIAS[nombreEstado.replace(/[\s_-]/g, '').toLowerCase()]
        return alias ?? nombreEstado
      }
      return idOk ? (nombreEstadoLocalidad(id) ?? 'Borrador') : undefined
    })()
    if (nombreFinal) estado = { id_estado: idOk ? id : 1, nombre: nombreFinal }
  } else if (typeof estadoObj === 'string' && estadoObj.trim()) {
    const id = Number(idEstadoLocalidad ?? 0)
    const alias = NOMBRES_ESTADO_LOCALIDAD_ALIAS[estadoObj.replace(/[\s_-]/g, '').toLowerCase()]
    estado = {
      id_estado: Number.isInteger(id) && id > 0 ? id : 1,
      nombre: alias ?? nombreEstadoLocalidad(id) ?? estadoObj.trim()
    }
  } else if (idEstadoLocalidad !== undefined && idEstadoLocalidad !== null) {
    const id = Number(idEstadoLocalidad)
    estado = {
      id_estado: Number.isInteger(id) && id > 0 ? id : 1,
      nombre: nombreEstadoLocalidad(id) ?? 'Borrador'
    }
  }
  if (estado) out.estado = estado

  /* ---------- Secciones: normalización por cardinalidad ---------- */
  for (const { campo, seccion } of SECCIONES_DOCUMENTO) {
    const camel = _snakeToCamel(campo)
    const valor = _val(c, campo, camel)
    if (valor === undefined || valor === null) {
      delete out[camel]
      continue
    }
    if (relacionDeSeccion(seccion) === '1:1') {
      const obj = Array.isArray(valor) ? (valor.length ? valor[0] : null) : valor
      out[camel] = _1a1Vacio(obj) ? null : obj
    } else if (Array.isArray(valor)) {
      out[camel] = valor
    } else if (_esObj(valor)) {
      const o = valor as Record<string, unknown>
      out[camel] = 'id_seccion' in o || 'idSeccion' in o ? [o] : Object.keys(o).length ? [o] : []
    } else {
      out[camel] = valor
    }
  }

  /* ---------- Preservar flags imp_* en snake_case (para flagsDeGrupo/grupoTieneDatos) ---------- */
  for (const key of Object.keys(out)) {
    if (/^imp[A-Z]/.test(key)) {
      const snake = key.replace(/([A-Z])/g, '_$1').toLowerCase()
      if (!(snake in out)) out[snake] = out[key]
    }
  }

  /* ---------- Relaciones geográficas / evento ---------- */
  const tipoEvento = _val(c, 'tipo_evento', 'tipoEvento')
  if (_esObj(tipoEvento)) {
    out.tipoEvento = tipoEvento
    out.tipo_evento = tipoEvento
    const tNombre = (tipoEvento as Record<string, unknown>).nombre
    if (typeof tNombre === 'string') {
      out.tipoEventoNombre = tNombre
      out.tipo_evento_nombre = tNombre
    }
  } else {
    const tNombre = _val(c, 'tipo_evento_nombre', 'tipoEventoNombre')
    if (typeof tNombre === 'string') {
      out.tipoEventoNombre = tNombre
      out.tipo_evento_nombre = tNombre
    }
  }

  for (const g of ['departamento', 'provincia', 'municipio'] as const) {
    const geo = _val(c, g)
    if (_esObj(geo)) {
      out[g] = geo
      const gNombre = (geo as Record<string, unknown>).nombre
      if (typeof gNombre === 'string') out[`${g}_nombre`] = gNombre
    }
  }

  /* ---------- Responsable (form) ---------- */
  const responsableRaw = _val(c, 'responsable')
  const usuarioRaw = _val(c, 'usuario')
  if (_esObj(responsableRaw)) {
    const r = responsableRaw as Record<string, unknown>
    out.responsable = {
      nombre: String(r.nombre ?? ''),
      cargo: String(r.cargo ?? ''),
      fono: String(r.fono ?? r.celular ?? r.telefono ?? ''),
      correo: String(r.correo ?? '')
    }
  } else if (_esObj(usuarioRaw)) {
    const u = usuarioRaw as Record<string, unknown>
    out.responsable = {
      nombre: String(u.nombre ?? ''),
      cargo: String(u.cargo ?? ''),
      fono: String(u.celular ?? u.telefono ?? u.fono ?? ''),
      correo: String(u.correo ?? u.correo_electronico ?? '')
    }
  }

  /* ---------- Aplanar objetos catálogo en ítems 1:N ----------
   * Barrido genérico: recorre TODOS los arrays de `out` y reemplaza
   * cualquier campo que sea un objeto con `{nombre}` por su string.
   * Cubre especie, raza, tipo, tipoCultivo, grupo, etc. sin importar
   * el nombre del campo. */
  for (const key of Object.keys(out)) {
    const val = out[key]
    if (!Array.isArray(val)) continue
    for (const item of val) {
      if (!_esObj(item)) continue
      const rec = item as Record<string, unknown>
      for (const fk of Object.keys(rec)) {
        const v = rec[fk]
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
          const o = v as Record<string, unknown>
          const n = o.nombre ?? o.nombre_grupo ?? o.nombre_establecimiento ?? o.nombre_grupo_vulnerable ?? ''
          if (typeof n === 'string' && n.trim()) rec[fk] = n.trim()
        }
      }
    }
  }

  /* ---------- Alias snake/camel de cabecera (compat listados) ---------- */
  const ALIASES: ReadonlyArray<readonly [string, string]> = [
    ['id_tipo_evento', 'idTipoEvento'],
    ['id_municipio', 'idMunicipio'],
    ['id_provincia', 'idProvincia'],
    ['id_departamento', 'idDepartamento'],
    ['id_tipo_localidad', 'idTipoLocalidad'],
    ['total_poblacion_afectada', 'totalPoblacionAfectada'],
    ['total_familias_afectadas', 'totalFamiliasAfectadas'],
    ['total_familias_damnificadas', 'totalFamiliasDamnificadas'],
    ['fecha_evento', 'fechaEvento'],
    ['fecha_llenado', 'fechaLlenado'],
    ['hora_evento', 'horaEvento'],
    ['fecha_modificacion', 'fechaModificacion'],
    ['fecha_reporte', 'fechaReporte'],
    ['id_local', 'idLocal']
  ]
  for (const [snake, camel] of ALIASES) {
    const valor = _val(c, snake, camel)
    if (valor !== undefined && valor !== null) {
      out[camel] = valor
      out[snake] = valor
    }
  }

  out.es_huerfana = esHuerfana(c as DocLocalidadV2)
  out.esConsolidada = esConsolidada(c as DocLocalidadV2)

  return out
}

/* ---------- Preguntas / labels de cada campo (fuente: Flutter wizard pages) ---------- */

/**
 * Labels legibles de cada campo por sección, extraídas de los enunciados
 * del wizard Flutter (edan_page04.dart … edan_page11.dart).
 * Usado en ReporteDetailView para mostrar el contexto de cada campo.
 */
export const PREGUNTAS_SECCIONES: Record<string, Record<string, string>> = {
  establecimientos_salud: {
    nombre_establecimiento: 'Nombre del establecimiento',
    comunidad: 'Localidad',
    nivel_atencion: 'Nivel de atención',
    dano_parcial: 'Nivel de daño en la infraestructura',
    dano_total: 'Nivel de daño en la infraestructura',
    medicos_afectados: 'No. Médicos afectados',
    enfermeras_afectadas: 'No. Enfermeras afectadas',
    otros_afectados: 'No. Otros afectados',
    observaciones: 'Observaciones',
    coordenada_lat: 'Ubicación GPS',
    fotografia: 'Evidencia fotográfica',
  },
  necesidad_salud: {
    botiquines: '¿Se requiere botiquín?',
    numero_personas: 'No. Personas que requieren atención inmediata',
    otras_necesidades: 'Otras necesidades',
    observaciones: 'Observaciones',
  },
  danos_viales: {
    via: 'Tipo de vía o puente',
    puenta: 'Tipo de vía o puente',
    tramo: 'Tramo',
    dano_parcial: 'Tipo de daño',
    dano_total: 'Tipo de daño',
    km_danio: 'No. Km de daño',
    necesidades_inmediatas: 'Necesidades inmediatas',
    observaciones: 'Observaciones',
    coordenada_lat: 'Ubicación GPS',
    fotografia: 'Evidencia fotográfica',
  },
  danos_infra_publica: {
    comunidad: 'Localidad',
    tipo_estructura: 'Tipo de estructura',
    dano_parcial: 'Magnitud de daño',
    dano_total: 'Magnitud de daño',
    observaciones: 'Observaciones',
    coordenada_lat: 'Ubicación GPS',
    fotografia: 'Evidencia fotográfica',
  },
  servicios_basicos: {
    tipo: 'Servicio',
    dano_parcial: 'Magnitud de daño',
    dano_total: 'Magnitud de daño',
    necesidades_inmediatas: 'Necesidades inmediatas',
    observaciones: 'Observaciones',
    coordenada_lat: 'Ubicación GPS',
    fotografia: 'Evidencia fotográfica',
  },
  unidades_educativas: {
    nombre_establecimiento: 'Nombre del establecimiento',
    comunidad: 'Localidad',
    dano_parcial: 'Nivel de daño',
    dano_total: 'Nivel de daño',
    suspension_clases: '¿Se presentó suspensión de clases?',
    perdida_material: '¿Se presentó pérdida de material educativo?',
    funciona_albergue: '¿Funciona como albergue?',
    estudiantes: 'No. Estudiantes',
    profesores: 'No. Profesores',
    administrativos: 'No. Administrativos',
    total_afectados: 'Total',
    observaciones: 'Observaciones',
    coordenada_lat: 'Ubicación GPS',
    fotografia: 'Evidencia fotográfica',
  },
  danos_vivienda: {
    comunidad: 'Localidad',
    dano_parcial: 'No. Viviendas con daño parcial',
    dano_total: 'No. Viviendas con daño total',
    necesidades_inmediatas: 'Necesidades inmediatas',
    observaciones: 'Observaciones',
    coordenada_lat: 'Ubicación GPS',
    fotografia: 'Evidencia fotográfica',
  },
  danos_agricultura: {
    tipo_cultivo: 'Tipo de cultivo',
    hectareas_afectadas: 'No. Hectáreas afectadas',
    hectareas_perdidas: 'No. Hectáreas perdidas',
    necesidades_inmediatas: 'Necesidades inmediatas',
    observaciones: 'Observaciones',
    coordenada_lat: 'Ubicación GPS',
    fotografia: 'Evidencia fotográfica',
  },
  danos_pecuarios: {
    especie: 'Especie',
    raza: 'Raza',
    animales_afectados: 'No. Animales afectados',
    animales_muertos: 'No. Animales muertos',
    necesidades_inmediatas: 'Necesidades inmediatas',
    coordenada_lat: 'Ubicación GPS',
    fotografia: 'Evidencia fotográfica',
  },
  infra_productiva: {
    tipo: 'Tipo',
    dano_parcial: 'No. Daño parcial',
    dano_total: 'No. Daño total',
    coordenada_lat: 'Ubicación GPS',
    fotografia: 'Evidencia fotográfica',
  },
  proteccion: {
    grupo: 'Grupo vulnerable',
    mujeres: 'No. Mujeres',
    hombres: 'No. Hombres',
    total: 'Total',
    apoyo_psicologico: '¿Requiere apoyo psicosocial?',
    reposicion_documentos: '¿Requiere reposición de documento de identidad?',
    observaciones: 'Observaciones',
  },
  necesidad_humanitaria: {
    alimentos: 'Alimentos',
    refugio_vivienda: 'Refugio / vivienda',
    ropa_cama: 'Ropa de cama',
    articulos_higiene: 'Artículos de higiene',
    articulos_cocina: 'Artículos de cocina',
    prendas_vestir: 'Prendas de vestir',
    herramientas: 'Herramientas',
    almacenamiento_agua: 'Almacenamiento de agua',
    banos: 'Baños',
    obs_alimentos: 'Observaciones - Alimentos',
    obs_refugio_vivienda: 'Observaciones - Refugio / vivienda',
    obs_ropa_cama: 'Observaciones - Ropa de cama',
    obs_articulos_higiene: 'Observaciones - Artículos de higiene',
    obs_articulos_cocina: 'Observaciones - Artículos de cocina',
    obs_prendas_vestir: 'Observaciones - Prendas de vestir',
    obs_herramientas: 'Observaciones - Herramientas',
    obs_almacenamiento_agua: 'Observaciones - Almacenamiento de agua',
    obs_banos: 'Observaciones - Baños',
  },
  impacto_poblacion: {
    rango: 'Grupo etario',
    fallecidos: 'No. Fallecidos',
    heridos: 'No. Heridos',
    desaparecidos: 'No. Desaparecidos',
    observaciones: 'Observaciones',
  },
  primera_respuesta: {
    busqueda: 'Búsqueda y rescate',
    salvamento: 'Salvamento',
    evacuacion: 'Evacuación',
    observaciones: 'Observaciones',
  },
}