<template>
  <div class="mapa-page">
    <div class="mapa-header">
      <div class="mapa-header-left">
        <h1>Mapa de Reportes</h1>
        <p>{{ isMunicipalUser ? 'Reportes de su municipio' : markers.length + ' reportes con coordenadas' }}</p>
      </div>
      <div class="mapa-header-right">
        <div class="mapa-legend">
          <span class="legend-item"><span class="legend-dot" style="background:#d97706"></span> Enviado</span>
          <span class="legend-item"><span class="legend-dot" style="background:#991b1b"></span> En revision</span>
          <span class="legend-item"><span class="legend-dot" style="background:#16a34a"></span> Aprobado</span>
          <span class="legend-item"><span class="legend-dot" style="background:#64748b"></span> Cerrado</span>
          <span class="legend-item"><span class="legend-dot" style="background:#dc2626"></span> Rechazado</span>
        </div>
      </div>
    </div>

    <div class="tab-bar">
      <button :class="['tab-btn', activeTab === 'mapa' && 'active']" @click="activeTab = 'mapa'">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>
        Mapa
      </button>
      <button :class="['tab-btn', activeTab === 'listado' && 'active']" @click="activeTab = 'listado'">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
        Listado
      </button>
    </div>

    <div v-if="reportes.isLoading" class="loading-area">
      <div class="loading-spinner" style="width:36px;height:36px"></div>
      <p class="loading-text">Cargando reportes...</p>
    </div>

    <template v-else>
      <div v-show="activeTab === 'mapa'" class="map-container-wrapper">
        <div v-if="markers.length === 0 && !reportes.isLoading" class="empty-state" style="min-height:200px">
          <p class="empty-state-title">Sin coordenadas</p>
          <p class="empty-state-text">No hay reportes con coordenadas GPS para mostrar en el mapa</p>
        </div>
        <div v-else ref="mapContainer" class="leaflet-map"></div>
        <div v-if="mapLoading" class="map-loading-overlay">
          <div class="loading-spinner" style="width:28px;height:28px"></div>
          <span>Cargando mapa...</span>
        </div>
      </div>

      <div v-show="activeTab === 'listado'" class="list-container">
        <div v-if="markers.length === 0" class="empty-state">
          <p class="empty-state-title">Sin reportes</p>
          <p class="empty-state-text">No hay reportes en el sistema</p>
        </div>
        <div v-else class="reports-grid">
          <div v-for="r in markers" :key="r.id_reporte" class="report-card">
            <div class="card-top">
              <span class="badge" :class="getEstadoBadgeClass(r.estado?.nombre)">{{ r.estado?.nombre || '-' }}</span>
              <span class="card-id">#{{ r.id_reporte }}</span>
            </div>
            <div class="card-body">
              <h3>{{ r.comunidad || 'Sin comunidad' }}</h3>
              <p class="card-type">{{ r.tipo_evento?.nombre || '-' }}</p>
              <p class="card-date">{{ formatDate(r.fecha_evento || '') }} {{ r.hora_evento || '' }}</p>
              <p class="card-desc" v-if="r.descripcion">{{ r.descripcion }}</p>
            </div>
            <div class="card-footer" v-if="r.coordenada_lat && r.coordenada_lon">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              <span>{{ Number(r.coordenada_lat).toFixed(6) }}, {{ Number(r.coordenada_lon).toFixed(6) }}</span>
              <a :href="getMapUrl(r)" target="_blank" class="btn-map" @click.stop>
                Abrir en mapa
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              </a>
            </div>
            <div class="card-footer card-footer-no-coords" v-else>
              <span class="no-coords">Sin coordenadas GPS</span>
            </div>
            <div class="card-location">
              {{ r.departamento?.nombre || '' }} / {{ r.provincia?.nombre || '' }} / {{ r.municipio?.nombre || '' }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, nextTick, watch, computed } from 'vue'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { getEstadoBadgeClass, getEstadoColor } from '../utils/estados'
import type { ReporteResumen } from '../types'

const reportes = useReportesStore()
const auth = useAuthStore()
const isMunicipalUser = computed(() => auth.idRol === 6)
const activeTab = ref<'mapa' | 'listado'>('mapa')
const mapContainer = ref<HTMLDivElement | null>(null)
const mapLoading = ref(false)
let mapInstance: any = null
let markerLayer: any = null

const markers = ref<ReporteResumen[]>([])

onMounted(async () => {
  await reportes.loadReportes()
  markers.value = reportes.reportes.filter(r => r.coordenada_lat && r.coordenada_lon)
  if (activeTab.value === 'mapa' && markers.value.length > 0) {
    await initMap()
  }
})

onBeforeUnmount(() => {
  if (mapInstance) {
    mapInstance.remove()
    mapInstance = null
  }
})

watch(activeTab, async (tab) => {
  if (tab === 'mapa') {
    await nextTick()
    if (mapInstance) {
      setTimeout(() => mapInstance.invalidateSize(), 100)
    } else if (markers.value.length > 0) {
      await initMap()
    }
  }
})

