import { apiV2 } from './config'

/**
 * Endpoints de resumen del dashboard EDAN (v2):
 *   GET /edan/resumen/formularios/contadores
 *   GET /edan/resumen/formularios/graficas
 *
 * NOTA de alcance: el backend NO aplica scope por rol en estos dos GET
 * (resumen "sin scope por rol"); el cliente SIEMPRE envía el alcance del
 * usuario (`alcanceResumen()` + `alcancePropioParams()`), filtros AND con
 * fechas en `YYYY-MM-DD` puro. Verificado en vivo 2026-10-21.
 */

/** Fila de agregación `{label,value,color,porcentaje}` (tolerado en varias formas). */
export interface ItemConteo {
  label: string | null
  value: number
  color?: string
  porcentaje?: number
}

export interface ContadoresFormularios {
  nivel?: string
  /** total, huerfanas, consolidadas, aprobadas, pendientes_*, con_foto, poblacion_afectada, familias_*, edan_vinculados… */
  totales: Record<string, number>
  cobertura?: Record<string, number>
  periodo?: Record<string, string | null>
  por_estado: ItemConteo[]
  por_grupo: ItemConteo[]
  por_tipo_evento: ItemConteo[]
  por_departamento: ItemConteo[]
  por_municipio: ItemConteo[]
}

export interface SerieGrafica {
  label?: string
  color?: string
  datos: number[]
}

export interface GraficaServidor {
  id: string
  titulo: string
  descripcion?: string
  /** Tipos alternativos soportados por la API para esta gráfica. */
  tipos?: string[]
  /** Tipo por defecto a renderizar: torta|donut|barras|barras_horizontales|barras_apiladas|barras_agrupadas|linea|area|treemap|indicador|lollipop… */
  tipo: string
  unidad?: string
  eje_x?: string
  eje_y?: string
  total?: number
  categorias: (string | null)[]
  series: SerieGrafica[]
  items?: ItemConteo[]
  tabla?: { columnas: string[]; filas: Record<string, unknown>[] }
  /** Suma de la serie principal (útil para KPIs y rótulos "Total: X"). */
  suma?: number
  grupo?: string
  /** Solo con `incluir_detalle=true`: filas de registro paginadas. */
  tabla_registros?: {
    columnas: string[]
    filas: Record<string, unknown>[]
    total: number
    limit: number
    skip: number
  }
}

/** Quita claves vacías/inválidas (los dates deben viajar YYYY-MM-DD puro). */
function limpiaParams(params: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {}
  for (const [k, v] of Object.entries(params || {})) {
    if (v === null || v === undefined || v === '') continue
    out[k] = v
  }
  return out
}

function num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

/** Normaliza las filas de agregación {label,value,color,porcentaje} de forma defensiva. */
function conteos(x: unknown): ItemConteo[] {
  if (!Array.isArray(x)) return []
  return x.map((r: any) => ({
    label: r?.label ?? r?.nombre ?? r?.name ?? null,
    value: num(r?.value ?? r?.cantidad ?? r?.total),
    color: typeof r?.color === 'string' ? r.color : undefined,
    porcentaje: r?.porcentaje !== undefined ? num(r.porcentaje) : undefined
  }))
}

function normalizaContadores(data: any): ContadoresFormularios {
  return {
    nivel: typeof data?.nivel === 'string' ? data.nivel : 'nacional',
    totales: (data?.totales && typeof data.totales === 'object') ? data.totales : {},
    cobertura: (data?.cobertura && typeof data.cobertura === 'object') ? data.cobertura : undefined,
    periodo: (data?.periodo && typeof data.periodo === 'object') ? data.periodo : undefined,
    por_estado: conteos(data?.por_estado),
    por_grupo: conteos(data?.por_grupo),
    por_tipo_evento: conteos(data?.por_tipo_evento),
    por_departamento: conteos(data?.por_departamento),
    por_municipio: conteos(data?.por_municipio)
  }
}

function normalizaGrafica(r: any): GraficaServidor | null {
  if (!r || typeof r !== 'object' || !r.id) return null
  return {
    id: String(r.id),
    titulo: String(r.titulo ?? r.id),
    descripcion: typeof r.descripcion === 'string' ? r.descripcion : '',
    tipos: Array.isArray(r.tipos) ? r.tipos.map(String) : undefined,
    tipo: String(r.tipo ?? 'barras'),
    unidad: typeof r.unidad === 'string' ? r.unidad : undefined,
    eje_x: typeof r.eje_x === 'string' ? r.eje_x : undefined,
    eje_y: typeof r.eje_y === 'string' ? r.eje_y : undefined,
    total: r.total !== undefined ? num(r.total) : undefined,
    categorias: Array.isArray(r.categorias) ? r.categorias : [],
    series: Array.isArray(r.series)
      ? r.series.map((s: any) => ({
          label: typeof s?.label === 'string' ? s.label : undefined,
          color: typeof s?.color === 'string' ? s.color : undefined,
          datos: Array.isArray(s?.datos) ? s.datos.map(num) : []
        }))
      : [],
    items: Array.isArray(r.items) ? conteos(r.items) : undefined,
    tabla: r.tabla && Array.isArray(r.tabla.columnas)
      ? { columnas: r.tabla.columnas.map(String), filas: Array.isArray(r.tabla.filas) ? r.tabla.filas : [] }
      : undefined,
    suma: r.suma !== undefined ? num(r.suma) : undefined,
    grupo: typeof r.grupo === 'string' ? r.grupo : undefined,
    tabla_registros: r.tabla_registros && Array.isArray(r.tabla_registros.filas)
      ? {
          columnas: Array.isArray(r.tabla_registros.columnas) ? r.tabla_registros.columnas.map(String) : [],
          filas: r.tabla_registros.filas,
          total: num(r.tabla_registros.total),
          limit: num(r.tabla_registros.limit),
          skip: num(r.tabla_registros.skip)
        }
      : undefined
  }
}

/**
 * `GET /edan/resumen/formularios/contadores` — tarjetas del dashboard.
 * Parámetros AND: geografía, id_usuario, id_tipo_evento,
 * id_edan_localidad_estado, fecha_evento_* / fecha_llenado_* (YYYY-MM-DD).
 */
export async function contadoresFormularios(
  params: Record<string, any> = {},
  signal?: AbortSignal
): Promise<ContadoresFormularios> {
  const { data } = await apiV2.get('/edan/resumen/formularios/contadores', {
    params: limpiaParams(params),
    signal
  })
  return normalizaContadores(data?.data ?? data)
}

/**
 * `GET /edan/resumen/formularios/graficas` — gráficas multi-tipo.
 * `incluir` (coma) devuelve solo esos ids; `granularidad`, `rellenar_vacios`,
 * `top`, `nivel` y los mismos filtros AND que contadores.
 */
export async function graficasFormularios(
  params: Record<string, any> = {},
  signal?: AbortSignal
): Promise<GraficaServidor[]> {
  const { data } = await apiV2.get('/edan/resumen/formularios/graficas', {
    params: limpiaParams(params),
    signal
  })
  const lista = data?.data?.graficas ?? data?.graficas ?? []
  if (!Array.isArray(lista)) return []
  return lista.map(normalizaGrafica).filter((g): g is GraficaServidor => g !== null)
}
