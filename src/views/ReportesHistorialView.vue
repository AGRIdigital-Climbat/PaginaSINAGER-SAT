<template>
  <div class="historial-page rea-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Historial de Reportes</h1>
        <p class="page-subtitle">{{ isMunicipalUser ? 'Reportes de su municipio' : 'Todos sus reportes de eventos adversos' }}</p>
      </div>
      <router-link to="/app/reportes/nuevo" class="btn btn-primary">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Nuevo Reporte
      </router-link>
    </div>

    <div class="filters-bar">
      <div class="filter-tabs">
        <button
          v-for="tab in filterTabs"
          :key="tab.value"
          class="filter-tab"
          :class="{ active: reportes.filtroEstado === tab.value }"
          @click="reportes.setFiltro(tab.value)"
        >
          {{ tab.label }}
          <span class="tab-count" v-if="tab.count !== undefined">{{ tab.count }}</span>
        </button>
      </div>
      <div class="search-box">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="searchInput" type="text" class="search-input" placeholder="Buscar por comunidad, tipo..." @input="onSearch" />
      </div>
    </div>

    <div class="view-tab-bar">
      <button :class="['view-tab-btn', activeView === 'listado' && 'active']" @click="switchView('listado')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
        Listado
      </button>
      <button :class="['view-tab-btn', activeView === 'mapa' && 'active']" @click="switchView('mapa')">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>
        Mapa
      </button>
    </div>

    <template v-if="activeView === 'listado'">
      <div v-if="reportes.isLoading" class="loading-area">
        <div class="loading-spinner" style="width:36px;height:36px"></div>
      </div>
      <div v-else-if="reportes.reportesFiltrados.length === 0" class="empty-state">
        <div class="empty-state-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <p class="empty-state-title">{{ reportes.searchQuery ? 'Sin resultados' : 'Sin reportes' }}</p>
        <p class="empty-state-text">{{ reportes.searchQuery ? 'No se encontraron reportes con ese criterio' : 'Cree su primer reporte de evento adverso' }}</p>
      </div>
      <div v-else class="reports-table-container">
        <table class="reports-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Comunidad</th>
              <th>Tipo Evento</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in reportes.reportesFiltrados" :key="r.id_reporte" class="report-row">
              <td><span class="row-id">#{{ r.id_reporte }}</span></td>
              <td><span class="row-community">{{ r.comunidad }}</span></td>
              <td><span class="row-type">{{ r.tipo_evento?.nombre || '-' }}</span></td>
              <td><span class="row-date">{{ formatDate(r.fecha_evento || '') }}</span></td>
              <td><span class="badge" :class="getEstadoBadgeClass(r.estado?.nombre)">{{ r.estado?.nombre || 'Pendiente' }}</span></td>
              <td>
                <router-link :to="`/app/reportes/${r.id_reporte}`" class="btn btn-ghost btn-sm">
                  Ver
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
                </router-link>
                <button v-if="r.id_usuario === auth.userId" class="btn btn-ghost btn-sm" @click="editLocalidad(r)">Editar</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <template v-else>
      <div v-if="reportes.isLoading" class="loading-area">
        <div class="loading-spinner" style="width:36px;height:36px"></div>
      </div>
      <div v-else class="mapa-container">
        <!-- Controles superiores -->
        <div class="map-top-controls">
          <!-- Selector de capas -->
          <div class="map-layer-selector">
            <button :class="['layer-btn', mapLayer === 'street' ? 'active' : '']" @click="setMapLayer('street')" title="Vista calle">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 6v8c0 1.1.9 2 2 2h18a2 2 0 002-2V6a2 2 0 00-2-2H3a2 2 0 00-2 2z"/><path d="M8 22V10"/><path d="M8 14l3.5-2 3.5 2"/><path d="M16 22V10"/></svg>
            </button>
            <button :class="['layer-btn', mapLayer === 'satellite' ? 'active' : '']" @click="setMapLayer('satellite')" title="Vista satélite">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2v20"/><path d="M4.93 4.93l14.14 14.14"/><path d="M19.07 4.93L4.93 19.07"/></svg>
            </button>
          </div>
          
          <!-- Botón actualizar -->
          <button class="map-refresh-btn" @click="refreshMapData" title="Actualizar datos" :disabled="reportes.isLoading">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" :class="{ 'spin': reportes.isLoading }"><path d="M21 12a9 9 0 00-9-9 9.75 9.75 0 00-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 009 9 9.75 9.75 0 006.74-2.74L21 16"/><path d="M16 21h5v-5"/></svg>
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
                  <path v-else-if="item.label === 'Educación'" d="M22 10v6M10 13a4 4 0 00-8 0v6h8v-6zM16 10h6v9h-6v-9"/>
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

        <!-- Mapa -->
        <div v-if="mapMarkersFiltrados.length === 0" class="empty-state-map">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <p class="empty-state-title">Sin coordenadas</p>
          <p class="empty-state-text">No hay reportes con coordenadas GPS para mostrar</p>
        </div>
        <div v-else ref="mapContainer" class="leaflet-map"></div>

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

        <!-- Overlay de carga -->
        <div v-if="mapLoading" class="map-loading-overlay">
          <div class="loading-spinner" style="width:28px;height:28px"></div>
          <span>Cargando mapa...</span>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { getEstadoBadgeClass } from '../utils/estados'
