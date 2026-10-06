<template>
  <div class="sinb-ndvi">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Satélite NDVI</h1>
        <p class="sinb-page-sub">Resumen, alertas, series por comunidad y escenas satelitales — alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <span class="sinb-badge sinb-badge-outline">Imágenes satelitales · sólo lectura</span>
        <span v-if="cargando" class="sinb-badge sinb-badge-verde">Actualizando…</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="cargando" @click="cargarTodo">Actualizar</button>
      </div>
    </div>

    <!-- Filtros geográficos: alimentan la tabla de alertas (departamento/provincia/municipio) -->
    <SinbFiltrosGeo :mostrar-comunidad="false" @cambio="onGeoChange" />

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar el resumen NDVI</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargarTodo">Reintentar</button>
    </div>

    <!-- ═══════════ KPIs ═══════════ -->
    <div class="sinb-kpi-grid">
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="4"/><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/></svg></div>
        <div><div class="sinb-kpi-value">{{ kpis.comunidades }}</div><div class="sinb-kpi-label">Comunidades con dato</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg></div>
        <div><div class="sinb-kpi-value">{{ kpis.promedio }}</div><div class="sinb-kpi-label">NDVI promedio</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div>
        <div><div class="sinb-kpi-value">{{ kpis.alertas }}</div><div class="sinb-kpi-label">Alertas detectadas</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg></div>
        <div><div class="sinb-kpi-value">{{ kpis.escenas }}</div><div class="sinb-kpi-label">Escenas satelitales</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></div>
        <div><div class="sinb-kpi-value" style="font-size:17px">{{ kpis.ultima }}</div><div class="sinb-kpi-label">Última fecha de escena</div></div>
      </div>
    </div>

    <!-- ═══════════ Selector de comunidad + serie NDVI ═══════════ -->
    <div class="ndvi-selector">
      <div class="filtro-group ndvi-combo">
        <label>Comunidad</label>
        <input type="text" class="input" v-model="busquedaComunidad" placeholder="Buscar comunidad…" />
        <select class="input" v-model="codigo" @change="cargarSerie">
          <option value="">Seleccione una comunidad…</option>
          <option v-for="c in comunidadesOpciones" :key="c.codigo" :value="c.codigo">{{ c.nombre }}</option>
        </select>
      </div>
      <div class="filtro-group ndvi-vista">
        <label>Vista</label>
        <select class="input" v-model="vista" @change="cargarSerie">
          <option value="serie">Serie temporal</option>
          <option value="evolucion">Evolución mensual</option>
        </select>
      </div>
      <div class="ndvi-nota">
        <span v-if="cargandoSerie" class="sinb-badge sinb-badge-outline">Cargando serie…</span>
        <template v-if="errorCatalogo">
          <span class="sinb-badge sinb-badge-alto">Catálogo no disponible</span>
          <button type="button" class="btn btn-ghost btn-sm" @click="cargarComunidades">Reintentar</button>
        </template>
      </div>
    </div>

    <div v-if="errorSerie" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar la serie NDVI</p>
      <p class="empty-state-text">{{ errorSerie }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargarSerie">Reintentar</button>
    </div>

    <div class="sinb-chart-card">
      <div class="sinb-chart-head">
        <span class="sinb-chart-title">{{ tituloSerie }}</span>
        <SinbChartTools :chart="chartNdvi?.chart.value" :filas="filasSerie" :nombre="`ndvi-${vista}-${codigo || 'comunidad'}`" />
      </div>
      <div v-show="serie.fechas.length" ref="chartEl" class="sinb-chart"></div>
      <p v-if="!serie.fechas.length && !cargandoSerie && !errorSerie" class="sinb-page-sub" style="padding:40px 0;text-align:center">
        {{ codigo ? 'Sin datos NDVI para la comunidad seleccionada.' : 'Seleccione una comunidad para ver su serie NDVI.' }}
      </p>
    </div>

    <!-- ═══════════ Alertas ═══════════ -->
    <div class="ndvi-seccion">
      <div class="ndvi-seccion-head">
        <h2 class="ndvi-seccion-titulo">Alertas NDVI</h2>
        <span v-if="cargandoAlertas" class="sinb-badge sinb-badge-outline">Cargando…</span>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" class="search-input" v-model="busquedaAlertas" placeholder="Buscar por comunidad, municipio o nivel…" />
          <button v-if="busquedaAlertas" type="button" class="search-clear" @click="busquedaAlertas = ''">×</button>
        </div>
        <span class="result-count">{{ alertasFiltradas.length }} alerta{{ alertasFiltradas.length === 1 ? '' : 's' }}</span>
      </div>

      <div v-if="errorAlertas" class="empty-state" style="margin-bottom:16px">
        <p class="empty-state-title">No se pudieron cargar las alertas</p>
        <p class="empty-state-text">{{ errorAlertas }}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargarAlertas">Reintentar</button>
      </div>

      <div class="sinb-table-wrap">
        <table class="sinb-table">
          <thead>
            <tr>
              <th>Comunidad</th>
              <th>Municipio</th>
              <th>NDVI</th>
              <th>Nivel</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(a, i) in alertasFiltradas" :key="claveAlerta(a, i)">
              <td>{{ texto(a.nombre_comunidad ?? a.comunidad ?? a.codigo_comunidad) }}</td>
              <td>{{ texto(a.nombre_municipio ?? a.municipio) }}</td>
              <td>{{ ndviFmt(a.ndvi ?? a.valor_ndvi ?? a.ndvi_valor ?? a.indice) }}</td>
              <td><span class="sinb-badge" :class="claseSeveridad(a.nivel ?? a.alerta ?? a.severidad ?? a.tipo_alerta)">{{ etiquetaSeveridad(a.nivel ?? a.alerta ?? a.severidad ?? a.tipo_alerta) }}</span></td>
              <td>{{ fecha(a.fecha ?? a.fecha_deteccion ?? a.fecha_escena ?? a.fecha_registro) }}</td>
            </tr>
            <tr v-if="!alertasFiltradas.length && !cargandoAlertas && !errorAlertas">
              <td colspan="5" style="text-align:center;color:var(--gray-400);padding:28px">
                No hay alertas NDVI para los filtros seleccionados.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ═══════════ Escenas recientes ═══════════ -->
    <div class="ndvi-seccion">
      <div class="ndvi-seccion-head">
        <h2 class="ndvi-seccion-titulo">Escenas recientes</h2>
        <span class="result-count">{{ escenas.total }} escena{{ escenas.total === 1 ? '' : 's' }}</span>
      </div>

      <div v-if="errorEscenas" class="empty-state" style="margin-bottom:16px">
        <p class="empty-state-title">No se pudieron cargar las escenas</p>
        <p class="empty-state-text">{{ errorEscenas }}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargarEscenas">Reintentar</button>
      </div>

      <div class="sinb-table-wrap">
        <table class="sinb-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Nubes</th>
              <th>Fuente / satélite</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(e, i) in escenas.items" :key="claveEscena(e, i)">
              <td>{{ fecha(e.fecha ?? e.fecha_adquisicion ?? e.fecha_nube ?? e.date) }}</td>
              <td>{{ pct(e.cobertura_nubes ?? e.nubes ?? e.nube_porcentaje ?? e.cloud_cover ?? e.pct_nubes) }}</td>
              <td>{{ texto(e.fuente ?? e.satelite ?? e.sensor ?? e.plataforma ?? e.source ?? e.mission) }}</td>
            </tr>
            <tr v-if="!escenas.items.length && !cargandoEscenas && !errorEscenas">
              <td colspan="3" style="text-align:center;color:var(--gray-400);padding:28px">
                No hay escenas satelitales registradas.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbChartTools from '../../components/common/SinbChartTools.vue'
import { useChartEcharts } from '../../../composables/useChartEcharts'
import {
  resumenNdvi, alertasNdvi, comunidadesNdvi, serieNdvi, evolucionNdvi, escenasNdvi
} from '../../api/ndvi'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo } from '../../utils/roles'

