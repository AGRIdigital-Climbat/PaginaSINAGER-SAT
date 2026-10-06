<template>
  <div class="sinb-panel">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Panel</h1>
        <p class="sinb-page-sub">KPIs, series, gráficas interactivas y mapa resumen — alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <router-link v-if="puedeRegistrar" to="/sinb/registrar" class="btn btn-primary btn-sm">Registrar</router-link>
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Actualizando…</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="cargando" @click="cargar">Actualizar</button>
      </div>
    </div>

    <!-- Filtros tipo A (decisión 28): geografía por rol + fechas del panel -->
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

    <div class="sinb-tabs">
      <button
        v-for="t in TABS"
        :key="t"
        type="button"
        class="sinb-tab"
        :class="{ active: tab === t }"
        @click="tab = t"
      >{{ t }}</button>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:18px">
      <p class="empty-state-title">No se pudo cargar el panel</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargar">Reintentar</button>
    </div>

    <!-- ═══════════ TAB: RESUMEN ═══════════ -->
    <section v-show="tab === 'Resumen'">
      <div class="sinb-kpi-grid">
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>
          <div><div class="sinb-kpi-value">{{ formato(kpis.evidencias) }}</div><div class="sinb-kpi-label">Evidencias de bioindicadores</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg></div>
          <div><div class="sinb-kpi-value">{{ formato(kpis.recomendaciones) }}</div><div class="sinb-kpi-label">Recomendaciones locales</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div>
          <div><div class="sinb-kpi-value">{{ formato(kpis.avisos) }}</div><div class="sinb-kpi-label">Avisos vigentes (hasta 3 días)</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
          <div><div class="sinb-kpi-value">{{ formato(kpis.estacionales) }}</div><div class="sinb-kpi-label">Pron. largo plazo (meses)</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l-1-8z"/></svg></div>
          <div><div class="sinb-kpi-value">{{ formato(kpis.temporales) }}</div><div class="sinb-kpi-label">Pron. corto plazo (semanas)</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg></div>
          <div><div class="sinb-kpi-value">{{ ndviResumen }}</div><div class="sinb-kpi-label">NDVI promedio</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
