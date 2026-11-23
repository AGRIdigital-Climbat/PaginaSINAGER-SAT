<template>
  <div class="tab-datos">
    <div class="datos-header">
      <div class="datos-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="text" v-model="search" :placeholder="searchPlaceholder" class="input" />
      </div>
      <div class="datos-info">
        <span>{{ sorted.length }} de {{ mode === 'full' ? store.totalRegistros : baseRows.length }} {{ mode === 'items' ? 'ítems' : 'registros' }}</span>
        <div v-if="mode === 'full'" class="cols-wrap">
          <button class="btn btn-ghost btn-sm" :class="{ 'btn-active': columnasAbierta }" @click="columnasAbierta = !columnasAbierta" title="Personalizar columnas">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
            Columnas ({{ cols.length }})
          </button>
          <template v-if="columnasAbierta">
            <div class="cols-backdrop" @click="columnasAbierta = false"></div>
            <div class="cols-panel" @click.stop>
              <div class="cols-presets">
                <button v-for="p in PRESETS" :key="p.label" class="cols-preset" @click="aplicarPreset(p)">{{ p.label }}</button>
              </div>
              <div v-for="g in GRUPOS" :key="g.label" class="cols-group">
                <div class="cols-group-title">{{ g.label }} ({{ contados(g) }})</div>
                <label v-for="k in g.keys" :key="k" class="cols-item">
                  <input type="checkbox" :checked="colSet.has(k)" @change="toggleCol(k)" />
                  {{ labelDe(k) }}
                </label>
              </div>
            </div>
          </template>
        </div>
        <button class="btn btn-ghost btn-sm" @click="exportarCSV">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          CSV
        </button>
        <button class="btn btn-primary btn-sm" @click="exportar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          Exportar
        </button>
      </div>
    </div>

    <div v-if="kpiInfo" class="kpi-banner">
      <span class="kpi-banner-title">{{ kpiInfo.titulo }} — {{ kpiInfo.num.toLocaleString('es-BO') }}</span>
      <span class="muted">({{ baseRows.length }} {{ mode === 'items' ? 'ítems' : 'reportes' }})</span>
      <button class="btn btn-ghost btn-sm" @click="store.clearKpi()">Ver todas las localidades</button>
    </div>

    <div class="tabla-card">
      <div v-if="store.isLoadingSecciones" class="loading-overlay">
        <div class="loading-spinner"></div>
      </div>
      <div class="tabla-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th v-for="c in cols" :key="c.key" :class="c.fmt === 'num' ? 'num' : ''" @click="sort(c.key)">
                {{ c.label }} {{ caret(c.key) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in paginated" :key="row.id">
              <template v-for="c in cols" :key="c.key">
                <td v-if="c.fmt === 'num'" class="num">{{ num(row[c.key]) }}</td>
                <td v-else-if="c.fmt === 'date'">{{ formatDate(row[c.key]) }}</td>
                <td v-else-if="c.fmt === 'badge'">
                  <span class="badge" :class="badgeClass(c.key, row[c.key])">{{ badgeText(row[c.key]) }}</span>
                </td>
                <td v-else :class="c.key === 'localidad' ? 'fw600' : ''">{{ row[c.key] || '-' }}</td>
              </template>
            </tr>
            <tr v-if="mode === 'kpi'" class="footer-total">
              <td v-for="c in cols" :key="c.key" :class="c.fmt === 'num' ? 'num' : ''">
                {{ c.fmt === 'num' ? fmtTotal(c.key) : (c.key === 'localidad' ? 'Total' : '') }}
              </td>
            </tr>
            <tr v-if="!paginated.length && !store.isLoadingSecciones">
              <td :colspan="cols.length" class="empty-row">Sin registros. Cargue evaluaciones o limpie los filtros.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pagination" v-if="totalPages > 1">
        <label class="page-size">
          Filas por página:
          <select v-model.number="perPage" @change="page = 1" class="input page-size-select">
            <option v-for="n in PAGE_OPTS" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <button class="btn btn-ghost btn-sm" :disabled="page === 1" @click="page = 1">«</button>
        <button class="btn btn-ghost btn-sm" :disabled="page === 1" @click="page--">‹</button>
        <span class="page-info">{{ page }} / {{ totalPages }}</span>
        <button class="btn btn-ghost btn-sm" :disabled="page === totalPages" @click="page++">›</button>
        <button class="btn btn-ghost btn-sm" :disabled="page === totalPages" @click="page = totalPages">»</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useDashboardEdanStore } from '../../stores/dashboardEdan'
import { ESTADO_BADGE } from '../../utils/estados'
import { LOCALIDADES_COLS } from '../../utils/columnasEdan'
import { parseFechaLocal } from '../../utils/fechas'
import * as XLSX from 'xlsx'
import { exportDashboardToExcel, exportarCsv } from '../../utils/exportExcelEdan'

const store = useDashboardEdanStore()

interface Col {
  key: string
  label: string
  fmt: 'text' | 'num' | 'date' | 'badge'
}

const FULL_COLS: Col[] = LOCALIDADES_COLS

const KPI_COLS: Col[] = [
  { key: 'localidad', label: 'Localidad', fmt: 'text' },
  { key: 'municipio', label: 'Municipio', fmt: 'text' },
  { key: 'tipoEvento', label: 'Tipo evento', fmt: 'badge' },
  { key: 'fechaEvento', label: 'Fecha', fmt: 'date' },
  { key: 'estado', label: 'Estado', fmt: 'badge' },
  { key: 'poblacion', label: 'Población', fmt: 'num' },
  { key: 'familiasAfectadas', label: 'Fam. afect.', fmt: 'num' },
  { key: 'familiasDamnificadas', label: 'Fam. damnif.', fmt: 'num' },
  { key: 'items', label: 'Ítems', fmt: 'num' },
  { key: 'fotos', label: 'Fotos', fmt: 'num' }
]

const ITEM_COLS: Col[] = [
  { key: 'localidad', label: 'Localidad', fmt: 'text' },
  { key: 'municipio', label: 'Municipio', fmt: 'text' },
  { key: 'tipoEvento', label: 'Tipo evento', fmt: 'badge' },
  { key: 'fechaEvento', label: 'Fecha', fmt: 'date' },
  { key: 'pillLabel', label: 'Píldora', fmt: 'text' },
  { key: 'seccionLabel', label: 'Sección', fmt: 'text' },
  { key: 'detalle', label: 'Detalle', fmt: 'text' },
  { key: 'fotos', label: 'Fotos', fmt: 'num' }
]

const TOT_COLS = ['items', 'poblacion', 'familiasAfectadas', 'familiasDamnificadas', 'fotos']
// 9 grupos (`grup_*`) + 14 flags de sección (`imp_*`), en orden grupo → sus imps.
const GRUPOS_IMPACTO: { label: string; keys: string[] }[] = [
  { label: 'Impacto — Población', keys: ['grupPoblacion', 'impPoblacion', 'impPrimeraRespuesta'] },
  { label: 'Impacto — Salud', keys: ['grupSalud', 'impSalud', 'impNecesidadSalud'] },
  { label: 'Impacto — Infraestructura', keys: ['grupInfraestructura', 'impVias', 'impInfraPublica'] },
  { label: 'Impacto — Servicios', keys: ['grupServicios', 'impServicios'] },
  { label: 'Impacto — Educación', keys: ['grupEducacion', 'impEducacion'] },
  { label: 'Impacto — Vivienda', keys: ['grupVivienda', 'impVivienda'] },
  { label: 'Impacto — Agropecuario', keys: ['grupAgropecuario', 'impAgricultura', 'impPecuario', 'impInfraProductiva'] },
  { label: 'Impacto — Protección', keys: ['grupProteccion', 'impProteccion'] },
  { label: 'Impacto — Necesidades', keys: ['grupNecesidades', 'impNecesidadHumanitaria'] }
]
const IMP_KEYS = GRUPOS_IMPACTO.flatMap(g => g.keys)
const METRIC_KEYS = ['saludEstablecimientos', 'viasKm', 'infraPublica', 'educacion', 'serviciosBasicos', 'viviendasParcial', 'viviendasTotal', 'hectareasAfectadas', 'hectareasPerdidas', 'animalesAfectados', 'animalesMuertos', 'infraProductiva', 'gruposVulnerables', 'primeraRespuesta', 'necesidadSalud', 'necesidadHumanitaria']
const IDENT_KEYS = ['localidad', 'idEdan', 'uuid', 'departamento', 'codigoIneDepartamento', 'provincia', 'codigoIneProvincia', 'municipio', 'codigoIneMunicipio', 'tipoLocalidad']
const GEN_KEYS = ['tipoEvento', 'fechaEvento', 'fechaLlenado', 'estado', 'usuario']

const GRUPOS: { label: string; keys: string[] }[] = [
  { label: 'Identificación', keys: IDENT_KEYS },
  { label: 'Información general', keys: GEN_KEYS },
  { label: 'Totales', keys: TOT_COLS },
  ...GRUPOS_IMPACTO,
  { label: 'Métricas y respuestas', keys: METRIC_KEYS }
]

const PRESETS: { label: string; keys: string[] }[] = [
  { label: 'Todas', keys: FULL_COLS.map(c => c.key) },
  { label: 'Esenciales', keys: [...IDENT_KEYS, ...GEN_KEYS, ...TOT_COLS] },
  { label: 'Impactos', keys: ['localidad', 'municipio', 'departamento', 'tipoEvento', 'fechaEvento', ...IMP_KEYS, ...METRIC_KEYS] }
]

const COL_SC_KEY = 'edan-datos-columnas-full'
const GEO_INE_KEYS = ['codigoIneMunicipio', 'codigoIneDepartamento', 'codigoIneProvincia']
// Claves nuevas en v3 (uuid EDAN local + los 9 grup_*): se añaden a sets guardados
// por versiones anteriores, que nunca las ofrecieron.
const NUEVAS_KEYS_V3 = ['uuid', 'grupPoblacion', 'grupSalud', 'grupInfraestructura', 'grupServicios', 'grupEducacion', 'grupVivienda', 'grupAgropecuario', 'grupProteccion', 'grupNecesidades']

function cargarSetCols(): Set<string> {
  try {
    const raw = localStorage.getItem(COL_SC_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      // Formato v1: array plano de claves (set guardado antes de agregar columnas INE).
      if (Array.isArray(parsed) && parsed.length) {
        const set = new Set<string>(parsed.filter((k: string) => FULL_COLS.some(c => c.key === k)))
        GEO_INE_KEYS.forEach(k => { if (FULL_COLS.some(c => c.key === k)) set.add(k) })
        NUEVAS_KEYS_V3.forEach(k => { if (FULL_COLS.some(c => c.key === k)) set.add(k) })
        return set
      }
      // Formato v2/v3: { v, keys } — respeta lo que el usuario ocultó; v3 agrega
      // las claves nuevas (el usuario nunca pudo ocultarlas porque no existían).
      if (parsed && Array.isArray(parsed.keys)) {
        const set = new Set<string>(parsed.keys.filter((k: string) => FULL_COLS.some(c => c.key === k)))
        if (Number(parsed.v ?? 2) < 3) {
          NUEVAS_KEYS_V3.forEach(k => { if (FULL_COLS.some(c => c.key === k)) set.add(k) })
        }
        return set
      }
    }
  } catch { /* ignore */ }
  return new Set(FULL_COLS.map(c => c.key))
}

const columnasAbierta = ref(false)
const colSet = ref<Set<string>>(cargarSetCols())

function guardarSetCols() {
  try { localStorage.setItem(COL_SC_KEY, JSON.stringify({ v: 3, keys: [...colSet.value] })) } catch { /* ignore */ }
}

function toggleCol(key: string) {
  const s = new Set(colSet.value)
  if (s.has(key)) {
    if (s.size === 1) return
    s.delete(key)
  } else {
    s.add(key)
  }
  colSet.value = s
  guardarSetCols()
  page.value = 1
}

function aplicarPreset(p: { keys: string[] }) {
  colSet.value = new Set(p.keys)
  guardarSetCols()
  page.value = 1
}

function labelDe(key: string): string {
  return FULL_COLS.find(c => c.key === key)?.label ?? key
}

function contados(g: { keys: string[] }): number {
  return g.keys.filter(k => colSet.value.has(k)).length
}

const search = ref('')
const sortKey = ref('fechaEvento')
const sortDir = ref<-1 | 1>(-1)
const page = ref(1)
const PAGE_OPTS = [10, 15, 20, 50, 100]
const perPage = ref(10)

const mode = computed<'full' | 'kpi' | 'items'>(() => {
  if (store.activeKpi === 'items') return 'items'
  if (store.activeKpi) return 'kpi'
  return 'full'
})

const cols = computed<Col[]>(() => {
  if (mode.value === 'items') return ITEM_COLS
  if (mode.value === 'kpi') return KPI_COLS
  return FULL_COLS.filter(c => colSet.value.has(c.key))
})

const searchPlaceholder = computed(() => {
  if (mode.value === 'items') return 'Buscar localidad, sección o detalle...'
  return 'Buscar localidad, municipio, provincia, tipo de evento...'
})

const kpiInfo = computed(() => {
  const t = store.kpisDashboard
  switch (store.activeKpi) {
    case 'evaluaciones': return { titulo: 'Evaluaciones reportadas', col: null as string | null, num: t.evaluaciones, filtro: null as ((r: any) => boolean) | null }
    case 'items': return { titulo: 'Ítems de daño', col: null, num: t.items, filtro: null }
    case 'poblacion': return { titulo: 'Población afectada', col: 'poblacion', num: t.poblacion, filtro: (r: any) => r.poblacion > 0 }
    case 'familiasAfectadas': return { titulo: 'Familias afectadas', col: 'familiasAfectadas', num: t.familiasAfectadas, filtro: (r: any) => r.familiasAfectadas > 0 }
    case 'familiasDamnificadas': return { titulo: 'Familias damnificadas', col: 'familiasDamnificadas', num: t.familiasDamnificadas, filtro: (r: any) => r.familiasDamnificadas > 0 }
    case 'fotos': return { titulo: 'Fotos evidencia', col: 'fotos', num: t.fotos, filtro: (r: any) => r.fotos > 0 }
    default: return null
  }
})

function nombreDe(o: any): string {
  return typeof o === 'object' && o ? (o.nombre ?? '') : ''
}

const baseRows = computed<any[]>(() => {
  if (mode.value === 'items') {
    return store.todosItems.map(it => ({
      id: `${it.doc.idEdanLocalidad ?? ''}_${it.pillId}_${it.seccionLabel}_${it.idx}`,
      localidad: it.doc.localidad ?? '',
      municipio: nombreDe(it.doc.municipio),
      tipoEvento: it.doc.tipoEvento?.nombre || '',
      fechaEvento: it.doc.fechaEvento ?? '',
      pillLabel: it.pillLabel,
      seccionLabel: it.seccionLabel,
      detalle: it.detalle,
      fotos: it.fotos
    }))
  }
  const rows = store.localidadesPlanas as any[]
  if (mode.value === 'kpi' && kpiInfo.value?.filtro) return rows.filter(kpiInfo.value.filtro)
  return rows
})

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return baseRows.value
  return baseRows.value.filter(r => cols.value.some(c => String(r[c.key] ?? '').toLowerCase().includes(q)))
})

