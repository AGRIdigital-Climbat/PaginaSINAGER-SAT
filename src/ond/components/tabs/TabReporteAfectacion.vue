<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useOndStore } from '../../stores/ond'
import { ondApi } from '../../api/ond'
import {
  colsReportePorEvento, colsReportePorCategoria,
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

const agrupacion = computed({
  get: () => ond.reporteAgrupacion,
  set: (v: 'tipo_evento' | 'categoria') => { ond.reporteAgrupacion = v }
})

const modulos = computed(() => ond.catalogoModulos || [])
const modulosSel = computed({
  get: () => ond.reporteModulosSel,
  set: (v: string[]) => { ond.reporteModulosSel = v }
})

const soloConDatos = computed({
  get: () => ond.reporteSoloConDatos,
  set: (v: boolean) => { ond.reporteSoloConDatos = v }
})

const eventosDisponibles = computed(() => ond.eventosFiltro || [])
const tiposEventoSel = computed({
  get: () => ond.reporteTiposEventoSel,
  set: (v: number[]) => { ond.reporteTiposEventoSel = v }
})
const categoriasSel = computed({
  get: () => ond.reporteCategoriasSel,
  set: (v: string[]) => { ond.reporteCategoriasSel = v }
})

const categoriasCargadas = ref<string[]>([])

const categoriasDisponibles = computed(() => {
  const set = new Set<string>()
  for (const n of categoriasCargadas.value) set.add(n)
  // desde catálogo del reporte (si existe)
  const cat = (reporte.value as any)?.catalogos?.tipo_evento
  if (Array.isArray(cat)) {
    for (const it of cat) {
      const nombre = String(it?.categoria || it?.nombre_categoria || '').trim()
      if (nombre) set.add(nombre)
    }
  }
  // desde filas por_categoria ya cargadas
  for (const r of (reporte.value?.por_categoria || [])) {
    const nombre = String((r as any)?.categoria || (r as any)?.nombre || '').trim()
    if (nombre) set.add(nombre)
  }
  // fallback conocido por catálogo de módulos (solo nombres)
  if (!set.size) {
    for (const m of modulos.value) {
      if (m.tipo === 'datos' && m.nombre) set.add(m.nombre)
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'es'))
})

async function cargarCategorias() {
  try {
    const r = await ondApi.afectacionPorCategoria({ todos: true, incluir_historico: ond.incluirHistorico || undefined })
    const names = [...new Set((r.data || []).map((x: any) => String(x?.categoria || x?.nombre || '').trim()).filter(Boolean))]
    categoriasCargadas.value = names.sort((a, b) => a.localeCompare(b, 'es'))
  } catch {
    // fallback silencioso: se llenará al generar reporte
  }
}

onMounted(() => {
  if (!categoriasCargadas.value.length) cargarCategorias()
})

function toggleTipoEvento(id: number) {
  const s = new Set(tiposEventoSel.value)
  if (s.has(id)) s.delete(id); else s.add(id)
  tiposEventoSel.value = [...s]
}
function toggleCategoria(nombre: string) {
  const s = new Set(categoriasSel.value)
  if (s.has(nombre)) s.delete(nombre); else s.add(nombre)
  categoriasSel.value = [...s]
}

const reporte = computed(() => ond.reporteAfectacion)
const meta = computed(() => reporte.value?.meta || null)
const general = computed(() => reporte.value?.general || null)
const resumen = computed(() => reporte.value?.resumen_nacional || null)
const alertas = computed(() => reporte.value?.alertas_calidad || [])

const filasOrigen = computed(() => {
  if (agrupacion.value === 'categoria') return reporte.value?.por_categoria || []
  return reporte.value?.por_evento || []
})

const filas = computed(() => normalizarFilasPorDisponibilidad(filasOrigen.value as any[]))
const cols = computed(() => agrupacion.value === 'categoria' ? colsReportePorCategoria : colsReportePorEvento)

const tituloAgrupacion = computed(() => agrupacion.value === 'categoria' ? 'Afectación por categoría' : 'Afectación por tipo de evento')
const sub = computed(() => {
  const corte = fmtFechaHora(meta.value?.fecha_corte || general.value?.fecha_corte || ond.fechaCorte) || '—'
  const fuente = meta.value?.fuente || general.value?.fuente || ond.fuente || 'EDAN + Repositorio (OND)'
  return `Corte ${corte} · ${fuente}`
})

const etiquetaFila = (r: any) => r?.nombre || r?.categoria || r?.evento?.nombre || 'Sin clasificar'
const n = (v: any) => {
  const num = Number(v)
  return Number.isFinite(num) ? num : 0
}

const filasGrafico = computed(() =>
  [...(filasOrigen.value || [])]
    .map((r: any) => ({
      nombre: etiquetaFila(r),
      afectadas: n(r.familias_afectadas),
      damnificadas: n(r.familias_damnificadas),
      total: n(r.total_familias)
    }))
    .sort((a, b) => (b.total - a.total) || (b.afectadas - a.afectadas))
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
  return donut(
    filasGrafico.value.map(r => ({ nombre: r.nombre, valor: r[campo] })).filter(d => d.valor > 0),
    undefined,
    { topN: 10 }
  )
})

