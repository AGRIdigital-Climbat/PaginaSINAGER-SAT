import axios from 'axios'
import { API_HOST, API_V2_BASE_URL } from '../../api/config'
import { deepFixMojibake } from '../../utils/camelCase'
import type {
  OndFilaDepto, OndFilaEvento, OndFilaMunicipio, OndFilaDinamica,
  OndIndicadores, OndInconsistente, OndProyeccion, OndRespuesta,
  OndSituacion, OndSolicitudPendiente, OndTrazabilidad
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
const ondHttp = axios.create({
  baseURL: `${API_V2_BASE_URL}/ond`,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }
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
    out[k] = v
  }
  return out
}

async function get<T>(path: string, q: Record<string, any>): Promise<OndRespuesta<T>> {
  const { data } = await ondHttp.get<OndRespuesta<T>>(path, { params: limpia(q) })
  return data
}

/* ── Filtros comunes de las secciones de afectación ─────────────── */
export interface Qafectacion {
  id_tipo_evento?: number | null
  desde?: string | null
  hasta?: string | null
  id_departamento?: number | null
  id_municipio?: number | null
  procedencia?: string | null
  /** false = sólo aprobados (3,5); true = histórico completo. */
  incluir_historico?: boolean
}

export interface Qperiodo {
  desde?: string | null
  hasta?: string | null
  id_departamento?: number | null
  id_municipio?: number | null
  id_tipo_evento?: number | null
  /** false = sólo aprobados (3,5); true = histórico completo. */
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

  /* 3 · Detalle de afectación por municipio (código INE, evento, fecha) */
  porMunicipio(q: Qafectacion & { todos?: boolean } = {}) {
    return get<OndFilaMunicipio[]>('/afectacion/por-municipio', { todos: true, ...q })
  },

  /* 4 · Afectación desagregada por evento */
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
  solicitudesPendientes(q: { hasta?: string | null; id_departamento?: number | null; todos?: boolean; incluir_historico?: boolean } = {}) {
    return get<{
      summary: { municipios?: number; familias_damnificadas?: number; comunidades?: number }
      items: OndSolicitudPendiente[]
      total: number
    }>('/atenciones/solicitudes-pendientes', { todos: true, ...q })
  },

  /* 9 · Trazabilidad registradas vs atendidas */
  trazabilidad(q: { id_tipo_evento?: number | null; desde?: string | null; hasta?: string | null; incluir_historico?: boolean } = {}) {
    return get<OndTrazabilidad[]>('/atenciones/trazabilidad', q)
  },

  /* 10 · Situación nacional consolidada */
  situacionNacional(q: { fecha_corte?: string | null; incluir_historico?: boolean } = {}) {
    return get<OndSituacion>('/situacion-nacional', q)
  },

  /* 11 · Proyección de riesgo a 3 meses */
  proyeccionRiesgo(q: { id_tipo_evento?: number | null; trimestre?: string | null; todos?: boolean; incluir_historico?: boolean } = {}) {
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
  edanesDetallado(q: Qafectacion & { incluir_historico?: boolean; todos?: boolean } = {}) {
    return get<any[]>('/edanes/detallado', { todos: true, ...q })
  }
}

/* ── URL pública lista para copiar (Excel "Obtener datos > Desde web",
      Power BI, R `jsonlite`, Python `requests`, curl…) ───────────────
   Siempre devuelve el host real del entorno activo (no el proxy de dev). */
export function ondApiUrl(path: string, q: Record<string, any> = {}): string {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(limpia(q))) params.set(k, String(v))
  const qs = params.toString()
  return `${API_HOST}/api/v2/ond${path}${qs ? `?${qs}` : ''}`
}
