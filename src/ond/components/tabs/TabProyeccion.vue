<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../../stores/ond'
import { colsProyeccion } from '../../utils/columnas'
import { columnas, donut } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'
import OndMapa from '../OndMapa.vue'
import { categoriaPorMunicipio, sumarPorMunicipio, detallesPorMunicipio } from '../../utils/geo'

/* Pestaña · Proyección de riesgo a 3 meses (escenarios por municipio). */
const ond = useOndStore()
const est = computed(() => ond.estados.proyeccion)

const filas = computed(() => [...ond.proyeccion].sort((a, b) => (Number(b.recurrencia_eventos) || 0) - (Number(a.recurrencia_eventos) || 0)))

const COL_RIESGO: Record<string, string> = { alto: '#DC2626', medio: '#D97706', moderado: '#D97706', bajo: '#059669' }

const niveles = computed(() => {
  const m = new Map<string, number>()
  for (const r of filas.value) m.set(r.nivel_riesgo || 'sin dato', (m.get(r.nivel_riesgo || 'sin dato') || 0) + 1)
  return [...m].map(([nombre, valor]) => ({ nombre, valor }))
})

const chartNiveles = computed(() => donut(niveles.value, niveles.value.map(n => COL_RIESGO[n.nombre] || '#64748b')))

const topRecurrencia = computed(() => {
  const top = filas.value.slice(0, 15)
  return columnas(
    top.map(r => r.municipio_nombre || '—'),
    [{ nombre: 'Recurrencia de eventos históricos', datos: top.map(r => Number(r.recurrencia_eventos || 0)), color: '#1A365D' }]
  )
})

/* ── Mapa de riesgo (categorías alto/medio/bajo) ───────────────────── */
const mapaCategorias = computed(() => categoriaPorMunicipio(filas.value, 'nivel_riesgo'))
const mapaRecurrencia = computed(() => sumarPorMunicipio(filas.value, ['recurrencia_eventos']))
const mapaDetalles = computed(() =>
  detallesPorMunicipio(filas.value, r =>
    `Riesgo ${r.nivel_riesgo || 's/d'} · recurrencia ${Number(r.recurrencia_eventos || 0).toLocaleString('es-BO')} eventos`, 3)
)
</script>

<template>
  <div>
    <OndMapa
      titulo="Mapa de proyección de riesgo a 3 meses"
      sub="Rojo = alto · Ámbar = medio · Verde = bajo. Escenario por municipio según recurrencia de eventos. El filtro global «Evento adverso» sí recalcula la proyección."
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
          <h3>Recurrencia histórica — municipios con mayor exposición</h3>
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
@media (max-width: 1000px) { .charts-grid { grid-template-columns: 1fr; } }
</style>
