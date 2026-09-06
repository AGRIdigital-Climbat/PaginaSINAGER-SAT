<template>
  <div class="tab-resumen">
    <div class="resumen-grid">
      <div class="chart-card">
        <h3>Distribución por Estado</h3>
        <div ref="chartEstado" class="chart-container"></div>
        <div v-if="!store.resumen" class="chart-loading">
          <div class="loading-spinner"></div>
        </div>
      </div>
      <div class="chart-card">
        <h3>EDANs por Tipo de Evento</h3>
        <div ref="chartEvento" class="chart-container"></div>
        <div v-if="!store.resumen" class="chart-loading">
          <div class="loading-spinner"></div>
        </div>
      </div>
    </div>
    <div class="chart-card full-width">
      <h3>Tendencia Mensual de Eventos</h3>
      <div ref="chartTendencia" class="chart-container-wide"></div>
      <div v-if="!store.resumen" class="chart-loading">
        <div class="loading-spinner"></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useDashboardEdanStore } from '../../stores/dashboardEdan'

const store = useDashboardEdanStore()

const chartEstado = ref<HTMLElement | null>(null)
const chartEvento = ref<HTMLElement | null>(null)
const chartTendencia = ref<HTMLElement | null>(null)

let echartsInstances: any[] = []
let resizeObserver: ResizeObserver | null = null

async function initCharts() {
  const echarts = await import('echarts/core')
  const { PieChart, BarChart, LineChart } = await import('echarts/charts')
  const { GridComponent, TooltipComponent, LegendComponent, TitleComponent } = await import('echarts/components')
  const { CanvasRenderer } = await import('echarts/renderers')

  echarts.use([PieChart, BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, TitleComponent, CanvasRenderer])

  if (chartEstado.value) {
    const c = echarts.init(chartEstado.value)
    echartsInstances.push(c)
    updateEstadoChart(c)
  }
  if (chartEvento.value) {
    const c = echarts.init(chartEvento.value)
    echartsInstances.push(c)
    updateEventoChart(c)
  }
  if (chartTendencia.value) {
    const c = echarts.init(chartTendencia.value)
    echartsInstances.push(c)
    updateTendenciaChart(c)
  }

  resizeObserver = new ResizeObserver(() => {
    echartsInstances.forEach(c => c.resize())
  })
  if (chartEstado.value) resizeObserver.observe(chartEstado.value)
  if (chartEvento.value) resizeObserver.observe(chartEvento.value)
  if (chartTendencia.value) resizeObserver.observe(chartTendencia.value)
}

const COLORS = ['#94A3B8', '#3B82F6', '#16A34A', '#DC2626', '#0F172A']

function updateEstadoChart(c: any) {
  if (!store.resumen?.por_estado?.length) {
    c.clear()
    return
  }
  c.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    color: COLORS,
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      data: store.resumen.por_estado.map((e, i) => ({
        name: e.estado,
        value: e.cantidad,
        itemStyle: { color: COLORS[i % COLORS.length] }
      }))
    }]
  }, true)
}

function updateEventoChart(c: any) {
  if (!store.resumen?.por_tipo_evento?.length) {
    c.clear()
    return
  }
  const sorted = [...store.resumen.por_tipo_evento].sort((a, b) => b.cantidad - a.cantidad).slice(0, 10)
  c.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    yAxis: {
      type: 'category',
      data: sorted.map(e => e.tipo_evento).reverse(),
      axisLabel: { fontSize: 11, width: 120, overflow: 'truncate' }
    },
    series: [{
      type: 'bar',
      data: sorted.map(e => e.cantidad).reverse(),
      barWidth: '60%',
      itemStyle: { color: '#3B82F6', borderRadius: [0, 4, 4, 0] },
      label: { show: true, position: 'right', fontSize: 11 }
    }]
  }, true)
}

function updateTendenciaChart(c: any) {
  if (!store.resumen) {
    c.clear()
    return
  }
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
  const now = new Date()
  const currentYear = now.getFullYear()
  const data = new Array(12).fill(0)

  store.geografico.forEach((r: any) => {
    if (r.fecha_evento) {
      const d = new Date(r.fecha_evento)
      if (d.getFullYear() === currentYear) data[d.getMonth()] += r.total_edans || 1
    }
  })

  c.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
    xAxis: { type: 'category', data: months, boundaryGap: false, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    series: [{
      type: 'line',
      data: data,
      smooth: true,
      areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(59,130,246,0.3)' }, { offset: 1, color: 'rgba(59,130,246,0.02)' }] } },
      lineStyle: { color: '#3B82F6', width: 3 },
      itemStyle: { color: '#3B82F6' },
      symbol: 'circle',
      symbolSize: 8
    }]
  }, true)
}

function refreshCharts() {
  if (echartsInstances[0]) updateEstadoChart(echartsInstances[0])
  if (echartsInstances[1]) updateEventoChart(echartsInstances[1])
  if (echartsInstances[2]) updateTendenciaChart(echartsInstances[2])
}

watch(() => store.resumen, () => { refreshCharts() }, { deep: true })
watch(() => store.geografico, () => { if (echartsInstances[2]) updateTendenciaChart(echartsInstances[2]) }, { deep: true })

onMounted(() => { initCharts() })

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  echartsInstances.forEach(c => c.dispose())
  echartsInstances = []
})
</script>

<style scoped>
.tab-resumen {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.resumen-grid {
  display: grid;
  grid-template-columns: 1fr 1.5fr;
  gap: 20px;
}
.chart-card {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 24px;
  position: relative;
}
.chart-card h3 {
  font-size: 15px;
  font-weight: 600;
  color: var(--gray-700);
  margin: 0 0 16px 0;
}
.chart-container {
  height: 320px;
}
.chart-container-wide {
  height: 280px;
}
.chart-loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255,255,255,0.8);
  border-radius: var(--radius-lg);
}
@media (max-width: 768px) {
  .resumen-grid { grid-template-columns: 1fr; }
}
</style>
