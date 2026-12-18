<script setup lang="ts">
import { computed, ref } from 'vue'
import { useOndStore } from '../../stores/ond'
import { fmtFechaHora, numberOrNull, colsPorEvento } from '../../utils/columnas'
import { barrasAfectacion, serieLinea } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import { sumarPorMunicipio, topEventosPorMunicipio, matrizCalor } from '../../utils/geo'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'
import OndMapa from '../OndMapa.vue'
import OndHeatTable from '../OndHeatTable.vue'

/* Pestaña 1 · Situación nacional.
   El corte es siempre el de la última actualización de la base OND.
   Toda la sección se construye desde /afectacion/por-evento, que SÍ
   responde a la barra de filtros (eventos, fechas, alcance territorial). */
const ond = useOndStore()
const est = computed(() => ond.estados.porEvento)

/* Con `agrupar_por=categoria` las filas NO traen `id_tipo_evento`: traen
   `categoria`/`nombre`. No se descartan; se pinta el criterio vigente. */
const esCategoria = computed(() => ond.reporteAgrupacion === 'categoria')
const nombreFila = (r: any) => r?.evento?.nombre || r?.categoria || r?.nombre || r?.grupo || 'Sin clasificar'
/* MD §7: null/sin registro sigue siendo null (guion), nunca 0. */
const num = (v: any): number | null => {
  if (v === null || v === undefined || v === '' || v === '-' || v === '—') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

const afectacion = computed(() =>
  ond.porEvento.map(r => ({
    evento_nombre: nombreFila(r),
    municipios: r.municipios ?? null,
    familias_afectadas: r.familias_afectadas ?? null,
    familias_damnificadas: r.familias_damnificadas ?? null
  }))
)

const chartOpt = computed(() => {
  const rows = [...afectacion.value]
    .sort((a, b) => (num(b.familias_afectadas) ?? -1) - (num(a.familias_afectadas) ?? -1) ||
                    (num(b.familias_damnificadas) ?? -1) - (num(a.familias_damnificadas) ?? -1))
    .slice(0, 18)
  return barrasAfectacion(
    rows.map(r => r.evento_nombre),
    rows.map(r => num(r.familias_afectadas)),
    rows.map(r => num(r.familias_damnificadas))
  )
})

/* Segunda tabla: los mismos eventos con TODOS los indicadores. */
const filasEvento = computed(() => ond.porEvento)
const colEvento = colsPorEvento

const colsSituacion = [
  { key: 'evento_nombre', label: 'Evento / categoría', get: (r: any) => r.evento_nombre || 'Sin clasificar', wch: 30 },
  { key: 'municipios', label: 'Municipios', tipo: 'num' as const },
  { key: 'familias_afectadas', label: 'Familias afectadas', tipo: 'num' as const },
  { key: 'familias_damnificadas', label: 'Familias damnificadas', tipo: 'num' as const }
]

const subtitulo = computed(() => `Corte ${fmtFechaHora(ond.fechaCorte) || '—'} · Fuente: ${ond.fuente}`)

/* ── Mapa nacional (coroplético): afectadas y damnificadas, series SEPARADAS ── */
const mapaAfectadas = computed(() => sumarPorMunicipio(ond.porMunicipio, ['familias_afectadas']))
const mapaDamnificadas = computed(() => sumarPorMunicipio(ond.porMunicipio, ['familias_damnificadas']))
const mapaDetalles = computed(() => topEventosPorMunicipio(ond.porMunicipio))

/* ── Mapa de calor evento × departamento (métrica conmutable, nunca suma) ── */
const metricaCalor = ref<'afectadas' | 'damnificadas'>('afectadas')
const campoCalor = computed(() => metricaCalor.value === 'afectadas' ? 'familias_afectadas' : 'familias_damnificadas')
const calorEventoDepto = computed(() => matrizCalor(
  ond.porMunicipio,
  r => r.tipo_evento?.nombre || 'Sin clasificar',
  r => r.departamento?.nombre || '—',
  [campoCalor.value],
  { filas: 'total', cols: 'alpha' }
))

/* ── Serie anual nacional (líneas separadas por métrica) ─────────────── */
const serieAnual = computed(() => {
  const m = new Map<string, { af: number | null; da: number | null }>()
  for (const r of ond.porMunicipio) {
    const anio = String(r.fecha_evento || r.fecha_registro || '').slice(0, 4)
    if (!anio || anio.length !== 4) continue
    const cur = m.get(anio) || { af: null, da: null }
    const af = numberOrNull(r.familias_afectadas)
    const da = numberOrNull(r.familias_damnificadas)
    if (af !== null) cur.af = (cur.af ?? 0) + af
    if (da !== null) cur.da = (cur.da ?? 0) + da
    m.set(anio, cur)
  }
  const anios = [...m.keys()].sort()
  return serieLinea(
    anios,
    [
      { nombre: 'Familias afectadas', datos: anios.map(a => m.get(a)!.af), color: '#D97706' },
      { nombre: 'Familias damnificadas', datos: anios.map(a => m.get(a)!.da), color: '#DC2626' }
    ],
    { unidad: 'Familias' }
  )
})
</script>

<template>
  <div>
    <OndMapa
      titulo="Mapa nacional — familias por municipio"
      sub="Dos métricas independientes, nunca sumadas: cambie entre familias afectadas y damnificadas. Pase el cursor o haga clic en un municipio."
      modo="num"
      unidad="Familias afectadas"
      :valores="mapaAfectadas"
      unidad-alt="Familias damnificadas"
      :valores-alt="mapaDamnificadas"
      :scope="ond.geoScope"
      :detalles="mapaDetalles"
      endpoint="/afectacion/por-municipio"
      :query="() => ondQueries.porMunicipio(ond)"
    />

    <div class="chart-card">
      <div class="chart-head">
        <h3>Familias afectadas y damnificadas por {{ esCategoria ? 'categoría' : 'evento' }} · top 18</h3>
        <OndApiLink endpoint="/afectacion/por-evento" :query="() => ondQueries.porEvento(ond)" />
      </div>
      <OndGrafico :option="chartOpt" :alto="430" />
    </div>

    <div class="chart-card">
      <div class="chart-head">
        <h3>Serie anual de familias (línea temporal)</h3>
        <OndApiLink endpoint="/afectacion/por-municipio" :query="() => ondQueries.porMunicipio(ond)" />
      </div>
      <OndGrafico :option="serieAnual" :alto="320" />
    </div>

    <OndHeatTable
      :titulo="`Mapa de calor — familias ${metricaCalor} por evento × departamento`"
      sub="Intensidad ámbar→rojo sobre el máximo global. Combine el filtro «Evento adverso» y el rango de fechas con esta matriz."
      :unidad="metricaCalor === 'afectadas' ? 'Familias afectadas' : 'Familias damnificadas'"
      etiqueta-fila="Evento \\ Departamento"
      :filas="calorEventoDepto.filas"
      :columnas="calorEventoDepto.columnas"
      :matriz="calorEventoDepto.matriz"
      mode="num"
      endpoint="/afectacion/por-municipio"
      :query="() => ondQueries.porMunicipio(ond)"
    >
      <template #acciones>
        <div class="unit-switch" role="tablist" aria-label="Métrica del calor">
          <button type="button" :class="{ active: metricaCalor === 'afectadas' }" @click="metricaCalor = 'afectadas'">Afectadas</button>
          <button type="button" :class="{ active: metricaCalor === 'damnificadas' }" @click="metricaCalor = 'damnificadas'">Damnificadas</button>
        </div>
      </template>
    </OndHeatTable>

    <OndTabla
      :titulo="`Afectación consolidada por ${esCategoria ? 'categoría de evento' : 'evento adverso'}`"
      :subtitulo="subtitulo"
      endpoint="/afectacion/por-evento"
      :query="() => ondQueries.porEvento(ond)"
      :cols="colsSituacion"
      :rows="afectacion"
      :cargando="est.cargando"
      :error="est.error"
      :tam-pagina="12"
    />

    <OndTabla
      :titulo="`Indicadores completos por ${esCategoria ? 'categoría de evento' : 'evento adverso'}`"
      :subtitulo="subtitulo"
      endpoint="/afectacion/por-evento"
      :query="() => ondQueries.porEvento(ond)"
      :cols="colEvento"
      :rows="filasEvento"
      :cargando="est.cargando"
      :error="est.error"
      :tam-pagina="12"
    />
  </div>
</template>

<style scoped>
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; flex-wrap: wrap; gap: 8px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
.unit-switch { display: inline-flex; flex-wrap: wrap; gap: 2px; background: var(--gray-100, #f1f5f9); border-radius: 9px; padding: 3px; border: 1px solid var(--gray-200, #e2e8f0); }
.unit-switch button { border: none; background: none; padding: 6px 10px; border-radius: 7px; font-size: 12px; font-weight: 600; color: var(--gray-500, #64748b); cursor: pointer; transition: background .2s, color .2s, box-shadow .2s; white-space: nowrap; }
.unit-switch button:hover { color: var(--gray-800, #1e293b); }
.unit-switch button.active { background: #fff; color: var(--primary, #1A365D); box-shadow: 0 1px 3px rgba(15, 23, 42, .12); }
</style>
