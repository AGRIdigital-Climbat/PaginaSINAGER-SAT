<template>
  <div class="tab-pane">
    <header class="tab-header">
      <div>
        <h3>Busqueda Semantica</h3>
        <div class="sub">Encuentra fragmentos relevantes sin generar respuesta con IA</div>
      </div>
    </header>

    <div class="search-form">
      <div class="search-input-row">
        <input v-model="pregunta" type="text" class="search-input" placeholder="Escriba su consulta..." @keydown="onKeydown" />
        <button class="send-btn" :disabled="buscando || !pregunta.trim()" @click="buscar">
          <span v-if="buscando" class="spin"></span>
          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        </button>
      </div>
      <div class="search-options">
        <label class="opt-label">Norma:</label>
        <select v-model="tipoId" class="opt-select">
          <option value="">Todas las normas</option>
          <option v-for="t in tipos" :key="t.id" :value="t.id">{{ t.nombre }}</option>
        </select>
        <label class="opt-label">Resultados:</label>
        <select v-model.number="limite" class="opt-select opt-sm">
          <option :value="5">5</option>
          <option :value="10">10</option>
          <option :value="15">15</option>
          <option :value="20">20</option>
        </select>
        <label class="opt-label">Umbral:</label>
        <select v-model.number="umbral" class="opt-select opt-sm">
          <option :value="10">10%</option>
          <option :value="20">20%</option>
          <option :value="30">30%</option>
          <option :value="50">50%</option>
        </select>
      </div>
    </div>

    <div v-if="error" class="error-msg">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      {{ error }}
    </div>

    <div v-if="busco && !buscando" class="results-header">
      <span>{{ total }} resultado(s) encontrados</span>
    </div>

    <div v-if="resultados.length" class="results-list">
      <div v-for="(r, i) in resultados" :key="i" class="result-item">
        <div class="result-top">
          <span class="result-num">{{ i + 1 }}</span>
          <div class="result-meta">
            <span class="m-badge m-badge--info">{{ r.tipo || 'Documento' }}</span>
            <strong>{{ r.titulo }}</strong>
            <span v-if="r.numerals?.length" class="result-numeral">({{ r.numerals.join(', ') }})</span>
          </div>
          <span class="result-similitud">{{ pct(r.similitud) }}</span>
        </div>
        <div class="result-text" v-html="renderMd(r.texto || r.fragmento || '')"></div>
      </div>
    </div>

    <div v-else-if="busco && !buscando" class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      <p>No se encontraron resultados para esta consulta</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { renderMd, pct } from '../../utils/motoria'

interface Tipo { id: number; nombre: string; prioridad?: number; activo?: boolean }
interface Resultado { tipo?: string; titulo?: string; numerals?: string[]; similitud?: number; texto?: string; fragmento?: string }

const tipos = ref<Tipo[]>([])
const pregunta = ref('')
const tipoId = ref('')
const limite = ref(10)
const umbral = ref(30)
const buscando = ref(false)
const resultados = ref<Resultado[]>([])
const total = ref(0)
const error = ref('')
const busco = ref(false)

async function loadTipos() {
  try {
    const r = await motoriaApi.tipos()
    const d = await r.json()
    tipos.value = (d.tipos || []).filter((t: Tipo) => t.activo !== false)
  } catch { tipos.value = [] }
}

onMounted(() => { loadTipos() })

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); buscar() }
}

async function buscar() {
  const q = pregunta.value.trim()
  if (!q || buscando.value) return
  buscando.value = true
  error.value = ''
  resultados.value = []
  busco.value = false

  try {
    const body: any = {
      pregunta: q,
      limite: Math.max(1, Math.min(20, limite.value || 10)),
      umbral: (umbral.value || 30) / 100
    }
    if (tipoId.value) body.tipo_id = parseInt(tipoId.value)

    const r = await motoriaApi.busqueda(body)
    const ct = r.headers.get('content-type') || ''
    if (!ct.includes('application/json')) throw new Error('Respuesta inesperada del servidor')
    const d = await r.json()

    if (d.error) {
      error.value = d.error
    } else {
      resultados.value = d.resultados || []
      total.value = d.total_resultados || resultados.value.length
      busco.value = true
    }
  } catch (err: any) {
    error.value = 'Error de conexion: ' + err.message
  } finally {
    buscando.value = false
  }
}
</script>

<style scoped>
.tab-pane { max-width: 900px; margin: 0 auto; padding: 24px 0; }
.tab-header { margin-bottom: 24px; }
.tab-header h3 { font-size: 20px; font-weight: 800; color: var(--gray-900); }
.tab-header .sub { font-size: 13px; color: var(--gray-500); margin-top: 4px; }

.search-form { margin-bottom: 24px; }
.search-input-row { display: flex; gap: 10px; margin-bottom: 12px; }
.search-input { flex: 1; padding: 12px 16px; border: 1.5px solid var(--gray-200); border-radius: 12px; font-size: 15px; font-family: inherit; background: #fff; outline: none; transition: border-color 0.15s; }
.search-input:focus { border-color: var(--primary-light); box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }

.send-btn { flex-shrink: 0; width: 48px; height: 48px; border-radius: 12px; background: linear-gradient(135deg, var(--primary-light), var(--primary)); color: #fff; display: grid; place-items: center; box-shadow: 0 6px 16px rgba(99,102,241,0.35); }
.send-btn:disabled { opacity: 0.45; box-shadow: none; }

.search-options { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.opt-label { font-size: 12px; font-weight: 600; color: var(--gray-500); }
.opt-select { padding: 6px 12px; border: 1px solid var(--gray-200); border-radius: 8px; font-size: 13px; font-family: inherit; background: #fff; outline: none; }
.opt-select:focus { border-color: var(--primary-light); }
.opt-sm { min-width: 70px; }

.error-msg { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: rgba(225,29,72,0.09); border: 1px solid rgba(225,29,72,0.3); border-radius: 10px; color: var(--danger); font-size: 13px; margin-bottom: 16px; }

.results-header { font-size: 13px; font-weight: 600; color: var(--gray-500); margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid var(--gray-200); }

.results-list { display: flex; flex-direction: column; gap: 12px; }
.result-item { background: #fff; border: 1px solid var(--gray-200); border-radius: 12px; padding: 16px; transition: box-shadow 0.15s; }
.result-item:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
.result-top { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.result-num { flex-shrink: 0; width: 28px; height: 28px; border-radius: 50%; background: rgba(99,102,241,0.09); color: var(--primary-light); font-size: 12px; font-weight: 700; display: grid; place-items: center; }
.result-meta { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; flex-wrap: wrap; }
.result-meta strong { font-size: 14px; color: var(--gray-900); }
.result-numeral { font-size: 12px; color: var(--gray-400); }
.result-similitud { font-size: 12px; font-weight: 700; color: var(--primary-light); font-family: monospace; flex-shrink: 0; }
.result-text { font-size: 13px; line-height: 1.6; color: var(--gray-500); }
.result-text:deep(strong) { font-weight: 700; color: var(--gray-900); }
.result-text:deep(p) { margin: 4px 0; }

.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px; text-align: center; }
.empty-state p { font-size: 14px; color: var(--gray-400); margin-top: 12px; }

.m-badge { display: inline-block; padding: 2px 8px; border-radius: 8px; font-size: 10px; font-weight: 700; }
.m-badge--info { background: rgba(99,102,241,0.09); color: var(--primary-light); }

.spin { width: 18px; height: 18px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.6s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
