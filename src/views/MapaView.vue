<template>
  <div class="mapa-page rea-theme">
    <div class="mapa-wrapper">
      <!-- Controles superiores -->
      <div class="map-top-controls">
        <div class="map-layer-selector">
          <button :class="['layer-btn', mapLayer === 'street' ? 'active' : '']" @click="setMapLayer('street')" title="Vista calle">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 6v8c0 1.1.9 2 2 2h18a2 2 0 002-2V6a2 2 0 00-2-2H3a2 2 0 00-2 2z"/><path d="M8 22V10"/><path d="M8 14l3.5-2 3.5 2"/><path d="M16 22V10"/><path d="M3 6l9-4 9 4"/><path d="M12 2v8"/></svg>
          </button>
          <button :class="['layer-btn', mapLayer === 'satellite' ? 'active' : '']" @click="setMapLayer('satellite')" title="Vista satélite">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 7l4 4L9 19l-4-4z"/><path d="M7 7l10 10"/><circle cx="15" cy="5" r="3"/><path d="M22 2l-5 5"/><path d="M2 22l5-5"/></svg>
          </button>
        </div>
        <button class="map-refresh-btn" @click="updateMarkersOnly" title="Actualizar marcadores" :disabled="refreshing">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" :class="{ 'spin': refreshing }"><path d="M21 12a9 9 0 00-9-9 9.75 9.75 0 00-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 009 9 9.75 9.75 0 006.74-2.74L21 16"/><path d="M16 21h5v-5"/></svg>
        </button>
      </div>

      <!-- Leyenda -->
      <div class="map-legend">
        <button class="legend-toggle" @click="legendOpen = !legendOpen">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" :style="{transform: legendOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s'}"><polyline points="6 9 12 15 18 9"/></svg>
          <span>Leyenda de secciones</span>
        </button>
        <div v-show="legendOpen" class="legend-content">
          <div v-for="item in leyendaItems" :key="item.label" class="legend-item">
            <div class="legend-icon" :style="{background: item.color}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path v-if="item.label === 'Salud'" d="M12 2v20M2 12h20"/>
                <path v-else-if="item.label === 'Vías y puentes'" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                <path v-else-if="item.label === 'Infraestructura pública'" d="M3 21h18M5 21V7l8-4 8 4v14M8 21V11l4-2 4 2v10"/>
                <path v-else-if="item.label === 'Educación'" d="M22 10v6M10 13a4 4 0 00-8 0v6h8M16 10h6v9h-6"/>
                <path v-else-if="item.label === 'Viviendas'" d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
                <path v-else-if="item.label === 'Agricultura'" d="M12 22c4.97 0 9-4.03 9-9-4.03 0-9 4.03-9 9-4.97 0-9-4.03-9-9 4.03 0 9-4.03 9-9z"/>
                <path v-else-if="item.label === 'Pecuario'" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path v-else d="M12 2L2 7l10 5 10-5-10-5z"/>
              </svg>
            </div>
            <span>{{ item.label }}</span>
          </div>
        </div>
      </div>

      <!-- Mapa - SIEMPRE renderizado -->
      <div ref="mapContainer" class="leaflet-map"></div>

      <!-- Estado vacío sobre el mapa -->
      <div v-if="mapReady && mapMarkersFiltrados.length === 0" class="empty-state-map">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
        <p class="empty-state-title">Sin coordenadas</p>
        <p class="empty-state-text">No hay reportes con coordenadas GPS para mostrar</p>
      </div>

      <!-- Galeria inferior del mapa -->
      <div v-if="fotoStripItems.length > 0" class="map-foto-strip">
        <div class="foto-strip-scroll">
          <div
            v-for="item in fotoStripItems"
            :key="item.key"
            class="foto-strip-thumb"
            @click="flyToMarker(item)"
          >
            <img v-if="item.url" :src="item.url" :alt="item.comunidad" @error="(e: any) => e.target.style.display='none'" />
            <div v-else class="foto-strip-placeholder">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            </div>
            <span class="foto-strip-label">{{ item.comunidad }}</span>
          </div>
        </div>
      </div>

      <!-- Filtro por fecha -->
      <div v-if="fechasConReportes.length > 0" class="map-date-filter">
        <button
          v-for="fecha in fechasConReportes"
          :key="fecha.key"
          :class="['date-chip', fechaSeleccionada === fecha.key ? 'active' : '']"
          @click="fechaSeleccionada = fecha.key"
        >
          <span class="chip-date">{{ fecha.label }}</span>
          <span class="chip-count">{{ fecha.count }}</span>
        </button>
      </div>

      <!-- Overlay de carga inicial -->
      <div v-if="mapLoading" class="map-loading-overlay">
        <div class="loading-spinner" style="width:28px;height:28px"></div>
        <span>Cargando mapa...</span>
      </div>
    </div>

    <!-- Visor fullscreen de fotos -->
    <Teleport to="body">
      <div v-if="fullscreenFoto" class="foto-fullscreen" @click.self="closeFullscreen" @keydown.esc="closeFullscreen" tabindex="0" ref="fullscreenEl">
        <div class="foto-fullscreen-badge foto-fullscreen-badge-tl">
          {{ fullscreenFoto.comunidad }} · {{ fullscreenFoto.seccion }}
        </div>
        <button class="foto-fullscreen-close" @click="closeFullscreen">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
        <div class="foto-fullscreen-container"
          @wheel.prevent="onZoomWheel"
          @mousedown="onPanStart"
          @touchstart.passive="onTouchStart"
          @touchmove.prevent="onTouchMove"
          @touchend="onTouchEnd"
        >
          <img
            :src="fullscreenFoto.url"
            :style="{ transform: `translate(${panX}px, ${panY}px) scale(${zoom})`, transition: isPanning ? 'none' : 'transform 0.2s ease' }"
            draggable="false"
            @error="(e: any) => e.target.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 1 1%22><rect fill=%22%23333%22 width=%221%22 height=%221%22/></svg>'"
          />
        </div>
        <div class="foto-fullscreen-badge foto-fullscreen-badge-bc">
          {{ fullscreenFoto.lat?.toFixed(6) }}, {{ fullscreenFoto.lon?.toFixed(6) }}
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { catalogosService } from '../api/catalogos'

const router = useRouter()
const reportes = useReportesStore()
const auth = useAuthStore()

const mapContainer = ref<HTMLDivElement | null>(null)
const mapLoading = ref(false)
const mapReady = ref(false)
const mapLayer = ref<'street' | 'satellite'>('satellite')
const fechaSeleccionada = ref<string | null>(null)
const legendOpen = ref(false)
const refreshing = ref(false)
const fullscreenEl = ref<HTMLDivElement | null>(null)

let mapInstance: any = null
let clusterGroup: any = null
let streetLayer: any = null
let satelliteLayer: any = null
let leafletLib: any = null

const fotoCache = new Map<string, string>()

const leyendaItems = [
  { label: 'Salud', color: '#ef4444' },
  { label: 'Vías y puentes', color: '#3b82f6' },
  { label: 'Infraestructura pública', color: '#f97316' },
  { label: 'Educación', color: '#8b5cf6' },
  { label: 'Viviendas', color: '#22c55e' },
  { label: 'Agricultura', color: '#eab308' },
  { label: 'Pecuario', color: '#ec4899' },
  { label: 'Infraestructura productiva', color: '#64748b' }
]

const mapMarkers = computed(() => reportes.mapMarkers)

const fechasConReportes = computed(() => {
  const mapasPorFecha = new Map<string, { count: number; label: string }>()
  mapMarkers.value.forEach(r => {
    const fecha = r.fecha_evento || ''
    if (!fecha) return
    const key = fecha
    const label = new Date(fecha).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
    const existing = mapasPorFecha.get(key) || { count: 0, label }
    mapasPorFecha.set(key, { ...existing, count: existing.count + 1 })
  })
  return Array.from(mapasPorFecha.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, data]) => ({ key, ...data }))
})

