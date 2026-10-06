/* ═══════════ Variables del pronóstico digital — escala de colores fija ═══════════
   Compartida entre el mapa nacional (SinbMapaDigitales) y la tabla matriz de
   la vista Digitales, para que AMOS pinte exactamente igual.

   `rangos` = cortes FIJOS meteorológicos (no cuantiles): la clase sale de
   v < rangos[0] | rangos[0] ≤ v < rangos[1] | … | v ≥ rangos[último].
   Hay siempre paleta.length = rangos.length + 1 clases.

   Paletas fijas (orden de valor bajo → alto), dominios y cortes por variable
   (paleta.length = rangos.length + 1 SIEMPRE) con cortes en NÚMEROS REDONDOS:
   · Temperatura (-10…40 °C): -5, 0, 5, 10, 15, 20, 25, 35 → 9 colores
     azul oscuro → azul → celeste → verde → amarillo → naranja → rojo →
     carmesí → rojo oscuro
   · Humedad máx y mín (0…100 %): 10, 20, …, 90 (décadas) → 10 colores
     blanco → cian → azul (degradé interpolado, misma familia del usuario)
   · Lluvia (0…40 mm): 5, 10, 20, 30 → blanco → cian → azul → morado → carmesí
   · Prob. lluvia (0…100 %): 10, 30, 50, 70, 90
   · Viento (0…100 km/h): 10, 20, …, 90 (de 10 en 10) → 10 colores
     calma en celestes → verde → amarillo → naranja → ROJO cada vez más
     oscuro (viento más fuerte = rojo más intenso, hasta #7F0000)
   · Radiación (0…30 MJ/m²·día): 5, 10, 15, 20, 25, 30 → 7 colores
   · UV: escala oficial OMS/EPA → 3, 6, 8, 11 (bajo, moderado, alto, muy alto,
     extremo) — NO es una escala de múltiplos de 10, son los umbrales oficiales
   · Evapotranspiración (mm/día): clases FAO-56 ET₀ → 2, 4, 6, 8
   Nubes no está: la API /mapa no devuelve nubosidad.
   Todas las variables existen en GET /sinb/pronostico-digital/mapa (05/10/2026). */

export interface Variable {
  key: string
  label: string
  unit: string
  dec: number
  rangos: number[]
  paleta: string[]
}

export const VARIABLES: Variable[] = [
  { key: 'tempMax', label: 'Temp. máxima', unit: '°C', dec: 1,
    rangos: [-5, 0, 5, 10, 15, 20, 25, 35],
    paleta: ['#00008B', '#1E90FF', '#87CEEB', '#90EE90', '#FFFF00', '#FFA500', '#FF4500', '#DC143C', '#8B0000'] },
  { key: 'tempMin', label: 'Temp. mínima', unit: '°C', dec: 1,
    rangos: [-5, 0, 5, 10, 15, 20, 25, 35],
    paleta: ['#00008B', '#1E90FF', '#87CEEB', '#90EE90', '#FFFF00', '#FFA500', '#FF4500', '#DC143C', '#8B0000'] },
  { key: 'precip', label: 'Lluvia', unit: 'mm', dec: 1, rangos: [5, 10, 20, 30],
    paleta: ['#FFFFFF', '#00FFFF', '#0000FF', '#800080', '#DC143C'] },
  { key: 'prob', label: 'Prob. de lluvia', unit: '%', dec: 0, rangos: [10, 30, 50, 70, 90],
    paleta: ['#FFFFFF', '#CCF5FF', '#66D9FF', '#1E90FF', '#0000FF', '#00008B'] },
  { key: 'humedad', label: 'Humedad máxima', unit: '%', dec: 0,
    rangos: [10, 20, 30, 40, 50, 60, 70, 80, 90],
    paleta: ['#FFFFFF', '#BFFFFF', '#7FFFFF', '#40FFFF', '#00FFFF',
      '#00CCFF', '#0099FF', '#0066FF', '#0033FF', '#0000FF'] },
  { key: 'humedadMin', label: 'Humedad mínima', unit: '%', dec: 0,
    rangos: [10, 20, 30, 40, 50, 60, 70, 80, 90],
    paleta: ['#FFFFFF', '#BFFFFF', '#7FFFFF', '#40FFFF', '#00FFFF',
      '#00CCFF', '#0099FF', '#0066FF', '#0033FF', '#0000FF'] },
  { key: 'viento', label: 'Viento', unit: 'km/h', dec: 1,
    rangos: [10, 20, 30, 40, 50, 60, 70, 80, 90],
    paleta: ['#E0F7FA', '#80DEEA', '#66BB6A', '#FFF176', '#FFA726',
      '#FF7043', '#EF5350', '#D32F2F', '#B71C1C', '#7F0000'] },
  { key: 'radiacion', label: 'Radiación', unit: 'MJ/m²', dec: 1,
    rangos: [5, 10, 15, 20, 25, 30],
    paleta: ['#4527A0', '#1E88E5', '#29B6F6', '#66BB6A', '#FFEE58', '#FFA726', '#E53935'] },
  { key: 'uv', label: 'Índice UV', unit: 'UV', dec: 0, rangos: [3, 6, 8, 11],
    paleta: ['#00E400', '#FFFF00', '#FF8C00', '#FF0000', '#B10DC9'] },
  { key: 'eto', label: 'Evapotranspiración', unit: 'mm', dec: 1, rangos: [2, 4, 6, 8],
    paleta: ['#E1F5FE', '#66D9FF', '#FFE082', '#FF7043', '#5D4037'] }
]

export const SIN_DATO = '#E5E7EB'

/** Clase (índice de paleta) según los cortes FIJOS de la variable. */
export function claseDe(valor: any, variable: Variable): number | null {
  const v = Number(valor)
  if (!Number.isFinite(v)) return null
  const r = variable.rangos
  let i = 0
  while (i < r.length && v >= r[i]) i++
  return i
}

/** Color de fondo para un valor (SIN_DATO si no hay dato). */
export function colorDe(valor: any, variable: Variable): string {
  const i = claseDe(valor, variable)
  if (i == null) return SIN_DATO
  const p = variable.paleta
  return p[Math.min(i, p.length - 1)]
}

/** Letra BLANCA o NEGRA según la intensidad (luminancia WCAG) del color de
    fondo: el que tenga MAYOR contraste → celdas siempre legibles. */
export function textoSobre(hex: string): string {
  const h = String(hex || '').replace('#', '')
  if (h.length < 6) return '#0F172A'
  const to = (x: number) => {
    const c = x / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  const L =
    0.2126 * to(parseInt(h.slice(0, 2), 16)) +
    0.7152 * to(parseInt(h.slice(2, 4), 16)) +
    0.0722 * to(parseInt(h.slice(4, 6), 16))
  return L > 0.179 ? '#0F172A' : '#FFFFFF'
}