<div><div class="sinb-kpi-value">{{ formato(kpis.observadores) }}</div><div class="sinb-kpi-label">Observadores con aportes</div></div>
        </div>
      </div>

      <div class="panel-grid">
        <div class="sinb-chart-card">
          <div class="sinb-chart-head">
            <span class="sinb-chart-title">Totales del sistema</span>
            <span class="sinb-badge sinb-badge-verde">ECharts</span>
          </div>
          <div ref="chartTotalesEl" class="sinb-chart"></div>
        </div>

        <div class="sinb-chart-card">
          <div class="sinb-chart-head">
            <span class="sinb-chart-title">Ranking de observadores</span>
            <span class="sinb-badge sinb-badge-outline">Top 8</span>
          </div>
          <div class="sinb-table-wrap">
            <table class="sinb-table">
              <thead>
                <tr><th>Observador</th><th>Largo</th><th>Corto</th><th>Avisos</th><th>Recom.</th><th>Evidenc.</th><th>Total</th></tr>
              </thead>
              <tbody>
                <tr v-for="(o, i) in observadores" :key="i">
                  <td>{{ nombreObservador(o) }}</td>
                  <td>{{ num(aportes(o, 'largo')) }}</td>
                  <td>{{ num(aportes(o, 'corto')) }}</td>
                  <td>{{ num(aportes(o, 'avisos')) }}</td>
                  <td>{{ num(aportes(o, 'recomendaciones')) }}</td>
                  <td>{{ num(aportes(o, 'evidencias')) }}</td>
                  <td><span class="sinb-badge sinb-badge-verde">{{ num(totalAportes(o)) }}</span></td>
                </tr>
                <tr v-if="!observadores.length && !cargando">
                  <td colspan="7" style="text-align:center;color:var(--gray-400)">Sin datos de aportes</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════ TAB: TENDENCIAS ═══════════ -->
    <section v-show="tab === 'Tendencias'">
      <div class="panel-grid">
        <div class="sinb-chart-card">
          <div class="sinb-chart-head">
            <span class="sinb-chart-title">Evidencias por mes (últimos 12 meses)</span>
            <span class="sinb-badge sinb-badge-verde">ECharts</span>
          </div>
          <div ref="chartSerieEl" class="sinb-chart"></div>
        </div>
        <div class="sinb-chart-card">
          <div class="sinb-chart-head">
            <span class="sinb-chart-title">Tendencia NDVI</span>
            <span class="sinb-badge sinb-badge-verde">ECharts</span>
          </div>
          <!-- Contenedor SIEMPRE presente (init perezoso de ECharts); mensaje si no hay serie -->
          <div v-show="ndviSerie.fechas.length" ref="chartNdviEl" class="sinb-chart"></div>
          <p v-if="!ndviSerie.fechas.length" class="sinb-page-sub" style="padding:40px 0;text-align:center">Sin serie NDVI disponible para el territorio seleccionado.</p>
        </div>
      </div>
    </section>

    <!-- ═══════════ TAB: MAPA ═══════════ -->
    <section v-show="tab === 'Mapa'">
      <div class="sinb-map-container">
        <div ref="mapEl" class="sinb-map"></div>
        <div class="sinb-map-panel">
          <button
            v-for="l in capas"
            :key="l.key"
            type="button"
            class="sinb-layer-toggle"
            :class="{ active: l.on }"
            @click="toggleCapa(l)"
          >
            <span class="sinb-layer-dot" :style="{ background: l.color }"></span>
            {{ l.label }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import SinbFiltrosGeo from '../components/filtros/SinbFiltrosGeo.vue'
import { useChartEcharts } from '../../composables/useChartEcharts'
import { listarEvidencias } from '../api/galeria'
import { listarRecomendaciones } from '../api/recomendaciones'
import { listarAvisos } from '../api/avisos'
import { listarEstacionales, listarTemporales } from '../api/pronosticos'
import { rankingObservadores } from '../api/verificacion'
import { resumenNdvi, comunidadesNdvi, serieNdvi } from '../api/ndvi'
import { comunidadesGeoJson, manzanosGeoJson, pronosticosGeoJson } from '../api/mapas'
import { mensajeError } from '../api/env'
import { useSinbAuthStore } from '../stores/auth'
import { getAlcanceGeo, puedeEscribir } from '../utils/roles'

/* ═══════════════════════════════════════════════════════════════════
   PANEL SIN-B (C1) — 3 tabs estilo DashboardEdanView:
   Resumen (KPIs + gráfica totales + ranking de observadores) ·
   Tendencias (serie evidencias + NDVI) · Mapa (capas GeoJSON).
   Filtros tipo A (§1.11 decisión 28) + fechas; recarga con debounce.
   ═══════════════════════════════════════════════════════════════════ */

const TABS = ['Resumen', 'Tendencias', 'Mapa'] as const
const tab = ref<(typeof TABS)[number]>('Resumen')

const auth = useSinbAuthStore()

const cargando = ref(false)
const error = ref('')
const desde = ref('')
const hasta = ref('')

const geoParams = ref<Record<string, any>>({})

const kpis = ref({ evidencias: 0, recomendaciones: 0, avisos: 0, estacionales: 0, temporales: 0, observadores: 0 })
const observadores = ref<any[]>([])
const ndvi = ref<any>(null)
const ndviSerie = ref<{ fechas: string[]; valores: number[] }>({ fechas: [], valores: [] })
const serieEvidencias = ref<{ meses: string[]; valores: number[] }>({ meses: [], valores: [] })

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

const puedeRegistrar = computed(() => puedeEscribir(auth.idRol))

const ndviResumen = computed(() => {
  const r = ndvi.value
  if (!r || typeof r !== 'object') return '—'
  const v = r.ndvi_promedio ?? r.promedio_ndvi ?? r.promedio ?? r.ndvi_mean ?? r.valor
  return typeof v === 'number' ? v.toFixed(2) : '—'
})

function formato(n: number) { return new Intl.NumberFormat('es-BO').format(n ?? 0) }
function num(v: any) { return typeof v === 'number' ? new Intl.NumberFormat('es-BO').format(v) : (v ?? '—') }
function entero(v: any): number | null {
  if (v == null || v === '') return null
  const x = Number(v)
  return Number.isFinite(x) ? x : null
}
function nombreObservador(o: any) {
  const directo = o?.nombre ?? o?.nombre_usuario ?? o?.usuario ?? o?.observador ?? o?.nombre_completo
  if (directo != null && directo !== '') return String(directo)
  const id = o?.id_usuario ?? o?.fk_id_usuario
  return id != null && id !== '' ? `Observador #${id}` : '—'
}
/** Alias de las claves de conteo por tipo de aporte (el spec no declara schema). */
const CLAVES_APORTE: Record<string, string[]> = {
  largo: ['n_pronosticos_largo', 'pronosticos_largo', 'n_pronosticos_largo_plazo', 'pronostico_largo', 'largo_plazo', 'n_largo'],
  corto: ['n_pronosticos_corto', 'pronosticos_corto', 'n_pronosticos_corto_plazo', 'pronostico_corto', 'corto_plazo', 'n_corto'],
  avisos: ['n_avisos', 'avisos'],
  recomendaciones: ['n_recomendaciones', 'recomendaciones'],
  evidencias: ['n_evidencias', 'evidencias', 'n_fotos', 'fotos']
}
const TIPOS_APORTE = ['largo', 'corto', 'avisos', 'recomendaciones', 'evidencias']

/** Conteo de un tipo de aporte (0 si la clave no viene en la fila). */
function aportes(o: any, tipo: string): number {
  for (const k of CLAVES_APORTE[tipo] ?? []) {
    const v = entero(o?.[k])
    if (v != null) return v
  }
  return 0
}
function totalAportes(o: any): number {
  const v = entero(o?.total ?? o?.total_aportes ?? o?.n_total)
  if (v != null) return v
  return TIPOS_APORTE.reduce((acc, t) => acc + aportes(o, t), 0)
}

/* ─── Datos ─── */
async function cargar() {
  cargando.value = true
  error.value = ''
  const g = { ...geoParams.value }

  // La galería sólo acepta id_municipio / codigo_comunidad y su rango es fecha_desde/fecha_hasta.
  const gallery: Record<string, any> = {
    id_municipio: g.id_municipio,
    codigo_comunidad: g.codigo_comunidad
  }
  if (desde.value) gallery.fecha_desde = desde.value
  if (hasta.value) gallery.fecha_hasta = hasta.value

  const pronos: Record<string, any> = {}
  if (desde.value) pronos.fecha_emision_desde = desde.value
  if (hasta.value) pronos.fecha_emision_hasta = hasta.value

  // allSettled: un endpoint que falle NO tumba el resto del panel (C1).
  const resultados = await Promise.allSettled([
    listarEvidencias({ ...gallery, limit: 1 }),
    listarRecomendaciones({ id_municipio: g.id_municipio, limit: 1 }),
    listarAvisos({ ...g, vigente: true, limit: 1 }),
    listarEstacionales({ ...pronos, limit: 1 }),
    listarTemporales({ ...pronos, limit: 1 }),
    rankingObservadores({ id_municipio: g.id_municipio, limite: 8 }),
    resumenNdvi()
  ])
  const [evid, recs, avisos, est, temp, idx, res] = resultados
  const fallos: string[] = []
  resultados.forEach((r) => { if (r.status === 'rejected') fallos.push(mensajeError(r.reason)) })

  if (evid.status === 'fulfilled') kpis.value.evidencias = evid.value.total
  if (recs.status === 'fulfilled') kpis.value.recomendaciones = recs.value.total
  if (avisos.status === 'fulfilled') kpis.value.avisos = avisos.value.total
  if (est.status === 'fulfilled') kpis.value.estacionales = est.value.total
  if (temp.status === 'fulfilled') kpis.value.temporales = temp.value.total
  if (idx.status === 'fulfilled') {
    observadores.value = idx.value.items
    kpis.value.observadores = idx.value.total || idx.value.items.length
  }
  if (res.status === 'fulfilled') ndvi.value = res.value

  try {
    await Promise.all([cargarSerieEvidencias(), cargarSerieNdvi()])
  } catch {
    /* series con error dejan su gráfica en vacío sin bloquear el panel */
  }
  actualizarGraficas()
  cargando.value = false

  // Banner de error solo si TODO falló (p.ej. sesión expirada).
  if (fallos.length === resultados.length && fallos.length) error.value = fallos[0]
  // Diagnóstico (F12): ver totales crudos por si la forma de la respuesta cambia.
  console.info('[SIN-B panel] totales:', {
    evidencias: kpis.value.evidencias,
    recomendaciones: kpis.value.recomendaciones,
    avisos: kpis.value.avisos,
    estacionales: kpis.value.estacionales,
    temporales: kpis.value.temporales,
    observadores: kpis.value.observadores,
    ndvi: ndviResumen.value,
    fallos
  })
}

/** Serie de evidencias por mes (rango acotado — riesgo 6). */
async function cargarSerieEvidencias() {
  const g = { ...geoParams.value }
  const fin = new Date()
  const ini = new Date(fin.getFullYear() - 1, fin.getMonth(), 1)
  const res = await listarEvidencias({
    id_municipio: g.id_municipio,
    codigo_comunidad: g.codigo_comunidad,
    fecha_desde: ini.toISOString().slice(0, 10),
    fecha_hasta: fin.toISOString().slice(0, 10),
    limit: 500
  })
  const conteo = new Map<string, number>()
  for (let i = 0; i < 12; i++) {
    const d = new Date(ini.getFullYear(), ini.getMonth() + i, 1)
    conteo.set(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, 0)
  }
  for (const e of res.items) {
    const f = fechaEvidencia(e)
    if (!f) continue
    const key = String(f).slice(0, 7)
    if (conteo.has(key)) conteo.set(key, (conteo.get(key) ?? 0) + 1)
  }
  serieEvidencias.value = { meses: [...conteo.keys()], valores: [...conteo.values()] }
}

/** Fecha de carga de una evidencia (su registro anidado es la fuente secundaria). */
function fechaEvidencia(e: any): string | null {
  const directa = e?.fecha_subida ?? e?.fecha_carga ?? e?.fecha ?? e?.created_at ?? e?.fecha_registro
  if (directa) return String(directa)
  const registro = e?.observacion_registro
  const anidada = registro && typeof registro === 'object' ? (registro.fecha_inicio ?? registro.fecha_registro) : null
  return anidada ? String(anidada) : null
}

/** Serie NDVI de la primera comunidad con dato (defensivo ante schemas vacíos). */
async function cargarSerieNdvi() {
  ndviSerie.value = { fechas: [], valores: [] }
  try {
    const comunidades = await comunidadesNdvi()
    const cod = comunidades[0]?.codigo_ine ?? comunidades[0]?.codigo_comunidad ?? comunidades[0]?.codigo
    if (!cod) return
    const serie: any = await serieNdvi(String(cod), { limit: 60 })
    const filas = Array.isArray(serie) ? serie : (serie?.items ?? serie?.serie ?? serie?.datos ?? [])
    const fechas: string[] = []
    const valores: number[] = []
    for (const f of filas) {
      const fe = f.fecha ?? f.date ?? f.fecha_escena
      const va = f.ndvi ?? f.valor ?? f.indice
      if (fe != null && typeof Number(va) === 'number' && !Number.isNaN(Number(va))) {
        fechas.push(String(fe).slice(0, 10))
        valores.push(Number(va))
      }
    }
    ndviSerie.value = { fechas, valores }
  } catch {
    /* sin serie NDVI: la tarjeta muestra el estado vacío */
  }
}

/* ─── Gráficas (ECharts) ─── */
const chartTotalesEl = ref<HTMLElement | null>(null)
const chartSerieEl = ref<HTMLElement | null>(null)
const chartNdviEl = ref<HTMLElement | null>(null)

const GREEN = '#2ECC71'
const GREEN_DARK = '#15803D'

function opcionTotales() {
  return {
    color: [GREEN, GREEN_DARK, '#16A34A', '#14532D', '#0F766E'],
    tooltip: { trigger: 'axis' },
    grid: { left: 50, right: 16, top: 30, bottom: 30 },
    xAxis: {
      type: 'category',
      data: ['Evidencias', 'Recomendaciones', 'Avisos', 'Largo plazo', 'Corto plazo'],
      axisLabel: { fontSize: 11 }
    },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#EEF2F0' } } },
    series: [{
      type: 'bar',
      barMaxWidth: 42,
      data: [
        kpis.value.evidencias,
        kpis.value.recomendaciones,
        kpis.value.avisos,
        kpis.value.estacionales,
        kpis.value.temporales
      ],
      itemStyle: { borderRadius: [6, 6, 0, 0] }
    }]
  }
}

function opcionSerie() {
  return {
    color: [GREEN_DARK],
    tooltip: { trigger: 'axis' },
    grid: { left: 50, right: 16, top: 30, bottom: 46 },
    xAxis: { type: 'category', data: serieEvidencias.value.meses, axisLabel: { fontSize: 10, rotate: 40 } },
    yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#EEF2F0' } } },
    series: [{ type: 'line', smooth: true, areaStyle: { opacity: 0.12 }, data: serieEvidencias.value.valores, name: 'Evidencias' }]
  }
}

function opcionNdvi() {
  return {
    color: [GREEN],
    tooltip: { trigger: 'axis' },
    grid: { left: 50, right: 16, top: 30, bottom: 30 },
    xAxis: { type: 'category', data: ndviSerie.value.fechas, axisLabel: { fontSize: 10 } },
    yAxis: { type: 'value', min: -1, max: 1, splitLine: { lineStyle: { color: '#EEF2F0' } } },
    series: [{ type: 'line', smooth: true, showSymbol: false, data: ndviSerie.value.valores, name: 'NDVI' }]
  }
}

const chartTotales = useChartEcharts(chartTotalesEl, opcionTotales)
const chartSerie = useChartEcharts(chartSerieEl, opcionSerie)
const chartNdvi = useChartEcharts(chartNdviEl, opcionNdvi)

function actualizarGraficas() {
  chartTotales.updateOption()
  chartSerie.updateOption()
  chartNdvi.updateOption()
}

/* ─── Mapa (Leaflet, perezoso al abrir el tab) ─── */
const mapEl = ref<HTMLElement | null>(null)
const capas = ref([
  { key: 'comunidades', label: 'Comunidades', color: '#2ECC71', on: true },
  { key: 'manzanos', label: 'Manzanos', color: '#15803D', on: false },
  { key: 'pronosticos', label: 'Pronósticos', color: '#14532D', on: false }
])

let map: any = null
let leaflet: any = null
const groups: Record<string, any> = {}
const cargadas: Record<string, boolean> = {}
let mapaListo = false

async function initMapa() {
  if (!mapEl.value) return
  if (mapaListo) {
    map?.invalidateSize()
    return
  }
  try {
    const L: any = await import('leaflet')
    await import('leaflet/dist/leaflet.css')
    leaflet = L
    await nextTick()
    if (!mapEl.value) return
    map = L.map(mapEl.value, {
      center: [-17.7833, -63.1821],
      zoom: 6,
      zoomControl: true,
      attributionControl: false
    })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true }).addTo(map)
    for (const c of capas.value) {
      groups[c.key] = L.layerGroup().addTo(map)
    }
    mapaListo = true
    for (const c of capas.value.filter(c => c.on)) await cargarCapa(c)
    setTimeout(() => map?.invalidateSize(), 250)
  } catch (e) {
    error.value = mensajeError(e)
  }
}