const mapMarkersFiltrados = computed(() => {
  if (!fechaSeleccionada.value) return mapMarkers.value
  return mapMarkers.value.filter(r => (r.fecha_evento || '') === fechaSeleccionada.value)
})

const fotoStripItems = computed(() => {
  const items: Array<{ key: string; url: string; lat: number; lon: number; comunidad: string; seccion: string }> = []
  const seen = new Set<string>()
  mapMarkersFiltrados.value.forEach(m => {
    const fotos = m.fotos || []
    if (fotos.length > 0) {
      fotos.forEach((f: any) => {
        const ruta = f.ruta || ''
        if (!ruta) return
        const url = fotoCache.get(ruta) || ''
        const key = `${m.id_edan_localidad}|${ruta}`
        if (!seen.has(key)) {
          seen.add(key)
          items.push({ key, url, lat: m.lat, lon: m.lon, comunidad: m.comunidad || '', seccion: m.seccion || '' })
        }
      })
    } else if (m.fotografia) {
      const url = fotoCache.get(m.fotografia) || ''
      const key = `${m.id_edan_localidad}|${m.fotografia}`
      if (!seen.has(key)) {
        seen.add(key)
        items.push({ key, url, lat: m.lat, lon: m.lon, comunidad: m.comunidad || '', seccion: m.seccion || '' })
      }
    }
  })
  return items
})

