import { ROLES } from './roles'
import type { NivelAprobacionAyuda } from '../types/ayudaHumanitaria'

/**
 * Roles autorizados a aprobar/devolver cada nivel del motor de ayuda humanitaria.
 * v2.60.0: los siete niveles los gestionan VIDECI Regional (3) y VIDECI
 * Departamental (9); el alcance cambia por nivel, no el rol.
 * Coincide con `ROLES_NIVEL` de `api/ayuda_humanitaria/service.py`.
 */
export const ROLES_NIVEL_AYUDA: Record<NivelAprobacionAyuda, number[]> = {
  evaluacion: [3, 9],
  determinacion: [3, 9],
  autorizacion: [3, 9],
  almacen: [3, 9],
  despacho: [3, 9],
  entrega: [3, 9],
  cierre: [3, 9]
}

export function puedeGestionarNivelAyuda(
  idRol: number | null,
  nivel: NivelAprobacionAyuda | null
): boolean {
  if (idRol == null || !nivel) return false
  return (ROLES_NIVEL_AYUDA[nivel] ?? []).includes(idRol)
}

/** Nombres legibles de los roles que pueden gestionar un nivel. */
export function rolesNivelAyudaLabel(nivel: NivelAprobacionAyuda | null): string {
  if (!nivel) return ''
  return (ROLES_NIVEL_AYUDA[nivel] ?? []).map((r) => ROLES[r] ?? `Rol ${r}`).join(' o ')
}
