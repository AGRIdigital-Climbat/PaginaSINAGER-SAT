<template>
  <section id="metricas-repositorio" ref="raiz" class="sec-metricas">
    <div class="sec-in">
      <header class="sec-head" style="--ac: #16A085; --ac-soft: #F0FDFA">
        <span class="sec-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>
        </span>
        <div>
          <span class="sec-kicker">Repositorio Nacional — Documentos oficiales</span>
          <h2>Todos los documentos oficiales en un solo lugar</h2>
          <p>Informes EDAN, registros RIDA y respaldos de cada municipio, guardados juntos y con firma digital verificada por AGETIC.</p>
        </div>
      </header>

      <div v-if="totalDocs != null" class="tiles">
        <div class="tile">
          <span class="tile-num">{{ nf(totalDocs) }}</span>
          <span class="tile-lbl">Documentos activos</span>
        </div>
        <div class="tile">
          <span class="tile-num">{{ nf(dim('firma', 'con_firma')) }}</span>
          <span class="tile-lbl">Con firma digital</span>
          <span class="tile-sub">{{ pctFirma }} % con firma verificada por AGETIC</span>
        </div>
        <div class="tile">
          <span class="tile-num">{{ nf(dim('firma', 'sin_firma')) }}</span>
          <span class="tile-lbl">Sin firma digital</span>
        </div>
        <div class="tile">
          <span class="tile-num">{{ nf(dim('origen', 'DOC_PRECEDENTE')) }}</span>
          <span class="tile-lbl">Respaldos municipales</span>
          <span class="tile-sub">EDAN PRECEDENTE subidos por municipios</span>
        </div>
      </div>

      <div class="g-grid">
        <div class="g-card">
          <div class="g-card-head">
            <div><h3>Documentos por origen</h3><p>Cada módulo alimenta el mismo repositorio</p></div>
          </div>
          <div class="g-plot">
            <div v-show="err.origen" class="g-fallback">Datos no disponibles.</div>
            <div ref="elOrigen" v-show="!err.origen" class="chart"></div>
          </div>
        </div>

        <div class="g-card">
          <div class="g-card-head">
            <div><h3>Tipos de documento</h3><p>De qué trata cada documento guardado</p></div>
          </div>
          <div class="g-plot">
            <div v-show="err.tipos" class="g-fallback">Datos no disponibles.</div>
            <div ref="elTipos" v-show="!err.tipos" class="chart"></div>
          </div>
        </div>
      </div>

      <p class="g-note">Fuente: API pública SINAGER-SAT (Repositorio Nacional).</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { obtenerRepoResumen, type RepoResumenItem } from '../../api/publico'
import { PAL, nf, baseGrid, eixoClaro, tipComun, ensureEcharts, usarSeccionMetricas } from './metricas-core'

const raiz = ref<HTMLElement | null>(null)
const elOrigen = ref<HTMLElement | null>(null)
const elTipos = ref<HTMLElement | null>(null)
const err = ref<Record<string, boolean>>({})
const items = ref<RepoResumenItem[]>([])

const dim = (dimension: string, llave: string): number =>
  items.value.find((x) => x.dimension === dimension && x.llave === llave)?.total ?? 0

const totalDocs = computed(() => {
  if (!items.value.length) return null
  const t = dim('total', 'documentos_activos')
  return t
})
const pctFirma = computed(() => {
  const total = totalDocs.value
  if (!total) return 0
  return Math.round((dim('firma', 'con_firma') / total) * 100)
})

/* Colores fieles a los chips de origen del propio módulo de repositorio. */
const COLOR_ORIGEN: Record<string, string> = {
  EDAN: '#1D4ED8',
  RIDA: PAL.violeta,
  DOC_PRECEDENTE: PAL.tealOsc
}

const { mk } = usarSeccionMetricas(raiz, async () => {
  const res = await obtenerRepoResumen().catch(() => null)
  if (!res || !res.length) return
  items.value = res
  await ensureEcharts()

  const origenes = ['EDAN', 'RIDA', 'DOC_PRECEDENTE']
  mk(elOrigen.value, {
    tooltip: { trigger: 'item', ...tipComun, formatter: (p: any) => `<b>${p.name}</b><br/>${nf(p.value)} documentos` },
    grid: { ...baseGrid, top: 24, bottom: 2 },
    xAxis: { type: 'category', data: ['EDAN', 'RIDA', 'EDAN PRECEDENTE'], ...eixoClaro, splitLine: { show: false }, axisLabel: { color: '#64748B', fontSize: 10.5, interval: 0 } },
    yAxis: { type: 'value', ...eixoClaro, minInterval: 1 },
    series: [{
      type: 'bar', barMaxWidth: 56,
      data: origenes.map((o) => ({ value: dim('origen', o), itemStyle: { color: COLOR_ORIGEN[o], borderRadius: [6, 6, 0, 0] } })),
      label: { show: true, position: 'top', fontSize: 11, fontWeight: 700, color: PAL.navy }
    }]
  })

  const tipos = res
    .filter((x) => x.dimension === 'tipo')
    .map((x) => ({ name: x.llave, value: x.total }))
    .sort((a, b) => b.value - a.value)
  if (!tipos.length) { err.value.tipos = true; return }
  mk(elTipos.value, {
    color: [PAL.tealOsc, '#14B8A6', '#5EEAD4', PAL.azul, PAL.violeta, PAL.ambar, PAL.gris],
    tooltip: { trigger: 'item', ...tipComun, formatter: (p: any) => `<b>${p.name}</b><br/>${nf(p.value)} documentos (${p.percent}%)` },
    legend: { bottom: 0, itemWidth: 10, itemHeight: 8, textStyle: { fontSize: 10.5, color: '#64748B' }, type: 'scroll' },
    series: [{
      type: 'pie', radius: ['48%', '72%'], center: ['50%', '44%'],
      itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 6 },
      label: { show: false },
      data: tipos
    }]
  })
})
</script>
