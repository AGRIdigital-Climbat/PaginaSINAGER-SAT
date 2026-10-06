import client from './client'
import { extraerLista, extraerTotal } from './env'
import { crearCrudSinb, type CrudSinb, type ParamsConsulta } from './crud'

/* Avisos (alertas en horas, máx. 3 días) — GET/POST /sinb/avisos, DELETE /{id}.
   Filtros: skip, limit, id_municipio, codigo_comunidad, vigente. */

export const avisos: CrudSinb = crearCrudSinb('/sinb/avisos')

export interface FiltrosAvisos extends ParamsConsulta {
  skip?: number
  limit?: number
  id_departamento?: number
  id_municipio?: number
  codigo_comunidad?: string
  vigente?: boolean
}

/** GET /sinb/avisos → { items, total }. */
export async function listarAvisos(params: FiltrosAvisos = {}) {
  const limpio: ParamsConsulta = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') limpio[k] = v as any
  }
  const res = await client.get('/sinb/avisos', { params: limpio })
  const items = extraerLista(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/**
 * GET /shared/municipios (sin filtros) → lista completa de municipios.
 * Reside aquí porque el formulario de aviso necesita UN único select de
 * municipio (sin recorrer departamento → provincia) y este grupo sólo puede
 * tocar `src/sinb/api/avisos.ts`.
 */
export async function listarMunicipios(): Promise<any[]> {
  const res = await client.get('/shared/municipios')
  return extraerLista(res.data)
}
