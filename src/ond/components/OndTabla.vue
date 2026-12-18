<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ondApiUrl } from '../api/ond'
import { fmtNum, fmtPct, fmtFecha, numberOrNull, valorDe } from '../utils/columnas'
import type { ColDef } from '../utils/columnas'
import { exportarTablaExcel } from '../utils/exportar'
import { copiarTsv, copiarTexto } from '../utils/copiar'

/* ═══════════════════════════════════════════════════════════════════
   Tabla genérica OND. Cada tabla del dashboard lleva su propia barra:
   Excel (.xlsx real) · Copiar TSV (pegar directo en Excel/SPSS/R) ·
   Copiar URL API (GET público con los filtros actuales) · Abrir JSON.
   Orden por columna y paginación client-side.
   ═══════════════════════════════════════════════════════════════════ */
const props = withDefaults(defineProps<{
  titulo: string
  cols: ColDef[]
  rows: any[]
  /** Ruta del endpoint OND, p. ej. '/afectacion/por-departamento'. */
  endpoint: string
  /** Query actual aplicada (para la URL pública y el Excel). */
  query?: () => Record<string, any>
  cargando?: boolean
  error?: string
  subtitulo?: string
  vacioTexto?: string
  paginado?: boolean
  tamPagina?: number
  /** Ocultar la barra de acciones (tablas anidadas pequeñas). */
  sinBarra?: boolean
}>(), {
  query: undefined, cargando: false, error: '', subtitulo: '',
  vacioTexto: 'Sin registros con los filtros actuales.',
  paginado: true, tamPagina: 25, sinBarra: false
})

const emit = defineEmits<{ (e: 'fila-click', fila: any): void }>()

/* ── Orden ─────────────────────────────────────────────────────────── */
const sortKey = ref('')
const sortAsc = ref(false)

function ordenarPor(col: ColDef) {
  if (sortKey.value === col.key) sortAsc.value = !sortAsc.value
  else { sortKey.value = col.key; sortAsc.value = col.tipo !== 'num' }
  pagina.value = 1
}

const filasOrdenadas = computed(() => {
  const rows = [...props.rows]
  if (!sortKey.value) return rows
  const col = props.cols.find(c => c.key === sortKey.value)
  if (!col) return rows
  rows.sort((a, b) => {
    const va = valorDe(col, a); const vb = valorDe(col, b)
    if (col.tipo === 'num' || col.tipo === 'pct') {
      const na = numberOrNull(va); const nb = numberOrNull(vb)
      return (na ?? -Infinity) - (nb ?? -Infinity)
    }
    if (col.tipo === 'fecha') return String(va || '').localeCompare(String(vb || ''))
    return String(va ?? '').localeCompare(String(vb ?? ''), 'es')
  })
  return sortAsc.value ? rows : rows.reverse()
})

/* ── Paginación client-side (SIEMPRE activa) ───────────────────────── */
const pagina = ref(1)
const porPagina = ref(props.tamPagina)
const totalPaginas = computed(() => Math.max(1, Math.ceil(filasOrdenadas.value.length / porPagina.value)))
const visible = computed(() => {
  if (!props.paginado) return filasOrdenadas.value
  const ini = (pagina.value - 1) * porPagina.value
  return filasOrdenadas.value.slice(ini, ini + porPagina.value)
})
function irA(p: number) { pagina.value = Math.min(Math.max(1, p), totalPaginas.value) }
function cambiarTamano() { pagina.value = 1 }
/* Si cambian los datos (filtros nuevos, recarga), volver a la página 1
   solo si la actual quedaría fuera del rango. */
watch(() => props.rows, () => {
  if ((pagina.value - 1) * porPagina.value >= filasOrdenadas.value.length) pagina.value = 1
})
const rango = computed(() => {
  const t = filasOrdenadas.value.length
  if (!t) return ''
  const ini = (pagina.value - 1) * porPagina.value + 1
  return `Mostrando ${ini}–${Math.min(ini + porPagina.value - 1, t)} de ${t.toLocaleString('es-BO')}`
})

/* ── Celdas ────────────────────────────────────────────────────────── */
function celda(col: ColDef, row: any): string {
  const v = valorDe(col, row)
  if (col.tipo === 'num' || col.tipo === 'pct') {
    /* `0` reportado se pinta; null/sin datos se pinta con guion (MD §7). */
    const n = numberOrNull(v)
    if (n === null) return v === '-' || v === '—' || v === null || v === undefined || v === '' ? '-' : String(v)
    return col.tipo === 'num' ? fmtNum(n) : fmtPct(n)
  }
  if (v === null || v === undefined || v === '') return ''
  if (col.tipo === 'fecha') return fmtFecha(v)
  return String(v)
}

