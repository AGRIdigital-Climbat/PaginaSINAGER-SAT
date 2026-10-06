<template>
  <div class="sinb-mapa-bio">
    <div class="sinb-page-header">
      <div>
        <p class="sinb-kicker">Bioindicadores · SIN-B</p>
        <h1 class="sinb-page-title">Mapa de bioindicadores</h1>
        <p class="sinb-page-sub">Evidencias con coordenadas y contexto territorial de comunidades y municipios — alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="cargando" @click="recargar">Actualizar</button>
        <router-link to="/sinb/bioindicadores/galeria" class="btn btn-ghost btn-sm">Ver galería</router-link>
      </div>
    </div>

    <SinbFiltrosGeo @cambio="onGeoChange">
      <template #extra>
        <div class="filtro-group">
          <label>Grupo biocultural</label>
          <select class="input" v-model="grupoSel" @change="pagina = 0; recargar()">
            <option value="">Todos</option>
            <option v-for="g in grupos" :key="g.id ?? g.nombre" :value="g.id">{{ g.nombre }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Bioindicador</label>
          <select class="input" v-model="indicadorSel" @change="pagina = 0; recargar()">
            <option value="">Todos</option>
            <option v-for="i in indicadores" :key="i.id ?? i.codigo" :value="i.id">{{ nombreIndicador(i) }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Coordenadas</label>
          <select class="input" v-model="conGpsSel" @change="pagina = 0; recargar()">
            <option value="">Todas</option>
            <option value="si">Solo con GPS</option>
          </select>
        </div>
      </template>
    </SinbFiltrosGeo>

    <div class="sinb-kpi-grid">
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>
        <div><div class="sinb-kpi-value">{{ total }}</div><div class="sinb-kpi-label">Evidencias disponibles</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg></div>
        <div><div class="sinb-kpi-value">{{ conGps }}</div><div class="sinb-kpi-label">Con coordenadas GPS</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg></div>
        <div><div class="sinb-kpi-value">{{ featuresComunidades }}</div><div class="sinb-kpi-label">Comunidades en el mapa</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg></div>
        <div><div class="sinb-kpi-value">{{ featuresMunicipios }}</div><div class="sinb-kpi-label">Municipios en el mapa</div></div>
      </div>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar el mapa de bioindicadores</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <div class="bio-layout">
      <!-- ═══ Mapa ═══ -->
      <div class="bio-mapa sinb-map-container">
        <div ref="mapEl" class="sinb-map"></div>

        <div class="sinb-map-panel">
          <button
            v-for="c in capas"
            :key="c.key"
            type="button"
            class="sinb-layer-toggle"
            :class="{ active: c.on }"
            @click="toggleCapa(c)"
          >
            <span class="sinb-layer-dot" :style="{ background: c.color }"></span>
            {{ c.label }}
          </button>
        </div>

        <!-- Leyenda -->
        <div class="bio-leyenda">
          <span class="bio-leyenda-titulo">Leyenda</span>
          <span v-for="c in capas" :key="c.key" class="bio-leyenda-item">
            <span class="bio-leyenda-dot" :style="{ background: c.color, opacity: c.on ? 1 : 0.35 }"></span>
            {{ c.label }} <strong>{{ c.conteo }}</strong>
          </span>
        </div>

        <div v-if="cargando" class="bio-cargando">Cargando mapa…</div>
      </div>

      <!-- ═══ Lista lateral ═══ -->
      <aside class="bio-side">
        <div class="bio-side-head">
          <span class="bio-side-titulo">Evidencias</span>
          <span class="sinb-badge sinb-badge-outline">{{ conGps }}/{{ items.length }} con GPS</span>
        </div>

        <p v-if="!conGeo && items.length" class="bio-nota">
          Las evidencias de esta selección no traen coordenadas GPS: el mapa muestra el contexto territorial
          (comunidades y municipios) para ubicarlas. Ninguna posición se estima.
        </p>

        <ul v-if="items.length" class="bio-lista">
          <li
            v-for="e in items"
            :key="clave(e)"
            class="bio-item"
            :class="{ activa: seleccionada === clave(e) }"
            @click="resaltar(e)"
          >
            <div class="bio-item-top">
              <strong>{{ indicadorTitulo(e) }}</strong>
              <span class="sinb-badge" :class="coords(e) ? 'sinb-badge-verde' : 'sinb-badge-sindato'">
                {{ coords(e) ? 'Con GPS' : 'Sin GPS' }}
              </span>
            </div>
            <span class="bio-item-lugar">{{ comunidad(e) }}<template v-if="municipio(e) !== '—'"> · {{ municipio(e) }}</template></span>
            <span class="bio-item-fecha">{{ fecha(e) }} · {{ grupo(e) }}</span>
          </li>
        </ul>

        <div v-else-if="!cargando && !error" class="bio-vacio">
          <p class="empty-state-title">Sin evidencias</p>
          <p class="empty-state-text">No hay evidencias de bioindicadores para los filtros seleccionados.</p>
          <button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px" @click="limpiarTodo">Limpiar filtros</button>
        </div>

        <div class="bio-paginacion">
          <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
          <div class="bio-paginacion-btns">
            <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargando" @click="pagina--; recargar()">←</button>
            <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargando" @click="pagina++; recargar()">→</button>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import { listarEvidencias } from '../../api/galeria'
import { listarCatalogo } from '../../api/catalogos'
import { comunidadesGeoJson, municipiosGeoJson } from '../../api/mapas'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo } from '../../utils/roles'

/* ═══ C11 — Mapa de bioindicadores (Leaflet, mismo approach que PanelView).
   • Marcadores SOLO si las filas de /sinb/galeria/evidencias traen lat/lon
     (no se inventa ninguna coordenada).
   • Sin GPS → capas de contexto /sinb/mapa/{comunidades,municipios}/geojson
     + lista lateral de evidencias.
   • Popup con detalle + enlace a la ficha; leyenda, contadores y estados. ═══ */

const TAM = 100

const router = useRouter()
const auth = useSinbAuthStore()

const cargando = ref(false)
const error = ref('')
const items = ref<any[]>([])
const total = ref(0)
const pagina = ref(0)

const grupoSel = ref('')
const indicadorSel = ref('')
const conGpsSel = ref('')
const grupos = ref<any[]>([])
const indicadores = ref<any[]>([])
const geoParams = ref<Record<string, any>>({})

const seleccionada = ref('')
const featuresComunidades = ref(0)
const featuresMunicipios = ref(0)

const capas = ref([
  { key: 'evidencias', label: 'Evidencias con GPS', color: '#15803D', on: true, conteo: 0 },
  { key: 'comunidades', label: 'Comunidades', color: '#2ECC71', on: true, conteo: 0 },
  { key: 'municipios', label: 'Municipios', color: '#14532D', on: true, conteo: 0 }
])

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})
const paginas = computed(() => Math.max(1, Math.ceil(total.value / TAM)))

