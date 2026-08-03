import api from './config'
import type { Edan } from '../types'
import { toSnakeCase, toCamelCase } from '../utils/camelCase'

export const edanService = {
  async getAll(params?: { skip?: number; limit?: number }): Promise<Edan[]> {
    const { data } = await api.get('/edan/evaluaciones', { params: { skip: 0, limit: 100000, ...params } })
    const items = data.data || data
    return Array.isArray(items) ? items.map(toCamelCase) : []
  },

  async getByUsuario(idUsuario: number, skip = 0, limit = 100000): Promise<Edan[]> {
    const { data } = await api.get('/edan/evaluaciones/mis-evaluaciones', {
      params: { id_usuario: idUsuario, skip, limit }
    })
    const items = data.data || data
    return Array.isArray(items) ? items.map(toCamelCase) : []
  },

  async getByMunicipio(idMunicipio: number, skip = 0, limit = 100000): Promise<Edan[]> {
    const { data } = await api.get('/edan/evaluaciones', {
      params: { id_municipio: idMunicipio, skip, limit }
    })
    const items = data.data || data
    return Array.isArray(items) ? items.map(toCamelCase) : []
  },

  async getById(id: number): Promise<Edan> {
    const { data } = await api.get(`/edan/evaluaciones/${id}`)
    return toCamelCase(data.data || data)
  },

  async create(payload: Partial<Edan>): Promise<Edan> {
    const { data } = await api.post('/edan/evaluaciones', toSnakeCase(payload))
    return toCamelCase(data.data || data)
  },

  async update(id: number, payload: Partial<Edan>): Promise<Edan> {
    const { data } = await api.put(`/edan/evaluaciones/${id}`, toSnakeCase(payload))
    return toCamelCase(data.data || data)
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/edan/evaluaciones/${id}`)
  }
}