/* ── Acciones de la barra ──────────────────────────────────────────── */
const feedback = ref('')
let fbTimer: ReturnType<typeof setTimeout> | null = null
function avisar(msg: string) {
  feedback.value = msg
  if (fbTimer) clearTimeout(fbTimer)
  fbTimer = setTimeout(() => { feedback.value = '' }, 2600)
}

function descargarExcel() {
  exportarTablaExcel({
    titulo: props.titulo,
    subtitulo: props.subtitulo || `Generado ${new Date().toLocaleString('es-BO')} · Fuente: OND`,
    cols: props.cols,
    rows: filasOrdenadas.value
  })
  avisar('Excel .xlsx descargado')
}

async function copiarTsvTabla() {
  const ok = await copiarTsv(props.cols, filasOrdenadas.value)
  avisar(ok ? `Datos copiados (${filasOrdenadas.value.length} filas) — pegue directo en Excel/SPSS/R` : 'No se pudo copiar')
}

function urlApi(): string {
  return ondApiUrl(props.endpoint, props.query ? props.query() : {})
}

async function copiarUrlApi() {
  const ok = await copiarTexto(urlApi())
  avisar(ok ? 'URL pública de la API copiada (GET sin token)' : 'No se pudo copiar la URL')
}

function abrirApi() {
  window.open(urlApi(), '_blank', 'noopener')
}
</script>

