/** Utilidades de presentación para el módulo Almacenes.
 *  Las respuestas de /almacenes no están tipadas en OpenAPI, por eso el
 *  mapeo es defensivo: `f(obj, 'campo_v2', 'campo_snake', ...)` devuelve el
 *  primer valor no vacío. */
export function f(o: any, ...keys: string[]): any {
  if (o == null) return null
  for (const k of keys) {
    const v = o[k]
    if (v !== undefined && v !== null && v !== '') return v
  }
  return null
}

/** Mensaje de error legible de una petición fallida (detail del backend,
 *  si no HTTP status + URL, si no el message de axios). Los detalles muy
 *  largos (trazas SQL del backend) se truncan para la UI; la traza completa
 *  queda en consola. */
function corto(s: string): string {
  return s.length > 240 ? s.slice(0, 240).trimEnd() + '… (detalle técnico en consola)' : s
}
export function detalleError(e: any, fb: string): string {
  const d = e?.response?.data?.detail
  if (typeof d === 'string' && d.trim()) {
    if (d.length > 240) console.error('[almacenes] detalle completo:', d)
    return corto(d)
  }
  if (Array.isArray(d)) return corto(d.map((x: any) => x?.msg || x?.message || JSON.stringify(x)).join(' · '))
  const st = e?.response?.status
  if (st) return `HTTP ${st}${e?.config?.url ? ' en ' + e.config.url : ''}`
  return e?.message || fb
}

export function hoy(): string { return new Date().toISOString().slice(0, 10) }
export function idAlm(a: any): number { return Number(f(a, 'idAlmacen', 'id') ?? 0) }

/** Nombre legible del municipio/departamento de un almacén (vienen como
 *  id o como objeto anidado según el endpoint). */
export function nombreGeo(a: any): string {
  const m = f(a, 'municipio')
  const mn = m && typeof m === 'object' ? f(m, 'nombre') : m
  const d = f(a, 'departamento')
  const dn = d && typeof d === 'object' ? f(d, 'nombre') : d
  return [f(a, 'municipioNombre', 'municipio_nombre'), mn].find(Boolean)
    || [f(a, 'departamentoNombre', 'departamento_nombre'), dn].find(Boolean)
    || ''
}
