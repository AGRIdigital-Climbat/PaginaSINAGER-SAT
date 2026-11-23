/* Helpers de respuesta/errores (basados en el patrón del módulo SIN-B). */

export function extraerData<T = any>(body: any): T {
  if (body && typeof body === 'object' && !Array.isArray(body) && 'data' in body) {
    return body.data as T
  }
  return body as T
}

export function extraerLista<T = any>(body: any): T[] {
  const d = extraerData(body)
  if (Array.isArray(d)) return d
  if (d && typeof d === 'object') {
    for (const k of ['items', 'resultados', 'registros', 'rows', 'content', 'list']) {
      if (Array.isArray((d as any)[k])) return (d as any)[k] as T[]
    }
    for (const v of Object.values(d)) {
      if (Array.isArray(v)) return v as T[]
    }
  }
  return []
}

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
    return `El servidor no está disponible en este momento (HTTP ${status}). Intente nuevamente.`
  }
  if (e?.code === 'ECONNABORTED' || /timeout/i.test(String(e?.message ?? ''))) {
    return 'El servidor tardó demasiado en responder. Inténtelo de nuevo.'
  }
  if (status && status >= 500) return 'Error del servidor. Intente nuevamente.'
  if (e?.code === 'ERR_NETWORK' || e?.message?.includes('Network Error')) {
    return 'Sin conexión. Verifique su red.'
  }
  return e?.message || 'Error inesperado. Intente nuevamente.'
}
