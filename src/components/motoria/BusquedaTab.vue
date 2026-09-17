<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { useTipos } from '../../composables/useTipos'
import { pct } from '../../utils/motoria'
import AppIcon from './AppIcon.vue'

const { activos, loadTipos, claseDe } = useTipos()

const pregunta = ref('')
const tipoId = ref('')
const limite = ref(10)
const umbral = ref(30)
const buscando = ref(false)
const resultados = ref<any[]>([])
const total = ref(0)
const error = ref('')
const busco = ref(false)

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
      limite: Math.max(1, Math.min(20, parseInt(String(limite.value)) || 10)),
      umbral: (parseInt(String(umbral.value)) || 30) / 100
    }
    if (tipoId.value) body.tipo_id = parseInt(tipoId.value)

    const r = await motoriaApi.busqueda(body)
    const ct = r.headers.get('content-type') || ''
    if (!ct.includes('application/json')) throw new Error('El servidor devolvio una respuesta inesperada, intente nuevamente.')

    const d = await r.json()
    if (d.error) { error.value = d.error }
    else { resultados.value = d.resultados || []; total.value = d.total_resultados || resultados.value.length; busco.value = true }
  } catch (err: any) { error.value = 'Error de conexion: ' + err.message }
  finally { buscando.value = false }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); buscar() }
}

onMounted(loadTipos)
</script>

<template>
  <div class="tab-pane tab-pane--center">
    <div class="busqueda-wrap">
      <header class="busq-header">
        <h3>Busqueda semantica</h3>
        <p class="sub">Encuentra fragmentos relevantes en la base de conocimiento sin usar el modelo de lenguaje. Ideal para localizar articulos y numerales especificos.</p>
      </header>

      <div class="card busq-form">
        <div class="form-group">
          <label for="busquedaQ">Consulta</label>
          <textarea id="busquedaQ" v-model="pregunta" rows="2" class="form-control" placeholder="Ej: requisitos para una ordenanza municipal de areas verdes" @keydown="onKeydown"></textarea>
        </div>

        <div class="busq-options">
          <div class="form-group">
            <label for="busquedaTipo">Tipo de norma</label>
            <select id="busquedaTipo" v-model="tipoId" class="form-control">
              <option value="">Todos</option>
              <option v-for="t in activos" :key="t.id" :value="t.id">{{ t.prioridad }} . {{ t.nombre }}</option>
            </select>
          </div>
          <div class="form-group">
            <label for="busquedaLimite">Resultados (1-20)</label>
            <input id="busquedaLimite" v-model.number="limite" type="number" min="1" max="20" class="form-control" />
          </div>
          <div class="form-group">
            <label>Similitud minima: <strong class="accent">{{ umbral }}%</strong></label>
            <input v-model.number="umbral" type="range" min="0" max="100" />
          </div>
        </div>

        <button class="btn btn-primary btn-block" @click="buscar" :disabled="buscando || !pregunta.trim()">
          <span v-if="buscando" class="spin"></span>
          <AppIcon v-else name="search" :size="16" />
          {{ buscando ? 'Buscando...' : 'Buscar' }}
        </button>
      </div>

      <p v-if="error" class="result result--error">{{ error }}</p>

      <div v-if="buscando" class="result-list">
        <div v-for="i in 3" :key="i" class="skeleton res-skel"></div>
      </div>

      <template v-else-if="busco">
        <p v-if="!resultados.length" class="empty-state">No se encontraron resultados con la similitud minima indicada.</p>
        <template v-else>
          <p class="results-count">{{ total }} resultado(s) para "{{ pregunta.trim() }}"</p>
          <div class="result-list">
            <div v-for="(res, i) in resultados" :key="i" class="card result-card">
              <div class="result-head">
                <span class="badge" :class="claseDe(res.prioridad ?? res.tipo_id)">{{ res.tipo }}</span>
                <strong class="res-titulo">{{ res.titulo }}</strong>
                <span v-if="res.numeral" class="fuente-numeral">({{ res.numeral }})</span>
                <span class="res-similitud">{{ pct(res.similitud) }}</span>
              </div>
              <div class="similitud-track">
                <div class="similitud-fill" :style="{ width: (res.similitud * 100).toFixed(1) + '%' }"></div>
              </div>
              <div class="result-content">{{ res.contenido }}</div>
            </div>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>

