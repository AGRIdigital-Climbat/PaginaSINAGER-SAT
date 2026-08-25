import axios from 'axios'

const API_BASE_URL = 'https://api.climbat.net/api/v1'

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

let isRedirectingToLogin = false

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !isRedirectingToLogin) {
      const currentPath = window.location.pathname
      if (currentPath !== '/login' && currentPath !== '/registro') {
        isRedirectingToLogin = true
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