const fullscreenFoto = ref<{ url: string; comunidad: string; seccion: string; lat: number; lon: number } | null>(null)
const zoom = ref(1)
const panX = ref(0)
const panY = ref(0)
const isPanning = ref(false)
let panStartX = 0
let panStartY = 0
let panStartPanX = 0
let panStartPanY = 0
let lastTouchDist = 0

onMounted(async () => {
  mapLoading.value = true
  try {
    await reportes.loadReportes()
    await prefetchFotos()
    if (fechasConReportes.value.length > 0) {
      fechaSeleccionada.value = fechasConReportes.value[fechasConReportes.value.length - 1].key
    }
    await nextTick()
    await initMap()
  } catch (e) {
    console.error('[MapaView] Error en onMounted:', e)
  } finally {
    mapLoading.value = false
  }
})

onBeforeUnmount(() => {
  if (mapInstance) {
    mapInstance.remove()
    mapInstance = null
  }
  fotoCache.forEach(url => { if (url.startsWith('blob:')) URL.revokeObjectURL(url) })
  fotoCache.clear()
  window.removeEventListener('keydown', onEscKey)
})

watch(fechaSeleccionada, async () => {
  if (mapInstance && clusterGroup) {
    await rebuildMarkers()
    fitMapBounds()
  }
})

watch(mapLayer, (newLayer) => {
  if (!mapInstance) return
  if (newLayer === 'street' && streetLayer) {
    satelliteLayer?.remove()
    streetLayer.addTo(mapInstance)
  } else if (newLayer === 'satellite' && satelliteLayer) {
    streetLayer?.remove()
    satelliteLayer.addTo(mapInstance)
  }
})

function setMapLayer(layer: 'street' | 'satellite') {
  mapLayer.value = layer
}

async function prefetchFotos() {
  const rutas = new Set<string>()
  mapMarkers.value.forEach(m => {
    if (m.fotos && m.fotos.length > 0) {
      m.fotos.forEach((f: any) => { if (f.ruta) rutas.add(f.ruta) })
    }
    if (m.fotografia) rutas.add(m.fotografia)
  })

  const token = localStorage.getItem('rea_token')
  const fetchOne = async (ruta: string) => {
    if (fotoCache.has(ruta)) return
    try {
      if (ruta.startsWith('http')) {
        fotoCache.set(ruta, ruta)
        return
      }
      const url = `https://api.climbat.net/api/v1/upload/descargar/${encodeURIComponent(ruta)}`
      const resp = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      if (!resp.ok) throw new Error(`${resp.status}`)
      const blob = await resp.blob()
      const blobUrl = URL.createObjectURL(blob)
      fotoCache.set(ruta, blobUrl)
    } catch {
      fotoCache.set(ruta, '')
    }
  }

  await Promise.allSettled(Array.from(rutas).map(fetchOne))
}

function openFullscreen(url: string, comunidad: string, seccion: string, lat: number, lon: number) {
  zoom.value = 1
  panX.value = 0
  panY.value = 0
  fullscreenFoto.value = { url, comunidad, seccion, lat, lon }
  nextTick(() => {
    fullscreenEl.value?.focus()
    window.addEventListener('keydown', onEscKey)
  })
}

