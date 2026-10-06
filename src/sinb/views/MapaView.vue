<template>
  <div class="sinb-mapa">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Mapa general</h1>
        <p class="sinb-page-sub">Capas GeoJSON del territorio: comunidades, municipios, manzanos y pronósticos — alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargandoCapas" class="sinb-badge sinb-badge-outline">Cargando capas…</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="cargandoCapas" @click="recargarCapas">Actualizar</button>
      </div>
    </div>

    <!-- Filtros geográficos (decisión 28): aplican a las capas que aceptan geo -->
    <SinbFiltrosGeo @cambio="onGeoChange" />

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo iniciar el mapa</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="iniciarMapa">Reintentar</button>
    </div>

    <div v-if="capasConError.length" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">Alguna capa no pudo cargarse</p>
      <p class="empty-state-text">{{ resumenErrores }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="reintentarCapas">Reintentar</button>
    </div>

    <div class="sinb-map-container">
      <div ref="mapEl" class="sinb-map"></div>
      <div class="sinb-map-panel">
        <button
          v-for="l in capas"
          :key="l.key"
          type="button"
          class="sinb-layer-toggle"
          :class="{ active: l.on }"
          :title="l.msg || l.label"
          @click="toggleCapa(l)"
        >
          <span class="sinb-layer-dot" :style="{ background: l.color }"></span>
          <span class="sinb-layer-nombre">{{ l.label }}</span>
          <span v-if="l.estado === 'cargando'" class="mapa-estado">…</span>
          <span v-else-if="l.estado === 'error'" class="mapa-estado mapa-estado-error">!</span>
          <span v-else class="filtro-count">{{ l.estado === 'ok' ? l.cuenta : '—' }}</span>
        </button>
        <span v-if="cargandoCapas" class="mapa-estado">Cargando capas…</span>
        <button type="button" class="btn btn-ghost btn-sm" @click="limpiarCapas">Limpiar capas</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import SinbFiltrosGeo from '../components/filtros/SinbFiltrosGeo.vue'
import { comunidadesGeoJson, municipiosGeoJson, manzanosGeoJson, pronosticosGeoJson } from '../api/mapas'
import { mensajeError } from '../api/env'
import { useSinbAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'

/* ═══ C7 — Mapa general SIN-B: 4 capas GeoJSON con Leaflet (mismo approach
   que PanelView) + panel de leyenda con conteo, error y "Limpiar capas".
   Filtros geográficos por rol; carga inicial: Comunidades + Pronósticos. ═══ */

type EstadoCapa = 'pendiente' | 'cargando' | 'ok' | 'error'
interface Capa {
  key: string
  label: string
  color: string
  on: boolean
  cuenta: number
  estado: EstadoCapa
  cargada: boolean
  msg: string
  token: number
}

const auth = useSinbAuthStore()

const capas = ref<Capa[]>([
  { key: 'comunidades', label: 'Comunidades', color: '#2ECC71', on: true, cuenta: 0, estado: 'pendiente', cargada: false, msg: '', token: 0 },
  { key: 'municipios', label: 'Municipios', color: '#15803D', on: false, cuenta: 0, estado: 'pendiente', cargada: false, msg: '', token: 0 },
  { key: 'manzanos', label: 'Manzanos', color: '#F59E0B', on: false, cuenta: 0, estado: 'pendiente', cargada: false, msg: '', token: 0 },
  { key: 'pronosticos', label: 'Pronósticos', color: '#EF4444', on: true, cuenta: 0, estado: 'pendiente', cargada: false, msg: '', token: 0 }
])

const error = ref('')
const geoParams = ref<Record<string, any>>({})

const cargandoCapas = computed(() => capas.value.some((c) => c.estado === 'cargando'))
const capasConError = computed(() => capas.value.filter((c) => c.estado === 'error'))
const resumenErrores = computed(() =>
  capasConError.value.map((c) => `${c.label}: ${c.msg || 'sin detalle'}`).join(' · ')
)
const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

/* ─── Leaflet (import dinámico, igual que PanelView) ─── */
const mapEl = ref<HTMLElement | null>(null)
let map: any = null
let leaflet: any = null
const groups: Record<string, any> = {}
let mapaListo = false
let encajeHecho = false

async function iniciarMapa() {
  error.value = ''
  if (!mapEl.value) await nextTick()
  if (!mapEl.value) return
  if (mapaListo) {
    map?.invalidateSize()
    return
  }
  try {
    const L: any = await import('leaflet')
    await import('leaflet/dist/leaflet.css')
    leaflet = L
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
    mapaListo = true
    setTimeout(() => map?.invalidateSize(), 250)
    for (const c of capas.value.filter((c) => c.on)) await cargarCapa(c)
  } catch (e) {
    try { map?.remove() } catch { /* limpieza de un mapa a medias */ }
    map = null
    mapaListo = false
    error.value = mensajeError(e)
  }
}

/** Params por capa (cada endpoint acepta un subconjunto distinto de geo). */
async function fetchCapa(key: string): Promise<any> {
  const g = geoParams.value
  if (key === 'comunidades') return comunidadesGeoJson({ id_departamento: g.id_departamento, id_municipio: g.id_municipio })
  if (key === 'municipios') return municipiosGeoJson({ id_departamento: g.id_departamento })
  if (key === 'manzanos') return manzanosGeoJson({ id_municipio: g.id_municipio })
  if (key === 'pronosticos') return pronosticosGeoJson({ id_departamento: g.id_departamento })
  return null
}

function esc(v: any): string {
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Popup defensivo: título + lista clave/valor de las properties. */
function popupHtml(p: any): string {
  const props = p && typeof p === 'object' && !Array.isArray(p) ? p : {}
  const titulo =
    props.nombre ?? props.name ?? props.titulo ?? props.denominacion ??
    props.codigo_comunidad ?? props.id ?? ''
  const filas = Object.entries(props)
    .filter(([, v]) => v !== null && v !== undefined && v !== '' && typeof v !== 'object')
    .slice(0, 14)
    .map(([k, v]) =>
      `<tr><td style="padding:2px 10px 2px 0;color:#6B7280;vertical-align:top;white-space:nowrap">${esc(k)}</td>` +
      `<td style="padding:2px 0;font-weight:600;color:#111827;word-break:break-word">${esc(v)}</td></tr>`
    )
    .join('')
  const cuerpo = filas
    ? `<table style="border-collapse:collapse;width:100%">${filas}</table>`
    : '<div style="color:#6B7280">Sin atributos para mostrar</div>'
  return (
    '<div style="font:12.5px/1.45 system-ui,-apple-system,sans-serif;min-width:170px;max-width:270px">' +
    (titulo ? `<div style="font-weight:800;font-size:13px;color:#14532D;margin-bottom:4px">${esc(titulo)}</div>` : '') +
    cuerpo +
    '</div>'
  )
}

async function cargarCapa(l: Capa) {
  if (!map || !leaflet || l.cargada || l.estado === 'cargando') return
  l.estado = 'cargando'
  l.msg = ''
  const token = ++l.token // invalida cargas en vuelo si se reinicia/recarga
  try {
    let data: any = await fetchCapa(l.key)
    if (l.token !== token) return
    // El backend puede devolver el FeatureCollection solo o dentro de un array.
    if (Array.isArray(data)) data = data.find((x: any) => x && Array.isArray(x.features)) ?? data[0]
    if (!data || !Array.isArray(data.features)) {
      throw new Error('La capa no devolvió geometrías válidas')
    }
    const L = leaflet
    const layer = L.geoJSON(data, {
      style: () => ({ color: l.color, weight: 1.5, fillColor: l.color, fillOpacity: 0.18 }),
      pointToLayer: (_feat: any, latlng: any) =>
        L.circleMarker(latlng, { radius: 6, color: l.color, fillColor: l.color, fillOpacity: 0.85, weight: 1.5 }),
      onEachFeature: (feat: any, lyr: any) => {
        const html = popupHtml(feat?.properties)
        if (html) lyr.bindPopup(html)
      }
    })
    groups[l.key]?.addLayer(layer)
    l.cuenta = data.features.length
    l.estado = 'ok'
    l.cargada = true
    if (l.key === 'comunidades' && l.cuenta && !encajeHecho) {
      encajeHecho = true
      try { map.fitBounds(layer.getBounds(), { padding: [20, 20] }) } catch { /* bounds no disponibles */ }
    }
  } catch (e) {
    if (l.token !== token) return
    l.estado = 'error'
    l.msg = mensajeError(e)
    l.cargada = false // permite reintentar
    l.cuenta = 0
  }
}

async function toggleCapa(l: Capa) {
  l.on = !l.on
  if (!mapaListo) return
  if (l.on) {
    await cargarCapa(l)
    groups[l.key]?.addTo(map)
  } else {
    if (l.estado === 'error') {
      l.estado = 'pendiente'
      l.msg = ''
    }
    groups[l.key]?.removeFrom(map)
  }
}

function reiniciarCapas() {
  for (const c of capas.value) {
    c.token++
    c.cuenta = 0
    c.estado = 'pendiente'
    c.cargada = false
    c.msg = ''
    groups[c.key]?.clearLayers()
  }
  encajeHecho = false
}

async function recargarCapas() {
  if (!mapaListo) {
    await iniciarMapa()
    return
  }
  reiniciarCapas()
  for (const c of capas.value.filter((c) => c.on)) await cargarCapa(c)
}

function limpiarCapas() {
  for (const c of capas.value) c.on = false
  if (mapaListo) {
    for (const c of capas.value) groups[c.key]?.clearLayers()
  }
  reiniciarCapas()
}

async function reintentarCapas() {
  const fallidas = [...capasConError.value]
  for (const c of fallidas) {
    c.on = true
    c.estado = 'pendiente'
    await cargarCapa(c)
  }
}

function onGeoChange(params: Record<string, any>) {
  geoParams.value = params
  if (mapaListo) recargarCapas()
}

onMounted(async () => {
  auth.asegurarCargado()
  await nextTick()
  await iniciarMapa()
})
</script>

<style scoped>
.sinb-map { height: 560px; min-height: 460px; }
.sinb-layer-nombre { flex: 1; min-width: 0; }
.mapa-estado { font-size: 11px; font-weight: 600; color: var(--gray-400); padding: 0 4px; }
.mapa-estado-error { color: var(--riesgo-alto, #F97316); font-weight: 800; }
</style>
