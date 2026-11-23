import axios from 'axios'
import { deepFixMojibake } from '../utils/camelCase'

/* ═══════════════════════════════════════════════════════════════════
   ENDPOINTS GLOBALES — único lugar para cambiar los servidores.
   ─────────────────────────────────────────────────────────────────────
   Producción:  API_HOST = 'https://api.climbat.net'
   ═══════════════════════════════════════════════════════════════════ */
export const API_HOST = 'https://api.climbat.net'

/**
 * En desarrollo el tráfico va contra el proxy de Vite (`/api-climbat`), de modo
 * que la petición es same-origin: CORS deja de ocultar el status real cuando
 * openresty responde 502/504 y el interceptor de 401 sigue funcionando.
 * En producción se llama DIRECTO a api.climbat.net (URL absoluta, igual que el
 * cliente SIN-B): el backend refleja el Origin y permite Authorization, así que
 * no se necesita proxy en el servidor del dominio para /api/v1 y /api/v2.
 */
const API_PREFIX = import.meta.env.DEV ? '/api-climbat' : API_HOST

export const API_BASE_URL = `${API_PREFIX}/api/v1`
export const API_V2_BASE_URL = `${API_PREFIX}/api/v2`
/* MotorIA: antes vivía en un túnel trycloudflare aparte (hoy muerto). Ahora
   está integrada en la API v2 del MISMO servidor → en desarrollo hereda el
   destino del proxy (.env.development → VITE_DEV_API_TARGET) y en producción
   apunta a api.climbat.net, como el resto de endpoints. */
export const API_MOTORIA_BASE_URL = `${API_PREFIX}/api/v2/motor-ia`

/** URL de descarga de una foto/adjunto según versión de API. */
export function downloadUrl(ruta: string, version: 1 | 2 = 2): string {
  if (!ruta) return ''
  if (ruta.startsWith('http') || ruta.startsWith('data:')) return ruta
  const base = version === 2 ? API_V2_BASE_URL : API_BASE_URL
  return `${base}/upload/descargar/${encodeURIComponent(ruta)}`
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
})

api.interceptors.request.use((config) => {
  /* Login siempre fresco: la petición de /auth/login NUNCA lleva un JWT viejo. */
  if ((config.url || '').includes('/auth/login')) return config
  const token = localStorage.getItem('rea_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    if (response.config.responseType !== 'blob' && typeof response.data !== 'string' && !(response.data instanceof Blob)) {
      response.data = deepFixMojibake(response.data)
    }
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname
      if (currentPath !== '/login' && currentPath !== '/registro' && currentPath !== '/registro-ugr' && !currentPath.startsWith('/sinb')) {
        localStorage.removeItem('rea_token')
        localStorage.removeItem('rea_user')
        window.location.href = '/login'
      }
    }
    if (error.response?.data) error.response.data = deepFixMojibake(error.response.data)
    return Promise.reject(error)
  }
)

export default api

const apiV2 = axios.create({
  baseURL: API_V2_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
})

apiV2.interceptors.request.use((config) => {
  /* Login siempre fresco: la petición de /auth/login NUNCA lleva un JWT viejo. */
  if ((config.url || '').includes('/auth/login')) return config
  const token = localStorage.getItem('rea_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiV2.interceptors.response.use(
  (response) => {
    if (response.config.responseType !== 'blob' && typeof response.data !== 'string' && !(response.data instanceof Blob)) {
      response.data = deepFixMojibake(response.data)
    }
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname
      if (currentPath !== '/login' && currentPath !== '/registro' && currentPath !== '/registro-ugr' && !currentPath.startsWith('/sinb')) {
        localStorage.removeItem('rea_token')
        localStorage.removeItem('rea_user')
        window.location.href = '/login'
      }
    }
    if (error.response?.data) error.response.data = deepFixMojibake(error.response.data)
    return Promise.reject(error)
  }
)

export { apiV2 }

export const publicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
})

publicApi.interceptors.response.use(
  (response) => {
    response.data = deepFixMojibake(response.data)
    return response
  },
  (error) => {
    if (error.response?.data) error.response.data = deepFixMojibake(error.response.data)
    return Promise.reject(error)
  }
)