const sorted = computed(() => {
  return [...filtered.value].sort((a: any, b: any) => {
    const va = a[sortKey.value] ?? ''
    const vb = b[sortKey.value] ?? ''
    if (!Number.isNaN(Number(va)) && !Number.isNaN(Number(vb)) && va !== '' && vb !== '') return (Number(va) - Number(vb)) * sortDir.value
    return String(va).localeCompare(String(vb), 'es') * sortDir.value
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(sorted.value.length / perPage.value)))
const paginated = computed(() => {
  const start = (page.value - 1) * perPage.value
  return sorted.value.slice(start, start + perPage.value)
})

function caret(key: string): string {
  if (sortKey.value !== key) return ''
  return sortDir.value === 1 ? '↑' : '↓'
}

function sort(key: string) {
  if (sortKey.value === key) { sortDir.value = sortDir.value === 1 ? -1 : 1 }
  else { sortKey.value = key; sortDir.value = key === 'localidad' || key === 'pillLabel' || key === 'seccionLabel' || key === 'detalle' ? 1 : -1 }
  page.value = 1
}

function num(v: any): number {
  return Number(v) || 0
}

function fmtTotal(key: string): string {
  const total = sorted.value.reduce((s, r) => s + num(r[key]), 0)
  return total.toLocaleString('es-BO')
}

function estadoClass(estado?: string): string {
  return ESTADO_BADGE[estado || ''] || 'badge-gray'
}

function badgeText(val: any): string {
  if (val === true || val === 'true') return '✓'
  if (val === false || val === 'false') return 'No'
  return val || '-'
}

function badgeClass(key: string, val: any): string {
  if (key === 'estado') return estadoClass(val)
  if (val === true || val === 'true') return 'badge-true'
  return 'badge-gray'
}

function formatDate(d: string): string {
  if (!d) return '-'
  const date = parseFechaLocal(d)
  if (Number.isNaN(date.getTime())) return d
  return date.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

function exportar() {
  if (mode.value === 'items') {
    const aoa = [ITEM_COLS.map(c => c.label), ...sorted.value.map((r: any) => ITEM_COLS.map(c => r[c.key]))]
    const ws = XLSX.utils.aoa_to_sheet(aoa)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Ítems')
    XLSX.writeFile(wb, 'items_dano_edan.xlsx')
    return
  }
  exportDashboardToExcel({ localidades: sorted.value as any }, 'base_datos_edan.xlsx')
}

function exportarCSV() {
  const headers = cols.value.map(c => c.label)
  const keys = cols.value.map(c => c.key)
  const rows = sorted.value.map((r: any) => keys.map(k => r[k] as any))
  exportarCsv(mode.value === 'items' ? 'items_dano_edan.csv' : 'base_datos_edan.csv', headers, rows)
}

watch(() => store.activeKpi, () => {
  page.value = 1
  if (store.activeKpi === 'items') { sortKey.value = 'pillLabel'; sortDir.value = 1 }
  else if (store.activeKpi === 'evaluaciones') { sortKey.value = 'fechaEvento'; sortDir.value = -1 }
  else if (kpiInfo.value?.col) { sortKey.value = kpiInfo.value.col; sortDir.value = -1 }
  else { sortKey.value = 'fechaEvento'; sortDir.value = -1 }
})

watch(() => store.localidadesPlanas, () => { page.value = 1 })
watch(search, () => { page.value = 1 })
</script>

<style scoped>
.tab-datos {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.badge-true { background: #dcfce7; color: #166534; font-weight: 600; }
.datos-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.datos-search {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 0 12px;
  flex: 1;
  max-width: 420px;
}
.datos-search .input {
  border: none;
  outline: none;
  padding: 10px 0;
  background: transparent;
  font-size: 13px;
  flex: 1;
}
.datos-info {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--gray-500);
  font-size: 13px;
}
.cols-wrap { position: relative; display: inline-block; }
.btn-active { border-color: var(--primary) !important; color: var(--primary) !important; background: var(--primary-50) !important; }
.cols-backdrop { position: fixed; inset: 0; z-index: 40; }
.cols-panel {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 41;
  width: 400px;
  max-width: 90vw;
  max-height: 70vh;
  overflow-y: auto;
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.12);
  padding: 12px;
}
.cols-presets {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--gray-100);
  margin-bottom: 6px;
}
.cols-preset {
  border: 1px solid var(--gray-200);
  background: var(--bg-card);
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-600);
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;
}
.cols-preset:hover { border-color: var(--primary); color: var(--primary); }
.cols-group { margin-bottom: 4px; }
.cols-group-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gray-400);
  margin: 10px 0 2px;
}
.cols-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  padding: 4px 6px;
  border-radius: 6px;
  cursor: pointer;
  color: var(--gray-700);
}
.cols-item:hover { background: var(--gray-50); }
.cols-item input { accent-color: var(--primary); }
.kpi-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 12px 16px;
}
.kpi-banner-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--gray-900);
}
.tabla-card {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
  position: relative;
}
.tabla-scroll { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th {
  text-align: left;
  padding: 12px 14px;
  font-weight: 600;
  color: var(--gray-600);
  border-bottom: 2px solid var(--gray-200);
  cursor: pointer;
  white-space: nowrap;
  user-select: none;
  position: sticky;
  top: 0;
  background: var(--bg-card);
  z-index: 1;
}
.data-table th:hover { color: var(--primary); }
.data-table td { padding: 10px 14px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); white-space: nowrap; }
.data-table .num { text-align: right; font-variant-numeric: tabular-nums; }
.data-table .fw600 { font-weight: 600; color: var(--gray-900); }
.data-table tbody tr:hover { background: var(--gray-50); }
.footer-total { background: var(--gray-50); }
.footer-total td {
  font-weight: 700;
  color: var(--gray-900);
  border-top: 2px solid var(--gray-200);
}
.empty-row { text-align: center; color: var(--gray-400); padding: 48px !important; }
.pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px;
  border-top: 1px solid var(--gray-100);
}
.page-size {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--gray-500);
  margin-right: auto;
}
.page-size-select {
  padding: 4px 8px;
  border: 1px solid var(--gray-200);
  border-radius: 6px;
  font-size: 12px;
  background: var(--bg-card);
  color: var(--gray-700);
}
.page-info {
  font-size: 13px;
  color: var(--gray-500);
  margin: 0 8px;
}
.loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255,255,255,0.8);
  z-index: 2;
}
</style>