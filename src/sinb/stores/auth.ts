import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authService from '../api/auth'
import { SINB_STORAGE_TOKEN, SINB_STORAGE_USER } from '../api/client'
import { mensajeError } from '../api/env'

/* Store de sesión SIN-B — claves propias `sinb_token` / `sinb_user`.
   Completamente independiente del store `auth` de EDAN/RIDA (rea_*). */

interface UsuarioSinb {
  userId: number | null
  usuario: string | null
  nombre: string | null
  idRol: number | null
  rol: string | null
  permisos: string | null
  /* Alcance geográfico del usuario (filtros por rol, §1.11) */
  idDepartamento?: number | null
  departamentoNombre?: string | null
  idProvincia?: number | null
  provinciaNombre?: string | null
  idMunicipio?: number | null
  municipioNombre?: string | null
  comunidad?: string | null
}

const VACIO: UsuarioSinb = {
  userId: null, usuario: null, nombre: null, idRol: null, rol: null, permisos: null,
  idDepartamento: null, departamentoNombre: null,
  idProvincia: null, provinciaNombre: null,
  idMunicipio: null, municipioNombre: null,
  comunidad: null
}

export const useSinbAuthStore = defineStore('sinb-auth', () => {
  const token = ref<string | null>(null)
  const user = ref<UsuarioSinb>({ ...VACIO })
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const permisos = ref<any>(null)
  let cargado = false

  const isAuthenticated = computed(() => !!token.value)
  const idRol = computed(() => user.value.idRol)
  const nombre = computed(() => user.value.nombre)
  const rol = computed(() => user.value.rol)
  const idDepartamento = computed(() => user.value.idDepartamento ?? null)
  const departamentoNombre = computed(() => user.value.departamentoNombre ?? null)
  const idProvincia = computed(() => user.value.idProvincia ?? null)
  const provinciaNombre = computed(() => user.value.provinciaNombre ?? null)
  const idMunicipio = computed(() => user.value.idMunicipio ?? null)
  const municipioNombre = computed(() => user.value.municipioNombre ?? null)
  const comunidad = computed(() => user.value.comunidad ?? null)
  const userInitials = computed(() => {
    const partes = (user.value.nombre || user.value.usuario || '').split(' ').filter(Boolean)
    return ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase() || 'U'
  })

  /** Carga perezosa desde localStorage (segura dentro de guards/setup). */
  function asegurarCargado() {
    if (cargado) return
    cargado = true
    const t = localStorage.getItem(SINB_STORAGE_TOKEN)
    const u = localStorage.getItem(SINB_STORAGE_USER)
    if (t && u) {
      try {
        token.value = t
        user.value = { ...VACIO, ...JSON.parse(u) }
      } catch {
        limpiar()
      }
    }
  }

  function guardar() {
    localStorage.setItem(SINB_STORAGE_TOKEN, token.value!)
    localStorage.setItem(SINB_STORAGE_USER, JSON.stringify(user.value))
  }

  function limpiar() {
    token.value = null
    user.value = { ...VACIO }
    localStorage.removeItem(SINB_STORAGE_TOKEN)
    localStorage.removeItem(SINB_STORAGE_USER)
  }

  async function login(usuario: string, contrasena: string) {
    isLoading.value = true
    error.value = null
    /* Token SIEMPRE nuevo: se descarta lo que haya en cache (storage + memoria)
       antes de pedir credenciales, y se cierran EDAN y Repositorio (exclusivas). */
    limpiar()
    permisos.value = null
    localStorage.removeItem('rea_token')
    localStorage.removeItem('rea_user')
    localStorage.removeItem('repo_token')
    localStorage.removeItem('repo_user')
    try {
      const data = await authService.login(usuario, contrasena)
      token.value = data.access_token
      user.value = {
        userId: data.user_id ?? null,
        usuario: data.usuario ?? usuario,
        nombre: data.nombre ?? data.usuario ?? usuario,
        idRol: data.id_rol ?? null,
        rol: data.rol ?? null,
        permisos: data.permisos ?? null,
        /* Alcance geográfico (mismas claves que EDAN: data.departamento/provincia/municipio) */
        idDepartamento: data.departamento?.id ?? data.id_departamento ?? null,
        departamentoNombre: data.departamento?.nombre ?? null,
        idProvincia: data.provincia?.id ?? data.id_provincia ?? null,
        provinciaNombre: data.provincia?.nombre ?? null,
        idMunicipio: data.municipio?.id ?? data.id_municipio ?? null,
        municipioNombre: data.municipio?.nombre ?? null,
        comunidad: data.comunidad ?? null
      }
      cargado = true
      guardar()
      // Carga perezosa de permisos (no bloquea el ingreso).
      cargarPermisos().catch(() => {})
      return true
    } catch (e: any) {
      error.value = mensajeError(e)
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function cargarPermisos() {
    if (!token.value) return
    try {
      permisos.value = await authService.misPermisos()
    } catch {
      permisos.value = null
    }
  }

  function logout() {
    limpiar()
    permisos.value = null
    cargado = true
  }

  /** true si hay token en memoria pero la storage fue borrada
      (la cerró la otra sesión o limpieza del navegador). */
  function sesionHuerfana(): boolean {
    return !!token.value && !localStorage.getItem(SINB_STORAGE_TOKEN)
  }

  return {
    token, user, isLoading, error, permisos,
    isAuthenticated, idRol, nombre, rol, userInitials,
    idDepartamento, departamentoNombre, idProvincia, provinciaNombre,
    idMunicipio, municipioNombre, comunidad,
    asegurarCargado, login, logout, cargarPermisos, sesionHuerfana
  }
})
