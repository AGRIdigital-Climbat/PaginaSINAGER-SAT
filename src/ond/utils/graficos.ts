/* Paleta y helpers de opciones ECharts para las gráficas OND. */

export const PALETA_OND = ['#1A365D', '#D97706', '#DC2626', '#059669', '#7C3AED', '#0369A1', '#DB2777', '#65A30D', '#0891B2', '#B45309']
export const COLOR_AFECTADAS = '#D97706'
export const COLOR_DAMNIFICADAS = '#DC2626'

const fmt = (n: number) => Number(n).toLocaleString('es-BO')

function tooltipBase(): any {
  return {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    valueFormatter: (v: any) => (v == null ? '—' : fmt(Number(v))),
    textStyle: { fontSize: 12 }
  }
}

/** Barras horizontales: afectadas vs damnificadas por categoría (dptal/evento). */
export function barrasAfectacion(categorias: string[], afectadas: number[], damnificadas: number[], alto = 380): any {
  return {
    tooltip: tooltipBase(),
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: 8, right: 34, top: 30, bottom: 8, containLabel: true },
    xAxis: { type: 'value', axisLabel: { fontSize: 10.5, formatter: (v: number) => fmt(v) }, splitLine: { lineStyle: { color: '#eef2f7' } } },
    yAxis: { type: 'category', data: categorias, axisLabel: { fontSize: 11, width: 150, overflow: 'truncate' }, inverse: true },
    series: [
      { name: 'Familias afectadas', type: 'bar', data: afectadas, itemStyle: { color: COLOR_AFECTADAS, borderRadius: [0, 4, 4, 0] }, barMaxWidth: 16 },
      { name: 'Familias damnificadas', type: 'bar', data: damnificadas, itemStyle: { color: COLOR_DAMNIFICADAS, borderRadius: [0, 4, 4, 0] }, barMaxWidth: 16 }
    ],
    height: alto
  }
}

/** Barras horizontales simples (una serie). */
export function barrasUnaSerie(categorias: string[], valores: number[], nombre: string, color = PALETA_OND[0]): any {
  return {
    tooltip: tooltipBase(),
    grid: { left: 8, right: 34, top: 16, bottom: 8, containLabel: true },
    xAxis: { type: 'value', axisLabel: { fontSize: 10.5, formatter: (v: number) => fmt(v) }, splitLine: { lineStyle: { color: '#eef2f7' } } },
    yAxis: { type: 'category', data: categorias, axisLabel: { fontSize: 11, width: 150, overflow: 'truncate' }, inverse: true },
    series: [{ name: nombre, type: 'bar', data: valores, itemStyle: { color, borderRadius: [0, 4, 4, 0] }, barMaxWidth: 18 }]
  }
}

/** Columnas verticales (series múltiples, ej. viviendas/hectáreas por evento). */
export function columnas(categorias: string[], series: Array<{ nombre: string; datos: number[]; color: string }>): any {
  return {
    tooltip: tooltipBase(),
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: 8, right: 16, top: 34, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: categorias, axisLabel: { fontSize: 10.5, interval: 0, rotate: categorias.some(c => c.length > 12) ? 28 : 0 } },
    yAxis: { type: 'value', axisLabel: { fontSize: 10.5, formatter: (v: number) => fmt(v) }, splitLine: { lineStyle: { color: '#eef2f7' } } },
    series: series.map(s => ({ name: s.nombre, type: 'bar', data: s.datos, itemStyle: { color: s.color, borderRadius: [4, 4, 0, 0] }, barMaxWidth: 26 }))
  }
}

/** Donut de distribución (por niveles de riesgo, por departamento…). */

export function donut(items: Array<{ nombre: string; valor: number }>, colores?: string[]): any {
  return {
    tooltip: { trigger: 'item', formatter: (p: any) => `${p.name}: ${fmt(p.value)} (${p.percent}%)`, textStyle: { fontSize: 12 } },
    legend: { orient: 'vertical', right: 4, top: 'center', textStyle: { fontSize: 11 } },
    series: [{
      type: 'pie', radius: ['45%', '72%'], center: ['38%', '52%'],
      data: items.map((it, i) => ({ name: it.nombre, value: it.valor, itemStyle: { color: (colores && colores[i % colores.length]) || PALETA_OND[i % PALETA_OND.length] } })),
      label: { show: false }, emphasis: { label: { show: true, fontSize: 12, fontWeight: 700 } }
    }]
  }
}
