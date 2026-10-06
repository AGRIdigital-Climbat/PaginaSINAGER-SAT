import client from './client'
import { extraerData, extraerLista, extraerTotal } from './env'
import type { ParamsConsulta } from './crud'

/* ═══════════════════════════════════════════════════════════════════
   RECOMENDACIONES LOCALES + CATEGORÍAS DE RECOMENDACIÓN — spec v2 (1.4.0):
     GET    /sinb/recomendacion-local              (skip, limit, id_indicador_natural,
                                                    id_categoria, id_municipio, codigo_comunidad)
     POST   /sinb/recomendacion-local              (RecomendacionLocalCreate)
     GET    /sinb/recomendacion-local/{id}
     PUT    /sinb/recomendacion-local/{id}         (RecomendacionLocalUpdate)
     DELETE /sinb/recomendacion-local/{id}
     GET    /sinb/recomendacion-local/{id}/comentarios   (?texto=)
     POST   /sinb/recomendacion-local/{id}/comentarios   (?texto=, obligatorio)
     GET    /sinb/indicador-natural/{id}/recomendaciones

     GET  /sinb/categoria-recomendacion
     POST /sinb/categoria-recomendacion           (CategoriaRecomendacionCreate: nombre req.)
     PUT  /sinb/categoria-recomendacion/{id}      (no hay GET por id en el spec)
     DELETE /sinb/categoria-recomendacion/{id}

   Los endpoints eliminados en 1.4.0 (`/sinb/dimension-recomendacion` y
   `/sinb/categoria-comportamiento`) ya no se referencian aquí.
   ═══════════════════════════════════════════════════════════════════ */

const BASE = '/sinb/recomendacion-local'
const BASE_CATEGORIAS = '/sinb/categoria-recomendacion'

function limpiar(params: ParamsConsulta = {}): ParamsConsulta {
  const out: ParamsConsulta = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') out[k] = v
  }
  return out
}

/* ───────────────────────── Categoría de recomendación ───────────────────────── */

export interface CategoriaRecomendacion {
  id?: string
  nombre?: string
  descripcion?: string | null
  estado?: string | null
}

export interface CategoriaRecomendacionBody {
  nombre: string
  descripcion?: string | null
}

