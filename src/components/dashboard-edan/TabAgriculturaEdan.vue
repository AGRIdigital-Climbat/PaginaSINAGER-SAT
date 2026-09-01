<template>
  <div class="tab-agricultura">
    <div class="charts-grid">
      <div class="chart-card">
        <h3>Hectáreas Afectadas vs Perdidas por Cultivo</h3>
        <div ref="chartBarras" class="chart-container"></div>
        <div v-if="!store.agricultura.length && !store.isLoadingAgricultura" class="empty-chart">
          <p>Sin datos de agricultura disponibles</p>
        </div>
      </div>
      <div class="chart-card">
        <h3>Distribución por Grupo de Cultivo</h3>
        <div ref="chartDona" class="chart-container"></div>
      </div>
    </div>
    <div class="chart-card" v-if="store.agricultura.length">
      <h3>Detalle de Cultivos</h3>
      <div class="tabla-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Cultivo</th>
              <th>Grupo</th>
              <th class="num">Hectáreas Afectadas</th>
              <th class="num">Hectáreas Perdidas</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in store.agricultura" :key="i">
              <td>{{ row.cultivo }}</td>
              <td>{{ row.grupo }}</td>
              <td class="num">{{ row.hectareas_afectadas.toLocaleString('es-BO', { minimumFractionDigits: 1 }) }}</td>
              <td class="num loss">{{ row.hectareas_perdidas.toLocaleString('es-BO', { minimumFractionDigits: 1 }) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useDashboardEdanStore } from '../../stores/dashboardEdan'

const store = useDashboardEdanStore()
const chartBarras = ref<HTMLElement | null>(null)
const chartDona = ref<HTMLElement | null>(null)

let echartsInstances: any[] = []
let resizeObserver: ResizeObserver | null = null

const DONUT_COLORS = ['#16A34A', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#F97316', '#EC4899', '#6366F1', '#84CC16']

async function initCharts() {
  const echarts = await import('echarts/core')
  const { BarChart, PieChart } = await import('echarts/charts')
  const { GridComponent, TooltipComponent, LegendComponent, TitleComponent } = await import('echarts/components')
  const { CanvasRenderer } = await import('echarts/renderers')
  echarts.use([BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent, TitleComponent, CanvasRenderer])

  if (chartBarras.value) {
    const c = echarts.init(chartBarras.value)
    echartsInstances.push(c)
    updateBarras(c)
  }
  if (chartDona.value) {
    const c = echarts.init(chartDona.value)
    echartsInstances.push(c)
    updateDona(c)
  }

  resizeObserver = new ResizeObserver(() => echartsInstances.forEach(c => c.resize()))
  if (chartBarras.value) resizeObserver.observe(chartBarras.value)
  if (chartDona.value) resizeObserver.observe(chartDona.value)
}

function updateBarras(c: any) {
  const data = [...store.agricultura].sort((a, b) => b.hectareas_afectadas - a.hectareas_afectadas).slice(0, 15)
  if (!data.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    grid: { left: '3%', right: '8%', bottom: '12%', top: '3%', containLabel: true },
    xAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    yAxis: {
      type: 'category',
      data: data.map(r => r.cultivo).reverse(),
      axisLabel: { fontSize: 11, width: 120, overflow: 'truncate' }
    },
    series: [
      { name: 'Afectadas', type: 'bar', stack: 'total', data: data.map(r => r.hectareas_afectadas).reverse(), itemStyle: { color: '#F59E0B', borderRadius: [0, 0, 0, 0] }, barWidth: '60%' },
      { name: 'Perdidas', type: 'bar', stack: 'total', data: data.map(r => r.hectareas_perdidas).reverse(), itemStyle: { color: '#EF4444', borderRadius: [0, 4, 4, 0] }, barWidth: '60%' }
    ]
  }, true)
}

function updateDona(c: any) {
  const byGrupo = new Map<string, number>()
  store.agricultura.forEach(r => {
    byGrupo.set(r.grupo, (byGrupo.get(r.grupo) || 0) + r.hectareas_afectadas)
  })
  const data = [...byGrupo.entries()].sort((a, b) => b[1] - a[1])
  if (!data.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} ha ({d}%)' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    color: DONUT_COLORS,
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      center: ['50%', '42%'],
      itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 13, fontWeight: 'bold' } },
      data: data.map(([name, value]) => ({ name, value }))
    }]
  }, true)
}

function refresh() {
  if (echartsInstances[0]) updateBarras(echartsInstances[0])
  if (echartsInstances[1]) updateDona(echartsInstances[1])
}

watch(() => store.agricultura, () => refresh(), { deep: true })
onMounted(() => initCharts())
onBeforeUnmount(() => { resizeObserver?.disconnect(); echartsInstances.forEach(c => c.dispose()); echartsInstances = [] })
</script>

<style scoped>
.tab-agricultura {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.charts-grid {
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 20px;
}
.chart-card {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 24px;
  position: relative;
}
.chart-card h3 { font-size: 15px; font-weight: 600; color: var(--gray-700); margin: 0 0 16px 0; }
.chart-container { height: 380px; }
.empty-chart {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gray-400);
}
.tabla-scroll { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th { text-align: left; padding: 10px 12px; font-weight: 600; color: var(--gray-600); border-bottom: 2px solid var(--gray-200); }
.data-table td { padding: 10px 12px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); }
.data-table .num { text-align: right; font-variant-numeric: tabular-nums; }
.data-table .loss { color: #DC2626; font-weight: 500; }
.data-table tbody tr:hover { background: var(--gray-50); }
@media (max-width: 768px) { .charts-grid { grid-template-columns: 1fr; } }
</style>
