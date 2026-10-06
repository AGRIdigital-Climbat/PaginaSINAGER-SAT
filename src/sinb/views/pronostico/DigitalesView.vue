<template>
  <div class="sinb-digitales">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Pronósticos digitales</h1>
        <p class="sinb-page-sub">Dato automático de Open-Meteo — <strong>no es pronóstico humano</strong> y se etiqueta aparte — alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <span class="sinb-badge sinb-badge-sindato">Open-Meteo · solo lectura</span>
        <span v-if="cargando || cargandoMapa" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="cargando || cargandoMapa" @click="actualizar">Actualizar</button>
      </div>
    </div>

    <!-- ══ Sección desactivada por pedido (sólo se muestra el mapa):
         filtros geo/fechas, KPIs, gráfica, tabla y consulta por coordenadas.
         Se recupera cambiando `mostrarPronostico` a true. ══ -->
    <template v-if="mostrarPronostico">
      <!-- Filtros tipo A: el endpoint /pronostico-digital/diario acepta geo + fechas -->
      <SinbFiltrosGeo @cambio="onGeoChange">
        <template #extra>
          <div class="filtro-group">
            <label>Fecha desde</label>
            <input type="date" class="input" v-model="desde" @change="recargar" />
          </div>
          <div class="filtro-group">
            <label>Fecha hasta</label>
            <input type="date" class="input" v-model="hasta" @change="recargar" />
          </div>
          <div class="filtro-group" v-if="municipiosDisponibles.length > 1">
            <label>Municipio del dato</label>
            <select class="input" v-model="municipioSel">
              <option v-for="m in municipiosDisponibles" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>
        </template>
      </SinbFiltrosGeo>
    </template>

    <!-- Mapa nacional: coropleta (degradé) por municipio — sin marcadores -->
    <div class="sinb-chart-card" style="margin-top:18px">
      <div class="sinb-chart-head">
        <span class="sinb-chart-title">Mapa nacional — pronóstico de 16 días</span>
      </div>
      <SinbMapaDigitales :filas="filasMapa" :cargando="cargandoMapa"
        :error="errorMapa" @reintentar="cargarMapaNacional" />
    </div>

    <!-- ══ Todo lo siguiente está DESACTIVADO por pedido (la vista sólo
             muestra el mapa). Se recupera con `mostrarPronostico = true`. ══ -->
    <template v-if="mostrarPronostico">
    <div class="toolbar">
      <span class="result-count">
        {{ filasVisibles.length }} día{{ filasVisibles.length === 1 ? '' : 's' }} con dato digital · {{ total }} registro{{ total === 1 ? '' : 's' }} en total
        <template v-if="municipiosDisponibles.length"> · {{ municipiosDisponibles.length }} municipio{{ municipiosDisponibles.length === 1 ? '' : 's' }}</template>
      </span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudieron cargar los pronósticos digitales</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <!-- KPIs calculados defensivamente sobre los datos visibles -->
    <div class="sinb-kpi-grid">
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 14.76V3.5a2.5 2.5 0 00-5 0v11.26a4.5 4.5 0 105 0z"/></svg></div>
        <div><div class="sinb-kpi-value">{{ grados(kpi.max) }}</div><div class="sinb-kpi-label">Temp. máx. más alta</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 14.76V3.5a2.5 2.5 0 00-5 0v11.26a4.5 4.5 0 105 0z"/></svg></div>
        <div><div class="sinb-kpi-value">{{ grados(kpi.min) }}</div><div class="sinb-kpi-label">Temp. mín. más baja</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 13v8H8v-8"/><path d="M3 13h18v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4z"/><path d="M12 3v6"/></svg></div>
        <div><div class="sinb-kpi-value">{{ kpi.lluvia }}</div><div class="sinb-kpi-label">Días con lluvia</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z"/></svg></div>
        <div><div class="sinb-kpi-value">{{ milimetros(kpi.acum) }}</div><div class="sinb-kpi-label">Precipitación acumulada</div></div>
      </div>
    </div>

    <!-- Gráfica interactiva (§1.8): líneas de temperatura + barras de precipitación -->
    <div class="sinb-chart-card" style="margin-top:18px">
      <div class="sinb-chart-head">
        <span class="sinb-chart-title">Temperatura y precipitación — serie diaria</span>
        <SinbChartTools :chart="chartDigital.chart.value" :filas="filasCsv" nombre="pronosticos-digitales" />
      </div>
      <div ref="chartEl" class="sinb-chart"></div>
    </div>

    <!-- Tabla de los días disponibles -->
    <div class="sinb-table-wrap" style="margin-top:18px">
      <table class="sinb-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Temp. máx (°C)</th>
            <th>Temp. mín (°C)</th>
            <th>Precipitación (mm)</th>
            <th>Viento</th>
            <th>Amanecer</th>
            <th>Atardecer</th>
            <th>Descripción</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(f, i) in filasVisibles" :key="f.fecha + '-' + i">
            <td>{{ fechaLegible(f.fecha) }}</td>
            <td>{{ grados(f.tempMax) }}</td>
            <td>{{ grados(f.tempMin) }}</td>
            <td>{{ milimetros(f.precip) }}</td>
            <td>{{ viento(f.viento) }}</td>
            <td>{{ hora(f.sunrise) }}</td>
            <td>{{ hora(f.sunset) }}</td>
            <td><span class="celda-trunca" :title="f.descripcion || '—'">{{ f.descripcion || '—' }}</span></td>
          </tr>
          <tr v-if="!filasVisibles.length && !cargando && !error">
            <td colspan="8" style="text-align:center;color:var(--gray-400);padding:28px">
              No hay datos digitales para los filtros seleccionados.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ═══ Consulta directa por coordenadas ═══ -->
    <div class="sinb-chart-card" style="margin-top:18px">
      <div class="sinb-chart-head">
        <span class="sinb-chart-title">Consulta directa por coordenadas</span>
        <span class="sinb-badge sinb-badge-sindato">Open-Meteo · solo lectura</span>
      </div>

      <div class="coord-fila">
        <div class="coord-campo">
          <label class="coord-label">Latitud <span class="req">*</span></label>
          <input type="number" step="any" class="input" v-model="lat" placeholder="-17.78" />
          <p class="hint">Ej. -17.78 — Santa Cruz.</p>
        </div>
        <div class="coord-campo">
          <label class="coord-label">Longitud <span class="req">*</span></label>
          <input type="number" step="any" class="input" v-model="lon" placeholder="-63.18" />
          <p class="hint">Ej. -63.18 — Santa Cruz.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" :disabled="consultando || !coordValidas" @click="consultar">
          {{ consultando ? 'Consultando…' : 'Consultar' }}
        </button>
      </div>
      <p class="hint" style="margin-top:8px">Formato: Ej. -17.78 / -63.18 — Santa Cruz. Latitud entre -90 y 90, longitud entre -180 y 180.</p>

      <div v-if="errorCoord" class="empty-state" style="margin-top:14px">
        <p class="empty-state-title">No se pudo consultar</p>
        <p class="empty-state-text">{{ errorCoord }}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="consultar">Reintentar</button>
      </div>

      <div v-else-if="filasCoord.length" class="sinb-table-wrap" style="margin-top:14px">
        <table class="sinb-table">
          <thead>
            <tr><th v-for="c in colsCoord" :key="c">{{ etiquetaCol(c) }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="(f, i) in filasCoord" :key="i">
              <td v-for="c in colsCoord" :key="c">{{ valorCelda(f[c]) }}</td>
            </tr>
          </tbody>
        </table>
        <p class="hint" style="margin-top:8px">Primeras {{ filasCoord.length }} filas de la respuesta.</p>
      </div>

      <p v-else class="hint" style="margin-top:14px">
        Ingrese una latitud y una longitud válidas y pulse “Consultar” para ver el pronóstico por horas.
      </p>
    </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbChartTools from '../../components/common/SinbChartTools.vue'
import SinbMapaDigitales from '../../components/mapa/SinbMapaDigitales.vue'
import { useChartEcharts } from '../../../composables/useChartEcharts'
import { listarDigitales, consultarMapaDigital, consultarHourly } from '../../api/pronosticos'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo } from '../../utils/roles'