function closeFullscreen() {
  fullscreenFoto.value = null
  zoom.value = 1
  panX.value = 0
  panY.value = 0
  window.removeEventListener('keydown', onEscKey)
}

function onEscKey(e: KeyboardEvent) {
  if (e.key === 'Escape') closeFullscreen()
}

function onZoomWheel(e: WheelEvent) {
  const delta = e.deltaY > 0 ? -0.15 : 0.15
  zoom.value = Math.min(4, Math.max(0.5, zoom.value + delta))
  if (zoom.value <= 1) { panX.value = 0; panY.value = 0 }
}

function onPanStart(e: MouseEvent) {
  if (e.button !== 0) return
  isPanning.value = true
  panStartX = e.clientX
  panStartY = e.clientY
  panStartPanX = panX.value
  panStartPanY = panY.value
  const onMove = (ev: MouseEvent) => {
    panX.value = panStartPanX + (ev.clientX - panStartX)
    panY.value = panStartPanY + (ev.clientY - panStartY)
  }
  const onUp = () => {
    isPanning.value = false
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

function onTouchStart(e: TouchEvent) {
  if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX
    const dy = e.touches[0].clientY - e.touches[1].clientY
    lastTouchDist = Math.sqrt(dx * dx + dy * dy)
  } else if (e.touches.length === 1 && zoom.value > 1) {
    isPanning.value = true
    panStartX = e.touches[0].clientX
    panStartY = e.touches[0].clientY
    panStartPanX = panX.value
    panStartPanY = panY.value
  }
}

function onTouchMove(e: TouchEvent) {
  if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX
    const dy = e.touches[0].clientY - e.touches[1].clientY
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (lastTouchDist > 0) {
      const scale = dist / lastTouchDist
      zoom.value = Math.min(4, Math.max(0.5, zoom.value * scale))
    }
    lastTouchDist = dist
  } else if (isPanning.value && e.touches.length === 1) {
    panX.value = panStartPanX + (e.touches[0].clientX - panStartX)
    panY.value = panStartPanY + (e.touches[0].clientY - panStartY)
  }
}

function onTouchEnd() {
  lastTouchDist = 0
  isPanning.value = false
}

function flyToMarker(item: { lat: number; lon: number; key: string }) {
  if (!mapInstance) return
  mapInstance.setView([item.lat, item.lon], 15)
  const markerId = item.key.split('|')[0]
  if (clusterGroup) {
    clusterGroup.eachLayer((layer: any) => {
      if (layer._popup) {
        const popupContent = layer._popup._content || ''
        if (popupContent.includes(`data-id="${markerId}"`)) {
          layer.openPopup()
        }
      }
    })
  }
}

async function updateMarkersOnly() {
  if (!mapInstance || !clusterGroup) return
  refreshing.value = true
  try {
    await reportes.loadReportes()
    await prefetchFotos()
    await rebuildMarkers()
    fitMapBounds()
  } catch (e) {
    console.error('[MapaView] Error en updateMarkersOnly:', e)
  } finally {
    refreshing.value = false
  }
}

