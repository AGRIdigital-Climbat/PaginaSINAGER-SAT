<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../../stores/ond'
import { colsProyeccion, numberOrNull } from '../../utils/columnas'
import { columnas, donut, colorRiesgo, RIESGO } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'
import OndMapa from '../OndMapa.vue'
import { categoriaPorMunicipio, sumarPorMunicipio, detallesPorMunicipio } from '../../utils/geo'

/* Pestaña · Proyección de riesgo a 3 meses (escenarios por municipio). */
const ond = useOndStore()
const est = computed(() => ond.estados.proyeccion)
const criterioFiltro = computed(() => ond.reporteAgrupacion === 'categoria' ? 'Categoría de evento' : 'Evento adverso')

const filas = computed(() => [...ond.proyeccion].sort((a, b) =>
  (numberOrNull(b.recurrencia_eventos) ?? -1) - (numberOrNull(a.recurrencia_eventos) ?? -1)))

const niveles = computed(() => {
  const m = new Map<string, number>()
  for (const r of filas.value) m.set(r.nivel_riesgo || 'sin dato', (m.get(r.nivel_riesgo || 'sin dato') || 0) + 1)
  return [...m].map(([nombre, valor]) => ({ nombre, valor }))
})

const chartNiveles = computed(() => donut(niveles.value, niveles.value.map(n => colorRiesgo(n.nombre))))

const topRecurrencia = computed(() => {
  const top = filas.value.slice(0, 15)
  return columnas(
    top.map(r => r.municipio_nombre || '—'),
    [{
      nombre: 'Recurrencia de eventos históricos',
      /* Color por nivel de riesgo del municipio (misma paleta que mapa y dona). */
      datos: top.map(r => {
        const v = numberOrNull(r.recurrencia_eventos)
        return v === null ? null : { value: v, color: colorRiesgo(r.nivel_riesgo) }
      }),
      color: '#1A365D'
    }]
  )
})

/* ── Mapa de riesgo (categorías alto/medio/bajo) ───────────────────── */
const mapaCategorias = computed(() => categoriaPorMunicipio(filas.value, 'nivel_riesgo'))
const mapaRecurrencia = computed(() => sumarPorMunicipio(filas.value, ['recurrencia_eventos']))
const mapaDetalles = computed(() =>
  detallesPorMunicipio(filas.value, r => {
    const n = numberOrNull(r.recurrencia_eventos)
    return `Riesgo ${r.nivel_riesgo || 's/d'} · recurrencia ${n === null ? '-' : n.toLocaleString('es-BO')} eventos`
  }, 3)
)
</script>

<template>
  <div>
    <OndMapa
      titulo="Mapa de proyección de riesgo a 3 meses"
      :sub="`Rojo = alto · Ámbar = medio · Verde = bajo. Escenario por municipio según recurrencia de eventos. El filtro global «${criterioFiltro}» sí recalcula la proyección.`"
      modo="riesgo"
      unidad="Nivel de riesgo proyectado"
      :categorias="mapaCategorias"
      :scope="ond.geoScope"
      :valores="mapaRecurrencia"
      :detalles="mapaDetalles"
      endpoint="/proyeccion-riesgo"
      :query="() => ondQueries.proyeccion(ond)"
      texto-vacio="Sin proyecciones de riesgo con el filtro de evento actual."
    />

    <div class="charts-grid">
      <div class="chart-card">
        <div class="chart-head">
          <h3>
            Recurrencia histórica — municipios con mayor exposición
            <span class="riesgo-chips" title="Las barras se colorean según el nivel de riesgo proyectado del municipio (misma escala que el mapa y la dona)">
              <span class="rc"><i :style="{ background: RIESGO.alto }"></i>Alto</span>
              <span class="rc"><i :style="{ background: RIESGO.medio }"></i>Medio</span>
              <span class="rc"><i :style="{ background: RIESGO.bajo }"></i>Bajo</span>
              <span class="rc"><i :style="{ background: RIESGO.sin }"></i>Sin proyección</span>
            </span>
          </h3>
          <OndApiLink endpoint="/proyeccion-riesgo" :query="() => ondQueries.proyeccion(ond)" />
        </div>
        <OndGrafico :option="topRecurrencia" :alto="330" />
      </div>
      <div class="chart-card">
        <div class="chart-head">
          <h3>Municipios por nivel de riesgo proyectado</h3>
          <OndApiLink endpoint="/proyeccion-riesgo" :query="() => ondQueries.proyeccion(ond)" />
        </div>
        <OndGrafico :option="chartNiveles" :alto="330" />
      </div>
    </div>

    <OndTabla
      titulo="Proyección de riesgo a 3 meses por municipio"
      :subtitulo="`Fuente: ${ond.fuente} · Escenario a 3 meses según recurrencia`"
      endpoint="/proyeccion-riesgo"
      :query="() => ondQueries.proyeccion(ond)"
      :cols="colsProyeccion"
      :rows="filas"
      :cargando="est.cargando"
      :error="est.error"
      :tam-pagina="20"
    />
  </div>
</template>

<style scoped>
.filtros-propio { display: flex; align-items: flex-end; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.filtro-group { display: flex; flex-direction: column; gap: 3px; min-width: 170px; }
.filtro-group label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--gray-500, #64748b); }
.input { padding: 6px 9px; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 7px; font-size: 12.5px; background: #fff; color: var(--gray-800, #1e293b); min-height: 32px; }
.charts-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 14px; margin-bottom: 14px; }
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
.riesgo-chips { display: inline-flex; align-items: center; gap: 10px; font-size: 10.5px; font-weight: 700; color: var(--gray-500, #64748b); text-transform: none; letter-spacing: 0; }
.riesgo-chips .rc { display: inline-flex; align-items: center; gap: 4px; }
.riesgo-chips .rc i { width: 10px; height: 10px; border-radius: 3px; border: 1px solid rgba(0, 0, 0, .12); display: inline-block; }
@media (max-width: 1000px) { .charts-grid { grid-template-columns: 1fr; } }
</style>
