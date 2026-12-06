<script setup lang="ts">
import { computed, ref } from 'vue'
import { useOndStore } from '../../stores/ond'
import EdanConsolidadoTabla from '../../../components/edan/EdanConsolidadoTabla.vue'

/* Pestaña · EDAN consolidado: la misma tabla (espejo del PDF) de
   /sinagersat/edanmunicipal/consolidado, pero alimentada por el endpoint
   PÚBLICO GET /api/v2/ond/edanes/detallado. Respeta los filtros globales
   de la barra OND (departamento, municipio, evento, fechas) porque el
   store los traduce a los parámetros del endpoint al recargar la pestaña. */
const ond = useOndStore()

const query = ref('')
const tablaRef = ref<{ descargarExcel?: () => void } | null>(null)

function txt(v: any): string {
  if (v == null) return ''
  if (typeof v === 'string') return v
  return String(v?.nombre ?? v?.name ?? '')
}

/** Normaliza para comparar: minúsculas sin acentos. */
function normTxt(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/** Fila → cadenas buscables (código, municipio, departamento, evento). */
function busqueda(e: any): string {
  return [
    e?.codigoEdan ?? e?.codigo_edan,
    txt(e?.municipio),
    txt(e?.departamento),
    txt(e?.tipoEvento ?? e?.tipo_evento)
  ].filter(Boolean).join(' ').toLowerCase()
}

const filtrados = computed(() => {
  const q = normTxt(query.value.trim())
  return ond.edanes.filter((e) => !q || normTxt(busqueda(e)).includes(q))
})

/* ── Autocompletado del buscador (100 % en memoria, sin petición) ──
   Índice de valores únicos por categoría, con cuántos EDANs matchea
   cada uno. Mientras se escribe: códigos y municipios primero, luego
   departamentos y eventos; empiezan-antes tienen prioridad sobre
   contienen. Máximo 12 sugerencias. */
interface Sugerencia { cat: string; val: string; n: number }
const indice = computed(() => {
  const cats: Record<string, Map<string, number>> = {
    Código: new Map(), Municipio: new Map(), Departamento: new Map(), Evento: new Map()
  }
  for (const e of ond.edanes) {
    const cod = String(e?.codigoEdan ?? e?.codigo_edan ?? '')
    if (cod) cats['Código'].set(cod, (cats['Código'].get(cod) || 0) + 1)
    for (const [cat, v] of [['Municipio', txt(e?.municipio)], ['Departamento', txt(e?.departamento)], ['Evento', txt(e?.tipoEvento ?? e?.tipo_evento)]] as const) {
      if (v) cats[cat].set(v, (cats[cat].get(v) || 0) + 1)
    }
  }
  return cats
})

const abierto = ref(false)
const actIdx = ref(-1)

const sugerencias = computed<Sugerencia[]>(() => {
  const q = normTxt(query.value.trim())
  if (q.length < 2) return []
  const orden = ['Código', 'Municipio', 'Departamento', 'Evento']
  const out: Sugerencia[] = []
  for (const cat of orden) {
    for (const [val, n] of indice.value[cat]) {
      if (normTxt(val).includes(q)) out.push({ cat, val, n })
    }
  }
  out.sort((a, b) => {
    const sa = normTxt(a.val).startsWith(q) ? 0 : 1
    const sb = normTxt(b.val).startsWith(q) ? 0 : 1
    return sa - sb || a.val.localeCompare(b.val, 'es')
  })
  return out.slice(0, 12)
})

function elegir(s: Sugerencia) {
  query.value = s.val
  abierto.value = false
  actIdx.value = -1
}

function teclado(ev: KeyboardEvent) {
  if (ev.key === 'Escape') { abierto.value = false; return }
  if (!abierto.value || !sugerencias.value.length) return
  if (ev.key === 'ArrowDown') { ev.preventDefault(); abierto.value = true; actIdx.value = Math.min(actIdx.value + 1, sugerencias.value.length - 1) }
  else if (ev.key === 'ArrowUp') { ev.preventDefault(); actIdx.value = Math.max(actIdx.value - 1, 0) }
  else if (ev.key === 'Enter' && actIdx.value >= 0) { ev.preventDefault(); elegir(sugerencias.value[actIdx.value]) }
}

/** Trocea el valor en [antes, coincidente, después] para resaltar. */
function partes(val: string): [string, string, string] {
  const q = normTxt(query.value.trim())
  const i = q ? normTxt(val).indexOf(q) : -1
  if (i < 0) return [val, '', '']
  return [val.slice(0, i), val.slice(i, i + q.length), val.slice(i + q.length)]
}
</script>

<template>
  <div>
    <div class="edan-bar">
      <div class="edan-buscador">
        <input
          v-model="query"
          type="text"
          class="edan-input"
          placeholder="Buscar por código, municipio, departamento o evento…"
          autocomplete="off"
          role="combobox"
          :aria-expanded="abierto && sugerencias.length > 0"
          aria-controls="edan-sug-lista"
          @focus="abierto = true"
          @blur="abierto = false"
          @input="abierto = true; actIdx = -1"
          @keydown="teclado"
        />
        <ul v-if="abierto && sugerencias.length" id="edan-sug-lista" class="edan-sug">
          <li
            v-for="(s, i) in sugerencias"
            :key="s.cat + '|' + s.val"
            :class="{ 'edan-sug--act': i === actIdx }"
            @mousedown.prevent="elegir(s)"
            @mouseenter="actIdx = i"
          >
            <span class="edan-sug-cat" :data-cat="s.cat.toLowerCase()">{{ s.cat }}</span>
            <span class="edan-sug-txt"><template v-for="(p, pi) in partes(s.val)" :key="pi"><b v-if="pi === 1" class="edan-sug-hit">{{ p }}</b><template v-else>{{ p }}</template></template></span>
            <span class="edan-sug-n">{{ s.n }}</span>
          </li>
        </ul>
      </div>
      <button type="button" class="edan-excel" :disabled="!filtrados.length" @click="tablaRef?.descargarExcel?.()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
        Descargar Excel
      </button>
      <span class="edan-conteo">{{ filtrados.length }} de {{ ond.edanes.length }} EDAN(s)</span>
    </div>

    <div v-if="ond.estados.edanes?.cargando && !ond.edanes.length" class="edan-estado">
      Cargando EDANs…
    </div>
    <div v-else-if="ond.estados.edanes?.error" class="edan-estado edan-estado--err">
      No se pudo cargar la tabla: {{ ond.estados.edanes.error }}
    </div>
    <div v-else-if="!ond.edanes.length" class="edan-estado">
      Sin EDANs para los filtros y el período seleccionados. Amplíe el rango de fechas
      o use «Limpiar filtros».
    </div>
    <EdanConsolidadoTabla v-else ref="tablaRef" :edanes="filtrados" />
  </div>
</template>

<style scoped>
.edan-bar {
  display: flex;
  gap: 0.6rem;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 0.8rem;
}
.edan-input {
  border: 1px solid var(--gray-200, #e2e8f0);
  border-radius: 8px;
  padding: 7px 11px;
  font-size: 0.8rem;
  font-family: inherit;
  background: var(--white, #fff);
  color: var(--gray-800, #1e293b);
  min-width: 260px;
}
.edan-conteo { font-size: 0.74rem; color: var(--gray-500, #64748b); margin-left: auto; }

/* ── Autocompletado ── */
.edan-buscador { position: relative; }
.edan-sug {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 30;
  margin: 0;
  padding: 4px;
  list-style: none;
  background: var(--white, #fff);
  border: 1px solid var(--gray-200, #e2e8f0);
  border-radius: 10px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
  max-height: 300px;
  overflow-y: auto;
}
.edan-sug li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 7px;
  cursor: pointer;
  font-size: 0.78rem;
  color: var(--gray-800, #1e293b);
}
.edan-sug--act { background: var(--primary-50, #eff6ff); }
.edan-sug-cat {
  flex: none;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  border-radius: 999px;
  padding: 2px 8px;
  background: var(--gray-100, #f1f5f9);
  color: var(--gray-600, #475569);
}
.edan-sug-cat[data-cat="código"] { background: #ede9fe; color: #6d28d9; }
.edan-sug-cat[data-cat="municipio"] { background: #dbeafe; color: #1d4ed8; }
.edan-sug-cat[data-cat="departamento"] { background: #dcfce7; color: #15803d; }
.edan-sug-cat[data-cat="evento"] { background: #fef3c7; color: #92400e; }
.edan-sug-txt { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.edan-sug-hit { background: #fde68a; border-radius: 3px; font-weight: 700; }
.edan-sug-n { flex: none; font-size: 0.68rem; color: var(--gray-400, #94a3b8); font-variant-numeric: tabular-nums; }
.edan-excel {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid #86efac;
  background: #f0fdf4;
  color: #15803d;
  font-weight: 600;
  font-size: 0.78rem;
  font-family: inherit;
  padding: 7px 12px;
  border-radius: 8px;
  cursor: pointer;
}
.edan-excel:hover:not(:disabled) { background: #dcfce7; border-color: #15803d; }
.edan-excel:disabled { opacity: 0.45; cursor: not-allowed; }

.edan-estado {
  padding: 2rem;
  text-align: center;
  color: var(--gray-500, #64748b);
  font-size: 0.85rem;
  background: var(--white, #fff);
  border: 1px dashed var(--gray-200, #e2e8f0);
  border-radius: 10px;
}
.edan-estado--err { color: #B91C1C; background: #FEF2F2; border-color: #FECACA; }
</style>
