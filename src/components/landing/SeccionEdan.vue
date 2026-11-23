<template>
  <section id="metricas-edan" ref="raiz" class="sec-metricas">
    <div class="sec-in">
      <header class="sec-head" style="--ac: #2563EB; --ac-soft: #EFF6FF">
        <span class="sec-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86 1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        </span>
        <div>
          <span class="sec-kicker">EDAN — Evaluación de Daños y Análisis de Necesidades</span>
          <h2>La emergencia, relevada formulario por formulario</h2>
          <p>Cada evento atendido deja registro territorial: evolución anual, cobertura por departamento, tipos de evento y flujo de aprobación UGR.</p>
        </div>
      </header>

      <div class="g-card g-feature">
        <div class="g-card-head">
          <div>
            <h3>EDAN relevados por año</h3>
            <p>{{ anioSub }}</p>
          </div>
          <span class="g-chip">local · consolidado</span>
        </div>
        <div class="g-plot">
          <div v-show="err.anios" class="g-fallback">Datos no disponibles por ahora.</div>
          <div ref="elAnios" v-show="!err.anios" class="chart chart--lg"></div>
        </div>
      </div>

      <div class="g-grid">
        <div class="g-card">
          <div class="g-card-head">
            <div><h3>Cobertura por departamento</h3><p>EDAN locales acumulados · el tooltip trae la población afectada</p></div>
          </div>
          <div class="g-plot">
            <div v-show="err.deptos" class="g-fallback">Datos no disponibles.</div>
            <div ref="elDeptos" v-show="!err.deptos" class="chart"></div>
          </div>
        </div>

        <div class="g-card">
          <div class="g-card-head">
            <div><h3>Tipos de evento más frecuentes</h3><p>Distribución de los EDAN locales registrados</p></div>
          </div>
          <div class="g-plot">
            <div v-show="err.tipos" class="g-fallback">Datos no disponibles.</div>
            <div ref="elTipos" v-show="!err.tipos" class="chart"></div>
          </div>
        </div>

        <div class="g-card">
          <div class="g-card-head">
            <div><h3>Actividad mensual {{ anioMeses }}</h3><p>Formularios EDAN locales por mes ({{ anioMeses }})</p></div>
          </div>
          <div class="g-plot">
            <div v-show="err.meses" class="g-fallback">Datos no disponibles.</div>
            <div ref="elMeses" v-show="!err.meses" class="chart"></div>
          </div>
        </div>

        <div class="g-card">
          <div class="g-card-head">
            <div><h3>Flujo de aprobación UGR</h3><p>Estado actual de cada formulario EDAN local</p></div>
          </div>
          <div class="g-plot">
            <div v-show="err.estados" class="g-fallback">Datos no disponibles.</div>
            <div ref="elEstados" v-show="!err.estados" class="chart"></div>
          </div>
        </div>
      </div>

      <p class="g-note">Fuente: API pública SINAGER-SAT (módulo EDAN). Se actualiza al cargar la página.</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  obtenerSerieAnios, obtenerEdanDepartamentos, obtenerEdanTipos,
  obtenerEdanMeses, obtenerEdanEstados
} from '../../api/publico'
import { PAL, MESES_ES, nf, baseGrid, eixoClaro, tipComun, ensureEcharts, usarSeccionMetricas } from './metricas-core'

const raiz = ref<HTMLElement | null>(null)
const elAnios = ref<HTMLElement | null>(null)
const elDeptos = ref<HTMLElement | null>(null)
const elTipos = ref<HTMLElement | null>(null)
const elMeses = ref<HTMLElement | null>(null)
const elEstados = ref<HTMLElement | null>(null)
const err = ref<Record<string, boolean>>({})
const anioSub = ref('Serie histórica desde la puesta en marcha del sistema')
/* El endpoint serie-meses devuelve TODOS los meses desde el inicio del sistema:
   mostramos solo el último año y el título se adapta solo (2026 → 2027 → …). */
const anioMeses = ref(String(new Date().getFullYear()))

