import axios from 'axios'
import { deepFixMojibake } from '../../utils/camelCase'
import { API_HOST } from '../../api/config'

/* ═══════════════════════════════════════════════════════════════════
   CLIENTE API DEL MÓDULO SIN-B — independiente del de EDAN/RIDA.
   ─────────────────────────────────────────────────────────────────────
   • Base: api/v2 (grupo SIN-B + shared + ndvi). En DESARROLLO el host se
     deja vacío para que las rutas relativas (/api/v2, /uploads) pasen por
     el proxy de Vite → destino definido en `.env.development`
     (VITE_DEV_API_TARGET). En producción, llamada directa al host activo
     (configurado en src/api/config.ts → API_ENV).
   • Token propio: localStorage `sinb_token` (NUNCA toca `rea_token`).
   • 401 → limpia `sinb_*` y redirige a /sinb/login (no a /login de EDAN).
   ═══════════════════════════════════════════════════════════════════ */

export const SINB_API_HOST = import.meta.env.DEV ? '' : API_HOST
export const SINB_API_BASE_URL = `${SINB_API_HOST}/api/v2`

export const SINB_STORAGE_TOKEN = 'sinb_token'
export const SINB_STORAGE_USER = 'sinb_user'

/** URL de descarga de un archivo alojado en upload/v2. */
export function sinbDownloadUrl(ruta: string): string {
  if (!ruta) return ''
  if (ruta.startsWith('http') || ruta.startsWith('data:')) return ruta
  // Archivos estáticos (/uploads/...): el endpoint /upload/descargar/{ruta}
  // exige Bearer y un <img src> NO puede mandar Authorization (401 → foto
  // invisible). El host público sí los sirve (200 image/*).
  const rel = ruta.startsWith('/') ? ruta : `/${ruta}`
  if (rel.startsWith('/uploads/')) return `${SINB_API_HOST}${rel}`
  return `${SINB_API_BASE_URL}/upload/descargar/${encodeURIComponent(ruta)}`
}

const client = axios.create({
  baseURL: SINB_API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  }
})

client.interceptors.request.use((config) => {
  /* Login siempre fresco: la petición de /auth/login NUNCA lleva un JWT viejo. */
  if ((config.url || '').includes('/auth/login')) return config
  const token = localStorage.getItem(SINB_STORAGE_TOKEN)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (response) => {
    if (
      response.config.responseType !== 'blob' &&
      typeof response.data !== 'string' &&
      !(response.data instanceof Blob)
    ) {
      response.data = deepFixMojibake(response.data)
    }
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname
      if (path.startsWith('/sinb') && path !== '/sinb/login') {
        localStorage.removeItem(SINB_STORAGE_TOKEN)
        localStorage.removeItem(SINB_STORAGE_USER)
        window.location.href = '/sinb/login'
      }
    }
    if (error.response?.data && !(error.response.data instanceof Blob)) {
      error.response.data = deepFixMojibake(error.response.data)
    }
    return Promise.reject(error)
  }
)

export default client
