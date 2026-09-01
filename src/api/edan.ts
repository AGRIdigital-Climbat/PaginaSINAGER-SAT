import api from './config'
import type { Edan } from '../types'
import { toSnakeCase, toCamelCase } from '../utils/camelCase'

export const edanService = {
  async getAll(params?: { skip?: number; limit?: number }): Promise<Edan[]> {
    const { data } = await api.get('/edan/', { params: { skip: 0, limit: 100000, ...params } })
    const items = data.data || data
    return Array.isArray(items) ? items.map(toCamelCase) : []
  },

  async getByUsuario(idUsuario: number, skip = 0, limit = 100000): Promise<Edan[]> {
    const { data } = await api.get('/edan/', {
      params: { id_usuario: idUsuario, skip, limit }
    })
    const items = data.data || data
    return Array.isArray(items) ? items.map(toCamelCase) : []
  },

  async getByMunicipio(idMunicipio: number, skip = 0, limit = 100000): Promise<Edan[]> {
    const { data } = await api.get('/edan/', {
      params: { id_municipio: idMunicipio, skip, limit }
    })
    const items = data.data || data
    return Array.isArray(items) ? items.map(toCamelCase) : []
  },

  async syncPull(idUsuario: number, fechaDesde?: string, skip = 0, limit = 100000): Promise<Edan[]> {
    const { data } = await api.get('/edan/sync/pull', {
      params: { id_usuario: idUsuario, fecha_desde: fechaDesde || undefined, skip, limit }
    })
    const rawItems = data.data ?? data
    const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : []
    return items.map(toCamelCase)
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