const conGps = computed(() => items.value.filter((e) => coords(e) != null).length)
const conGeo = computed(() => conGps.value > 0)

/* ─── Accesos defensivos a la fila ─── */
function t(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

function nombreDe(obj: any): string {
  if (obj == null || obj === '') return ''
  if (typeof obj === 'string') return obj
  if (typeof obj !== 'object') return String(obj)
  for (const k of ['nombre', 'nombre_comun', 'nombre_cientifico', 'name', 'codigo', 'descripcion']) {
    const v = obj[k]
    if (v != null && v !== '') return String(v)
  }
  return ''
}

function nombreIndicador(d: any): string { return nombreDe(d) || 'Sin indicador' }

function clave(e: any) { return String(e?.id_evidencia ?? e?.id ?? e?.id_evidencia_archivo ?? Math.random()) }

function indicadorTitulo(e: any): string {
  const n = e?.indicador_natural ?? e?.indicador
  return nombreDe(n) || t(e?.nombre_indicador ?? e?.indicador_nombre, 'Sin indicador')
}

function idIndicador(e: any): string {
  const n = e?.indicador_natural
  const id = e?.id_indicador_natural
    ?? (n && typeof n === 'object' ? (n.id ?? n.id_indicador_natural ?? n.id_indicador) : null)
    ?? (e?.indicador && typeof e.indicador === 'object' ? e.indicador.id : null)
    ?? (typeof e?.indicador === 'string' ? e.indicador : null)
  return id != null && id !== '' ? String(id) : ''
}

function grupo(e: any): string {
  const n = e?.indicador_natural
  const g = (n && typeof n === 'object' ? (n.grupo ?? n.grupo_biocultural) : null)
    ?? e?.grupo ?? e?.grupo_biocultural
  return nombreDe(g) || t(e?.nombre_grupo, 'Sin grupo')
}

function comunidad(e: any): string {
  const obs = e?.observacion_registro ?? e?.observacion
  return nombreDe(obs && typeof obs === 'object' ? (obs.comunidad ?? obs.nombre_comunidad) : null)
    || t(e?.nombre_comunidad ?? e?.comunidad ?? e?.codigo_comunidad)
}

function municipio(e: any): string {
  const obs = e?.observacion_registro ?? e?.observacion
  return nombreDe(obs && typeof obs === 'object' ? (obs.municipio ?? obs.nombre_municipio) : null)
    || t(e?.nombre_municipio ?? e?.municipio)
}

function fecha(e: any): string {
  const obs = e?.observacion_registro ?? e?.observacion
  const v = e?.fecha_subida ?? e?.fecha_carga ?? e?.fecha ?? e?.created_at ?? e?.fecha_registro
    ?? (obs && typeof obs === 'object' ? (obs.fecha_inicio ?? obs.fecha_registro) : null)
  if (!v) return '—'
  try { return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return String(v) }
}

/* ─── Coordenadas: SOLO si vienen en la fila (nunca se estiman) ─── */
const PARES: [string, string][] = [
  ['lat', 'lon'], ['lat', 'lng'], ['latitud', 'longitud'], ['latitude', 'longitude'],
  ['gps_lat', 'gps_lon'], ['lat_gps', 'lon_gps'], ['latitud_gps', 'longitud_gps'],
  ['coordenada_lat', 'coordenada_lon'], ['y', 'x']
]

function num(v: any): number | null {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function buscarCoords(src: any): [number, number] | null {
  if (!src || typeof src !== 'object') return null
  for (const [ka, kb] of PARES) {
    const a = num(src[ka])
    const b = num(src[kb])
    if (a != null && b != null && Math.abs(a) <= 90 && Math.abs(b) <= 180) return [a, b]
  }
  return null
}

function coords(e: any): [number, number] | null {
  for (const src of [e, e?.metadata, e?.datos_gps, e?.gps, e?.ubicacion, e?.observacion, e?.observacion_registro]) {
    const c = buscarCoords(src)
    if (c) return c
  }
  return null
}

function esc(v: any): string {
  return String(v ?? '').replace(/[&<>"']/g, (m) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[m] || m)
}

function popupHtml(e: any): string {
  const id = idIndicador(e)
  const enlace = id
    ? `<br><button type="button" class="bio-popup-link" data-ind="${esc(id)}">Ver ficha del indicador →</button>`
    : ''
  return `<div class="bio-popup">
    <strong>${esc(indicadorTitulo(e))}</strong><br>
    ${esc(comunidad(e))} · ${esc(municipio(e))}<br>
    ${esc(grupo(e))} · ${esc(fecha(e))}${enlace}
  </div>`
}

/* ─── Leaflet (carga perezosa, igual que PanelView) ─── */
const mapEl = ref<HTMLElement | null>(null)
let map: any = null
let L: any = null
let mapaListo = false
const groups: Record<string, any> = {}
const capaData: Record<string, any> = {}
let marcadores: any[] = []
let clickHandler: ((ev: Event) => void) | null = null

async function initMapa() {
  if (!mapEl.value) return
  if (mapaListo) {
    map?.invalidateSize()
    return
  }
  try {
    L = await import('leaflet')
    await import('leaflet/dist/leaflet.css')
    await nextTick()
    if (!mapEl.value) return
    map = L.map(mapEl.value, {
      center: [-17.7833, -63.1821],
      zoom: 6,
      zoomControl: true,
      attributionControl: false
    })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true }).addTo(map)
    for (const c of capas.value) groups[c.key] = L.layerGroup().addTo(map)

    // Enlace a la ficha desde el popup (delegación de clics).
    clickHandler = (ev: Event) => {
      const el = (ev.target as HTMLElement)?.closest?.('[data-ind]') as HTMLElement | null
      const ind = el?.getAttribute('data-ind')
      if (ind) router.push(`/sinb/bioindicadores/indicador/${encodeURIComponent(ind)}`)
    }
    mapEl.value.addEventListener('click', clickHandler)

    mapaListo = true
    await pintarCapas()
    setTimeout(() => map?.invalidateSize(), 250)
  } catch (e) {
    error.value = mensajeError(e)
  }
}

async function cargarContexto(key: 'comunidades' | 'municipios') {
  if (capaData[key]) return
  const g = { ...geoParams.value }
  try {
    let data: any = key === 'comunidades'
      ? await comunidadesGeoJson({ id_departamento: g.id_departamento, id_municipio: g.id_municipio })
      : await municipiosGeoJson({ id_departamento: g.id_departamento })
    if (Array.isArray(data)) data = data.find((x: any) => x && Array.isArray(x.features)) ?? data[0]
    if (!data || !Array.isArray(data.features)) return
    capaData[key] = data
    if (key === 'comunidades') featuresComunidades.value = data.features.length
    else featuresMunicipios.value = data.features.length
    const capa = capas.value.find((c) => c.key === key)
    if (capa) capa.conteo = data.features.length
  } catch {
    capaData[key] = null // permite reintentar
  }
}

function pintarGeoJson(key: 'comunidades' | 'municipios') {
  const data = capaData[key]
  const capa = capas.value.find((c) => c.key === key)
  if (!map || !L || !data || !capa || !capa.on) return
  const color = capa.color
  const layer = L.geoJSON(data, {
    style: () => ({ color, weight: 1.5, fillColor: color, fillOpacity: 0.14 }),
    pointToLayer: (_f: any, latlng: any) => L.circleMarker(latlng, { radius: 5, color, fillColor: color, fillOpacity: 0.8, weight: 1.5 }),
    onEachFeature: (_f: any, lyr: any) => {
      const p = _f?.properties ?? {}
      const nombre = p.nombre ?? p.name ?? p.id ?? ''
      if (nombre) lyr.bindPopup(esc(nombre))
    }
  }).addTo(groups[key])
  groups[key].addLayer(layer)
}

function pintarEvidencias() {
  if (!map || !L) return
  const capa = capas.value.find((c) => c.key === 'evidencias')
  marcadores = []
  groups.evidencias.clearLayers()
  if (!capa?.on) return
  const color = capa.color
  let n = 0
  for (const e of items.value) {
    const c = coords(e)
    if (!c) continue
    const m = L.circleMarker([c[0], c[1]], {
      radius: 7, color, fillColor: color, fillOpacity: 0.9, weight: 2
    }).bindPopup(popupHtml(e))
    m.on('click', () => { seleccionada.value = clave(e) })
    groups.evidencias.addLayer(m)
    marcadores.push({ id: clave(e), marker: m, coords: c })
    n++
  }
  if (capa) capa.conteo = n
}

async function pintarCapas() {
  if (!map) return
  const cGeo = capas.value.find((c) => c.key === 'comunidades')
  const cMun = capas.value.find((c) => c.key === 'municipios')
  if (cGeo?.on) await cargarContexto('comunidades')
  if (cMun?.on) await cargarContexto('municipios')
  for (const c of capas.value) groups[c.key]?.clearLayers()
  if (cGeo?.on) pintarGeoJson('comunidades')
  if (cMun?.on) pintarGeoJson('municipios')
  pintarEvidencias()
}

async function toggleCapa(c: { key: string; on: boolean }) {
  c.on = !c.on
  if (!map) return
  if (c.on && (c.key === 'comunidades' || c.key === 'municipios')) {
    await cargarContexto(c.key)
  }
  groups[c.key]?.clearLayers()
  if (c.on) {
    if (c.key === 'comunidades' || c.key === 'municipios') pintarGeoJson(c.key)
    if (c.key === 'evidencias') pintarEvidencias()
    groups[c.key]?.addTo(map)
  } else {
    groups[c.key]?.removeFrom(map)
  }
}

/* ─── Datos ─── */
async function recargar() {
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = {
    ...geoParams.value,
    skip: pagina.value * TAM,
    limit: TAM
  }
  if (grupoSel.value) params.id_grupo = grupoSel.value
  if (indicadorSel.value) params.id_indicador_natural = indicadorSel.value
  if (conGpsSel.value === 'si') params.con_gps = true
  try {
    const res = await listarEvidencias(params)
    items.value = res.items
    total.value = res.total
    seleccionada.value = ''
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
    total.value = 0
  } finally {
    cargando.value = false
    if (mapaListo) await pintarCapas()
  }
}

function resaltar(e: any) {
  seleccionada.value = clave(e)
  const c = coords(e)
  if (!c || !map) return
  map.flyTo([c[0], c[1]], Math.max(map.getZoom(), 12), { duration: 0.6 })
  const found = marcadores.find((m) => m.id === seleccionada.value)
  if (found) setTimeout(() => found.marker.openPopup(), 350)
}

function onGeoChange(p: Record<string, any>) {
  const g: Record<string, any> = {}
  if (p?.id_departamento != null) g.id_departamento = p.id_departamento
  if (p?.id_municipio != null) g.id_municipio = p.id_municipio
  if (p?.codigo_comunidad != null && p.codigo_comunidad !== '') g.codigo_comunidad = p.codigo_comunidad
  geoParams.value = g
  Object.keys(capaData).forEach((k) => { delete capaData[k] })
  featuresComunidades.value = 0
  featuresMunicipios.value = 0
  pagina.value = 0
  recargar()
}

function limpiarTodo() {
  grupoSel.value = ''
  indicadorSel.value = ''
  conGpsSel.value = ''
  pagina.value = 0
  recargar()
}

onMounted(async () => {
  auth.asegurarCargado()
  const q = router.currentRoute.value.query.indicador
  if (q != null && q !== '') indicadorSel.value = String(q)

  await initMapa()
  recargar()
  const rs = await Promise.allSettled([
    listarCatalogo('/sinb/grupo'),
    listarCatalogo('/sinb/indicador-natural')
  ])
  grupos.value = rs[0].status === 'fulfilled' ? rs[0].value : []
  indicadores.value = rs[1].status === 'fulfilled' ? rs[1].value : []
})

onBeforeUnmount(() => {
  if (mapEl.value && clickHandler) mapEl.value.removeEventListener('click', clickHandler)
  if (map) {
    try { map.remove() } catch { /* mapa ya destruido */ }
    map = null
    mapaListo = false
  }
})
</script>

<style scoped>
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }

.bio-layout { display: grid; grid-template-columns: 1.6fr 1fr; gap: 16px; align-items: start; }
.bio-mapa { position: relative; }
.bio-mapa .sinb-map { border-radius: var(--radius-lg, 16px); border: 1px solid var(--gray-200, #e5e7eb); overflow: hidden; }

.bio-leyenda {
  position: absolute; left: 12px; bottom: 12px; z-index: 500;
  background: rgba(255, 255, 255, .95); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 10px; padding: 8px 12px; display: flex; flex-direction: column; gap: 4px;
  box-shadow: 0 2px 8px rgba(9, 13, 20, .12); font-size: 11.5px; color: var(--gray-600, #4b5563);
}
.bio-leyenda-titulo { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; color: var(--gray-400, #9ca3af); }
.bio-leyenda-item { display: flex; align-items: center; gap: 6px; }
.bio-leyenda-item strong { color: var(--gray-800, #1f2937); }
.bio-leyenda-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }

.bio-cargando {
  position: absolute; inset: 0; z-index: 600; display: flex; align-items: center; justify-content: center;
  background: rgba(249, 250, 251, .75); border-radius: var(--radius-lg, 16px);
  font-size: 13px; font-weight: 700; color: var(--gray-500, #6b7280);
}

.bio-side {
  background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: var(--radius-lg, 16px); padding: 14px 16px; display: flex; flex-direction: column; gap: 10px;
  max-height: 72vh; overflow: hidden;
}
.bio-side-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.bio-side-titulo { font-size: 14px; font-weight: 800; color: var(--gray-900, #111827); }
.bio-nota {
  margin: 0; font-size: 12px; line-height: 1.55; color: #92400e; background: #FEF3C7;
  border: 1px solid #FDE68A; border-radius: 8px; padding: 8px 10px;
}

.bio-lista { list-style: none; margin: 0; padding: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; flex: 1; }
.bio-item {
  border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 9px 11px;
  cursor: pointer; display: flex; flex-direction: column; gap: 3px; transition: border-color .15s, background .15s;
}
.bio-item:hover { border-color: var(--sinb, #2ecc71); background: var(--sinb-50, #f0fdf4); }
.bio-item.activa { border-color: var(--sinb-accent, #15803d); background: var(--sinb-50, #f0fdf4); }
.bio-item-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.bio-item-top strong { font-size: 13px; color: var(--gray-900, #111827); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bio-item-lugar { font-size: 12px; color: var(--gray-600, #4b5563); }
.bio-item-fecha { font-size: 11.5px; color: var(--gray-400, #9ca3af); }

.bio-vacio { text-align: center; padding: 24px 6px; }

.bio-paginacion { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-top: 1px solid var(--gray-100, #f3f4f6); padding-top: 10px; }
.bio-paginacion-btns { display: flex; gap: 6px; }

:deep(.bio-popup) { font-size: 12.5px; line-height: 1.55; min-width: 170px; }
:deep(.bio-popup-link) {
  margin-top: 6px; border: none; background: transparent; padding: 0;
  color: var(--sinb-accent, #15803d); font-weight: 800; font-size: 12.5px; cursor: pointer; font-family: inherit;
}
:deep(.sinb-map-panel) { top: 12px; left: auto; right: 12px; bottom: auto; }

@media (max-width: 980px) {
  .bio-layout { grid-template-columns: 1fr; }
  .bio-side { max-height: none; }
}
</style>
