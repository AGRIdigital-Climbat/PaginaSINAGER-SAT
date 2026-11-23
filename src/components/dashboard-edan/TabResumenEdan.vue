<template>
  <div class="tab-resumen">
    <div v-if="store.usandoFallback" class="resumen-aviso">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      Resumen del servidor no disponible — mostrando cálculo local.
    </div>

    <!-- Modo server: gráficas de /edan/resumen/formularios/graficas (todas las que ofrece la API) -->
    <template v-if="!store.usandoFallback">
      <div v-if="store.isLoadingResumen && !store.graficasResumen.length" class="chart-vacio">
        Cargando gráficas…
      </div>
      <div v-else-if="!store.graficasResumen.length" class="chart-vacio">
        Sin gráficas para los filtros actuales.
      </div>
      <div v-else class="graf-grid">
        <div
          v-for="g in store.graficasResumen"
          :key="g.id"
          class="chart-card"
          :class="{ 'full-width': esAnchaGrafica(g) }"
        >
          <div class="card-head">
            <h3>{{ g.titulo }}</h3>
            <button class="dl-btn" title="Descargar PNG" @click="descargar(g.id)">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div
            :ref="(el) => setContenedor(g.id, el)"
            class="chart-container"
            :class="{ 'chart-container-wide': esAnchaGrafica(g) }"
          ></div>
        </div>
      </div>
    </template>

    <!-- Fallback local (mismo layout clásico, agregado sobre los documentos) -->
    <template v-else>
      <div class="resumen-row">
        <div class="chart-card">
          <div class="card-head">
            <h3>Distribución por Estado</h3>
            <button class="dl-btn" title="Descargar PNG" @click="descargar('estado')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div ref="chEstado" class="chart-container"></div>
        </div>
        <div class="chart-card">
          <div class="card-head">
            <h3>Localidades EDAN por Tipo de Evento</h3>
            <button class="dl-btn" title="Descargar PNG" @click="descargar('evento')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div ref="chEvento" class="chart-container"></div>
        </div>
        <div class="chart-card">
          <div class="card-head">
            <h3>Localidades por Departamento</h3>
            <button class="dl-btn" title="Descargar PNG" @click="descargar('depto')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div ref="chDepto" class="chart-container"></div>
        </div>
      </div>

      <div class="chart-card full-width">
        <div class="card-head">
          <h3>Evolución Mensual — Localidades e Ítems de daño ({{ anioActual }})</h3>
          <button class="dl-btn" title="Descargar PNG" @click="descargar('tendencia')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          </button>
        </div>
        <div ref="chTendencia" class="chart-container-wide"></div>
      </div>

      <div class="resumen-row">
        <div class="chart-card">
          <div class="card-head">
            <h3>Top 10 Municipios con más Daños</h3>
            <button class="dl-btn" title="Descargar PNG" @click="descargar('mun')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div ref="chMun" class="chart-container"></div>
        </div>
        <div class="chart-card">
          <div class="card-head">
            <h3>Viviendas Dañadas por Mes ({{ anioActual }})</h3>
            <button class="dl-btn" title="Descargar PNG" @click="descargar('viviendas')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div ref="chViviendas" class="chart-container"></div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useDashboardEdanStore } from '../../stores/dashboardEdan'
import { opcionGraficaServer, esAnchaGrafica, COLORES_GRAFICAS } from '../../utils/graficasServer'

const store = useDashboardEdanStore()

const chEstado = ref<HTMLElement | null>(null)
const chEvento = ref<HTMLElement | null>(null)
const chDepto = ref<HTMLElement | null>(null)
const chTendencia = ref<HTMLElement | null>(null)
const chMun = ref<HTMLElement | null>(null)
const chViviendas = ref<HTMLElement | null>(null)

const anioActual = new Date().getFullYear()
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const COLORS = COLORES_GRAFICAS

