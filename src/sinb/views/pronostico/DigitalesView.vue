<template>
  <div class="sinb-digitales">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Pronósticos digitales</h1>
        <p class="sinb-page-sub">Predicción automática — 16 días para los 343 municipios de Bolivia · Seleccione un municipio para abrir su detalle y, dentro del modal, averiguar la información de cada comunidad</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando || cargandoMapa" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="cargando || cargandoMapa" @click="actualizar">Actualizar</button>
      </div>
    </div>

    <!-- Pestañas Mapa | Tabla de datos (la selección viaja en ?tab=) -->
    <div class="sinb-tabs">
      <button
        v-for="t in TABS"
        :key="t"
        type="button"
        class="sinb-tab"
        :class="{ active: tab === t }"
        @click="cambiarTab(t)"
      >{{ t }}</button>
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

    <!-- ═══ PESTAÑA: MAPA ═══ -->
    <section v-show="tab === 'Mapa'">
      <!-- Mapa nacional: coropleta (degradé) por municipio — sin marcadores -->
      <div class="sinb-chart-card" style="margin-top:18px">
        <div class="sinb-chart-head">
          <span class="sinb-chart-title">Mapa nacional — pronóstico de 16 días</span>
        </div>
        <SinbMapaDigitales :filas="filasMapa" :cargando="cargandoMapa"
          :error="errorMapa" @reintentar="cargarMapaNacional" />
      </div>
    </section>

    <!-- ═══ PESTAÑA: TABLA DE DATOS ═══ -->
    <section v-show="tab === 'Tabla de datos'">
      <!-- Mismo filtro geo que el resto de rutas (catálogos shared):
           departamento → provincia → municipio. La tabla SIEMPRE lista
           MUNICIPIOS: depto → sus municipios; provincia → los de esa
           provincia; municipio → ese. Sin comunidad (/mapa es municipal). -->
      <SinbFiltrosGeo
        :mostrar-comunidad="false"
        style="margin-top:18px"
        @cambio="onGeoChange"
        @limpiar="onLimpiar"
      >
        <template #extra>
          <div class="filtro-group">
            <label>Variable</label>
            <select class="input" v-model="varSel">
              <option v-for="v in VARIABLES" :key="v.key" :value="v.key">{{ v.label }} ({{ v.unit }})</option>
            </select>
          </div>
        </template>
      </SinbFiltrosGeo>

      <div class="toolbar" style="margin-top:14px">
        <span class="result-count">
          {{ matrizFilas.length }} municipio{{ matrizFilas.length === 1 ? '' : 's' }}
          · {{ fechasTabla.length }} días · {{ variableActiva.label }} ({{ variableActiva.unit }})
        </span>
        <span class="result-count" style="color:var(--gray-400)">Fondo por rangos fijos · letra blanca o negra según el color</span>
      </div>

      <div v-if="errorMapa" class="empty-state" style="margin-top:14px">
        <p class="empty-state-title">No se pudieron cargar los datos de la tabla</p>
        <p class="empty-state-text">{{ errorMapa }}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargarMapaNacional">Reintentar</button>
      </div>

      <!-- Scroll horizontal: la columna Municipio y las geo quedan fijas (sticky) -->
      <div v-else class="sinb-table-wrap" style="margin-top:6px">
        <table class="sinb-table dig-matriz">
          <thead>
            <tr>
              <th class="c-dep">Departamento</th>
              <th class="c-prov">Provincia</th>
              <th class="c-mun">Municipio</th>
              <th v-for="f in fechasTabla" :key="f" class="c-fecha">{{ fechaCortaTabla(f) }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="cargandoMapa">
              <td :colspan="3 + fechasTabla.length" style="text-align:center;color:var(--gray-400);padding:28px">
                Cargando datos…
              </td>
            </tr>
            <template v-else-if="!filasPagina.length">
              <tr>
                <td :colspan="3 + fechasTabla.length" style="text-align:center;color:var(--gray-400);padding:28px">
                  No hay municipios para los filtros seleccionados.
                </td>
              </tr>
            </template>
            <tr v-for="(fila, i) in filasPagina" :key="fila.id + '-' + i">
              <td v-if="fila.depSpan" :rowspan="fila.depSpan" class="c-dep">{{ fila.dep }}</td>
              <td v-if="fila.provSpan" :rowspan="fila.provSpan" class="c-prov">{{ fila.prov }}</td>
              <td class="c-mun">{{ fila.mun }}</td>
              <td
                v-for="f in fechasTabla"
                :key="f"
                class="c-fecha"
                :style="{ background: fila.celdas[f].bg, color: fila.celdas[f].fg }"
              >{{ fila.celdas[f].txt }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="toolbar" style="margin-top:14px;border:0;padding:0;background:transparent">
        <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
        <div style="display:flex;gap:6px">
          <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargandoMapa" @click="pagina--">← Anterior</button>
          <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargandoMapa" @click="pagina++">Siguiente →</button>
        </div>
      </div>
    </section>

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
import { useRoute, useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbChartTools from '../../components/common/SinbChartTools.vue'
import SinbMapaDigitales from '../../components/mapa/SinbMapaDigitales.vue'
import { useChartEcharts } from '../../../composables/useChartEcharts'
import { listarDigitales, consultarMapaDigital, consultarHourly } from '../../api/pronosticos'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getMunicipiosGeoJson } from '../../../utils/geojsonCache'
import { VARIABLES, SIN_DATO, colorDe, textoSobre } from '../../utils/varsDigitales'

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

/* ─── Pestañas Mapa | Tabla de datos (la selección viaja en ?tab=) ─── */
const TABS = ['Mapa', 'Tabla de datos'] as const
type Tab = typeof TABS[number]
const route = useRoute()
const router = useRouter()
const tab = ref<Tab>('Mapa')
function cambiarTab(t: Tab) {
  tab.value = t
  void router.replace({ query: { ...route.query, tab: t === 'Tabla de datos' ? 'tabla' : 'mapa' } })
}

/* ─── Tabla matriz: variable pintada + paginado de 25 (municipios agrupados
       por departamento → provincia; filtros geo en cliente como los demás) ─── */
const varSel = ref('tempMax')
const variableActiva = computed(() => VARIABLES.find((v) => v.key === varSel.value) ?? VARIABLES[0])
const TAM = 25
const pagina = ref(0)
/** id_municipio → { dep, prov } (fallback de filtro) + id → nombre de
    departamento/provincia: /mapa no trae esos nombres, el GeoJSON sí. */
const munGeo = ref<Map<number, { dep: number | null; prov: number | null }>>(new Map())
const depPorId = ref<Map<number, string>>(new Map())
const provPorId = ref<Map<number, string>>(new Map())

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
   /mapa (modo mapa) → los mismos SIN sunrise/sunset/fuente y SIN nombres de
   depto/prov (solo trae municipio_nombre), más id_departamento, id_provincia,
   latitud, longitud → los nombres de depto/prov se resuelven desde el GeoJSON.
   Numéricos llegan como strings. */
const CLAVES = {
  fecha: ['fecha', 'date', 'time', 'fecha_dia', 'dia'],
  idMunicipio: ['id_municipio', 'id_mun', 'municipio_id'],
  idDepartamento: ['id_departamento'],
  idProvincia: ['id_provincia'],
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
  /* La sección /diario (filtros/KPIs/gráfica/tabla clásica) está DESACTIVADA:
     el filtro geo de la pestaña Tabla no debe disparar esta llamada. */
  if (!mostrarPronostico.value) return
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
    id_departamento: num(f, CLAVES.idDepartamento),
    id_provincia: num(f, CLAVES.idProvincia),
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

/* ─── Tabla matriz: 1 municipio = 1 fila · fechas = columnas · SIEMPRE
       municipios agrupados por departamento → provincia → alfabético. ─── */
const fechasTabla = computed(() => {
  const s = new Set(filasMapa.value.map((f) => f.fecha).filter(Boolean))
  return [...s].sort()
})

const matrizFilas = computed(() => {
  const g = geoParams.value
  const idDep = g.id_departamento != null && g.id_departamento !== '' ? Number(g.id_departamento) : null
  const idProv = g.id_provincia != null && g.id_provincia !== '' ? Number(g.id_provincia) : null
  const idMun = g.id_municipio != null && g.id_municipio !== '' ? Number(g.id_municipio) : null
  const porMun = new Map<number, { id: number; dep: string; prov: string; mun: string; porFecha: Map<string, any> }>()
  for (const f of filasMapa.value) {
    const id = Number(f.id_municipio)
    if (!Number.isFinite(id)) continue
    if (idMun != null && id !== idMun) continue
    const mg = munGeo.value.get(id)
    const rDep = f.id_departamento ?? mg?.dep ?? null
    const rProv = f.id_provincia ?? mg?.prov ?? null
    if (idDep != null && rDep !== idDep) continue
    if (idProv != null && rProv !== idProv) continue
    let e = porMun.get(id)
    if (!e) {
      e = {
        id,
        dep: f.departamento || (rDep != null ? depPorId.value.get(rDep) || '—' : '—'),
        prov: f.provincia || (rProv != null ? provPorId.value.get(rProv) || '—' : '—'),
        mun: f.municipio || '—',
        porFecha: new Map()
      }
      porMun.set(id, e)
    }
    if (f.fecha) e.porFecha.set(String(f.fecha), f)
  }
  return [...porMun.values()].sort((a, b) =>
    a.dep.localeCompare(b.dep, 'es') ||
    a.prov.localeCompare(b.prov, 'es') ||
    a.mun.localeCompare(b.mun, 'es')
  )
})

const paginas = computed(() => Math.max(1, Math.ceil(matrizFilas.value.length / TAM)))

/** Página actual con rowspan calculados (departamento/provincia agrupados)
    y las celdas de color ya resueltas para la variable activa. */
const filasPagina = computed(() => {
  const base = matrizFilas.value.slice(pagina.value * TAM, pagina.value * TAM + TAM)
  const va = variableActiva.value
  return base.map((f, i) => {
    const ant = i > 0 ? base[i - 1] : null
    const nuevoDep = !ant || ant.dep !== f.dep
    const nuevoProv = !ant || ant.dep !== f.dep || ant.prov !== f.prov
    let depSpan = 1
    if (nuevoDep) while (i + depSpan < base.length && base[i + depSpan].dep === f.dep) depSpan++
    let provSpan = 1
    if (nuevoProv) {
      while (
        i + provSpan < base.length &&
        base[i + provSpan].dep === f.dep &&
        base[i + provSpan].prov === f.prov
      ) provSpan++
    }
    const celdas: Record<string, { bg: string; fg: string; txt: string }> = {}
    for (const fecha of fechasTabla.value) {
      const raw = f.porFecha.get(fecha)?.[va.key]
      const n = Number(raw)
      if (raw == null || raw === '' || !Number.isFinite(n)) {
        celdas[fecha] = { bg: SIN_DATO, fg: '#9CA3AF', txt: '—' }
      } else {
        const bg = colorDe(n, va)
        celdas[fecha] = { bg, fg: textoSobre(bg), txt: n.toFixed(va.dec) }
      }
    }
    return { ...f, depSpan: nuevoDep ? depSpan : 0, provSpan: nuevoProv ? provSpan : 0, celdas }
  })
})

watch(geoParams, () => { pagina.value = 0 })
watch(varSel, () => { pagina.value = 0 })
watch(paginas, (p) => { if (pagina.value > p - 1) pagina.value = Math.max(0, p - 1) })

const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
function fechaCortaTabla(v: any) {
  const m = String(v ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return String(v ?? '').slice(0, 10)
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return `${DIAS_SEMANA[d.getDay()]}. ${m[3]}/${m[2]}`
}

/** GeoJSON compartido: municipio → ids dep/prov (fallback de filtro) y
    id → nombre de departamento/provincia (para las columnas de la tabla). */
async function cargarMunGeo() {
  if (munGeo.value.size) return
  try {
    const g = await getMunicipiosGeoJson()
    const m = new Map<number, { dep: number | null; prov: number | null }>()
    const deps = new Map<number, string>()
    const provs = new Map<number, string>()
    for (const f of (g?.features ?? [])) {
      const id = Number(f?.properties?.id)
      if (!Number.isFinite(id)) continue
      m.set(id, {
        dep: f?.properties?.departamento?.id != null ? Number(f.properties.departamento.id) : null,
        prov: f?.properties?.provincia?.id != null ? Number(f.properties.provincia.id) : null
      })
      const d = f?.properties?.departamento
      if (d?.id != null && d.nombre) deps.set(Number(d.id), String(d.nombre))
      const p = f?.properties?.provincia
      if (p?.id != null && p.nombre) provs.set(Number(p.id), String(p.nombre))
    }
    munGeo.value = m
    depPorId.value = deps
    provPorId.value = provs
  } catch { /* sin GeoJSON: los filtros depto/prov no podrán aplicarse */ }
}

/* El buscador de municipios y los botones de encuadre viven SOBRE el mapa
   (fila del Menú, dentro de SinbMapaDigitales). */

function onGeoChange(params: Record<string, any>) {
  geoParams.value = params
  recargar()
}

/** "Limpiar" de SinbFiltrosGeo (sección Tabla): resetea los filtros geo. */
function onLimpiar() {
  geoParams.value = {}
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
  if (route.query.tab === 'tabla') tab.value = 'Tabla de datos'
  if (mostrarPronostico.value) recargar()
  cargarMapaNacional()
  void cargarMunGeo()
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

/* ─── Tabla matriz: columnas Departamento/Provincia/Municipio fijas (sticky)
       mientras la tabla hace scroll horizontal entre las fechas. ─── */
.dig-matriz { width: max-content; min-width: 100%; }
.dig-matriz td, .dig-matriz th { white-space: nowrap; }
.dig-matriz thead th { position: sticky; top: 0; z-index: 2; }
.dig-matriz .c-dep {
  position: sticky; left: 0;
  width: 150px; min-width: 150px; max-width: 150px;
  background: var(--white, #fff); z-index: 1;
  overflow: hidden; text-overflow: ellipsis;
}
.dig-matriz .c-prov {
  position: sticky; left: 150px;
  width: 140px; min-width: 140px; max-width: 140px;
  background: var(--white, #fff); z-index: 1;
  overflow: hidden; text-overflow: ellipsis;
}
.dig-matriz .c-mun {
  position: sticky; left: 290px;
  width: 170px; min-width: 170px; max-width: 170px;
  background: var(--white, #fff); z-index: 1;
  border-right: 1px solid var(--gray-200, #E5E7EB);
  overflow: hidden; text-overflow: ellipsis;
}
.dig-matriz thead .c-dep, .dig-matriz thead .c-prov, .dig-matriz thead .c-mun {
  z-index: 4; background: var(--gray-50, #F9FAFB);
}
.dig-matriz td { padding: 6px 8px; font-size: 12.5px; text-align: center; font-weight: 700; }
.dig-matriz td.c-dep, .dig-matriz td.c-prov, .dig-matriz td.c-mun {
  text-align: left; padding-left: 14px; padding-right: 10px;
  color: var(--gray-700, #374151);
}
.dig-matriz td.c-mun { font-weight: 600; color: var(--gray-600, #4B5563); }
.dig-matriz .c-fecha { min-width: 78px; }
.dig-matriz tbody tr:hover td.c-dep,
.dig-matriz tbody tr:hover td.c-prov,
.dig-matriz tbody tr:hover td.c-mun { background: var(--sinb-50, #EEF2FF); }
</style>