/* ═══ C4 — Pronósticos digitales (Open-Meteo, SOLO LECTURA y etiquetados aparte).
   GET /sinb/pronostico-digital/diario (geo + fechas) para la tabla y la gráfica,
   GET /sinb/pronostico-digital/mapa (343 mun × 16 días) para el mapa nacional y
   GET /sinb/pronostico-digital/hourly/{lat}/{lon} para la consulta directa.
   Todos los campos de respuesta se leen de forma defensiva (sin asumir shape). ═══ */

const auth = useSinbAuthStore()

/* Sección de pronóstico (filtros/KPIs/gráfica/tabla/consulta por coordenadas)
   DESACTIVADA por pedido: la vista sólo muestra el mapa nacional.
   Se recupera poniendo esto en true. */
const mostrarPronostico = ref(false)

const cargando = ref(false)
const error = ref('')
const items = ref<any[]>([])
const total = ref(0)

const desde = ref('')
const hasta = ref('')
const geoParams = ref<Record<string, any>>({})
const municipioSel = ref('')

const lat = ref<number | string>('')
const lon = ref<number | string>('')
const consultando = ref(false)
const errorCoord = ref('')
const filasCoord = ref<any[]>([])

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

/* ─── Lectura defensiva de la respuesta ─── */
function valorDe(obj: any, claves: string[]): any {
  if (!obj || typeof obj !== 'object') return null
  for (const c of claves) {
    if (obj[c] !== undefined && obj[c] !== null && obj[c] !== '') return obj[c]
  }
  return null
}
/** Busca una clave en la fila y, si no está, en los anidados habituales. */
function leer(f: any, claves: string[]): any {
  if (!f) return null
  let v = valorDe(f, claves)
  if (v == null) {
    for (const n of ['daily', 'hourly', 'data', 'datos', 'pronostico', 'forecast', 'datos_diarios']) {
      const hijo = f[n]
      if (hijo && typeof hijo === 'object' && !Array.isArray(hijo)) {
        v = valorDe(hijo, claves)
        if (v != null) break
      }
    }
  }
  if (Array.isArray(v)) v = v[0]
  return v ?? null
}
function num(f: any, claves: string[]): number | null {
  const v = leer(f, claves)
  if (v == null) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
function str(f: any, claves: string[]): string {
  const v = leer(f, claves)
  return v == null ? '' : String(v)
}

/* Campos REALES (verificado 05/10/2026):
   /diario → fecha, temp_max, temp_min, precipitacion_suma, precipitacion_prob_max,
   sunrise, sunset, id_municipio, municipio_nombre, provincia_nombre,
   departamento_nombre, fuente + humedad_relativa_max/min, evapotranspiracion,
   viento_velocidad_max, viento_direccion, radiacion_solar, uv_index_max.
   /mapa (modo mapa) → los mismos menos sunrise/sunset/fuente, más
   id_departamento, id_provincia, latitud, longitud. Numéricos llegan como strings. */
const CLAVES = {
  fecha: ['fecha', 'date', 'time', 'fecha_dia', 'dia'],
  idMunicipio: ['id_municipio', 'id_mun', 'municipio_id'],
  tempMax: ['temp_max', 'temperature_2m_max', 'tmax', 'temp_maxima', 'max_temp', 'temperatura_max'],
  tempMin: ['temp_min', 'temperature_2m_min', 'tmin', 'temp_minima', 'min_temp', 'temperatura_min'],
  precip: ['precipitacion_suma', 'precipitacion', 'precipitacion_mm', 'precip_mm', 'precipitation', 'lluvia', 'rain', 'precipitation_sum'],
  prob: ['precipitacion_prob_max', 'prob_precipitacion_max', 'precipitation_probability_max', 'prob_lluvia'],
  viento: ['viento_velocidad_max', 'viento', 'viento_max', 'wind_speed_10m_max', 'wind_speed', 'viento_kmh'],
  vientoDir: ['viento_direccion', 'wind_direction_10m', 'direccion_viento'],
  humedad: ['humedad_relativa_max', 'relative_humidity_2m_max', 'humedad', 'humedad_max'],
  humedadMin: ['humedad_relativa_min', 'relative_humidity_2m_min', 'humedad_min'],
  radiacion: ['radiacion_solar', 'shortwave_radiation_sum', 'radiacion', 'solar'],
  uv: ['uv_index_max', 'uv_index', 'uv'],
  eto: ['evapotranspiracion', 'et0', 'evapotranspiration'],
  sunrise: ['sunrise', 'amanecer', 'salida_sol'],
  sunset: ['sunset', 'atardecer', 'puesta_sol'],
  descripcion: ['descripcion', 'weather_description', 'estado', 'condicion', 'wmo_weather_code'],
  municipio: ['municipio_nombre', 'nombre_municipio', 'municipio', 'nombre_comuna', 'localidad'],
  departamento: ['departamento_nombre', 'nombre_departamento'],
  provincia: ['provincia_nombre', 'nombre_provincia']
}

const filasDiarias = computed(() =>
  items.value.map((f) => ({
    municipio: str(f, CLAVES.municipio),
    fecha: str(f, CLAVES.fecha),
    tempMax: num(f, CLAVES.tempMax),
    tempMin: num(f, CLAVES.tempMin),
    precip: num(f, CLAVES.precip),
    viento: num(f, CLAVES.viento),
    sunrise: str(f, CLAVES.sunrise),
    sunset: str(f, CLAVES.sunset),
    descripcion: str(f, CLAVES.descripcion)
  }))
)

const municipiosDisponibles = computed(() => {
  const set = new Set(filasDiarias.value.map((f) => f.municipio).filter(Boolean))
  return [...set].sort((a, b) => a.localeCompare(b, 'es'))
})

const filasVisibles = computed(() => {
  const todos = filasDiarias.value
  const lista = municipiosDisponibles.value
  if (!lista.length) return todos
  const sel = lista.includes(municipioSel.value) ? municipioSel.value : lista[0]
  return todos.filter((f) => f.municipio === sel)
})

const kpi = computed(() => {
  const f = filasVisibles.value
  const tmax = f.map((x) => x.tempMax).filter((n): n is number => n != null)
  const tmin = f.map((x) => x.tempMin).filter((n): n is number => n != null)
  const pr = f.map((x) => x.precip).filter((n): n is number => n != null)
  return {
    max: tmax.length ? Math.max(...tmax) : null,
    min: tmin.length ? Math.min(...tmin) : null,
    lluvia: f.filter((x) => x.precip != null && x.precip > 0).length,
    acum: pr.length ? pr.reduce((a, b) => a + b, 0) : null
  }
})

/* ─── Formateo defensivo (toda columna con fallback —) ─── */
function grados(n: number | null) { return n == null ? '—' : `${Number(n.toFixed(1))} °C` }
function milimetros(n: number | null) { return n == null ? '—' : `${Number(n.toFixed(1))} mm` }
function viento(n: number | null) { return n == null ? '—' : `${Number(n.toFixed(1))} km/h` }
function hora(v: any) {
  if (!v) return '—'
  const s = String(v)
  const m = s.match(/T(\d{2}:\d{2})/)
  if (m) return m[1]
  if (/^\d{2}:\d{2}$/.test(s)) return s
  try {
    const d = new Date(s)
    if (!Number.isNaN(d.getTime())) return d.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
  } catch { /* formato no reconocido */ }
  return s
}
function fechaLegible(v: any) {
  if (!v) return '—'
  const s = String(v)
  try {
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T12:00:00` : s)
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
    }
  } catch { /* formato no reconocido */ }
  return s
}
function etiquetaDia(v: any) {
  if (!v) return '—'
  const s = String(v)
  const m = s.match(/^\d{4}-(\d{2})-(\d{2})/)
  if (m) return `${m[2]}/${m[1]}`
  try {
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T12:00:00` : s)
    if (!Number.isNaN(d.getTime())) return d.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit' })
  } catch { /* formato no reconocido */ }
  return s.length > 10 ? s.slice(0, 10) : s
}