let echarts: any = null
const instancias = new Map<string, any>()
const contenedores = new Map<string, HTMLElement>()
const montajes: Array<[string, () => HTMLElement | null]> = [
  ['estado', () => chEstado.value],
  ['evento', () => chEvento.value],
  ['depto', () => chDepto.value],
  ['tendencia', () => chTendencia.value],
  ['mun', () => chMun.value],
  ['viviendas', () => chViviendas.value]
]
let resizeObserver: ResizeObserver | null = null

async function ensureEcharts() {
  if (echarts) return
  echarts = await import('echarts/core')
  const { PieChart, BarChart, LineChart } = await import('echarts/charts')
  const { GridComponent, TooltipComponent, LegendComponent, DataZoomComponent } = await import('echarts/components')
  const { CanvasRenderer } = await import('echarts/renderers')
  echarts.use([PieChart, BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, DataZoomComponent, CanvasRenderer])
  resizeObserver = new ResizeObserver(() => {
    instancias.forEach(c => { try { c.resize() } catch { /* chart disposed */ } })
  })
}

function getOrCreate(key: string, el: HTMLElement) {
  let c = instancias.get(key)
  if (!c) {
    c = echarts.init(el)
    instancias.set(key, c)
    resizeObserver?.observe(el)
  }
  return c
}

function setContenedor(id: string, el: any) {
  if (el) {
    contenedores.set(id, el as HTMLElement)
    if (echarts && !store.usandoFallback) {
      const g = store.graficas[id]
      const c = getOrCreate(id, el as HTMLElement)
      const opt = g ? optionDe(g) : null
      if (opt) c.setOption(opt, true)
    }
  } else {
    contenedores.delete(id)
    const c = instancias.get(id)
    if (c) {
      c.dispose()
      instancias.delete(id)
    }
  }
}

