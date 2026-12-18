<script setup lang="ts">
import { computed } from 'vue'
import { fmtNum } from '../utils/columnas'
import type { ColDef } from '../utils/columnas'
import { exportarTablaExcel } from '../utils/exportar'
import { copiarTsv, copiarTexto } from '../utils/copiar'
import { ondApiUrl } from '../api/ond'

/* ═══════════════════════════════════════════════════════════════════
   Mapa de calor TIPO TABLA (filas × columnas con celdas coloreadas).
   Modos:
     · 'num' — escala global (máx. de toda la matriz), comparación real
               entre celdas. Totales por fila/columna activados.
     · 'col' — escala por columna (intensidad RELATIVA dentro de cada
               columna/indicador). Sin totales (mezcla unidades).
     · 'pct' — fijo 0–100 (coberturas). Sin totales.
   Escala de color: ámbar→rojo (igual que los mapas OND); pct verde.
   Incluye Excel .xlsx + Copiar TSV + Copiar URL API de la matriz tal
   cual se ve (nulls como vacío).
   ═══════════════════════════════════════════════════════════════════ */
const props = withDefaults(defineProps<{
  titulo: string
  sub?: string
  unidad: string
  filas: string[]
  columnas: string[]
  matriz: (number | null)[][]
  modo?: 'num' | 'col' | 'pct'
  conTotales?: boolean
  etiquetaFila?: string
  endpoint?: string
  query?: () => Record<string, any>
  textoVacio?: string
  decimales?: number
}>(), {
  modo: 'num', conTotales: undefined, etiquetaFila: '', endpoint: '', query: undefined,
  textoVacio: 'Sin datos para la matriz con los filtros actuales.', decimales: 0
})

const RAMPA = ['#FEF3C7', '#FDE68A', '#FBBF24', '#F59E0B', '#DC2626', '#991B1B']
const RAMPA_PCT = ['#F8FAFC', '#D1FAE5', '#6EE7B7', '#10B981', '#047857']
const COL_NULO = '#fafafa'

const autoTotales = computed(() => props.conTotales ?? props.modo === 'num')

const maxGlobal = computed(() => {
  let m = 0
  for (const fila of props.matriz) for (const v of fila) if (v != null && v > m) m = v
  return m
})
const maxCol = computed(() =>
  props.columnas.map((_, j) => {
    let m = 0
    for (const fila of props.matriz) { const v = fila[j]; if (v != null && v > m) m = v }
    return m
  })
)

function nivel(v: number | null, max: number): number {
  if (v == null) return -1
  if (props.modo === 'pct') {
    if (v <= 0) return 0
    if (v <= 25) return 1
    if (v <= 50) return 2
    if (v <= 75) return 3
    return 4
  }
  if (max <= 0) return -1
  const t = Math.sqrt(v / max) /* raíz: reparte mejor las colas sesgadas */
  if (t <= 0.25) return 0
  if (t <= 0.45) return 1
  if (t <= 0.65) return 2
  if (t <= 0.82) return 3
  if (t < 1) return 4
  return 5
}

function estiloCelula(v: number | null, j: number): Record<string, string> {
  const max = props.modo === 'col' ? maxCol.value[j] : maxGlobal.value
  const n = nivel(v, max)
  if (n === -1) return { background: COL_NULO, color: '#cbd5e1' }
  const rampa = props.modo === 'pct' ? RAMPA_PCT : RAMPA
  const bg = rampa[Math.min(n, rampa.length - 1)]
  const oscuro = props.modo === 'pct' ? n >= 3 : n >= 3
  return { background: bg, color: oscuro ? '#fff' : '#422006', fontWeight: n >= 3 ? '700' : '500' }
}

function txt(v: number | null): string {
  if (v == null) return '·'
  if (props.modo === 'pct') return `${v.toLocaleString('es-BO', { maximumFractionDigits: 1 })}%`
  return props.decimales ? v.toLocaleString('es-BO', { maximumFractionDigits: props.decimales }) : fmtNum(v)
}

