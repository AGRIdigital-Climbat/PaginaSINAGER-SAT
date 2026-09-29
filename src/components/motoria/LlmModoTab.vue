<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { motoriaApi, motoriaTokenConfigurado } from '../../api/motoria'
import AppIcon from './AppIcon.vue'

const modo = ref('')
const modosDisponibles = ref<string[]>(['local', 'external'])
const llmExternoUsado = ref(false)
const persistir = ref(true)
const cargando = ref(false)
const guardando = ref(false)
const error = ref('')
const ok = ref('')

const MODOS: Record<string, { titulo: string; desc: string; detalle: string; icon: string }> = {
  local: { titulo: 'Local', desc: 'Qwen2.5-3B (CPU/GPU local)', detalle: 'Modelo gratuito, funciona sin conexión, más lento en CPU.', icon: 'server' },
  external: { titulo: 'Externo', desc: 'OpenAI-compatible (Groq, DeepSeek, etc.)', detalle: 'Usa un proveedor configurado con apikey. Más rápido y potente.', icon: 'zap' }
}

async function cargarModo() {
  cargando.value = true
  error.value = ''
  ok.value = ''
  try {
    const r = await motoriaApi.llmModo()
    const d = await r.json()
    if (!r.ok) {
      error.value = (r.status === 401 || r.status === 403) ? 'Token inválido. Configure VITE_MOTORIA_API_TOKEN en .env' : (d.detail || d.mensaje || 'Error al consultar el modo')
      return
    }
    modo.value = d.modo || 'local'
    if (Array.isArray(d.modos_disponibles) && d.modos_disponibles.length) modosDisponibles.value = d.modos_disponibles
    llmExternoUsado.value = !!d.llm_externo_usado
    if (!modosDisponibles.value.includes(modo.value) && modo.value) modosDisponibles.value.push(modo.value)
  } catch (e: any) { error.value = 'Error de conexión: ' + (e?.message || '') }
  finally { cargando.value = false }
}

async function guardarModo() {
  if (!modo.value) return
  guardando.value = true
  error.value = ''
  ok.value = ''
  try {
    const r = await motoriaApi.cambiarModo({ modo: modo.value, persistir: persistir.value })
    const d = await r.json()
    if (!r.ok) {
      error.value = (r.status === 401 || r.status === 403) ? 'Token inválido.' : (d.detail || d.mensaje || 'Error al cambiar el modo')
      return
    }
    ok.value = d.mensaje || d.message || `Modo cambiado a "${modo.value}"`
    if (d.modo) modo.value = d.modo
    if (typeof d.llm_externo_usado === 'boolean') llmExternoUsado.value = d.llm_externo_usado
    setTimeout(() => { ok.value = '' }, 5000)
  } catch (e: any) { error.value = 'Error de conexión: ' + (e?.message || '') }
  finally { guardando.value = false }
}

onMounted(() => cargarModo())
</script>

<template>
  <div class="mi-pane-llm">
    <header class="mi-header">
      <div class="mi-header-left">
        <h2>Modo del LLM</h2>
        <div class="mi-sub">Modelo de lenguaje usado por el asistente IA (Motor IA)</div>
      </div>
      <div class="mi-header-right" v-if="!cargando">
        <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="cargarModo">
          <AppIcon name="refresh" :size="16" />
          Recargar
        </button>
      </div>
    </header>

    <div v-if="!motoriaTokenConfigurado()" class="mi-token-warn">
      <AppIcon name="info" :size="16" />
      No se ha configurado <code>VITE_MOTORIA_API_TOKEN</code> en <code>.env</code>. No podrá cambiar el modo.
    </div>

    <div v-if="error" class="mi-alert mi-alert--error">{{ error }}</div>
    <div v-if="ok" class="mi-alert mi-alert--success">{{ ok }}</div>

    <div v-if="cargando" class="mi-skeleton" style="height:240px;border-radius:var(--radius-md);margin-top:18px"></div>

    <div v-else class="llm-card">
      <div class="llm-status">
        <span>Modo global actual: <b style="color:var(--primary);text-transform:capitalize">{{ modo || '—' }}</b></span>
        <span class="mi-badge" :class="llmExternoUsado ? 'mi-badge--ok' : 'mi-badge--no'">
          {{ llmExternoUsado ? 'Modelo externo activo' : 'Modelo local' }}
        </span>
      </div>

      <div class="llm-options">
        <label
          v-for="m in modosDisponibles"
          :key="m"
          class="llm-opt"
          :class="{ 'llm-opt--sel': modo === m }"
        >
          <input v-model="modo" type="radio" :value="m" />
          <div class="llm-opt-body">
            <div class="llm-opt-header">
              <AppIcon :name="MODOS[m]?.icon || 'server'" :size="18" />
              <div class="llm-opt-titulo">{{ MODOS[m]?.titulo || m }}</div>
            </div>
            <div class="llm-opt-desc">{{ MODOS[m]?.desc || '' }}</div>
            <div class="llm-opt-detalle">{{ MODOS[m]?.detalle || '' }}</div>
          </div>
        </label>
      </div>

      <label class="mi-field-check" style="margin-top:18px">
        <input v-model="persistir" type="checkbox" />
        <span>Persistir en <code style="background:var(--gray-100);padding:1px 5px;border-radius:5px;font-size:12px">.env</code> (LLM_MODE) — sobrevive al reinicio del servidor</span>
      </label>

      <div style="margin-top:18px">
        <button class="mi-btn mi-btn-primary" :disabled="guardando || !modo" @click="guardarModo">
          <span v-if="guardando" class="mi-spin mi-spin--white"></span>
          <span v-else>Guardar modo</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.llm-card {
  background: #fff;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 24px;
  margin-top: 4px;
  box-shadow: var(--shadow-sm);
}
.llm-status { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 14px; color: var(--gray-600); margin-bottom: 20px; }
.llm-options { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }
.llm-opt {
  display: flex; gap: 12px; align-items: flex-start;
  border: 1.5px solid var(--gray-200); border-radius: var(--radius-md); padding: 18px;
  cursor: pointer; transition: all .15s; background: var(--gray-50);
}
.llm-opt:hover { border-color: var(--primary-light); }
.llm-opt--sel { border-color: var(--primary); background: rgba(37,99,235,.04); box-shadow: 0 0 0 1px var(--primary); }
.llm-opt input { margin-top: 6px; accent-color: var(--primary); }
.llm-opt-body { display: flex; flex-direction: column; gap: 4px; }
.llm-opt-header { display: flex; align-items: center; gap: 8px; }
.llm-opt-titulo { font-size: 15px; font-weight: 700; color: var(--gray-900); }
.llm-opt-desc { font-size: 13px; color: var(--gray-600); }
.llm-opt-detalle { font-size: 12px; color: var(--gray-400); margin-top: 2px; }
</style>
