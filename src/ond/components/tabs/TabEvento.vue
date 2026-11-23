<script setup lang="ts">
import { computed, ref } from 'vue'
import { useOndStore } from '../../stores/ond'
import { colsPorEvento, fmtFechaHora } from '../../utils/columnas'
import { barrasAfectacion, donut, serieLinea, PALETA_OND } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'
import OndMapa from '../OndMapa.vue'
import OndHeatTable from '../OndHeatTable.vue'
import { sumarPorMunicipio, topEventosPorMunicipio, matrizCalor } from '../../utils/geo'

/* Pestaña · Afectación desagregada por evento adverso.
   Afectadas y damnificadas se manejan SIEMPRE por separado. */
const ond = useOndStore()
const est = computed(() => ond.estados.porEvento)
const sub = computed(() => `Corte ${fmtFechaHora(ond.fechaCorte) || '—'} · ${ond.fuente}`)

const filas = computed(() => [...ond.porEvento].sort((a, b) =>
  (Number(b.familias_afectadas) || 0) - (Number(a.familias_afectadas) || 0) ||
  (Number(b.familias_damnificadas) || 0) - (Number(a.familias_damnificadas) || 0)))

const barras = computed(() => barrasAfectacion(
  filas.value.map(r => r.evento?.nombre || 'Sin clasificar'),
  filas.value.map(r => Number(r.familias_afectadas || 0)),
  filas.value.map(r => Number(r.familias_damnificadas || 0)),
  Math.max(340, filas.value.length * 30)
))

/* Donut de peso relativo con métrica conmutable (afectadas / damnificadas). */
const metricaDonut = ref<'afectadas' | 'damnificadas'>('afectadas')
const donutEventos = computed(() => {
  const campo = metricaDonut.value === 'afectadas' ? 'familias_afectadas' : 'familias_damnificadas'
  return donut(
    filas.value
      .map(r => ({ nombre: r.evento?.nombre || 'Sin clasificar', valor: Number((r as any)[campo] || 0) }))
      .filter(d => d.valor > 0),
    undefined,
    { topN: 10 }
  )
})

/* ── Mapa de calor evento × año + serie por evento (top 6) ──────────── */
const metricaCalorEv = ref<'afectadas' | 'damnificadas'>('afectadas')
const campoCalorEv = computed(() => metricaCalorEv.value === 'afectadas' ? 'familias_afectadas' : 'familias_damnificadas')
const calorEventoAnio = computed(() => matrizCalor(
  ond.porMunicipio,
  r => r.tipo_evento?.nombre || 'Sin clasificar',
  r => String(r.fecha_evento || r.fecha_registro || '').slice(0, 4) || null,
  [campoCalorEv.value],
  { filas: 'total', cols: 'natural' }
))

const serieEventos = computed(() => {
  const campo = campoCalorEv.value
  const totEv = new Map<string, number>()
  const aniosSet = new Set<string>()
  for (const r of ond.porMunicipio) {
    const ev = r.tipo_evento?.nombre || 'Sin clasificar'
    const anio = String(r.fecha_evento || r.fecha_registro || '').slice(0, 4)
    if (!anio) continue
    aniosSet.add(anio)
    totEv.set(ev, (totEv.get(ev) || 0) + Number((r as any)[campo] || 0))
  }
  const top = [...totEv].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0])
  const anios = [...aniosSet].sort()
  const serie: Record<string, Record<string, number>> = {}
  for (const r of ond.porMunicipio) {
    const ev = r.tipo_evento?.nombre || 'Sin clasificar'
    if (!top.includes(ev)) continue
    const anio = String(r.fecha_evento || r.fecha_registro || '').slice(0, 4)
    if (!anio) continue
    serie[ev] = serie[ev] || {}
    serie[ev][anio] = (serie[ev][anio] || 0) + Number((r as any)[campo] || 0)
  }
  return serieLinea(anios, top.map((ev, i) => ({ nombre: ev, datos: anios.map(a => serie[ev]?.[a] || 0), color: PALETA_OND[i % PALETA_OND.length] })), {
    unidad: metricaCalorEv.value === 'afectadas' ? 'Familias afectadas' : 'Familias damnificadas'
  })
})

/* ── Mapa por municipio (respeta el evento elegido en la barra de filtros) ── */
const mapaAfectadas = computed(() => sumarPorMunicipio(ond.porMunicipio, ['familias_afectadas']))
const mapaDamnificadas = computed(() => sumarPorMunicipio(ond.porMunicipio, ['familias_damnificadas']))
const mapaDetalles = computed(() => topEventosPorMunicipio(ond.porMunicipio))
const eventoSel = computed(() => ond.idTipoEvento != null ? ond.eventosFiltro.find(e => e.id === ond.idTipoEvento)?.nombre : null)
</script>

