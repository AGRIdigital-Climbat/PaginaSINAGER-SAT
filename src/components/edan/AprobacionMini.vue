<template>
  <div class="aprob-mini" :class="{ 'is-loading': cargando }" :title="titulo">
    <div class="aprob-mini-flow" role="list" aria-hidden="true">
      <template v-for="(paso, i) in pasos" :key="paso.key">
        <div v-if="i > 0" class="aprob-mini-line" :class="lineClass(pasos[i - 1].key)"></div>
        <div class="aprob-mini-step" :class="nodeClass(paso.key)">
          <span class="aprob-mini-node" :title="nodeTitle(paso.key)">
            <svg v-if="estadoNivel(paso.key) === 'aprobado'" width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <svg v-else-if="estadoNivel(paso.key) === 'observado'" width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span v-else class="aprob-mini-dot"></span>
          </span>
          <span class="aprob-mini-sigla">{{ paso.sigla }}</span>
        </div>
      </template>
    </div>

    <span class="aprob-mini-chip" :class="chipClase">{{ chipTexto }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  edanV2Service,
  type AprobacionesEdan,
  type EstadoNivel,
  type PasoAprobacion
} from '../../api/edanV2'

const props = defineProps<{
  idEdan: number
  /** Estado ya precargado por el padre (evita N+1 al listar). */
  data?: AprobacionesEdan | null
}>()

interface PasoDef {
  key: PasoAprobacion
  label: string
  sigla: string
}

/* Cadena actual de la API v2: ugr → videci → alcalde → dgr. */
const pasos: PasoDef[] = [
  { key: 'ugr', label: 'UGR', sigla: 'UGR' },
  { key: 'videci', label: 'VIDECI', sigla: 'Vid' },
  { key: 'alcalde', label: 'Alcalde', sigla: 'Alc' },
  { key: 'dgr', label: 'DGR', sigla: 'DGR' }
]

const orden: PasoAprobacion[] = ['ugr', 'videci', 'alcalde', 'dgr']

const aprob = ref<AprobacionesEdan | null>(props.data ?? null)
const cargando = ref(!props.data)

const hayDatos = computed(() => !!aprob.value?.estadoGlobal)

function estadoNivel(key: PasoAprobacion): EstadoNivel | null {
  return aprob.value?.aprobaciones[key]?.estado ?? null
}

const globalNivel = computed<PasoAprobacion | null>(() => {
  const g = aprob.value?.estadoGlobal
  if (!g || g === 'aprobado') return null
  const parts = g.split('_')
  const nivel = parts[parts.length - 1]
  return (orden as string[]).includes(nivel) ? (nivel as PasoAprobacion) : null
})

const esCorreccion = computed(() =>
  (aprob.value?.estadoGlobal || '').startsWith('observado') && globalNivel.value != null
)

const flujoCompleto = computed(() => aprob.value?.estadoGlobal === 'aprobado' && hayDatos.value)

function esTurno(key: PasoAprobacion): boolean {
  if (!hayDatos.value || flujoCompleto.value || esCorreccion.value) return false
  return globalNivel.value === key
}

function nodeClass(key: PasoAprobacion): Record<string, boolean> {
  const e = estadoNivel(key)
  if (e === 'aprobado') return { 'is-aprobado': true }
  if (e === 'observado') return { 'is-observado': true }
  if (esTurno(key)) return { 'is-turno': true }
  if (!hayDatos.value) return { 'is-loading': true }
  return { 'is-wait': true }
}

function lineClass(prev: PasoAprobacion): string {
  const e = estadoNivel(prev)
  if (e === 'aprobado') return 'is-done'
  if (esTurno(prev)) return 'is-current'
  return ''
}

function nodeTitle(key: PasoAprobacion): string {
  const def = pasos.find((p) => p.key === key)
  const e = estadoNivel(key)
  if (e === 'aprobado') return `${def?.label}: aprobado`
  if (e === 'observado') {
    const obs = aprob.value?.aprobaciones[key]?.observacion
    return obs ? `${def?.label}: observado — ${obs}` : `${def?.label}: observado`
  }
  if (e === 'espera_correccion') return `${def?.label}: espera corrección`
  if (esTurno(key)) return `${def?.label}: le toca`
  if (e === 'pendiente') return `${def?.label}: pendiente`
  return def?.label || key
}

