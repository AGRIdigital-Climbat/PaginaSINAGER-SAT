/**
 * Detecta y corrige mojibake: UTF-8 interpretado como Latin-1/CP1252.
 * Ejemplo: "cÃ¡scara" → "cáscara", "Managua, Masaya y BoacÃ³" → "Managua, Masaya y Boacó"
 */
function fixMojibake(str: string): string {
  if (!str) return str
  const hasMojibake = /Ã[A-Z\u00c0-\u024f]|[Ã±Ã¦Ã¸ÃŸ]|â€[™"""]|â‚¬|Â[°¨ª]/.test(str)
  if (!hasMojibake) return str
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
