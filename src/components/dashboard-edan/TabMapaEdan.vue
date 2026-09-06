<template>
  <div class="tab-mapa">
    <div class="mapa-layout">
      <div class="mapa-container" ref="mapContainer">
        <div v-if="store.isLoadingGeoJson" class="mapa-loading">
          <div class="loading-spinner"></div>
          <span>Cargando mapa...</span>
        </div>
      </div>
      <div class="mapa-panel" :class="{ open: selectedMunicipio }">
        <div class="panel-header" v-if="selectedMunicipio">
          <h3>{{ selectedMunicipio.municipio }}</h3>
          <button class="btn-close" @click="closePanel">&times;</button>
        </div>
        <div class="panel-body" v-if="selectedMunicipio">
          <div class="panel-stats">
            <div class="stat"><span class="stat-val">{{ selectedMunicipio.total_edans }}</span><span class="stat-lbl">EDANs</span></div>
            <div class="stat"><span class="stat-val">{{ selectedMunicipio.total_localidades }}</span><span class="stat-lbl">Localidades</span></div>
            <div class="stat"><span class="stat-val">{{ formatNum(selectedMunicipio.total_poblacion_afectada) }}</span><span class="stat-lbl">Población</span></div>
          </div>
          <div v-if="store.isLoadingFotos" class="panel-loading"><div class="loading-spinner"></div></div>
          <div v-else-if="fotosList.length" class="fotos-list">
            <h4>Evidencias Fotográficas</h4>
            <div v-for="foto in fotosList" :key="foto.id" class="foto-item" @click="openLightbox(foto)">
              <img :src="getFotoUrl(foto.foto)" :alt="foto.localidad" loading="lazy" @error="onImgError" />
              <div class="foto-info">
                <span class="foto-tipo badge badge-primary">{{ foto.tipo }}</span>
                <span class="foto-loc">{{ foto.localidad }}</span>
                <span class="foto-com" v-if="foto.comunidad">{{ foto.comunidad }}</span>
              </div>
            </div>
          </div>
          <div v-else class="empty-state-small">
            <p>Sin evidencias fotográficas</p>
          </div>
        </div>
      </div>
    </div>

    <div v-if="lightboxFoto" class="lightbox" @click.self="closeLightbox">
      <div class="lightbox-content">
        <button class="lightbox-close" @click="closeLightbox">&times;</button>
        <img :src="getFotoUrl(lightboxFoto.foto)" :alt="lightboxFoto.localidad" />
        <div class="lightbox-meta">
          <strong>{{ lightboxFoto.tipo }}</strong>
          <span>{{ lightboxFoto.localidad }} - {{ lightboxFoto.comunidad }}</span>
          <span v-if="lightboxFoto.latitud && lightboxFoto.longitud">
            GPS: {{ lightboxFoto.latitud.toFixed(6) }}, {{ lightboxFoto.longitud.toFixed(6) }}
          </span>
          <span v-if="lightboxFoto.fecha">Fecha: {{ lightboxFoto.fecha }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useDashboardEdanStore } from '../../stores/dashboardEdan'
import type { FotoItem, GeograficoRow } from '../../types/dashboardEdan'

const store = useDashboardEdanStore()
const mapContainer = ref<HTMLElement | null>(null)

const selectedMunicipio = ref<GeograficoRow | null>(null)
const lightboxFoto = ref<FotoItem | null>(null)
const fotosList = ref<FotoItem[]>([])

let map: any = null
let L: any = null
let geoJsonLayer: any = null

const COLORS = ['#DBEAFE', '#93C5FD', '#60A5FA', '#3B82F6', '#2563EB', '#1D4ED8']

function getIntensityColor(count: number, max: number): string {
  if (!max) return COLORS[0]
  const ratio = count / max
  const idx = Math.min(Math.floor(ratio * COLORS.length), COLORS.length - 1)
  return COLORS[idx]
}

function getFotoUrl(path: string): string {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `https://api.climbat.net${path.startsWith('/') ? '' : '/'}${path}`
}

function formatNum(n: number): string {
  return n.toLocaleString('es-BO')
}

function onImgError(e: Event) {
  (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23f1f5f9" width="100" height="100"/><text x="50" y="55" text-anchor="middle" fill="%2394a3b8" font-size="14">Sin foto</text></svg>'
}

async function initMap() {
  if (!mapContainer.value) return
  L = await import('leaflet')

  map = L.map(mapContainer.value, {
    center: [-17.7833, -63.1821],
    zoom: 6,
    zoomControl: true
  })

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Esri',
    maxZoom: 18
  }).addTo(map)

  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', {
    attribution: 'CARTO',
    maxZoom: 19,
    pane: 'overlayPane'
  }).addTo(map)

  drawGeoJson()
}

