<script setup lang="ts">
import { computed, ref } from 'vue'
import { useOndStore } from '../../stores/ond'
import {
  colsReportePorEvento, colsReportePorCategoria, colsPorProvincia,
  normalizarFilasPorDisponibilidad, fmtFechaHora
} from '../../utils/columnas'
import { barrasAfectacion, donut } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'

/* Pestaña: Reporte de afectación agrupado (tipo de evento / categoría).
   Fuente: MD ACTUALIZACION_WEB_REPORTES_AFECTACION_OND.
   - Catálogo: GET /ond/catalogo/modulos-reporte
   - Dataset completo: GET /ond/reportes/afectacion
   Reglas: null/sin_registros/no_disponible => '-', cero_reportado => 0. */

const ond = useOndStore()
const estCatalogo = computed(() => ond.estados.catalogoModulos)
const estReporte = computed(() => ond.estados.reporteAfectacion)

const agrupacion = computed(() => ond.reporteAgrupacion)





const reporte = computed(() => ond.reporteAfectacion)
const meta = computed(() => reporte.value?.meta || null)
const general = computed(() => reporte.value?.general || null)
const resumen = computed(() => reporte.value?.resumen_nacional || null)
const alertas = computed(() => reporte.value?.alertas_calidad || [])

/* El orquestador expone su agrupación principal (MD §9). Se prefiere
   cuando viene con datos; si no, se usa la selección de la barra. */
const criterioReporte = computed(() => String(meta.value?.agrupar_por || meta.value?.agrupacion_principal || agrupacion.value))

/* El orquestador expone su agrupación principal (MD §9). Se prefiere cuando
   viene con datos; si no, se usa la selección vigente de la barra. */
const filasOrigen = computed<any[]>(() => {
  const principal = reporte.value?.agrupacion_principal
  if (criterioReporte.value === 'categoria') return (Array.isArray(principal) && principal.length ? principal : reporte.value?.por_categoria) || []
  if (criterioReporte.value === 'tipo_evento') return (Array.isArray(principal) && principal.length ? principal : reporte.value?.por_evento) || []
  if (Array.isArray(principal) && principal.length) return principal
  return reporte.value?.por_evento || []
})

const filas = computed(() => normalizarFilasPorDisponibilidad(filasOrigen.value as any[]))
/* §9: el orquestador también entrega `por_provincia`; se muestra como
   agrupación complementaria cuando la API la devuelve. */
const filasPorProvincia = computed(() => normalizarFilasPorDisponibilidad((reporte.value?.por_provincia || []) as any[]))
const cols = computed(() => criterioReporte.value === 'categoria' ? colsReportePorCategoria : colsReportePorEvento)

const tituloAgrupacion = computed(() => ({
  categoria: 'Afectación por categoría', departamento: 'Afectación por departamento',
  provincia: 'Afectación por provincia', municipio: 'Afectación por municipio'
}[criterioReporte.value] || 'Afectación por tipo de evento'))
const sub = computed(() => {
  const corte = fmtFechaHora(meta.value?.fecha_corte || general.value?.fecha_corte || ond.fechaCorte) || '—'
  const fuente = meta.value?.fuente || general.value?.fuente || ond.fuente || 'EDAN + Repositorio (OND)'
  const g = meta.value?.agrupar_por || meta.value?.agrupacion_principal || ''
  const etiqueta: Record<string, string> = {
    tipo_evento: 'tipo de evento', categoria: 'categoría', departamento: 'departamento',
    provincia: 'provincia', municipio: 'municipio'
  }
  const criterio = g ? ` · Agrupado por ${etiqueta[g] || g}` : ''
  return `Corte ${corte} · ${fuente}${criterio}`
})

const etiquetaFila = (r: any) => r?.nombre || r?.categoria || r?.evento?.nombre || 'Sin clasificar'
/* Regla crítica del MD §7: `null`/sin registro NO se convierte en cero.
   El dato ausente viaja como `null` y ECharts lo deja en blanco; `0` sólo
   aparece cuando la API lo reportó como cero. */
const n = (v: any): number | null => {
  if (v === null || v === undefined || v === '' || v === '—' || v === '-') return null
  const num = Number(v)
  return Number.isFinite(num) ? num : null
}

const filasGrafico = computed(() =>
  [...filas.value]
    .map((r: any) => ({
      nombre: etiquetaFila(r),
      afectadas: n(r.familias_afectadas),
      damnificadas: n(r.familias_damnificadas),
      total: n(r.total_familias)
    }))
    .sort((a, b) => (b.total ?? -1) - (a.total ?? -1) || (b.afectadas ?? -1) - (a.afectadas ?? -1))
)