/* ─── Gráfica (§1.8) ─── */
const chartEl = ref<HTMLElement | null>(null)

function opcionDigital() {
  const f = filasVisibles.value
  return {
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    grid: { left: 52, right: 56, top: 26, bottom: 60 },
    xAxis: { type: 'category', data: f.map((x) => etiquetaDia(x.fecha)), axisLabel: { fontSize: 11 } },
    yAxis: [
      { type: 'value', name: '°C', splitLine: { lineStyle: { color: '#EEF2F0' } } },
      { type: 'value', name: 'mm', minInterval: 1, splitLine: { show: false } }
    ],
    series: [
      {
        name: 'Temp. máxima (°C)', type: 'line', smooth: true, showSymbol: true, symbolSize: 6,
        data: f.map((x) => x.tempMax), itemStyle: { color: '#DC2626' }, lineStyle: { width: 2 }
      },
      {
        name: 'Temp. mínima (°C)', type: 'line', smooth: true, showSymbol: true, symbolSize: 6,
        data: f.map((x) => x.tempMin), itemStyle: { color: '#2563EB' }, lineStyle: { width: 2 }
      },
      {
        name: 'Precipitación (mm)', type: 'bar', yAxisIndex: 1, barMaxWidth: 24,
        data: f.map((x) => x.precip), itemStyle: { color: '#38BDF8', borderRadius: [4, 4, 0, 0] }
      }
    ]
  }
}
const chartDigital = useChartEcharts(chartEl, opcionDigital)

