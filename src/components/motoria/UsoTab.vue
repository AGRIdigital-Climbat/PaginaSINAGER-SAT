<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { motoriaApi } from '../../api/motoria'
import AppIcon from './AppIcon.vue'

const cargando = ref(true)
const error = ref('')
const resumen = ref<any>(null)

const desde = ref('')
const hasta = ref('')

const resumenTotal = computed<any>(() => resumen.value?.resumen_total || null)
const porModelo = computed<any[]>(() => resumen.value?.por_modelo || [])
const porProveedor = computed<any[]>(() => resumen.value?.por_proveedor || [])

const COLORS = ['#3B82F6', '#16A34A', '#DC2626', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6', '#0EA5E9', '#F97316', '#64748B']

function fmt(n: number | undefined | null): string {
  return Number(n || 0).toLocaleString('es-BO')
}
function fmtTokens(n: number | undefined | null): string {
  const v = Number(n || 0)
  if (v >= 1_000_000) return (v / 1_000_000).toFixed(1) + 'M'
  if (v >= 1_000) return (v / 1_000).toFixed(1) + 'K'
  return v.toLocaleString('es-BO')
}
function num(n: number | undefined | null): number {
  return Number(n || 0)
}
function color(i: number): string {
  return COLORS[i % COLORS.length]
}
function truncate(s: string, max = 20): string {
  return s.length > max ? s.slice(0, max - 2) + '…' : s
}

const tarjetas = computed(() => {
  const t = resumenTotal.value || {}
  const total = num(t.llamadas)
  const ok = num(t.llamadas_exitosas)
  const fail = num(t.llamadas_sin_exito)
  const pct = total ? Math.round((ok / Math.max(1, total)) * 100) : 0
  return [
    { label: 'Llamadas totales', value: fmt(total), sub: `${pct}% exitosas`, icon: 'zap', color: '#3B82F6', bg: 'rgba(59,130,246,.1)' },
    { label: 'Llamadas exitosas', value: fmt(ok), sub: `${fmt(fail)} sin éxito`, icon: 'check', color: '#16A34A', bg: 'rgba(22,163,74,.1)' },
    { label: 'Llamadas fallidas', value: fmt(fail), sub: 'errores o timeout', icon: 'info', color: '#DC2626', bg: 'rgba(220,38,38,.1)' },
    { label: 'Tokens prompt', value: fmtTokens(t.tokens_prompt), sub: 'entrada total', icon: 'upload', color: '#8B5CF6', bg: 'rgba(139,92,246,.1)' },
    { label: 'Tokens completados', value: fmtTokens(t.tokens_completados), sub: 'respuesta total', icon: 'send', color: '#F59E0B', bg: 'rgba(245,158,11,.1)' },
    { label: 'Tokens totales', value: fmtTokens(t.tokens_total), sub: 'consumo general', icon: 'server', color: '#EC4899', bg: 'rgba(236,72,153,.1)' }
  ]
})

/* ── ECharts manual ── */
let echartsMod: any = null
const chartModeloEl = ref<HTMLElement | null>(null)
const chartProveedorEl = ref<HTMLElement | null>(null)
let chartModeloInstance: any = null
let chartProveedorInstance: any = null
let resizeObs: ResizeObserver | null = null

async function loadEcharts() {
  if (echartsMod) return echartsMod
  const echarts = await import('echarts/core')
  const { BarChart } = await import('echarts/charts')
  const { GridComponent, TooltipComponent, LegendComponent } = await import('echarts/components')
  const { CanvasRenderer } = await import('echarts/renderers')
  echarts.use([BarChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])
  echartsMod = echarts
  return echarts
}

function makeBarYAxis(name: string) {
  return {
    type: 'value' as const,
    name,
    nameTextStyle: { fontSize: 11, color: '#64748B' },
    axisLabel: { fontSize: 11, color: '#94A3B8', formatter: name === 'Tokens' ? (v: number) => fmtTokens(v) : undefined },
    splitLine: { lineStyle: { color: '#F1F5F9', type: 'dashed' as const } },
    axisLine: { show: false },
    axisTick: { show: false }
  }
}

function makeBarXAxis(labels: string[], rotate: boolean) {
  return {
    type: 'category' as const,
    data: labels,
    axisLabel: { fontSize: 11, color: '#64748B', interval: 0, rotate: rotate ? 25 : 0 },
    axisTick: { show: false },
    axisLine: { lineStyle: { color: '#E2E8F0' } }
  }
}

function optionModelo() {
  const m = porModelo.value
  return {
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(15,23,42,.92)', borderWidth: 0, textStyle: { color: '#F1F5F9', fontSize: 12 } },
    legend: { bottom: 0, textStyle: { fontSize: 12, color: '#64748B' } },
    grid: { left: 10, right: 10, top: 30, bottom: 46, containLabel: true },
    xAxis: makeBarXAxis(m.map((x: any) => truncate(String(x.modelo || 'Sin modelo'))), m.length > 4),
    yAxis: [makeBarYAxis('Llamadas'), makeBarYAxis('Tokens')],
    series: [
      { name: 'Llamadas', type: 'bar', yAxisIndex: 0, data: m.map((x: any) => num(x.llamadas)), barMaxWidth: 32, itemStyle: { color: '#3B82F6', borderRadius: [4, 4, 0, 0] }, label: { show: m.length <= 8, position: 'top' as const, fontSize: 10, color: '#64748B' } },
      { name: 'Tokens totales', type: 'bar', yAxisIndex: 1, data: m.map((x: any) => num(x.tokens_total)), barMaxWidth: 32, itemStyle: { color: '#16A34A', borderRadius: [4, 4, 0, 0] }, label: { show: m.length <= 8, position: 'top' as const, fontSize: 10, color: '#64748B', formatter: (p: any) => fmtTokens(p.value) } }
    ]
  }
}

function optionProveedor() {
  const p = porProveedor.value
  return {
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(15,23,42,.92)', borderWidth: 0, textStyle: { color: '#F1F5F9', fontSize: 12 } },
    legend: { bottom: 0, textStyle: { fontSize: 12, color: '#64748B' } },
    grid: { left: 10, right: 10, top: 30, bottom: 46, containLabel: true },
    xAxis: makeBarXAxis(p.map((x: any) => truncate(String(x.proveedor || 'Sin proveedor'), 16)), p.length > 4),
    yAxis: [makeBarYAxis('Llamadas'), makeBarYAxis('Tokens')],
    series: [
      { name: 'Llamadas', type: 'bar', yAxisIndex: 0, data: p.map((x: any) => num(x.llamadas)), barMaxWidth: 32, itemStyle: { color: '#3B82F6', borderRadius: [4, 4, 0, 0] }, label: { show: p.length <= 8, position: 'top' as const, fontSize: 10, color: '#64748B' } },
      { name: 'Tokens totales', type: 'bar', yAxisIndex: 1, data: p.map((x: any) => num(x.tokens_total)), barMaxWidth: 32, itemStyle: { color: '#16A34A', borderRadius: [4, 4, 0, 0] }, label: { show: p.length <= 8, position: 'top' as const, fontSize: 10, color: '#64748B', formatter: (p: any) => fmtTokens(p.value) } }
    ]
  }
}

async function initCharts() {
  const echarts = await loadEcharts()

  if (chartModeloEl.value && porModelo.value.length) {
    if (chartModeloInstance) chartModeloInstance.dispose()
    chartModeloInstance = echarts.init(chartModeloEl.value)
    chartModeloInstance.setOption(optionModelo())
  }

  if (chartProveedorEl.value && porProveedor.value.length) {
    if (chartProveedorInstance) chartProveedorInstance.dispose()
    chartProveedorInstance = echarts.init(chartProveedorEl.value)
    chartProveedorInstance.setOption(optionProveedor())
  }

  if (!resizeObs) {
    resizeObs = new ResizeObserver(() => {
      chartModeloInstance?.resize()
      chartProveedorInstance?.resize()
    })
  }
  if (chartModeloEl.value) resizeObs.observe(chartModeloEl.value)
  if (chartProveedorEl.value) resizeObs.observe(chartProveedorEl.value)
}

function updateCharts() {
  if (chartModeloInstance && porModelo.value.length) {
    chartModeloInstance.setOption(optionModelo(), { notMerge: true })
  }
  if (chartProveedorInstance && porProveedor.value.length) {
    chartProveedorInstance.setOption(optionProveedor(), { notMerge: true })
  }
}

onBeforeUnmount(() => {
  resizeObs?.disconnect()
  chartModeloInstance?.dispose()
  chartProveedorInstance?.dispose()
})

watch([porModelo, porProveedor], async () => {
  await nextTick()
  if (chartModeloInstance || chartProveedorInstance) {
    updateCharts()
  } else {
    await initCharts()
  }
}, { deep: true })

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const r = await motoriaApi.usoResumen(desde.value || undefined, hasta.value || undefined)
    const d = await r.json().catch(() => null)
    if (!r.ok) {
      error.value = (r.status === 401 || r.status === 403)
        ? 'Sesión inválida o sin permisos. Vuelva a iniciar sesión.'
        : (d?.detail || d?.mensaje || 'Error al consultar el resumen de uso')
      return
    }
    resumen.value = d
    if (!d?.resumen_total && !Array.isArray(d?.por_modelo)) {
      error.value = 'El servidor devolvió una estructura inesperada.'
      return
    }
    cargando.value = false
    await nextTick()
    await nextTick()
    await initCharts()
  } catch (e: any) {
    error.value = 'Error de conexión: ' + (e?.message || '')
  } finally {
    cargando.value = false
  }
}

