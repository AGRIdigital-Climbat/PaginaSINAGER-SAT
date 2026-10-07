<template>
  <div class="sinb-chart-card sinb-grafica">
    <div class="sinb-chart-head">
      <span class="sinb-chart-title">{{ titulo }}</span>
      <span v-if="sub" class="sinb-grafica-sub">{{ sub }}</span>
      <slot name="extra" />
      <SinbChartTools :key="ver" :chart="chart.chart.value" :filas="filas" :nombre="nombre ?? titulo" />
    </div>
    <div ref="el" class="sinb-chart" :class="{ 'es-clickeable': clickeable }" :style="{ minHeight: alto }"></div>
  </div>
</template>

<script setup lang="ts">
/* Tarjeta de gráfica reutilizable (pestañas Gráficos del SIN-B):
   option ECharts reactivo + export PNG/CSV (SinbChartTools).
   SinbChartTools captura `filas` al montar → se remonta con `ver`
   cuando cambian los datos. */

import { ref, watch, nextTick } from 'vue'
import { useChartEcharts } from '../../../composables/useChartEcharts'
import SinbChartTools from './SinbChartTools.vue'

const props = defineProps<{
  titulo: string
  sub?: string
  /** Opción ECharts (se re-evalúa con setOption al cambiar). */
  option: any
  /** Datos visibles para el CSV: [[cab...], [fila...], ...] */
  filas?: any[][]
  nombre?: string
  alto?: string
  /** true: el área de la gráfica muestra cursor de clic y emite `click`. */
  clickeable?: boolean
}>()

const emit = defineEmits<{ (e: 'click', params: any): void }>()

const el = ref<HTMLElement | null>(null)
const ver = ref(0)
const chart = useChartEcharts(el, () => props.option)

/* Clic en un elemento de la gráfica → se reenvía al padre (modal de detalle). */
watch(chart.chart, (c) => {
  if (c) c.on('click', (p: any) => emit('click', p))
}, { immediate: true })

watch(() => props.option, () => { nextTick(() => chart.updateOption()) })
watch(() => props.filas, () => { ver.value++ })
</script>

<style scoped>
.sinb-grafica { display: flex; flex-direction: column; }
.sinb-grafica-sub { font-size: 11.5px; color: var(--gray-500, #6B7280); margin-right: auto; }
.es-clickeable { cursor: pointer; }
</style>
