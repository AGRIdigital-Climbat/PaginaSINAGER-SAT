<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../../stores/ond'
import { colsInconsistentes, columnasDinamicas, fmtFechaHora } from '../../utils/columnas'
import { barrasUnaSerie } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'

/* Pestaña · Calidad de datos: registros inconsistentes (no suman pero
   cuentan municipio/declaratoria hasta su corrección) + cortes publicados. */
const ond = useOndStore()
const sub = computed(() => `Corte ${fmtFechaHora(ond.fechaCorte) || '—'} · ${ond.fuente}`)

const incons = computed(() => ond.inconsistentes)
const cortes = computed(() => ond.cortes)
const colsCortes = computed(() => cortes.value.length ? columnasDinamicas(cortes.value) : [])

const chartMotivos = computed(() => {
  const m = new Map<string, number>()
  for (const r of incons.value) {
    const k = (r.motivo || 'sin motivo').slice(0, 60)
    m.set(k, (m.get(k) || 0) + 1)
  }
  const orden = [...m].sort((a, b) => b[1] - a[1])
  return barrasUnaSerie(orden.map(x => x[0]), orden.map(x => x[1]), 'Registros', '#DC2626')
})
</script>

<template>
  <div>
    <div class="reglas-card">
      <h4>Reglas de calidad aplicadas por la OND</h4>
      <ul>
        <li><b>Cifras que no disminuyen:</b> ningún valor publicado baja respecto al último corte; si el cálculo da menos, se mantiene el publicado y se alerta aquí.</li>
        <li><b>Registros inconsistentes:</b> duplicados, decimales anómalos, hectáreas iguales al ganado por copia, código INE que no coincide o fechas inválidas. No suman cantidades, pero sí cuentan su municipio y su declaratoria hasta que se corrijan.</li>
        <li><b>Fallecidos:</b> solo cuando el Ministerio de Salud y Deportes confirma el deceso como consecuencia directa del evento.</li>
        <li><b>Incendios forestales:</b> la superficie oficial es la de la DG de Gestión y Desarrollo Forestal; las estimaciones GEOSINAGER se rotulan como no oficiales.</li>
      </ul>
    </div>

    <div class="charts-grid">
      <div class="chart-card">
        <div class="chart-head">
          <h3>Inconsistentes por motivo</h3>
          <OndApiLink endpoint="/auditoria/inconsistentes" :query="() => ondQueries.inconsistentes(ond)" />
        </div>
        <OndGrafico :option="chartMotivos" :alto="300" />
      </div>
      <div class="kpi-calidad">
        <div class="kc-box kc-rojo">
          <span class="kc-num">{{ incons.length.toLocaleString('es-BO') }}</span>
          <span class="kc-lbl">Registros inconsistentes</span>
        </div>
        <div class="kc-box kc-azul">
          <span class="kc-num">{{ cortes.length.toLocaleString('es-BO') }}</span>
          <span class="kc-lbl">Cortes publicados en historial</span>
        </div>
      </div>
    </div>

    <OndTabla
      titulo="Registros inconsistentes detectados (auditoría)"
      :subtitulo="sub"
      endpoint="/auditoria/inconsistentes"
      :query="() => ondQueries.inconsistentes(ond)"
      :cols="colsInconsistentes"
      :rows="incons"
      :cargando="ond.estados.inconsistentes.cargando"
      :error="ond.estados.inconsistentes.error"
      vacio-texto="Sin inconsistencias: la base pasó la auditoría con los filtros actuales."
      :tam-pagina="15"
    />

    <OndTabla
      titulo="Historial de cortes publicados"
      :subtitulo="sub + ' · base del control de no-disminución de cifras'"
      endpoint="/cortes"
      :query="() => ondQueries.cortes(ond)"
      :cols="colsCortes"
      :rows="cortes"
      :cargando="ond.estados.cortes.cargando"
      :error="ond.estados.cortes.error"
      vacio-texto="Aún no hay cortes publicados desde esta base."
      :tam-pagina="15"
    />
  </div>
</template>

<style scoped>
.reglas-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-left: 4px solid #D97706; border-radius: 10px; padding: 12px 18px; margin-bottom: 14px; }
.reglas-card h4 { margin: 0 0 6px; font-size: 13px; font-weight: 800; color: var(--gray-900, #0f172a); }
.reglas-card ul { margin: 0; padding-left: 18px; }
.reglas-card li { font-size: 12px; color: var(--gray-600, #475569); line-height: 1.6; }
.charts-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 14px; margin-bottom: 14px; }
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
.kpi-calidad { display: flex; flex-direction: column; gap: 12px; }
.kc-box { flex: 1; border-radius: 12px; padding: 16px; display: flex; flex-direction: column; justify-content: center; gap: 2px; border: 1px solid; }
.kc-num { font-size: 28px; font-weight: 800; }
.kc-lbl { font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .03em; }
.kc-rojo { background: #fef2f2; border-color: #fecaca; }
.kc-rojo .kc-num { color: #b91c1c; }
.kc-rojo .kc-lbl { color: #991b1b; }
.kc-azul { background: #EFF6FF; border-color: #BFDBFE; }
.kc-azul .kc-num { color: #1A365D; }
.kc-azul .kc-lbl { color: #1e40af; }
@media (max-width: 1000px) { .charts-grid { grid-template-columns: 1fr; } }
</style>