watch([desde, hasta], () => cargar())
onMounted(() => cargar())
</script>

<template>
  <div class="mi-pane-tab">
    <header class="mi-header">
      <div class="mi-header-left">
        <h2>Métricas de uso</h2>
        <div class="mi-sub">Llamadas y tokens del Motor IA · resumen general, por modelo y por proveedor</div>
      </div>
      <div class="mi-header-right" v-if="!cargando">
        <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="cargar">
          <AppIcon name="refresh" :size="16" />
          Actualizar
        </button>
      </div>
    </header>

    <div class="mi-filtros-card">
      <div class="mi-filtros-row">
        <div class="mi-filtro-group">
          <label>Desde</label>
          <input v-model="desde" type="date" class="mi-field-input" />
        </div>
        <div class="mi-filtro-group">
          <label>Hasta</label>
          <input v-model="hasta" type="date" class="mi-field-input" />
        </div>
        <div class="mi-filtros-actions">
          <button class="mi-btn mi-btn-ghost mi-btn-sm" :disabled="!desde && !hasta" @click="desde = ''; hasta = ''">Limpiar</button>
        </div>
      </div>
    </div>

    <div v-if="error" class="mi-alert mi-alert--error">{{ error }}</div>

    <div v-if="cargando && !resumen" class="mi-skeleton" style="height:220px;border-radius:var(--radius-md)"></div>

    <template v-if="!cargando && resumen">
      <div v-if="!resumenTotal && !porModelo.length" class="mi-empty" style="padding:36px;text-align:center">
        Sin datos de uso del Motor IA.
      </div>

      <template v-else>
        <div class="uso-kpis">
          <div v-for="t in tarjetas" :key="t.label" class="uso-kpi" :style="{ '--accent': t.color, '--accent-bg': t.bg }">
            <div class="uso-kpi-icon"><AppIcon :name="t.icon" :size="16" /></div>
            <div class="uso-kpi-text">
              <div class="uso-kpi-value">{{ t.value }}</div>
              <div class="uso-kpi-label">{{ t.label }}</div>
            </div>
          </div>
        </div>

        <div class="uso-charts-row">
          <div class="mi-card uso-chart-wrap">
            <div class="mi-card-head">
              <h3>Uso por modelo</h3>
              <span class="mi-chip">{{ porModelo.length }} modelo(s)</span>
            </div>
            <div v-if="!porModelo.length" class="mi-empty" style="padding:24px;text-align:center">Sin datos por modelo.</div>
            <div v-else ref="chartModeloEl" class="uso-chart"></div>
          </div>

          <div class="mi-card uso-chart-wrap">
            <div class="mi-card-head">
              <h3>Uso por proveedor</h3>
              <span class="mi-chip">{{ porProveedor.length }} proveedor(es)</span>
            </div>
            <div v-if="!porProveedor.length" class="mi-empty" style="padding:24px;text-align:center">Sin datos por proveedor.</div>
            <div v-else ref="chartProveedorEl" class="uso-chart"></div>
          </div>
        </div>

        <div class="mi-card uso-provs">
          <div class="mi-card-head"><h3>Detalle por proveedor</h3></div>
          <div v-if="!porProveedor.length" class="mi-empty" style="padding:24px;text-align:center">Sin datos por proveedor.</div>
          <div v-else class="mi-table-wrap">
            <table class="mi-table">
              <thead>
                <tr>
                  <th>Proveedor</th>
                  <th>Modelo</th>
                  <th class="num">Llamadas</th>
                  <th class="num">Exitosas</th>
                  <th class="num">Fallidas</th>
                  <th class="num">Prompt</th>
                  <th class="num">Completados</th>
                  <th class="num">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(p, i) in porProveedor" :key="p.proveedor + '-' + i">
                  <td><span class="uso-dot" :style="{ background: color(i) }"></span>{{ p.proveedor }}</td>
                  <td class="modelo-cell">{{ p.modelo || '—' }}</td>
                  <td class="num">{{ fmt(p.llamadas) }}</td>
                  <td class="num exito">{{ fmt(p.llamadas_exitosas) }}</td>
                  <td class="num fallo">{{ fmt(p.llamadas_sin_exito) }}</td>
                  <td class="num">{{ fmtTokens(p.tokens_prompt) }}</td>
                  <td class="num">{{ fmtTokens(p.tokens_completados) }}</td>
                  <td class="num bold">{{ fmtTokens(p.tokens_total) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.mi-card { background: #fff; border: 1px solid var(--gray-200); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); }
.mi-card-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; border-bottom: 1px solid var(--gray-100); }
.mi-card-head h3 { font-size: 14px; font-weight: 700; color: var(--gray-800); }
.mi-chip { font-size: 11px; font-weight: 600; color: var(--gray-500); background: var(--gray-100); padding: 3px 10px; border-radius: 20px; }

.uso-kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px; }
.uso-kpi { background: #fff; border: 1px solid var(--gray-200); border-radius: var(--radius-md); padding: 10px 14px; display: flex; align-items: center; gap: 10px; box-shadow: var(--shadow-sm); border-left: 3px solid var(--accent); }
.uso-kpi-icon { width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; background: var(--accent-bg); color: var(--accent); flex-shrink: 0; }
.uso-kpi-text { min-width: 0; }
.uso-kpi-value { font-size: 17px; font-weight: 800; line-height: 1.2; color: var(--gray-900); font-variant-numeric: tabular-nums; }
.uso-kpi-label { font-size: 11px; font-weight: 500; color: var(--gray-500); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 1024px) { .uso-kpis { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 560px) { .uso-kpis { grid-template-columns: 1fr; } }

.uso-charts-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
@media (max-width: 900px) { .uso-charts-row { grid-template-columns: 1fr; } }
.uso-chart-wrap { padding: 0; }
.uso-chart { width: 100%; height: 340px; padding: 16px; }

.uso-provs { padding: 0; margin-bottom: 16px; }
.uso-dot { display: inline-block; width: 10px; height: 10px; border-radius: 999px; margin-right: 8px; vertical-align: middle; }
.modelo-cell { max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.num { text-align: right; font-variant-numeric: tabular-nums; }
.exito { color: #16A34A; }
.fallo { color: #DC2626; }
.bold { font-weight: 700; color: var(--gray-900); }
</style>
