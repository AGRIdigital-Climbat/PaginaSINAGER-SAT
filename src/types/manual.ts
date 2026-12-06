/** Tipos compartidos del manual tipo libro de RIDA (AH, UMEE y REHAB). */

export interface ManualBloque {
  title: string
  items?: string[]
  text?: string
  kind?: 'rule' | 'example' | 'role'
}

export interface ManualPagina {
  kicker: string
  title: string
  lead?: string
  when?: string
  blocks: ManualBloque[]
  hint?: string
  end?: boolean
  accent?: string
  stepKey?: string
  isStepStart?: boolean
  blank?: boolean
  /** Tapa trasera del libro (última página). Nunca lleva contenido. */
  backCover?: boolean
}
