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
 * GET /sinb/avisos paginado HASTA AGOTAR — la API limita `limit ≤ 100` y
 * devuelve `total: null`, así que el total real se cuenta en el cliente.
 * Se usa para el mapa (coropleta por municipio + marcadores por comunidad)
 * y para la tabla de la vista, que filtra/pagina en cliente.
 */
export async function listarTodosAvisos(
  params: FiltrosAvisos = {},
  maxPaginas = 100
): Promise<{ items: any[]; total: number }> {
  const TAM = 100
  const limpio: ParamsConsulta = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') limpio[k] = v as any
  }
  const items: any[] = []
  for (let p = 0; p < maxPaginas; p++) {
    const res = await client.get('/sinb/avisos', {
      params: { ...limpio, skip: p * TAM, limit: TAM },
      timeout: 60000
    })
    const lote = extraerLista(res.data)
    items.push(...lote)
    if (lote.length < TAM) break /* última página */
  }
  return { items, total: items.length }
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