async function initMap() {
  if (!mapContainer.value || markers.value.length === 0) return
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

function addMarkers(L: any) {
  if (!markerLayer) return
  markerLayer.clearLayers()
  const bounds: any[] = []

  markers.value.forEach(r => {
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

    const popup = `
      <div style="font-family:Inter,sans-serif;min-width:200px">
        <div style="font-weight:700;font-size:14px;color:#1a0e0e;margin-bottom:2px">${r.comunidad || 'Sin comunidad'}</div>
        <div style="font-size:10px;color:#b07d7d;font-family:monospace;margin-bottom:8px">${lat.toFixed(6)}, ${lon.toFixed(6)}</div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <div style="display:flex;align-items:center;gap:6px">
            <span style="font-size:10px;font-weight:700;color:#8c5c5c;text-transform:uppercase;letter-spacing:0.03em">Estado</span>
            <span style="
              font-size:10px;font-weight:600;padding:2px 8px;border-radius:10px;
              background:${color}18;color:${color}
            ">${r.estado?.nombre || '-'}</span>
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
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid #f5e6e6;display:flex;justify-content:flex-end">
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
    markerLayer.addLayer(marker)
    bounds.push([lat, lon])
  })
}

function fitMapBounds() {
  if (!mapInstance || markers.value.length === 0) return
  const bounds = markers.value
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
  try {
    return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch { return d }
}
</script>

<style scoped>
.mapa-page { max-width: 1200px; margin: 0 auto; }

.mapa-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 0; flex-wrap: wrap; gap: 12px;
}

.mapa-header h1 { font-size: 20px; font-weight: 800; color: var(--gray-900); }
.mapa-header p { font-size: 13px; color: var(--gray-500); margin-top: 2px; }

.mapa-legend { display: flex; gap: 12px; flex-wrap: wrap; }

.legend-item {
  display: flex; align-items: center; gap: 5px;
  font-size: 11px; font-weight: 600; color: var(--gray-600);
}

.legend-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }

.tab-bar {
  display: flex; gap: 4px; margin-bottom: 16px;
  background: var(--gray-100); border-radius: var(--radius-md); padding: 4px;
}

.tab-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 16px; border: none; border-radius: var(--radius);
  background: transparent; color: var(--gray-500);
  font-family: inherit; font-size: 13px; font-weight: 600;
  cursor: pointer; transition: var(--transition);
}

.tab-btn:hover { color: var(--gray-700); background: var(--white); }

.tab-btn.active {
  background: var(--white); color: var(--primary);
  box-shadow: var(--shadow-sm);
}

.map-container-wrapper {
  position: relative; border-radius: var(--radius-md);
  overflow: hidden; border: 1px solid var(--gray-200);
}

.leaflet-map {
  width: 100%;
  height: 450px;
  background: #f5f5f5;
  z-index: 1;
}

.map-loading-overlay {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
  background: rgba(254, 242, 242, 0.85);
  z-index: 10;
  font-size: 13px; font-weight: 600; color: var(--gray-600);
}

.loading-area {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;
  padding: 60px;
}

.loading-text { font-size: 13px; color: var(--gray-500); font-weight: 500; }

.reports-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px; padding-bottom: 24px;
}

.report-card {
  background: var(--white); border-radius: var(--radius-md);
  border: 1px solid var(--gray-100); overflow: hidden;
  box-shadow: var(--shadow-sm); transition: var(--transition); cursor: pointer;
}

.report-card:hover {
  box-shadow: var(--shadow-md); transform: translateY(-2px);
  border-color: var(--primary-200);
}

.card-top {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px; border-bottom: 1px solid var(--gray-50);
  background: var(--gray-50);
}

.card-id {
  font-family: monospace; font-size: 13px; font-weight: 600; color: var(--gray-400);
}

.card-body { padding: 16px; }

.card-body h3 {
  font-size: 16px; font-weight: 700; color: var(--gray-900); margin-bottom: 4px;
}

.card-type {
  font-size: 13px; font-weight: 600; color: var(--primary); margin-bottom: 2px;
}

.card-date {
  font-size: 12px; color: var(--gray-400); margin-bottom: 8px;
}

.card-desc {
  font-size: 13px; color: var(--gray-600); line-height: 1.5;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}

.card-footer {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 16px; background: var(--gray-50);
  border-top: 1px solid var(--gray-100); font-size: 12px; color: var(--gray-500);
}

.card-footer svg { color: var(--primary); flex-shrink: 0; }

.card-footer span:not(.btn-map) {
  font-family: monospace; font-size: 11px;
}

.btn-map {
  margin-left: auto; display: flex; align-items: center; gap: 4px;
  font-size: 11px; font-weight: 600; color: var(--primary);
  text-decoration: none; padding: 4px 8px; border-radius: var(--radius);
  transition: var(--transition);
}

.btn-map:hover { background: var(--primary-100); }

.card-footer-no-coords { justify-content: center; }

.no-coords { font-size: 12px; color: var(--gray-400); font-style: italic; }

.card-location {
  padding: 8px 16px; font-size: 11px; color: var(--gray-400);
  border-top: 1px solid var(--gray-50); background: var(--white);
}

@media (max-width: 768px) {
  .mapa-header { flex-direction: column; align-items: flex-start; }
  .mapa-legend { display: none; }
  .reports-grid { grid-template-columns: 1fr; }
  .leaflet-map { height: 320px; }
}
</style>