async function initMap() {
  if (!mapContainer.value) return
  if (mapInstance) { mapInstance.invalidateSize(); return }

  try {
    const L: any = await import('leaflet')
    await import('leaflet/dist/leaflet.css')
    leafletLib = L

    const mc = await import('leaflet.markercluster')
    const MarkerClusterGroup = mc.MarkerClusterGroup || (mc.default && mc.default.MarkerClusterGroup)
    await import('leaflet.markercluster/dist/MarkerCluster.css')
    await import('leaflet.markercluster/dist/MarkerCluster.Default.css')

    if (!MarkerClusterGroup) throw new Error('MarkerClusterGroup no disponible')

    L.MarkerClusterGroup = MarkerClusterGroup
    L.markerClusterGroup = (options: any) => new MarkerClusterGroup(options)

    await nextTick()
    if (!mapContainer.value) return

    const map = L.map(mapContainer.value, {
      center: [-17.7833, -63.1821],
      zoom: 6,
      zoomControl: true,
      attributionControl: false,
      fadeAnimation: true,
      zoomAnimation: true
    })

    streetLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      subdomains: ['a', 'b', 'c', 'd'], maxZoom: 19, crossOrigin: true
    })
    satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, crossOrigin: true
    })
    const labelsLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', {
      subdomains: ['a', 'b', 'c', 'd'], maxZoom: 19, pane: 'overlayPane', crossOrigin: true
    })

    satelliteLayer.addTo(map)
    labelsLayer.addTo(map)

    clusterGroup = L.markerClusterGroup({
      maxClusterRadius: 80, disableClusteringAtZoom: 15,
      showCoverageOnHover: false, spiderfyOnMaxZoom: true, removeOutsideVisibleBounds: true
    })
    clusterGroup.addTo(map)
    mapInstance = map

    addMarkers(L)
    await loadGeoJson(L, map)
    fitMapBounds()
    mapReady.value = true

    setTimeout(() => map.invalidateSize(), 300)
  } catch (e) {
    console.error('[MapaView] Error en initMap:', e)
  }
}

async function rebuildMarkers() {
  if (!mapInstance || !clusterGroup) return
  if (!leafletLib) leafletLib = await import('leaflet')
  clusterGroup.clearLayers()
  addMarkers(leafletLib)
}