const { mk } = usarSeccionMetricas(raiz, async () => {
  const [a, d, t, m, e] = await Promise.allSettled([
    obtenerSerieAnios(), obtenerEdanDepartamentos(), obtenerEdanTipos(), obtenerEdanMeses(), obtenerEdanEstados()
  ])
  if (![a, d, t, m, e].some((r) => r.status === 'fulfilled')) return
  await ensureEcharts()

  if (a.status === 'fulfilled') {
    const data = a.value
    const anios = [...new Set(data.map((x) => Number(x.anio)))].sort((x, y) => x - y)
    const val = (y: number, amb: string) => data.find((x) => Number(x.anio) === y && x.ambito === amb)?.total ?? 0
    const labelArriba = {
      show: true, position: 'top', fontSize: 11, fontWeight: 700 as const, color: PAL.navy,
      formatter: (p: any) => (p.value > 0 ? nf(p.value) : '')
    }
    mk(elAnios.value, {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, ...tipComun },
      legend: { bottom: 0, itemWidth: 12, itemHeight: 8, textStyle: { fontSize: 11, color: '#64748B' } },
      grid: { ...baseGrid, top: 34, bottom: 30 },
      xAxis: { type: 'category', data: anios.map(String), ...eixoClaro, splitLine: { show: false } },
      yAxis: { type: 'value', ...eixoClaro, minInterval: 1 },
      series: [
        { name: 'Local', type: 'bar', barMaxWidth: 42, data: anios.map((y) => val(y, 'local')), itemStyle: { color: PAL.azul, borderRadius: [6, 6, 0, 0] }, label: labelArriba },
        { name: 'Consolidado', type: 'bar', barMaxWidth: 42, data: anios.map((y) => val(y, 'consolidado')), itemStyle: { color: '#93C5FD', borderRadius: [6, 6, 0, 0] }, label: labelArriba }
      ]
    })
    const ultimo = anios[anios.length - 1]
    if (ultimo != null) {
      anioSub.value = `${ultimo} acumula ${nf(val(ultimo, 'local') + val(ultimo, 'consolidado'))} formularios (${nf(val(ultimo, 'local'))} locales · ${nf(val(ultimo, 'consolidado'))} consolidados)`
    }
  } else err.value.anios = true

  if (d.status === 'fulfilled') {
    const items = d.value.filter((x) => x.ambito === 'local').sort((x, y) => x.eventos - y.eventos)
    mk(elDeptos.value, {
      tooltip: {
        trigger: 'item', ...tipComun,
        formatter: (p: any) => `<b>${items[p.dataIndex].departamento}</b><br/>${nf(items[p.dataIndex].eventos)} eventos EDAN<br/>Población afectada: <b>${nf(items[p.dataIndex].poblacion_afectada)}</b>`
      },
      grid: { ...baseGrid, top: 6, bottom: 2 },
      xAxis: { type: 'value', ...eixoClaro, minInterval: 1 },
      yAxis: { type: 'category', data: items.map((x) => x.departamento), ...eixoClaro, splitLine: { show: false } },
      series: [{
        type: 'bar', barMaxWidth: 15, data: items.map((x) => x.eventos),
        itemStyle: { color: PAL.azul, borderRadius: [0, 6, 6, 0] },
        label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: PAL.navy }
      }]
    })
  } else err.value.deptos = true

  if (t.status === 'fulfilled') {
    const items = t.value.filter((x) => x.ambito === 'local').sort((x, y) => y.total - x.total)
    const top = items.slice(0, 6).map((x) => ({ name: x.tipo, value: x.total }))
    const resto = items.slice(6).reduce((s, x) => s + x.total, 0)
    if (resto > 0) top.push({ name: 'Otros', value: resto })
    const total = top.reduce((s, x) => s + x.value, 0)
    mk(elTipos.value, {
      color: [PAL.azul, '#1D4ED8', '#60A5FA', PAL.violeta, PAL.ambar, PAL.tealOsc, PAL.gris],
      tooltip: { trigger: 'item', ...tipComun, formatter: (p: any) => `<b>${p.name}</b><br/>${nf(p.value)} eventos (${p.percent}%)` },
      series: [{
        type: 'pie', radius: ['54%', '78%'], center: ['50%', '47%'],
        itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 6 },
        label: { fontSize: 10.5, color: '#475569', formatter: '{b}\n{c}' },
        labelLine: { length: 6, length2: 8, lineStyle: { color: '#CBD5E1' } },
        data: top
      }],
      graphic: [
        { type: 'text', left: 'center', top: '42%', style: { text: nf(total), font: '800 20px Inter, Segoe UI, sans-serif', fill: PAL.navy } },
        { type: 'text', left: 'center', top: '54%', style: { text: 'EDAN locales', font: '600 10px Inter, Segoe UI, sans-serif', fill: '#94A3B8' } }
      ]
    })
  } else err.value.tipos = true

  if (m.status === 'fulfilled') {
    const itemsAll = m.value.filter((x) => x.ambito === 'local')
    const maxMes = itemsAll.map((x) => x.mes).sort().pop() || ''
    const anio = maxMes.slice(0, 4) || String(new Date().getFullYear())
    anioMeses.value = anio
    const items = itemsAll.filter((x) => x.mes.startsWith(anio)).sort((x, y) => x.mes.localeCompare(y.mes))
    mk(elMeses.value, {
      tooltip: {
        trigger: 'axis', ...tipComun,
        formatter: (ps: any) => { const p = Array.isArray(ps) ? ps[0] : ps; return `<b>${p.name}</b><br/>${nf(p.value)} EDAN locales` }
      },
      grid: { ...baseGrid, top: 20, bottom: 2 },
      xAxis: { type: 'category', boundaryGap: false, data: items.map((it) => MESES_ES[Number(it.mes.split('-')[1]) - 1] || it.mes), ...eixoClaro, splitLine: { show: false } },
      yAxis: { type: 'value', ...eixoClaro, minInterval: 1 },
      series: [{
        type: 'line', data: items.map((it) => it.total), smooth: true, symbol: 'circle', symbolSize: 6,
        lineStyle: { width: 2.5, color: PAL.azul },
        itemStyle: { color: PAL.azul, borderColor: '#fff', borderWidth: 1.5 },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(37,99,235,0.22)' }, { offset: 1, color: 'rgba(37,99,235,0.02)' }] } }
      }]
    })
  } else err.value.meses = true

  if (e.status === 'fulfilled') {
    /* Una barra por estado (más claro que una pila 100 %): cada estado del flujo,
       ordenado como ocurre en la realidad: borrador → enviado → revisión → resultado. */
    const ORDEN = ['borrador', 'enviado', 'revision', 'aprobado', 'rechazado']
    const items = e.value.filter((x) => x.ambito === 'local').sort((x, y) => {
      const ix = ORDEN.findIndex((p) => x.estado.toLowerCase().includes(p))
      const iy = ORDEN.findIndex((p) => y.estado.toLowerCase().includes(p))
      return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy)
    })
    const suma = items.reduce((s, x) => s + x.total, 0) || 1
    const color = (n: string) =>
      /borrador/i.test(n) ? PAL.gris : /enviado/i.test(n) ? PAL.azul :
      /revision/i.test(n) ? PAL.ambar : /aprobado/i.test(n) ? PAL.verde : /rechazado/i.test(n) ? PAL.rojo : PAL.violeta
    mk(elEstados.value, {
      tooltip: {
        trigger: 'item', ...tipComun,
        formatter: (p: any) => {
          const it = items[p.dataIndex]
          return `<b>${it.estado}</b><br/>${nf(it.total)} formularios (${Math.round((it.total / suma) * 100)} %)`
        }
      },
      grid: { ...baseGrid, top: 6, bottom: 2 },
      xAxis: { type: 'value', ...eixoClaro, minInterval: 1 },
      yAxis: {
        type: 'category', data: items.map((x) => x.estado.replace(' UGR', '')), inverse: true,
        ...eixoClaro, splitLine: { show: false }
      },
      series: [{
        type: 'bar', barMaxWidth: 15,
        data: items.map((x) => ({ value: x.total, itemStyle: { color: color(x.estado), borderRadius: [0, 6, 6, 0] } })),
        label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: PAL.navy }
      }]
    })
  } else err.value.estados = true
})
</script>