function totalNumericos(vals: Array<number | null>): number | null {
  let total: number | null = null
  for (const v of vals) {
    if (v === null || v === undefined) continue
    total = (total ?? 0) + v
  }
  return total
}

const totalesFila = computed(() => props.matriz.map(f => totalNumericos(f)))
const totalesCol = computed(() => props.columnas.map((_, j) => totalNumericos(props.matriz.map(f => f[j] ?? null))))
const granTotal = computed(() => totalNumericos(totalesFila.value as Array<number | null>))

/* ── Salida tabular (Excel/TSV): la matriz tal cual ────────────────── */
const colsExport = computed<ColDef[]>(() => {
  const c: ColDef[] = [{ key: '__fila', label: props.etiquetaFila || 'Fila', wch: 26, get: (r: any) => r.__f }]
  for (let j = 0; j < props.columnas.length; j++) {
    c.push({ key: 'c' + j, label: props.columnas[j], tipo: 'num', get: (r: any) => (r.__v[j] == null ? '' : r.__v[j]) })
  }
  if (autoTotales.value) c.push({ key: '__tot', label: 'Total', tipo: 'num', get: (r: any) => r.__t })
  return c
})
const rowsExport = computed(() =>
  props.filas.map((f, i) => ({ __f: f, __v: props.matriz[i], __t: totalesFila.value[i] }))
)

function descargarExcel() {
  exportarTablaExcel({ titulo: props.titulo, subtitulo: props.sub || '', cols: colsExport.value, rows: rowsExport.value })
}
async function copiar() { await copiarTsv(colsExport.value, rowsExport.value) }
async function copiarUrl() { await copiarTexto(ondApiUrl(props.endpoint || '', props.query ? props.query() : {})) }
</script>

<template>
  <section class="heat-card">
    <header class="heat-head">
      <div class="heat-titulos">
        <h3>{{ titulo }}</h3>
        <span v-if="sub" class="heat-sub">{{ sub }}</span>
      </div>
      <div class="head-r">
        <slot name="acciones" />
        <div class="heat-actions">
          <button class="pbtn pbtn-xls" :disabled="!filas.length" @click="descargarExcel" title="Descargar la matriz en Excel (.xlsx)">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>Excel
          </button>
          <button class="pbtn" :disabled="!filas.length" @click="copiar" title="Copiar la matriz (TSV) y pegar en Excel/SPSS/R">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copiar
          </button>
          <button v-if="endpoint" class="pbtn" @click="copiarUrl" title="Copiar la URL pública de la API que alimenta esta matriz">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>URL API
          </button>
        </div>
      </div>
    </header>

    <div v-if="filas.length" class="heat-scroll">
      <table class="heat">
        <thead>
          <tr>
            <th class="h-fila">{{ etiquetaFila || '\u00a0' }}</th>
            <th v-for="c in columnas" :key="c" class="h-col" :title="c">{{ c }}</th>
            <th v-if="autoTotales" class="h-col h-total">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(f, i) in filas" :key="f">
            <td class="h-fila" :title="f">{{ f }}</td>
            <td v-for="(c, j) in columnas" :key="c + j" class="h-cel" :style="estiloCelula(matriz[i]?.[j], j)"
                :title="`${f} · ${c}: ${matriz[i]?.[j] == null ? 'sin datos' : txt(matriz[i]![j])}${modo === 'num' ? ' ' + unidad : ''}`">
              {{ txt(matriz[i]?.[j] ?? null) }}
            </td>
            <td v-if="autoTotales" class="h-cel h-total-col">{{ txt(totalesFila[i]) }}</td>
          </tr>
        </tbody>
        <tfoot v-if="autoTotales && filas.length > 1">
          <tr>
            <td class="h-fila"><strong>Total</strong></td>
            <td v-for="(c, j) in columnas" :key="'t' + c" class="h-cel h-total-col"><strong>{{ txt(totalesCol[j]) }}</strong></td>
            <td class="h-cel h-total-col"><strong>{{ txt(granTotal) }}</strong></td>
          </tr>
        </tfoot>
      </table>
    </div>
    <div v-else class="heat-vacio">{{ textoVacio }}</div>

    <footer class="heat-foot">
      <span class="foot-unidad">{{ unidad }}</span>
      <span class="foot-escala">
        <template v-if="modo === 'pct'">
          <i class="sw" v-for="(c, i) in RAMPA_PCT" :key="i" :style="{ background: c }"></i> 0% → 100%
        </template>
        <template v-else>
          <i class="sw" v-for="(c, i) in RAMPA" :key="i" :style="{ background: c }"></i>
          {{ modo === 'col' ? 'menor → mayor intensidad (dentro de cada columna)' : `menor → mayor (${unidad})` }}
        </template>
      </span>
      <span class="foot-nulo"><i class="sw" :style="{ background: COL_NULO, borderColor: '#e2e8f0' }"></i> sin datos (·)</span>
    </footer>
  </section>