/* ═══ C8 — Satélite NDVI (sólo lectura): KPIs de resumen + serie/evolución por
   comunidad (ECharts exportable) + alertas filtradas por geo + escenas.
   Todos los response schemas del spec están vacíos → normalización defensiva. ═══ */

const auth = useSinbAuthStore()

const cargando = ref(false)
const error = ref('')

const resumen = ref<any>(null)
const comunidades = ref<any[]>([])
const errorCatalogo = ref('')

const codigo = ref('')
/** 'serie' | 'evolucion' (string a propósito: v-model de <select> es string). */
const vista = ref('serie')
const busquedaComunidad = ref('')
const cargandoSerie = ref(false)
const errorSerie = ref('')

const alertas = ref<any[]>([])
const cargandoAlertas = ref(false)
const errorAlertas = ref('')
const busquedaAlertas = ref('')
const geoAlertas = ref<Record<string, any>>({})

const escenas = ref<{ items: any[]; total: number }>({ items: [], total: 0 })
const cargandoEscenas = ref(false)
const errorEscenas = ref('')

const serie = ref<{ fechas: string[]; valores: number[]; refBaja: number | null; refAlta: number | null }>({
  fechas: [], valores: [], refBaja: null, refAlta: null
})

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

/* ─── Helpers defensivos ─── */
function texto(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

function aLista(d: any, claves: string[] = []): any[] {
  if (Array.isArray(d)) return d
  if (d && typeof d === 'object') {
    for (const k of [...claves, 'items', 'resultados', 'registros', 'rows', 'content', 'list']) {
      if (Array.isArray(d[k])) return d[k]
    }
    for (const v of Object.values(d)) if (Array.isArray(v)) return v
  }
  return []
}

function numO(v: any): number | null {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isNaN(n) ? null : n
}

function n(v: number | null | undefined) { return v == null ? '—' : new Intl.NumberFormat('es-BO').format(v) }

function ndviFmt(v: any) {
  const x = numO(v)
  return x == null ? '—' : x.toFixed(2)
}

function fecha(v: any): string {
  if (v == null || v === '') return '—'
  if (typeof v === 'object') return fecha(v.fecha ?? v.date ?? null)
  try {
    const d = new Date(String(v))
    if (Number.isNaN(d.getTime())) return String(v)
    return d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch { return String(v) }
}

function fechaCorta(v: any): string {
  if (v == null || v === '') return '—'
  if (typeof v === 'object') return fechaCorta(v.fecha ?? v.date ?? null)
  try {
    const d = new Date(String(v))
    if (Number.isNaN(d.getTime())) return String(v).slice(0, 10)
    return d.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
  } catch { return String(v) }
}

function pct(v: any) {
  const x = numO(v)
  if (x == null) return '—'
  return x <= 1 ? `${(x * 100).toFixed(0)} %` : `${x.toFixed(0)} %`
}

/* ─── KPIs (resumen + fallbacks sobre las listas cargadas) ─── */
const kpis = computed(() => {
  const bruto: any = resumen.value
  const base = bruto && typeof bruto === 'object' && !Array.isArray(bruto) ? bruto : {}
  const anidados = [base.estadisticas, base.resumen, base.stats]
    .filter((x) => x && typeof x === 'object')
  const r: Record<string, any> = Object.assign({}, ...anidados, base)

  const tomar = (...ks: string[]) => {
    for (const k of ks) if (r[k] !== undefined && r[k] !== null && r[k] !== '') return r[k]
    return null
  }

  const comunidadesRes = numO(tomar('comunidades_con_dato', 'n_comunidades', 'total_comunidades', 'comunidades_ndvi', 'comunidades'))
  const promedioRes = numO(tomar('ndvi_promedio', 'promedio_ndvi', 'ndvi_mean', 'media_ndvi', 'promedio'))
  const alertasRes = numO(tomar('alertas', 'total_alertas', 'n_alertas', 'alertas_activas'))
  const escenasRes = numO(tomar('escenas', 'total_escenas', 'n_escenas'))
  const ultimaRes = tomar('ultima_escena', 'fecha_ultima_escena', 'ultima_fecha', 'fecha_ultima', 'fecha_ultima_escena', 'ultima_escena_fecha')

  const valsCom = comunidades.value
    .map((c) => numO(c.ndvi ?? c.valor_ndvi ?? c.promedio_ndvi))
    .filter((v): v is number => v != null)
  const promedioCom = valsCom.length
    ? valsCom.reduce((a, b) => a + b, 0) / valsCom.length
    : null

  const ultimaEscena = ultimaRes ?? escenas.value.items[0]?.fecha ?? escenas.value.items[0]?.fecha_adquisicion ?? null

  return {
    comunidades: n(comunidadesRes ?? (comunidades.value.length || null)),
    promedio: ndviFmt(promedioRes ?? promedioCom),
    alertas: n(alertasRes ?? alertas.value.length),
    escenas: n(escenasRes ?? (escenas.value.total || null)),
    ultima: fechaCorta(ultimaEscena)
  }
})

/* ─── Comunidades (combo con búsqueda simple) ─── */
const comunidadesFmt = computed(() =>
  comunidades.value
    .map((c, i) => ({
      codigo: String(c.codigo_ine ?? c.codigo_comunidad ?? c.codigo ?? c.id ?? `c-${i}`),
      nombre: texto(c.nombre ?? c.nombre_comunidad ?? c.comunidad ?? c.denominacion ?? c.codigo_ine ?? c.codigo, `Comunidad ${i + 1}`)
    }))
)

const comunidadesOpciones = computed(() => {
  const q = busquedaComunidad.value.trim().toLowerCase()
  const lista = q
    ? comunidadesFmt.value.filter((c) => c.nombre.toLowerCase().includes(q) || c.codigo.toLowerCase().includes(q))
    : comunidadesFmt.value
  if (codigo.value && !lista.some((c) => c.codigo === codigo.value)) {
    const sel = comunidadesFmt.value.find((c) => c.codigo === codigo.value)
    return sel ? [sel, ...lista] : lista
  }
  return lista
})

const tituloSerie = computed(() => {
  const c = comunidadesFmt.value.find((x) => x.codigo === codigo.value)
  const modo = vista.value === 'serie' ? 'Serie temporal NDVI' : 'Evolución NDVI mensual'
  return c ? `${modo} · ${c.nombre}` : modo
})

/* ─── Alertas ─── */
const alertasFiltradas = computed(() => {
  const q = busquedaAlertas.value.trim().toLowerCase()
  if (!q) return alertas.value
  return alertas.value.filter((a) =>
    [a.nombre_comunidad, a.comunidad, a.codigo_comunidad, a.nombre_municipio, a.municipio, a.nivel, a.alerta, a.severidad]
      .some((v) => v != null && String(v).toLowerCase().includes(q))
  )
})

function claveAlerta(a: any, i: number) {
  return `${a.id_alerta ?? a.id ?? a.codigo_comunidad ?? 'alerta'}-${i}`
}

type Severidad = 'CRITICO' | 'ALTO' | 'MEDIO' | 'BAJO' | ''

function severidadNormalizada(v: any): Severidad | string {
  if (v == null || v === '') return ''
  const s = String(v).toUpperCase()
  if (s.includes('CRIT')) return 'CRITICO'
  if (s.includes('ALTO') || s.includes('ALTA')) return 'ALTO'
  if (s.includes('MED')) return 'MEDIO'
  if (s.includes('BAJ') || s.includes('LEVE')) return 'BAJO'
  return s
}

function claseSeveridad(v: any) {
  const s = severidadNormalizada(v)
  if (!s) return 'sinb-badge-sindato'
  if (s === 'CRITICO') return 'sinb-badge-critico'
  if (s === 'ALTO') return 'sinb-badge-alto'
  if (s === 'MEDIO') return 'sinb-badge-medio'
  if (s === 'BAJO') return 'sinb-badge-bajo'
  return 'sinb-badge-outline'
}

function etiquetaSeveridad(v: any) {
  const mapa: Record<string, string> = { CRITICO: 'Crítico', ALTO: 'Alto', MEDIO: 'Medio', BAJO: 'Bajo' }
  const s = severidadNormalizada(v)
  if (mapa[s]) return mapa[s]
  return v == null || v === '' ? '—' : String(v)
}

/* ─── Escenas ─── */
function claveEscena(e: any, i: number) {
  return `${e.id_escena ?? e.id ?? e.fecha ?? 'escena'}-${i}`
}

/* ─── Serie / evolución ─── */
function refsDe(raw: any, filas: any[]): { baja: number | null; alta: number | null } {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const fila = filas.find((f) => f && typeof f === 'object') ?? {}
  const tomar = (fuente: any, ks: string[]) => {
    for (const k of ks) {
      const v = numO(fuente?.[k])
      if (v != null) return v
    }
    return null
  }
  const ksBaja = ['umbral_bajo', 'referencia_min', 'limite_inferior', 'ndvi_min', 'min_referencia', 'referencia_inferior']
  const ksAlta = ['umbral_alto', 'umbral_alerta', 'umbral', 'referencia_max', 'limite_superior', 'ndvi_max', 'max_referencia', 'referencia_superior']
  const alta = tomar(obj, ksAlta) ?? tomar(fila, ksAlta)
  const baja = tomar(obj, ksBaja) ?? tomar(fila, ksBaja)
  return { baja, alta }
}

function parseSerie(raw: any) {
  const filas = aLista(raw, ['serie', 'datos', 'puntos', 'evolucion'])
  const fechas: string[] = []
  const valores: number[] = []
  for (const f of filas) {
    if (!f || typeof f !== 'object') continue
    const fe = f.fecha ?? f.date ?? f.mes ?? f.periodo ?? f.fecha_observacion ?? f.fecha_escena
    const va = numO(f.ndvi ?? f.valor ?? f.promedio_ndvi ?? f.media_ndvi ?? f.indice ?? f.promedio)
    if (fe == null || va == null) continue
    fechas.push(String(fe).slice(0, 10))
    valores.push(va)
  }
  const { baja, alta } = refsDe(raw, filas)
  return { fechas, valores, refBaja: baja, refAlta: alta }
}

/* Array ESTABLE (misma referencia) porque SinbChartTools captura `filas`
   al montarse: se actualiza mutando en lugar de reemplazar. */
const filasSerie: any[][] = [['Fecha', 'NDVI']]

function actualizarFilas() {
  filasSerie.length = 0
  filasSerie.push(['Fecha', 'NDVI'])
  for (let i = 0; i < serie.value.fechas.length; i++) {
    filasSerie.push([serie.value.fechas[i], serie.value.valores[i]])
  }
}

const chartEl = ref<HTMLElement | null>(null)

const GREEN = '#2ECC71'
const GREEN_DARK = '#15803D'

function opcionSerie() {
  const s = serie.value
  const series: any[] = [{
    type: 'line',
    name: 'NDVI',
    smooth: true,
    showSymbol: false,
    data: s.valores,
    itemStyle: { color: GREEN },
    areaStyle: { opacity: 0.14 }
  }]
  if (s.refAlta != null) {
    series.push({
      type: 'line', name: 'Referencia superior', data: s.fechas.map(() => s.refAlta),
      showSymbol: false, silent: true,
      lineStyle: { color: '#F59E0B', type: 'dashed', width: 1.5 }, itemStyle: { color: '#F59E0B' }
    })
  }
  if (s.refBaja != null) {
    series.push({
      type: 'line', name: 'Referencia inferior', data: s.fechas.map(() => s.refBaja),
      showSymbol: false, silent: true,
      lineStyle: { color: '#EF4444', type: 'dashed', width: 1.5 }, itemStyle: { color: '#EF4444' }
    })
  }
  return {
    color: [GREEN, '#F59E0B', '#EF4444', GREEN_DARK],
    tooltip: { trigger: 'axis' },
    ...(series.length > 1 ? { legend: { bottom: 0, textStyle: { fontSize: 11 } } } : {}),
    grid: { left: 50, right: 16, top: 26, bottom: series.length > 1 ? 56 : 32 },
    xAxis: { type: 'category', data: s.fechas, axisLabel: { fontSize: 10 } },
    yAxis: { type: 'value', min: -1, max: 1, splitLine: { lineStyle: { color: '#EEF2F0' } } },
    series
  }
}

const chartNdvi = useChartEcharts(chartEl, opcionSerie)

/* ─── Carga ─── */
async function cargarResumen() {
  cargando.value = true
  error.value = ''
  try {
    resumen.value = await resumenNdvi()
  } catch (e) {
    resumen.value = null
    error.value = mensajeError(e)
  } finally {
    cargando.value = false
  }
}

async function cargarComunidades() {
  errorCatalogo.value = ''
  try {
    comunidades.value = await comunidadesNdvi()
    if (!codigo.value && comunidadesFmt.value.length) {
      codigo.value = comunidadesFmt.value[0].codigo
      cargarSerie()
    }
  } catch (e) {
    comunidades.value = []
    errorCatalogo.value = mensajeError(e)
  }
}

async function cargarSerie() {
  serie.value = { fechas: [], valores: [], refBaja: null, refAlta: null }
  actualizarFilas()
  chartNdvi.updateOption()
  errorSerie.value = ''
  if (!codigo.value) return
  cargandoSerie.value = true
  try {
    const raw: any = vista.value === 'serie'
      ? await serieNdvi(codigo.value, { limit: 365 })
      : await evolucionNdvi(codigo.value, 12)
    serie.value = parseSerie(raw)
    actualizarFilas()
    await nextTick()
    chartNdvi.chart.value?.resize?.()
    chartNdvi.updateOption()
  } catch (e) {
    errorSerie.value = mensajeError(e)
  } finally {
    cargandoSerie.value = false
  }
}

async function recargarAlertas() {
  cargandoAlertas.value = true
  errorAlertas.value = ''
  try {
    const d = await alertasNdvi(geoAlertas.value)
    alertas.value = aLista(d, ['alertas'])
  } catch (e) {
    alertas.value = []
    errorAlertas.value = mensajeError(e)
  } finally {
    cargandoAlertas.value = false
  }
}

async function cargarEscenas() {
  cargandoEscenas.value = true
  errorEscenas.value = ''
  try {
    const res = await escenasNdvi({ limit: 8, cobertura_nubes_max: 100 })
    escenas.value = { items: res.items, total: res.total }
  } catch (e) {
    escenas.value = { items: [], total: 0 }
    errorEscenas.value = mensajeError(e)
  } finally {
    cargandoEscenas.value = false
  }
}

/** Mapea los ids del filtro geo a los nombres que acepta /ndvi/alertas. */
function onGeoChange(p: Record<string, any>) {
  const g: Record<string, any> = {}
  if (p.id_departamento != null) g.departamento = p.id_departamento
  if (p.id_provincia != null) g.provincia = p.id_provincia
  if (p.id_municipio != null) g.municipio = p.id_municipio
  geoAlertas.value = g
  recargarAlertas()
}

function cargarTodo() {
  cargarResumen()
  cargarComunidades()
  recargarAlertas()
  cargarEscenas()
}

onMounted(() => {
  auth.asegurarCargado()
  cargarTodo()
})
</script>

<style scoped>
.ndvi-selector {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: flex-end;
  margin-bottom: 16px;
}
.ndvi-combo { flex: 1; min-width: 240px; max-width: 420px; }
.ndvi-vista { min-width: 190px; }
.ndvi-nota { display: flex; align-items: center; gap: 8px; padding-bottom: 6px; flex-wrap: wrap; }
.ndvi-seccion { margin-top: 22px; }
.ndvi-seccion-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}
.ndvi-seccion-titulo { font-size: 15px; font-weight: 800; color: var(--gray-800); }
</style>
