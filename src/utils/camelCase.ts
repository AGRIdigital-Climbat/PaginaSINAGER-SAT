/**
 * Detecta y corrige mojibake: UTF-8 interpretado como Latin-1/CP1252 u OEM.
 * Ejemplo: "c\u00e1scara" (texto bien formado) y "c\u00c3\u00a1scara" (mojibake) -> "cáscara"
 */
export function fixMojibake(str: string): string {
  if (!str) return str
  const hasLatin1 = /[\u00c3\u00c2][A-Z\u00c0-\u024f]|[\u00c3\u00b1\u00c3\u00b6\u00c3\u00b8\u00c3\u0178]|\u00e2\u20ac[\u2122""]|\u00e2\u201a\u00ac|\u00c2[\u00b0\u00a8\u00aa]/.test(str)
  const hasOem = /[├└│─┌┐┘┴┬┼░▒▓]/.test(str) && /[áéíóúñÁÉÍÓÚÑ¿¡]/.test(str + str)
  const hasOemAccent = /[├][íóáéúñ]|[íóáéúñ][├]/.test(str)
  if (!hasLatin1 && !hasOem && !hasOemAccent && !/[ÃÂâ]/.test(str)) return str
  try {
    const bytes = new Uint8Array(str.length)
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i)
      bytes[i] = code > 0xFF ? 0x3F : code
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return str
  }
}

/** Aplica fixMojibake de forma profunda a objetos/arreglos de la API. */
export function deepFixMojibake<T>(value: T): T {
  if (typeof value === 'string') return fixMojibake(value) as unknown as T
  if (Array.isArray(value)) return value.map((v) => deepFixMojibake(v)) as unknown as T
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const result: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      result[k] = deepFixMojibake(v)
    }
    return result as T
  }
  return value
}

export function toSnakeCase(obj: any): any {
  if (Array.isArray(obj)) return obj.map(toSnakeCase)
  if (obj !== null && typeof obj === 'object' && !(obj instanceof Date)) {
    const result: Record<string, any> = {}
    for (const key of Object.keys(obj)) {
      const snakeKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
      result[snakeKey] = toSnakeCase(obj[key])
    }
    return result
  }
  return obj
}

export function toCamelCase(obj: any): any {
  if (Array.isArray(obj)) return obj.map(toCamelCase)
  if (obj !== null && typeof obj === 'object' && !(obj instanceof Date)) {
    const result: Record<string, any> = {}
    for (const key of Object.keys(obj)) {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
      result[camelKey] = toCamelCase(obj[key])
    }
    return result
  }
  if (typeof obj === 'string') return fixMojibake(obj)
  return obj
}
