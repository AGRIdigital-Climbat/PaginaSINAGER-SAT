<template>
  <div class="aprob-mini" :title="titulo">
    <div class="aprob-mini-flow" role="list" aria-hidden="true">
      <template v-for="(n, i) in chain" :key="n">
        <div v-if="i > 0" class="aprob-mini-line" :class="lineClass(i)"></div>
        <div class="aprob-mini-step" :class="nodeClass(i)">
          <span class="aprob-mini-node" :title="nodeTitle(i)">
            <svg v-if="estadoIdx(i) === 'aprobado'" width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <svg v-else-if="estadoIdx(i) === 'observado'" width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span v-else class="aprob-mini-dot"></span>
          </span>
          <span class="aprob-mini-sigla">{{ SIGLAS[n] || n.slice(0, 3) }}</span>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  motor: string
  nivelActual?: string | null
  estadoGlobal?: string | null
}>()

/* Cadenas por motor (MOTOR_APROBACION_RIDA.md) para previsualizar en la card. */
const CADENAS: Record<string, string[]> = {
  AYUDA_HUMANITARIA: ['evaluacion', 'determinacion', 'autorizacion', 'almacen', 'despacho', 'entrega', 'cierre'],
  RESPUESTA_INMEDIATA: ['validacion', 'conformacion', 'requerimiento', 'factibilidad', 'autorizacion', 'suministro', 'entrega', 'cierre'],
  REHABILITACION_INSUMOS: ['validacion', 'viceministro', 'dgpr', 'revision', 'suministro', 'despacho', 'entrega', 'descargo']
}

const SIGLAS: Record<string, string> = {
  evaluacion: 'Eva', determinacion: 'Det', autorizacion: 'Aut', almacen: 'Alm', despacho: 'Des',
  entrega: 'Ent', cierre: 'Die', validacion: 'Val', conformacion: 'Con', requerimiento: 'Req',
  factibilidad: 'Fac', suministro: 'Sum', viceministro: 'Vic', dgpr: 'DGPR', revision: 'Rev', descargo: 'Dsg'
}

const chain = computed(() => CADENAS[props.motor] || [])

const g = computed(() => (props.estadoGlobal || '').toUpperCase())
const cerrada = computed(() => g.value === 'CERRADA')
const rechazada = computed(() => g.value === 'RECHAZADA')
const observada = computed(() => g.value === 'OBSERVADA')

const idxActual = computed(() => {
  if (!props.nivelActual) return -1
  return chain.value.indexOf(props.nivelActual)
})

function estadoIdx(i: number): 'aprobado' | 'observado' | 'turno' | 'pendiente' {
  if (cerrada.value) return 'aprobado'
  if (rechazada.value) return 'pendiente'
  if (idxActual.value < 0) return 'pendiente'
  if (i < idxActual.value) return 'aprobado'
  if (i === idxActual.value) return observada.value ? 'observado' : 'turno'
  return 'pendiente'
}

function nodeClass(i: number): Record<string, boolean> {
  const e = estadoIdx(i)
  return { 'is-aprobado': e === 'aprobado', 'is-turno': e === 'turno', 'is-observado': e === 'observado' }
}

function lineClass(i: number): string {
  const e = estadoIdx(i)
  if (e === 'aprobado') return 'is-done'
  if (e === 'turno' || e === 'observado') return 'is-current'
  return ''
}

function nodeTitle(i: number): string {
  const n = chain.value[i]
  const e = estadoIdx(i)
  const label = SIGLAS[n] || n
  if (e === 'aprobado') return `${label}: aprobado`
  if (e === 'observado') return `${label}: observado`
  if (e === 'turno') return `${label}: le toca`
  return `${label}: pendiente`
}

const chipTexto = computed(() => {
  if (!props.estadoGlobal) return '—'
  if (cerrada.value) return 'Completado'
  if (rechazada.value) return 'Rechazada'
  if (observada.value) return 'Observada'
  if (props.nivelActual) return `Espera: ${SIGLAS[props.nivelActual] || props.nivelActual}`
  return props.estadoGlobal
})

const titulo = computed(() => `${chipTexto.value} · ${props.motor.replace(/_/g, ' ')}`)
</script>

<style scoped>
.aprob-mini { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 0 1 auto; }
.aprob-mini-flow { display: flex; align-items: flex-start; flex: 1 1 auto; min-width: 0; }
.aprob-mini-step { display: flex; flex-direction: column; align-items: center; gap: 2px; flex-shrink: 0; }
.aprob-mini-node {
  width: 14px; height: 14px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--gray-100); border: 1.5px solid var(--gray-200); color: #fff;
  flex-shrink: 0; box-sizing: border-box;
}
.aprob-mini-step.is-aprobado .aprob-mini-node { background: var(--success); border-color: var(--success); }
.aprob-mini-step.is-turno .aprob-mini-node { background: var(--warning-light, #fef3c7); border-color: var(--warning, #d97706); box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.16); }
.aprob-mini-step.is-observado .aprob-mini-node { background: var(--danger-light, #fee2e2); border-color: var(--danger, #dc2626); color: var(--danger, #dc2626); }
.aprob-mini-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--gray-300); }
.aprob-mini-step.is-turno .aprob-mini-dot { width: 6px; height: 6px; background: var(--warning, #d97706); animation: miniPulse 1.4s ease-in-out infinite; }
@keyframes miniPulse { 0%, 100% { transform: scale(0.85); opacity: 0.7; } 50% { transform: scale(1.1); opacity: 1; } }
.aprob-mini-sigla { font-size: 8px; font-weight: 600; line-height: 1; color: var(--gray-400); text-align: center; white-space: nowrap; }
.aprob-mini-step.is-aprobado .aprob-mini-sigla { color: var(--success); font-weight: 700; }
.aprob-mini-step.is-turno .aprob-mini-sigla { color: var(--warning, #d97706); }
.aprob-mini-step.is-observado .aprob-mini-sigla { color: var(--danger, #dc2626); }
.aprob-mini-line { height: 2px; background: var(--gray-200); border-radius: 2px; flex: 1 1 6px; min-width: 4px; max-width: 10px; margin-top: 6px; }
.aprob-mini-line.is-done { background: var(--success); }
.aprob-mini-line.is-current { background: linear-gradient(90deg, var(--success), var(--gray-200)); }
</style>