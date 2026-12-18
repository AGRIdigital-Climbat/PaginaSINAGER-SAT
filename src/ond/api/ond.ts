import axios from 'axios'
import { API_HOST, API_V2_BASE_URL } from '../../api/config'
import { deepFixMojibake } from '../../utils/camelCase'
import type {
  OndFilaDepto, OndFilaEvento, OndFilaMunicipio, OndFilaDinamica,
  OndIndicadores, OndInconsistente, OndProyeccion, OndRespuesta,
  OndSituacion, OndSolicitudPendiente, OndTrazabilidad,
  OndModuloReporte, OndFilaAgrupada, OndReporteAfectacionData
} from '../types'

/* ═══════════════════════════════════════════════════════════════════
   Cliente PÚBLICO del grupo `OND > Reportes` (API v2).
   Ningún endpoint de este grupo exige token: la instancia NO manda
   Authorization y NO redirige a /login en 401 — el dashboard OND es
   accesible desde la landing sin autenticarse. Solo se conserva el
   arreglo de mojibake (la base trae acentos corruptos, p. ej.
   "Tormenta elǸctrica").
   Host/entorno activo: ver src/api/config.ts (API_ENV).
   ═══════════════════════════════════════════════════════════════════ */
function serializarParams(params: Record<string, any>): string {
  const search = new URLSearchParams()
  for (const [k, v] of Object.entries(params || {})) {
    if (v === null || v === undefined || v === '') continue
    if (Array.isArray(v)) {
      for (const item of v) {
        if (item === null || item === undefined || item === '') continue
        search.append(k, String(item))
      }
    } else {
      search.append(k, String(v))
    }
  }
  return search.toString()
}

const ondHttp = axios.create({
  baseURL: `${API_V2_BASE_URL}/ond`,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
  paramsSerializer: { serialize: serializarParams }
})

ondHttp.interceptors.response.use((response) => {
  if (typeof response.data !== 'string' && !(response.data instanceof Blob)) {
    response.data = deepFixMojibake(response.data)
  }
  return response
})

/** Solo los parámetros que la API OND acepta, sin nulos/vacíos. */
function limpia(q: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {}
  for (const [k, v] of Object.entries(q)) {
    if (v === null || v === undefined || v === '') continue
    if (Array.isArray(v)) {
      const arr = v.filter(x => x !== null && x !== undefined && x !== '')
      if (arr.length) out[k] = arr
      continue
    }
    out[k] = v
  }
  return out
}

async function get<T>(path: string, q: Record<string, any>): Promise<OndRespuesta<T>> {
  const { data } = await ondHttp.get<OndRespuesta<T>>(path, { params: limpia(q) })
  return data
}

/* ── Filtros comunes de las secciones de afectación ─────────────── */
/* Contrato vigente (ACTUALIZACION_WEB_REPORTES_AFECTACION_OND.md, §4):
   los filtros múltiples se repiten con el mismo nombre; `categoria` es la
   categoría de `edan.tipo_evento` (NO se expande a IDs de evento) y
   `registros` manda el modo Aprobados/Todos. `incluir_historico` queda
   sólo como compatibilidad con el contrato legacy. */
export type OndRegistros = 'aprobados' | 'todos'
export type OndAgrupacion = 'tipo_evento' | 'categoria' | 'departamento' | 'provincia' | 'municipio'

export interface Qafectacion {
  id_tipo_evento?: number | number[] | null
  categoria?: string | string[] | null
  desde?: string | null
  hasta?: string | null
  id_departamento?: number | number[] | null
  id_provincia?: number | number[] | null
  id_municipio?: number | number[] | null
  procedencia?: string | string[] | null
  registros?: OndRegistros
  incluir_historico?: boolean
  agrupar_por?: OndAgrupacion
}

export interface Qperiodo {
  desde?: string | null
  hasta?: string | null
  id_departamento?: number | number[] | null
  id_provincia?: number | number[] | null
  id_municipio?: number | number[] | null
  id_tipo_evento?: number | number[] | null
  categoria?: string | string[] | null
  registros?: OndRegistros
  incluir_historico?: boolean
}

