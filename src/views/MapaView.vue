<template>
  <div class="mapa-page rea-theme">
    <div class="mapa-header">
      <div class="mapa-header-left">
        <h1>Mapa de Reportes</h1>
        <p>{{ markers.length }} reportes con coordenadas</p>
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

    <div v-if="reportes.isLoading" class="loading-area">
      <div class="loading-spinner" style="width:36px;height:36px"></div>
      <p class="loading-text">Cargando reportes...</p>
    </div>

    <template v-else>
      <div class="map-container-wrapper">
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
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { getEstadoColor } from '../utils/estados'
import { catalogosService } from '../api/catalogos'
import type { ReporteResumen } from '../types'

const router = useRouter()
const reportes = useReportesStore()
const mapContainer = ref<HTMLDivElement | null>(null)
const mapLoading = ref(false)
let mapInstance: any = null
let markerLayer: any = null

const markers = ref<ReporteResumen[]>([])

onMounted(async () => {
  await reportes.loadReportes()
  markers.value = reportes.reportes.filter(r => r.coordenada_lat && r.coordenada_lon)
  if (markers.value.length > 0) {
    await initMap()
  }
})

onBeforeUnmount(() => {
  if (mapInstance) {
    mapInstance.remove()
    mapInstance = null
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

async function loadGeoJson(L: any, map: any) {
  try {
    const geoJson = await catalogosService.getGeoJson()
    if (!geoJson?.features?.length) return

    L.geoJSON(geoJson, {
      style: {
        color: '#E67E22',
        weight: 1.5,
        opacity: 0.6,
        fillColor: '#FFF7ED',
        fillOpacity: 0.05
      },
      onEachFeature: (feature: any, layer: any) => {
        const props = feature.properties
        layer.bindTooltip(props.nombre || '', { sticky: true, className: 'geojson-tooltip' })
        layer.on('click', () => {
          map.fitBounds(layer.getBounds(), { padding: [50, 50] })
        })
      }
    }).addTo(map)
  } catch {
    // GeoJSON unavailable, continue without boundaries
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

    const reporteId = r.id_reporte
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

@media (max-width: 768px) {
  .mapa-header { flex-direction: column; align-items: flex-start; }
  .mapa-legend { display: none; }
  .leaflet-map { height: 320px; }
}
.rea-theme { --primary: #991B1B; --primary-light: #C0392B; --primary-dark: #7F1D1D; --primary-50: #FEF2F2; --primary-100: #FEE2E2; --primary-200: #FECACA; }
:deep(.geojson-tooltip) { background: rgba(0,0,0,0.75); color: white; border-radius: 4px; padding: 4px 8px; font-size: 12px; font-weight: 600; }
</style>