function addMarkers(L: any) {
  if (!clusterGroup) return
  clusterGroup.clearLayers()

  mapMarkersFiltrados.value.forEach((m) => {
    const lat = Number(m.lat)
    const lon = Number(m.lon)
    if (isNaN(lat) || isNaN(lon)) return

    const sectionIcons: Record<string, string> = {
      'Salud': 'M12 2v20M2 12h20',
      'Vías y puentes': 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
      'Infraestructura pública': 'M3 21h18M5 21V7l8-4 8 4v14M8 21V11l4-2 4 2v10',
      'Educación': 'M22 10v6M10 13a4 4 0 00-8 0v6h8M16 10h6v9h-6',
      'Viviendas': 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z',
      'Agricultura': 'M12 22c4.97 0 9-4.03 9-9-4.03 0-9 4.03-9 9-4.97 0-9-4.03-9-9 4.03 0 9-4.03 9-9z',
      'Pecuario': 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
      'Infraestructura productiva': 'M12 2L2 7l10 5 10-5-10-5z'
    }
    const iconPath = sectionIcons[m.seccion] || 'M12 2L2 7l10 5 10-5-10-5z'

    const icon = L.divIcon({
      className: 'custom-marker',
      html: `<div style="width:32px;height:32px;border-radius:50%;background:${m.color};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPath}"/></svg>
      </div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    })

    const popupLines = Object.entries(m.datos || {}).map(([key, value]) => `
      <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:11px">
        <span style="color:#64748B;font-size:10px">${key}</span>
        <span style="color:#1e293b;font-weight:500">${value}</span>
      </div>`).join('')

    const getFotoUrl = (ruta: string) => {
      if (!ruta) return ''
      if (ruta.startsWith('http')) return ruta
      return fotoCache.get(ruta) || `https://api.climbat.net/api/v1/upload/descargar/${encodeURIComponent(ruta)}`
    }

    let fotosHtml = ''
    const fotos = m.fotos || []
    if (fotos.length > 0) {
      const thumbsHtml = fotos.map((f: any, i: number) => {
        const src = getFotoUrl(f.ruta)
        if (!src) return ''
        return `<div class="popup-foto-item" data-foto-src="${src}" data-comunidad="${m.comunidad || ''}" data-seccion="${m.seccion || ''}" data-lat="${m.lat}" data-lon="${m.lon}">
          <img src="${src}" alt="Foto ${i+1}" onerror="this.parentElement.style.display='none'" />
        </div>`
      }).join('')
      fotosHtml = `
        <div class="popup-fotos-section">
          <div class="popup-fotos-header">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span>Fotos (${fotos.length})</span>
          </div>
          <div class="popup-fotos-scroll">${thumbsHtml}</div>
        </div>`
    } else if (m.fotografia) {
      const src = getFotoUrl(m.fotografia)
      if (src) {
        fotosHtml = `
          <div class="popup-fotos-section">
            <div class="popup-fotos-header">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <span>Fotos (1)</span>
            </div>
            <div class="popup-fotos-scroll">
              <div class="popup-foto-item" data-foto-src="${src}" data-comunidad="${m.comunidad || ''}" data-seccion="${m.seccion || ''}" data-lat="${m.lat}" data-lon="${m.lon}">
                <img src="${src}" alt="Foto" onerror="this.parentElement.style.display='none'" />
              </div>
            </div>
          </div>`
      }
    }

    const popup = `
      <div class="map-popup-content" style="font-family:Inter,sans-serif;min-width:240px;max-width:280px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
          <div style="width:36px;height:36px;border-radius:8px;background:${m.color}18;display:flex;align-items:center;justify-content:center;flex-shrink:0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${m.color}" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
            </svg>
          </div>
          <div style="min-width:0">
            <div style="font-weight:700;font-size:14px;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m.comunidad || 'Sin comunidad'}</div>
            <div style="font-size:11px;color:#64748B">${m.seccion || 'Sin seccion'}</div>
          </div>
        </div>
        <div style="background:#F1F5F9;padding:8px;border-radius:6px;margin-bottom:10px;max-height:120px;overflow-y:auto">
          ${popupLines || '<div style="font-size:11px;color:#94A3B8">Sin datos</div>'}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
          <div style="background:#F8FAFC;padding:6px;border-radius:6px">
            <div style="font-size:9px;font-weight:700;color:#64748B;text-transform:uppercase">Evento</div>
            <div style="font-size:11px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m.tipo_evento_nombre || '-'}</div>
          </div>
          <div style="background:#F8FAFC;padding:6px;border-radius:6px">
            <div style="font-size:9px;font-weight:700;color:#64748B;text-transform:uppercase">Fecha</div>
            <div style="font-size:10px;color:#475569">${formatDate(m.fecha_evento || '')}</div>
          </div>
        </div>
        <div style="font-size:10px;color:#94A3B8;font-family:monospace;margin-bottom:10px;padding:6px;background:#F1F5F9;border-radius:6px">
          ${m.lat.toFixed(6)}, ${m.lon.toFixed(6)}
        </div>
        ${fotosHtml}
        <div style="display:flex;gap:6px;margin-top:10px">
          <a href="#" class="popup-link-report" data-id="${m.id_edan_localidad}" style="flex:1;padding:8px;border-radius:6px;background:${m.color};color:white;font-size:11px;font-weight:600;text-decoration:none;text-align:center">Ver reporte</a>
          <a href="${getMapUrlMarker(m)}" target="_blank" rel="noopener" style="padding:8px;border-radius:6px;border:1px solid #E2E8F0;color:#64748B;font-size:11px;font-weight:600;text-decoration:none">Mapa</a>
        </div>
      </div>`

    const marker = L.marker([lat, lon], { icon })
      .bindPopup(popup)
      .bindTooltip(m.comunidad || 'Sin comunidad', {
        direction: 'top', offset: [0, -14], opacity: 0.92, className: 'community-tooltip'
      })

    marker.on('popupopen', () => {
      setTimeout(() => {
        document.querySelectorAll('.popup-foto-item').forEach(el => {
          el.addEventListener('click', () => {
            const src = el.getAttribute('data-foto-src') || ''
            const c = el.getAttribute('data-comunidad') || ''
            const s = el.getAttribute('data-seccion') || ''
            const la = parseFloat(el.getAttribute('data-lat') || '0')
            const lo = parseFloat(el.getAttribute('data-lon') || '0')
            if (src) openFullscreen(src, c, s, la, lo)
          })
        })
        const reportEl = document.querySelector(`.popup-link-report[data-id="${m.id_edan_localidad}"]`) as HTMLAnchorElement | null
        if (reportEl) {
          reportEl.onclick = (e) => {
            e.preventDefault()
            e.stopPropagation()
            router.push(`/app/reportes/${m.id_edan_localidad}`)
            marker.closePopup()
          }
        }
      }, 50)
    })

    clusterGroup.addLayer(marker)
  })
}

function getMapUrlMarker(m: any) {
  return `https://www.google.com/maps?q=${m.lat},${m.lon}&z=15`
}

function fitMapBounds() {
  if (!mapInstance || mapMarkersFiltrados.value.length === 0) return
  const bounds = mapMarkersFiltrados.value
    .map(m => [Number(m.lat), Number(m.lon)])
    .filter(([lat, lon]) => !isNaN(lat) && !isNaN(lon))
  if (bounds.length === 0) return
  if (bounds.length === 1) {
    mapInstance.setView(bounds[0], 14)
  } else {
    mapInstance.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 })
  }
}