/** GET /sinb/categoria-recomendacion → { items, total }. */
export async function listarCategoriasRecomendacion(params: ParamsConsulta = {}) {
  const res = await client.get(BASE_CATEGORIAS, { params: limpiar(params) })
  const items = extraerLista<CategoriaRecomendacion>(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/** POST /sinb/categoria-recomendacion (nombre obligatorio, máx. 100). */
export async function crearCategoriaRecomendacion(body: CategoriaRecomendacionBody) {
  const res = await client.post(BASE_CATEGORIAS, {
    nombre: String(body.nombre ?? '').trim(),
    descripcion: body.descripcion?.trim() ? body.descripcion.trim() : null
  })
  return extraerData<CategoriaRecomendacion>(res.data)
}

/** PUT /sinb/categoria-recomendacion/{id}. El spec NO expone GET por id. */
export async function actualizarCategoriaRecomendacion(id: number | string, body: Partial<CategoriaRecomendacionBody>) {
  const payload: Record<string, any> = {}
  if (body.nombre != null) payload.nombre = String(body.nombre).trim()
  if (body.descripcion !== undefined) payload.descripcion = body.descripcion?.trim() ? body.descripcion.trim() : null
  const res = await client.put(`${BASE_CATEGORIAS}/${encodeURIComponent(id)}`, payload)
  return extraerData<CategoriaRecomendacion>(res.data)
}

/** DELETE /sinb/categoria-recomendacion/{id}. */
export async function eliminarCategoriaRecomendacion(id: number | string) {
  await client.delete(`${BASE_CATEGORIAS}/${encodeURIComponent(id)}`)
}

/* ─────────────────────────── Recomendaciones locales ─────────────────────────── */

export interface FiltrosRecomendaciones extends ParamsConsulta {
  skip?: number
  limit?: number
  id_indicador_natural?: string
  id_categoria?: string
  id_municipio?: number
  codigo_comunidad?: string
}

/** Body de alta — RecomendacionLocalCreate (titulo + id_categoria requeridos). */
export interface RecomendacionCreate {
  id_rec_off?: string | null
  titulo: string
  id_categoria: string
  texto?: string | null
  id_indicador_natural?: string | null
  id_municipio?: number | null
  codigo_comunidad?: string | null
  participantes?: any[] | null
}

/** Body de edición — RecomendacionLocalUpdate (todos opcionales). */
export interface RecomendacionUpdate {
  titulo?: string | null
  texto?: string | null
  id_indicador_natural?: string | null
  id_categoria?: string | null
  id_municipio?: number | null
  codigo_comunidad?: string | null
  participantes?: any[] | null
}

/** GET /sinb/recomendacion-local → { items, total }. */
export async function listarRecomendaciones(params: FiltrosRecomendaciones = {}) {
  const res = await client.get(BASE, { params: limpiar(params) })
  const items = extraerLista<any>(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/** GET /sinb/recomendacion-local/{id}. */
export async function obtenerRecomendacion(id: number | string) {
  const res = await client.get(`${BASE}/${encodeURIComponent(id)}`)
  return extraerData<any>(res.data)
}

/**
 * POST /sinb/recomendacion-local — alta.
 * NO se envía `id_usuario_subio`: el autor lo toma el backend del token.
 */
export async function crearRecomendacion(body: RecomendacionCreate) {
  const payload: Record<string, any> = {
    titulo: String(body.titulo ?? '').trim(),
    id_categoria: body.id_categoria
  }
  if (body.id_rec_off) payload.id_rec_off = body.id_rec_off
  if (body.texto?.trim()) payload.texto = body.texto.trim()
  if (body.id_indicador_natural) payload.id_indicador_natural = body.id_indicador_natural
  if (body.id_municipio != null && body.id_municipio !== ('' as any)) payload.id_municipio = Number(body.id_municipio)
  if (body.codigo_comunidad) payload.codigo_comunidad = body.codigo_comunidad
  if (Array.isArray(body.participantes) && body.participantes.length) payload.participantes = body.participantes
  const res = await client.post(BASE, payload)
  return extraerData<any>(res.data)
}

/** PUT /sinb/recomendacion-local/{id} — sólo se envían los campos tocados. */
export async function actualizarRecomendacion(id: number | string, body: RecomendacionUpdate) {
  const payload: Record<string, any> = {}
  if (body.titulo !== undefined) payload.titulo = body.titulo?.trim() ? body.titulo.trim() : null
  if (body.texto !== undefined) payload.texto = body.texto?.trim() ? body.texto.trim() : null
  if (body.id_indicador_natural !== undefined) payload.id_indicador_natural = body.id_indicador_natural || null
  if (body.id_categoria !== undefined) payload.id_categoria = body.id_categoria || null
  if (body.id_municipio !== undefined) payload.id_municipio = body.id_municipio == null ? null : Number(body.id_municipio)
  if (body.codigo_comunidad !== undefined) payload.codigo_comunidad = body.codigo_comunidad || null
  if (body.participantes !== undefined) payload.participantes = Array.isArray(body.participantes) && body.participantes.length ? body.participantes : null
  const res = await client.put(`${BASE}/${encodeURIComponent(id)}`, payload)
  return extraerData<any>(res.data)
}

/** DELETE /sinb/recomendacion-local/{id}. */
export async function eliminarRecomendacion(id: number | string) {
  await client.delete(`${BASE}/${encodeURIComponent(id)}`)
}

/* ──────────────────────────────── Comentarios ──────────────────────────────── */

/** GET /sinb/recomendacion-local/{id}/comentarios[?texto=]. */
export async function listarComentariosRecomendacion(id: number | string, texto?: string) {
  const params: ParamsConsulta = {}
  if (texto != null && String(texto).trim() !== '') params.texto = String(texto).trim()
  const res = await client.get(`${BASE}/${encodeURIComponent(id)}/comentarios`, { params: limpiar(params) })
  const items = extraerLista<any>(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/** POST /sinb/recomendacion-local/{id}/comentarios?texto=… (texto obligatorio). */
export async function crearComentarioRecomendacion(id: number | string, texto: string) {
  const res = await client.post(`${BASE}/${encodeURIComponent(id)}/comentarios`, undefined, {
    params: { texto: String(texto ?? '').trim() }
  })
  return extraerData<any>(res.data)
}

/* ─────────────────── Recomendaciones de un bioindicador ─────────────────── */

/** GET /sinb/indicador-natural/{id}/recomendaciones. */
export async function listarRecomendacionesDeIndicador(idIndicador: number | string) {
  const res = await client.get(`/sinb/indicador-natural/${encodeURIComponent(idIndicador)}/recomendaciones`)
  const items = extraerLista<any>(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}