import { catalogosService } from '../api/catalogos'
import type { ReporteResumen } from '../types'

const router = useRouter()
const reportes = useReportesStore()
const auth = useAuthStore()
const searchInput = ref('')
const activeView = ref<'listado' | 'mapa'>('listado')
const mapContainer = ref<HTMLDivElement | null>(null)
const mapLoading = ref(false)
const mapLayer = ref<'street' | 'satellite'>('satellite')
const fechaSeleccionada = ref<string | null>(null)
const legendOpen = ref(false)
let mapInstance: any = null
let clusterGroup: any = null
let streetLayer: any = null
let satelliteLayer: any = null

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

const isMunicipalUser = computed(() => auth.idRol === 6)

const filterTabs = computed(() => [
  { label: 'Todos', value: 'todos' as const, count: reportes.reportesPorEstado.total },
  { label: 'Enviados', value: 'pendiente' as const, count: reportes.reportesPorEstado.pendientes },
  { label: 'En revision', value: 'revision' as const, count: reportes.reportesPorEstado.revision },
  { label: 'Aprobados', value: 'aprobado' as const, count: reportes.reportesPorEstado.aprobados },
  { label: 'Cerrados', value: 'cerrado' as const, count: reportes.reportesPorEstado.cerrados },
  { label: 'Rechazados', value: 'rechazado' as const, count: reportes.reportesPorEstado.rechazados }
])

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
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, data]) => ({ key, ...data }))
})

const mapMarkersFiltrados = computed(() => {
  if (!fechaSeleccionada.value) return mapMarkers.value
  return mapMarkers.value.filter(r => (r.fecha_evento || '') === fechaSeleccionada.value)
})

onMounted(() => {
  reportes.loadReportes()
})

onBeforeUnmount(() => {
  if (mapInstance) {
    mapInstance.remove()
    mapInstance = null
  }
})

watch(activeView, async (view) => {
  if (view === 'mapa') {
    await nextTick()
    if (mapInstance) {
      setTimeout(() => mapInstance.invalidateSize(), 100)
    } else if (mapMarkers.value.length > 0) {
      await initMap()
    }
  }
})

watch(() => reportes.reportesFiltrados, async () => {
  if (activeView.value === 'mapa' && mapInstance) {
    await rebuildMarkers()
  }
}, { deep: true })

watch(fechaSeleccionada, async () => {
  if (activeView.value === 'mapa' && mapInstance) {
    await rebuildMarkers()
    fitMapBounds()
  }
})

watch(mapLayer, () => {
  if (!mapInstance) return
  setMapLayer(mapLayer.value)
})

function setMapLayer(layer: 'street' | 'satellite') {
  if (!mapInstance) return
  mapLayer.value = layer
  if (streetLayer && satelliteLayer) {
    if (layer === 'street') {
      satelliteLayer.remove()
      streetLayer.addTo(mapInstance)
    } else {
      streetLayer.remove()
      satelliteLayer.addTo(mapInstance)
    }
  }
}

let searchTimeout: ReturnType<typeof setTimeout>
function onSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    reportes.setSearch(searchInput.value)
  }, 300)
}

function editLocalidad(reporte: ReporteResumen) {
  sessionStorage.setItem('localidad_edit', JSON.stringify(reporte))
  router.push({ name: 'reporte-nuevo', query: { editar: String(reporte.id_reporte) } })
}

