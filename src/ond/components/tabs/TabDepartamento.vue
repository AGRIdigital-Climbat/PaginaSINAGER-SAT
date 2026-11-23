<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../../stores/ond'
import { colsPorDepartamento, fmtFechaHora } from '../../utils/columnas'
import { barrasAfectacion, donut } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'
import OndMapa from '../OndMapa.vue'
import OndHeatTable from '../OndHeatTable.vue'
import { sumarPorDepartamento } from '../../utils/geo'

/* Pestaña · Afectación desagregada por departamento. */
const ond = useOndStore()
const sub = computed(() => `Corte ${fmtFechaHora(ond.fechaCorte) || '—'} · ${ond.fuente}`)
const est = computed(() => ond.estados.porDepto)
const filas = computed(() => [...ond.porDepto].sort((a, b) =>
  (Number(b.familias_afectadas) || 0) - (Number(a.familias_afectadas) || 0) ||
  (Number(b.familias_damnificadas) || 0) - (Number(a.familias_damnificadas) || 0)))

const barras = computed(() => barrasAfectacion(
  filas.value.map(r => r.departamento?.nombre || '—'),
  filas.value.map(r => Number(r.familias_afectadas || 0)),
  filas.value.map(r => Number(r.familias_damnificadas || 0)),
  Math.max(300, filas.value.length * 34)
))

const municipiosDonut = computed(() => donut(
  filas.value.map(r => ({ nombre: r.departamento?.nombre || '—', valor: Number(r.municipios || 0) }))
))

/* ── Mapa coroplético por departamento (afectadas y damnificadas separadas) ── */
const mapaAfectadas = computed(() => sumarPorDepartamento(filas.value, ['familias_afectadas']))
const mapaDamnificadas = computed(() => sumarPorDepartamento(filas.value, ['familias_damnificadas']))

/* ── Mapa de calor: indicadores × departamento (escala relativa por columna) ── */
const IND_COLS: Array<[string, string]> = [
  ['Municipios', 'municipios'],
  ['Comunidades', 'comunidades'],
  ['Fam. afectadas', 'familias_afectadas'],
  ['Fam. damnificadas', 'familias_damnificadas'],
  ['Viv. afectadas', 'viviendas_afectadas'],
  ['Viv. destruidas', 'viviendas_destruidas'],
  ['Ha. afectadas', 'has_afectadas'],
  ['Ha. perdidas', 'has_perdidas'],
  ['Ganado afectado', 'ganado_afectadas'],
  ['Ganado perdido', 'ganado_perdido'],
  ['Fallecidos', 'fallecidos'],
  ['Desaparecidos', 'desaparecidos'],
  ['Evacuados', 'evacuados']
]
const calorIndicadores = computed(() => ({
  filas: filas.value.map(r => r.departamento?.nombre || '—'),
  columnas: IND_COLS.map(c => c[0]),
  matriz: filas.value.map(r => IND_COLS.map(([, k]) => Number((r as any)[k] || 0)))
}))
const mapaDetalles = computed(() => {
  const m = new Map<number, string[]>()
  for (const r of filas.value) {
    const id = Number(r.id_departamento ?? r.departamento?.id)
    if (!id) continue
    m.set(id, [
      `${Number(r.municipios || 0).toLocaleString('es-BO')} municipios afectados`,
      `${Number(r.comunidades || 0).toLocaleString('es-BO')} comunidades`,
      `${Number(r.viviendas_afectadas || 0).toLocaleString('es-BO')} viviendas afectadas · ${Number(r.viviendas_destruidas || 0).toLocaleString('es-BO')} destruidas`
    ])
  }
  return m
})
</script>

<template>
  <div>
    <OndMapa
      titulo="Mapa de afectación por departamento"
      sub="Dos métricas independientes, nunca sumadas. Los polígonos se disuelven por departamento. Clic para ver el detalle."
      modo="num"
      unidad="Familias afectadas"
      agrupar="departamento"
      :valores="mapaAfectadas"
      unidad-alt="Familias damnificadas"
      :valores-alt="mapaDamnificadas"
      :scope="ond.geoScope"
      :detalles="mapaDetalles"
      endpoint="/afectacion/por-departamento"
      :query="() => ondQueries.porDepartamento(ond)"
    />

    <div class="charts-grid">
      <div class="chart-card">
        <div class="chart-head">
          <h3>Familias afectadas y damnificadas por departamento</h3>
          <OndApiLink endpoint="/afectacion/por-departamento" :query="() => ondQueries.porDepartamento(ond)" />
        </div>
        <OndGrafico :option="barras" :alto="Math.max(300, filas.length * 34)" />
      </div>
      <div class="chart-card">
        <div class="chart-head">
          <h3>Municipios afectados por departamento</h3>
          <OndApiLink endpoint="/afectacion/por-departamento" :query="() => ondQueries.porDepartamento(ond)" />
        </div>
        <OndGrafico :option="municipiosDonut" :alto="330" />
      </div>
    </div>

    <OndHeatTable
      titulo="Mapa de calor — indicadores por departamento"
      sub="Cada columna se escala por su propio máximo: el color compara departamentos DENTRO de un mismo indicador (afectadas y damnificadas siguen en columnas separadas)."
      unidad="Indicadores OND"
      etiqueta-fila="Departamento \\ Indicador"
      :filas="calorIndicadores.filas"
      :columnas="calorIndicadores.columnas"
      :matriz="calorIndicadores.matriz"
      mode="col"
      endpoint="/afectacion/por-departamento"
      :query="() => ondQueries.porDepartamento(ond)"
    />

    <OndTabla
      titulo="Afectación por departamento"
      :subtitulo="sub"
      endpoint="/afectacion/por-departamento"
      :query="() => ondQueries.porDepartamento(ond)"
      :cols="colsPorDepartamento"
      :rows="filas"
      :cargando="est.cargando"
      :error="est.error"
      :tam-pagina="10"
    />
  </div>
</template>

<style scoped>
.charts-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 14px; margin-bottom: 14px; }
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
@media (max-width: 1000px) { .charts-grid { grid-template-columns: 1fr; } }
</style>
