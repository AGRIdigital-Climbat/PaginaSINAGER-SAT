import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { TokenResponse } from '../types'
import { authService } from '../api/auth'
import { getAlcance, esRolBloqueado, esRolNombreBloqueado } from '../utils/roles'
import type { Alcance } from '../utils/roles'

const STORAGE_KEY_TOKEN = 'rea_token'
const STORAGE_KEY_USER = 'rea_user'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(null)
  const userId = ref<number | null>(null)
  const usuario = ref<string | null>(null)
  const nombre = ref<string | null>(null)
  const idRol = ref<number | null>(null)
  const rol = ref<string | null>(null)
  const celular = ref<string | null>(null)
  const carnet = ref<string | null>(null)
  const comunidad = ref<string | null>(null)
  const cargo = ref<string | null>(null)
  const correo = ref<string | null>(null)
  const idDepartamento = ref<number | null>(null)
  const departamentoNombre = ref<string | null>(null)
  const idProvincia = ref<number | null>(null)
  const provinciaNombre = ref<string | null>(null)
  const idMunicipio = ref<number | null>(null)
  const municipioNombre = ref<string | null>(null)
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const alcanceConfirmado = ref(false)
  const welcomeToast = ref<string | null>(null)
  const expiresAt = ref<string | null>(null)

  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => idRol.value === 1 || idRol.value === 2 || idRol.value === 3 || idRol.value === 4 || idRol.value === 9 || idRol.value === 18)
  const alcance = computed<Alcance>(() => getAlcance(idRol.value))

  function loadFromStorage() {
    const storedToken = localStorage.getItem(STORAGE_KEY_TOKEN)
    const storedUser = localStorage.getItem(STORAGE_KEY_USER)
    if (storedToken && storedUser) {
      try {
        const userData = JSON.parse(storedUser)
        if (esRolBloqueado(userData.idRol) || esRolNombreBloqueado(userData.rol)) {
          logout()
          return
        }
        token.value = storedToken
        userId.value = userData.userId ?? userData.user_id ?? null
        usuario.value = userData.usuario
        nombre.value = userData.nombre
        /* camelCase es el formato que guarda saveToStorage; snake se acepta por
           tolerancia (sesiones escritas a mano o por herramientas externas). */
        const rawRol = userData.idRol ?? userData.id_rol ?? null
        idRol.value = rawRol != null ? Number(rawRol) : null
        rol.value = userData.rol
        celular.value = userData.celular
        carnet.value = userData.carnet
        comunidad.value = userData.comunidad
        cargo.value = userData.cargo ?? null
        correo.value = userData.correo ?? null
        idDepartamento.value = userData.idDepartamento
        departamentoNombre.value = userData.departamentoNombre
        idProvincia.value = userData.idProvincia
        provinciaNombre.value = userData.provinciaNombre
        idMunicipio.value = userData.idMunicipio
        municipioNombre.value = userData.municipioNombre
        alcanceConfirmado.value = userData.alcanceConfirmado ?? false
        expiresAt.value = userData.expiresAt ?? null
      } catch {
        logout()
      }
    }
  }

  function saveToStorage() {
    localStorage.setItem(STORAGE_KEY_TOKEN, token.value!)
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify({
      userId: userId.value,
      usuario: usuario.value,
      nombre: nombre.value,
      idRol: idRol.value,
      rol: rol.value,
      celular: celular.value,
      carnet: carnet.value,
      comunidad: comunidad.value,
      cargo: cargo.value,
      correo: correo.value,
      idDepartamento: idDepartamento.value,
      departamentoNombre: departamentoNombre.value,
      idProvincia: idProvincia.value,
      provinciaNombre: provinciaNombre.value,
      idMunicipio: idMunicipio.value,
      municipioNombre: municipioNombre.value,
      alcanceConfirmado: alcanceConfirmado.value,
      expiresAt: expiresAt.value
    }))
  }

  function applyTokenResponse(data: TokenResponse) {
    token.value = data.access_token
    userId.value = data.user_id
    usuario.value = data.usuario
    nombre.value = data.nombre
    idRol.value = data.id_rol != null ? Number(data.id_rol) : null
    rol.value = data.rol ?? null
    celular.value = data.celular ?? null
    carnet.value = data.carnet ?? null
    comunidad.value = data.comunidad ?? null
    cargo.value = data.cargo ?? null
    correo.value = data.correo ?? null
    idDepartamento.value = data.departamento?.id ?? null
    departamentoNombre.value = data.departamento?.nombre ?? null
    idProvincia.value = data.provincia?.id ?? null
    provinciaNombre.value = data.provincia?.nombre ?? null
    idMunicipio.value = data.municipio?.id ?? null
    municipioNombre.value = data.municipio?.nombre ?? null
    alcanceConfirmado.value = false
    expiresAt.value = data.expires_at ?? null
    welcomeToast.value = `Bienvenido, ${data.nombre || usuario.value || 'Usuario'}`
    if (data.rol) welcomeToast.value += ` — ${data.rol}`
    saveToStorage()
  }

  async function login(usuarioStr: string, contrasena: string) {
    isLoading.value = true
    error.value = null
    /* Token SIEMPRE nuevo: se descarta lo que haya en cache (storage + memoria)
       antes de pedir credenciales, y se cierran SIN-B y Repositorio (exclusivas). */
    logout()
    localStorage.removeItem('sinb_token')
    localStorage.removeItem('sinb_user')
    localStorage.removeItem('repo_token')
    localStorage.removeItem('repo_user')
    try {
      const data = await authService.login(usuarioStr, contrasena)
      if (esRolBloqueado(data.id_rol) || esRolNombreBloqueado(data.rol)) {
        error.value = 'Su rol no tiene acceso a esta aplicación. Inicie sesión en SIN-B.'
        return false
      }
      applyTokenResponse(data)
      return true
    } catch (e: any) {
      if (e.message && !e.response) {
        /* Mensaje propio del servicio: login sin token (trae el diagnostico
           de que llego del servidor y la pista del proxy), success:false del
           backend, etc. */
        error.value = e.message
      } else if (e.response?.status === 401 || e.response?.status === 403) {
        error.value = 'Credenciales incorrectas. Verifique su carnet y contrasena.'
      } else if (e.response?.status === 404) {
        error.value = 'Servicio no disponible. Verifique la conexion al servidor.'
      } else if (e.response?.status >= 500) {
        error.value = 'Error del servidor. Intente nuevamente.'
      } else if (e.code === 'ERR_NETWORK' || e.message?.includes('Network Error')) {
        error.value = 'Sin conexion a internet. Verifique su red.'
      } else {
        error.value = e.response?.data?.detail || e.response?.data?.message || e.message || 'Error al iniciar sesion'
      }
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function register(payload: {
    usuario: string
    contrasena: string
    nombre: string
    celular?: string
    carnet?: string
    comunidad?: string
    id_departamento?: number
    id_provincia?: number
    id_municipio?: number
  }) {
    isLoading.value = true
    error.value = null
    /* Registro + ingreso: también con token fresco (sin cache previa). */
    logout()
    localStorage.removeItem('sinb_token')
    localStorage.removeItem('sinb_user')
    localStorage.removeItem('repo_token')
    localStorage.removeItem('repo_user')
    try {
      await authService.register(payload)
      const loginData = await authService.login(payload.usuario, payload.contrasena)
      if (esRolBloqueado(loginData.id_rol) || esRolNombreBloqueado(loginData.rol)) {
        error.value = 'Su rol no tiene acceso a esta aplicación.'
        return false
      }
      applyTokenResponse(loginData)
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || e.response?.data?.message || e.message || 'Error al registrar'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function updateProfile(updates: Partial<{
    nombre: string
    correo: string
    celular: string
    cargo: string
    comunidad: string
  }>) {
    if (!userId.value) return false
    isLoading.value = true
    error.value = null
    try {
      const apiPayload: Record<string, any> = {}
      if (updates.nombre) apiPayload.nombre = updates.nombre
      if (updates.correo !== undefined) apiPayload.correo = updates.correo
      if (updates.celular !== undefined) apiPayload.celular = updates.celular
      if (updates.cargo !== undefined) apiPayload.cargo = updates.cargo
      if (updates.comunidad !== undefined) apiPayload.comunidad = updates.comunidad

      await authService.updateUsuario(userId.value, apiPayload)

      if (updates.nombre) nombre.value = updates.nombre
      if (updates.correo !== undefined) correo.value = updates.correo
      if (updates.celular !== undefined) celular.value = updates.celular
      if (updates.cargo !== undefined) cargo.value = updates.cargo
      if (updates.comunidad !== undefined) comunidad.value = updates.comunidad

      saveToStorage()
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al actualizar perfil'
      return false
    } finally {
      isLoading.value = false
    }
  }

  function logout() {
    token.value = null
    userId.value = null
    usuario.value = null
    nombre.value = null
    idRol.value = null
    rol.value = null
    celular.value = null
    carnet.value = null
    comunidad.value = null
    cargo.value = null
    correo.value = null
    idDepartamento.value = null
    departamentoNombre.value = null
    idProvincia.value = null
    provinciaNombre.value = null
    idMunicipio.value = null
    municipioNombre.value = null
    alcanceConfirmado.value = false
    expiresAt.value = null
    localStorage.removeItem(STORAGE_KEY_TOKEN)
    localStorage.removeItem(STORAGE_KEY_USER)
  }

  /** true si hay fecha de expiración registrada y ya venció. */
  function estaExpirada(): boolean {
    if (!expiresAt.value) return false
    return Date.now() >= new Date(expiresAt.value).getTime()
  }

  /** true si la sesión en memoria quedó huérfana (localStorage borrado). */
  function cacheEliminado(): boolean {
    if (!token.value) return false
    return !localStorage.getItem(STORAGE_KEY_TOKEN) && !localStorage.getItem(STORAGE_KEY_USER)
  }

  function confirmarAlcance() {
    alcanceConfirmado.value = true
    saveToStorage()
  }

  function consumeWelcomeToast(): string | null {
    const msg = welcomeToast.value
    welcomeToast.value = null
    return msg
  }

  return {
    token, userId, usuario, nombre, idRol, rol, celular, carnet,
    comunidad, cargo, correo, idDepartamento, departamentoNombre, idProvincia,
    provinciaNombre, idMunicipio, municipioNombre, expiresAt,
    isLoading, error, isAuthenticated, isAdmin, alcance, alcanceConfirmado, welcomeToast,
    loadFromStorage, login, register, updateProfile, logout, confirmarAlcance, consumeWelcomeToast,
    estaExpirada, cacheEliminado
  }
})