/* SinbChartTools captura `props.filas` una sola vez al montar, así que el
   array debe ser el MISMO objeto y mutarse in-place para que el CSV siempre
   exporte las filas visibles. */
const CABECERA_CSV = ['Fecha', 'Temp. máx (°C)', 'Temp. mín (°C)', 'Precipitación (mm)', 'Viento (km/h)', 'Descripción']
const filasCsv = ref<any[][]>([CABECERA_CSV])

watch(
  filasVisibles,
  (f) => {
    filasCsv.value.splice(
      0,
      filasCsv.value.length,
      CABECERA_CSV,
      ...f.map((x) => [
        fechaLegible(x.fecha),
        x.tempMax ?? '—',
        x.tempMin ?? '—',
        x.precip ?? '—',
        x.viento ?? '—',
        x.descripcion || '—'
      ])
    )
  },
  { immediate: true }
)

watch(filasVisibles, () => chartDigital.updateOption())

/* ─── Carga de la tabla principal ─── */
const LIMITE_PAGINA = 500
const TIMEOUT_LARGO = 60000 /* la API a veces tarda >30 s (default de axios) */

/** Hasta 3 intentos con espera creciente (la API devuelve 502/timeout puntual). */
async function reintenta<T>(fn: () => Promise<T>, intentos = 3): Promise<T> {
  let ultimo: any = null
  for (let i = 0; i < intentos; i++) {
    try { return await fn() } catch (e) {
      ultimo = e
      if (i < intentos - 1) await new Promise((r) => setTimeout(r, 600 * (i + 1)))
    }
  }
  throw ultimo
}

