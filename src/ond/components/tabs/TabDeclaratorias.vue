<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../../stores/ond'
import { columnasDinamicas, fmtFechaHora } from '../../utils/columnas'
import { donut } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'

/* Pestaña · Declaratorias (departamentales y municipales por separado;
   emergencia y desastre; multievento con nota — requisito §3/§4). */
const ond = useOndStore()
const est = computed(() => ond.estados.declaratorias)
const sub = computed(() => `Corte ${fmtFechaHora(ond.fechaCorte) || '—'} · ${ond.fuente}`)

const filas = computed(() => ond.declaratorias)
const cols = computed(() => filas.value.length ? columnasDinamicas(filas.value) : [{ key: 'nota', label: 'Declaratorias', get: () => '' }] as any)

/* Distribución por nivel/tipo cuando existan esas claves. */
const chartNiveles = computed(() => {
  const cuenta = new Map<string, number>()
  for (const r of filas.value) {
    const k = [r.nivel || 'sin nivel', r.tipo || 'sin tipo'].join(' · ')
    cuenta.set(k, (cuenta.get(k) || 0) + 1)
  }
  return donut([...cuenta].map(([nombre, valor]) => ({ nombre, valor })))
})
</script>

<template>
  <div>
    <div class="filtros-propio">
      <div class="filtro-group">
        <label>Nivel</label>
        <select v-model="ond.nivelDeclaratoria" @change="ond.cargarDeclaratorias()" class="input">
          <option :value="null">Todos</option>
          <option value="departamental">Departamental</option>
          <option value="municipal">Municipal</option>
        </select>
      </div>
      <div class="filtro-group">
        <label>Tipo</label>
        <select v-model="ond.tipoDeclaratoria" @change="ond.cargarDeclaratorias()" class="input">
          <option :value="null">Todos</option>
          <option value="emergencia">Emergencia</option>
          <option value="desastre">Desastre</option>
        </select>
      </div>
      <span class="nota">Un municipio con varias declaratorias se cuenta una vez; si tiene de desastre y de emergencia, cuenta como desastre. Las multievento se marcan con nota.</span>
    </div>

    <div v-if="filas.length" class="charts-grid">
      <div class="chart-card">
        <div class="chart-head">
          <h3>Declaratorias por nivel y tipo</h3>
          <OndApiLink endpoint="/declaratorias" :query="() => ondQueries.declaratorias(ond)" />
        </div>
        <OndGrafico :option="chartNiveles" :alto="300" />
      </div>
    </div>

    <OndTabla
      titulo="Declaratorias de emergencia y desastre"
      :subtitulo="sub"
      endpoint="/declaratorias"
      :query="() => ondQueries.declaratorias(ond)"
      :cols="cols"
      :rows="filas"
      :cargando="est.cargando"
      :error="est.error"
      vacio-texto="Sin declaratorias registradas con los filtros actuales."
      :tam-pagina="20"
    />
  </div>
</template>

<style scoped>
.filtros-propio { display: flex; align-items: flex-end; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.filtro-group { display: flex; flex-direction: column; gap: 3px; min-width: 150px; }
.filtro-group label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--gray-500, #64748b); }
.input { padding: 6px 9px; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 7px; font-size: 12.5px; background: #fff; color: var(--gray-800, #1e293b); min-height: 32px; }
.nota { font-size: 11.5px; color: var(--gray-500, #64748b); font-style: italic; max-width: 640px; }
.charts-grid { display: grid; grid-template-columns: 1fr; gap: 14px; margin-bottom: 14px; }
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
</style>
