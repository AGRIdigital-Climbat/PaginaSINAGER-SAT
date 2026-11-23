<template>
  <div class="tab-impactos">
    <!-- Píldoras: conteo server por grupo (respaldo local en fallback) -->
    <div class="seccion-selector">
      <button
        v-for="sec in store.pilas"
        :key="sec.key"
        class="seccion-pill"
        :class="{ active: sec.key === store.selectedPill }"
        :style="sec.key === store.selectedPill ? { borderColor: sec.color, color: sec.color, background: sec.color + '14' } : {}"
        @click="store.setSeccion(sec.key)"
      >
        <span class="dot" :style="{ background: sec.color }"></span>
        <span class="name">{{ sec.label }}</span>
        <span class="count">{{ sec.items }}</span>
      </button>
    </div>

    <div v-if="store.seccionActual.secciones.length > 1" class="granule-selector">
      <button
        v-for="g in store.seccionActual.secciones"
        :key="g.key"
        class="granule-chip"
        :class="{ active: g.key === store.selectedGranule }"
        @click="store.setGranule(g.key)"
      >
        <span class="name">{{ g.label }}</span>
        <span class="count">{{ granuleRow(g.key)?.localidades ?? 0 }}</span>
      </button>
    </div>

    <!-- Gráficas server del grupo/píldora -->
    <template v-if="!store.usandoFallback">
      <div v-if="store.isLoadingGraficas && !graficasPill.length" class="chart-vacio">
        Cargando gráficas…
      </div>
      <div v-else-if="!graficasPill.length" class="chart-vacio">
        Sin gráficas para esta sección.
      </div>
      <div v-else class="pill-grid">
        <div
          v-for="g in graficasPill"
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

    <!-- Fallback local: 3 charts clásicos por sub-sección -->
    <template v-else>
      <div class="impactos-row">
        <div class="chart-card">
          <div class="card-head">
            <h3>Top 10 Municipios — {{ store.granuleActual.label }}</h3>
            <button class="dl-btn" title="Descargar PNG" @click="descargar('mun')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div ref="chMun" class="chart-container"></div>
        </div>
        <div class="chart-card">
          <div class="card-head">
            <h3>Por Tipo de Evento — {{ store.granuleActual.label }}</h3>
            <button class="dl-btn" title="Descargar PNG" @click="descargar('tipo')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div ref="chTipo" class="chart-container"></div>
        </div>
        <div class="chart-card">
          <div class="card-head">
            <h3>Magnitud por Tipo de Evento</h3>
            <button class="dl-btn" title="Descargar PNG" @click="descargar('afect')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div ref="chAfect" class="chart-container"></div>
        </div>
      </div>
    </template>

    <!-- Tabla de detalle de ítems (docs lazy, conserva sus 40 columnas en Tab Datos) -->
    <div class="chart-card full-width">
      <div class="card-head">
        <h3>Detalle de ítems — {{ store.granuleActual.label }} <span class="muted">({{ rowsFiltrados.length }} de {{ rows.length }})</span></h3>
        <div class="head-actions">
          <input v-model="busqueda" type="search" class="search-input" placeholder="Buscar localidad, municipio o detalle...">
          <button class="dl-btn text-btn" title="Exportar CSV" @click="exportarCsvTabla">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            CSV
          </button>
          <button class="dl-btn text-btn" title="Exportar Excel" @click="exportarExcelTabla">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            Excel
          </button>
        </div>
      </div>
      <div class="table-scroll">
        <table class="detalle-table">
          <thead>
            <tr>
              <th v-if="multiSeccion">Sección</th>
              <th>Localidad</th>
              <th>Municipio</th>
              <th>Tipo evento</th>
              <th>Fecha</th>
              <th>{{ detalleLabel }}</th>
              <th v-for="m in store.granuleActual.metricas" :key="m.field">{{ m.label }}</th>
              <th>Fotos</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in rowsPagina" :key="r.doc.idEdanLocalidad + '_' + r.idx">
              <td v-if="multiSeccion">{{ store.granuleActual.label }}</td>
              <td>{{ r.doc.localidad ?? '-' }}</td>
              <td>{{ nombreDe(r.doc.municipio) }}</td>
              <td>{{ r.doc.tipoEvento?.nombre || '-' }}</td>
              <td>{{ fechaCorta(r.doc.fechaEvento) }}</td>
              <td>{{ r.detalle || '-' }}</td>
              <td v-for="m in store.granuleActual.metricas" :key="m.field">{{ num(r.it?.[m.field]) }}</td>
              <td class="td-center">{{ fotosDe(r.it) }}</td>
            </tr>
            <tr v-if="!rowsPagina.length">
              <td class="empty" :colspan="colspanTotal">Sin resultados para esta sección.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pager">
        <button :disabled="pagina <= 1" @click="pagina--">Anterior</button>
        <span>Página {{ pagina }} de {{ totalPaginas }}</span>
        <button :disabled="pagina >= totalPaginas" @click="pagina++">Siguiente</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useDashboardEdanStore, GRAFICAS_POR_PILL } from '../../stores/dashboardEdan'
