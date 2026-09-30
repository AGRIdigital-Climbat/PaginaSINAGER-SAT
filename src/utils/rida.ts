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

/** rida.cat_tipo_documento: CARNET (default del backend) y CERTIFICADO. */
export const TIPO_DOCUMENTO_OPCIONES = [
  { value: 'CARNET', label: 'Cédula de identidad' },
  { value: 'CERTIFICADO', label: 'Certificado de nacimiento' }
] as const

export function validarIntegrante(i: IntegranteCreate): ValidacionIntegrante {
  const errores: string[] = []
  if (!i.nombre || !String(i.nombre).trim()) errores.push('El nombre es obligatorio')
  if (!i.apellido || !String(i.apellido).trim()) errores.push('El apellido es obligatorio')
  if (i.numeroDocumento && !/^[0-9A-Za-zÀ-ÿ/ -]{4,20}$/.test(String(i.numeroDocumento).trim())) {
    errores.push('El número de documento debe tener entre 4 y 20 caracteres (letras, números, / o -)')
  }
  if (i.tipoDocumento && !TIPO_DOCUMENTO_OPCIONES.some((t) => t.value === i.tipoDocumento)) {
    errores.push('El tipo de documento no es válido')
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

/* ═══════════ ESTADOS: EVENTO (padre) y FORMULARIO (hijo) ═══════════ */

export type ClaveEstadoEvento = 'habilitado' | 'cerrado' | 'anulado'
export type ClaveEstadoFormulario = 'pendiente' | 'proceso' | 'cerrado'

export const ETIQUETA_EVENTO: Record<ClaveEstadoEvento, string> = {
  habilitado: 'Habilitado',
  cerrado: 'Cerrado',
  anulado: 'Anulado'
}

export const ETIQUETA_FORMULARIO: Record<ClaveEstadoFormulario, string> = {
  pendiente: 'Pendiente',
  proceso: 'En proceso',
  cerrado: 'Cerrado'
}

function norm(s: unknown): string {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

interface EstadoRef {
  anulado?: boolean | null
  idEstado?: number | null
  estado?: { codigo?: string | null; nombre?: string | null } | string | null
}

/** El estado puede venir como objeto {codigo, nombre} o como texto plano. */
function textoEstado(estado: EstadoRef['estado']): string {
  if (!estado) return ''
  if (typeof estado === 'string') return estado
  return estado.codigo || estado.nombre || ''
}

interface Anulable extends EstadoRef {
  nFamilias?: number | null
  nIntegrantes?: number | null
  nNecesidades?: number | null
}

/** rida.cat_estado_evento: HABILITADO(1), CERRADO(2). `anulado` manda sobre el estado. */
export function claveEstadoEvento(e: EstadoRef): ClaveEstadoEvento {
  if (e.anulado) return 'anulado'
  const n = norm(textoEstado(e.estado))
  if (n.includes('cerrad') || e.idEstado === 2) return 'cerrado'
  return 'habilitado'
}

/** rida.cat_estado_formulario: PENDIENTE(1), EN_PROCESO(2), CERRADO(3). */
export function claveEstadoFormulario(
  estado: { codigo?: string | null; nombre?: string | null } | string | null | undefined
): ClaveEstadoFormulario {
  const n = norm(typeof estado === 'string' ? estado : estado?.codigo || estado?.nombre)
  if (n.includes('cerrad')) return 'cerrado'
  if (n.includes('proceso')) return 'proceso'
  return 'pendiente'
}

export function etiquetaEstadoEvento(e: EstadoRef): string {
  return ETIQUETA_EVENTO[claveEstadoEvento(e)]
}

export function etiquetaEstadoFormulario(
  estado: Parameters<typeof claveEstadoFormulario>[0]
): string {
  return ETIQUETA_FORMULARIO[claveEstadoFormulario(estado)]
}

/**
 * Según RIDA_API.md el evento solo se anula estando HABILITADO y sin datos:
 * sin familias, sin integrantes y sin necesidades.
 */
export function puedeAnularEvento(e: Anulable): boolean {
  if (claveEstadoEvento(e) !== 'habilitado') return false
  return !e.nFamilias && !e.nIntegrantes && !e.nNecesidades
}

/** Motivo por el que "Anular" está deshabilitado; cadena vacía si sí se puede. */
export function motivoAnulacionBloqueado(e: Anulable): string {
  if (claveEstadoEvento(e) === 'anulado') return 'El evento ya está anulado.'
  if (claveEstadoEvento(e) === 'cerrado') return 'El evento está cerrado y no se puede anular.'
  if (!puedeAnularEvento(e)) {
    return 'No se puede anular: el evento tiene familias, integrantes o necesidades registradas.'
  }
  return ''
}

/** Motivo de anulación: el backend exige mínimo 10 caracteres. */
export const MOTIVO_ANULACION_MIN = 10

export function motivoAnulacionValido(motivo: string): boolean {
  return motivo.trim().length >= MOTIVO_ANULACION_MIN
}