<template>
  <section class="ond-tabla-card">
    <header class="tabla-head">
      <div class="tabla-titulos">
        <h3>{{ titulo }}</h3>
        <span v-if="subtitulo" class="tabla-sub">{{ subtitulo }}</span>
        <div v-if="$slots.resumen" class="tabla-slot"><slot name="resumen" /></div>
      </div>
      <div v-if="!sinBarra" class="tabla-actions">
        <button class="tbtn tbtn-excel" :disabled="!rows.length" @click="descargarExcel" title="Descargar esta tabla en Excel (.xlsx)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          Excel
        </button>
        <button class="tbtn" :disabled="!rows.length" @click="copiarTsvTabla" title="Copiar la tabla al portapapeles (TSV) y pegar directo en Excel, LibreOffice, SPSS, Stata, R o Python">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          Copiar datos
        </button>
        <button class="tbtn" @click="copiarUrlApi" :title="urlApi()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
          Copiar URL API
        </button>
        <button class="tbtn tbtn-icon" @click="abrirApi" title="Abrir la respuesta JSON en una pestaña nueva">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
        </button>
      </div>
    </header>

    <transition name="fb">
      <div v-if="feedback" class="tabla-feedback">{{ feedback }}</div>
    </transition>

    <div v-if="error" class="tabla-error">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      {{ error }}
    </div>

    <div class="tabla-scroll" v-if="cargando || rows.length">
      <table>
        <thead>
          <tr>
            <th
              v-for="col in cols" :key="col.key"
              :class="{ 'th-num': col.tipo === 'num' || col.tipo === 'pct', 'th-ord': sortKey === col.key }"
              @click="ordenarPor(col)"
              :title="`Ordenar por ${col.label}`"
            >
              {{ col.label }}
              <span v-if="sortKey === col.key" class="ord-flecha">{{ sortAsc ? '▲' : '▼' }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="cargando" class="fila-cargando"><td :colspan="cols.length">Cargando…</td></tr>
          <tr v-for="(fila, i) in visible" :key="i" @click="emit('fila-click', fila)">
            <td v-for="col in cols" :key="col.key" :class="{ 'td-num': col.tipo === 'num' || col.tipo === 'pct' }">
              <span v-if="col.tipo === 'riesgo' && celda(col, fila)" class="badge" :class="'b-' + String(celda(col, fila)).toLowerCase()">{{ celda(col, fila) }}</span>
              <span v-else-if="col.tipo === 'etapa' && celda(col, fila)" class="badge b-etapa">{{ celda(col, fila) }}</span>
              <template v-else>{{ celda(col, fila) }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else-if="!error" class="tabla-vacio">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      {{ vacioTexto }}
    </div>

    <footer v-if="paginado && filasOrdenadas.length" class="tabla-pie">
      <span class="pie-rango">{{ rango }}</span>
      <div class="pag">
        <label class="pag-tam">
          Por página
          <select v-model.number="porPagina" class="pag-select" @change="cambiarTamano">
            <option :value="10">10</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
        </label>
        <button class="tpg" :disabled="pagina === 1" @click="irA(1)" title="Primera página">«</button>
        <button class="tpg" :disabled="pagina === 1" @click="irA(pagina - 1)" title="Página anterior">‹</button>
        <span class="tpg-info">{{ pagina }} / {{ totalPaginas }}</span>
        <button class="tpg" :disabled="pagina === totalPaginas" @click="irA(pagina + 1)" title="Página siguiente">›</button>
        <button class="tpg" :disabled="pagina === totalPaginas" @click="irA(totalPaginas)" title="Última página">»</button>
      </div>
    </footer>
  </section>
</template>

<style scoped>
.ond-tabla-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; overflow: hidden; }
.tabla-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 16px; border-bottom: 1px solid var(--gray-200, #e2e8f0); flex-wrap: wrap; }
.tabla-titulos { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.tabla-titulos h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
.tabla-sub { font-size: 11px; color: var(--gray-500, #64748b); }
.tabla-slot { display: flex; align-items: center; flex-wrap: wrap; margin-top: 3px; }
.tabla-actions { display: flex; gap: 6px; flex-wrap: wrap; }
.tbtn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; font-size: 12px; font-weight: 600; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 8px; background: #fff; color: var(--gray-600, #475569); cursor: pointer; transition: all .15s; }
.tbtn:hover:not(:disabled) { border-color: var(--primary, #1A365D); color: var(--primary, #1A365D); background: var(--primary-50, #EFF6FF); }
.tbtn:disabled { opacity: .45; cursor: not-allowed; }
.tbtn-excel { color: #15803d; border-color: #bbf7d0; background: #f0fdf4; }
.tbtn-excel:hover:not(:disabled) { background: #dcfce7; border-color: #15803d; color: #15803d; }
.tbtn-icon { padding: 6px 8px; }
.tabla-feedback { margin: 8px 16px 0; padding: 7px 12px; border-radius: 8px; background: #ecfdf5; border: 1px solid #a7f3d0; color: #047857; font-size: 12px; font-weight: 600; }
.fb-enter-active, .fb-leave-active { transition: opacity .3s; }
.fb-enter-from, .fb-leave-to { opacity: 0; }
.tabla-error { margin: 10px 16px; padding: 9px 12px; border-radius: 8px; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; font-size: 12px; font-weight: 600; display: flex; gap: 8px; align-items: center; }
.tabla-scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
thead th { position: sticky; top: 0; background: #f8fafc; border-bottom: 2px solid var(--gray-200, #e2e8f0); padding: 9px 12px; text-align: left; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .03em; color: var(--gray-500, #64748b); white-space: nowrap; cursor: pointer; user-select: none; }
thead th:hover { color: var(--primary, #1A365D); background: #eff6ff; }
thead th.th-num { text-align: right; }
thead th.th-ord { color: var(--primary, #1A365D); }
.ord-flecha { font-size: 9px; }
tbody td { padding: 8px 12px; border-bottom: 1px solid #f1f5f9; color: var(--gray-800, #1e293b); white-space: nowrap; }
tbody td.td-num { text-align: right; font-variant-numeric: tabular-nums; }
tbody tr:hover { background: #f8fafc; }
tbody tr { cursor: default; }
.fila-cargando td { text-align: center; color: var(--gray-400, #94a3b8); padding: 26px; font-style: italic; }
.tabla-vacio { display: flex; align-items: center; justify-content: center; gap: 9px; padding: 34px 16px; color: var(--gray-400, #94a3b8); font-size: 13px; }
.badge { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: capitalize; }
.b-alto { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
.b-medio, .b-moderado { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
.b-bajo { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
.b-etapa { background: var(--primary-50, #EFF6FF); color: var(--primary, #1A365D); border: 1px solid var(--primary-200, #BFDBFE); text-transform: none; }
.tabla-pie { display: flex; align-items: center; justify-content: space-between; padding: 10px 16px; border-top: 1px solid var(--gray-200, #e2e8f0); background: #f8fafc; flex-wrap: wrap; gap: 8px; }
.pie-rango { font-size: 12px; color: var(--gray-500, #64748b); font-weight: 500; }
.pag { display: flex; align-items: center; gap: 6px; }
.pag-tam { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: var(--gray-500, #64748b); margin-right: 8px; }
.pag-select { padding: 4px 6px; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 6px; font-size: 12px; background: #fff; color: var(--gray-700, #334155); cursor: pointer; }
.pag-select:focus { outline: none; border-color: var(--primary, #1A365D); }
.tpg { width: 28px; height: 28px; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 7px; background: #fff; cursor: pointer; font-size: 13px; color: var(--gray-600, #475569); }
.tpg:hover:not(:disabled) { border-color: var(--primary, #1A365D); color: var(--primary, #1A365D); }
.tpg:disabled { opacity: .4; cursor: not-allowed; }
.tpg-info { font-size: 12px; font-weight: 700; color: var(--gray-700, #334155); padding: 0 6px; }
</style>
