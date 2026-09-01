import api from './config'
import type { Reporte, ReporteResumen } from '../types'

export const reportesService = {
  async getById(id: number): Promise<ReporteResumen | null> {
    const { data } = await api.get(`/rea/reportes/${id}`)
    const item = data.data || data
    return item?.id_reporte ? item : null
  },
  async getReportesAll(): Promise<ReporteResumen[]> {
    const { data } = await api.get('/rea/reportes', { params: { skip: 0, limit: 100000 } })
    const items = data.data || data
    return Array.isArray(items) ? items : []
  },

  async getReportes(params?: {
    id_estado?: number
    id_municipio?: number
    skip?: number
    limit?: number
  }): Promise<Reporte[]> {
    const { data } = await api.get('/rea/reportes', { params: { skip: 0, limit: 1000000, ...params } })
    return data.data || data
  },

  async getMisReportes(idUsuario: number, skip = 0, limit = 1000000): Promise<ReporteResumen[]> {
    const { data } = await api.get('/rea/reportes/mis-reportes', {
      params: { id_usuario: idUsuario, skip, limit }
    })
    const items = data.data || data
    return Array.isArray(items) ? items : []
  },

  async getReportesMunicipio(idMunicipio: number, skip = 0, limit = 1000000): Promise<ReporteResumen[]> {
    const { data } = await api.get('/rea/reportes', {
      params: { id_municipio: idMunicipio, skip, limit }
    })
    const items = data.data || data
    return Array.isArray(items) ? items : []
  },

  async getMisResumenReportes(idUsuario: number, skip = 0, limit = 1000000): Promise<ReporteResumen[]> {
    const { data } = await api.get('/rea/reportes/mis-resumen', {
      params: { id_usuario: idUsuario, skip, limit }
    })
    const items = data.data || data
    return Array.isArray(items) ? items : []
  },

  async createReporte(reporteData: Partial<Reporte>): Promise<Reporte> {
    const { data } = await api.post('/rea/reportes', reporteData)
    return data.data || data
  },

  async createReporteConFoto(formData: FormData): Promise<Reporte> {
    const { data } = await api.post('/rea/reportes/con-foto', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    })
    return data.data || data
  },

  async updateReporte(id: number, reporteData: Partial<Reporte>): Promise<Reporte> {
    const { data } = await api.put(`/rea/reportes/${id}`, reporteData)
    return data.data || data
  },

  async deleteReporte(id: number): Promise<void> {
    await api.delete(`/rea/reportes/${id}`)
  },

  async actualizarEstado(id: number, idEstado: number): Promise<Reporte> {
    const { data } = await api.put(`/rea/reportes/${id}/estado`, { id_estado: idEstado })
    return data.data || data
  }
}
