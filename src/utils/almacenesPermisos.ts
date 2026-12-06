import { useAuthStore } from '../stores/auth'

/**
 * Módulo Almacenes (todos los niveles: nacional, departamental, municipal).
 * - Superadministrador (1): ve todo (solo lectura).
 * - UGR Municipio (6): gestión de almacenes de su municipio.
 * Alcance por rol:
 * - 5/9: departamento
 * - 6/7/8: municipio
 * - resto (incl. 1): nacional
 */
export const ROLES_ALMACENES_VER = [1, 6] as const
export const ROLES_ALMACENES_GESTION = [6] as const
export const NIVELES_ALMACEN = ['nacional', 'departamental', 'municipal'] as const
export type NivelAlmacen = typeof NIVELES_ALMACEN[number]

export function puedeVerAlmacenes(idRol: number | null | undefined): boolean {
  return idRol != null && ROLES_ALMACENES_VER.includes(Number(idRol) as 1 | 6)
}

export function puedeGestionarAlmacenes(idRol: number | null | undefined): boolean {
  return idRol != null && ROLES_ALMACENES_GESTION.includes(Number(idRol) as 6)
}

export function esSoloLecturaAlmacenes(idRol: number | null | undefined): boolean {
  return puedeVerAlmacenes(idRol) && !puedeGestionarAlmacenes(idRol)
}

export function nivelPorRol(idRol: number | null | undefined): NivelAlmacen | null {
  const rol = Number(idRol)
  if ([6, 7, 8].includes(rol)) return 'municipal'
  if ([5, 9].includes(rol)) return 'departamental'
  if (rol === 1) return null // nacional: sin restricción
  return null
}

/**
 * Parámetros de alcance para consultas del módulo.
 * No fuerza nivel si el caller ya lo especifica; aplica el nivel/geo del rol
 * cuando corresponde.
 */
export function scopeAlmacenesParams(extra: Record<string, any> = {}): Record<string, any> {
  const auth = useAuthStore()
  const rol = Number(auth.idRol)
  const params: Record<string, any> = { ...extra }

  if ([6, 7, 8].includes(rol)) {
    if (!params.nivel) params.nivel = 'municipal'
    if (auth.idMunicipio && params.id_municipio == null) params.id_municipio = auth.idMunicipio
    if (auth.idDepartamento && params.id_departamento == null) params.id_departamento = auth.idDepartamento
  } else if ([5, 9].includes(rol)) {
    if (!params.nivel) params.nivel = 'departamental'
    if (auth.idDepartamento && params.id_departamento == null) params.id_departamento = auth.idDepartamento
  }
  // rol 1 / nacional: sin forzar nivel ni geo (vista libre)
  return params
}

/** true si el usuario puede mutar el estado del módulo (crear/editar/operar). */
export function almacenesPuedeGestionar(): boolean {
  return puedeGestionarAlmacenes(useAuthStore().idRol)
}

/** true si el usuario ve el módulo pero no puede mutar nada. */
export function almacenesSoloLectura(): boolean {
  return esSoloLecturaAlmacenes(useAuthStore().idRol)
}
