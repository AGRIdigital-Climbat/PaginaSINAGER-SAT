<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../../stores/ond'
import { colsPorDepartamento, colsPorProvincia, normalizarFilasPorDisponibilidad, numberOrNull, fmtFechaHora } from '../../utils/columnas'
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
const estProvincia = computed(() => ond.estados.porProvincia)
/* MD §8.3: el endpoint nuevo devuelve `disponibilidad` por indicador. */
const filasProvincia = computed(() => normalizarFilasPorDisponibilidad(ond.porProvincia as any[]))
const filas = computed(() => normalizarFilasPorDisponibilidad(ond.porDepto as any[])
  .slice()
  .sort((a: any, b: any) =>
    (numberOrNull(b.familias_afectadas) ?? -1) - (numberOrNull(a.familias_afectadas) ?? -1) ||
    (numberOrNull(b.familias_damnificadas) ?? -1) - (numberOrNull(a.familias_damnificadas) ?? -1)))

const barras = computed(() => barrasAfectacion(
  filas.value.map((r: any) => r.departamento?.nombre || '—'),
  filas.value.map((r: any) => numberOrNull(r.familias_afectadas)),
  filas.value.map((r: any) => numberOrNull(r.familias_damnificadas)),
  Math.max(300, filas.value.length * 34)
))

const municipiosDonut = computed(() => {
  const reportados = filas.value
    .map((r: any) => ({ nombre: r.departamento?.nombre || '—', valor: numberOrNull(r.municipios) }))
    .filter((d): d is { nombre: string; valor: number } => d.valor != null && d.valor > 0)
  return donut(reportados)
})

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
  filas: filas.value.map((r: any) => r.departamento?.nombre || '—'),
  columnas: IND_COLS.map(c => c[0]),
  matriz: filas.value.map((r: any) => IND_COLS.map(([, k]) => numberOrNull((r as any)[k])))
}))
const mapaDetalles = computed(() => {
  const m = new Map<number, string[]>()
  const val = (v: any) => v === null ? '-' : Number(v).toLocaleString('es-BO')
  for (const r of filas.value) {
    const id = Number((r as any).id_departamento ?? (r as any).departamento?.id)
    if (!id) continue
    m.set(id, [
      `${val(numberOrNull((r as any).municipios))} municipios afectados`,
      `${val(numberOrNull((r as any).comunidades))} comunidades`,
      `${val(numberOrNull((r as any).viviendas_afectadas))} viviendas afectadas · ${val(numberOrNull((r as any).viviendas_destruidas))} destruidas`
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

    <OndTabla
      titulo="Afectación por provincia"
      :subtitulo="sub"
      endpoint="/afectacion/por-provincia"
      :query="() => ondQueries.porProvincia(ond)"
      :cols="colsPorProvincia"
      :rows="filasProvincia"
      :cargando="estProvincia.cargando"
      :error="estProvincia.error"
      :tam-pagina="15"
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