async function switchView(view: 'listado' | 'mapa') {
  activeView.value = view
}

async function refreshMapData() {
  await reportes.loadReportes()
  if (activeView.value === 'mapa' && mapInstance) {
    await rebuildMarkers()
    fitMapBounds()
  }
}

async function initMap() {
  if (!mapContainer.value || mapMarkersFiltrados.value.length === 0) return
  if (mapInstance) {
    mapInstance.invalidateSize()
    return
  }
  mapLoading.value = true
  try {
    const L: any = await import('leaflet')
    
    // Importar marker cluster
    await import('leaflet.markercluster')
    await import('leaflet.markercluster/dist/MarkerCluster.Default.css')
    await import('leaflet.markercluster/dist/MarkerCluster.css')
    
    await nextTick()
    if (!mapContainer.value) return

    const map = L.map(mapContainer.value, {
      center: [-17.7833, -63.1821],
      zoom: 6,
      zoomControl: true,
      attributionControl: false
    })

    // Capa de calles (CartoDB Voyager)
    streetLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      subdomains: ['a', 'b', 'c', 'd'],
      maxZoom: 19
    })

    // Capa satelital (ArcGIS World Imagery)
    satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19
    })

    // Capa de etiquetas para satélite
    const labelsLayer = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', {
      subdomains: ['a', 'b', 'c', 'd'],
      maxZoom: 19,
      pane: 'overlayPane'
    })

    // Iniciar con capa satelital
    satelliteLayer.addTo(map)
    labelsLayer.addTo(map)

    // Capa de cluster
    clusterGroup = L.markerClusterGroup({
      maxClusterRadius: 80,
      disableClusteringAtZoom: 15,
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      removeOutsideVisibleBounds: true
    })
    clusterGroup.addTo(map)

    mapInstance = map

    addMarkers(L)
    await loadGeoJson(L, map)
    fitMapBounds()

    setTimeout(() => {
      map.invalidateSize()
      mapLoading.value = false
    }, 300)
  } catch (e) {
    console.error('Error initializing map:', e)
    mapLoading.value = false
  }
}

async function rebuildMarkers() {
  if (!mapInstance || !clusterGroup) return
  try {
    const L = await import('leaflet')
    clusterGroup.clearLayers()
    addMarkers(L)
  } catch (e) {
    console.error('Error rebuilding markers:', e)
  }
}

async function loadGeoJson(L: any, map: any) {
  try {
    const geoJson = await catalogosService.getGeoJson()
    if (!geoJson?.features?.length) return
    L.geoJSON(geoJson, {
      style: { color: '#E67E22', weight: 1.5, opacity: 0.6, fillColor: '#FFF7ED', fillOpacity: 0.05 },
      onEachFeature: (feature: any, layer: any) => {
        layer.bindTooltip(feature.properties?.nombre || '', { sticky: true, className: 'geojson-tooltip' })
      }
    }).addTo(map)
  } catch { /* GeoJSON unavailable */ }
}

