<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../../stores/ond'
import { colsSolicitudes, colsTrazabilidad, columnasDinamicas, numberOrNull, fmtFechaHora } from '../../utils/columnas'
import { barrasUnaSerie } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'
import OndMapa from '../OndMapa.vue'
import OndHeatTable from '../OndHeatTable.vue'
import type { ValorGeo } from '../../utils/geo'

/* Pestaña · Atenciones: resumen por dirección, registro de entregas,
   solicitudes pendientes y trazabilidad registradas vs atendidas. */
const ond = useOndStore()
const sub = computed(() => `Corte ${fmtFechaHora(ond.fechaCorte) || '—'} · ${ond.fuente}`)

const resumenCols = computed(() => ond.atencionesResumen.length ? columnasDinamicas(ond.atencionesResumen) : [])
const entregasCols = computed(() => ond.entregas.length ? columnasDinamicas(ond.entregas) : [])

const solicitos = computed(() => ond.solicitudes?.items || [])
const resumenSol = computed(() => ond.solicitudes?.summary || {})

const num = numberOrNull

const graficoPendientes = computed(() => {
  const m = new Map<string, number | null>()
  for (const s of solicitos.value) {
    const k = s.departamento_nombre || 'Sin departamento'
    const v = num(s.familias_damnificadas)
    if (v === null) { if (!m.has(k)) m.set(k, null); continue }
    m.set(k, (m.get(k) ?? 0) + v)
  }
  const orden = [...m].sort((a, b) => (b[1] ?? -1) - (a[1] ?? -1))
  return barrasUnaSerie(orden.map(x => x[0]), orden.map(x => x[1] ?? 0), 'Familias damnificadas en solicitudes pendientes', '#B45309')
})

const trazas = computed(() => [...ond.trazabilidad].sort((a, b) => (num(b.familias_registradas) ?? -1) - (num(a.familias_registradas) ?? -1)))

const graficoCobertura = computed(() => {
  const top = trazas.value.slice(0, 15)
  return barrasUnaSerie(
    top.map(t => `${t.municipio_nombre || '—'} (${t.amenaza_nombre || 's/a'})`),
    top.map(t => num(t.porcentaje_cobertura) ?? 0),
    'Cobertura %',
    '#059669'
  )
})

/* ── Mapa de cobertura (agrega amenazas por municipio) + marcadores de pendientes ── */
const mapaCobertura = computed(() => {
  const m = new Map<number, { reg: number | null; aten: number | null; nombre: string; lineas: string[] }>()
  for (const t of trazas.value) {
    const id = Number(t.id_municipio)
    if (!id) continue
    const cur = m.get(id) || { reg: null, aten: null, nombre: t.municipio_nombre || `Municipio ${id}`, lineas: [] as string[] }
    const reg = num(t.familias_registradas); const aten = num(t.familias_atendidas)
    if (reg !== null) cur.reg = (cur.reg ?? 0) + reg
    if (aten !== null) cur.aten = (cur.aten ?? 0) + aten
    if (cur.lineas.length < 5) cur.lineas.push(`${t.amenaza_nombre || 'Sin amenaza'}: ${aten === null ? '-' : aten.toLocaleString('es-BO')}/${reg === null ? '-' : reg.toLocaleString('es-BO')} atendidas`)
    m.set(id, cur)
  }
  const valores = new Map<number, ValorGeo>()
  const detalles = new Map<number, string[]>()
  for (const [id, v] of m) {
    if (v.reg === null || v.aten === null) continue
    const pct = v.reg > 0 ? Math.round((v.aten / v.reg) * 1000) / 10 : 0
    valores.set(id, { id, nombre: v.nombre, valor: pct })
    detalles.set(id, [`${v.aten.toLocaleString('es-BO')} de ${v.reg.toLocaleString('es-BO')} familias damnificadas atendidas`, ...v.lineas])
  }
  return { valores, detalles }
})

const mapaMarcadores = computed(() =>
  solicitos.value.map(s => ({
    id: Number(s.id_municipio),
    titulo: s.municipio_nombre || 'Municipio',
    lineas: [
      `Etapa: ${s.etapa || '—'}`,
      `${num(s.familias_damnificadas) === null ? '-' : num(s.familias_damnificadas)!.toLocaleString('es-BO')} familias damnificadas`,
      `${num(s.comunidades) === null ? '-' : num(s.comunidades)!.toLocaleString('es-BO')} comunidades`
    ]
  })).filter(x => x.id)
)

/* ── Mapa de calor cobertura: departamento × amenaza (atendidas/registradas) ── */
const calorCobertura = computed(() => {
  const deps = new Set<string>(); const amen = new Set<string>()
  const reg = new Map<string, Map<string, number>>(); const aten = new Map<string, Map<string, number>>()
  for (const t of trazas.value) {
    const d = t.departamento_nombre || 'Sin departamento'
    const a = t.amenaza_nombre || 'Sin amenaza'
    deps.add(d); amen.add(a)
    if (!reg.has(d)) reg.set(d, new Map()); if (!aten.has(d)) aten.set(d, new Map())
    reg.get(d)!.set(a, (reg.get(d)?.get(a) || 0) + Number(t.familias_registradas || 0))
    aten.get(d)!.set(a, (aten.get(d)?.get(a) || 0) + Number(t.familias_atendidas || 0))
  }
  const filas = [...deps].sort((x, y) => x.localeCompare(y, 'es'))
  const columnas = [...amen].sort((x, y) => x.localeCompare(y, 'es'))
  const matriz = filas.map(d => columnas.map(a => {
    const r = reg.get(d)?.get(a) || 0
    if (!r) return null
    const at = aten.get(d)?.get(a) || 0
    return Math.round((at / r) * 1000) / 10
  }))
  return { filas, columnas, matriz }
})
</script>

