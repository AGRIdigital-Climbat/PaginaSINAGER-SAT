import axios from 'axios'
import { API_V2_BASE_URL, downloadUrl } from './config'
import { toCamelCase } from '../utils/camelCase'

export { API_V2_BASE_URL }

export const apiV2 = axios.create({
  baseURL: API_V2_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
})

apiV2.interceptors.request.use((config) => {
  const token = localStorage.getItem('rea_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiV2.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname
      if (currentPath !== '/login' && currentPath !== '/registro' && currentPath !== '/registro-ugr') {
        localStorage.removeItem('rea_token')
        localStorage.removeItem('rea_user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

function unwrap<T>(raw: any): T {
  return (raw?.data ?? raw) as T
}

function unwrapList(raw: any): any[] {
  const body = raw?.data ?? raw
  const items = Array.isArray(body) ? body : body ? [body] : []
  return items.map(toCamelCase)
}

/** URL de descarga de una foto en v2 (mantiene http/data: tal cual). */
export function fotoUrlV2(ruta: string): string {
  return downloadUrl(ruta, 2)
}

export const edanV2Service = {
  /** Lista mis localidades del usuario (completo o comprimido). */
  async listarMisReportes(opts: { idUsuario?: number | null; idMunicipio?: number | null; modo?: 'completo' | 'comprimido' } = {}) {
    const { data } = await apiV2.get('/edan/localidades/mis-reportes', {
      params: {
        modo: opts.modo || 'comprimido',
        id_usuario: opts.idUsuario ?? undefined,
        id_municipio: opts.idMunicipio ?? undefined,
        skip: 0,
        limit: 500
      }
    })
    return unwrapList(data)
  },

  /** Lista localidades de un municipio (rol 6). */
  async getByMunicipio(idMunicipio: number, skip = 0, limit = 500) {
    const { data } = await apiV2.get(`/edan/localidades/municipio/${idMunicipio}`, {
      params: { skip, limit }
    })
    return unwrapList(data)
  },

  /** GeoJSON del municipio para el contorno en el mapa. */
  async getMunicipioGeoJson(idMunicipio: number): Promise<any> {
    const { data } = await apiV2.get(`/shared/municipios/${idMunicipio}/geojson`)
    return data?.data ?? data ?? null
  },

  /** UPSERT de la localidad completa por id_local (UUID). */
  async crearDocumento(documento: Record<string, unknown>) {
    const { data } = await apiV2.post('/edan/localidades/documento', documento, {
      timeout: 90000
    })
    return unwrap<Record<string, any>>(data)
  },

  /** Actualiza la localidad existente (PUT /documento por id_local). */
  async actualizarDocumento(idLocal: string, documento: Record<string, unknown>) {
    const { data } = await apiV2.put(`/edan/localidades/${idLocal}/documento`, documento, {
      timeout: 90000
    })
    return unwrap<Record<string, any>>(data)
  },

  /** Obtiene la localidad completa como documento (acepta id_local o id_edan_localidad). */
  async obtenerDocumento(idLocalidad: string | number) {
    const { data } = await apiV2.get(`/edan/localidades/${idLocalidad}/documento`, {
      timeout: 60000
    })
    return unwrap<Record<string, any>>(data)
  },

  /** Sube una foto: POST /upload → { path: "/uploads/..." } */
  async subirFoto(file: File, idEdanLocalidad?: number | null) {
    const fd = new FormData()
    fd.append('file', file)
    const userId = localStorage.getItem('rea_user')
    if (userId) {
      try {
        const parsed = JSON.parse(userId)
        if (parsed.userId) fd.append('id_usuario', String(parsed.userId))
      } catch { /* ignore */ }
    }
    if (idEdanLocalidad) fd.append('id_edan_localidad', String(idEdanLocalidad))
    const { data } = await apiV2.post('/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    })
    const body = unwrap<Record<string, any>>(data)
    return body?.path ? String(body.path) : null
  }
}