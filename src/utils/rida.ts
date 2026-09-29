import type { IntegranteCreate, RidaCatalogoItem } from '../types/rida'

/**
 * Listas PROVISIONALES mientras se integran los catálogos del backend
 * (`/rida/empadronamiento/cat-*`). El store intenta primero el endpoint y
 * cae a estas listas si falla. Reemplazar al conectar los catálogos definitivos.
 */
export const PARENTESCOS_PROVISIONAL: RidaCatalogoItem[] = [
  { id: 1, nombre: 'Jefe/a de hogar' },
  { id: 2, nombre: 'Cónyuge / Concubino(a)' },
  { id: 3, nombre: 'Hijo/a' },
  { id: 4, nombre: 'Padre / Madre' },
  { id: 5, nombre: 'Hermano/a' },
  { id: 6, nombre: 'Nieto/a' },
  { id: 7, nombre: 'Abuelo/a' },
  { id: 8, nombre: 'Yerno / Nuera' },
  { id: 9, nombre: 'Cuñado/a' },
  { id: 10, nombre: 'Sobrino/a' },
  { id: 11, nombre: 'Tío/a' },
  { id: 12, nombre: 'Otro familiar' },
  { id: 99, nombre: 'No familiar' }
]

export const DISCAPACIDADES_PROVISIONAL: RidaCatalogoItem[] = [
  { id: 1, nombre: 'Física / Motriz' },
  { id: 2, nombre: 'Visual' },
  { id: 3, nombre: 'Auditiva' },
  { id: 4, nombre: 'Intelectual' },
  { id: 5, nombre: 'Psíquica / Mental' },
  { id: 6, nombre: 'Múltiple' },
  { id: 7, nombre: 'Otra' }
]

export const ALBERGUES_PROVISIONAL: RidaCatalogoItem[] = [
  { id: 1, nombre: 'Vivienda propia' },
  { id: 2, nombre: 'Vivienda alquilada' },
  { id: 3, nombre: 'Albergue temporal' },
  { id: 4, nombre: 'Refugio' },
  { id: 5, nombre: 'Familia de acogida' },
  { id: 6, nombre: 'A la intemperie' },
  { id: 7, nombre: 'Otro' }
]

export const SEXOS = [
  { value: 'M', label: 'Masculino' },
  { value: 'F', label: 'Femenino' }
]

export function sexoLabel(v: string | null | undefined): string {
  return SEXOS.find((s) => s.value === v)?.label || '—'
}

export function nombreCompleto(i: Pick<IntegranteCreate, 'nombre' | 'apellido'> & { nombre?: string | null; apellido?: string | null }): string {
  return `${i.nombre || ''} ${i.apellido || ''}`.trim() || 'Sin nombre'
}

/** Edad en años a partir de fecha ISO `YYYY-MM-DD`. */
export function calcularEdad(fecha: string | null | undefined): number | null {
  if (!fecha) return null
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return null
  const hoy = new Date()
  let edad = hoy.getFullYear() - d.getFullYear()
  const m = hoy.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && hoy.getDate() < d.getDate())) edad--
  return edad >= 0 ? edad : null
}

export interface ValidacionIntegrante {
  valido: boolean
  errores: string[]
}

export function validarIntegrante(i: IntegranteCreate): ValidacionIntegrante {
  const errores: string[] = []
  if (!i.nombre || !String(i.nombre).trim()) errores.push('El nombre es obligatorio')
  if (!i.apellido || !String(i.apellido).trim()) errores.push('El apellido es obligatorio')
  if (i.numeroCi && !/^[0-9A-Za-z-]{4,15}$/.test(String(i.numeroCi).trim())) {
    errores.push('La cédula de identidad no tiene un formato válido')
  }
  if (i.fechaNacimiento) {
    const edad = calcularEdad(i.fechaNacimiento)
    if (edad === null) errores.push('La fecha de nacimiento no es válida')
    else if (edad > 120) errores.push('La fecha de nacimiento no es válida')
  }
  if (i.gestanteSemanas != null && (i.gestanteSemanas < 1 || i.gestanteSemanas > 42)) {
    errores.push('Las semanas de gestación deben estar entre 1 y 42')
  }
  if (i.lactanteMeses != null && (i.lactanteMeses < 0 || i.lactanteMeses > 60)) {
    errores.push('Los meses de lactancia deben estar entre 0 y 60')
  }
  if (i.gestanteSemanas != null && i.sexo && i.sexo !== 'F') {
    errores.push('Solo se puede marcar gestación en sexo femenino')
  }
  return { valido: errores.length === 0, errores }
}

export function hayJefe(integrantes: Array<{ esJefe?: boolean | null }>): boolean {
  return integrantes.some((i) => i.esJefe === true)
}

export function formatearFecha(fecha: string | null | undefined): string {
  if (!fecha) return '—'
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return String(fecha)
  return d.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export interface ResumenVulnerabilidades {
  total: number
  jefes: number
  gestantes: number
  lactantes: number
  discapacidad: number
  menores: number
  adultosMayores: number
}

/** Cuenta condiciones y grupos etarios para el resumen visual de la familia. */
export function resumenVulnerabilidades(
  integrantes: Array<{
    esJefe?: boolean | null
    gestanteSemanas?: number | null
    lactanteMeses?: number | null
    idDiscapacidad?: number | null
    fechaNacimiento?: string | null
  }>
): ResumenVulnerabilidades {
  const r: ResumenVulnerabilidades = {
    total: integrantes.length,
    jefes: 0,
    gestantes: 0,
    lactantes: 0,
    discapacidad: 0,
    menores: 0,
    adultosMayores: 0
  }
  for (const i of integrantes) {
    if (i.esJefe) r.jefes++
    if (i.gestanteSemanas != null) r.gestantes++
    if (i.lactanteMeses != null) r.lactantes++
    if (i.idDiscapacidad != null) r.discapacidad++
    const edad = calcularEdad(i.fechaNacimiento)
    if (edad != null) {
      if (edad < 12) r.menores++
      else if (edad >= 60) r.adultosMayores++
    }
  }
  return r
}

/** Iniciales para avatares. */
export function iniciales(nombre?: string | null, apellido?: string | null): string {
  const a = (nombre || '').trim().charAt(0)
  const b = (apellido || '').trim().charAt(0)
  return (a + b).toUpperCase() || '?'
}
