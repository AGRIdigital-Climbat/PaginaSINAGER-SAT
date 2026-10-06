<template>
  <div class="sinb-pred-resumen">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Pronóstico</h1>
        <p class="sinb-page-sub">Resumen de las 4 salidas de pronóstico — avisos (horas, máx. 3 días), corto plazo (días a semanas), largo plazo (meses o temporadas) y digitales (§1.3) — alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Actualizando…</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="cargando" @click="cargar">Actualizar</button>
      </div>
    </div>

    <!-- Filtros tipo A (decisión 28): geo + fechas -->
    <SinbFiltrosGeo @cambio="onGeoChange">
      <template #extra>
        <div class="filtro-group">
          <label>Desde</label>
          <input type="date" class="input" v-model="desde" @change="cargar" />
        </div>
        <div class="filtro-group">
          <label>Hasta</label>
          <input type="date" class="input" v-model="hasta" @change="cargar" />
        </div>
      </template>
    </SinbFiltrosGeo>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar el resumen</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargar">Reintentar</button>
    </div>

    <!-- KPIs -->
    <div class="sinb-kpi-grid">
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div>
        <div><div class="sinb-kpi-value">{{ n(avisos.length) }}</div><div class="sinb-kpi-label">Avisos (hasta 3 días)</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l-1-8z"/></svg></div>
        <div><div class="sinb-kpi-value">{{ n(temporales.length) }}</div><div class="sinb-kpi-label">Corto plazo (días–semanas)</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
        <div><div class="sinb-kpi-value">{{ n(estacionales.length) }}</div><div class="sinb-kpi-label">Largo plazo (meses–temporada)</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg></div>
        <div><div class="sinb-kpi-value">{{ n(digitales.length) }}</div><div class="sinb-kpi-label">Digitales (Open-Meteo)</div></div>
      </div>
    </div>

    <!-- Gráfica interactiva (§1.8) + fichas recientes -->
    <div class="panel-grid" style="margin-top:18px">
      <div class="sinb-chart-card">
        <div class="sinb-chart-head">
          <span class="sinb-chart-title">Cobertura por salida (totales del corte)</span>
          <SinbChartTools :chart="chartCobertura?.chart.value" :filas="filasCobertura" nombre="pronosticos-cobertura" />
        </div>
        <div ref="chartEl" class="sinb-chart"></div>
      </div>

      <div class="sinb-chart-card">
        <div class="sinb-chart-head">
          <span class="sinb-chart-title">Últimos pronósticos emitidos</span>
          <span class="sinb-badge sinb-badge-outline">Recientes</span>
        </div>
        <div class="sinb-fichas">
          <div v-for="f in fichas" :key="f.tipo + String(f.id)" class="sinb-ficha" @click="router.push(f.to)">
            <span class="sinb-badge" :class="f.clase">{{ f.tipo }}</span>
            <div class="sinb-ficha-txt">
              <strong>{{ f.titulo }}</strong>
              <span>{{ f.sub }}</span>
            </div>
            <span class="sinb-ficha-fecha">{{ f.fecha }}</span>
          </div>
          <p v-if="!fichas.length && !cargando" class="sinb-page-sub" style="text-align:center;padding:22px 0">Sin pronósticos recientes para este corte.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbChartTools from '../../components/common/SinbChartTools.vue'
import { useChartEcharts } from '../../../composables/useChartEcharts'
import { listarEstacionales, listarTemporales, listarDigitales } from '../../api/pronosticos'
import { listarAvisos } from '../../api/avisos'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo } from '../../utils/roles'

/* ═══ C3 — Resumen de pronóstico (§1.5): KPIs + gráfica de cobertura
   + fichas de las 4 salidas. Filtros tipo A (geo + fechas). ═══ */

const router = useRouter()
const auth = useSinbAuthStore()

const cargando = ref(false)
const error = ref('')
const desde = ref('')
const hasta = ref('')
const geoParams = ref<Record<string, any>>({})

const avisos = ref<any[]>([])
const temporales = ref<any[]>([])
const estacionales = ref<any[]>([])
const digitales = ref<any[]>([])

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

function n(v: number) { return new Intl.NumberFormat('es-BO').format(v ?? 0) }
function fechaCorta(v: any) {
  if (!v) return '—'
  try { return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short' }) } catch { return String(v) }
}

const fichas = computed(() => {
  const out: any[] = []
  for (const a of avisos.value.slice(0, 3)) {
    out.push({
      tipo: 'Aviso', clase: 'sinb-badge-alto',
      id: a.id_aviso ?? a.id,
      titulo: String(a.mensaje ?? 'Aviso en horas').slice(0, 64),
      sub: a.nombre_comunidad ?? a.codigo_comunidad ?? '',
      fecha: fechaCorta(a.creado_en ?? a.fecha_registro ?? a.fecha_emision),
      to: `/sinb/pronostico/avisos/${a.id_aviso ?? a.id}`
    })
  }
  for (const t of temporales.value.slice(0, 3)) {
    out.push({
      tipo: 'Corto plazo', clase: 'sinb-badge-medio',
      id: t.id_pt ?? t.id,
      titulo: `${t.texto_observador ?? 'Pronóstico'} · ${t.confianza ? 'confianza ' + t.confianza.toLowerCase() : 'sin confianza'}`,
      sub: t.nombre_categoria ?? t.categoria_pronostico ?? t.id_categoria ?? '',
      fecha: fechaCorta(t.fecha_emision),
      to: `/sinb/pronostico/temporales/${t.id_pt ?? t.id}`
    })
  }
  for (const e of estacionales.value.slice(0, 3)) {
    out.push({
      tipo: 'Largo plazo', clase: 'sinb-badge-verde',
      id: e.id_pe ?? e.id,
      titulo: `Periodo ${fechaCorta(e.periodo_inicio)} → ${fechaCorta(e.periodo_fin)}`,
      sub: e.pronosticos?.[0]?.categoria_nombre ?? e.categoria_nombre ?? '',
      fecha: fechaCorta(e.fecha_emision),
      to: `/sinb/pronostico/estacionales/${e.id_pe ?? e.id}`
    })
  }
  for (const d of digitales.value.slice(0, 2)) {
    out.push({
      tipo: 'Digital', clase: 'sinb-badge-outline',
      id: d.id ?? Math.random(),
      titulo: `${d.nombre_municipio ?? d.municipio ?? 'Municipio'} · ${fechaCorta(d.fecha ?? d.fecha_dia)}`,
      sub: 'Open-Meteo (sin confianza)',
      fecha: fechaCorta(d.fecha ?? d.fecha_dia),
      to: '/sinb/pronostico/digitales'
    })
  }
  return out.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).slice(0, 8)
})

