import * as XLSX from 'xlsx'
import type {
  DashboardResumen,
  GeograficoRow,
  AgriculturaRow,
  PecuarioRow,
  LocalidadRow
} from '../types/dashboardEdan'

export interface ExcelExportData {
  resumen?: DashboardResumen
  geografico?: GeograficoRow[]
  agricultura?: AgriculturaRow[]
  pecuario?: PecuarioRow[]
  localidades?: LocalidadRow[]
}

export function exportDashboardToExcel(data: ExcelExportData, filename = 'indicadores_edan.xlsx') {
  const wb = XLSX.utils.book_new()

  if (data.resumen) {
    const totales = [
      ['INDICADORES EDAN - RESUMEN'],
      [],
      ['Total EDANs', data.resumen.totales.total_edans],
      ['Total Localidades', data.resumen.totales.total_localidades],
      ['Población Afectada', data.resumen.totales.total_poblacion_afectada],
      ['Familias Afectadas', data.resumen.totales.total_familias_afectadas],
      ['Familias Damnificadas', data.resumen.totales.total_familias_damnificadas],
      [],
      ['ESTADO', 'CANTIDAD'],
      ...data.resumen.por_estado.map(e => [e.estado, e.cantidad]),
      [],
      ['TIPO DE EVENTO', 'CANTIDAD'],
      ...data.resumen.por_tipo_evento.map(t => [t.tipo_evento, t.cantidad])
    ]
    const ws = XLSX.utils.aoa_to_sheet(totales)
    ws['!cols'] = [{ wch: 25 }, { wch: 15 }]
    XLSX.utils.book_append_sheet(wb, ws, 'Resumen')
  }

  if (data.geografico?.length) {
    const rows = [
      ['DEPARTAMENTO', 'PROVINCIA', 'MUNICIPIO', 'EDANs', 'LOCALIDADES', 'POBLACIÓN', 'FAMILIAS AFECTADAS', 'FAMILIAS DAMNIFICADAS'],
      ...data.geografico.map(r => [
        r.departamento, r.provincia, r.municipio,
        r.total_edans, r.total_localidades, r.total_poblacion_afectada,
        r.total_familias_afectadas, r.total_familias_damnificadas
      ])
    ]
    const ws = XLSX.utils.aoa_to_sheet(rows)
    ws['!cols'] = [{ wch: 20 }, { wch: 20 }, { wch: 25 }, { wch: 8 }, { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 20 }]
    XLSX.utils.book_append_sheet(wb, ws, 'Geográfico')
  }

  if (data.agricultura?.length) {
    const rows = [
      ['CULTIVO', 'GRUPO', 'HECTÁREAS AFECTADAS', 'HECTÁREAS PERDIDAS'],
      ...data.agricultura.map(r => [r.cultivo, r.grupo, r.hectareas_afectadas, r.hectareas_perdidas])
    ]
    const ws = XLSX.utils.aoa_to_sheet(rows)
    ws['!cols'] = [{ wch: 25 }, { wch: 20 }, { wch: 20 }, { wch: 18 }]
    XLSX.utils.book_append_sheet(wb, ws, 'Agricultura')
  }

  if (data.pecuario?.length) {
    const rows = [
      ['ESPECIE', 'GRUPO', 'ANIMALES AFECTADOS', 'ANIMALES MUERTOS'],
      ...data.pecuario.map(r => [r.especie, r.grupo, r.animales_afectados, r.animales_muertos])
    ]
    const ws = XLSX.utils.aoa_to_sheet(rows)
    ws['!cols'] = [{ wch: 25 }, { wch: 20 }, { wch: 20 }, { wch: 16 }]
    XLSX.utils.book_append_sheet(wb, ws, 'Pecuario')
  }

  if (data.localidades?.length) {
    const rows = [
      ['LOCALIDAD', 'COMUNIDAD', 'MUNICIPIO', 'DEPARTAMENTO', 'PROVINCIA', 'TIPO', 'POBLACIÓN', 'FECHA EVENTO'],
      ...data.localidades.map(r => [
        r.nombre, r.comunidad, r.municipio, r.departamento, r.provincia,
        r.tipo_localidad, r.poblacion_afectada, r.fecha_evento
      ])
    ]
    const ws = XLSX.utils.aoa_to_sheet(rows)
    ws['!cols'] = [{ wch: 25 }, { wch: 20 }, { wch: 25 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 12 }, { wch: 14 }]
    XLSX.utils.book_append_sheet(wb, ws, 'Localidades')
  }

  XLSX.writeFile(wb, filename)
}
