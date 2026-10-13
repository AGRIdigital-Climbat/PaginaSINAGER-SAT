<script setup lang="ts">
/* Línea de progreso del expediente: los 8 estados del proceso, en formato lineup
 * (nodos conectados) como en `AprobacionAyudaTimeline`. Las etapas internas
 * (17 en `cat-etapas`) se agrupan para no saturar al usuario. */
import { computed } from 'vue'
import {
  GRUPOS_PROCESO,
  esRechazada,
  etapaAGrupo,
  etiquetaEtapa,
  indiceGrupo,
  progresoProceso,
  tonoEtapa
} from '../../utils/solicitudes'
import type { GrupoProceso } from '../../utils/solicitudes'

const props = defineProps<{ etapa: string | null | undefined; compacta?: boolean }>()

const grupoActual = computed(() => etapaAGrupo(props.etapa))
const indice = computed(() => indiceGrupo(props.etapa))
const progreso = computed(() => progresoProceso(props.etapa))
const rechazada = computed(() => esRechazada(props.etapa))
/** Etapa sin reconocer: se avisa en vez de mostrar un progreso falso. */
const desconocida = computed(() => !rechazada.value && indice.value < 0)

function estadoDe(i: number): 'hecho' | 'actual' | 'pendiente' {
  if (indice.value < 0) return 'pendiente'
  if (i < indice.value) return 'hecho'
  if (i === indice.value) return 'actual'
  return 'pendiente'
}

function clasePaso(i: number): string {
  const e = estadoDe(i)
  return e === 'hecho' ? 'is-hecho' : e === 'actual' ? 'is-actual' : 'is-pendiente'
}

/** Conector a la izquierda del paso `i`: verde si atraviesa dos pasos hechos,
 *  degradado si sale del paso actual. */
function claseConector(i: number): string {
  const anterior = estadoDe(i - 1)
  const actual = estadoDe(i)
  if (anterior === 'hecho' && actual === 'hecho') return 'is-done'
  if (anterior === 'hecho' || anterior === 'actual') return 'is-current'
  return ''
}

function estadoTexto(i: number, g: GrupoProceso): string {
  const e = estadoDe(i)
  if (e === 'hecho') return 'Completado'
  if (e === 'actual') return 'En curso'
  return g.pendienteBackend ? 'Pendiente de backend' : 'Pendiente'
}
</script>

<template>
  <div class="proc" :class="{ 'proc--compacta': compacta }">
    <div class="proc-head">
      <h3 class="proc-title">Proceso de la ayuda</h3>
      <span v-if="rechazada" class="proc-badge proc-badge--danger">
        Detenido: {{ etiquetaEtapa(etapa) }}
      </span>
      <span v-else-if="indice >= 0" class="proc-badge">
        {{ grupoActual?.etiqueta }} · {{ progreso }}%
      </span>
    </div>

    <p v-if="desconocida" class="proc-aviso">
      Etapa no reconocida ({{ etiquetaEtapa(etapa) }}): falta mapearla a un grupo del proceso.
    </p>

    <ol class="proc-lineup">
      <li
        v-for="(g, i) in GRUPOS_PROCESO"
        :key="g.key"
        class="proc-step"
        :class="clasePaso(i)"
        :title="g.resumen"
      >
        <span v-if="i > 0" class="proc-connector" :class="claseConector(i)" aria-hidden="true"></span>

        <span class="proc-node">
          <svg
            v-if="estadoDe(i) === 'hecho'"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="3.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span v-else-if="estadoDe(i) === 'actual'" class="proc-pulse"></span>
          <span v-else class="proc-dot"></span>
        </span>

        <span class="proc-step-num">Paso {{ i + 1 }}</span>
        <span class="proc-nombre">{{ g.etiqueta }}</span>
        <span class="proc-estado">{{ estadoTexto(i, g) }}</span>
      </li>
    </ol>

    <p v-if="etapa && !rechazada" class="proc-etapa-actual">
      Etapa actual: <b>{{ etiquetaEtapa(etapa) }}</b>
      <span class="proc-tono" :class="`proc-tono--${tonoEtapa(etapa)}`" />
    </p>
  </div>
