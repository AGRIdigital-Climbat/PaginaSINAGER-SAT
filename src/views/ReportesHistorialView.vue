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
      <div v-else class="map-container-wrapper">
        <div v-if="mapMarkers.length === 0" class="empty-state" style="min-height:200px">
          <p class="empty-state-title">Sin coordenadas</p>
          <p class="empty-state-text">No hay reportes con coordenadas GPS para mostrar en el mapa</p>
        </div>
        <div v-else ref="mapContainer" class="leaflet-map"></div>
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
import { getEstadoBadgeClass, getEstadoColor } from '../utils/estados'
import { catalogosService } from '../api/catalogos'
import type { ReporteResumen } from '../types'

const router = useRouter()
const reportes = useReportesStore()
const auth = useAuthStore()
const searchInput = ref('')
const activeView = ref<'listado' | 'mapa'>('listado')
const mapContainer = ref<HTMLDivElement | null>(null)
const mapLoading = ref(false)
let mapInstance: any = null
let markerLayer: any = null

const isMunicipalUser = computed(() => auth.idRol === 6)

const filterTabs = computed(() => [
  { label: 'Todos', value: 'todos' as const, count: reportes.reportesPorEstado.total },
  { label: 'Enviados', value: 'pendiente' as const, count: reportes.reportesPorEstado.pendientes },
  { label: 'En revision', value: 'revision' as const, count: reportes.reportesPorEstado.revision },
  { label: 'Aprobados', value: 'aprobado' as const, count: reportes.reportesPorEstado.aprobados },
  { label: 'Cerrados', value: 'cerrado' as const, count: reportes.reportesPorEstado.cerrados },
  { label: 'Rechazados', value: 'rechazado' as const, count: reportes.reportesPorEstado.rechazados }
])

const mapMarkers = computed(() =>
  reportes.reportesFiltrados.filter(r => r.coordenada_lat && r.coordenada_lon)
)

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

async function initMap() {
  if (!mapContainer.value || mapMarkers.value.length === 0) return
  if (mapInstance) {
    mapInstance.invalidateSize()
    return
  }
  mapLoading.value = true
  try {
    const L = await import('leaflet')
    await nextTick()
    if (!mapContainer.value) return

    const map = L.map(mapContainer.value, {
      center: [-17.7833, -63.1821],
      zoom: 6,
      zoomControl: true,
      attributionControl: false
    })

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19
    }).addTo(map)

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      subdomains: 'abcd',
      pane: 'overlayPane'
    }).addTo(map)

    mapInstance = map
    markerLayer = L.layerGroup().addTo(map)

    addMarkers(L)
    loadGeoJson(L, map)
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
  if (!mapInstance) return
  try {
    const L = await import('leaflet')
    addMarkers(L)
    fitMapBounds()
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
  if (!markerLayer) return
  markerLayer.clearLayers()
  const bounds: any[] = []

  mapMarkers.value.forEach(r => {
    const lat = Number(r.coordenada_lat)
    const lon = Number(r.coordenada_lon)
    if (isNaN(lat) || isNaN(lon)) return

    const color = getEstadoColor(r.estado?.nombre)
    const icon = L.divIcon({
      className: 'custom-marker',
      html: `<div style="
        width:20px;height:20px;border-radius:50%;
        background:${color};border:3px solid white;
        box-shadow:0 2px 6px rgba(0,0,0,0.35);
      "></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    })

    const reporteId = r.id_reporte
    const popup = `
      <div style="font-family:Inter,sans-serif;min-width:200px">
        <div style="font-weight:700;font-size:14px;color:#1a0e0e;margin-bottom:2px">${r.comunidad || 'Sin comunidad'}</div>
        <div style="font-size:10px;color:#b07d7d;font-family:monospace;margin-bottom:8px">${lat.toFixed(6)}, ${lon.toFixed(6)}</div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <div style="display:flex;align-items:center;gap:6px">
            <span style="font-size:10px;font-weight:700;color:#8c5c5c;text-transform:uppercase;letter-spacing:0.03em">Estado</span>
            <span style="font-size:10px;font-weight:600;padding:2px 8px;border-radius:10px;background:${color}18;color:${color}">${r.estado?.nombre || '-'}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span style="font-size:10px;font-weight:700;color:#8c5c5c;text-transform:uppercase;letter-spacing:0.03em">Evento</span>
            <span style="font-size:12px;font-weight:600;color:#991b1b">${r.tipo_evento?.nombre || '-'}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            <span style="font-size:10px;font-weight:700;color:#8c5c5c;text-transform:uppercase;letter-spacing:0.03em">Fecha</span>
            <span style="font-size:11px;color:#6b3f3f">${formatDate(r.fecha_evento || '')} ${r.hora_evento || ''}</span>
          </div>
        </div>
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid #f5e6e6;display:flex;justify-content:space-between;align-items:center">
          <a href="#" class="popup-link-report" data-id="${reporteId}" style="font-size:10px;color:#2563eb;text-decoration:none;font-weight:600">Ver reporte &rarr;</a>
          <a href="${getMapUrl(r)}" target="_blank" style="font-size:10px;color:#991b1b;text-decoration:none;font-weight:600">Abrir en Google Maps &rarr;</a>
        </div>
      </div>
    `
    const marker = L.marker([lat, lon], { icon })
      .bindPopup(popup)
      .bindTooltip(r.comunidad || 'Sin comunidad', {
        direction: 'top',
        offset: [0, -14],
        opacity: 0.92,
        className: 'community-tooltip'
      })
    marker.on('popupopen', () => {
      setTimeout(() => {
        const el = document.querySelector(`.popup-link-report[data-id="${reporteId}"]`) as HTMLAnchorElement | null
        if (el) {
          el.onclick = (e) => {
            e.preventDefault()
            e.stopPropagation()
            router.push(`/app/reportes/${reporteId}`)
            marker.closePopup()
          }
        }
      }, 50)
    })
    markerLayer.addLayer(marker)
    bounds.push([lat, lon])
  })
}

function fitMapBounds() {
  if (!mapInstance || mapMarkers.value.length === 0) return
  const bounds = mapMarkers.value
    .map(r => [Number(r.coordenada_lat), Number(r.coordenada_lon)])
    .filter(([lat, lon]) => !isNaN(lat) && !isNaN(lon))
  if (bounds.length === 0) return
  if (bounds.length === 1) {
    mapInstance.setView(bounds[0], 14)
  } else {
    mapInstance.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 })
  }
}

function getMapUrl(r: ReporteResumen) {
  const lat = Number(r.coordenada_lat)
  const lon = Number(r.coordenada_lon)
  return `https://www.google.com/maps?q=${lat},${lon}&z=15`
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

.map-container-wrapper {
  position: relative;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--gray-200);
}

.leaflet-map {
  width: 100%;
  height: 450px;
  background: #f5f5f5;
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
.rea-theme { --primary: #991B1B; --primary-light: #C0392B; --primary-dark: #7F1D1D; --primary-50: #FEF2F2; --primary-100: #FEE2E2; --primary-200: #FECACA; }
</style>
