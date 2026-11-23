<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'

/* Envoltorio ECharts (mismo patrón de carga modular de useChartEcharts). */
const props = defineProps<{ option: any; alto?: number }>()

const cont = ref<HTMLElement | null>(null)
let chart: any = null
let ro: ResizeObserver | null = null

async function init() {
  if (!cont.value) return
  const echarts = await import('echarts/core')
  const { BarChart, PieChart, LineChart } = await import('echarts/charts')
  const { GridComponent, TooltipComponent, LegendComponent, TitleComponent, DataZoomComponent } = await import('echarts/components')
  const { CanvasRenderer } = await import('echarts/renderers')
  echarts.use([BarChart, PieChart, LineChart, GridComponent, TooltipComponent, LegendComponent, TitleComponent, DataZoomComponent, CanvasRenderer])
  chart = echarts.init(cont.value, undefined, { renderer: 'canvas' })
  if (props.option) chart.setOption(props.option)
  ro = new ResizeObserver(() => chart?.resize())
  ro.observe(cont.value)
}

watch(() => props.option, (opt) => {
  if (chart && opt) chart.setOption(opt, { notMerge: true })
}, { deep: true })

onMounted(() => { nextTick(init) })
onBeforeUnmount(() => { ro?.disconnect(); chart?.dispose(); chart = null })
</script>

<template>
  <div ref="cont" class="ond-grafico" :style="{ height: (alto || 340) + 'px' }"></div>
</template>

<style scoped>
.ond-grafico { width: 100%; min-height: 220px; }
</style>