import type { GraficaServidor } from '../../api/resumenEdan'
import { opcionGraficaServer, esAnchaGrafica, COLORES_GRAFICAS } from '../../utils/graficasServer'
import { parseFechaLocal } from '../../utils/fechas'
import { exportarCsv } from '../../utils/exportExcelEdan'
import * as XLSX from 'xlsx'

const store = useDashboardEdanStore()

const chMun = ref<HTMLElement | null>(null)
const chTipo = ref<HTMLElement | null>(null)
const chAfect = ref<HTMLElement | null>(null)

const busqueda = ref('')
const pagina = ref(1)
const POR_PAGINA = 15

let echarts: any = null
const instancias = new Map<string, any>()
const contenedores = new Map<string, HTMLElement>()
const montajes: Array<[string, () => HTMLElement | null]> = [
  ['mun', () => chMun.value],
  ['tipo', () => chTipo.value],
  ['afect', () => chAfect.value]
]
let resizeObserver: ResizeObserver | null = null

const graficasPill = computed<GraficaServidor[]>(() => {
  const ids = GRAFICAS_POR_PILL[store.selectedPill] ?? []
  return ids.map(id => store.graficas[id]).filter((g): g is GraficaServidor => !!g)
})

const detalleLabel = computed(() => store.granuleActual.detalleField || 'Detalle')
const multiSeccion = computed(() => store.seccionActual.secciones.length > 1)
const colspanTotal = computed(() => store.granuleActual.metricas.length + 5 + (multiSeccion.value ? 1 : 0))

function granuleRow(key: string) {
  return store.granuleRows.find(r => r.pillId === store.selectedPill && r.key === key) ?? null
}

function num(v: any): number {
  return Number(v) || 0
}

function itemsDe(doc: any): any[] {
  const arr = doc?.[store.selectedGranule]
  return Array.isArray(arr) ? arr : []
}

function fotosDe(it: any): number {
  return (Array.isArray(it?.fotos) ? it.fotos.length : 0) + (it?.fotografia ? 1 : 0)
}

function nombreDe(o: any): string {
  return typeof o === 'object' && o ? (o.nombre ?? '') : ''
}

function fechaCorta(iso?: string): string {
  if (!iso) return '-'
  const d = parseFechaLocal(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('es-BO')
}

function detalleDe(it: any): string {
  const field = store.granuleActual.detalleField
  if (!field) return ''
  const detalle = it?.[field]
  if (typeof detalle === 'object' && detalle) return detalle.nombre ?? detalle.descripcion ?? ''
  return String(detalle ?? '')
}

const rows = computed(() => {
  const out: any[] = []
  store.docsFiltrados.forEach((doc: any) => {
    itemsDe(doc).forEach((it, idx) => {
      out.push({ doc, it, idx, detalle: detalleDe(it) })
    })
  })
  return out
})

const rowsFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return rows.value
  return rows.value.filter(r =>
    (r.doc.localidad ?? '').toLowerCase().includes(q) ||
    nombreDe(r.doc.municipio).toLowerCase().includes(q) ||
    r.detalle.toLowerCase().includes(q)
  )
})

const totalPaginas = computed(() => Math.max(1, Math.ceil(rowsFiltrados.value.length / POR_PAGINA)))

const rowsPagina = computed(() => {
  const start = (pagina.value - 1) * POR_PAGINA
  return rowsFiltrados.value.slice(start, start + POR_PAGINA)
})

// ─── Gráficas server (dinámicas por píldora) ────────────────────────────────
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
      const opt = g ? opcionGraficaServer(g) : null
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

function renderServidor() {
  if (store.usandoFallback || !echarts) return
  graficasPill.value.forEach(g => {
    const el = contenedores.get(g.id)
    if (!el) return
    const c = getOrCreate(g.id, el)
    const opt = opcionGraficaServer(g)
    if (opt) c.setOption(opt, true)
    else c.clear()
  })
}