function addMarkers(L: any) {
  if (!clusterGroup) return
  clusterGroup.clearLayers()
  const bounds: any[] = []

  mapMarkersFiltrados.value.forEach(m => {
    const lat = Number(m.lat)
    const lon = Number(m.lon)
    if (isNaN(lat) || isNaN(lon)) return

    // Íconos SVG por sección (igual que Flutter y leyenda)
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
      html: `<div style="
        width:32px;height:32px;border-radius:50%;
        background:${m.color};border:3px solid white;
        box-shadow:0 2px 8px rgba(0,0,0,0.3);
        display:flex;align-items:center;justify-content:center;
      ">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="${iconPath}"/>
        </svg>
      </div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    })

    // Construir popup con datos de la sección
    const popupLines = Object.entries(m.datos || {}).map(([key, value]) => `
      <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:11px">
        <span style="color:#64748B;font-size:10px">${key}</span>
        <span style="color:#1e293b;font-weight:500">${value}</span>
      </div>
    `).join('')

    // Galería de fotos si existen
    const fotosHtml = m.fotos && m.fotos.length > 0 ? `
      <div style="margin-top:10px;display:flex;gap:6px;overflow-x:auto;max-height:80px">
        ${m.fotos.map((f: any, i: number) => {
          const fotoSrc = f.ruta?.startsWith('http') ? f.ruta : (f.ruta ? `https://api.climbat.net/${f.ruta}` : null)
          if (!fotoSrc) return ''
          return `<img src="${fotoSrc}" style="height:60px;width:80px;object-fit:cover;border-radius:6px;cursor:pointer" onclick="this.style.transform=this.style.transform==='scale(1.5)'?'scale(1)':'scale(1.5)'" alt="Foto ${i+1}"/>`
        }).join('')}
      </div>
    ` : (m.fotografia ? `
      <div style="margin-top:10px">
        <img src="${m.fotografia?.startsWith('http') ? m.fotografia : `https://api.climbat.net/${m.fotografia}`}" style="width:100%;height:120px;object-fit:cover;border-radius:6px" alt="Foto principal"/>
      </div>
    ` : '')

    const popup = `
      <div class="map-popup-content" style="font-family:Inter,sans-serif;min-width:240px;max-width:280px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
          <div style="
            width:36px;height:36px;border-radius:8px;
            background:${m.color}18;display:flex;align-items:center;justify-content:center;
            flex-shrink:0
          ">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${m.color}" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </div>
          <div style="min-width:0">
            <div style="font-weight:700;font-size:14px;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m.comunidad || 'Sin comunidad'}</div>
            <div style="font-size:11px;color:#64748B">${m.seccion || 'Sin sección'}</div>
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
          📍 ${m.lat.toFixed(6)}, ${m.lon.toFixed(6)}
        </div>
        
        ${fotosHtml}
        
        <div style="display:flex;gap:6px;margin-top:10px">
          <a href="#" class="popup-link-report" data-id="${m.id_edan_localidad}" style="
            flex:1;padding:8px;border-radius:6px;background:${m.color};color:white;
            font-size:11px;font-weight:600;text-decoration:none;text-align:center
          ">Ver reporte</a>
          <a href="${getMapUrlMarker(m)}" target="_blank" rel="noopener" style="
            padding:8px;border-radius:6px;border:1px solid #E2E8F0;
            color:#64748B;font-size:11px;font-weight:600;text-decoration:none
          ">🗺️</a>
        </div>
      </div>
    `
    
    const marker = L.marker([lat, lon], { icon })
      .bindPopup(popup)
      .bindTooltip(m.comunidad || 'Sin comunidad', {
        direction: 'top',
        offset: [0, -14],
        opacity: 0.92,
        className: 'community-tooltip'
      })
    
    marker.on('popupopen', () => {
      setTimeout(() => {
        const el = document.querySelector(`.popup-link-report[data-id="${m.id_edan_localidad}"]`) as HTMLAnchorElement | null
        if (el) {
          el.onclick = (e) => {
            e.preventDefault()
            e.stopPropagation()
            router.push(`/app/reportes/${m.id_edan_localidad}`)
            marker.closePopup()
          }
        }
      }, 50)
    })
    
    clusterGroup.addLayer(marker)
    bounds.push([lat, lon])
  })
}

function getMapUrlMarker(m: any) {
  const lat = Number(m.lat)
  const lon = Number(m.lon)
  return `https://www.google.com/maps?q=${lat},${lon}&z=15`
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
</script>

<style scoped>
.historial-page { max-width: 1200px; margin: 0 auto; }

.filters-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  gap: 16px;
  flex-wrap: wrap;
}

.filter-tabs {
  display: flex;
  gap: 4px;
  background: var(--white);
  border-radius: var(--radius-md);
  padding: 4px;
  border: 1px solid var(--gray-100);
  box-shadow: var(--shadow-sm);
}

.filter-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: none;
  background: transparent;
  border-radius: var(--radius);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  color: var(--gray-500);
  cursor: pointer;
  transition: var(--transition);
  white-space: nowrap;
}

.filter-tab:hover { background: var(--gray-50); color: var(--gray-700); }

.filter-tab.active {
  background: var(--primary);
  color: var(--white);
}

.tab-count {
  font-size: 11px;
  font-weight: 700;
  min-width: 18px;
  text-align: center;
}

.filter-tab.active .tab-count {
  background: rgba(255,255,255,0.25);
  border-radius: 8px;
  padding: 0 5px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  padding: 0 14px;
  transition: var(--transition);
}

.search-box:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-100);
}