function formatDate(d: string) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

async function loadGeoJson(L: any, map: any) {
  try {
    const municipioId = auth.idMunicipio
    if (!municipioId) return
    const geoJson = await catalogosService.getMunicipioGeoJson(municipioId)
    if (!geoJson) return
    L.geoJSON(geoJson, {
      style: { color: '#EA580C', weight: 2.5, opacity: 0.8, fillColor: '#FFEDD5', fillOpacity: 0.15, interactive: false }
    }).addTo(map)
  } catch (e) {
    console.error('[MapaView] loadGeoJson: error', e)
  }
}
</script>

<style scoped>
.mapa-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.mapa-wrapper {
  position: relative;
  flex: 1;
  height: 100%;
  min-height: 400px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--gray-200);
  box-shadow: var(--shadow-md);
  background: var(--white);
}

.leaflet-map {
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 1;
}

:deep(.leaflet-container) {
  width: 100%;
  height: 100%;
}

.map-top-controls {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 8px;
  z-index: 1000;
}

.map-layer-selector {
  display: flex;
  gap: 4px;
  background: var(--white);
  border-radius: var(--radius);
  padding: 4px;
  border: 1px solid var(--gray-200);
  box-shadow: var(--shadow-md);
}

.map-refresh-btn {
  width: 44px;
  height: 44px;
  border-radius: var(--radius);
  background: var(--white);
  border: 1px solid var(--gray-200);
  box-shadow: var(--shadow-md);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gray-600);
  cursor: pointer;
  transition: var(--transition);
}
.map-refresh-btn:hover { background: var(--primary); border-color: var(--primary); color: var(--white); }
.map-refresh-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.map-refresh-btn .spin { animation: spin 1s linear infinite; }

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.layer-btn {
  width: 36px;
  height: 36px;
  border: 1px solid transparent;
  background: transparent;
  border-radius: calc(var(--radius) - 2px);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gray-500);
  cursor: pointer;
  transition: var(--transition);
}
.layer-btn:hover { background: var(--gray-100); color: var(--gray-700); }
.layer-btn.active { background: var(--primary); color: var(--white); border-color: var(--primary); }

.map-legend {
  position: absolute;
  bottom: 148px;
  left: 12px;
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  border: 1px solid var(--gray-200);
  z-index: 1000;
  overflow: hidden;
  min-width: 200px;
  margin-bottom: 4px;
}
.legend-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 12px;
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 12px;
  font-weight: 700;
  color: var(--primary);
  text-align: left;
  transition: var(--transition);
}
.legend-toggle:hover { background: var(--gray-50); }
.legend-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 8px 12px 12px;
  border-top: 1px solid var(--gray-100);
}
.legend-item { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--gray-600); }
.legend-icon {
  width: 20px; height: 20px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}

.empty-state-map {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: rgba(248,250,252,0.92); z-index: 500; color: var(--gray-400);
}
.empty-state-map svg { opacity: 0.5; margin-bottom: 12px; }
.empty-state-title { font-size: 16px; font-weight: 600; color: var(--gray-600); margin-bottom: 4px; }
.empty-state-text { font-size: 13px; color: var(--gray-500); }

