export const ESTADO_COLORS: Record<string, string> = {
  'borrador': '#64748b',
  'enviado': '#d97706',
  'enviado ugr': '#d97706',
  'en revision': '#991b1b',
  'en revisión': '#991b1b',
  'aprobado con ajustes': '#991b1b',
  'aprobado': '#16a34a',
  'rechazado ugr': '#dc2626',
  'rechazado': '#dc2626',
  'cerrado': '#64748b'
}

export const ESTADO_BADGE: Record<string, string> = {
  'borrador': 'badge-gray',
  'enviado': 'badge-warning',
  'enviado ugr': 'badge-warning',
  'en revision': 'badge-primary',
  'en revisión': 'badge-primary',
  'aprobado con ajustes': 'badge-primary',
  'aprobado': 'badge-success',
  'rechazado ugr': 'badge-danger',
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
    if (nombre === 'borrador' || nombre === 'enviado' || nombre === 'enviado ugr') counts.pendientes++
    else if (nombre === 'en revisión' || nombre === 'en revision' || nombre === 'aprobado con ajustes') counts.revision++
    else if (nombre === 'aprobado') counts.aprobados++
    else if (nombre === 'cerrado') counts.cerrados++
    else if (nombre === 'rechazado' || nombre === 'rechazado ugr') counts.rechazados++
  })
  return counts
}

export const ESTADO_FILTRO_MAP: Record<string, string[]> = {
  pendiente: ['Borrador', 'Enviado', 'Enviado UGR'],
  revision: ['En revisión', 'En revision', 'Aprobado con ajustes'],
  aprobado: ['Aprobado'],
  cerrado: ['Cerrado'],
  rechazado: ['Rechazado', 'Rechazado UGR']
}

export type EstadoFiltro = 'todos' | 'pendiente' | 'revision' | 'aprobado' | 'cerrado' | 'rechazado'
