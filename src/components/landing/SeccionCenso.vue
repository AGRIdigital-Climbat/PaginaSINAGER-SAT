<template>
  <section id="metricas-censo" ref="raiz" class="sec-metricas sec--banda">
    <div class="sec-in">
      <header class="sec-head" style="--ac: #D97706; --ac-soft: #FFF7ED">
        <span class="sec-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/><line x1="9" y1="10" x2="9.01" y2="10"/><line x1="15" y1="10" x2="15.01" y2="10"/></svg>
        </span>
        <div>
          <span class="sec-kicker">Censo 2024 — Base territorial</span>
          <h2>Censo 2024: la base territorial del sistema</h2>
          <p>El sistema se apoya en los datos oficiales del Censo 2024 y el catálogo geográfico nacional: población, viviendas y hogares de cada territorio del país.</p>
        </div>
      </header>

      <div v-if="nac" class="tiles">
        <div class="tile">
          <span class="tile-num">{{ nf(nac.poblacion) }}</span>
          <span class="tile-lbl">Población censada</span>
          <span class="tile-sub">Estado Plurinacional · Censo 2024</span>
        </div>
        <div class="tile">
          <span class="tile-num">{{ nf(nac.hogares_ine) }}</span>
          <span class="tile-lbl">Hogares (INE)</span>
        </div>
        <div class="tile">
          <span class="tile-num">{{ nf(nac.viviendas) }}</span>
          <span class="tile-lbl">Viviendas</span>
        </div>
        <div class="tile">
          <span class="tile-num">{{ geoNum('manzanos') != null ? nf(geoNum('manzanos')!) : '—' }}</span>
          <span class="tile-lbl">Manzanos georreferenciados</span>
        </div>
        <div class="tile">
          <span class="tile-num">{{ geoNum('comunidades') != null ? nf(geoNum('comunidades')!) : '—' }}</span>
          <span class="tile-lbl">Comunidades</span>
        </div>
      </div>

      <div class="g-card">
        <div class="g-card-head">
          <div>
            <h3>Población por departamento</h3>
            <p>Censo 2024 · el tooltip detalla viviendas y hogares</p>
          </div>
          <span class="g-chip">9 departamentos</span>
        </div>
        <div class="g-plot">
          <div v-show="err.pobl" class="g-fallback">Datos no disponibles por ahora.</div>
          <div ref="elPobl" v-show="!err.pobl" class="chart chart--pobl"></div>
        </div>
      </div>

      <p class="g-note">Fuente: API pública SINAGER-SAT (Censo 2024 y catálogo geográfico oficial).</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { obtenerCensoNacional, obtenerCensoDepartamentos, obtenerGeoResumen, type CensoFila, type GeoItem } from '../../api/publico'
import { PAL, nf, baseGrid, eixoClaro, tipComun, ensureEcharts, usarSeccionMetricas } from './metricas-core'

const raiz = ref<HTMLElement | null>(null)
const elPobl = ref<HTMLElement | null>(null)
const err = ref<Record<string, boolean>>({})
const nac = ref<CensoFila | null>(null)
const geo = ref<GeoItem[]>([])

const geoNum = (llave: string): number | null => {
  const v = geo.value.find((g) => g.llave === llave)?.cantidad
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}
const millones = (v: number) => `${(v / 1e6).toFixed(v >= 1e6 ? 1 : 2).replace('.', ',')} M`

const { mk } = usarSeccionMetricas(raiz, async () => {
  const [n, d, g] = await Promise.allSettled([
    obtenerCensoNacional(), obtenerCensoDepartamentos(), obtenerGeoResumen()
  ])
  if (n.status === 'fulfilled') nac.value = (n.value as CensoFila[])[0] ?? null
  if (g.status === 'fulfilled') geo.value = g.value as GeoItem[]

  if (d.status !== 'fulfilled' || !(d.value as CensoFila[]).length) { err.value.pobl = true; return }
  const items = (d.value as CensoFila[]).slice().sort((a, b) => b.poblacion - a.poblacion)

  await ensureEcharts()
  mk(elPobl.value, {
    tooltip: {
      trigger: 'item', ...tipComun,
      formatter: (p: any) => {
        const it = items[p.dataIndex]
        return `<b>${it.nombre}</b><br/>Población: <b>${nf(it.poblacion)}</b><br/>Viviendas: ${nf(it.viviendas)}<br/>Hogares (INE): ${nf(it.hogares_ine)}`
      }
    },
    grid: { ...baseGrid, top: 8, right: 64 },
    xAxis: {
      type: 'value', ...eixoClaro,
      axisLabel: { color: '#94A3B8', fontSize: 10, formatter: (v: number) => millones(v) },
      splitLine: { lineStyle: { color: '#EEF2F7' } }
    },
    yAxis: { type: 'category', data: items.map((x) => x.nombre), ...eixoClaro, splitLine: { show: false } },
    series: [{
      type: 'bar', barMaxWidth: 16,
      data: items.map((x) => x.poblacion),
      itemStyle: { color: PAL.ambar, borderRadius: [0, 6, 6, 0] },
      label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: '#9A3412', formatter: (p: any) => millones(p.value) }
    }]
  })
})
</script>

<style scoped>
.chart--pobl { height: 280px; }
</style>
