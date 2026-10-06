import client from './client'
import { extraerData, extraerLista, extraerTotal } from './env'

/* ═══════════════════════════════════════════════════════════════════
   FÁBRICA CRUD REUTILIZABLE — todos los recursos del grupo SIN-B
   siguen el patrón /sinb/{recurso}[/{id}] con envolvente estándar.
   `listar()` SIEMPRE devuelve { items, total } normalizados.
   ═══════════════════════════════════════════════════════════════════ */

export interface ResultadoLista<T> {
  items: T[]
  total: number
}

export type ParamsConsulta = Record<string, string | number | boolean | undefined | null>

export interface CrudSinb<T = any> {
  listar(params?: ParamsConsulta): Promise<ResultadoLista<T>>
  obtener(id: number | string): Promise<T>
  crear(body: Partial<T>): Promise<T>
  actualizar(id: number | string, body: Partial<T>): Promise<T>
  eliminar(id: number | string): Promise<void>
}

function limpiar(params: ParamsConsulta = {}): ParamsConsulta {
  const out: ParamsConsulta = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') out[k] = v
  }
  return out
}

export function crearCrudSinb<T = any>(base: string): CrudSinb<T> {
  return {
    async listar(params = {}) {
      const res = await client.get(base, { params: limpiar(params) })
      const items = extraerLista<T>(res.data)
      const total = extraerTotal(res.data)
      return { items, total: total ?? items.length }
    },
    async obtener(id) {
      const res = await client.get(`${base}/${id}`)
      return extraerData<T>(res.data)
    },
    async crear(body) {
      const res = await client.post(base, body)
      return extraerData<T>(res.data)
    },
    async actualizar(id, body) {
      const res = await client.put(`${base}/${id}`, body)
      return extraerData<T>(res.data)
    },
    async eliminar(id) {
      await client.delete(`${base}/${id}`)
    }
  }
}