.map-date-filter {
  position: absolute; bottom: 12px; left: 12px; right: 12px;
  display: flex; gap: 8px; overflow-x: auto; padding: 10px 12px;
  z-index: 1000; max-width: calc(100% - 24px); scrollbar-width: none;
}
.map-date-filter::-webkit-scrollbar { display: none; }
.date-chip {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border: 1px solid rgba(0,0,0,0.3);
  background: rgba(0,0,0,0.7); border-radius: 20px;
  cursor: pointer; transition: var(--transition);
  white-space: nowrap; flex-shrink: 0;
  color: rgba(255,255,255,0.95); font-size: 12px; font-weight: 500;
}
.date-chip:hover { background: rgba(0,0,0,0.85); border-color: rgba(0,0,0,0.4); }
.date-chip.active {
  background: var(--primary); border-color: var(--primary);
  color: var(--white); box-shadow: 0 2px 12px rgba(37,99,235,0.4);
}
.chip-date { font-weight: 600; }
.chip-count {
  font-size: 11px; font-weight: 700;
  background: rgba(255,255,255,0.15); padding: 2px 8px; border-radius: 10px;
  min-width: 20px; text-align: center;
}
.date-chip.active .chip-count { background: rgba(255,255,255,0.25); }

.map-loading-overlay {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; background: rgba(254,242,242,0.85); z-index: 10;
  font-size: 13px; font-weight: 600; color: var(--gray-600);
}

:deep(.map-popup-content .popup-link-report:hover) { text-decoration: none; opacity: 0.9; }

:deep(.popup-fotos-section) {
  margin-top: 10px;
}
:deep(.popup-fotos-header) {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  color: #475569;
  margin-bottom: 6px;
}
:deep(.popup-fotos-scroll) {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: none;
}
:deep(.popup-fotos-scroll::-webkit-scrollbar) { display: none; }
:deep(.popup-foto-item) {
  flex-shrink: 0;
  width: 110px;
  height: 110px;
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid #E2E8F0;
  transition: border-color 0.2s, transform 0.2s;
}
:deep(.popup-foto-item:hover) {
  border-color: var(--primary);
  transform: scale(1.03);
}
:deep(.popup-foto-item img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.map-foto-strip {
  position: absolute;
  bottom: 52px;
  left: 0;
  right: 0;
  background: transparent;
  padding: 8px 12px;
  z-index: 999;
}
.foto-strip-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  color: var(--primary);
  margin-bottom: 6px;
}
.foto-strip-scroll {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: none;
}
.foto-strip-scroll::-webkit-scrollbar { display: none; }
.foto-strip-thumb {
  flex-shrink: 0;
  width: 64px;
  position: relative;
  cursor: pointer;
  transition: transform 0.15s;
}
.foto-strip-thumb:hover { transform: scale(1.08); }
.foto-strip-thumb img {
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 8px;
  border: 2px solid var(--gray-200);
  box-shadow: 0 2px 8px rgba(0,0,0,0.25);
  transition: border-color 0.2s;
}
.foto-strip-thumb:hover img { border-color: var(--primary); }
.foto-strip-placeholder {
  width: 64px;
  height: 64px;
  border-radius: 8px;
  background: var(--gray-100);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gray-400);
}
.foto-strip-label {
  position: absolute;
  bottom: 10px;
  left: 0;
  right: 0;
  font-size: 9px;
  font-weight: 600;
  color: var(--white);
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 3px rgba(0,0,0,0.6);
  padding: 0 2px;
}

.foto-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 99999;
  background: rgba(0,0,0,0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: zoom-in;
}
.foto-fullscreen-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  touch-action: none;
}
.foto-fullscreen-container img {
  max-width: 90vw;
  max-height: 90vh;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
}
.foto-fullscreen-badge {
  position: absolute;
  padding: 8px 14px;
  background: rgba(0,0,0,0.6);
  color: white;
  font-size: 13px;
  font-weight: 600;
  border-radius: 8px;
  pointer-events: none;
}
.foto-fullscreen-badge-tl {
  top: 16px;
  left: 16px;
}
.foto-fullscreen-badge-bc {
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  font-family: monospace;
  font-size: 12px;
}
.foto-fullscreen-close {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(0,0,0,0.5);
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.2s;
  z-index: 1;
}
.foto-fullscreen-close:hover { background: rgba(255,255,255,0.2); }

@media (max-width: 768px) {
  .leaflet-map { height: 320px; }
  .foto-fullscreen-container img { max-width: 100vw; max-height: 80vh; }
}

.rea-theme { }
</style>
