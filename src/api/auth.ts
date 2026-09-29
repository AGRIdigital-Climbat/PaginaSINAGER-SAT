import api from './config'
import { apiV2 } from './config'
import type { TokenResponse, Usuario } from '../types'

export const authService = {
  async login(usuario: string, contrasena: string): Promise<TokenResponse> {
    const { data } = await api.post('/auth/login', { usuario, contrasena })

    const raw = data.data || data

    const tokenResponse: TokenResponse = {
      access_token: raw.access_token || raw.token || raw.accessToken || '',
      token_type: raw.token_type || raw.tokenType || 'Bearer',
      user_id: raw.user_id || raw.userId || raw.id_usuario || raw.id || 0,
      usuario: raw.usuario || raw.username || usuario,
      nombre: raw.nombre || raw.name || raw.nombre_completo || '',
      id_rol: raw.id_rol || raw.idRol || raw.rol_id || null,
      rol: raw.rol || raw.role || raw.rol_nombre || null,
      celular: raw.celular || raw.phone || null,
      carnet: raw.carnet || null,
      comunidad: raw.comunidad || null,
      departamento: raw.departamento || raw.dep || null,
      provincia: raw.provincia || raw.prov || null,
      municipio: raw.municipio || raw.mun || null,
      expires_at: raw.expires_at ?? raw.expiresAt ?? null,
      expires_in: raw.expires_in ?? raw.expiresIn ?? null
    }

    if (!tokenResponse.access_token) {
      throw new Error('No se recibio token de autenticacion del servidor')
    }

    return tokenResponse
  },

  async register(payload: {
    usuario: string
    contrasena: string
    nombre: string
    celular?: string
    carnet?: string
    comunidad?: string
    id_departamento?: number
    id_provincia?: number
    id_municipio?: number
  }): Promise<any> {
    const { data } = await api.post('/usuarios/', {
      ...payload,
      id_rol: 7,
      activo: true
    })
    return data
  },

  async registerUGR(payload: {
    usuario: string
    contrasena: string
    nombre: string
    celular?: string
    carnet?: string
    comunidad?: string
    correo?: string
    cargo?: string
    id_departamento?: number
    id_provincia?: number
    id_municipio?: number
  }): Promise<any> {
    const { data } = await api.post('/usuarios/', {
      ...payload,
      id_rol: 4,
      activo: true
    })
    return data
  },

  async getUsuario(id: number): Promise<Usuario> {
    const { data } = await apiV2.get(`/usuarios/${id}`)
    return data.data || data
  },

  async updateUsuario(id: number, payload: Partial<Usuario>): Promise<Usuario> {
    const { data } = await apiV2.put(`/usuarios/${id}`, payload)
    return data.data || data
  }
}
