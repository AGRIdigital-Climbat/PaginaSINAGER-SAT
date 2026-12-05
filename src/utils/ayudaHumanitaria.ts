import { ROLES } from './roles'
import type { NivelAprobacionAyuda } from '../types/ayudaHumanitaria'

/**
 * Roles autorizados a aprobar/devolver cada nivel del motor de ayuda humanitaria.
 * Fuente: ManualAyudaHumanitaria.md (workflow BD rida.workflow_nivel, AYUDA_HUMANITARIA).
 * - 1 Evaluación: 3,9
 * - 2 Determinación: 3,9
 * - 3 Autorización: 3,9
 * - 4 Almacén/preparación orden: 14,3,9
 * - 5 Despacho: 14,9
 * - 6 Entrega/acta recepción: 6,3,9
 * - 7 Cierre: 3,9
 */
export const ROLES_NIVEL_AYUDA: Record<NivelAprobacionAyuda, number[]> = {
  evaluacion: [3, 9],
  determinacion: [3, 9],
  autorizacion: [3, 9],
  almacen: [14, 3, 9],
  despacho: [14, 9],
  entrega: [6, 3, 9],
  cierre: [3, 9]
}

/**
 * Color único por paso del flujo de ayuda humanitaria.
 * Se reutiliza en el manual, el stepper "Flujo de gestión", los paneles de
 * trabajo y el timeline del motor para que un mismo paso tenga siempre el
 * mismo color en toda la vista.
 * - Almacén y Despacho comparten color: el UI los agrupa en un solo paso
 *   operativo ("Preparación y despacho").
 */
export const COLOR_PASO_AYUDA: Record<NivelAprobacionAyuda, string> = {
  evaluacion: '#2563EB',
  determinacion: '#7C3AED',
  autorizacion: '#D97706',
  almacen: '#0F766E',
  despacho: '#0F766E',
  entrega: '#16A34A',
  cierre: '#DC2626'
}

/** Devuelve el color del paso; gris neutro si no hay paso. */
export function colorPasoAyuda(nivel: string | null | undefined): string {
  if (!nivel) return '#6B7280'
  return COLOR_PASO_AYUDA[nivel as NivelAprobacionAyuda] ?? '#6B7280'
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