const barras = computed(() => barrasAfectacion(
  filasGrafico.value.map(r => r.nombre),
  filasGrafico.value.map(r => r.afectadas),
  filasGrafico.value.map(r => r.damnificadas),
  Math.max(340, filasGrafico.value.length * 34)
))

const metricaDonut = ref<'afectadas' | 'damnificadas'>('afectadas')
const donutDatos = computed(() => {
  const campo = metricaDonut.value === 'afectadas' ? 'afectadas' : 'damnificadas'
  /* La dona no admite huecos: los datos ausentes se omiten (nunca se
     inventa un cero para dibujar). Sólo se grafican valores reportados. */
  const reportados = filasGrafico.value
    .map(r => ({ nombre: r.nombre, valor: r[campo] }))
    .filter((d): d is { nombre: string; valor: number } => d.valor != null && d.valor > 0)
  return donut(reportados, undefined, { topN: 10 })
})




const periodosAplicados = computed(() => {
  const p = meta.value?.periodos || {}
  return Object.entries(p).map(([codigo, rango]: any) => ({
    codigo,
    nombre: (ond.catalogoModulos || []).find((m: any) => m.codigo === codigo)?.nombre || codigo,
    desde: rango?.desde || '—',
    hasta: rango?.hasta || '—'
  }))
})

const filtrosAplicados = computed(() => {
  const f = meta.value?.filtros_aplicados || {}
  return Object.entries(f).filter(([, v]) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0))
})

function etiquetaFiltro(k: string): string {
  const map: Record<string, string> = {
    modulo: 'Módulos', periodo: 'Períodos', modulos: 'Módulos', periodos: 'Períodos',
    id_tipo_evento: 'Tipo de evento', id_tipo_eventos: 'Tipos de evento',
    categoria: 'Categoría', categorias: 'Categorías',
    id_departamento: 'Departamento', id_departamentos: 'Departamentos',
    id_provincia: 'Provincia', id_provincias: 'Provincias',
    id_municipio: 'Municipio', id_municipios: 'Municipios',
    id_edan: 'EDAN', id_edanes: 'EDAN', id_evento_rida: 'Evento RIDA', id_eventos_rida: 'Eventos RIDA',
    procedencia: 'Procedencia', procedencias: 'Procedencias', desde: 'Desde', hasta: 'Hasta',
    nivel: 'Nivel', tipo: 'Tipo', multievento: 'Multievento',
    registros: 'Registros', agrupar_por: 'Agrupar por',
    incluir_historico: 'Incluye histórico', incluir_catalogos: 'Incluye catálogos',
    incluir_alertas: 'Incluye alertas', solo_con_datos: 'Solo con datos'
  }
  return map[k] || k
}
function valorFiltro(v: any): string {
  if (Array.isArray(v)) return v.join(', ')
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  if (v && typeof v === 'object') return JSON.stringify(v)
  return String(v)
}


/* La URL copiada es la MISMA query que consumió la store: sin módulos ni
   períodos a medias inventados, y con `registros`/`agrupar_por` vigentes. */
const queryReporte = () => ondQueries.reporteAfectacion(ond)

const endpointAgrupacion = computed(() => criterioReporte.value === 'categoria' ? '/afectacion/por-categoria' : '/afectacion/por-evento')
/* El endpoint de agrupación respeta el criterio de la barra y envía
   `agrupar_por`, igual que la carga de la pestaña Evento. */
const queryAgrupacion = () => ondQueries.porEvento(ond)

// Cargar catálogo si entran directo a la pestaña
if (!ond.catalogoModulos.length && !estCatalogo.value.cargando) {
  ond.cargarCatalogoModulos()
}

const resumenItems = computed(() => {
  const r: any = resumen.value || {}
  const disp = r.disponibilidad || {}
  const items = [
    { label: 'Familias afectadas', key: 'familias_afectadas' },
    { label: 'Familias damnificadas', key: 'familias_damnificadas' },
    { label: 'Total familias', key: 'total_familias' },
    { label: 'Personas afectadas', key: 'total_poblacion_afectada' },
    { label: 'Viviendas afectadas', key: 'viviendas_afectadas' },
    { label: 'Viviendas destruidas', key: 'viviendas_destruidas' },
    { label: 'Ha. afectadas', key: 'has_afectadas' },
    { label: 'Ha. perdidas', key: 'has_perdidas' },
    { label: 'Ganado afectado', key: 'ganado_afectadas' },
    { label: 'Ganado perdido', key: 'ganado_perdido' },
    { label: 'Fallecidos', key: 'fallecidos' },
    { label: 'Desaparecidos', key: 'desaparecidos' },
    { label: 'Evacuados', key: 'evacuados' }
  ]
  return items.map(it => {
    const estado = disp?.[it.key]?.estado
    let valor: any = r[it.key]
    if (estado === 'sin_registros' || estado === 'no_disponible') valor = '-'
    return { ...it, valor, estado: estado || 'reportado', razon: disp?.[it.key]?.razon || '' }
  })
})

