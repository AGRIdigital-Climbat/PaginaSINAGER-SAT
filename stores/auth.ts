import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { TokenResponse } from '../types'
import { authService } from '../api/auth'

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

  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => idRol.value === 1 || idRol.value === 2 || idRol.value === 18)

  const canCreateLocalidad = computed(() => [7, 6, 4, 2, 1, 18].includes(idRol.value ?? -1))
  const canReviewLocalidad = computed(() => [6, 4, 2, 1, 18].includes(idRol.value ?? -1))
  const canConsolidar = computed(() => [6, 4, 2, 1, 18].includes(idRol.value ?? -1))
  const canAdminUsuarios = computed(() => [2, 1, 18].includes(idRol.value ?? -1))
  const isReadOnly = computed(() => idRol.value === 8)
  const canDbAdmin = computed(() => idRol.value === 1 || idRol.value === 18)
  const canFirmar = computed(() => [6, 5, 3, 1, 2, 18].includes(idRol.value ?? -1))

  const alcance = computed(() => {
    switch (idRol.value) {
      case 5: return 'departamento'
      case 6: return 'municipio'
      case 8: return 'municipio'
      case 7: return 'propio'
      default: return 'nacional'
    }
  })

  function loadFromStorage() {
    const storedToken = localStorage.getItem(STORAGE_KEY_TOKEN)
    const storedUser = localStorage.getItem(STORAGE_KEY_USER)
    if (storedToken && storedUser) {
      try {
        const userData = JSON.parse(storedUser)
        token.value = storedToken
        userId.value = userData.userId
        usuario.value = userData.usuario
        nombre.value = userData.nombre
        idRol.value = userData.idRol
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
      municipioNombre: municipioNombre.value
    }))
  }

  function applyTokenResponse(data: TokenResponse) {
    token.value = data.access_token
    userId.value = data.user_id
    usuario.value = data.usuario
    nombre.value = data.nombre
    idRol.value = data.id_rol ?? null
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
    saveToStorage()
  }

  async function login(usuarioStr: string, contrasena: string) {
    isLoading.value = true
    error.value = null
    try {
      const data = await authService.login(usuarioStr, contrasena)
      applyTokenResponse(data)
      return true
    } catch (e: any) {
      if (e.message === 'No se recibio token de autenticacion del servidor') {
        error.value = 'El servidor no devolvio un token valido. Verifique sus credenciales.'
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
    try {
      await authService.register(payload)
      const loginData = await authService.login(payload.usuario, payload.contrasena)
      applyTokenResponse(loginData)
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || e.response?.data?.message || 'Error al registrar'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function updateProfile(updates: Partial<{
    nombre: string
    celular: string
    comunidad: string
    id_departamento: number
    id_provincia: number
    id_municipio: number
    departamentoNombre: string
    provinciaNombre: string
    municipioNombre: string
  }>) {
    if (!userId.value) return false
    isLoading.value = true
    error.value = null
    try {
      const apiPayload: Record<string, any> = {}
      if (updates.nombre) apiPayload.nombre = updates.nombre
      if (updates.celular !== undefined) apiPayload.celular = updates.celular
      if (updates.comunidad !== undefined) apiPayload.comunidad = updates.comunidad
      if (updates.id_departamento) apiPayload.id_departamento = updates.id_departamento
      if (updates.id_provincia) apiPayload.id_provincia = updates.id_provincia
      if (updates.id_municipio) apiPayload.id_municipio = updates.id_municipio

      await authService.updateUsuario(userId.value, apiPayload)

      if (updates.nombre) nombre.value = updates.nombre
      if (updates.celular !== undefined) celular.value = updates.celular
      if (updates.comunidad !== undefined) comunidad.value = updates.comunidad
      if (updates.id_departamento) idDepartamento.value = updates.id_departamento
      if (updates.id_provincia) idProvincia.value = updates.id_provincia
      if (updates.id_municipio) idMunicipio.value = updates.id_municipio
      if (updates.departamentoNombre) departamentoNombre.value = updates.departamentoNombre
      if (updates.provinciaNombre) provinciaNombre.value = updates.provinciaNombre
      if (updates.municipioNombre) municipioNombre.value = updates.municipioNombre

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
    localStorage.removeItem(STORAGE_KEY_TOKEN)
    localStorage.removeItem(STORAGE_KEY_USER)
  }

  return {
    token, userId, usuario, nombre, idRol, rol, celular, carnet,
    comunidad, cargo, correo, idDepartamento, departamentoNombre, idProvincia,
    provinciaNombre, idMunicipio, municipioNombre,
    isLoading, error, isAuthenticated, isAdmin,
    canCreateLocalidad, canReviewLocalidad, canConsolidar, canAdminUsuarios,
    isReadOnly, canDbAdmin, canFirmar, alcance,
    loadFromStorage, login, register, updateProfile, logout
  }
})
