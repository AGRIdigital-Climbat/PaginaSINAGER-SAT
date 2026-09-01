<template>
  <div class="tab-pane">
    <header class="tab-header">
      <div>
        <h3>Evaluacion de Calidad</h3>
        <div class="sub">Mide la precision del sistema de busqueda</div>
      </div>
    </header>

    <div class="section-card">
      <h4>Evaluacion General del Sistema</h4>
      <p class="section-desc">Ejecuta consultas de prueba contra todos los documentos y mide la precision del ranking.</p>
      <div class="eval-options">
        <div class="input-group">
          <label>Nro. de preguntas</label>
          <select v-model.number="numPreguntas" class="form-input">
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </div>
        <button class="btn-m btn-primary" @click="verificarGeneral" :disabled="generalCargando">
          <span v-if="generalCargando" class="spin"></span>
          <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>
          {{ generalCargando ? 'Evaluando...' : 'Ejecutar evaluacion' }}
        </button>
      </div>
      <div v-if="generalError" class="error-msg">{{ generalError }}</div>
    </div>

    <div v-if="general" class="results-section">
      <div class="score-card">
        <div class="score-circle" :style="{ borderColor: scoreColor(general.indice_general) }">
          <span class="score-value">{{ pct(general.indice_general) }}</span>
        </div>
        <div class="score-info">
          <h4>Indice General</h4>
          <p>Porcentaje promedio de precision del sistema de busqueda.</p>
        </div>
      </div>

      <div v-if="general.precision_at" class="metrics-grid">
        <div class="metric-card">
          <span class="metric-value">{{ pct(general.precision_at[1]) }}</span>
          <span class="metric-label">Primer resultado</span>
        </div>
        <div class="metric-card">
          <span class="metric-value">{{ pct(general.precision_at[3]) }}</span>
          <span class="metric-label">Top 3</span>
        </div>
        <div class="metric-card">
          <span class="metric-value">{{ pct(general.precision_at[5]) }}</span>
          <span class="metric-label">Top 5</span>
        </div>
        <div v-if="general.similitud_promedio !== undefined" class="metric-card">
          <span class="metric-value">{{ pct(general.similitud_promedio) }}</span>
          <span class="metric-label">Similitud promedio</span>
        </div>
      </div>

      <div v-if="general.por_intencion && Object.keys(general.por_intencion).length" class="breakdown-section">
        <h4>Por intencion de consulta</h4>
        <div class="breakdown-list">
          <div v-for="(val, key) in general.por_intencion" :key="key" class="breakdown-item">
            <span class="breakdown-label">{{ intencionLabel(String(key)) }}</span>
            <div class="breakdown-bar-track">
              <div class="breakdown-bar-fill" :style="{ width: pct(val), background: scoreColor(val) }"></div>
            </div>
            <span class="breakdown-value">{{ pct(val) }}</span>
          </div>
        </div>
      </div>

      <div v-if="general.por_tipo && Object.keys(general.por_tipo).length" class="breakdown-section">
        <h4>Por tipo de norma</h4>
        <div class="breakdown-list">
          <div v-for="(val, key) in general.por_tipo" :key="key" class="breakdown-item">
            <span class="breakdown-label">{{ key }}</span>
            <div class="breakdown-bar-track">
              <div class="breakdown-bar-fill" :style="{ width: pct(val), background: scoreColor(val) }"></div>
            </div>
            <span class="breakdown-value">{{ pct(val) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { pct } from '../../utils/motoria'

const INTENCIONES: Record<string, string> = {
  general: 'Consultas generales',
  definicion: 'Definiciones',
  procedimiento: 'Procedimientos',
  autoridad: 'Autoridades',
  requisito: 'Requisitos',
  plazo: 'Plazos y vigencia'
}

const numPreguntas = ref(20)
const general = ref<any>(null)
const generalCargando = ref(false)
const generalError = ref('')

function intencionLabel(key: string) { return INTENCIONES[key] || key }

function scoreColor(val?: number): string {
  const v = (val ?? 0) * 100
  if (v >= 80) return 'var(--success)'
  if (v >= 60) return 'var(--warning)'
  if (v >= 40) return 'var(--accent-orange)'
  return 'var(--danger)'
}

async function verificarGeneral() {
  generalCargando.value = true
  generalError.value = ''
  general.value = null
  try {
    const r = await motoriaApi.verificarSistema({ num_preguntas: numPreguntas.value, probar_respuestas: false })
    const d = await r.json()
    if (d.error) { generalError.value = d.error }
    else { general.value = d }
  } catch (err: any) {
    generalError.value = 'Error al evaluar: ' + err.message
  } finally {
    generalCargando.value = false
  }
}
</script>

<style scoped>
.tab-pane { max-width: 900px; margin: 0 auto; padding: 24px 0; }
.tab-header { margin-bottom: 24px; }
.tab-header h3 { font-size: 20px; font-weight: 800; color: var(--gray-900); }
.tab-header .sub { font-size: 13px; color: var(--gray-500); margin-top: 4px; }

.section-card { background: #fff; border: 1px solid var(--gray-200); border-radius: 12px; padding: 24px; margin-bottom: 24px; }
.section-card h4 { font-size: 16px; font-weight: 700; color: var(--gray-900); margin-bottom: 8px; }
.section-desc { font-size: 13px; color: var(--gray-500); margin-bottom: 16px; }

.eval-options { display: flex; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
.input-group { display: flex; flex-direction: column; gap: 6px; }
.input-group label { font-size: 12px; font-weight: 600; color: var(--gray-500); }
.form-input { padding: 8px 12px; border: 1.5px solid var(--gray-200); border-radius: 8px; font-size: 13px; font-family: inherit; background: #fff; outline: none; }
.form-input:focus { border-color: var(--primary-light); }

.btn-m { display: inline-flex; align-items: center; gap: 6px; padding: 10px 18px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; font-family: inherit; transition: all 0.15s; }
.btn-primary { background: var(--primary-light); color: #fff; }
.btn-primary:hover { background: var(--primary); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

.error-msg { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: rgba(225,29,72,0.09); border: 1px solid rgba(225,29,72,0.3); border-radius: 10px; color: var(--danger); font-size: 13px; margin-top: 12px; }

.results-section { display: flex; flex-direction: column; gap: 24px; }

.score-card { display: flex; align-items: center; gap: 24px; background: #fff; border: 1px solid var(--gray-200); border-radius: 12px; padding: 24px; }
.score-circle { width: 100px; height: 100px; border-radius: 50%; border: 6px solid; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.score-value { font-size: 24px; font-weight: 800; color: var(--gray-900); }
.score-info h4 { font-size: 16px; font-weight: 700; color: var(--gray-900); margin-bottom: 4px; }
.score-info p { font-size: 13px; color: var(--gray-500); }

.metrics-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.metric-card { background: #fff; border: 1px solid var(--gray-200); border-radius: 10px; padding: 16px; text-align: center; }
.metric-value { display: block; font-size: 22px; font-weight: 800; color: var(--gray-900); }
.metric-label { display: block; font-size: 11px; color: var(--gray-400); margin-top: 4px; }

.breakdown-section { background: #fff; border: 1px solid var(--gray-200); border-radius: 12px; padding: 24px; }
.breakdown-section h4 { font-size: 14px; font-weight: 700; color: var(--gray-900); margin-bottom: 16px; }
.breakdown-list { display: flex; flex-direction: column; gap: 10px; }
.breakdown-item { display: flex; align-items: center; gap: 12px; }
.breakdown-label { font-size: 12px; font-weight: 600; color: var(--gray-500); min-width: 140px; }
.breakdown-bar-track { flex: 1; height: 8px; background: var(--gray-100); border-radius: 4px; overflow: hidden; }
.breakdown-bar-fill { height: 100%; border-radius: 4px; transition: width 0.5s ease; }
.breakdown-value { font-size: 12px; font-weight: 700; color: var(--gray-900); font-family: monospace; min-width: 50px; text-align: right; }

.spin { width: 18px; height: 18px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.6s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 768px) {
  .metrics-grid { grid-template-columns: repeat(2, 1fr); }
  .score-card { flex-direction: column; text-align: center; }
}
</style>
