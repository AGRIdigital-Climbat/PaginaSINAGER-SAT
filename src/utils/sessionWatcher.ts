import { useAuthStore } from '../stores/auth'

const STORAGE_KEY_TOKEN = 'rea_token'
const STORAGE_KEY_USER = 'rea_user'

let iniciado = false

/**
 * Vigilancia global de la sesión:
 * - Si el localStorage fue borrado (cache/datos) con la sesión activa → cierra sesión y va a /login.
 * - Si se cumplió el tiempo de expiración (roles con expires_at) → cierra sesión y va a /login.
 * El intervalo cada 60s cubre el borrado en la misma pestaña; el evento 'storage'
 * cubre el borrado desde otras pestañas.
 */
export function iniciarVigilanciaSesion() {
  if (iniciado) return
  iniciado = true

  function expulsarSesion(cerrarSesion: boolean) {
    const auth = useAuthStore()
    if (cerrarSesion) auth.logout()
    const path = window.location.pathname
    /* Usuario dentro del módulo SIN-B: solo se cierra la sesión EDAN,
       sin sacarlo de /sinb (cada módulo maneja su propia sesión). */
    if (path.startsWith('/sinb')) return
    if (path !== '/login') {
      window.location.href = '/login'
    }
  }

  function verificar() {
    const auth = useAuthStore()
    if (!auth.isAuthenticated) return
    if (auth.cacheEliminado() || auth.estaExpirada()) {
      expulsarSesion(true)
    }
  }

  window.setInterval(verificar, 60_000)

  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY_TOKEN && event.key !== STORAGE_KEY_USER) return
    verificar()
  })
}