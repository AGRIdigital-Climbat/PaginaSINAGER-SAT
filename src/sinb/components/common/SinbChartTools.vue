<template>
  <div class="sinb-chart-tools">
    <button type="button" class="btn btn-ghost btn-sm" title="Descargar gráfica como imagen PNG" @click="png">PNG</button>
    <button type="button" class="btn btn-ghost btn-sm" title="Descargar los datos visibles en CSV" @click="csv" :disabled="!filas.length">CSV</button>
  </div>
</template>

<script setup lang="ts">
/* ═══ C13 — Herramientas de gráfica interactiva (§1.8):
   export PNG (ECharts getDataURL) + CSV de los datos visibles. ═══ */

const props = defineProps<{
  /** Instancia ECharts (chart.value del composable useChartEcharts). */
  chart: any
  /** Datos visibles de la gráfica: [[encabezado...], [fila...], ...] */
  filas?: any[][]
  nombre?: string
}>()

const filas = props.filas ?? []

function nombre() { return (props.nombre || 'grafica-sinb').replace(/[^\w-]+/g, '_') }

function png() {
  try {
    const url = props.chart?.getDataURL?.({ pixelRatio: 2, backgroundColor: '#ffffff' })
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = `${nombre()}.png`
    a.click()
  } catch { /* gráfica no lista todavía */ }
}

function csv() {
  if (!filas.length) return
  const txt = filas
    .map((fila) => fila.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob(['\ufeff' + txt], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${nombre()}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
</script>

<style scoped>
.sinb-chart-tools { display: inline-flex; gap: 6px; }
</style>