/**
 * Recorre las páginas hasta agotar `total`: la primera en serie (para conocer
 * el total) y el resto EN PARALELO → 2 idas y vueltas en vez de 5.
 */
async function traerTodo(base: Record<string, any>, maxPaginas = 6) {
  const cfg = { timeout: TIMEOUT_LARGO }
  const primero = await reintenta(() =>
    listarDigitales({ ...base, skip: 0, limit: LIMITE_PAGINA }, cfg)
  )
  const totalApi = primero.total ?? primero.items.length
  const acc = [...primero.items]
  const paginas = Math.min(maxPaginas, Math.ceil(totalApi / LIMITE_PAGINA) || 1)
  const resto: Promise<void>[] = []
  for (let p = 1; p < paginas; p++) {
    resto.push(
      reintenta(() => listarDigitales({ ...base, skip: p * LIMITE_PAGINA, limit: LIMITE_PAGINA }, cfg))
        .then((r) => { acc.push(...r.items) })
    )
  }
  await Promise.all(resto)
  return { items: acc, total: totalApi }
}

async function recargar() {
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = { ...geoParams.value }
  if (desde.value) params.fecha_desde = desde.value
  if (hasta.value) params.fecha_hasta = hasta.value
  try {
    const res = await traerTodo(params)
    items.value = res.items
    total.value = res.total
    const ms = municipiosDisponibles.value
    if (!ms.includes(municipioSel.value)) municipioSel.value = ms[0] ?? ''
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
  } finally {
    cargando.value = false
  }
}