</template>

<style scoped>
.heat-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; }
.heat-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.heat-titulos { display: flex; flex-direction: column; gap: 1px; }
.heat-titulos h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
.heat-sub { font-size: 11px; color: var(--gray-500, #64748b); }
.head-r { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.heat-actions { display: flex; gap: 5px; flex-wrap: wrap; }
.pbtn { display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; font-size: 11.5px; font-weight: 600; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 7px; background: #fff; color: var(--gray-600, #475569); cursor: pointer; }
.pbtn:hover:not(:disabled) { border-color: var(--primary, #1A365D); color: var(--primary, #1A365D); background: var(--primary-50, #EFF6FF); }
.pbtn:disabled { opacity: .45; cursor: not-allowed; }
.pbtn-xls { color: #15803d; border-color: #bbf7d0; background: #f0fdf4; }
.pbtn-xls:hover:not(:disabled) { background: #dcfce7; border-color: #15803d; color: #15803d; }
.heat-scroll { overflow-x: auto; }
table.heat { border-collapse: collapse; width: 100%; font-size: 11.5px; }
th, td.heat-cel { border: 1px solid #eef2f7; }
.heat th { background: #f8fafc; color: var(--gray-500, #64748b); font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .02em; padding: 7px 9px; white-space: nowrap; max-width: 150px; overflow: hidden; text-overflow: ellipsis; }
.heat .h-fila { text-align: left; position: sticky; left: 0; z-index: 2; background: #fff; min-width: 150px; max-width: 220px; }
thead .h-fila { background: #f8fafc; z-index: 3; }
.heat td.h-fila { font-weight: 600; color: var(--gray-700, #334155); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 220px; }
.heat .h-col { text-align: center; }
.heat .h-cel { text-align: right; padding: 6px 9px; font-variant-numeric: tabular-nums; min-width: 56px; transition: filter .1s; }
.heat td.h-cel:hover { filter: brightness(0.93); }
.heat .h-total { background: #f1f5f9 !important; }
.heat .h-total-col { background: #f8fafc; color: var(--gray-700, #334155) !important; font-weight: 700; }
.heat-vacio { text-align: center; color: var(--gray-400, #94a3b8); font-size: 12.5px; padding: 26px 0; }
.heat-foot { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-top: 10px; padding-top: 8px; border-top: 1px dashed var(--gray-200, #e2e8f0); font-size: 10.5px; color: var(--gray-500, #64748b); }
.foot-unidad { font-weight: 700; color: var(--gray-700, #334155); }
.foot-escala { display: inline-flex; align-items: center; gap: 4px; }
.foot-nulo { display: inline-flex; align-items: center; gap: 4px; }
.sw { display: inline-block; width: 14px; height: 10px; border-radius: 2px; border: 1px solid rgba(0,0,0,.08); }
</style>
