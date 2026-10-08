import client from './client'
import { extraerData, extraerLista, extraerTotal } from './env'
import type { ParamsConsulta } from './crud'

/* ═══ Verificación de pronóstico + ranking de observadores ═══
   GET  /sinb/verificacion/pendientes        (sin params)
   POST /sinb/verificacion/calcular          → pone/actualiza pendientes
   PUT  /sinb/verificacion/{id_pronostico}   → calificación (acertó/no/revisar)
   GET  /sinb/observadores/ranking           (rol, id_municipio, desde, hasta, limite) */

/** GET /sinb/verificacion/pendientes → lista de pronósticos por verificar. */
export async function listarPendientes(): Promise<any[]> {
  const res = await client.get('/sinb/verificacion/pendientes')
  return extraerLista(res.data)
}

/** POST /sinb/verificacion/calcular — body {id_pronostico?, tipo} (spec: body OBLIGATORIO). */
export async function calcularPendientes(tipo: 'estacional' | 'temporal' | 'todos' = 'todos', idPronostico?: string) {
  const res = await client.post('/sinb/verificacion/calcular', { tipo, id_pronostico: idPronostico ?? null })
  return extraerData(res.data)
}

export interface VerificacionManual {
  tipo: 'estacional' | 'temporal'
  estado: 'COINCIDE' | 'NO_COINCIDE'
  observacion: string
  calificacion?: number | null
}

/**
 * PUT /sinb/verificacion/{id_pronostico} — validación MANUAL (experto).
 * ATENCIÓN (spec v2): tipo/estado/observacion/calificacion van como
 * **query params**, NO en el body.
 */
export async function guardarVerificacion(idPronostico: number | string, v: VerificacionManual) {
  const res = await client.put(`/sinb/verificacion/${idPronostico}`, null, {
    params: {
      tipo: v.tipo,
      estado: v.estado,
      observacion: v.observacion,
      ...(v.calificacion !== undefined && v.calificacion !== null ? { calificacion: v.calificacion } : {})
    }
  })
  return extraerData(res.data)
}

export interface FiltrosRanking extends ParamsConsulta {
  /** 12 = recolector · 13 = observador. */
  rol?: number | null
  id_municipio?: number | null
  desde?: string
  hasta?: string
  /** Tamaño de página (1 a 100, def. 20 en el servidor). */
  limite?: number
  /** Desplazamiento de página (skip = página × limite). */
  skip?: number
  /** true → TODOS los observadores en 1 llamada (def. false). */
  todos?: boolean
}

/**
 * GET /sinb/observadores/ranking → ranking de observadores por aportes.
 * Cada fila trae `posicion`, `id_usuario`, `nombre`, `rol`, los conteos por tipo
 * de aporte (pronósticos largo/corto plazo, avisos, recomendaciones, evidencias)
 * y `total`. Soporta paginación (skip/limite) y `todos=true`; informa
 * `total: null` → la vista detecta el fin por página corta.
 * El spec no declara schema: el acceso es defensivo en la vista.
 */
export async function rankingObservadores(params: FiltrosRanking = {}) {
  const limpio: ParamsConsulta = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') limpio[k] = v
  }
  const res = await client.get('/sinb/observadores/ranking', { params: limpio })
  const items = extraerLista(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}