<template>
  <div>
    <OndTabla
      titulo="Atenciones del periodo por dirección general"
      :subtitulo="sub + ' · DG Emergencias y Auxilio / DG Prevención y Reconstrucción'"
      endpoint="/atenciones/resumen"
      :query="() => ondQueries.atencionesResumen(ond)"
      :cols="resumenCols"
      :rows="ond.atencionesResumen"
      :cargando="ond.estados.atencionesResumen.cargando"
      :error="ond.estados.atencionesResumen.error"
      vacio-texto="Sin atenciones registradas en el periodo seleccionado."
      :tam-pagina="10"
    />

    <OndTabla
      titulo="Registro de entregas de asistencia"
      :subtitulo="sub"
      endpoint="/atenciones/entregas"
      :query="() => ondQueries.entregas(ond)"
      :cols="entregasCols"
      :rows="ond.entregas"
      :cargando="ond.estados.entregas.cargando"
      :error="ond.estados.entregas.error"
      vacio-texto="Sin entregas registradas con los filtros actuales."
      :tam-pagina="15"
    />

    <div class="sol-grid">
      <OndTabla
        titulo="Solicitudes de asistencia pendientes"
        :subtitulo="sub"
        endpoint="/atenciones/solicitudes-pendientes"
        :query="() => ondQueries.solicitudes(ond)"
        :cols="colsSolicitudes"
        :rows="solicitos"
        :cargando="ond.estados.solicitudes.cargando"
        :error="ond.estados.solicitudes.error"
        :tam-pagina="10"
      >
        <template #resumen>
          <span class="mini-chip"><b>{{ (resumenSol.municipios ?? 0).toLocaleString('es-BO') }}</b> municipios</span>
          <span class="mini-chip"><b>{{ resumenSol.familias_damnificadas === null || resumenSol.familias_damnificadas === undefined ? '-' : Number(resumenSol.familias_damnificadas).toLocaleString('es-BO') }}</b> familias damnificadas</span>
          <span class="mini-chip"><b>{{ resumenSol.comunidades === null || resumenSol.comunidades === undefined ? '-' : Number(resumenSol.comunidades).toLocaleString('es-BO') }}</b> comunidades</span>
        </template>
      </OndTabla>

      <div class="chart-card">
        <div class="chart-head">
          <h3>Familias damnificadas en solicitudes pendientes por departamento</h3>
          <OndApiLink endpoint="/atenciones/solicitudes-pendientes" :query="() => ondQueries.solicitudes(ond)" />
        </div>
        <OndGrafico :option="graficoPendientes" :alto="330" />
      </div>
    </div>

    <div class="chart-card">
      <div class="chart-head">
        <h3>Cobertura de atención — familias damnificadas atendidas vs registradas (top 15 municipios)</h3>
        <OndApiLink endpoint="/atenciones/trazabilidad" :query="() => ondQueries.trazabilidad(ond)" />
      </div>
      <OndGrafico :option="graficoCobertura" :alto="360" />
    </div>

    <OndMapa
      titulo="Mapa de cobertura de atención — familias damnificadas atendidas vs registradas"
      sub="% de familias damnificadas atendidas por municipio (todas las amenazas combinadas). Los puntos naranjas marcan solicitudes de asistencia pendientes."
      modo="pct"
      unidad="Cobertura de atención (%)"
      :valores="mapaCobertura.valores"
      :scope="ond.geoScope"
      :detalles="mapaCobertura.detalles"
      :marcadores="mapaMarcadores"
      endpoint="/atenciones/trazabilidad"
      :query="() => ondQueries.trazabilidad(ond)"
      texto-vacio="Sin trazabilidad de atención con los filtros actuales."
    />

    <OndHeatTable
      titulo="Mapa de calor — cobertura de atención por departamento × amenaza"
      sub="Porcentaje de familias damnificadas atendidas sobre registradas en cada celda (verde = mayor cobertura). Escala fija 0–100 %."
      unidad="Cobertura (%)"
      etiqueta-fila="Departamento \\ Amenaza"
      :filas="calorCobertura.filas"
      :columnas="calorCobertura.columnas"
      :matriz="calorCobertura.matriz"
      mode="pct"
      endpoint="/atenciones/trazabilidad"
      :query="() => ondQueries.trazabilidad(ond)"
      texto-vacio="Sin trazabilidad para armar la matriz con los filtros actuales."
    />

    <OndTabla
      titulo="Trazabilidad: familias damnificadas registradas vs atendidas"
      :subtitulo="sub + ' · Cobertura por municipio y amenaza'"
      endpoint="/atenciones/trazabilidad"
      :query="() => ondQueries.trazabilidad(ond)"
      :cols="colsTrazabilidad"
      :rows="trazas"
      :cargando="ond.estados.trazabilidad.cargando"
      :error="ond.estados.trazabilidad.error"
      vacio-texto="Sin trazabilidad con los filtros actuales."
      :tam-pagina="15"
    />
  </div>
</template>

<style scoped>
.sol-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 14px; margin-bottom: 14px; align-items: start; }
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
.mini-chip { font-size: 11px; font-weight: 600; color: var(--gray-600, #475569); background: #fff7ed; border: 1px solid #fed7aa; padding: 3px 10px; border-radius: 999px; margin-left: 6px; }
.mini-chip b { color: #9a3412; }
@media (max-width: 1000px) { .sol-grid { grid-template-columns: 1fr; } }
</style>