const hayReporte = computed(() => !!reporte.value)

/* Las alertas del reporte se auditan en la pestaña de Calidad de datos. */
function irCalidad() {
  ond.tab = 'calidad'
  ond.cargarTab('calidad')
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="reporte-ond">
    <div class="panel meta-panel" v-if="hayReporte">
      <div class="meta-grid">
        <div class="meta-item"><span class="k">Título</span><span class="v">{{ meta?.titulo || general?.titulo || '—' }}</span></div>
        <div class="meta-item"><span class="k">Fecha de corte</span><span class="v">{{ fmtFechaHora(meta?.fecha_corte || general?.fecha_corte) || '—' }}</span></div>
        <div class="meta-item"><span class="k">Fuente</span><span class="v">{{ meta?.fuente || general?.fuente || '—' }}</span></div>
        <div class="meta-item"><span class="k">Módulos</span><span class="v">{{ (meta?.modulos || []).length || '—' }}</span></div>
      </div>
      <div v-if="periodosAplicados.length" class="chips-wrap">
        <span class="chips-title">Períodos:</span>
        <span v-for="p in periodosAplicados" :key="p.codigo" class="chip">{{ p.nombre }}: {{ p.desde }} a {{ p.hasta }}</span>
      </div>
      <div v-if="filtrosAplicados.length" class="chips-wrap">
        <span class="chips-title">Filtros:</span>
        <span v-for="[k, v] in filtrosAplicados" :key="k" class="chip chip-muted">{{ etiquetaFiltro(String(k)) }}: {{ valorFiltro(v) }}</span>
      </div>
    </div>

    <div v-if="hayReporte && resumen" class="panel">
      <div class="panel-top">
        <div>
          <h3>Resumen nacional</h3>
          <p class="muted">Valores del reporte (0 = cero reportado, — = sin registros/no disponible).</p>
        </div>
      </div>
      <div class="resumen-grid">
        <div v-for="it in resumenItems" :key="it.key" class="resumen-card" :class="{ 'is-missing': it.valor === '-' }" :title="it.razon || it.estado">
          <span class="resumen-label">{{ it.label }}</span>
          <span class="resumen-value">{{ typeof it.valor === 'number' ? it.valor.toLocaleString('es-BO') : it.valor }}</span>
          <span class="resumen-estado">{{ it.estado === 'no_disponible' ? 'No disponible' : it.estado === 'sin_registros' ? 'Sin registros' : it.estado === 'cero_reportado' ? 'Cero reportado' : 'Reportado' }}</span>
        </div>
      </div>
    </div>

    <div class="charts-grid">
      <div class="chart-card">
        <div class="chart-head">
          <h3>{{ tituloAgrupacion }} (familias afectadas vs damnificadas)</h3>
          <OndApiLink endpoint="/reportes/afectacion" :query="queryReporte" />
        </div>
        <OndGrafico :option="barras" :alto="Math.max(340, filasGrafico.length * 34)" />
      </div>
      <div class="chart-card">
        <div class="chart-head">
          <h3>
            Peso relativo por {{ criterioReporte === 'categoria' ? 'categoría' : criterioReporte === 'provincia' ? 'provincia' : criterioReporte === 'departamento' ? 'departamento' : criterioReporte === 'municipio' ? 'municipio' : 'tipo de evento' }} — familias {{ metricaDonut }}
            <span class="unit-switch donut-switch" role="tablist" aria-label="Métrica del donut">
              <button type="button" role="tab" :class="{ active: metricaDonut === 'afectadas' }" @click="metricaDonut = 'afectadas'">Afectadas</button>
              <button type="button" role="tab" :class="{ active: metricaDonut === 'damnificadas' }" @click="metricaDonut = 'damnificadas'">Damnificadas</button>
            </span>
          </h3>
          <OndApiLink :endpoint="endpointAgrupacion" :query="queryAgrupacion" />
        </div>
        <OndGrafico :option="donutDatos" :alto="340" />
      </div>
    </div>

    <OndTabla
      :titulo="tituloAgrupacion"
      :subtitulo="sub"
      :endpoint="endpointAgrupacion"
      :query="queryAgrupacion"
      :cols="cols"
      :rows="filas"
      :cargando="estReporte.cargando"
      :error="estReporte.error"
      :tam-pagina="15"
    />

    <OndTabla
      v-if="filasPorProvincia.length"
      titulo="Afectación por provincia"
      :subtitulo="sub"
      endpoint="/afectacion/por-provincia"
      :query="() => ondQueries.porProvincia(ond)"
      :cols="colsPorProvincia"
      :rows="filasPorProvincia"
      :cargando="estReporte.cargando"
      :error="estReporte.error"
      :tam-pagina="15"
    />

    <div v-if="hayReporte && alertas.length" class="panel">
      <div class="panel-top">
        <div>
          <h3><button type="button" class="alertas-enlace" title="Abrir la pestaña Calidad de datos" @click="irCalidad">Alertas de calidad</button></h3>
          <p class="muted">Observaciones de la API (los “-” indican sin registros/no disponible). <button type="button" class="alertas-enlace" @click="irCalidad">Ir a Calidad de datos →</button></p>
        </div>
      </div>
      <div class="alertas">
        <button
          v-for="(a, i) in alertas"
          :key="i"
          type="button"
          class="alerta-item alerta-item-boton"
          title="Abrir la pestaña Calidad de datos"
          @click="irCalidad"
        >
          <span class="alerta-code">{{ a.codigo || 'ALERTA' }}</span>
          <span class="alerta-mod" v-if="a.modulo">{{ a.modulo }}</span>
          <span class="alerta-msg">{{ a.mensaje || a.campo || '-' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.reporte-ond { display: flex; flex-direction: column; gap: 14px; }
.reporte-head { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; flex-wrap: wrap; padding: 2px 0 4px; }
.reporte-head h2 { margin: 0; font-size: 18px; font-weight: 800; color: var(--gray-900, #0f172a); letter-spacing: -0.01em; }
.reporte-sub { margin: 6px 0 0; color: var(--gray-600, #475569); font-size: 13px; line-height: 1.6; max-width: 920px; }
.reporte-sub strong { color: var(--gray-800, #1e293b); font-weight: 600; }
.reporte-sub code { background: #f1f5f9; padding: 1px 6px; border-radius: 4px; font-size: 12px; color: #334155; }
.panel { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; }
.panel-top { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; flex-wrap: wrap; margin-bottom: 10px; }
.panel-top h3 { margin: 0; font-size: 14px; color: var(--gray-900, #0f172a); }
.muted { margin: 4px 0 0; font-size: 12px; color: var(--gray-500, #64748b); }
.panel-actions { display: flex; gap: 6px; flex-wrap: wrap; }
.btn-mini { border: 1px solid var(--gray-300, #cbd5e1); background: #fff; color: var(--gray-700, #334155); border-radius: 8px; padding: 6px 10px; font-size: 12px; cursor: pointer; }
.btn-mini:hover { background: #f8fafc; }
.modulos-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 8px; }
.modulo-item { display: flex; align-items: center; gap: 10px; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 10px; padding: 10px; background: #fff; cursor: pointer; }
.modulo-item.on { border-color: #93c5fd; background: #f8fbff; }
.modulo-item input[type="checkbox"] { width: 16px; height: 16px; flex: 0 0 auto; }
.modulo-main { display: flex; flex-direction: column; min-width: 120px; flex: 1; }
.modulo-nombre { font-size: 13px; font-weight: 600; color: var(--gray-800, #1e293b); }
.modulo-meta { font-size: 11px; color: var(--gray-500, #64748b); }
.modulo-periodo { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; }
.inp-date { border: 1px solid var(--gray-300, #cbd5e1); border-radius: 7px; padding: 5px 7px; font-size: 11px; color: var(--gray-700, #334155); background: #fff; min-width: 118px; }
.sep { font-size: 11px; color: var(--gray-400, #94a3b8); }
.controles { display: flex; justify-content: space-between; gap: 12px; align-items: center; flex-wrap: wrap; }
.grupo-opt { display: flex; align-items: center; gap: 10px; }
.grupo-lbl { font-size: 12px; font-weight: 700; color: var(--gray-700, #334155); }
.segmented { display: inline-flex; background: var(--gray-100, #f1f5f9); border: 1px solid var(--gray-200, #e2e8f0); border-radius: 9px; padding: 3px; gap: 3px; }
.segmented button { border: none; background: transparent; padding: 7px 12px; border-radius: 7px; font-size: 12px; font-weight: 600; color: var(--gray-600, #475569); cursor: pointer; }
.segmented button.active { background: #fff; color: var(--primary, #1A365D); box-shadow: 0 1px 3px rgba(15,23,42,.12); }
.chk-inline { display: inline-flex; gap: 8px; align-items: center; font-size: 12px; color: var(--gray-700, #334155); }
.state-msg { padding: 10px 12px; border-radius: 8px; background: #f8fafc; color: var(--gray-600, #475569); font-size: 13px; }
.state-msg.err { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
.meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.meta-item { display: flex; flex-direction: column; gap: 3px; }
.meta-item .k { font-size: 11px; color: var(--gray-500, #64748b); font-weight: 700; text-transform: uppercase; letter-spacing: .02em; }
.meta-item .v { font-size: 13px; color: var(--gray-800, #1e293b); }
.chips-wrap { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-top: 10px; }
.chips-title { font-size: 12px; color: var(--gray-600, #475569); font-weight: 700; }
.chip { font-size: 11px; background: #ecfeff; color: #155e75; border: 1px solid #cffafe; padding: 4px 8px; border-radius: 999px; }
.chip-muted { background: #f8fafc; color: #475569; border-color: #e2e8f0; }
.resumen-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
.resumen-card { border: 1px solid var(--gray-200, #e2e8f0); border-radius: 10px; padding: 10px 12px; background: #fbfdff; min-width: 0; }
.resumen-card.is-missing { background: #f8fafc; }
.resumen-label { display: block; font-size: 11px; color: var(--gray-500, #64748b); margin-bottom: 4px; }
.resumen-value { display: block; font-size: 20px; font-weight: 800; color: var(--gray-900, #0f172a); line-height: 1.1; }
.resumen-estado { display: block; margin-top: 4px; font-size: 10px; color: var(--gray-500, #64748b); }
.charts-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 14px; }
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); display: inline-flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.unit-switch { display: inline-flex; gap: 2px; background: var(--gray-100, #f1f5f9); border-radius: 9px; padding: 3px; border: 1px solid var(--gray-200, #e2e8f0); }
.unit-switch button { border: none; background: none; padding: 6px 10px; border-radius: 7px; font-size: 12px; font-weight: 600; color: var(--gray-500, #64748b); cursor: pointer; }
.unit-switch button.active { background: #fff; color: var(--primary, #1A365D); box-shadow: 0 1px 3px rgba(15,23,42,.12); }
.donut-switch { padding: 2px; }
.donut-switch button { padding: 4px 9px; font-size: 11px; }
.alertas { display: flex; flex-direction: column; gap: 8px; }
.alerta-item { display: flex; gap: 8px; align-items: flex-start; font-size: 12px; padding: 8px 10px; border-radius: 8px; background: #fffbeb; border: 1px solid #fde68a; color: #78350f; }
.alerta-code { font-weight: 800; white-space: nowrap; }
.alerta-mod { background: #fff; border: 1px solid #fcd34d; border-radius: 999px; padding: 1px 7px; white-space: nowrap; }
.alerta-msg { color: #92400e; }
.alertas-enlace { border: 0; background: none; padding: 0; color: inherit; font: inherit; cursor: pointer; text-decoration: underline; }
.alerta-item-boton { width: 100%; text-align: left; font: inherit; cursor: pointer; }
.alerta-item-boton:hover { background: #fef3c7; border-color: #f59e0b; }
.empty { color: var(--gray-700, #334155); }
.filtros-multi { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }
.filtros-col { border: 1px solid var(--gray-200, #e2e8f0); border-radius: 10px; padding: 10px; background: #fcfcfd; }
.filtros-col-title { font-size: 12px; font-weight: 700; color: var(--gray-700, #334155); margin-bottom: 8px; }
.checks-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 6px 10px; max-height: 220px; overflow: auto; padding-right: 4px; }
.check-item { display: inline-flex; gap: 8px; align-items: flex-start; font-size: 12px; color: var(--gray-700, #334155); }
.check-item input { margin-top: 2px; }
@media (max-width: 1000px) { .charts-grid { grid-template-columns: 1fr; } .modulo-periodo { width: 100%; margin-left: 26px; } .modulo-item { flex-wrap: wrap; } }
</style>