function drawGeoJson() {
  if (!map || !L || !store.geoJson?.features) return
  if (geoJsonLayer) map.removeLayer(geoJsonLayer)

  const maxEdans = Math.max(...store.geografico.map(r => r.total_edans), 1)
  const geoMap = new Map(store.geografico.map(r => [r.id_municipio, r]))

  geoJsonLayer = L.geoJSON(store.geoJson, {
    style: (feature: any) => {
      const id = feature.properties?.id
      const data = geoMap.get(id)
      const count = data?.total_edans || 0
      return {
        color: '#475569',
        weight: 1,
        fillColor: getIntensityColor(count, maxEdans),
        fillOpacity: 0.7
      }
    },
    onEachFeature: (feature: any, layer: any) => {
      const id = feature.properties?.id
      const data = geoMap.get(id)
      const name = feature.properties?.nombre || 'Municipio'
      layer.bindTooltip(name, { sticky: true })
      layer.on('click', () => onMunicipioClick(id, data))
    }
  }).addTo(map)
}

async function onMunicipioClick(id: number, data: GeograficoRow | undefined) {
  if (!data) return
  selectedMunicipio.value = data

  if (data.id_municipio) {
    await store.fetchFotos(data.id_municipio)
    fotosList.value = Object.values(store.fotos).flat()
  }

  if (geoJsonLayer) {
    geoJsonLayer.eachLayer((layer: any) => {
      if (layer.feature?.properties?.id === id) {
        map.fitBounds(layer.getBounds(), { padding: [50, 50], maxZoom: 12 })
      }
    })
  }
}

function closePanel() {
  selectedMunicipio.value = null
  fotosList.value = []
}

function openLightbox(foto: FotoItem) {
  lightboxFoto.value = foto
}

function closeLightbox() {
  lightboxFoto.value = null
}

watch(() => store.geografico, () => { drawGeoJson() }, { deep: true })
watch(() => store.geoJson, () => { drawGeoJson() }, { deep: true })

onMounted(() => { initMap() })

onBeforeUnmount(() => {
  map?.remove()
  map = null
})
</script>

<style scoped>
.tab-mapa {
  position: relative;
}
.mapa-layout {
  display: flex;
  gap: 0;
  position: relative;
  height: 520px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--gray-200);
}
.mapa-container {
  flex: 1;
  position: relative;
  min-height: 520px;
  background: var(--gray-100);
}
.mapa-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(255,255,255,0.9);
  z-index: 1000;
  color: var(--gray-600);
  font-size: 14px;
}
.mapa-panel {
  width: 0;
  background: var(--bg-card);
  border-left: 1px solid var(--gray-200);
  overflow-y: auto;
  transition: width 0.3s ease;
}
.mapa-panel.open {
  width: 360px;
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--gray-200);
  position: sticky;
  top: 0;
  background: var(--bg-card);
  z-index: 1;
}
.panel-header h3 {
  margin: 0;
  font-size: 16px;
  color: var(--gray-800);
}
.btn-close {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: var(--gray-500);
  line-height: 1;
}
.panel-body {
  padding: 16px 20px;
}
.panel-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}
.stat {
  text-align: center;
  padding: 12px 8px;
  background: var(--gray-50);
  border-radius: var(--radius-md);
}
.stat-val {
  display: block;
  font-size: 20px;
  font-weight: 700;
  color: var(--primary);
}
.stat-lbl {
  display: block;
  font-size: 11px;
  color: var(--gray-500);
  margin-top: 4px;
}
.fotos-list h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  color: var(--gray-700);
}
.foto-item {
  display: flex;
  gap: 12px;
  padding: 10px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  margin-bottom: 8px;
  cursor: pointer;
  transition: background 0.2s;
}
.foto-item:hover {
  background: var(--gray-50);
}
.foto-item img {
  width: 72px;
  height: 72px;
  object-fit: cover;
  border-radius: var(--radius-sm);
  flex-shrink: 0;
}
.foto-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.foto-tipo {
  width: fit-content;
}
.foto-loc {
  font-size: 13px;
  font-weight: 500;
  color: var(--gray-700);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.foto-com {
  font-size: 12px;
  color: var(--gray-500);
}
.empty-state-small {
  text-align: center;
  padding: 32px 16px;
  color: var(--gray-500);
}
.panel-loading {
  display: flex;
  justify-content: center;
  padding: 32px;
}

/* Lightbox */
.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.85);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}
.lightbox-content {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
}
.lightbox-content img {
  max-width: 100%;
  max-height: 70vh;
  border-radius: var(--radius-lg);
}
.lightbox-close {
  position: absolute;
  top: -12px;
  right: -12px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--white);
  border: none;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-md);
}
.lightbox-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 12px;
  color: var(--white);
  font-size: 13px;
}
.lightbox-meta strong {
  font-size: 15px;
}
@media (max-width: 768px) {
  .mapa-panel.open { width: 100%; position: absolute; right: 0; top: 0; bottom: 0; z-index: 1001; }
}
</style>