.search-input {
  border: none;
  outline: none;
  padding: 10px 0;
  font-family: inherit;
  font-size: 13px;
  background: transparent;
  color: var(--gray-800);
  width: 200px;
}

.view-tab-bar {
  display: flex;
  gap: 4px;
  margin-bottom: 16px;
  background: var(--gray-100);
  border-radius: var(--radius-md);
  padding: 4px;
}

.view-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius);
  background: transparent;
  color: var(--gray-500);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition);
}

.view-tab-btn:hover { color: var(--gray-700); background: var(--white); }

.view-tab-btn.active {
  background: var(--white);
  color: var(--primary);
  box-shadow: var(--shadow-sm);
}

.mapa-container {
  position: relative;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--gray-200);
  box-shadow: var(--shadow-md);
  background: var(--white);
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

.map-refresh-btn:hover {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--white);
}

.map-refresh-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.map-refresh-btn .spin {
  animation: spin 1s linear infinite;
}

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

.layer-btn.active {
  background: var(--primary);
  color: var(--white);
  border-color: var(--primary);
}

.map-legend {
  position: absolute;
  bottom: 70px;
  left: 12px;
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  border: 1px solid var(--gray-200);
  z-index: 1000;
  overflow: hidden;
  min-width: 200px;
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

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--gray-600);
}

.legend-icon {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.empty-state-map {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 20px;
  background: var(--gray-50);
  border-radius: var(--radius-md);
  color: var(--gray-400);
}

.empty-state-map svg {
  opacity: 0.5;
  margin-bottom: 12px;
}

.map-date-filter {
  position: absolute;
  bottom: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 10px 12px;
  z-index: 1000;
  max-width: calc(100% - 24px);
  scrollbar-width: none;
}

.map-date-filter::-webkit-scrollbar {
  display: none;
}

.date-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid rgba(255,255,255,0.2);
  background: rgba(255,255,255,0.1);
  border-radius: 20px;
  cursor: pointer;
  transition: var(--transition);
  white-space: nowrap;
  flex-shrink: 0;
  color: rgba(255,255,255,0.9);
  font-size: 12px;
  font-weight: 500;
}

.date-chip:hover {
  background: rgba(255,255,255,0.2);
  border-color: rgba(255,255,255,0.4);
}

.date-chip.active {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--white);
  box-shadow: 0 2px 12px rgba(37, 99, 235, 0.4);
}

.chip-date {
  font-weight: 600;
}

.chip-count {
  font-size: 11px;
  font-weight: 700;
  background: rgba(0,0,0,0.3);
  padding: 2px 8px;
  border-radius: 10px;
  min-width: 20px;
  text-align: center;
}

.date-chip.active .chip-count {
  background: rgba(255,255,255,0.25);
}

.map-popup-content .popup-link-report:hover { text-decoration: none; opacity: 0.9; }

.loading-area {
  display: flex;
  justify-content: center;
  padding: 60px;
}

.reports-table-container {
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--gray-100);
  overflow: hidden;
}

.reports-table {
  width: 100%;
  border-collapse: collapse;
}

.reports-table thead {
  background: var(--gray-50);
  border-bottom: 1px solid var(--gray-100);
}

.reports-table th {
  padding: 12px 16px;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  color: var(--gray-500);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.reports-table td {
  padding: 14px 16px;
  border-bottom: 1px solid var(--gray-50);
}

.report-row { transition: var(--transition); }
.report-row:hover { background: var(--gray-50); }

.row-id {
  font-family: monospace;
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-500);
}

.row-community {
  font-size: 14px;
  font-weight: 600;
  color: var(--gray-800);
}

.row-type {
  font-size: 13px;
  color: var(--gray-600);
}

.row-date {
  font-size: 13px;
  color: var(--gray-500);
}

.leaflet-map {
  width: 100%;
  height: 550px;
  background: var(--gray-100);
  z-index: 1;
}

.map-loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: rgba(254, 242, 242, 0.85);
  z-index: 10;
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-600);
}

@media (max-width: 768px) {
  .filter-tabs { overflow-x: auto; }
  .search-box { width: 100%; }
  .search-input { width: 100%; }
  .reports-table-container { overflow-x: auto; }
  .reports-table { min-width: 600px; }
  .leaflet-map { height: 320px; }
}
.rea-theme { }
</style>
