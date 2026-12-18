import type { OndFilaDinamica } from '../types'

/* ═══════════════════════════════════════════════════════════════════
   Definición única de columnas por tabla OND.
   La MISMA definición alimenta: la tabla en pantalla, el .xlsx y el
   portapapeles TSV — así las tres salidas siempre coinciden.
   ═══════════════════════════════════════════════════════════════════ */

export type TipoCelda = 'num' | 'texto' | 'fecha' | 'pct' | 'riesgo' | 'etapa'

export interface ColDef<T = any> {
  key: string
  label: string
  tipo?: TipoCelda
  /** Extrae el valor de la fila (por defecto row[key]). */
  get?: (row: T) => any
  /** Ancho de columna Excel (caracteres). */
  wch?: number
}

/* ── Formateadores ─────────────────────────────────────────────── */
export function fmtNum(v: any): string {
  if (v === null || v === undefined || v === '') return ''
  const n = Number(v)
  return isNaN(n) ? String(v) : n.toLocaleString('es-BO')
}

/** Número conservando el vacío: MD §7, `null` no puede convertirse en `0`. */
export function numberOrNull(v: any): number | null {
  if (v === null || v === undefined || v === '' || v === '-' || v === '—') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export function fmtPct(v: any): string {
  if (v === null || v === undefined || v === '') return ''
  const n = Number(v)
  return isNaN(n) ? String(v) : `${n.toLocaleString('es-BO', { maximumFractionDigits: 1 })} %`
}

export function fmtFecha(v: any): string {
  if (!v) return ''
  const s = String(v)
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  if (!m) return s
  /* 2026-11-22 → 22-11-2026 (solo fecha, sin desfase UTC) */
  return `${m[3]}-${m[2]}-${m[1]}`
}

/** Fecha corta DD-MMM-AA para títulos de archivo/reporte (regla del requerimiento). */
export function fechaMMM(f?: Date): string {
  const meses = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
  const d = f || new Date()
  return `${String(d.getDate()).padStart(2, '0')}-${meses[d.getMonth()]}-${String(d.getFullYear()).slice(2)}`
}

/** '2026-11-22 21:01:37...' → '22-11-2026 21:01' */
export function fmtFechaHora(v: any): string {
  if (!v) return ''
  const s = String(v)
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(s)
  if (!m) return fmtFecha(s)
  return `${m[3]}-${m[2]}-${m[1]} ${m[4]}:${m[5]}`
}

/** Nombre legible de un objeto geo/evento anidado ({ nombre } | string | null). */
export function geoNombre(v: any): string {
  if (!v) return ''
  if (typeof v === 'string') return v
  return String(v.nombre ?? v.codigo_ine ?? '')
}

/* ── Bloque KPI común (afectadas ≠ damnificadas; afectadas ≠ perdidas) ── */
const kpiCols: ColDef[] = [
  { key: 'provincias_afectadas', label: 'Provincias afectadas', tipo: 'num' },
  { key: 'municipios', label: 'Municipios', tipo: 'num' },
  { key: 'comunidades', label: 'Comunidades', tipo: 'num' },
  { key: 'familias_afectadas', label: 'Familias afectadas', tipo: 'num' },
  { key: 'familias_damnificadas', label: 'Familias damnificadas', tipo: 'num' },
  { key: 'viviendas_afectadas', label: 'Viviendas afectadas', tipo: 'num' },
  { key: 'viviendas_destruidas', label: 'Viviendas destruidas', tipo: 'num' },
  { key: 'has_afectadas', label: 'Ha. afectadas', tipo: 'num' },
  { key: 'has_perdidas', label: 'Ha. perdidas', tipo: 'num' },
  { key: 'ganado_afectadas', label: 'Ganado afectado', tipo: 'num' },
  { key: 'ganado_perdido', label: 'Ganado perdido', tipo: 'num' },
  { key: 'fallecidos', label: 'Fallecidos', tipo: 'num' },
  { key: 'desaparecidos', label: 'Desaparecidos', tipo: 'num' },
  { key: 'evacuados', label: 'Evacuados', tipo: 'num' }
]

export const colsIndicadores: ColDef[] = [
  { key: 'departamentos_con_afectacion', label: 'Deptos c/afectación', tipo: 'num' },
  { key: 'desastre_departamental', label: 'Desastres dptales', tipo: 'num' },
  { key: 'emergencia_departamental', label: 'Emergencias dptales', tipo: 'num' },
  { key: 'desastre_municipal', label: 'Desastres municipales', tipo: 'num' },
  { key: 'emergencia_municipal', label: 'Emergencias municipales', tipo: 'num' },
  ...kpiCols
]

export const colsPorDepartamento: ColDef[] = [
  { key: 'depto', label: 'Cód. INE', get: r => r.departamento?.codigo_ine ?? '', wch: 9 },
  { key: 'departamento', label: 'Departamento', get: r => geoNombre(r.departamento), wch: 20 },
  ...kpiCols
]

/* Con `agrupar_por=categoria` la API devuelve `categoria`/`nombre` en vez
   de `evento`; la misma columna sirve para ambos criterios. */
export const colsPorEvento: ColDef[] = [
  {
    key: 'evento',
    label: 'Evento / categoría',
    get: r => geoNombre(r.evento) || r.categoria || r.nombre || 'Sin clasificar',
    wch: 28
  },
  ...kpiCols
]

/* MD §8.3: filas del endpoint nuevo `/afectacion/por-provincia`.
   La provincia se pinta desde el objeto anidado; `grupo` = «provincia». */
export const colsPorProvincia: ColDef[] = [
  { key: 'codigo_ine_prov', label: 'Cód. INE', get: r => r.provincia?.codigo_ine ?? '', wch: 10 },
  { key: 'provincia', label: 'Provincia', get: r => r.provincia?.nombre || r.nombre || '-', wch: 24 },
  { key: 'departamento', label: 'Departamento', get: r => geoNombre(r.departamento), wch: 18 },
  ...kpiCols
]

/* Columnas para reporte agrupado (por tipo de evento / por categoría) */
export const colsReportePorEvento: ColDef[] = [
  { key: 'nombre_evento', label: 'Tipo de evento', get: (r: any) => r.nombre || geoNombre(r.evento) || r.categoria || 'Sin clasificar', wch: 30 },
  ...kpiCols
]

export const colsReportePorCategoria: ColDef[] = [
  { key: 'nombre_categoria', label: 'Categoría', get: (r: any) => r.categoria || r.nombre || 'Sin categoría', wch: 30 },
  ...kpiCols
]

/** Normaliza una fila de reporte según `disponibilidad` (MD OND):
 *  - sin_registros / no_disponible => '-' (se muestra guion, MD §7)
 *  - cero_reportado => 0
 *  - reportado/parcial/ausente => valor original
 */
export function normalizarFilaPorDisponibilidad<T extends Record<string, any>>(row: T): T {
  const disp = (row as any).disponibilidad as Record<string, { estado?: string; razon?: string }> | undefined
  if (!disp || typeof disp !== 'object') return row
  const out: any = { ...row }
  for (const [campo, info] of Object.entries(disp)) {
    const estado = info?.estado
    if (estado === 'sin_registros' || estado === 'no_disponible') {
      out[campo] = '-'
    } else if (estado === 'cero_reportado') {
      out[campo] = 0
    }
    // reportado/parcial: conservar valor
  }
  return out
}

export function normalizarFilasPorDisponibilidad<T extends Record<string, any>>(rows: T[]): T[] {
  return (rows || []).map(normalizarFilaPorDisponibilidad)
}

export const colsPorMunicipio: ColDef[] = [
  { key: 'codigo_ine', label: 'Cód. INE', wch: 10 },
  { key: 'municipio', label: 'Municipio', get: r => geoNombre(r.municipio), wch: 24 },
  { key: 'departamento', label: 'Departamento', get: r => geoNombre(r.departamento), wch: 16 },
  { key: 'localidad', label: 'Comunidad', get: r => r.localidad, wch: 22 },
  { key: 'tipo_evento', label: 'Evento adverso', get: r => geoNombre(r.tipo_evento), wch: 26 },
  { key: 'fecha_evento', label: 'Fecha evento', tipo: 'fecha' },
  { key: 'fecha_registro', label: 'Fecha registro', tipo: 'fecha' },
  { key: 'familias_afectadas', label: 'Fam. afectadas', tipo: 'num' },
  { key: 'familias_damnificadas', label: 'Fam. damnificadas', tipo: 'num' },
  { key: 'viviendas_afectadas', label: 'Viv. afectadas', tipo: 'num' },
  { key: 'viviendas_destruidas', label: 'Viv. destruidas', tipo: 'num' },
  { key: 'has_afectadas', label: 'Ha. afectadas', tipo: 'num' },
  { key: 'has_perdidas', label: 'Ha. perdidas', tipo: 'num' },
  { key: 'ganado_afectadas', label: 'Ganado afectado', tipo: 'num' },
  { key: 'ganado_perdido', label: 'Ganado perdido', tipo: 'num' },
  { key: 'fallecidos', label: 'Fallecidos', tipo: 'num' },
  { key: 'desaparecidos', label: 'Desaparecidos', tipo: 'num' },
  { key: 'evacuados', label: 'Evacuados', tipo: 'num' }
]

export const colsSolicitudes: ColDef[] = [
  { key: 'id_solicitud', label: 'N°', tipo: 'num', wch: 6 },
  { key: 'depto', label: 'Cód. INE', get: r => r.departamento_codigo_ine },
  { key: 'departamento_nombre', label: 'Departamento', wch: 16 },
  { key: 'muni', label: 'Cód. INE', get: r => r.municipio_codigo_ine },
  { key: 'municipio_nombre', label: 'Municipio', wch: 26 },
  { key: 'etapa', label: 'Etapa', tipo: 'etapa' },
  { key: 'familias_damnificadas', label: 'Fam. damnificadas', tipo: 'num' },
  { key: 'comunidades', label: 'Comunidades', tipo: 'num' }
]

export const colsTrazabilidad: ColDef[] = [
  { key: 'depto', label: 'Cód. INE', get: r => r.departamento_codigo_ine },
  { key: 'departamento_nombre', label: 'Departamento', wch: 16 },
  { key: 'muni', label: 'Cód. INE', get: r => r.municipio_codigo_ine },
  { key: 'municipio_nombre', label: 'Municipio', wch: 26 },
  { key: 'amenaza_nombre', label: 'Amenaza', wch: 24 },
  { key: 'familias_registradas', label: 'Fam. damnificadas registradas', tipo: 'num' },
  { key: 'familias_atendidas', label: 'Fam. damnificadas atendidas', tipo: 'num' },
  { key: 'porcentaje_cobertura', label: 'Cobertura', tipo: 'pct' }
]

export const colsProyeccion: ColDef[] = [
  { key: 'depto', label: 'Cód. INE', get: r => r.departamento_codigo_ine },
  { key: 'departamento_nombre', label: 'Departamento', wch: 16 },
  { key: 'muni', label: 'Cód. INE', get: r => r.municipio_codigo_ine },
  { key: 'municipio_nombre', label: 'Municipio', wch: 26 },
  { key: 'recurrencia_eventos', label: 'Recurrencia de eventos', tipo: 'num' },
  { key: 'nivel_riesgo', label: 'Nivel de riesgo', tipo: 'riesgo' }
]

export const colsInconsistentes: ColDef[] = [
  { key: 'id_edan_localidad', label: 'ID EDAN localidad', tipo: 'num', wch: 14 },
  { key: 'motivo', label: 'Motivo', wch: 55 },
  { key: 'fuente', label: 'Fila de origen', wch: 35 }
]

/* ── Columnas dinámicas para endpoints sin esquema publicado
      (declaratorias, entregas, atenciones, cortes): se descubren de
      las filas — cuando el backend empiece a devolver datos, la tabla,
      el Excel y el portapapeles los muestran sin tocar código. ──────── */
const TITULOS_CAMPO: Record<string, string> = {
  id: 'ID', id_declaratoria: 'ID', id_entrega: 'ID', id_corte: 'ID',
  id_documento: 'ID documento', codigo_documento: 'Código documento',
  nivel: 'Nivel', tipo: 'Tipo', numero: 'N°', numero_norma: 'N° Ley/Decreto',
  numero_ley_decreto: 'N° Ley/Decreto',
  norma: 'Norma', ley: 'Ley/Decreto', codigo: 'Código',
  fecha_promulgacion: 'Fecha promulgación', fecha_publicacion: 'Fecha publicación',
  fecha: 'Fecha', fecha_corte: 'Fecha de corte', fecha_registro: 'Fecha registro',
  departamento: 'Departamento', provincia: 'Provincia', municipio: 'Municipio',
  id_departamento: 'ID dpto', id_municipio: 'ID muni', id_tipo_evento: 'ID evento',
  evento: 'Evento', eventos: 'Eventos', eventos_multiples: 'Multievento', multievento: 'Multievento',
  nota: 'Nota', documento: 'Documento', url_documento: 'Documento',
  direccion: 'Dirección', entregas: 'Entregas', toneladas: 'Toneladas',
  monto: 'Monto (Bs)', familias_atendidas: 'Fam. damnificadas atendidas',
  municipios_atendidos: 'Municipios atendidos', municipios: 'Municipios',
  familias_damnificadas: 'Fam. damnificadas', familias_afectadas: 'Fam. afectadas',
  recursos: 'Recursos movilizados', etapa: 'Etapa', estado: 'Estado',
  id_estado: 'ID estado', estado_edan: 'Estado EDAN', origen: 'Origen',
  id_edan: 'ID EDAN', codigo_edan: 'Código EDAN', id_evento_rida: 'ID evento RIDA',
  procedencia: 'Procedencia', fuente: 'Fuente', total_registros: 'Total registros'
}

function tituloCampo(k: string): string {
  return TITULOS_CAMPO[k] || k.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase())
}

