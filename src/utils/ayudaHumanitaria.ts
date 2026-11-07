import { ROLES } from './roles'
import type { NivelAprobacionAyuda } from '../types/ayudaHumanitaria'

/**
 * Roles autorizados a aprobar/devolver cada nivel del motor de ayuda humanitaria.
 * Mapeo confirmado con el flujo real: UGR municipal (6) envía la solicitud →
 * VIDECI departamental/regional (3, 9) evalúa y determina artículos → Dirección
 * VIDECI (3) autoriza → encargado de almacenes (14) prepara y despacha →
 * vuelve al UGR municipal (6) para la entrega y el cierre.
 * Coincide con `AYUDA_HUMANITARIA_BACKEND.md` §4, Regla 4.
 */
export const ROLES_NIVEL_AYUDA: Record<NivelAprobacionAyuda, number[]> = {
  evaluacion: [3, 9],
  determinacion: [3, 9],
  autorizacion: [3],
  almacen: [14],
  despacho: [14],
  entrega: [6],
  cierre: [6]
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