/* ─── Gráfica de cobertura ─── */
const chartEl = ref<HTMLElement | null>(null)
const serieCobertura = ref({ digitales: 0, avisos: 0, temporales: 0, estacionales: 0 })

function opcionCobertura() {
  const s = serieCobertura.value
  return {
    color: ['#16A34A', '#DC2626', '#D97706', '#15803D'],
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    grid: { left: 50, right: 16, top: 24, bottom: 56 },
    xAxis: { type: 'category', data: ['Avisos', 'Corto plazo', 'Largo plazo', 'Digitales'], axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#EEF2F0' } } },
    series: [{ type: 'bar', barMaxWidth: 46, data: [s.avisos, s.temporales, s.estacionales, s.digitales], itemStyle: { borderRadius: [6, 6, 0, 0] } }]
  }
}
const chartCobertura = useChartEcharts(chartEl, opcionCobertura)
const filasCobertura = computed(() => [
  ['Salida', 'Total'],
  ['Avisos (hasta 3 días)', serieCobertura.value.avisos],
  ['Corto plazo (días–semanas)', serieCobertura.value.temporales],
  ['Largo plazo (meses–temporada)', serieCobertura.value.estacionales],
  ['Digitales', serieCobertura.value.digitales]
])

/* ─── Carga ─── */
async function cargar() {
  cargando.value = true
  error.value = ''
  const g = { ...geoParams.value }
  const fechas: Record<string, string> = {}
  if (desde.value) fechas.fecha_emision_desde = desde.value
  if (hasta.value) fechas.fecha_emision_hasta = hasta.value
  const rs = await Promise.allSettled([
    listarAvisos({ ...g, limit: 3 }),
    listarTemporales({ ...fechas, limit: 3 }),
    listarEstacionales({ ...fechas, limit: 3 }),
    listarDigitales({ ...g, limit: 3 })
  ])
  const fallos: string[] = []
  rs.forEach((r) => { if (r.status === 'rejected') fallos.push(mensajeError(r.reason)) })
  avisos.value = rs[0].status === 'fulfilled' ? rs[0].value.items : []
  temporales.value = rs[1].status === 'fulfilled' ? rs[1].value.items : []
  estacionales.value = rs[2].status === 'fulfilled' ? rs[2].value.items : []
  digitales.value = rs[3].status === 'fulfilled' ? rs[3].value.items : []

  // Totales (limit 3 → usamos total de la envolvente cuando existe)
  serieCobertura.value = {
    avisos: rs[0].status === 'fulfilled' ? rs[0].value.total : 0,
    temporales: rs[1].status === 'fulfilled' ? rs[1].value.total : 0,
    estacionales: rs[2].status === 'fulfilled' ? rs[2].value.total : 0,
    digitales: rs[3].status === 'fulfilled' ? rs[3].value.total : 0
  }
  if (fallos.length === rs.length && fallos.length) error.value = fallos[0]
  chartCobertura.updateOption()
  cargando.value = false
}

function onGeoChange(params: Record<string, any>) {
  geoParams.value = params
  cargar()
}

watch(serieCobertura, () => chartCobertura.updateOption())

onMounted(() => {
  auth.asegurarCargado()
  cargar()
  nextTick(() => chartCobertura.updateOption())
})
</script>

<style scoped>
.panel-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 18px; align-items: start; }
.sinb-fichas { display: flex; flex-direction: column; gap: 8px; padding: 6px 2px; max-height: 420px; overflow: auto; }
.sinb-ficha {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px;
  border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; cursor: pointer;
  background: var(--white, #fff); transition: border-color .15s, background .15s;
}
.sinb-ficha:hover { border-color: var(--sinb, #2ecc71); background: var(--sinb-50, #f0fdf4); }
.sinb-ficha-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sinb-ficha-txt strong { font-size: 13px; color: var(--gray-900, #111827); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sinb-ficha-txt span { font-size: 11.5px; color: var(--gray-400, #9ca3af); }
.sinb-ficha-fecha { font-size: 11px; color: var(--gray-400, #9ca3af); white-space: nowrap; }
@media (max-width: 980px) { .panel-grid { grid-template-columns: 1fr; } }
</style>
