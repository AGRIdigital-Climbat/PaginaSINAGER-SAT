import axios from 'axios'
import { API_ENV, HOSTS, type ApiEnv } from '../src/api/apiEnv'

/* Config legado (raíz api/). Usa el entorno central de src/api/apiEnv.ts */
export type { ApiEnv }
export { API_ENV, HOSTS }

const API_BASE_URL = `${HOSTS[API_ENV]}/api/v1`

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rea_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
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

export default api
export { API_BASE_URL }

export const publicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
})