</template>

<style scoped>
.proc {
  background: var(--white, #fff);
  border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: var(--radius-md, 10px);
  padding: 16px;
}
.proc--compacta { padding: 12px; }

.proc-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.proc-title { font-size: 14px; font-weight: 700; color: var(--gray-800, #1f2937); margin: 0; }
.proc-badge {
  font-size: 11.5px; font-weight: 700; padding: 3px 10px; border-radius: 999px;
  background: var(--gray-100, #f3f4f6); color: var(--gray-600, #4b5563);
}
.proc-badge--danger { background: #fee2e2; color: #b91c1c; }
.proc-aviso {
  margin: 10px 0 0; padding: 8px 10px; font-size: 12px;
  background: #fef3c7; color: #92400e; border-radius: 6px;
}

/* Lineup de 8 estados */
.proc-lineup {
  list-style: none; display: flex; align-items: flex-start;
  margin: 16px 0 0; padding: 4px 0 0;
}
.proc-step {
  position: relative; flex: 1 1 0; min-width: 0;
  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px;
}
.proc-connector {
  position: absolute; top: 13px; right: 50%; left: -50%; height: 2px;
  background: var(--gray-200, #e5e7eb); z-index: 0;
}
.proc-connector.is-done { background: var(--success, #16a34a); }
.proc-connector.is-current { background: linear-gradient(90deg, var(--success, #16a34a), var(--gray-200, #e5e7eb)); }

.proc-node {
  position: relative; z-index: 1;
  width: 28px; height: 28px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--gray-100, #f3f4f6); color: var(--gray-400, #9ca3af);
  border: 2px solid var(--gray-200, #e5e7eb); flex-shrink: 0;
}
.proc-step.is-hecho .proc-node { background: var(--success, #16a34a); border-color: var(--success, #16a34a); color: #fff; }
.proc-step.is-actual .proc-node {
  background: var(--primary-50, #eff6ff); border-color: var(--primary, #1d4ed8); color: var(--primary, #1d4ed8);
  box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.14);
}

.proc-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--gray-300, #d1d5db); }
.proc-pulse {
  width: 9px; height: 9px; border-radius: 50%; background: var(--primary, #1d4ed8);
  animation: procPulse 1.4s ease-in-out infinite;
}
@keyframes procPulse {
  0%, 100% { transform: scale(0.85); opacity: 0.7; }
  50% { transform: scale(1.15); opacity: 1; }
}

.proc-step-num {
  font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;
  color: var(--gray-400, #9ca3af); margin-top: 6px;
}
.proc-nombre { font-size: 11.5px; font-weight: 700; color: var(--gray-800, #1f2937); line-height: 1.2; }
.proc-estado { font-size: 10px; font-weight: 600; color: var(--gray-400, #9ca3af); line-height: 1.2; }
.proc-step.is-hecho .proc-estado { color: var(--success, #16a34a); }
.proc-step.is-actual .proc-estado { color: var(--primary, #1d4ed8); }

.proc-etapa-actual { margin: 12px 0 0; font-size: 12px; color: var(--gray-500, #6b7280); }
.proc-tono { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-left: 4px; vertical-align: middle; }
.proc-tono--neutral { background: var(--gray-300, #d1d5db); }
.proc-tono--info { background: #3b82f6; }
.proc-tono--warning { background: #f59e0b; }
.proc-tono--success { background: #22c55e; }
.proc-tono--danger { background: #ef4444; }

@media (max-width: 1100px) {
  .proc-lineup { flex-wrap: wrap; gap: 16px 0; }
  .proc-step { flex: 0 0 25%; }
  .proc-connector { display: none; }
}
@media (max-width: 640px) {
  .proc-step { flex: 0 0 33.33%; }
}
</style>