async function cargarCapa(l: { key: string; color: string }) {
  if (!map || !leaflet || cargadas[l.key]) return
  cargadas[l.key] = true
  const g = { ...geoParams.value }
  try {
    let data: any = null
    if (l.key === 'comunidades') data = await comunidadesGeoJson({ id_departamento: g.id_departamento, id_municipio: g.id_municipio })
    if (l.key === 'manzanos') data = await manzanosGeoJson({ id_municipio: g.id_municipio })
    if (l.key === 'pronosticos') data = await pronosticosGeoJson({ id_departamento: g.id_departamento })
    // El backend puede devolver el FeatureCollection solo o dentro de un array.
    if (Array.isArray(data)) data = data.find((x: any) => x && Array.isArray(x.features)) ?? data[0]
    if (!data || !Array.isArray(data.features)) return
    const L = leaflet
    const layer = L.geoJSON(data, {
      style: () => ({ color: l.color, weight: 1.5, fillColor: l.color, fillOpacity: 0.18 }),
      pointToLayer: (_feat: any, latlng: any) => L.circleMarker(latlng, { radius: 6, color: l.color, fillColor: l.color, fillOpacity: 0.85, weight: 1.5 }),
      onEachFeature: (_feat: any, lyr: any) => {
        const p = _feat?.properties ?? {}
        const nombre = p.nombre ?? p.name ?? p.id ?? ''
        if (nombre) lyr.bindPopup(String(nombre))
      }
    }).addTo(groups[l.key])
    groups[l.key].addLayer(layer)
    if (data.features.length && l.key === 'comunidades') {
      try { map.fitBounds(layer.getBounds(), { padding: [20, 20] }) } catch { /* bounds no disponibles */ }
    }
  } catch {
    cargadas[l.key] = false // permite reintentar
  }
}

async function toggleCapa(l: { key: string; color: string; on: boolean }) {
  l.on = !l.on
  if (!map) return
  if (l.on) {
    await cargarCapa(l)
    groups[l.key]?.addTo(map)
  } else {
    groups[l.key]?.removeFrom(map)
  }
}

function onGeoChange(params: Record<string, any>) {
  geoParams.value = params
  Object.keys(cargadas).forEach(k => { cargadas[k] = false })
  if (mapaListo) {
    for (const c of capas.value) groups[c.key]?.clearLayers()
    for (const c of capas.value.filter(c => c.on)) cargarCapa(c)
  }
  cargar()
}

watch(tab, async (t) => {
  if (t === 'Mapa') {
    await nextTick()
    await initMapa()
  } else {
    actualizarGraficas()
  }
})

onMounted(() => {
  auth.asegurarCargado()
  cargar()
})
</script>

<style scoped>
.panel-grid {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 18px;
  align-items: start;
}
@media (max-width: 980px) {
  .panel-grid { grid-template-columns: 1fr; }
}
</style>