export const ondApi = {
  /* 1 · Indicadores nacionales de afectación */
  indicadores(q: Qafectacion = {}) {
    return get<OndIndicadores>('/afectacion/indicadores', q)
  },

  /* 2 · Afectación desagregada por departamento */
  porDepartamento(q: Qafectacion & { todos?: boolean } = {}) {
    return get<OndFilaDepto[]>('/afectacion/por-departamento', { todos: true, ...q })
  },

  /* 3 · Afectación agrupada por provincia (endpoint nuevo del MD). */
  porProvincia(q: Qafectacion & { todos?: boolean; limit?: number; skip?: number } = {}) {
    return get<OndFilaAgrupada[]>('/afectacion/por-provincia', { todos: true, ...q })
  },

  /* 4 · Detalle de afectación por municipio (código INE, evento, fecha) */
  porMunicipio(q: Qafectacion & { todos?: boolean } = {}) {
    return get<OndFilaMunicipio[]>('/afectacion/por-municipio', { todos: true, ...q })
  },

  /* 5 · Afectación desagregada por evento (acepta `agrupar_por`). */
  porEvento(q: Qafectacion & { todos?: boolean } = {}) {
    return get<OndFilaEvento[]>('/afectacion/por-evento', { todos: true, ...q })
  },

  /* 5 · Declaratorias (nivel/tipo) */
  declaratorias(q: Qafectacion & { nivel?: string | null; tipo?: string | null; todos?: boolean } = {}) {
    return get<OndFilaDinamica[]>('/declaratorias', { todos: true, ...q })
  },

  /* 6 · Atenciones del periodo por dirección */
  atencionesResumen(q: Qperiodo = {}) {
    return get<OndFilaDinamica[]>('/atenciones/resumen', q)
  },

  /* 7 · Registro de entregas */
  atencionesEntregas(q: Qperiodo & { todos?: boolean } = {}) {
    return get<OndFilaDinamica[]>('/atenciones/entregas', { todos: true, ...q })
  },

  /* 8 · Solicitudes de asistencia pendientes */
  solicitudesPendientes(q: { hasta?: string | null; id_departamento?: number | null; id_provincia?: number | number[] | null; registros?: OndRegistros; todos?: boolean; incluir_historico?: boolean } = {}) {
    return get<{
      summary: { municipios?: number; familias_damnificadas?: number; comunidades?: number }
      items: OndSolicitudPendiente[]
      total: number
    }>('/atenciones/solicitudes-pendientes', { todos: true, ...q })
  },

  /* 9 · Trazabilidad registradas vs atendidas */
  trazabilidad(q: { id_tipo_evento?: number | number[] | null; categoria?: string | string[] | null; desde?: string | null; hasta?: string | null; id_departamento?: number | number[] | null; id_provincia?: number | number[] | null; registros?: OndRegistros; incluir_historico?: boolean } = {}) {
    return get<OndTrazabilidad[]>('/atenciones/trazabilidad', q)
  },

  /* 10 · Situación nacional consolidada */
  situacionNacional(q: { fecha_corte?: string | null; registros?: OndRegistros; incluir_historico?: boolean } = {}) {
    return get<OndSituacion>('/situacion-nacional', q)
  },

  /* 11 · Proyección de riesgo a 3 meses */
  proyeccionRiesgo(q: { id_tipo_evento?: number | number[] | null; categoria?: string | string[] | null; trimestre?: string | null; id_departamento?: number | number[] | null; id_provincia?: number | number[] | null; registros?: OndRegistros; todos?: boolean; incluir_historico?: boolean } = {}) {
    return get<OndProyeccion[]>('/proyeccion-riesgo', { todos: true, ...q })
  },

  /* 12 · Auditoría: registros inconsistentes */
  inconsistentes(q: Qafectacion & { todos?: boolean } = {}) {
    return get<OndInconsistente[]>('/auditoria/inconsistentes', { todos: true, ...q })
  },

  /* 13 · Historial de cortes publicados */
  cortes(q: Qafectacion & { todos?: boolean } = {}) {
    return get<OndFilaDinamica[]>('/cortes', { todos: true, ...q })
  },

  /* 14 · EDANs consolidados (cabecera + localidades con las 14 secciones).
     Espejo PÚBLICO de GET /edan/detallado: misma forma de respuesta, sin
     token y sin scope por rol (nacional). El alias /edanes/detallado ya
     fuerza modo=detallado. */
  edanesDetallado(q: Qafectacion & { incluir_historico?: boolean; todos?: boolean; limit?: number; skip?: number } = {}) {
    return get<any[]>('/edanes/detallado', { todos: true, ...q })
  },

  /* 15 · Catálogos canónicos usados por los selects de la barra (MD §5.2). */
  catalogoModulosReporte() {
    return get<OndModuloReporte[]>('/catalogo/modulos-reporte', {})
  },
  catalogoTiposEvento() {
    return get<Array<{ id?: number | null; id_tipo_evento?: number | null; nombre?: string | null; categoria?: string | null }>>('/catalogo/tipos-evento', {})
  },
  catalogoCategoriasEvento() {
    return get<Array<{ nombre?: string | null; tipos?: number | null; localidades?: number | null }>>('/catalogo/categorias-evento', {})
  },

  /* 16 · Afectación agrupada por categoría (paginado). */
  afectacionPorCategoria(q: Qafectacion & { modulo?: string[] | string | null; periodo?: string[] | string | null; categoria?: string[] | string | null; id_tipo_evento?: number[] | number | null; solo_con_datos?: boolean; todos?: boolean; limit?: number; skip?: number } = {}) {
    return get<OndFilaAgrupada[]>('/afectacion/por-categoria', { todos: true, ...q })
  },

  /* 17 · Orquestador de reporte de afectación (dataset completo para PDF/reporte). */
  reporteAfectacion(q: Qafectacion & { modulo?: string[] | string | null; periodo?: string[] | string | null; categoria?: string[] | string | null; id_tipo_evento?: number[] | number | null; id_edan?: number[] | number | null; id_evento_rida?: number[] | number | null; nivel?: string | null; tipo?: string | null; multievento?: boolean | null; incluir_catalogos?: boolean; incluir_alertas?: boolean; solo_con_datos?: boolean } = {}) {
    return get<OndReporteAfectacionData>('/reportes/afectacion', q)
  }
}

/* URL pública lista para copiar (Excel "Obtener datos > Desde web", Power BI, R, Python, curl).
   Siempre devuelve el host real del entorno activo (no el proxy de dev). */
export function ondApiUrl(path: string, q: Record<string, any> = {}): string {
  const params = serializarParams(limpia(q))
  return `${API_HOST}/api/v2/ond${path}${params ? `?${params}` : ''}`
}
