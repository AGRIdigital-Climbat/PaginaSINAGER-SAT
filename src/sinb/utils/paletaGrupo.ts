/* ═══ Paleta SEMÁNTICA por grupo de indicador natural ═══
   Mismo criterio de clave que los iconos de IndicadoresNaturalesView
   (plantas verde, animales ámbar, clima cielo, astros índigo, constelaciones
   violeta, eventos atmosféricos gris-tormenta, tradicionales rosa, agua cyan,
   tierra piedra). Grupos sin coincidencia rotan la paleta por hash. */

export interface Pal {
  b1: string
  b2: string
  fondo: string
  borde: string
}

export const PALETA_GRUPO: Record<string, Pal> = {
  fauna: { b1: '#92400e', b2: '#d97706', fondo: '#fff7ed', borde: '#fed7aa' },
  flora: { b1: '#15803d', b2: '#22c55e', fondo: '#f0fdf4', borde: '#bbf7d0' },
  clima: { b1: '#0369a1', b2: '#38bdf8', fondo: '#f0f9ff', borde: '#bae6fd' },
  astro: { b1: '#3730a3', b2: '#6366f1', fondo: '#eef2ff', borde: '#c7d2fe' },
  constelacion: { b1: '#6d28d9', b2: '#a78bfa', fondo: '#f5f3ff', borde: '#ddd6fe' },
  atmosferico: { b1: '#334155', b2: '#64748b', fondo: '#f1f5f9', borde: '#cbd5e1' },
  tradicional: { b1: '#9d174d', b2: '#f472b6', fondo: '#fdf2f8', borde: '#fbcfe8' },
  agua: { b1: '#0e7490', b2: '#06b6d4', fondo: '#ecfeff', borde: '#a5f3fc' },
  tierra: { b1: '#44403c', b2: '#a8a29e', fondo: '#f5f5f4', borde: '#d6d3d1' }
}

const CLAVES = Object.keys(PALETA_GRUPO)

function hashStr(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

function normaliza(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/* Orden relevante: 'constelación' antes que 'astro'; 'atmosférico' (con rayo)
   antes que 'clima/meteorológico'. */
const REGLAS: [RegExp, string][] = [
  [/animal|fauna|\bave\b|aves|pajar|insect|mamifer|reptil|anfibio|pez|pesca/, 'fauna'],
  [/plant|flora|arbol|hoja|cultivo|siembra|cosecha|hierba|herbar/, 'flora'],
  [/constelacion|astrolog/, 'constelacion'],
  [/astro|luna|estrel|planeta|eclipse|sol de|cielo nocturno/, 'astro'],
  [/atmosfer|tormenta|rayo|granizo|ciclon|huracan|helada|escarcha|fenomeno/, 'atmosferico'],
  [/clima|meteorologic|lluvia|precipit|viento|temperatura|nubla|sequia|friaje/, 'clima'],
  [/tradicional|fiesta|festividad|ritual|costumbre|celebracion|carnaval|cultura|musica|danza|evento/, 'tradicional'],
  [/agua|rio|lago|manantial|acuif|hidro|glaciar|nevado/, 'agua'],
  [/suelo|tierra|mineral|montan|geolog|relieve|volcan/, 'tierra']
]

/** Clave de paleta de un grupo (nombre libre: "Fauna", "Eventos atmosféricos"…). */
export function claveGrupo(nombre: string): string {
  const k = normaliza(nombre || '')
  for (const [re, key] of REGLAS) if (re.test(k)) return key
  return CLAVES[hashStr(k) % CLAVES.length]
}

/** Paleta del grupo; si no hay nombre usan la verde SIN-B por defecto. */
export function palParaNombre(nombre?: string | null): Pal {
  const n = nombre == null ? '' : String(nombre)
  if (!n || n === '—' || n === '-') return PALETA_GRUPO.flora
  return PALETA_GRUPO[claveGrupo(n)] ?? PALETA_GRUPO.flora
}
