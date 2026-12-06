import axios from 'axios'
import { deepFixMojibake } from '../../utils/camelCase'
import { API_HOST } from '../../api/config'

/* Cliente API independiente del módulo Repositorio Nacional.
   Token propio: repo_token/repo_user (no toca rea_* ni sinb_*).
   Host de producción centralizado en src/api/config.ts (API_ENV). */

export const REPO_API_HOST = import.meta.env.DEV ? '' : API_HOST
export const REPO_API_BASE_URL = `${REPO_API_HOST}/api/v2`

export const REPO_STORAGE_TOKEN = 'repo_token'
export const REPO_STORAGE_USER = 'repo_user'

const client = axios.create({
  baseURL: REPO_API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  }
})

client.interceptors.request.use((config) => {
  if ((config.url || '').includes('/auth/login')) return config
  const token = localStorage.getItem(REPO_STORAGE_TOKEN)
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
      if (path.startsWith('/repositorio_nacional') && path !== '/repositorio_nacional/login') {
        localStorage.removeItem(REPO_STORAGE_TOKEN)
        localStorage.removeItem(REPO_STORAGE_USER)
        window.location.href = '/repositorio_nacional/login'
      }
    }
    if (error.response?.data && !(error.response.data instanceof Blob)) {
      error.response.data = deepFixMojibake(error.response.data)
    }
    return Promise.reject(error)
  }
)

export default client