function descargar(key: string) {
  const c = instancias.get(key)
  if (!c) return
  const url = c.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#ffffff' })
  const a = document.createElement('a')
  a.href = url
  a.download = `grafico_${key}.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

// ─── Renderizador genérico (compartido) ──────────────────────────────────
const optionDe = opcionGraficaServer

function renderServidor() {
  if (store.usandoFallback || !echarts) return
  store.graficasResumen.forEach(g => {
    const el = contenedores.get(g.id)
    if (!el) return
    const c = getOrCreate(g.id, el)
    const opt = optionDe(g)
    if (opt) c.setOption(opt, true)
    else c.clear()
  })
}

// ─── Fallback local (agregación client-side, layout clásico) ────────────────
function nombreDepartamento(doc: any): string {
  const d = doc.departamento
  return typeof d === 'object' && d ? d.nombre : ''
}

function nombreMunicipio(doc: any): string {
  const m = doc.municipio
  return typeof m === 'object' && m ? m.nombre : ''
}

function nombreEstado(doc: any): string {
  const e = doc.estadoLocalidad ?? doc.estado
  return typeof e === 'object' && e ? e.nombre || '' : String(e || '')
}

function nombreTipo(doc: any): string {
  return doc.tipoEvento?.nombre || ''
}

function conteoMensualDocs() {
  const data = new Array(12).fill(0)
  store.docsFiltrados.forEach((doc: any) => {
    const d = doc.fechaEvento ? new Date(doc.fechaEvento) : null
    if (d && d.getFullYear() === anioActual) data[d.getMonth()] += 1
  })
  return data
}

function itemsMensualesDocs() {
  const data = new Array(12).fill(0)
  store.docsFiltrados.forEach((doc: any) => {
    const d = doc.fechaEvento ? new Date(doc.fechaEvento) : null
    if (!d || d.getFullYear() !== anioActual) return
    let total = 0
    Object.keys(doc).forEach(k => {
      const v = (doc as any)[k]
      if (Array.isArray(v)) total += v.length
    })
    data[d.getMonth()] += total
  })
  return data
}

function viviendasMensuales() {
  const parcial = new Array(12).fill(0)
  const total = new Array(12).fill(0)
  store.docsFiltrados.forEach((doc: any) => {
    const d = doc.fechaEvento ? new Date(doc.fechaEvento) : null
    if (!d || d.getFullYear() !== anioActual) return
    const v = (doc.danosVivienda as any[]) || []
    v.forEach(it => {
      parcial[d.getMonth()] += Number(it.danoParcial) || 0
      total[d.getMonth()] += Number(it.danoTotal) || 0
    })
  })
  return { parcial, total }
}

function groupBy(rows: any[], keyFn: (r: any) => string, sumFn: (r: any) => number) {
  const map = new Map<string, number>()
  rows.forEach(r => {
    const k = keyFn(r)
    if (!k) return
    map.set(k, (map.get(k) || 0) + sumFn(r))
  })
  return [...map.entries()].map(([name, value]) => ({ name, value }))
}

function updateEstado() {
  const c = instancias.get('estado')
  if (!c) return
  const rows = groupBy(store.docsFiltrados, nombreEstado, () => 1)
  const fallback = (store.resumen?.por_estado || []).map(e => ({ name: e.estado, value: e.cantidad }))
  const data = rows.length ? rows : fallback.filter(r => r.name && r.value > 0)
  if (!data.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    color: COLORS,
    series: [{
      type: 'pie',
      radius: ['42%', '70%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      data: data.map((e, i) => ({ name: e.name, value: e.value, itemStyle: { color: COLORS[i % COLORS.length] } }))
    }]
  }, true)
}

function updateEvento() {
  const c = instancias.get('evento')
  if (!c) return
  let sorted = groupBy(store.docsFiltrados, nombreTipo, () => 1)
  if (!sorted.length) {
    sorted = (store.resumen?.por_tipo_evento || []).map(e => ({ name: e.tipo_evento, value: e.cantidad }))
  }
  sorted = sorted.filter(r => r.name && r.value > 0).sort((a, b) => b.value - a.value).slice(0, 10)
  const total = store.docsFiltrados.length > 0 ? store.docsFiltrados.length : (store.resumen?.totales?.total_edans ?? 0)
  if (!sorted.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: '3%', right: '10%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: sorted.map(e => e.name).reverse(), axisLabel: { fontSize: 11, width: 110, overflow: 'truncate' } },
    series: [{
      type: 'bar',
      data: sorted.map(e => e.value).reverse(),
      barWidth: '62%',
      label: { show: true, position: 'right', fontSize: 11 },
      itemStyle: { color: '#3B82F6', borderRadius: [0, 4, 4, 0] }
    }],
    graphic: total ? [{
      type: 'text',
      right: 8,
      top: 6,
      style: { text: `Total: ${total.toLocaleString('es-BO')}`, fontSize: 12, fontWeight: 600, fill: '#64748b' }
    }] : []
  }, true)
}

function updateDepto() {
  const c = instancias.get('depto')
  if (!c) return
  const rows = groupBy(store.docsFiltrados, nombreDepartamento, () => 1)
  const sorted = rows.sort((a, b) => b.value - a.value).slice(0, 10)
  if (!sorted.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: sorted.map(r => r.name).reverse(), axisLabel: { fontSize: 11, width: 90, overflow: 'truncate' } },
    series: [{
      type: 'bar',
      data: sorted.map(r => r.value).reverse(),
      barWidth: '62%',
      label: { show: true, position: 'right', fontSize: 11 },
      itemStyle: { color: '#0F766E', borderRadius: [0, 4, 4, 0] }
    }]
  }, true)
}

function updateTendencia() {
  const c = instancias.get('tendencia')
  if (!c) return
  const localidades = conteoMensualDocs()
  const items = itemsMensualesDocs()
  if (!localidades.some(v => v > 0)) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: '3%', right: '4%', bottom: '6%', top: '12%', containLabel: true },
    xAxis: { type: 'category', data: MESES, boundaryGap: true, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    dataZoom: [{ type: 'inside', start: 0, end: 100 }, { type: 'slider', start: 0, end: 100, height: 18, bottom: 0 }],
    series: [
      {
        name: 'Localidades afectadas',
        type: 'bar',
        data: localidades,
        barMaxWidth: 26,
        itemStyle: { color: '#3B82F6', borderRadius: [4, 4, 0, 0] }
      },
      {
        name: 'Ítems de daño',
        type: 'line',
        data: items,
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { color: '#f59e0b', width: 3 },
        itemStyle: { color: '#f59e0b' }
      }
    ]
  }, true)
}

function updateMun() {
  const c = instancias.get('mun')
  if (!c) return
  const rows = groupBy(store.docsFiltrados, nombreMunicipio, (r: any) => {
    let total = 0
    Object.keys(r).forEach(k => {
      const v = r[k]
      if (Array.isArray(v)) total += v.length
    })
    return total
  })
  const sorted = rows.sort((a, b) => b.value - a.value).slice(0, 10)
  if (!sorted.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: sorted.map(r => r.name).reverse(), axisLabel: { fontSize: 11, width: 100, overflow: 'truncate' } },
    series: [{
      type: 'bar',
      data: sorted.map(r => r.value).reverse(),
      barWidth: '62%',
      label: { show: true, position: 'right', fontSize: 11 },
      itemStyle: { color: '#7C3AED', borderRadius: [0, 4, 4, 0] }
    }]
  }, true)
}

function updateViviendas() {
  const c = instancias.get('viviendas')
  if (!c) return
  const { parcial, total } = viviendasMensuales()
  if (!parcial.some(v => v > 0) && !total.some(v => v > 0)) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: '3%', right: '4%', bottom: '4%', top: '12%', containLabel: true },
    xAxis: { type: 'category', data: MESES, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    series: [
      { name: 'Daño parcial', type: 'bar', stack: 'v', data: parcial, itemStyle: { color: '#22c55e' }, barMaxWidth: 28 },
      { name: 'Daño total', type: 'bar', stack: 'v', data: total, itemStyle: { color: '#DC2626' }, barMaxWidth: 28 }
    ]
  }, true)
}

function refreshLegacy() {
  updateEstado()
  updateEvento()
  updateDepto()
  updateTendencia()
  updateMun()
  updateViviendas()
}

function montarLegacy() {
  if (!echarts || !store.usandoFallback) return
  montajes.forEach(([key, getEl]) => {
    const el = getEl()
    if (el) getOrCreate(key, el)
  })
  refreshLegacy()
}

async function init() {
  await ensureEcharts()
  await nextTick()
  renderServidor()
  montarLegacy()
}

watch(() => store.graficasResumen, async () => {
  await nextTick()
  renderServidor()
})
watch(() => store.usandoFallback, async () => {
  await nextTick()
  if (store.usandoFallback) montarLegacy()
  else renderServidor()
})
watch(() => store.resumen, () => { if (store.usandoFallback) { updateEstado(); updateEvento() } }, { deep: true })
watch(() => store.docsFiltrados, () => { if (store.usandoFallback) refreshLegacy() }, { deep: true })

onMounted(init)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  instancias.forEach(c => c.dispose())
  instancias.clear()
  contenedores.clear()
  echarts = null
})
</script>

<style scoped>
.tab-resumen {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.resumen-aviso {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  align-self: flex-start;
  padding: 7px 14px;
  border-radius: var(--radius-md);
  background: #fffbeb;
  border: 1px solid #fde68a;
  color: #b45309;
  font-size: 12px;
  font-weight: 600;
}
.graf-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}
.resumen-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 20px;
}
.chart-card {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 20px 24px;
  position: relative;
}
.chart-card.full-width {
  grid-column: 1 / -1;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.chart-card h3 {
  font-size: 14px;
  font-weight: 600;
  color: var(--gray-700);
  margin: 0;
}
.dl-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid var(--gray-200);
  background: var(--bg-card);
  color: var(--gray-500);
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;
}
.dl-btn:hover {
  color: var(--primary);
  border-color: var(--primary);
}
.chart-container {
  height: 300px;
}
.chart-container-wide {
  height: 320px;
}
.chart-vacio {
  padding: 40px;
  text-align: center;
  color: var(--gray-500);
  font-size: 14px;
  background: var(--bg-card);
  border: 1px dashed var(--gray-200);
  border-radius: var(--radius-lg);
}
@media (max-width: 1100px) {
  .graf-grid,
  .resumen-row { grid-template-columns: 1fr; }
}
</style>
