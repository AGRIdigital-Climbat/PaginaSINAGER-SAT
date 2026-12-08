/**
 * Perfiles vulnerables detectados en el empadronamiento (base del cálculo E1/E2).
 *
 * El backend los devuelve como códigos (GESTANTE, NNA_0_5, …) en:
 *  - `totales.perfilesVulnerablesFamilias` / `…Personas`
 *  - `porLocalidad[].porPerfilVulnerable` → `{ perfil, familias, personas, resaltar }`
 *  - `porLocalidad[].totalesLocalidad.vulnerabilidades` (arreglo de códigos)
 *
 * Acá viven las etiquetas legibles y el orden estable, para no imprimir crudos
 * los códigos en las tablas ni depender del orden del servidor.
 */

export type PerfilVulnerableCodigo =
  | 'GESTANTE'
  | 'LACTANTE'
  | 'NNA_0_5'
  | 'NNA_6_17'
  | 'NNA_6_12'
  | 'ADULTO_MAYOR'
  | 'DISCAPACIDAD'
  | 'ENFERMEDAD_CRONICA'
  | 'JEFE_HOGAR_FEM'
  | 'SEXO_F'
  | 'SEXO_M'

/** Etiquetas legibles. `NNA 6-12` es la condición del kit; `NNA 6-17` la del padrón. */
export const ETIQUETA_PERFIL_VULNERABLE: Record<string, string> = {
  GESTANTE: 'Gestante',
  LACTANTE: 'Lactante (0-36 meses)',
  NNA_0_5: 'NNA 0-5 años',
  NNA_6_17: 'NNA 6-17 años',
  NNA_6_12: 'NNA 6-12 años',
  ADULTO_MAYOR: 'Adulto mayor',
  DISCAPACIDAD: 'Con discapacidad',
  ENFERMEDAD_CRONICA: 'Enfermedad crónica',
  JEFE_HOGAR_FEM: 'Jefe/a de hogar femenino',
  SEXO_F: 'Mujeres',
  SEXO_M: 'Hombres'
}

/** Orden de lectura (los que exigen atención inmediata van primero). */
const ORDEN_PERFIL: string[] = [
  'GESTANTE',
  'LACTANTE',
  'NNA_0_5',
  'NNA_6_17',
  'NNA_6_12',
  'DISCAPACIDAD',
  'ENFERMEDAD_CRONICA',
  'ADULTO_MAYOR',
  'JEFE_HOGAR_FEM',
  'SEXO_F',
  'SEXO_M'
]

/** Perfiles que el motor marca para atención prioritaria (resaltado en la UI). */
export const PERFILES_PRIORITARIOS = new Set(['GESTANTE', 'LACTANTE', 'NNA_0_5', 'DISCAPACIDAD'])

export function codigoPerfil(p: any): string {
  return String(p?.perfil ?? p?.clave ?? p?.codigo ?? p?.condicion ?? p?.nombre ?? p ?? '').trim().toUpperCase()
}

export function etiquetaPerfilVulnerable(p: any): string {
  const c = codigoPerfil(p)
  if (!c) return '—'
  return ETIQUETA_PERFIL_VULNERABLE[c] || c
    .split('_')
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(' ')
}

/** Lista de códigos → etiquetas legibles, sin vacíos y sin duplicados. */
export function etiquetasPerfilesLista(codes: any): string[] {
  if (!Array.isArray(codes)) return []
  return [...new Set(codes.map(codigoPerfil).filter(Boolean).map(etiquetaPerfilVulnerable))]
}

/** Ordena códigos de perfil por el orden de lectura canónico (prioritarios primero). */
export function ordenarCodigosPerfiles(codes: string[]): string[] {
  return [...new Set(codes.filter(Boolean))].sort((a, b) => {
    const oa = ORDEN_PERFIL.indexOf(a)
    const ob = ORDEN_PERFIL.indexOf(b)
    return (oa < 0 ? 99 : oa) - (ob < 0 ? 99 : ob)
  })
}

export type PerfilResumen = {
  codigo: string
  etiqueta: string
  familias: number
  personas: number
  prioritario: boolean
}

/**
 * Consolida `porPerfilVulnerable` de varias localidades en un resumen ordenado.
 * IMPORTANTE: las familias se solapan (una familia puede ser gestante + NNA 0-5),
 * así que la columna NO suma el total de familias del evento.
 */
export function consolidarPerfilesVulnerables(localidades: any[]): PerfilResumen[] {
  const map = new Map<string, PerfilResumen>()
  for (const l of localidades || []) {
    const arr = Array.isArray(l?.porPerfilVulnerable) ? l.porPerfilVulnerable : []
    for (const p of arr) {
      const codigo = codigoPerfil(p)
      if (!codigo) continue
      const prev = map.get(codigo) || {
        codigo,
        etiqueta: etiquetaPerfilVulnerable(codigo),
        familias: 0,
        personas: 0,
        prioritario: PERFILES_PRIORITARIOS.has(codigo)
      }
      prev.familias += Number(p?.familias ?? 0) || 0
      prev.personas += Number(p?.personas ?? 0) || 0
      if (p?.resaltar) prev.prioritario = true
      map.set(codigo, prev)
    }
  }
  return [...map.values()]
    .filter((p) => p.familias > 0 || p.personas > 0)
    .sort((a, b) => {
      const oa = ORDEN_PERFIL.indexOf(a.codigo)
      const ob = ORDEN_PERFIL.indexOf(b.codigo)
      if (oa !== ob) return (oa < 0 ? 99 : oa) - (ob < 0 ? 99 : ob)
      return b.familias - a.familias || b.personas - a.personas
    })
}