/* ─── Mapa nacional: SIEMPRE todos los municipios y los 16 días del
       pronóstico, sin filtros geo y con vista nacional para todos los
       roles (el backend no restringe los GET). Endpoint nuevo /mapa:
       1 sola llamada → 343 municipios × 16 días = 5.488 registros. ─── */
const cargandoMapa = ref(false)
const errorMapa = ref('')
const filasNac = ref<any[]>([])

/* Reintento automático si la API está caída (502/reinicio): 2 intentos más
   con 10 s de espera, manteniendo la pastilla "Cargando datos" en pantalla. */
let reintentosMapa = 0

async function cargarMapaNacional() {
  cargandoMapa.value = true
  errorMapa.value = ''
  try {
    const res = await reintenta(() => consultarMapaDigital({ todosLosDias: true, timeout: TIMEOUT_LARGO }))
    filasNac.value = res.items
    reintentosMapa = 0
    cargandoMapa.value = false
  } catch (e) {
    if (reintentosMapa < 2) {
      reintentosMapa++
      setTimeout(() => { void cargarMapaNacional() }, 10000)
      return /* la pastilla de carga sigue visible */
    }
    filasNac.value = []
    errorMapa.value = mensajeError(e)
    cargandoMapa.value = false
  }
}

const filasMapa = computed(() =>
  filasNac.value.map((f) => ({
    id_municipio: num(f, CLAVES.idMunicipio),
    fecha: str(f, CLAVES.fecha),
    tempMax: num(f, CLAVES.tempMax),
    tempMin: num(f, CLAVES.tempMin),
    precip: num(f, CLAVES.precip),
    prob: num(f, CLAVES.prob),
    humedad: num(f, CLAVES.humedad),
    humedadMin: num(f, CLAVES.humedadMin),
    viento: num(f, CLAVES.viento),
    vientoDir: num(f, CLAVES.vientoDir),
    radiacion: num(f, CLAVES.radiacion),
    uv: num(f, CLAVES.uv),
    eto: num(f, CLAVES.eto),
    sunrise: str(f, CLAVES.sunrise),
    sunset: str(f, CLAVES.sunset),
    municipio: str(f, CLAVES.municipio),
    departamento: str(f, CLAVES.departamento),
    provincia: str(f, CLAVES.provincia)
  }))
)

/* El buscador de municipios y los botones de encuadre viven SOBRE el mapa
   (fila del Menú, dentro de SinbMapaDigitales). */

function onGeoChange(params: Record<string, any>) {
  geoParams.value = params
  recargar()
}

/** Botón “Actualizar” de la cabecera: recarga lo que esté activo. */
function actualizar() {
  if (mostrarPronostico.value) recargar()
  cargarMapaNacional()
}

/* ─── Consulta directa por coordenadas ─── */
const coordValidas = computed(() => {
  const la = Number(lat.value)
  const lo = Number(lon.value)
  return lat.value !== '' && lon.value !== '' && Number.isFinite(la) && Number.isFinite(lo) &&
    la >= -90 && la <= 90 && lo >= -180 && lo <= 180
})