function toggleModulo(codigo: string) {
  const set = new Set(modulosSel.value)
  if (set.has(codigo)) set.delete(codigo)
  else set.add(codigo)
  modulosSel.value = modulos.value.filter(m => set.has(m.codigo)).map(m => m.codigo)
}

function seleccionarTodos() {
  modulosSel.value = modulos.value.map(m => m.codigo)
}
function seleccionarDatos() {
  modulosSel.value = modulos.value.filter(m => m.tipo === 'datos' || m.tipo === 'metadatos').map(m => m.codigo)
}
function limpiarModulos() {
  modulosSel.value = []
}

function periodoDe(codigo: string) {
  return ond.reportePeriodos[codigo] || { desde: '', hasta: '' }
}
function setPeriodo(codigo: string, campo: 'desde' | 'hasta', valor: string) {
  const prev = ond.reportePeriodos[codigo] || { desde: '', hasta: '' }
  ond.reportePeriodos = { ...ond.reportePeriodos, [codigo]: { ...prev, [campo]: valor } }
}
function onPeriodoInput(codigo: string, campo: 'desde' | 'hasta', e: Event) {
  setPeriodo(codigo, campo, (e.target as HTMLInputElement).value)
}

const periodosAplicados = computed(() => {
  const p = meta.value?.periodos || {}
  return Object.entries(p).map(([codigo, rango]: any) => ({
    codigo,
    nombre: modulos.value.find(m => m.codigo === codigo)?.nombre || codigo,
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
    modulo: 'Módulos', periodo: 'Períodos', id_tipo_evento: 'Tipos de evento', categoria: 'Categorías',
    id_departamento: 'Departamentos', id_municipio: 'Municipios', id_edan: 'EDAN', id_evento_rida: 'Evento RIDA',
    procedencia: 'Procedencia', desde: 'Desde', hasta: 'Hasta', nivel: 'Nivel', tipo: 'Tipo',
    multievento: 'Multievento', incluir_historico: 'Incluye histórico', incluir_catalogos: 'Incluye catálogos',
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

async function generar() {
  await ond.cargarReporteAfectacion()
}

const queryReporte = () => ondQueries.reporteAfectacion(ond, {
  modulo: ond.reporteModulosSel,
  periodo: Object.entries(ond.reportePeriodos)
    .filter(([, p]) => p && (p.desde || p.hasta))
    .map(([codigo, p]) => `${codigo}:${p.desde || ''}:${p.hasta || ''}`),
  solo_con_datos: ond.reporteSoloConDatos || undefined,
  incluir_catalogos: true,
  incluir_alertas: true
})

const endpointAgrupacion = computed(() => agrupacion.value === 'categoria' ? '/afectacion/por-categoria' : '/afectacion/por-evento')
const queryAgrupacion = () => ondQueries.afectacionPorCategoria(ond, {
  todos: true,
  id_tipo_evento: ond.reporteTiposEventoSel.length ? [...ond.reporteTiposEventoSel] : (ond.idTipoEvento ?? undefined),
  categoria: ond.reporteCategoriasSel.length ? [...ond.reporteCategoriasSel] : undefined
})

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
    if (estado === 'sin_registros' || estado === 'no_disponible') valor = '—'
    return { ...it, valor, estado: estado || 'reportado', razon: disp?.[it.key]?.razon || '' }
  })
})

const hayReporte = computed(() => !!reporte.value)
</script>

<template>
  <div class="reporte-ond">
    <div class="reporte-head">
      <div>
        <h2>Reporte de afectación (agrupado)</h2>
        <p class="reporte-sub">
          Genera el dataset para reporte/PDF desde la API OND. Agrupación principal por <strong>tipo de evento</strong> (también puedes ver por categoría).
          Los valores usan <code>disponibilidad</code>: <strong>0</strong> = cero reportado, <strong>—</strong> = sin registros/no disponible.
        </p>
      </div>
      <div class="reporte-head-actions">
        <OndApiLink endpoint="/reportes/afectacion" :query="queryReporte" />
      </div>
    </div>

    <div class="panel">
      <div class="panel-top">
        <div>
          <h3>1) Módulos del reporte</h3>
          <p class="muted">Selecciona los módulos (catálogo OND). Puedes definir un período por módulo.</p>
        </div>
        <div class="panel-actions">
          <button type="button" class="btn-mini" @click="seleccionarTodos">Todos</button>
          <button type="button" class="btn-mini" @click="seleccionarDatos">Datos + general</button>
          <button type="button" class="btn-mini" @click="limpiarModulos">Ninguno</button>
        </div>
      </div>

      <div v-if="estCatalogo.cargando" class="state-msg">Cargando catálogo de módulos...</div>
      <div v-else-if="estCatalogo.error" class="state-msg err">{{ estCatalogo.error }}</div>

      <div v-else class="modulos-grid">
        <label v-for="m in modulos" :key="m.codigo" class="modulo-item" :class="{ on: modulosSel.includes(m.codigo) }">
          <input type="checkbox" :checked="modulosSel.includes(m.codigo)" @change="toggleModulo(m.codigo)" />
          <span class="modulo-main">
            <span class="modulo-nombre">{{ m.nombre }}</span>
            <span class="modulo-meta">{{ m.codigo }} · {{ m.tipo }}</span>
          </span>
          <span class="modulo-periodo" @click.stop>
            <input type="date" class="inp-date" :value="periodoDe(m.codigo).desde" @input="onPeriodoInput(m.codigo, 'desde', $event)" placeholder="Desde" title="Período desde (opcional)" />
            <span class="sep">a</span>
            <input type="date" class="inp-date" :value="periodoDe(m.codigo).hasta" @input="onPeriodoInput(m.codigo, 'hasta', $event)" placeholder="Hasta" title="Período hasta (opcional)" />
          </span>
        </label>
      </div>
    </div>

    <div class="panel">
      <div class="panel-top">
        <div>
          <h3>2) Filtros del reporte (multiselección)</h3>
          <p class="muted">Opcional: limita el reporte por tipos de evento y/o categorías. Si no seleccionas nada, se usa el filtro global de la barra superior.</p>
        </div>
        <div class="panel-actions">
          <button type="button" class="btn-mini" @click="tiposEventoSel = eventosDisponibles.map(e => e.id)">Todos los eventos</button>
          <button type="button" class="btn-mini" @click="tiposEventoSel = []">Quitar eventos</button>
          <button type="button" class="btn-mini" @click="categoriasSel = [...categoriasDisponibles]">Todas las categorías</button>
          <button type="button" class="btn-mini" @click="categoriasSel = []">Quitar categorías</button>
        </div>
      </div>
      <div class="filtros-multi">
        <div class="filtros-col">
          <div class="filtros-col-title">Tipos de evento</div>
          <div class="checks-list">
            <label v-for="ev in eventosDisponibles" :key="ev.id" class="check-item">
              <input type="checkbox" :checked="tiposEventoSel.includes(ev.id)" @change="toggleTipoEvento(ev.id)" />
              <span>{{ ev.nombre }}</span>
            </label>
            <div v-if="!eventosDisponibles.length" class="muted">Sin catálogo de eventos cargado.</div>
          </div>
        </div>
        <div class="filtros-col">
          <div class="filtros-col-title">Categorías</div>
          <div class="checks-list">
            <label v-for="c in categoriasDisponibles" :key="c" class="check-item">
              <input type="checkbox" :checked="categoriasSel.includes(c)" @change="toggleCategoria(c)" />
              <span>{{ c }}</span>
            </label>
            <div v-if="!categoriasDisponibles.length" class="muted">Las categorías se muestran al generar el reporte (o según catálogo disponible).</div>
          </div>
        </div>
      </div>
    </div>

    <div class="panel controles">
      <div class="controles-left">
        <label class="grupo-opt">
          <span class="grupo-lbl">Agrupar por</span>
          <div class="segmented">
            <button type="button" :class="{ active: agrupacion === 'tipo_evento' }" @click="agrupacion = 'tipo_evento'">Tipo de evento</button>
            <button type="button" :class="{ active: agrupacion === 'categoria' }" @click="agrupacion = 'categoria'">Categoría de evento</button>
          </div>
        </label>
        <label class="chk-inline">
          <input type="checkbox" v-model="soloConDatos" />
          <span>Solo módulos con datos</span>
        </label>
      </div>
      <div class="controles-right">
        <button type="button" class="btn-generar" :disabled="estReporte.cargando" @click="generar">
          {{ estReporte.cargando ? 'Generando reporte...' : 'Generar reporte' }}
        </button>
      </div>
    </div>

    <div v-if="estReporte.error" class="state-msg err">{{ estReporte.error }}</div>

    <div v-if="hayReporte" class="panel meta-panel">
      <div class="meta-grid">
        <div class="meta-item"><span class="k">Título</span><span class="v">{{ meta?.titulo || general?.titulo || '—' }}</span></div>
        <div class="meta-item"><span class="k">Fecha de corte</span><span class="v">{{ fmtFechaHora(meta?.fecha_corte || general?.fecha_corte) || '—' }}</span></div>
        <div class="meta-item"><span class="k">Fuente</span><span class="v">{{ meta?.fuente || general?.fuente || '—' }}</span></div>
        <div class="meta-item"><span class="k">Módulos solicitados</span><span class="v">{{ (meta?.modulos || []).length || modulosSel.length }}</span></div>
      </div>
      <div v-if="periodosAplicados.length" class="chips-wrap">
        <span class="chips-title">Períodos aplicados:</span>
        <span v-for="p in periodosAplicados" :key="p.codigo" class="chip">{{ p.nombre }}: {{ p.desde }} a {{ p.hasta }}</span>
      </div>
      <div v-if="filtrosAplicados.length" class="chips-wrap">
        <span class="chips-title">Filtros aplicados:</span>
        <span v-for="[k, v] in filtrosAplicados" :key="k" class="chip chip-muted">{{ etiquetaFiltro(String(k)) }}: {{ valorFiltro(v) }}</span>
      </div>
    </div>

    <div v-if="hayReporte && resumen" class="panel">
      <div class="panel-top">
        <div>
          <h3>Resumen nacional (orquestador)</h3>
          <p class="muted">Valores tomados de <code>resumen_nacional</code>. Los campos “—” son sin registros/no disponibles según <code>disponibilidad</code>.</p>
        </div>
      </div>
      <div class="resumen-grid">
        <div v-for="it in resumenItems" :key="it.key" class="resumen-card" :class="{ 'is-missing': it.valor === '—' }" :title="it.razon || it.estado">
          <span class="resumen-label">{{ it.label }}</span>
          <span class="resumen-value">{{ typeof it.valor === 'number' ? it.valor.toLocaleString('es-BO') : it.valor }}</span>
          <span class="resumen-estado">{{ it.estado === 'no_disponible' ? 'No disponible' : it.estado === 'sin_registros' ? 'Sin registros' : it.estado === 'cero_reportado' ? 'Cero reportado' : 'Reportado' }}</span>
        </div>
      </div>
    </div>

    <div v-if="hayReporte" class="charts-grid">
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
            Peso relativo por {{ agrupacion === 'categoria' ? 'categoría' : 'tipo de evento' }} — familias {{ metricaDonut }}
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

    <div v-if="hayReporte">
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
    </div>

    <div v-if="hayReporte && alertas.length" class="panel">
      <div class="panel-top">
        <div>
          <h3>Alertas de calidad</h3>
          <p class="muted">Observaciones devueltas por la API (no bloquean el reporte). Las alertas de “no disponible/sin registros” explican por qué se muestra “—”.</p>
        </div>
      </div>
      <div class="alertas">
        <div v-for="(a, i) in alertas" :key="i" class="alerta-item">
          <span class="alerta-code">{{ a.codigo || 'ALERTA' }}</span>
          <span class="alerta-mod" v-if="a.modulo">{{ a.modulo }}</span>
          <span class="alerta-msg">{{ a.mensaje || a.campo || '—' }}</span>
        </div>
      </div>
    </div>

    <div v-if="!hayReporte && !estReporte.cargando" class="panel empty">
      <p><strong>Aún no se generó el reporte.</strong></p>
      <p class="muted">Selecciona módulos, ajusta períodos si corresponde y pulsa “Generar reporte”. El reporte usa los filtros actuales de la barra superior (evento, territorio, fechas, procedencia e histórico).</p>
    </div>
  </div>
