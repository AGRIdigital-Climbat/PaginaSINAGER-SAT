import * as XLSX from 'xlsx'
import { fechaMMM, matriz } from './columnas'
import type { ColDef } from './columnas'

/* ═══════════════════════════════════════════════════════════════════
   Exportación Excel (xlsx, NO csv) del dashboard OND.
   Patrón tomado de utils/exportExcelEdan.ts: cabecera de título con
   fecha de corte DD-MMM-AA, fila de encabezados, datos y anchos.
   ═══════════════════════════════════════════════════════════════════ */

function hojaDe(cols: ColDef[], rows: any[], tituloHoja: string, subtitulo: string) {
  const { headers, filas } = matriz(cols, rows)
  const aoa: (string | number)[][] = [
    [tituloHoja],
    [subtitulo],
    [],
    headers,
    ...filas
  ]
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws['!cols'] = cols.map(c => ({ wch: c.wch ?? 14 }))
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: Math.max(0, headers.length - 1) } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: Math.max(0, headers.length - 1) } }
  ]
  return ws
}

/** Descarga un .xlsx con UNA tabla (botón Excel de cada tabla). */
export function exportarTablaExcel(opts: {
  titulo: string
  subtitulo: string
  cols: ColDef[]
  rows: any[]
  filename?: string
}) {
  const wb = XLSX.utils.book_new()
  const ws = hojaDe(opts.cols, opts.rows, opts.titulo, opts.subtitulo)
  XLSX.utils.book_append_sheet(wb, ws, 'Datos')
  XLSX.writeFile(wb, opts.filename || `OND_${opts.titulo.replace(/[^\wÁ-ú ]/g, '').replace(/ /g, '_')}_${fechaMMM()}.xlsx`)
}

export interface SeccionExcel {
  titulo: string
  cols: ColDef[]
  rows: any[]
  /** Nombre de hoja Excel (<=31 chars, sin : \ / ? * [ ]) */
  hoja: string
}

/** Descarga un .xlsx con VARIAS hojas (botón "Excel completo"). */
export function exportarOndExcelCompleto(secciones: SeccionExcel[], subtitulo: string) {
  const wb = XLSX.utils.book_new()
  for (const s of secciones) {
    if (!s.rows?.length) continue
    const ws = hojaDe(s.cols, s.rows, `OND · ${s.titulo}`, subtitulo)
    XLSX.utils.book_append_sheet(wb, ws, s.hoja.slice(0, 31))
  }
  if (!wb.SheetNames.length) return false
  XLSX.writeFile(wb, `OND_Reportes_AFECTACIONES_${fechaMMM()}.xlsx`)
  return true
}
