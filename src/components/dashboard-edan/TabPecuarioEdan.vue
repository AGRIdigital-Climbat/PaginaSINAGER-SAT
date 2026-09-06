<template>
  <div class="tab-pecuario">
    <div class="charts-grid">
      <div class="chart-card">
        <h3>Animales Afectados vs Muertos por Especie</h3>
        <div ref="chartBarras" class="chart-container"></div>
        <div v-if="!store.pecuario.length && !store.isLoadingPecuario" class="empty-chart">
          <p>Sin datos pecuarios disponibles</p>
        </div>
      </div>
      <div class="chart-card">
        <h3>Distribución por Grupo Pecuario</h3>
        <div ref="chartDona" class="chart-container"></div>
      </div>
    </div>
    <div class="chart-card" v-if="store.pecuario.length">
      <h3>Detalle de Especies</h3>
      <div class="tabla-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>Especie</th>
              <th>Grupo</th>
              <th class="num">Animales Afectados</th>
              <th class="num">Animales Muertos</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in store.pecuario" :key="i">
              <td>{{ row.especie }}</td>
              <td>{{ row.grupo }}</td>
              <td class="num">{{ row.animales_afectados.toLocaleString('es-BO') }}</td>
              <td class="num loss">{{ row.animales_muertos.toLocaleString('es-BO') }}</td>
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

const DONUT_COLORS = ['#0EA5E9', '#F59E0B', '#10B981', '#8B5CF6', '#EF4444', '#F97316', '#EC4899', '#6366F1']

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
  const data = [...store.pecuario].sort((a, b) => b.animales_afectados - a.animales_afectados)
  if (!data.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    grid: { left: '3%', right: '8%', bottom: '12%', top: '3%', containLabel: true },
    xAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    yAxis: {
      type: 'category',
      data: data.map(r => r.especie).reverse(),
      axisLabel: { fontSize: 11, width: 120, overflow: 'truncate' }
    },
    series: [
      { name: 'Afectados', type: 'bar', data: data.map(r => r.animales_afectados).reverse(), itemStyle: { color: '#F59E0B' }, barWidth: '50%' },
      { name: 'Muertos', type: 'bar', data: data.map(r => r.animales_muertos).reverse(), itemStyle: { color: '#EF4444' }, barWidth: '50%' }
    ]
  }, true)
}

function updateDona(c: any) {
  const byGrupo = new Map<string, number>()
  store.pecuario.forEach(r => {
    byGrupo.set(r.grupo, (byGrupo.get(r.grupo) || 0) + r.animales_afectados)
  })
  const data = [...byGrupo.entries()].sort((a, b) => b[1] - a[1])
  if (!data.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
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

watch(() => store.pecuario, () => refresh(), { deep: true })
onMounted(() => initCharts())
onBeforeUnmount(() => { resizeObserver?.disconnect(); echartsInstances.forEach(c => c.dispose()); echartsInstances = [] })
</script>

<style scoped>
.tab-pecuario {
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
