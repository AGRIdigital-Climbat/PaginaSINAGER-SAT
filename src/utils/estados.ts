export const ESTADO_COLORS: Record<string, string> = {
  'enviado': '#d97706',
  'en revision': '#991b1b',
  'en revisión': '#991b1b',
  'aprobado': '#16a34a',
  'rechazado': '#dc2626',
  'cerrado': '#64748b'
}

export const ESTADO_BADGE: Record<string, string> = {
  'enviado': 'badge-warning',
  'en revision': 'badge-primary',
  'en revisión': 'badge-primary',
  'aprobado': 'badge-success',
  'rechazado': 'badge-danger',
  'cerrado': 'badge-gray'
}

export function getEstadoBadgeClass(nombre?: string): string {
  return ESTADO_BADGE[nombre?.toLowerCase() || ''] || 'badge-gray'
}

export function getEstadoColor(nombre?: string): string {
  return ESTADO_COLORS[nombre?.toLowerCase() || ''] || '#64748b'
}

export function getEstadoCounts(reportes: { estado?: { nombre?: string } }[]) {
  const counts = { total: reportes.length, pendientes: 0, revision: 0, aprobados: 0, cerrados: 0, rechazados: 0 }
  reportes.forEach(r => {
    const nombre = (r.estado?.nombre || '').toLowerCase()
    if (nombre === 'enviado') counts.pendientes++
    else if (nombre === 'en revisión' || nombre === 'en revision') counts.revision++
    else if (nombre === 'aprobado') counts.aprobados++
    else if (nombre === 'cerrado') counts.cerrados++
    else if (nombre === 'rechazado') counts.rechazados++
  })
  return counts
}

export const ESTADO_FILTRO_MAP: Record<string, string[]> = {
  pendiente: ['Enviado'],
  revision: ['En revisión', 'En revision'],
  aprobado: ['Aprobado'],
  cerrado: ['Cerrado'],
  rechazado: ['Rechazado']
}

export type EstadoFiltro = 'todos' | 'pendiente' | 'revision' | 'aprobado' | 'cerrado' | 'rechazado'
