<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  verificacion: Record<string, any>
  titulo?: string
  indice?: number | null
}>()

const R = 42
const C = 2 * Math.PI * R

function colorDe(val: number): string {
  if (val >= 0.8) return 'var(--success)'
  if (val >= 0.5) return 'var(--warning)'
  return 'var(--danger)'
}

const valorDonut = computed(() => props.indice ?? (props.verificacion.precision_at_5 ?? 0))
const indiceVal = computed(() => Math.round(valorDonut.value * 100))
const indiceColor = computed(() => colorDe(valorDonut.value))
const totalQueries = computed(() => props.verificacion.total_queries ?? 0)

const barras = computed(() => {
  const v = props.verificacion
  return [
    { etiqueta: 'Primer resultado', valor: v.precision_at_1 ?? 0 },
    { etiqueta: 'Dentro de los 3 mejores', valor: v.precision_at_3 ?? 0 },
    { etiqueta: 'Dentro de los 5 mejores', valor: v.precision_at_5 ?? 0 },
    { etiqueta: 'Similitud del contenido', valor: v.average_similarity ?? 0 },
  ]
})
</script>

<template>
  <div class="quality">
    <div class="quality-summary">
      <div class="donut" :style="{ '--color': indiceColor }">
        <svg viewBox="0 0 100 100">
          <circle class="donut-bg" cx="50" cy="50" :r="R" />
          <circle class="donut-fg" cx="50" cy="50" :r="R" :stroke-dasharray="`${(indiceVal / 100) * C} ${C}`" />
        </svg>
        <div class="donut-value">{{ indiceVal }}%</div>
      </div>
      <div class="summary-text">
        <strong>{{ titulo || 'Índice de calidad' }}</strong>
        <p>Resultado global de las pruebas de búsqueda.</p>
        <span v-if="totalQueries" class="summary-note">{{ totalQueries }} consultas de prueba</span>
      </div>
    </div>

    <div class="bars">
      <div v-for="b in barras" :key="b.etiqueta" class="bar-item">
        <div class="bar-head">
          <span class="bar-label">{{ b.etiqueta }}</span>
          <span class="bar-value" :style="{ color: colorDe(b.valor) }">{{ Math.round(b.valor * 100) }}%</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" :style="{ width: Math.round(b.valor * 100) + '%', background: colorDe(b.valor) }"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.quality { display: flex; flex-direction: column; gap: 18px; }
.quality-summary { display: flex; align-items: center; gap: 18px; }
.donut { position: relative; width: 92px; height: 92px; flex-shrink: 0; }
.donut svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.donut-bg { fill: none; stroke: var(--gray-100); stroke-width: 10; }
.donut-fg { fill: none; stroke: var(--color, var(--primary-light)); stroke-width: 10; stroke-linecap: round; transition: stroke-dasharray 0.8s ease; }
.donut-value { position: absolute; inset: 0; display: grid; place-items: center; font-size: 19px; font-weight: 700; font-family: monospace; color: var(--gray-900); }
.summary-text strong { display: block; font-size: 14px; color: var(--gray-900); }
.summary-text p { font-size: 12.5px; color: var(--gray-500); line-height: 1.5; margin-top: 4px; }
.summary-note { display: inline-block; margin-top: 8px; font-size: 11px; font-weight: 600; color: var(--primary-light); background: var(--primary-50); padding: 3px 10px; border-radius: 999px; }
.bars { display: flex; flex-direction: column; gap: 14px; }
.bar-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 5px; }
.bar-label { font-size: 12.5px; font-weight: 600; color: var(--gray-700); }
.bar-value { font-size: 12.5px; font-weight: 700; font-family: monospace; }
.bar-track { height: 8px; border-radius: 999px; background: var(--gray-100); overflow: hidden; }
.bar-fill { height: 100%; border-radius: 999px; transition: width 0.7s ease; }
</style>
