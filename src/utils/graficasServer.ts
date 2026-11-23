import type { GraficaServidor } from '../api/resumenEdan'

/**
 * Renderizador genérico de las gráficas de
 * `GET /edan/resumen/formularios/graficas` para ECharts:
 * soporta torta/donut, línea/área, barras (vertical, horizontal,
 * apiladas/agrupadas) y tipos sin equivalente directo (indicador/lollipop/
 * treemap) degradados a barras.
 */

export const COLORES_GRAFICAS = ['#94A3B8', '#3B82F6', '#16A34A', '#DC2626', '#0F172A', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

/** Card ancho (2 columnas) para series temporales. */
export function esAnchaGrafica(g: GraficaServidor): boolean {
  const t = String(g.tipo || '').toLowerCase()
  return t === 'linea' || t === 'area' || g.id.startsWith('serie_')
}

/** Opción ECharts para una gráfica server; `null` si no hay datos. */
export function opcionGraficaServer(g: GraficaServidor): any | null {
  const cats = (g.categorias ?? []).map(c => (c == null || c === '' ? 'Sin dato' : String(c)))
  const series = (g.series ?? []).map((s, i) => ({
    name: s.label || g.unidad || `Serie ${i + 1}`,
    data: (s.datos ?? []).map(v => Number(v) || 0),
    color: s.color
  }))
  const tipo = String(g.tipo || 'barras').toLowerCase()
  const ancha = esAnchaGrafica(g)

  if (['torta', 'donut', 'pie'].includes(tipo)) {
    const data = g.items?.length
      ? g.items
          .filter(i => (Number(i.value) || 0) > 0)
          .map(i => ({
            name: i.label ?? 'Sin dato',
            value: Number(i.value) || 0,
            itemStyle: i.color ? { color: i.color } : undefined
          }))
      : cats
          .map((name, idx) => ({ name, value: series[0]?.data?.[idx] ?? 0 }))
          .filter(d => d.value > 0)
    if (!data.length) return null
    return {
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { type: 'scroll', bottom: 0, textStyle: { fontSize: 11 } },
      color: COLORES_GRAFICAS,
      series: [
        {
          type: 'pie',
          radius: tipo === 'torta' ? ['0%', '68%'] : ['42%', '70%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
          label: { show: data.length <= 8, fontSize: 11 },
          emphasis: { label: { show: true, fontSize: 13, fontWeight: 'bold' } },
          data
        }
      ]
    }
  }

  if (['linea', 'area'].includes(tipo)) {
    if (!cats.length || !series.length) return null
    const multi = series.length > 1
    return {
      tooltip: { trigger: 'axis' },
      ...(multi ? { legend: { top: 0, textStyle: { fontSize: 11 } } } : {}),
      grid: { left: '3%', right: '4%', bottom: ancha ? '14%' : '6%', top: multi ? '12%' : '6%', containLabel: true },
      xAxis: { type: 'category', data: cats, boundaryGap: tipo === 'area', axisLabel: { fontSize: 11 } },
      yAxis: { type: 'value', axisLabel: { fontSize: 11 } },
      ...(ancha
        ? { dataZoom: [{ type: 'inside', start: 0, end: 100 }, { type: 'slider', start: 0, end: 100, height: 16, bottom: 0 }] }
        : {}),
      series: series.map(s => ({
        name: s.name,
        type: 'line',
        data: s.data,
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        ...(tipo === 'area' ? { areaStyle: { opacity: 0.25 } } : {}),
        ...(s.color ? { lineStyle: { color: s.color, width: 3 }, itemStyle: { color: s.color } } : { lineStyle: { width: 3 } })
      }))
    }
  }

  // Barras (vertical/horizontal/apiladas/agrupadas) + tipos sin equivalente directo
  const horiz = ['barras_horizontales', 'indicador', 'lollipop', 'treemap'].includes(tipo)
  const apilada = tipo === 'barras_apiladas'
  const multi = series.length > 1
  if (!series.length) return null
  const total = g.suma ?? null

  const catsAxis = horiz ? [...cats].reverse() : cats
  const seriesOpt = series.map(s => ({
    name: s.name,
    type: 'bar' as const,
    ...(apilada ? { stack: 'total' } : {}),
    data: horiz ? [...s.data].reverse() : s.data,
    barMaxWidth: 30,
    ...(multi || apilada ? {} : { label: { show: true, position: horiz ? ('right' as const) : ('top' as const), fontSize: 10 } }),
    itemStyle: {
      ...(s.color ? { color: s.color } : {}),
      borderRadius: apilada ? 0 : horiz ? [0, 4, 4, 0] : [4, 4, 0, 0]
    }
  }))

  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    ...(multi ? { legend: { top: 0, textStyle: { fontSize: 11 } } } : {}),
    color: COLORES_GRAFICAS,
    grid: horiz
      ? { left: '3%', right: '8%', bottom: '3%', top: multi ? '10%' : '3%', containLabel: true }
      : { left: '3%', right: '6%', bottom: '3%', top: multi || total != null ? '10%' : '3%', containLabel: true },
    xAxis: horiz
      ? { type: 'value', axisLabel: { fontSize: 11 } }
      : { type: 'category', data: catsAxis, axisLabel: { fontSize: 11 } },
    yAxis: horiz
      ? { type: 'category', data: catsAxis, axisLabel: { fontSize: 11, width: 110, overflow: 'truncate' as const } }
      : { type: 'value', axisLabel: { fontSize: 11 } },
    series: seriesOpt,
    ...(total != null && !horiz
      ? {
          graphic: [
            {
              type: 'text',
              right: 8,
              top: 6,
              style: {
                text: `Total: ${Number(total).toLocaleString('es-BO')}`,
                fontSize: 12,
                fontWeight: 600,
                fill: '#64748b'
              }
            }
          ]
        }
      : {})
  }
}
