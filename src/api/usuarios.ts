import { apiV2 as api } from './config'
import type { Usuario } from '../types'

export const usuariosService = {
  async getUsuarios(params?: { skip?: number; limit?: number; id_departamento?: number; id_provincia?: number; id_municipio?: number; q?: string; id_rol?: number; activo?: boolean; fecha_desde?: string; fecha_hasta?: string }): Promise<Usuario[]> {
    const pageSize = Math.min(params?.limit ?? 500, 500)
    const singlePage = params?.skip != null || params?.limit != null
    let skip = params?.skip ?? 0
    const all: Usuario[] = []
    for (;;) {
      const { data } = await api.get('/usuarios/', { params: { ...params, skip, limit: pageSize } })
      const items = data.data || data
      const arr = Array.isArray(items) ? items : []
      all.push(...arr)
      const total = typeof data.total === 'number' ? data.total : null
      if (singlePage) break
      if (arr.length < pageSize) break
      if (total != null && all.length >= total) break
      skip += pageSize
    }
    return all
  },

  async getUsuario(id: number): Promise<Usuario> {
    const { data } = await api.get(`/usuarios/${id}`)
    return data.data || data
  },

  async createUsuario(payload: {
    usuario: string
    contrasena: string
    nombre: string
    id_rol: number
    celular?: string
    carnet?: string
    correo?: string
    cargo?: string
    comunidad?: string
    id_departamento?: number
    id_provincia?: number
    id_municipio?: number
    activo?: boolean
  }): Promise<Usuario> {
    const { data } = await api.post('/usuarios/', { activo: true, ...payload })
    return data.data || data
  },

  async updateUsuario(id: number, payload: Partial<{
    nombre: string
    celular: string
    carnet: string
    correo: string
    cargo: string
    comunidad: string
    id_departamento: number
    id_provincia: number
    id_municipio: number
  }>): Promise<Usuario> {
    const { data } = await api.put(`/usuarios/${id}`, payload)
    return data.data || data
  },

  async updateCuenta(id: number, payload: {
    contrasena?: string
    id_rol?: number
    activo?: boolean
  }): Promise<Usuario> {
    const { data } = await api.put(`/usuarios/${id}/cuenta`, payload)
    return data.data || data
  },

  async deleteUsuario(id: number): Promise<void> {
    await api.delete(`/usuarios/${id}`)
  },

  async cambiarContrasena(id_usuario: number, nueva_contrasena: string): Promise<any> {
    const { data } = await api.post('/auth/cambiar-contrasena', { id_usuario, nueva_contrasena })
    return data.data || data
  }
}
