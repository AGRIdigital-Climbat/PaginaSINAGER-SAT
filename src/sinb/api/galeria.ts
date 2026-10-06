import client from './client'
import { extraerLista, extraerTotal } from './env'
import type { ParamsConsulta } from './crud'

/* ═══ Galería de evidencias / bioindicadores (C10) — spec v2 (1.4.0):
   GET /sinb/galeria/evidencias              id_indicador_natural, id_grupo, id_municipio,
                                            codigo_comunidad, id_usuario_subio, formato,
                                            fecha_desde, fecha_hasta, con_gps + skip/limit
   GET /sinb/galeria/indicadores-destacados  (id_grupo, limit)
   GET /sinb/galeria/indicator/{id}          (skip, limit)
   GET /sinb/galeria/municipio/{id}          (limit)
   GET /sinb/indicador-natural/{id}/recomendaciones → recomendaciones del bioindicador */

function limpiar(params: ParamsConsulta): ParamsConsulta {
  const out: ParamsConsulta = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') out[k] = v
  }
  return out
}

export interface FiltrosEvidencias extends ParamsConsulta {
  id_indicador_natural?: string
  id_grupo?: string
  id_municipio?: number
  codigo_comunidad?: string
  id_usuario_subio?: number
  formato?: string
  fecha_desde?: string
  fecha_hasta?: string
  con_gps?: boolean
  skip?: number
  limit?: number
}

/** GET /sinb/galeria/evidencias → { items, total }. */
export async function listarEvidencias(params: FiltrosEvidencias = {}) {
  const res = await client.get('/sinb/galeria/evidencias', { params: limpiar(params) })
  const items = extraerLista(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/** GET /sinb/galeria/indicadores-destacados — indicadores con más fotos. */
export async function indicadoresDestacados(params: { id_grupo?: string; limit?: number } = {}) {
  const res = await client.get('/sinb/galeria/indicadores-destacados', { params: limpiar(params) })
  return extraerLista(res.data)
}

/** GET /sinb/galeria/indicator/{id_indicador} — evidencias de un bioindicador. */
export async function evidenciasIndicador(idIndicador: string, params: { skip?: number; limit?: number } = {}) {
  const res = await client.get(`/sinb/galeria/indicator/${encodeURIComponent(idIndicador)}`, { params: limpiar(params) })
  const items = extraerLista(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/** GET /sinb/galeria/municipio/{id_municipio} — evidencias de un municipio. */
export async function evidenciasMunicipio(idMunicipio: number, limit = 30) {
  const res = await client.get(`/sinb/galeria/municipio/${idMunicipio}`, { params: { limit } })
  return extraerLista(res.data)
}

/**
 * GET /sinb/indicador-natural/{id}/recomendaciones → recomendaciones asociadas
 * a un bioindicador concreto (sección "Recomendaciones" de su ficha).
 */
export async function recomendacionesIndicador(idIndicador: string) {
  const res = await client.get(`/sinb/indicador-natural/${encodeURIComponent(idIndicador)}/recomendaciones`)
  return extraerLista(res.data)
}
