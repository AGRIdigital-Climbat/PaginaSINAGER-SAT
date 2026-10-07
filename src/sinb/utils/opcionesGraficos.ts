/* ═══════════════════════════════════════════════════════════════════
   Helpers de opciones ECharts para las pestañas Gráficos del SIN-B.
   Paleta verde SIN-B + estilos coherentes con ResumenView.
   · Eje X de fechas SIN solapamiento (rotación + hideOverlap automático).
   · serieTemporal: >24 días agrupa por mes para no saturar el eje.
   · Nombres largos (municipios): se truncán a 2 palabras + "…" en el eje,
     el tooltip conserva el nombre completo.
   ═══════════════════════════════════════════════════════════════════ */

export const PALETA = ['#15803D', '#22C55E', '#86EFAC', '#14532D', '#4ADE80', '#0EA5E9', '#F59E0B', '#EF4444', '#8B5CF6', '#64748B']

/** Trunca a `max` palabras: "Villa El Carmen de Abajo" → "Villa El…" */
export function truncaPalabras(s: string, max = 2): string {
  const p = String(s ?? '').trim().split(/\s+/)
  return p.length > max ? `${p.slice(0, max).join(' ')}…` : String(s ?? '')
}

/** 'YYYY-MM-DD...' → 'dd/MM'. */
export function diaCorto(f: any): string {
  const s = String(f ?? '').slice(0, 10)
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  return m ? `${m[3]}/${m[2]}` : s || '—'
}

/** 'YYYY-MM' → 'MM/AA'. */
function mesCorto(k: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(k)
  return m ? `${m[2]}/${m[1].slice(2)}` : k
}

/** Serie por fecha inteligente: ≤24 días → diario (dd/MM); más → mensual (MM/AA). */
export function serieTemporal(m: Map<string, number>): { labels: string[]; datos: number[] } {
  const xs = [...m.keys()].sort()
  if (xs.length > 24) {
    const porMes = new Map<string, number>()
    for (const [k, v] of m) {
      const mes = k.slice(0, 7)
      porMes.set(mes, (porMes.get(mes) ?? 0) + v)
    }
    const ms = [...porMes.keys()].sort()
    return { labels: ms.map(mesCorto), datos: ms.map((k) => porMes.get(k) ?? 0) }
  }
  return { labels: xs.map(diaCorto), datos: xs.map((k) => m.get(k) ?? 0) }
}

/** Eje X de categorías-fecha SIN solaparse: rotación + hideOverlap. */
export function ejeFechas(xs: string[]) {
  const rotar = xs.length > 5 ? 38 : 0
  return {
    type: 'category',
    data: xs,
    axisLabel: { fontSize: 10.5, color: '#6B7280', rotate: rotar, hideOverlap: true, interval: 0 },
    axisLine: { lineStyle: { color: '#E5E7EB' } },
    axisTick: { alignWithLabel: true }
  }
}

const EJE_CAT = {
  type: 'category',
  axisLabel: { fontSize: 11, color: '#6B7280', interval: 0, hideOverlap: true },
  axisLine: { lineStyle: { color: '#E5E7EB' } },
  axisTick: { show: false }
}
const EJE_VAL = {
  type: 'value',
  minInterval: 1,
  splitLine: { lineStyle: { color: '#EEF2F0' } },
  axisLabel: { fontSize: 11, color: '#6B7280' }
}
const TOOLTIP_AX = { trigger: 'axis', axisPointer: { type: 'shadow' } }
const TOOLTIP_ITEM = { trigger: 'item' }