function descargar(key: string) {
  const c = instancias.get(key)
  if (!c) return
  const url = c.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#ffffff' })
  const a = document.createElement('a')
  a.href = url
  a.download = `grafico_impactos_${store.selectedPill}_${key}.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

// ─── Fallback local (3 charts por sub-sección) ──────────────────────────────
function tipoRows() {
  const map = new Map<string, any>()
  store.docsFiltrados.forEach(doc => {
    const arr = itemsDe(doc)
    if (!arr.length) return
    const name = doc.tipoEvento?.nombre || 'Sin tipo'
    const e = map.get(name) || { name, localidades: 0, items: 0, metricas: store.granuleActual.metricas.map(() => 0) }
    e.localidades += 1
    e.items += arr.length
    arr.forEach(it => {
      store.granuleActual.metricas.forEach((m, i) => { e.metricas[i] += num(it?.[m.field]) })
    })
    map.set(name, e)
  })
  return [...map.values()]
}

function updateMun() {
  const c = instancias.get('mun')
  if (!c) return
  const map = new Map<string, number>()
  store.docsFiltrados.forEach(doc => {
    const arr = itemsDe(doc)
    if (!arr.length) return
    const m = nombreDe(doc.municipio) || 'Sin municipio'
    map.set(m, (map.get(m) || 0) + arr.length)
  })
  const sorted = [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 10)
  if (!sorted.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: '3%', right: '10%', bottom: '3%', top: '3%', containLabel: true },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: sorted.map(r => r.name).reverse(), axisLabel: { fontSize: 11, width: 100, overflow: 'truncate' } },
    series: [{
      type: 'bar',
      data: sorted.map(r => r.value).reverse(),
      barWidth: '62%',
      label: { show: true, position: 'right', fontSize: 11 },
      itemStyle: { color: store.seccionActual.color, borderRadius: [0, 4, 4, 0] }
    }]
  }, true)
}

function updateTipo() {
  const c = instancias.get('tipo')
  if (!c) return
  const rowsT = tipoRows().sort((a, b) => b.localidades - a.localidades)
  if (!rowsT.length) { c.clear(); return }
  const total = rowsT.reduce((s, r) => s + r.localidades, 0)
  c.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} localidades ({d}%)' },
    legend: { bottom: 0, type: 'scroll', textStyle: { fontSize: 11 } },
    color: COLORES_GRAFICAS,
    series: [{
      type: 'pie',
      radius: ['40%', '68%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      data: rowsT.map(r => ({ name: r.name, value: r.localidades }))
    }],
    graphic: total ? [{
      type: 'text',
      left: 'center',
      top: 'middle',
      style: { text: `${total}\nLocalidades`, fontSize: 13, fontWeight: 700, fill: '#334155', textAlign: 'center' }
    }] : []
  }, true)
}

function updateAfect() {
  const c = instancias.get('afect')
  if (!c) return
  const granule = store.granuleActual
  const muestraItems = granule.metricas.length === 0
  const rowsT = muestraItems
    ? tipoRows().map(r => ({ ...r, metricas: [r.items] }))
    : tipoRows().sort((a, b) => b.items - a.items)
  if (!rowsT.length) { c.clear(); return }
  const seriesNames = muestraItems ? ['Ítems'] : granule.metricas.map(m => m.label)
  c.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: '3%', right: '3%', bottom: '3%', top: 34, containLabel: true },
    xAxis: { type: 'category', data: rowsT.map(r => r.name), axisLabel: { fontSize: 11, rotate: 24, width: 90, overflow: 'truncate' } },
    yAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    series: seriesNames.map((name, i) => ({
      name,
      type: 'bar',
      stack: muestraItems ? undefined : 'total',
      data: rowsT.map(r => r.metricas[i] ?? 0),
      barMaxWidth: 26,
      itemStyle: { color: [store.seccionActual.color, '#f59e0b'][i % 2] }
    }))
  }, true)
}

function refreshLegacy() {
  updateMun()
  updateTipo()
  updateAfect()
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
  const ids = GRAFICAS_POR_PILL[store.selectedPill] ?? []
  store.fetchGraficas(ids)
}

function cabeceras(): string[] {
  const heads = ['Localidad', 'Municipio', 'Tipo evento', 'Fecha', detalleLabel.value, ...store.granuleActual.metricas.map(m => m.label), 'Fotos']
  return multiSeccion.value ? ['Sección', ...heads] : heads
}

function filasParaExportar(): (string | number)[][] {
  return rowsFiltrados.value.map(r => {
    const base: (string | number)[] = [
      r.doc.localidad ?? '',
      nombreDe(r.doc.municipio),
      r.doc.tipoEvento?.nombre || '',
      fechaCorta(r.doc.fechaEvento),
      r.detalle,
      ...store.granuleActual.metricas.map(m => num(r.it?.[m.field])),
      fotosDe(r.it)
    ]
    return multiSeccion.value ? [store.granuleActual.label, ...base] : base
  })
}

function exportarCsvTabla() {
  exportarCsv(`impactos_${store.selectedPill}_${store.selectedGranule}.csv`, cabeceras(), filasParaExportar())
}

function exportarExcelTabla() {
  const aoa = [cabeceras(), ...filasParaExportar()]
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Impactos')
  XLSX.writeFile(wb, `impactos_${store.selectedPill}_${store.selectedGranule}.xlsx`)
}

watch(() => store.selectedPill, async () => {
  pagina.value = 1
  if (store.usandoFallback) refreshLegacy()
  await nextTick()
  renderServidor()
})
watch(() => store.selectedGranule, () => { pagina.value = 1; if (store.usandoFallback) refreshLegacy() })
watch(graficasPill, async () => { await nextTick(); renderServidor() })
watch(() => store.usandoFallback, async () => {
  await nextTick()
  if (store.usandoFallback) montarLegacy()
  else renderServidor()
})
watch(() => store.docsFiltrados, () => { pagina.value = 1; if (store.usandoFallback) refreshLegacy() }, { deep: true })
watch(busqueda, () => { pagina.value = 1 })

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
.tab-impactos {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.seccion-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.seccion-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1.5px solid var(--gray-200);
  background: var(--bg-card);
  color: var(--gray-600);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.seccion-pill:hover {
  border-color: var(--gray-300);
  color: var(--gray-900);
}
.seccion-pill .dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  flex-shrink: 0;
}
.seccion-pill .count {
  font-size: 11px;
  font-weight: 700;
  background: var(--gray-100);
  border-radius: 999px;
  padding: 1px 8px;
}
.seccion-pill.active .count {
  background: rgba(255, 255, 255, 0.35);
}
.granule-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 12px;
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
}
.granule-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--gray-200);
  background: var(--bg-card);
  color: var(--gray-600);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.granule-chip:hover {
  border-color: var(--gray-300);
  color: var(--gray-900);
}
.granule-chip.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}
.granule-chip .count {
  font-size: 11px;
  font-weight: 700;
  background: var(--gray-100);
  border-radius: 999px;
  padding: 1px 8px;
}
.granule-chip.active .count {
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
}
.pill-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}
.impactos-row {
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
  gap: 12px;
  flex-wrap: wrap;
}
.chart-card h3 {
  font-size: 14px;
  font-weight: 600;
  color: var(--gray-700);
  margin: 0;
}
.head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.search-input {
  border: 1px solid var(--gray-200);
  border-radius: 8px;
  padding: 7px 12px;
  font-size: 13px;
  width: 240px;
  background: var(--bg-card);
  color: var(--gray-900);
}
.dl-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 28px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--gray-200);
  background: var(--bg-card);
  color: var(--gray-500);
  cursor: pointer;
  font-size: 12px;
  transition: color 0.2s, border-color 0.2s;
}
.dl-btn:hover {
  color: var(--primary);
  border-color: var(--primary);
}
.text-btn {
  padding: 0 10px;
  font-weight: 600;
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
.muted {
  color: var(--gray-400);
  font-weight: 500;
  font-size: 12px;
}
.table-scroll {
  overflow-x: auto;
}
.detalle-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.detalle-table th {
  text-align: left;
  padding: 10px 12px;
  background: var(--gray-50);
  color: var(--gray-500);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border-bottom: 1px solid var(--gray-200);
  white-space: nowrap;
}
.detalle-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--gray-100);
  color: var(--gray-700);
}
.detalle-table tbody tr:hover {
  background: var(--gray-50);
}
.detalle-table .td-center {
  text-align: center;
}
.detalle-table .empty {
  text-align: center;
  color: var(--gray-400);
  padding: 30px;
}
.pager {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  margin-top: 14px;
  font-size: 13px;
  color: var(--gray-500);
}
.pager button {
  border: 1px solid var(--gray-200);
  background: var(--bg-card);
  border-radius: 8px;
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  color: var(--gray-700);
}
.pager button:disabled {
  opacity: 0.5;
  cursor: default;
}
@media (max-width: 1100px) {
  .pill-grid,
  .impactos-row { grid-template-columns: 1fr; }
}
</style>
