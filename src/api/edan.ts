import { apiV2 as api } from './config'
import type { Edan } from '../types'
import { toSnakeCase, toCamelCase } from '../utils/camelCase'

export const edanService = {
  async getAll(params?: { skip?: number; limit?: number }): Promise<Edan[]> {
    return paginateEdan('/edan/', params || {}, params?.limit ?? 100000)
  },

  async getByUsuario(idUsuario: number, skip = 0, limit = 100000): Promise<Edan[]> {
    return paginateEdan('/edan/', { id_usuario: idUsuario }, limit, skip)
  },

  async getByMunicipio(idMunicipio: number, skip = 0, limit = 100000): Promise<Edan[]> {
    return paginateEdan('/edan/', { id_municipio: idMunicipio }, limit, skip)
  },

  async syncPull(idUsuario: number, fechaDesde?: string, skip = 0, limit = 100000): Promise<Edan[]> {
    return paginateEdan('/edan/sync/pull', { id_usuario: idUsuario, fecha_desde: fechaDesde || undefined }, limit, skip)
  },

  async getById(id: number): Promise<Edan> {
    const { data } = await api.get(`/edan/${id}`)
    return toCamelCase(data.data || data)
  },

  async create(payload: Partial<Edan>): Promise<Edan> {
    const { data } = await api.post('/edan/', toSnakeCase(payload))
    return toCamelCase(data.data || data)
  },

  async update(id: number, payload: Partial<Edan>): Promise<Edan> {
    const { data } = await api.put(`/edan/${id}`, toSnakeCase(payload))
    return toCamelCase(data.data || data)
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/edan/${id}`)
  },

  async getPendientesConsolidar(idMunicipio?: number): Promise<any[]> {
    const params: Record<string, any> = {}
    if (idMunicipio) params.id_municipio = idMunicipio
    const { data } = await api.get('/edan/consolidar/pendientes', { params })
    return data.data || data || []
  },

  async consolidar(idMunicipio: number, idTipoEvento: number, localidadIds: number[]): Promise<any> {
    const { data } = await api.post('/edan/consolidar', {
      id_municipio: idMunicipio,
      id_tipo_evento: idTipoEvento,
      localidad_ids: localidadIds
    })
    return toCamelCase(data.data || data)
  },

  async deshacerConsolidacion(idEdan: number): Promise<any> {
    const { data } = await api.put(`/edan/${idEdan}/deshacer`)
    return toCamelCase(data.data || data)
  },

  async desconsolidarLocalidad(idLocalidad: number): Promise<any> {
    const { data } = await api.put(`/edan/localidades/${idLocalidad}/desconsolidar`)
    return toCamelCase(data.data || data)
  }
}

const EDAN_PAGE_MAX = 500

async function paginateEdan(
  url: string,
  params: Record<string, unknown>,
  limit: number,
  skip = 0
): Promise<Edan[]> {
  const desired = Math.max(1, limit)
  const pageSize = Math.min(EDAN_PAGE_MAX, desired)
  const out: Edan[] = []
  let current = Math.max(0, skip || 0)
  for (let i = 0; i < 400; i++) {
    const { data } = await api.get(url, { params: { ...params, skip: current, limit: pageSize } })
    const raw = data.data || data
    const rows = Array.isArray(raw) ? raw.map(toCamelCase) : []
    out.push(...rows)
    if (rows.length < pageSize || out.length >= desired) break
    current += rows.length
  }
  return out
}
