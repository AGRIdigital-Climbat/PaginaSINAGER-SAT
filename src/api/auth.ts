import api from './config'
import { apiV2 } from './config'
import type { TokenResponse, Usuario } from '../types'

/**
 * Diagnostico cuando el login responde 200 pero sin token: casi siempre la
 * peticion no llego al backend (p. ej. el servidor del dominio devuelve el
 * index.html de la propia SPA porque /api/* no esta proxiado al backend
 * configurado). Incluye que llego de verdad (URL, status, Content-Type
 * y un fragmento) para que el error se explique solo en pantalla.
 */
function diagnosticoSinToken(res: any): string {
  const url = `${String(res?.config?.baseURL ?? '')}${String(res?.config?.url ?? '/auth/login')}`
  const status = res?.status ?? '—'
  const contentType = String(res?.headers?.['content-type'] ?? res?.headers?.['Content-Type'] ?? '—')
  const cuerpo: any = res?.data
  const esTexto = typeof cuerpo === 'string'
  const tipo = esTexto ? 'texto/HTML' : cuerpo && typeof cuerpo === 'object' ? 'JSON' : 'sin cuerpo'
  let fragmento = ''
  try {
    fragmento = String(esTexto ? cuerpo : JSON.stringify(cuerpo)).replace(/\s+/g, ' ').slice(0, 120)
  } catch {
    fragmento = ''
  }
  const vinoHtml = esTexto || contentType.includes('text/html')
  const pista = vinoHtml
    ? 'La respuesta no vino del backend (llego HTML de la propia web): verifique que /api/v1 y /api/v2 del dominio esten proxeados al backend configurado en src/api/config.ts (API_ENV/API_HOST).'
    : 'El servidor respondio sin access_token/token en el cuerpo: revise la respuesta real en la pestana Network (F12).'
  return (
    `El servidor no devolvio un token valido (HTTP ${status}, ${tipo}, ${url}, Content-Type: ${contentType}). ` +
    `${pista}${fragmento ? ` Respuesta recibida: "${fragmento}"` : ''}`
  )
}

export const authService = {
  async login(usuario: string, contrasena: string): Promise<TokenResponse> {
    /* Login SIEMPRE fresco: sin Authorization viejo, sin cache del navegador
       y con un reintento si el servidor responde 200 pero sin token. */
    const cfg = {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache'
      },
      // @ts-ignore — evita que un axios/adapter cachee la respuesta
      cache: 'no-store'
    }

    let data: any = null
    let res: any = null
    let intento = 0
    while (true) {
      intento++
      res = await apiV2.post('/auth/login', { usuario, contrasena }, cfg)
      data = res.data
      const bruto = data?.data ?? data
      const token = bruto?.access_token || bruto?.token || bruto?.accessToken || data?.access_token
      if (token) break
      if (intento >= 2) {
        if (data?.success === false && (data?.message || data?.detail)) {
          throw new Error(String(data.message || data.detail))
        }
        throw new Error(diagnosticoSinToken(res))
      }
      // 200 sin token → respuesta incompleta/cacheada: se reintenta una vez.
    }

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

    /* El login v2 no trae expires_at: se decodifica del propio JWT (claim exp)
       para que la vigilancia de sesion siga expirando igual que con v1. */
    if (!tokenResponse.expires_at && tokenResponse.access_token.includes('.')) {
      try {
        const payload = JSON.parse(
          atob(tokenResponse.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
        )
        if (payload?.exp) tokenResponse.expires_at = new Date(payload.exp * 1000).toISOString()
      } catch { /* JWT no decodificable: queda sin expiracion local (hasta el 401) */ }
    }

    /* El login v2 tampoco incluye ubicacion ni perfil (celular, carnet, cargo...);
       sin ubicacion el alcance por municipio/departamento quedaria en null y las
       vistas filtradas verrian vacio. Se rellena suavemente desde GET /usuarios/{id}:
       si falla, el login continúa igual que antes. */
    if (!tokenResponse.departamento && !tokenResponse.provincia && !tokenResponse.municipio && tokenResponse.user_id) {
      try {
        const u: any = await apiV2.get(`/usuarios/${tokenResponse.user_id}`, {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
        })
        const usr: any = u.data?.data ?? u.data
        if (usr) {
          tokenResponse.departamento = usr.departamento
            ? { id: usr.departamento.id, nombre: usr.departamento.nombre ?? '' }
            : usr.id_departamento ? { id: usr.id_departamento, nombre: '' } : undefined
          tokenResponse.provincia = usr.provincia
            ? { id: usr.provincia.id, nombre: usr.provincia.nombre ?? '' }
            : usr.id_provincia ? { id: usr.id_provincia, nombre: '' } : undefined
          tokenResponse.municipio = usr.municipio
            ? { id: usr.municipio.id, nombre: usr.municipio.nombre ?? '' }
            : usr.id_municipio ? { id: usr.id_municipio, nombre: '' } : undefined
          tokenResponse.celular = tokenResponse.celular ?? usr.celular ?? null
          tokenResponse.carnet = tokenResponse.carnet ?? usr.carnet ?? null
          tokenResponse.comunidad = tokenResponse.comunidad ?? usr.comunidad ?? null
          tokenResponse.cargo = tokenResponse.cargo ?? usr.cargo ?? null
          tokenResponse.correo = tokenResponse.correo ?? usr.correo ?? null
        }
      } catch { /* sin ubicacion: el alcance lo determinara el rol */ }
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