</template>

<style scoped>
.reporte-ond { display: flex; flex-direction: column; gap: 14px; }
.reporte-head { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; flex-wrap: wrap; }
.reporte-head h2 { margin: 0; font-size: 20px; color: var(--gray-900, #0f172a); }
.reporte-sub { margin: 6px 0 0; color: var(--gray-600, #475569); font-size: 13px; line-height: 1.55; max-width: 980px; }
.reporte-sub code { background: #f1f5f9; padding: 1px 5px; border-radius: 4px; }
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
.controles-left { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
.grupo-opt { display: flex; align-items: center; gap: 10px; }
.grupo-lbl { font-size: 12px; font-weight: 700; color: var(--gray-700, #334155); }
.segmented { display: inline-flex; background: var(--gray-100, #f1f5f9); border: 1px solid var(--gray-200, #e2e8f0); border-radius: 9px; padding: 3px; gap: 3px; }
.segmented button { border: none; background: transparent; padding: 7px 12px; border-radius: 7px; font-size: 12px; font-weight: 600; color: var(--gray-600, #475569); cursor: pointer; }
.segmented button.active { background: #fff; color: var(--primary, #1A365D); box-shadow: 0 1px 3px rgba(15,23,42,.12); }
.chk-inline { display: inline-flex; gap: 8px; align-items: center; font-size: 12px; color: var(--gray-700, #334155); }
.btn-generar { background: #0f766e; color: #fff; border: 1px solid #0f766e; border-radius: 9px; padding: 10px 16px; font-size: 13px; font-weight: 700; cursor: pointer; }
.btn-generar:hover { background: #0b5f59; }
.btn-generar:disabled { opacity: .7; cursor: default; }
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
.empty { color: var(--gray-700, #334155); }
.filtros-multi { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }
.filtros-col { border: 1px solid var(--gray-200, #e2e8f0); border-radius: 10px; padding: 10px; background: #fcfcfd; }
.filtros-col-title { font-size: 12px; font-weight: 700; color: var(--gray-700, #334155); margin-bottom: 8px; }
.checks-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 6px 10px; max-height: 220px; overflow: auto; padding-right: 4px; }
.check-item { display: inline-flex; gap: 8px; align-items: flex-start; font-size: 12px; color: var(--gray-700, #334155); }
.check-item input { margin-top: 2px; }
@media (max-width: 1000px) { .charts-grid { grid-template-columns: 1fr; } .modulo-periodo { width: 100%; margin-left: 26px; } .modulo-item { flex-wrap: wrap; } }
</style>
