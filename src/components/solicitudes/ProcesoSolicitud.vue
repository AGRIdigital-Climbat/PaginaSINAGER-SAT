<script setup lang="ts">
/* Línea de progreso del expediente: los 8 estados del proceso.
 * Las etapas internas (17 en `cat-etapas`) se agrupan para no saturar al usuario. */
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

    <ol class="proc-linea">
      <li
        v-for="(g, i) in GRUPOS_PROCESO"
        :key="g.key"
        class="proc-paso"
        :class="[`proc-paso--${estadoDe(i)}`, { 'proc-paso--pendiente-backend': g.pendienteBackend }]"
      >
        <span class="proc-marca">
          <svg v-if="estadoDe(i) === 'hecho'" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span v-else>{{ i + 1 }}</span>
        </span>
        <span class="proc-etiqueta">{{ g.etiqueta }}</span>
        <span v-if="!compacta" class="proc-resumen">{{ g.resumen }}</span>
        <span v-if="g.pendienteBackend && estadoDe(i) !== 'hecho'" class="proc-flag">pendiente de backend</span>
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

.proc-linea {
  list-style: none; margin: 14px 0 0; padding: 0;
  display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px;
}
.proc-paso {
  display: flex; flex-direction: column; gap: 4px;
  padding: 8px; border-radius: 8px; border: 1px solid var(--gray-200, #e5e7eb);
  background: var(--gray-50, #f9fafb);
}
.proc-marca {
  width: 20px; height: 20px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 10.5px; font-weight: 700;
  background: var(--gray-200, #e5e7eb); color: var(--gray-600, #4b5563);
}
.proc-etiqueta { font-size: 11px; font-weight: 700; color: var(--gray-600, #4b5563); line-height: 1.25; }
.proc-resumen { font-size: 10.5px; color: var(--gray-400, #9ca3af); line-height: 1.3; }
.proc-flag { font-size: 9.5px; color: #92400e; background: #fef3c7; padding: 1px 5px; border-radius: 4px; align-self: flex-start; }

.proc-paso--hecho { background: #f0fdf4; border-color: #bbf7d0; }
.proc-paso--hecho .proc-marca { background: #15803d; color: #fff; }
.proc-paso--hecho .proc-etiqueta { color: #166534; }

.proc-paso--actual { background: #eff6ff; border-color: #93c5fd; }
.proc-paso--actual .proc-marca { background: #1d4ed8; color: #fff; }
.proc-paso--actual .proc-etiqueta { color: #1e3a8a; }

.proc-etapa-actual { margin: 12px 0 0; font-size: 12px; color: var(--gray-500, #6b7280); }
.proc-tono { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-left: 4px; vertical-align: middle; }
.proc-tono--neutral { background: var(--gray-300, #d1d5db); }
.proc-tono--info { background: #3b82f6; }
.proc-tono--warning { background: #f59e0b; }
.proc-tono--success { background: #22c55e; }
.proc-tono--danger { background: #ef4444; }

@media (max-width: 1100px) {
  .proc-linea { grid-template-columns: repeat(4, 1fr); }
}
@media (max-width: 640px) {
  .proc-linea { grid-template-columns: repeat(2, 1fr); }
}
</style>