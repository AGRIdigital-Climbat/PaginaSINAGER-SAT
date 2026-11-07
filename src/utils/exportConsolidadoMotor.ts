import * as XLSX from 'xlsx'
import type { CalculoPreview } from '../types/ayudaHumanitaria'

/**
 * Exporta el consolidado del motor de cálculo de ayuda humanitaria (patrón de
 * `exportExcelRida.ts`: `aoa_to_sheet` + `!cols` + `writeFile`).
 * Hojas: Resumen · Por localidad · Total por artículo.
 */

export interface ConsolidadoMotorMeta {
  codigoRida?: string | null
  municipio?: string | null
  departamento?: string | null
}

/** Coacciona un decimal del backend (string) a número; cadena vacía si no aplica. */
function numero(v: unknown): number | string {
  if (v === null || v === undefined || v === '') return ''
  const n = Number(v)
  return Number.isFinite(n) ? n : String(v)
}

export function exportarConsolidadoMotorExcel(
  calculo: CalculoPreview,
  meta: ConsolidadoMotorMeta = {},
  filename = 'consolidado_motor_ayuda_humanitaria.xlsx'
): void {
  const localidades = calculo.localidades ?? []
  const articulos = calculo.articulos ?? []
  const wb = XLSX.utils.book_new()

  /* ─── Hoja Resumen ─── */
  const wsResumen = XLSX.utils.aoa_to_sheet([
    ['CONSOLIDADO POR LOCALIDAD · MOTOR DE CÁLCULO'],
    [],
    ['RIDA', meta.codigoRida || '—'],
    ['Municipio', meta.municipio || '—'],
    ['Departamento', meta.departamento || '—'],
    ['Días de asistencia', calculo.diasAsistencia ?? '—'],
    ['Localidades', localidades.length],
    ['Artículos', articulos.length],
    ['Persistido', calculo.persistido ? 'Sí' : 'No']
  ])
  wsResumen['!cols'] = [{ wch: 24 }, { wch: 30 }]
  XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen')

  /* ─── Hoja Por localidad ─── */
  const wsLoc = XLSX.utils.aoa_to_sheet([
    ['LOCALIDAD', 'ARTÍCULO', 'UNIDAD', 'CANTIDAD', 'PESO (kg)', 'VOLUMEN (m³)'],
    ...localidades.map((f) => [
      f.localidad || '—',
      f.articulo,
      f.unidad || '',
      numero(f.cantidad),
      numero(f.pesoTotalKg),
      numero(f.volumenTotalM3)
    ])
  ])
  wsLoc['!cols'] = [{ wch: 26 }, { wch: 34 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }]
  XLSX.utils.book_append_sheet(wb, wsLoc, 'Por localidad')

  /* ─── Hoja Total por artículo ─── */
  const wsArt = XLSX.utils.aoa_to_sheet([
    ['ARTÍCULO', 'UNIDAD', 'CANTIDAD', 'PESO (kg)', 'VOLUMEN (m³)'],
    ...articulos.map((a) => [
      a.articulo,
      a.unidad || '',
      numero(a.cantidad),
      numero(a.pesoTotalKg),
      numero(a.volumenTotalM3)
    ])
  ])
  wsArt['!cols'] = [{ wch: 34 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }]
  XLSX.utils.book_append_sheet(wb, wsArt, 'Total por artículo')

  XLSX.writeFile(wb, filename)
}
