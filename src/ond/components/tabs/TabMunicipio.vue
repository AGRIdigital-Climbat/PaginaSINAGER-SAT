<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../../stores/ond'
import { colsPorMunicipio, numberOrNull, fmtFechaHora } from '../../utils/columnas'
import { columnas } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'
import OndMapa from '../OndMapa.vue'
import { conteoPorMunicipio, detallesPorMunicipio } from '../../utils/geo'

/* Pestaña · Detalle de afectación por municipio (registro a registro,
   con código INE, evento y fecha — requisito §4 del documento). */
const ond = useOndStore()
const est = computed(() => ond.estados.porMunicipio)
const sub = computed(() => `Corte ${fmtFechaHora(ond.fechaCorte) || '—'} · ${ond.fuente}`)

const filas = computed(() => ond.porMunicipio)

/* Serie anual: familias afectadas/damnificadas por año del evento. */
const porAnio = computed(() => {
  const mapa = new Map<string, { af: number | null; da: number | null }>()
  for (const r of filas.value) {
    const anio = String(r.fecha_evento || r.fecha_registro || '').slice(0, 4)
    if (!anio || anio.length !== 4) continue
    const m = mapa.get(anio) || { af: null, da: null }
    const af = numberOrNull(r.familias_afectadas)
    const da = numberOrNull(r.familias_damnificadas)
    if (af !== null) m.af = (m.af ?? 0) + af
    if (da !== null) m.da = (m.da ?? 0) + da
    mapa.set(anio, m)
  }
  const anios = [...mapa.keys()].sort()
  return { anios, af: anios.map(a => mapa.get(a)!.af), da: anios.map(a => mapa.get(a)!.da) }
})

const chartAnios = computed(() => columnas(
  porAnio.value.anios,
  [
    { nombre: 'Familias afectadas', datos: porAnio.value.af, color: '#D97706' },
    { nombre: 'Familias damnificadas', datos: porAnio.value.da, color: '#DC2626' }
  ]
))

/* ── Mapa: densidad de registros EDAN (localidades) por municipio ──── */
const mapaValores = computed(() => conteoPorMunicipio(filas.value))
const mapaDetalles = computed(() =>
  detallesPorMunicipio(
    [...filas.value].sort((a, b) => String(b.fecha_evento || '').localeCompare(String(a.fecha_evento || ''))),
    r => r.localidad ? `${r.localidad} · ${r.tipo_evento?.nombre || 's/evento'} · ${String(r.fecha_evento || '').slice(0, 10)}` : null,
    6
  )
)
</script>

<template>
  <div>
    <OndMapa
      titulo="Mapa de densidad — registros EDAN por municipio"
      sub="Cada unidad es una localidad evaluada (no familias). Clic en el municipio para ver sus localidades y eventos."
      modo="num"
      escala="fija"
      unidad="Registros EDAN (localidades)"
      :valores="mapaValores"
      :scope="ond.geoScope"
      :detalles="mapaDetalles"
      endpoint="/afectacion/por-municipio"
      :query="() => ondQueries.porMunicipio(ond)"
    />

    <div class="chart-card">
      <div class="chart-head">
        <h3>Evolución anual de familias por evento registrado <span class="nota">(años presentes en el filtro actual)</span></h3>
        <OndApiLink endpoint="/afectacion/por-municipio" :query="() => ondQueries.porMunicipio(ond)" />
      </div>
      <OndGrafico :option="chartAnios" :alto="320" />
    </div>

    <OndTabla
      titulo="Detalle de afectación por municipio"
      :subtitulo="sub"
      endpoint="/afectacion/por-municipio"
      :query="() => ondQueries.porMunicipio(ond)"
      :cols="colsPorMunicipio"
      :rows="filas"
      :cargando="est.cargando"
      :error="est.error"
      :tam-pagina="25"
    />
  </div>
</template>

<style scoped>
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
.nota { font-size: 11px; color: var(--gray-400, #94a3b8); font-weight: 500; }
</style>