const chipTexto = computed(() => {
  if (!hayDatos.value) return cargando.value ? '…' : '—'
  const g = aprob.value!.estadoGlobal
  if (g === 'aprobado') return 'Completado'
  const [tipo, nivel] = g.split('_')
  const label = nivel ? labelDe(nivel as PasoAprobacion) : ''
  if (tipo === 'observado') return `Observado: ${label}`
  if (tipo === 'pendiente') return `Espera: ${label}`
  if (tipo === 'espera_correccion') return `Corrección: ${label}`
  return '—'
})

const chipClase = computed(() => {
  if (!hayDatos.value) return 'is-idle'
  const g = aprob.value!.estadoGlobal
  if (g === 'aprobado') return 'is-ok'
  if (g.startsWith('observado')) return 'is-obs'
  return 'is-turn'
})

const titulo = computed(() => {
  if (!hayDatos.value) return cargando.value ? 'Cargando aprobación…' : 'Sin datos de aprobación'
  const nivelObs = orden.find((k) => estadoNivel(k) === 'observado')
  const obs = nivelObs ? aprob.value?.aprobaciones[nivelObs]?.observacion : null
  return obs ? `${chipTexto.value} — ${obs}` : chipTexto.value
})

function labelDe(key: PasoAprobacion): string {
  return pasos.find((p) => p.key === key)?.label || key
}

async function cargar() {
  cargando.value = true
  try {
    aprob.value = await edanV2Service.getAprobaciones(props.idEdan)
  } catch {
    aprob.value = null
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  if (!props.data) cargar()
})
</script>

<style scoped>
.aprob-mini {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 0 1 auto;
}
.aprob-mini.is-loading {
  opacity: 0.75;
}

.aprob-mini-flow {
  display: flex;
  align-items: flex-start;
  flex-shrink: 0;
}

.aprob-mini-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  width: 30px;
  flex-shrink: 0;
}

.aprob-mini-node {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--gray-100);
  border: 1.5px solid var(--gray-200);
  color: #fff;
  flex-shrink: 0;
  box-sizing: border-box;
}
.aprob-mini-step.is-aprobado .aprob-mini-node {
  background: var(--success);
  border-color: var(--success);
}
.aprob-mini-step.is-turno .aprob-mini-node {
  background: var(--warning-light, #fef3c7);
  border-color: var(--warning, #d97706);
  box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.16);
}
.aprob-mini-step.is-observado .aprob-mini-node {
  background: var(--danger-light, #fee2e2);
  border-color: var(--danger, #dc2626);
  color: var(--danger, #dc2626);
}

.aprob-mini-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--gray-300);
}
.aprob-mini-step.is-turno .aprob-mini-dot {
  width: 7px;
  height: 7px;
  background: var(--warning, #d97706);
  animation: miniPulse 1.4s ease-in-out infinite;
}
@keyframes miniPulse {
  0%, 100% { transform: scale(0.85); opacity: 0.7; }
  50% { transform: scale(1.1); opacity: 1; }
}

.aprob-mini-sigla {
  font-size: 9px;
  font-weight: 600;
  line-height: 1;
  color: var(--gray-400);
  text-align: center;
  white-space: nowrap;
}
.aprob-mini-step.is-aprobado .aprob-mini-sigla {
  color: var(--success);
  font-weight: 700;
}
.aprob-mini-step.is-turno .aprob-mini-sigla {
  color: var(--warning, #d97706);
}
.aprob-mini-step.is-observado .aprob-mini-sigla {
  color: var(--danger, #dc2626);
}

.aprob-mini-line {
  width: 8px;
  height: 2px;
  background: var(--gray-200);
  border-radius: 2px;
  flex-shrink: 0;
  margin-top: 7px; /* centra con el medio del nodo (16px / 2) */
}
.aprob-mini-line.is-done {
  background: var(--success);
}
.aprob-mini-line.is-current {
  background: linear-gradient(90deg, var(--success), var(--gray-200));
}

.aprob-mini-chip {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
  background: var(--gray-100);
  color: var(--gray-500);
  flex-shrink: 0;
}
.aprob-mini-chip.is-turn {
  background: var(--warning-light, #fef3c7);
  color: var(--warning, #d97706);
}
.aprob-mini-chip.is-obs {
  background: var(--danger-light, #fee2e2);
  color: var(--danger, #dc2626);
}
.aprob-mini-chip.is-ok {
  background: var(--success-light, #dcfce7);
  color: var(--success, #16a34a);
}
.aprob-mini-chip.is-idle {
  background: var(--gray-100);
  color: var(--gray-400);
}

@media (max-width: 720px) {
  .aprob-mini-chip {
    display: none;
  }
}
</style>