/** Cuenta ocurrencias por clave; devuelve [clave, n] ordenado desc. */
export function cuentaPor<T>(arr: T[], keyf: (x: T) => string | null | undefined): [string, number][] {
  const m = new Map<string, number>()
  for (const x of arr) {
    const k = keyf(x)
    if (k == null || k === '') continue
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}

export function topN(pares: [string, number][], n = 10): [string, number][] {
  return pares.slice(0, n)
}

/** Barras verticales (o horizontales con `h`). `datos` ya ordenado. */
export function barOption(datos: [string, number][], opts: { h?: boolean; color?: string; unidad?: string; rotar?: number } = {}): any {
  const cats = datos.map((d) => d[0])
  const vals = datos.map((d) => d[1])
  const vert = !opts.h
  const rotar = opts.rotar ?? (vert && cats.length > 6 ? 32 : 0)
  const cat = {
    ...EJE_CAT,
    data: cats,
    axisLabel: vert
      ? { ...EJE_CAT.axisLabel, fontSize: 10.5, rotate: rotar }
      : { fontSize: 11, color: '#374151', interval: 0, hideOverlap: false, formatter: (v: string) => truncaPalabras(v, 2) }
  }
  const val = { ...EJE_VAL }
  return {
    color: [opts.color ?? PALETA[0]],
    tooltip: { ...TOOLTIP_AX, valueFormatter: (v: any) => `${v}${opts.unidad ? ' ' + opts.unidad : ''}` },
    grid: vert ? { left: 60, right: 18, top: 18, bottom: rotar ? 74 : 56 } : { left: 112, right: 40, top: 12, bottom: 26 },
    xAxis: vert ? cat : val,
    yAxis: vert ? val : { ...cat, inverse: true },
    series: [{
      type: 'bar', barMaxWidth: 40, data: vals,
      itemStyle: { borderRadius: vert ? [6, 6, 0, 0] : [0, 6, 6, 0] },
      label: { show: true, position: vert ? 'top' : 'right', fontSize: 10.5, color: '#374151' }
    }]
  }
}

/** Dona con leyenda. */
export function donutOption(datos: [string, number][], opts: { colores?: string[] } = {}): any {
  return {
    color: opts.colores ?? PALETA,
    tooltip: { ...TOOLTIP_ITEM, formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    series: [{
      type: 'pie', radius: ['42%', '68%'], center: ['50%', '44%'],
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { fontSize: 11, formatter: '{b}\n{d}%' },
      data: datos.map(([n, v]) => ({ name: n, value: v }))
    }]
  }
}

/** Línea(s) sobre un eje de categorías (fechas) — eje X anti-solapamiento. */
export function lineaOption(xs: string[], series: { nombre: string; datos: (number | null)[]; color: string; area?: boolean }[], opts: { unidad?: string } = {}): any {
  return {
    tooltip: { trigger: 'axis', valueFormatter: (v: any) => v == null ? '—' : `${v}${opts.unidad ? ' ' + opts.unidad : ''}` },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    grid: { left: 52, right: 18, top: 18, bottom: xs.length > 5 ? 72 : 56 },
    xAxis: ejeFechas(xs),
    yAxis: { ...EJE_VAL, minInterval: series.some((s) => s.datos.some((d) => d != null && d % 1 !== 0)) ? 0 : 1 },
    series: series.map((s) => ({
      name: s.nombre, type: 'line', smooth: true, symbolSize: 6, connectNulls: true,
      data: s.datos, lineStyle: { width: 2.5, color: s.color }, itemStyle: { color: s.color },
      areaStyle: s.area ? { opacity: 0.12 } : undefined
    }))
  }
}

/** Barras (izq) + línea (der, %) por día — eje X anti-solapamiento. */
export function comboBarLineOption(xs: string[], bars: { nombre: string; datos: (number | null)[]; color: string }, linea: { nombre: string; datos: (number | null)[]; color: string }): any {
  return {
    tooltip: { trigger: 'axis', valueFormatter: (v: any) => v == null ? '—' : String(v) },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    grid: { left: 52, right: 46, top: 18, bottom: xs.length > 5 ? 72 : 56 },
    xAxis: ejeFechas(xs),
    yAxis: [
      { ...EJE_VAL, name: bars.nombre, minInterval: 0, nameTextStyle: { fontSize: 10.5, color: '#6B7280' } },
      { ...EJE_VAL, name: linea.nombre, max: 100, minInterval: 10, splitLine: { show: false }, nameTextStyle: { fontSize: 10.5, color: '#6B7280' } }
    ],
    series: [
      { name: bars.nombre, type: 'bar', barMaxWidth: 34, data: bars.datos, itemStyle: { color: bars.color, borderRadius: [5, 5, 0, 0] } },
      { name: linea.nombre, type: 'line', yAxisIndex: 1, smooth: true, data: linea.datos, lineStyle: { width: 2.5, color: linea.color }, itemStyle: { color: linea.color } }
    ]
  }
}

/** Heatmap municipios (y) × días (x) — nombres truncados, tooltip completo. */
export function heatmapOption(municipios: string[], dias: string[], cells: [number, number, number | null][], opts: { nombre: string; min: number; max: number; colorFrom?: string; colorTo?: string }): any {
  return {
    tooltip: {
      position: 'top',
      formatter: (p: any) => `${municipios[p.value[1]]}<br/>${dias[p.value[0]]}: ${p.value[2] == null ? '—' : p.value[2] + ' ' + opts.nombre}`
    },
    grid: { left: 118, right: 18, top: 8, bottom: 66 },
    xAxis: { type: 'category', data: dias, splitArea: { show: true }, axisLabel: { fontSize: 10, rotate: 38, hideOverlap: true, color: '#6B7280' } },
    yAxis: {
      type: 'category', data: municipios, splitArea: { show: true },
      axisLabel: { fontSize: 10.5, color: '#374151', formatter: (v: string) => truncaPalabras(v, 2) }
    },
    visualMap: {
      min: opts.min, max: opts.max, calculable: true, orient: 'horizontal', left: 'center', bottom: 0,
      text: [opts.nombre, ''], textStyle: { fontSize: 10.5, color: '#6B7280' },
      inRange: { color: [opts.colorFrom ?? '#DCFCE7', opts.colorTo ?? '#14532D'] }
    },
    series: [{
      type: 'heatmap', data: cells,
      label: { show: false },
      emphasis: { itemStyle: { shadowBlur: 8, shadowColor: 'rgba(15,23,42,0.35)' } },
      itemStyle: { borderColor: '#fff', borderWidth: 1 }
    }]
  }
}