/** Convierte `hourly`/`daily`/`data` (objeto de series o array) en filas planas. */
function aplanar(resp: any): any[] {
  if (!resp) return []
  if (Array.isArray(resp)) return resp
  if (typeof resp !== 'object') return []
  const candidato = resp.hourly ?? resp.daily ?? resp.data ?? resp.resultados ?? resp.datos ?? null
  if (Array.isArray(candidato)) return candidato
  if (candidato && typeof candidato === 'object') return zipear(candidato)
  const conSeries = Object.keys(resp).filter((k) => Array.isArray(resp[k]))
  if (conSeries.length) return zipear(resp)
  return [resp]
}
function zipear(obj: Record<string, any>): any[] {
  const claves = Object.keys(obj).filter((k) => Array.isArray(obj[k]))
  if (!claves.length) return [obj]
  const n = Math.max(...claves.map((k) => obj[k].length), 0)
  const filas: any[] = []
  for (let i = 0; i < n; i++) {
    const f: Record<string, any> = {}
    for (const k of claves) f[k] = obj[k][i]
    filas.push(f)
  }
  return filas
}

const colsCoord = computed(() => {
  const prioridad = ['time', 'date', 'fecha', 'interval', 'datetime']
  const set: string[] = []
  for (const f of filasCoord.value) {
    for (const k of Object.keys(f ?? {})) if (!set.includes(k)) set.push(k)
  }
  return set
    .sort((a, b) => {
      const ia = prioridad.indexOf(a)
      const ib = prioridad.indexOf(b)
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
    })
    .slice(0, 10)
})

const ETIQUETAS: Record<string, string> = {
  time: 'Fecha y hora', date: 'Fecha', fecha: 'Fecha', datetime: 'Fecha y hora', interval: 'Intervalo',
  temperature_2m: 'Temperatura (°C)', temperature_2m_apparent: 'Sensación (°C)',
  precipitation: 'Precipitación (mm)', rain: 'Lluvia (mm)', snowfall: 'Nieve (cm)',
  wind_speed_10m: 'Viento (km/h)', wind_direction_10m: 'Dirección viento (°)',
  relative_humidity_2m: 'Humedad (%)', cloud_cover: 'Nubosidad (%)',
  weather_code: 'Código WMO', is_day: 'Día (1) / Noche (0)',
  sunrise: 'Amanecer', sunset: 'Atardecer'
}
function etiquetaCol(c: string): string {
  if (ETIQUETAS[c]) return ETIQUETAS[c]
  return c.replace(/_/g, ' ').replace(/^\w/, (m) => m.toUpperCase())
}
function valorCelda(v: any): string {
  if (v == null || v === '') return '—'
  if (Array.isArray(v)) return v.length ? valorCelda(v[0]) : '—'
  if (typeof v === 'object') { try { return JSON.stringify(v) } catch { return '—' } }
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)))
  const s = String(v)
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 16).replace('T', ' ')
  return s
}

async function consultar() {
  if (!coordValidas.value) return
  consultando.value = true
  errorCoord.value = ''
  try {
    const resp = await consultarHourly(Number(lat.value), Number(lon.value), 72)
    const filas = aplanar(resp)
    filasCoord.value = filas.slice(0, 24)
    if (!filas.length) errorCoord.value = 'La consulta no devolvió datos para esas coordenadas.'
  } catch (e) {
    filasCoord.value = []
    errorCoord.value = mensajeError(e)
  } finally {
    consultando.value = false
  }
}

onMounted(() => {
  auth.asegurarCargado()
  if (mostrarPronostico.value) recargar()
  cargarMapaNacional()
  nextTick(() => chartDigital.updateOption())
})
</script>

<style scoped>
.celda-trunca { display: block; max-width: 240px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.coord-fila { display: flex; gap: 14px; align-items: flex-start; flex-wrap: wrap; margin-top: 6px; }
.coord-campo { min-width: 180px; flex: 0 1 220px; }
.coord-campo .input { width: 100%; }
.coord-label { display: block; font-size: 13.5px; font-weight: 700; color: var(--gray-700, #374151); margin-bottom: 6px; }
.coord-fila .btn { margin-top: 24px; }
.req { color: #dc2626; font-weight: 800; }
.hint { font-size: 12px; color: var(--gray-400, #9ca3af); margin: 6px 0 0; line-height: 1.5; }
</style>
