/* Paleta y helpers de opciones ECharts para las gráficas OND. */

export const PALETA_OND = ['#1A365D', '#D97706', '#DC2626', '#059669', '#7C3AED', '#0369A1', '#DB2777', '#65A30D', '#0891B2', '#B45309']
export const COLOR_AFECTADAS = '#D97706'
export const COLOR_DAMNIFICADAS = '#DC2626'

/* ── Paleta UNICA de nivel de riesgo (mapa, dona, barras, chips) ────── */
export const RIESGO = {
  alto: '#DC2626',
  medio: '#D97706',
  moderado: '#D97706',
  bajo: '#059669',
  sin: '#94A3B8'
} as const

export function colorRiesgo(nivel?: string | null): string {
  const k = String(nivel || '').trim().toLowerCase()
  return (RIESGO as Record<string, string>)[k] || RIESGO.sin
}

const fmt = (n: number) => Number(n).toLocaleString('es-BO')

function tooltipBase(): any {
  return {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    valueFormatter: (v: any) => (v == null ? '-' : fmt(Number(v))),
    textStyle: { fontSize: 12 }
  }
}

/** Barras horizontales: afectadas vs damnificadas por categoría (dptal/evento).
 *  Los valores `null` se pasan tal cual a ECharts (barra ausente): nunca se
 *  convierten en cero, porque «sin registro» no es «cero reportado». */
export function barrasAfectacion(categorias: string[], afectadas: Array<number | null>, damnificadas: Array<number | null>, alto = 380): any {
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

/** Serie temporal (líneas) — ej. familias por año, totales o por evento top N. */
export function serieLinea(
  categorias: string[],
  series: Array<{ nombre: string; datos: Array<number | null>; color: string }>,
  opts: { alto?: number; unidad?: string } = {}
): any {
  return {
    tooltip: {
      trigger: 'axis',
      valueFormatter: (v: any) => (v == null ? '-' : fmt(Number(v))),
      textStyle: { fontSize: 12 }
    },
    legend: { top: 0, type: 'scroll', textStyle: { fontSize: 11 } },
    grid: { left: 8, right: 16, top: 34, bottom: categorias.length > 14 ? 40 : 8, containLabel: true },
    dataZoom: categorias.length > 14
      ? [{ type: 'inside' }, { type: 'slider', height: 16, bottom: 6, textStyle: { fontSize: 10 } }]
      : undefined,
    xAxis: { type: 'category', boundaryGap: false, data: categorias, axisLabel: { fontSize: 10.5 } },
    yAxis: { type: 'value', name: opts.unidad || '', nameTextStyle: { fontSize: 10 }, axisLabel: { fontSize: 10.5, formatter: (v: number) => fmt(v) }, splitLine: { lineStyle: { color: '#eef2f7' } } },
    series: series.map(s => ({
      name: s.nombre, type: 'line', smooth: true, showSymbol: categorias.length <= 20,
      symbolSize: 5, lineStyle: { width: 2.2, color: s.color }, itemStyle: { color: s.color },
      emphasis: { focus: 'series' }, data: s.datos
    }))
  }
}

/** Columnas verticales (series múltiples, ej. viviendas/hectáreas por evento).
 *  Cada dato puede ser número o { value, color } para colorear barra a barra. */
export function columnas(categorias: string[], series: Array<{ nombre: string; datos: Array<number | null | { value: number; color: string }>; color: string }>): any {
  return {
    tooltip: tooltipBase(),
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: 8, right: 16, top: 34, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: categorias, axisLabel: { fontSize: 10.5, interval: 0, rotate: categorias.some(c => c.length > 12) ? 28 : 0 } },
    yAxis: { type: 'value', axisLabel: { fontSize: 10.5, formatter: (v: number) => fmt(v) }, splitLine: { lineStyle: { color: '#eef2f7' } } },
    series: series.map(s => ({
      name: s.nombre, type: 'bar',
      data: s.datos.map(d => (d !== null && typeof d === 'object')
        ? { value: d.value, itemStyle: { color: d.color, borderRadius: [4, 4, 0, 0] } }
        : d),
      itemStyle: { color: s.color, borderRadius: [4, 4, 0, 0] },
      barMaxWidth: 26
    }))
  }
}

/**
 * Donut de distribución (por niveles de riesgo, por departamento, por evento…).
 * opts.topN: si hay más categorías, agrupa la cola en "Otros (n)" — evita
 * leyendas kilométricas solapadas. La leyenda es tipo 'scroll' (paginada)
 * y las etiquetas largas se truncan con puntos suspensivos.
 * `colores` se asocia a cada ITEM antes de ordenar (no se desincroniza).
 */
export function donut(
  items: Array<{ nombre: string; valor: number }>,
  colores?: string[],
  opts: { topN?: number } = {}
): any {
  let pares = items.map((it, i) => ({
    nombre: it.nombre,
    valor: it.valor,
    color: (colores && colores[i]) || PALETA_OND[i % PALETA_OND.length]
  }))
  if (opts.topN && pares.length > opts.topN + 1) {
    const orden = [...pares].sort((a, b) => b.valor - a.valor)
    const top = orden.slice(0, opts.topN)
    const resto = orden.slice(opts.topN)
    const suma = resto.reduce((s, x) => s + x.valor, 0)
    pares = [...top, { nombre: `Otros (${resto.length} eventos)`, valor: suma, color: '#94A3B8' }]
  }
  const data = [...pares].sort((a, b) => b.valor - a.valor)
  return {
    tooltip: {
      trigger: 'item',
      formatter: (p: any) => `${p.name}: ${fmt(p.value)} (${p.percent}%)`,
      textStyle: { fontSize: 12 }
    },
    legend: {
      type: 'scroll', orient: 'vertical', right: 4, top: 'middle',
      itemWidth: 12, itemHeight: 12, itemGap: 7,
      textStyle: { fontSize: 10.5, color: '#475569', width: 130, overflow: 'truncate' },
      pageIconSize: 11, pageTextStyle: { fontSize: 10.5 }
    },
    series: [{
      type: 'pie', radius: ['45%', '72%'], center: ['36%', '52%'],
      data: data.map(d => ({ name: d.nombre, value: d.valor, itemStyle: { color: d.color } })),
      label: { show: false }, emphasis: { label: { show: true, fontSize: 12, fontWeight: 700 } }
    }]
  }
}
