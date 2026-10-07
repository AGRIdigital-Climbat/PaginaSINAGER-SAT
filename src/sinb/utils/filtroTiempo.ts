/* ═══ Selector de tiempo "Mostrar: todos / último mes / últimos 3 meses /
   último año" para las vistas de pronósticos SIN-B.

   Las vistas (avisos/temporales/estacionales) ya cargan el dataset COMPLETO
   en cliente (listarTodos… pagina hasta agotar), así que el filtro se aplica
   sobre las filas cargadas: same criterio en las 3 rutas, sin recargar.

   Criterio uniforme: la fecha de EMISIÓN (fecha_emision) debe ser >= corte.
   Ítems sin fecha válida quedan fuera cuando el filtro está activo. ═══ */

export interface OpcionTiempo { v: string; t: string }

export const OPCIONES_TIEMPO: OpcionTiempo[] = [
  { v: '', t: 'Todos' },
  { v: '1m', t: 'Último mes' },
  { v: '3m', t: 'Últimos 3 meses' },
  { v: '1a', t: 'Último año' },
  { v: '3a', t: 'Últimos 3 años' }
]

const MESES: Record<string, number> = { '1m': 1, '3m': 3, '1a': 12, '3a': 36 }

function isoLocal(d: Date): string {
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Fecha ISO (YYYY-MM-DD) del corte: hoy − N meses. '' = sin filtro. */
export function corteISO(v: string): string {
  const n = MESES[v]
  if (!n) return ''
  const d = new Date()
  d.setMonth(d.getMonth() - n)
  return isoLocal(d)
}

/** Normaliza cualquier representation de fecha (ISO con hora, Date, etc.) a YYYY-MM-DD. */
function normalizaFecha(v: any): string {
  if (v == null || v === '') return ''
  const s = String(v)
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return ''
  return isoLocal(d)
}

/** ¿La fecha cae dentro de la ventana (>= corte)? Sin corte → siempre true. */
export function enVentana(fecha: any, corte: string): boolean {
  if (!corte) return true
  const f = normalizaFecha(fecha)
  return f !== '' && f >= corte
}
