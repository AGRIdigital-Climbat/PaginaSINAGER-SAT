/* ═══════════════════════════════════════════════════════════════════
   NORMALIZADOR DE RESPUESTAS — la API v2 mezcla 3 formatos:
   1) Envolvente estándar: { success, message, data, total }
   2) Lista plana:  [ {...}, {...} ]
   3) Objeto directo: { ... }
   Muchos GET del grupo SIN-B están declarados con schema vacío en el
   spec, así que todo pasa por aquí de forma defensiva.
   ═══════════════════════════════════════════════════════════════════ */

/** Devuelve el payload `data` de la envolvente, o el cuerpo tal cual. */
export function extraerData<T = any>(body: any): T {
  if (body && typeof body === 'object' && !Array.isArray(body) && 'data' in body) {
    return body.data as T
  }
  return body as T
}

/** Devuelve SIEMPRE un array (acepta envolvente con data[] o array plano). */
export function extraerLista<T = any>(body: any): T[] {
  const d = extraerData(body)
  if (Array.isArray(d)) return d
  if (d && typeof d === 'object') {
    // Envoltorios comunes: { items }, { resultados }, { registros }, { rows }
    for (const k of ['items', 'resultados', 'registros', 'rows', 'content', 'list']) {
      if (Array.isArray((d as any)[k])) return (d as any)[k] as T[]
    }
    // Fallback defensivo: primer valor del objeto que sea array
    // (muchos GET SIN-B traen { evidencias: [...] } o similares).
    for (const v of Object.values(d)) {
      if (Array.isArray(v)) return v as T[]
    }
  }
  return []
}

/** Total de registros para paginación (envolvente `total`, si existe). */
export function extraerTotal(body: any): number | null {
  if (body && typeof body === 'object' && !Array.isArray(body) && typeof body.total === 'number') {
    return body.total
  }
  const d = extraerData(body)
  if (d && typeof d === 'object' && !Array.isArray(d)) {
    for (const k of ['total', 'count', 'total_registros', 'totalRegistros']) {
      if (typeof (d as any)[k] === 'number') return (d as any)[k] as number
    }
  }
  const lista = extraerLista(body)
  return lista.length ? lista.length : null
}

/** Mensaje humano de error (FastAPI detail[] | message | status). */
export function mensajeError(e: any): string {
  const status = e?.response?.status
  const data = e?.response?.data
  const detail = data?.detail ?? data?.message
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail) && detail.length) {
    const first = detail[0]
    if (typeof first === 'string') return first
    if (first?.msg) {
      const campo = Array.isArray(first.loc) && first.loc.length ? String(first.loc[first.loc.length - 1]) : ''
      return campo ? `${campo}: ${first.msg}` : first.msg
    }
  }
  if (status === 401) return 'Credenciales incorrectas o sesión expirada.'
  if (status === 403) return 'No tiene permisos para esta operación.'
  if (status === 404) return 'Recurso no encontrado.'
  if (status === 422) return 'Datos inválidos. Revise el formulario.'
  if (status === 502 || status === 503 || status === 504) {
    return `El servidor no está disponible en este momento (HTTP ${status}). Suele ser temporal: reintente en unos segundos.`
  }
  if (e?.code === 'ECONNABORTED' || /timeout/i.test(String(e?.message ?? ''))) {
    return 'El servidor tardó demasiado en responder. Inténtelo de nuevo.'
  }
  if (status && status >= 500) return 'Error del servidor. Intente nuevamente.'
  if (e?.code === 'ERR_NETWORK' || e?.message?.includes('Network Error')) {
    return 'Sin conexión a internet. Verifique su red.'
  }
  return e?.message || 'Error inesperado. Intente nuevamente.'
}

/** Parámetros de paginación estándar de la API v2 (skip/limit, def. 15, máx. 100). */
export function paginacion(page: number, pageSize = 15): { skip: number; limit: number } {
  const limit = Math.min(Math.max(pageSize, 1), 100)
  const skip = Math.max(page, 0) * limit
  return { skip, limit }
}

/** Fecha ISO corta (YYYY-MM-DD) para query params. */
export function hoyISO(): string {
  return new Date().toISOString().slice(0, 10)
}
