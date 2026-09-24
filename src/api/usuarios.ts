import { apiV2 as api } from './config'
import type { Usuario } from '../types'

export const usuariosService = {
  async getUsuarios(params?: { skip?: number; limit?: number; id_departamento?: number; id_municipio?: number }): Promise<Usuario[]> {
    const { data } = await api.get('/usuarios/', { params: { skip: 0, limit: 1000000, ...params } })
    const items = data.data || data
    return Array.isArray(items) ? items : []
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
