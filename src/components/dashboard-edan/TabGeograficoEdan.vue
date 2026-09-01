<template>
  <div class="tab-geografico">
    <div class="chart-card">
      <h3>Top 10 Municipios por Población Afectada</h3>
      <div ref="chartTreemap" class="chart-container"></div>
      <div v-if="!store.geografico.length" class="chart-loading">
        <div class="loading-spinner"></div>
      </div>
    </div>
    <div class="chart-card">
      <h3>Distribución por Departamento</h3>
      <div ref="chartBarDepto" class="chart-container"></div>
    </div>
    <div class="tabla-card">
      <h3>Detalle por Jurisdicción</h3>
      <div class="tabla-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th @click="sortTable('departamento')">Departamento {{ sortKey === 'departamento' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th @click="sortTable('provincia')">Provincia {{ sortKey === 'provincia' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th @click="sortTable('municipio')">Municipio {{ sortKey === 'municipio' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th class="num" @click="sortTable('total_edans')">EDANs {{ sortKey === 'total_edans' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th class="num" @click="sortTable('total_localidades')">Localidades {{ sortKey === 'total_localidades' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th class="num" @click="sortTable('total_poblacion_afectada')">Población {{ sortKey === 'total_poblacion_afectada' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in sortedData" :key="row.id_municipio">
              <td>{{ row.departamento }}</td>
              <td>{{ row.provincia }}</td>
              <td>{{ row.municipio }}</td>
              <td class="num">{{ row.total_edans }}</td>
              <td class="num">{{ row.total_localidades }}</td>
              <td class="num">{{ row.total_poblacion_afectada.toLocaleString('es-BO') }}</td>
            </tr>
            <tr v-if="!sortedData.length">
              <td colspan="6" class="empty-row">Sin datos geográficos</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useDashboardEdanStore } from '../../stores/dashboardEdan'

const store = useDashboardEdanStore()
const chartTreemap = ref<HTMLElement | null>(null)
const chartBarDepto = ref<HTMLElement | null>(null)

let echartsInstances: any[] = []
let resizeObserver: ResizeObserver | null = null

const sortKey = ref<string>('total_edans')
const sortDir = ref<-1 | 1>(-1)

function sortTable(key: string) {
  if (sortKey.value === key) { sortDir.value *= -1 as any }
  else { sortKey.value = key; sortDir.value = 1 }
}

const sortedData = computed(() => {
  return [...store.geografico].sort((a: any, b: any) => {
    const va = a[sortKey.value] ?? ''
    const vb = b[sortKey.value] ?? ''
    if (typeof va === 'number') return (va - vb) * sortDir.value
    return String(va).localeCompare(String(vb), 'es') * sortDir.value
  })
})

async function initCharts() {
  const echarts = await import('echarts/core')
  const { BarChart } = await import('echarts/charts')
  const { GridComponent, TooltipComponent, TitleComponent } = await import('echarts/components')
  const { CanvasRenderer } = await import('echarts/renderers')
  echarts.use([BarChart, GridComponent, TooltipComponent, TitleComponent, CanvasRenderer])

  if (chartTreemap.value) {
    const c = echarts.init(chartTreemap.value)
    echartsInstances.push(c)
    updateTreemap(c)
  }
  if (chartBarDepto.value) {
    const c = echarts.init(chartBarDepto.value)
    echartsInstances.push(c)
    updateBarDepto(c)
  }

  resizeObserver = new ResizeObserver(() => echartsInstances.forEach(c => c.resize()))
  if (chartTreemap.value) resizeObserver.observe(chartTreemap.value)
  if (chartBarDepto.value) resizeObserver.observe(chartBarDepto.value)
}

function updateTreemap(c: any) {
  const sorted = [...store.geografico].sort((a, b) => b.total_poblacion_afectada - a.total_poblacion_afectada).slice(0, 10)
  if (!sorted.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    yAxis: {
      type: 'category',
      data: sorted.map(r => r.municipio).reverse(),
      axisLabel: { fontSize: 11, width: 140, overflow: 'truncate' }
    },
    series: [{
      type: 'bar',
      data: sorted.map(r => r.total_poblacion_afectada).reverse(),
      barWidth: '60%',
      itemStyle: {
        borderRadius: [0, 4, 4, 0],
        color: { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#3B82F6' }, { offset: 1, color: '#60A5FA' }] }
      },
      label: { show: true, position: 'right', fontSize: 11, formatter: '{c}' }
    }]
  }, true)
}

function updateBarDepto(c: any) {
  const byDepto = new Map<string, number>()
  store.geografico.forEach(r => {
    byDepto.set(r.departamento, (byDepto.get(r.departamento) || 0) + r.total_edans)
  })
  const sorted = [...byDepto.entries()].sort((a, b) => b[1] - a[1])
  if (!sorted.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    yAxis: {
      type: 'category',
      data: sorted.map(([d]) => d).reverse(),
      axisLabel: { fontSize: 11 }
    },
    series: [{
      type: 'bar',
      data: sorted.map(([, v]) => v).reverse(),
      barWidth: '60%',
      itemStyle: { color: '#1A365D', borderRadius: [0, 4, 4, 0] },
      label: { show: true, position: 'right', fontSize: 11 }
    }]
  }, true)
}

function refresh() {
  if (echartsInstances[0]) updateTreemap(echartsInstances[0])
  if (echartsInstances[1]) updateBarDepto(echartsInstances[1])
}

watch(() => store.geografico, () => refresh(), { deep: true })
onMounted(() => initCharts())
onBeforeUnmount(() => { resizeObserver?.disconnect(); echartsInstances.forEach(c => c.dispose()); echartsInstances = [] })
</script>

<style scoped>
.tab-geografico {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.chart-card, .tabla-card {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 24px;
}
.chart-card h3, .tabla-card h3 {
  font-size: 15px;
  font-weight: 600;
  color: var(--gray-700);
  margin: 0 0 16px 0;
}
.chart-container { height: 360px; }
.chart-loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tabla-scroll { overflow-x: auto; }
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th {
  text-align: left;
  padding: 10px 12px;
  font-weight: 600;
  color: var(--gray-600);
  border-bottom: 2px solid var(--gray-200);
  cursor: pointer;
  white-space: nowrap;
  user-select: none;
}
.data-table th:hover { color: var(--primary); }
.data-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--gray-100);
  color: var(--gray-700);
}
.data-table .num { text-align: right; font-variant-numeric: tabular-nums; }
.data-table tbody tr:hover { background: var(--gray-50); }
.empty-row { text-align: center; color: var(--gray-400); padding: 32px !important; }
</style>