function valorCelula(v: any): any {
  if (v === null || v === undefined) return ''
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  if (typeof v === 'number') return v
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return v.map(x => valorCelula(x)).filter(s => s !== '').join('; ')
  if (typeof v === 'object') {
    const nom = v.nombre ?? v.codigo_ine ?? v.apellido_paterno ?? ''
    return String(nom || JSON.stringify(v))
  }
  return String(v)
}

export function columnasDinamicas(rows: OndFilaDinamica[]): ColDef[] {
  const keys: string[] = []
  const vistos = new Set<string>()
  for (const r of rows.slice(0, 200)) {
    for (const k of Object.keys(r)) {
      if (!vistos.has(k)) { vistos.add(k); keys.push(k) }
    }
  }
  return keys.map(k => ({
    key: k,
    label: tituloCampo(k),
    get: (r: any) => valorCelula(r[k]),
    wch: Math.min(34, Math.max(10, tituloCampo(k).length + 4))
  }))
}

/* ── Matriz común (cabeceras + filas ya formateadas) ─────────────── */
export function valorDe(col: ColDef, row: any): any {
  const v = col.get ? col.get(row) : row[col.key]
  return v
}

/** Cabeceras de la tabla. */
export function encabezados(cols: ColDef[]): string[] {
  return cols.map(c => c.label)
}

/**
 * Celda "cruda" para Excel/TSV (números como número, fechas como texto
 * dd-mm-yyyy). `paraVista=false` no aplica HTML — es texto plano.
 */
export function celdaExportable(col: ColDef, row: any): string | number {
  const v = valorDe(col, row)
  if (col.tipo === 'num' || col.tipo === 'pct') {
    const n = numberOrNull(v)
    /* `0` se exporta como número; null/sin registro como guion (MD §7). */
    if (n !== null) return n
    if (v === '-' || v === '—') return String(v)
    return v === null || v === undefined || v === '' ? '-' : String(v)
  }
  if (v === null || v === undefined || v === '') return ''
  if (col.tipo === 'fecha') return fmtFecha(v)
  return String(v)
}

export function matriz(cols: ColDef[], rows: any[]): { headers: string[]; filas: (string | number)[][] } {
  return {
    headers: encabezados(cols),
    filas: rows.map(r => cols.map(c => celdaExportable(c, r)))
  }
}