<template>
  <div>
    <OndMapa
      :titulo="eventoSel ? `Mapa de afectación — ${eventoSel}` : 'Mapa de afectación por municipio'"
      sub="Dos métricas independientes, nunca sumadas. Cambia el filtro «Evento adverso» para aislar un evento."
      modo="num"
      unidad="Familias afectadas"
      :valores="mapaAfectadas"
      unidad-alt="Familias damnificadas"
      :valores-alt="mapaDamnificadas"
      :scope="ond.geoScope"
      :detalles="mapaDetalles"
      endpoint="/afectacion/por-municipio"
      :query="() => ondQueries.porMunicipio(ond)"
      :texto-vacio="'Sin afectación registrada por municipio con el evento/filtro seleccionados.'"
    />

    <div class="charts-grid">
      <div class="chart-card">
        <div class="chart-head">
          <h3>Familias afectadas y damnificadas por evento adverso</h3>
          <OndApiLink endpoint="/afectacion/por-evento" :query="() => ondQueries.porEvento(ond)" />
        </div>
        <OndGrafico :option="barras" :alto="Math.max(340, filas.length * 30)" />
      </div>
      <div class="chart-card">
        <div class="chart-head">
          <h3>
            Peso relativo por evento — familias {{ metricaDonut }}
            <span class="unit-switch donut-switch" role="tablist" aria-label="Métrica del donut">
              <button type="button" role="tab" :class="{ active: metricaDonut === 'afectadas' }" @click="metricaDonut = 'afectadas'">Afectadas</button>
              <button type="button" role="tab" :class="{ active: metricaDonut === 'damnificadas' }" @click="metricaDonut = 'damnificadas'">Damnificadas</button>
            </span>
          </h3>
          <OndApiLink endpoint="/afectacion/por-evento" :query="() => ondQueries.porEvento(ond)" />
        </div>
        <OndGrafico :option="donutEventos" :alto="340" />
      </div>
    </div>

    <OndHeatTable
      :titulo="`Mapa de calor — familias ${metricaCalorEv} por evento × año`"
      sub="Cada columna es un año (según el rango de fechas del filtro). Amplíe el rango histórico para ver la evolución completa."
      :unidad="metricaCalorEv === 'afectadas' ? 'Familias afectadas' : 'Familias damnificadas'"
      etiqueta-fila="Evento \\ Año"
      :filas="calorEventoAnio.filas"
      :columnas="calorEventoAnio.columnas"
      :matriz="calorEventoAnio.matriz"
      mode="num"
      endpoint="/afectacion/por-municipio"
      :query="() => ondQueries.porMunicipio(ond)"
    >
      <template #acciones>
        <div class="unit-switch" role="tablist" aria-label="Métrica del calor">
          <button type="button" :class="{ active: metricaCalorEv === 'afectadas' }" @click="metricaCalorEv = 'afectadas'">Afectadas</button>
          <button type="button" :class="{ active: metricaCalorEv === 'damnificadas' }" @click="metricaCalorEv = 'damnificadas'">Damnificadas</button>
        </div>
      </template>
    </OndHeatTable>

    <div class="chart-card">
      <div class="chart-head">
        <h3>
          Serie anual — top 6 eventos
          <span class="unit-switch" role="tablist" aria-label="Métrica de la serie">
            <button type="button" :class="{ active: metricaCalorEv === 'afectadas' }" @click="metricaCalorEv = 'afectadas'">Familias afectadas</button>
            <button type="button" :class="{ active: metricaCalorEv === 'damnificadas' }" @click="metricaCalorEv = 'damnificadas'">Familias damnificadas</button>
          </span>
        </h3>
        <OndApiLink endpoint="/afectacion/por-municipio" :query="() => ondQueries.porMunicipio(ond)" />
      </div>
      <OndGrafico :option="serieEventos" :alto="340" />
    </div>

    <OndTabla
      titulo="Afectación por evento adverso"
      :subtitulo="sub"
      endpoint="/afectacion/por-evento"
      :query="() => ondQueries.porEvento(ond)"
      :cols="colsPorEvento"
      :rows="filas"
      :cargando="est.cargando"
      :error="est.error"
      :tam-pagina="10"
    />
  </div>
</template>

<style scoped>
.charts-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 14px; margin-bottom: 14px; }
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); display: inline-flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.unit-switch {
  display: inline-flex; flex-wrap: wrap; gap: 2px; background: var(--gray-100, #f1f5f9);
  border-radius: 9px; padding: 3px; border: 1px solid var(--gray-200, #e2e8f0); align-self: flex-start;
}
.unit-switch button {
  border: none; background: none; padding: 6px 10px; border-radius: 7px;
  font-size: 12px; font-weight: 600; color: var(--gray-500, #64748b); cursor: pointer;
  transition: background 0.2s, color 0.2s, box-shadow 0.2s; white-space: nowrap;
}
.unit-switch button:hover { color: var(--gray-800, #1e293b); }
.unit-switch button.active { background: #fff; color: var(--primary, #1A365D); box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12); }
.donut-switch { padding: 2px; }
.donut-switch button { padding: 4px 9px; font-size: 11px; }
@media (max-width: 1000px) { .charts-grid { grid-template-columns: 1fr; } }
</style>
