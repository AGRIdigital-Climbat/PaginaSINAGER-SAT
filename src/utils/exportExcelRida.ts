import * as XLSX from 'xlsx'
import type { Familia } from '../types/rida'
import {
  categoriasPorFamilia,
  condicionIntegrante,
  edadAnos,
  fechaCorta,
  nombreCompleto,
  resumenPorCategoria,
  type DatosReporteRida
} from '../services/ridaPdfMake'

/**
 * Exportación Excel del reporte de necesidades e integrantes por familias
 * (patrón de `exportExcelEdan.ts`: `aoa_to_sheet` + `!cols` + `writeFile`).
 * Hojas: Resumen · Familias · Integrantes · Necesidades.
 */

function jefeDe(f: Familia): string {
  const j = (f.integrantes || []).find((i) => i.esJefe)
  return j ? nombreCompleto(j) : ''
}

export function exportarReporteRidaExcel(
  datos: DatosReporteRida,
  filename = `RIDA_Formulario_${datos.formulario.idFormulario}_necesidades_familias.xlsx`
): void {
  const wb = XLSX.utils.book_new()
  const form = datos.formulario
  const familias = datos.familias || []
  const porFam = categoriasPorFamilia(datos.necesidades || [])
  const integrantes = familias.flatMap((f) => (f.integrantes || []).map((i) => ({ f, i })))
  const resumen = resumenPorCategoria(datos.necesidades || [], familias.length)

  const totalJefes = integrantes.filter(({ i }) => i.esJefe).length
  const totalDiscapacidad = integrantes.filter(({ i }) => i.idDiscapacidad != null).length
  const totalGestantesLactantes = integrantes.filter(
    ({ i }) => i.gestanteSemanas != null || i.lactanteMeses != null
  ).length
  const categoriasDistintas = new Set<string>()
  for (const f of familias) for (const c of porFam.get(f.idFamilia) ?? []) categoriasDistintas.add(c)

  /* ─── Hoja Resumen ─── */
  const wsResumen = XLSX.utils.aoa_to_sheet([
    ['REPORTE DE NECESIDADES E INTEGRANTES POR FAMILIA'],
    [],
    ['Formulario RIDA', `#${form.idFormulario}`],
    ['Localidad', form.localidadNombre || '—'],
    ['Municipio', form.municipioNombre || '—'],
    ['Departamento', form.departamentoNombre || '—'],
    ['EDAN de origen', form.codigoEdan || '—'],
    ['Estado', form.estadoNombre || '—'],
    ['Fecha de creación', fechaCorta(form.fechaCreacion)],
    [],
    ['INDICADOR', 'CANTIDAD'],
    ['Familias', familias.length],
    ['Integrantes', integrantes.length],
    ['Jefes/as de hogar', totalJefes],
    ['Con discapacidad', totalDiscapacidad],
    ['Gestantes / lactantes', totalGestantesLactantes],
    ['Categorías de necesidad distintas', categoriasDistintas.size],
    [],
    ['CATEGORÍA DE AYUDA', 'FAMILIAS QUE LA SOLICITAN'],
    ...resumen.map((r) => [r.categoria, r.familias])
  ])
  wsResumen['!cols'] = [{ wch: 34 }, { wch: 28 }]
  XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen')

  /* ─── Hoja Familias ─── */
  const wsFamilias = XLSX.utils.aoa_to_sheet([
    ['FAMILIA', 'JEFE/A DE HOGAR', 'INTEGRANTES', 'CATEGORÍAS DE NECESIDAD', 'OBSERVACIÓN', 'REGISTRADA'],
    ...familias.map((f) => [
      `#${f.idFamilia}`,
      jefeDe(f),
      (f.integrantes || []).length,
      (porFam.get(f.idFamilia) ?? []).join('; '),
      f.observacion || '',
      fechaCorta(f.fechaCreacion)
    ])
  ])
  wsFamilias['!cols'] = [{ wch: 10 }, { wch: 30 }, { wch: 12 }, { wch: 45 }, { wch: 30 }, { wch: 12 }]
  XLSX.utils.book_append_sheet(wb, wsFamilias, 'Familias')

  /* ─── Hoja Integrantes ─── */
  const wsIntegrantes = XLSX.utils.aoa_to_sheet([
    ['FAMILIA', 'NOMBRE', 'APELLIDO', 'DOCUMENTO', 'TIPO DOC.', 'PARENTESCO', 'SEXO', 'EDAD', 'TELÉFONO', 'CONDICIÓN', 'JEFE/A'],
    ...integrantes.map(({ f, i }) => [
      `#${f.idFamilia}`,
      i.nombre || '',
      i.apellido || '',
      i.numeroDocumento || '',
      i.tipoDocumento || '',
      i.parentescoNombre || '',
      i.sexo || '',
      edadAnos(i.fechaNacimiento),
      i.telefono || '',
      condicionIntegrante(i),
      i.esJefe ? 'Sí' : 'No'
    ])
  ])
  wsIntegrantes['!cols'] = [
    { wch: 10 }, { wch: 22 }, { wch: 22 }, { wch: 16 }, { wch: 12 },
    { wch: 16 }, { wch: 11 }, { wch: 7 }, { wch: 14 }, { wch: 42 }, { wch: 9 }
  ]
  XLSX.utils.book_append_sheet(wb, wsIntegrantes, 'Integrantes')

  /* ─── Hoja Necesidades ─── */
  const filasNecesidades: (string | number)[][] = [['FAMILIA', 'CATEGORÍA DE AYUDA']]
  for (const n of datos.necesidades || []) {
    filasNecesidades.push([
      n.idFamilia != null ? `#${n.idFamilia}` : '',
      n.categoriaNombre || `Categoría #${n.idCategoriaAyuda}`
    ])
  }
  const wsNecesidades = XLSX.utils.aoa_to_sheet(filasNecesidades)
  wsNecesidades['!cols'] = [{ wch: 10 }, { wch: 40 }]
  XLSX.utils.book_append_sheet(wb, wsNecesidades, 'Necesidades')

  XLSX.writeFile(wb, filename)
}