<style scoped>
.busqueda-wrap { width: min(760px, 100%); margin: 16px 0; }
.busq-header { margin-bottom: 18px; }
.busq-header h3 { font-size: 20px; font-weight: 700; color: var(--gray-900); }
.busq-header .sub { color: var(--gray-500); font-size: 13px; margin-top: 4px; }
.busq-form { margin-bottom: 20px; }
.busq-options { display: grid; grid-template-columns: 1.4fr 0.8fr 1fr; gap: 14px; }
.accent { color: var(--primary); }
.result-list { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
.res-skel { height: 120px; }
.results-count { font-size: 13px; color: var(--gray-500); margin-top: 16px; }
.result-card { display: flex; flex-direction: column; gap: 10px; }
.result-head { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.res-titulo { font-size: 14px; color: var(--gray-900); }
.fuente-numeral { color: var(--gray-400); font-size: 12px; }
.res-similitud { margin-left: auto; font-family: monospace; font-size: 12px; font-weight: 700; color: var(--primary); }
.similitud-track { height: 5px; border-radius: 999px; background: var(--gray-100); border: 1px solid var(--gray-200); overflow: hidden; }
.similitud-fill { height: 100%; background: linear-gradient(90deg, var(--primary-dark), var(--primary)); border-radius: 999px; transition: width 0.4s ease; }
.result-content { font-size: 13.5px; color: var(--gray-500); line-height: 1.6; max-height: 120px; overflow-y: auto; }

.card { background: #fff; border: 1px solid var(--gray-200); border-radius: 12px; padding: 18px; }
.form-group { margin-bottom: 16px; }
.form-group label { display: block; font-size: 12px; font-weight: 600; color: var(--gray-600); margin-bottom: 6px; }
.form-control { width: 100%; padding: 9px 12px; border: 1.5px solid var(--gray-200); border-radius: 8px; font-size: 13px; font-family: inherit; background: #fff; outline: none; }
.form-control:focus { border-color: var(--primary); }

.badge { font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 6px; }
.m-badge--lvl1 { background: #FCE7F3; color: #9D174D; }
.m-badge--lvl2 { background: #FEF3C7; color: #92400E; }
.m-badge--lvl3 { background: #E0E7FF; color: #3730A3; }
.m-badge--lvl4 { background: #DBEAFE; color: #1E40AF; }
.m-badge--lvl5 { background: #D1FAE5; color: #065F46; }
.m-badge--lvl6 { background: var(--gray-100); color: var(--gray-600); }

.btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; transition: all 0.15s; font-family: inherit; }
.btn-primary { background: var(--primary); color: #fff; }
.btn-primary:hover { background: var(--primary-dark); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-block { width: 100%; padding: 12px; justify-content: center; }

.result { padding: 12px 16px; border-radius: 10px; font-size: 13px; margin-top: 14px; }
.result--error { background: rgba(239,68,68,.09); border: 1px solid rgba(239,68,68,.3); color: var(--danger); }
.empty-state { text-align: center; padding: 20px; color: var(--gray-400); font-size: 13px; }
.skeleton { background: var(--gray-100); border-radius: 8px; animation: pulse 1.5s infinite; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
.spin { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,.3); border-top-color: #fff; border-radius: 50%; animation: spin2 0.6s linear infinite; display: inline-block; }
@keyframes spin2 { to { transform: rotate(360deg); } }

@media (max-width: 700px) { .busq-options { grid-template-columns: 1fr; } }
</style>
