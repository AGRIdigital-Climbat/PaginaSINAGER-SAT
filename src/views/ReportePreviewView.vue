<template>
  <div class="preview-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Vista Previa del Reporte</h1>
        <p class="page-subtitle">Revise los datos antes de enviar</p>
      </div>
      <button class="btn btn-secondary" @click="goBack">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        Volver y Editar
      </button>
    </div>

    <div class="preview-layout">
      <div class="preview-document">
        <div class="doc-header">
          <div class="doc-header-top">
            <svg width="36" height="36" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="12" fill="rgba(255,255,255,0.2)"/>
              <path d="M12 24C12 17.4 17.4 12 24 12s12 5.4 12 12-5.4 12-12 12" stroke="white" stroke-width="3" stroke-linecap="round"/>
              <path d="M24 18v12M18 24h12" stroke="white" stroke-width="3" stroke-linecap="round"/>
            </svg>
            <div>
              <h2>REPORTE DE EVENTO ADVERSO</h2>
              <p>REA - SINAGER SAT</p>
            </div>
          </div>
          <div class="doc-date">{{ formattedDate }}</div>
        </div>

        <div class="doc-section">
          <h3><span class="section-num">01</span> Ubicacion</h3>
          <div class="doc-grid">
            <div class="doc-field"><label>Departamento</label><span>{{ data.departamentoNombre }}</span></div>
            <div class="doc-field"><label>Provincia</label><span>{{ data.provinciaNombre }}</span></div>
            <div class="doc-field"><label>Municipio</label><span>{{ data.municipioNombre }}</span></div>
            <div class="doc-field"><label>Comunidad</label><span>{{ data.comunidad }}</span></div>
          </div>
        </div>

        <div class="doc-section">
          <h3><span class="section-num">02</span> Datos del Evento</h3>
          <div class="doc-grid">
            <div class="doc-field"><label>Tipo de Evento</label><span>{{ data.tipoEventoNombre }}</span></div>
            <div class="doc-field"><label>Fecha</label><span>{{ formatDate(data.fecha_evento) }}</span></div>
            <div class="doc-field"><label>Hora</label><span>{{ formatTime(data.hora_evento) }}</span></div>
            <div class="doc-field full-width" v-if="data.descripcion">
              <label>Descripcion</label>
              <span>{{ data.descripcion }}</span>
            </div>
          </div>
        </div>

        <div class="doc-section" v-if="data.coordenada_lat && data.coordenada_lon">
          <h3><span class="section-num">03</span> Coordenadas GPS</h3>
          <div class="coords-display">
            <span>Lat: {{ data.coordenada_lat?.toFixed(6) }}</span>
            <span>Lon: {{ data.coordenada_lon?.toFixed(6) }}</span>
          </div>
          <div class="map-preview" ref="mapContainer"></div>
        </div>

        <div class="doc-section" v-if="data.imagenPreview">
          <h3><span class="section-num">04</span> Evidencia Fotografica</h3>
          <div class="photo-preview">
            <img :src="data.imagenPreview" alt="Evidencia" />
          </div>
        </div>

        <div class="doc-section" v-if="data.categoria_ids?.length">
          <h3><span class="section-num">05</span> Categorias de Afectacion</h3>
          <div class="cat-tags">
            <span v-for="catId in data.categoria_ids" :key="catId" class="cat-tag">
              {{ getCategoriaNombre(catId) }}
            </span>
          </div>
        </div>

        <div class="doc-footer">
          <div class="status-line">
            <span class="badge badge-warning">Pendiente</span>
          </div>
          <p>SINAGER-SAT - Verificacion de datos</p>
          <p>Fecha de creacion: {{ formattedDate }}</p>
        </div>
      </div>

      <div class="preview-actions">
        <div class="card">
          <div class="card-body">
            <h3 style="font-size:15px; font-weight:700; margin-bottom:16px; color:var(--gray-800)">Enviar Reporte</h3>
            <p style="font-size:13px; color:var(--gray-500); margin-bottom:20px; line-height:1.6">
              Los datos ingresados seran verificados por el equipo de SINAGER-SAT. Asegurese de que toda la informacion sea correcta.
            </p>
            <button class="btn btn-primary btn-lg" style="width:100%" @click="confirmSend" :disabled="reportes.isSubmitting">
              <span v-if="reportes.isSubmitting" class="loading-spinner"></span>
              <template v-else>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                Confirmar y Enviar
              </template>
            </button>
            <button class="btn btn-ghost" style="width:100%; margin-top:8px" @click="goBack">
              Volver a editar
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useCatalogosStore } from '../stores/catalogos'

const router = useRouter()
const route = useRoute()
const reportes = useReportesStore()
const catalogos = useCatalogosStore()
const mapContainer = ref<HTMLElement | null>(null)

let mapData: any = null

try {
  const raw = route.params.data as string
  mapData = JSON.parse(raw || '{}')
} catch { mapData = {} }

const data = ref(mapData)

const formattedDate = computed(() => {
  return new Date().toLocaleDateString('es-BO', { day: '2-digit', month: 'long', year: 'numeric' })
})

function formatDate(d: string) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'long', year: 'numeric' })
}

function formatTime(t: string) {
  if (!t) return ''
  const [h] = t.split(':')
  const hour = parseInt(h)
  if (hour < 12) return `${hour || 12}:00 AM`
  return `${hour === 12 ? 12 : hour - 12}:00 PM`
}

function getCategoriaNombre(id: number) {
  return catalogos.categorias.find(c => c.id_categoria === id)?.nombre || `Cat ${id}`
}

async function initMap() {
  if (!data.value.coordenada_lat || !data.value.coordenada_lon || !mapContainer.value) return
  try {
    const L = await import('leaflet')
    await nextTick()
    if (!mapContainer.value) return
    const map = L.map(mapContainer.value, { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false })
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19, subdomains: 'abcd'
    }).addTo(map)
    const lat = Number(data.value.coordenada_lat)
    const lon = Number(data.value.coordenada_lon)
    if (isNaN(lat) || isNaN(lon)) return
    const color = '#991b1b'
    const icon = L.divIcon({
      className: 'custom-marker',
      html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2.5px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    })
    L.marker([lat, lon], { icon }).addTo(map)
    map.setView([lat, lon], 16)
    setTimeout(() => map.invalidateSize(), 200)
  } catch (e) { console.error('Map error', e) }
}

onMounted(() => {
  catalogos.fetchCatalogs()
  setTimeout(() => initMap(), 300)
})

async function confirmSend() {
  const ok = await reportes.crearReporte({
    id_departamento: data.value.id_departamento,
    id_provincia: data.value.id_provincia,
    id_municipio: data.value.id_municipio,
    comunidad: data.value.comunidad,
    fecha_evento: data.value.fecha_evento,
    hora_evento: data.value.hora_evento,
    id_tipo_evento: data.value.id_tipo_evento,
    coordenada_lat: data.value.coordenada_lat,
    coordenada_lon: data.value.coordenada_lon,
    descripcion: data.value.descripcion,
    id_estado: 1,
    categoria_ids: data.value.categoria_ids || []
  }, data.value.imagenFile)
  if (ok) router.push('/')
}

function goBack() {
  router.back()
}
</script>

<style scoped>
.preview-page { max-width: 1100px; margin: 0 auto; }

.preview-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 24px;
  align-items: start;
}

.preview-document {
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.doc-header {
  background: linear-gradient(135deg, var(--primary-dark), var(--primary));
  color: white;
  padding: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.doc-header-top {
  display: flex;
  align-items: center;
  gap: 16px;
}

.doc-header h2 {
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.doc-header p {
  font-size: 11px;
  opacity: 0.8;
  margin-top: 2px;
}

.doc-date {
  font-size: 12px;
  opacity: 0.8;
}

.doc-section {
  padding: 20px 24px;
  border-bottom: 1px solid var(--gray-100);
}

.doc-section h3 {
  font-size: 13px;
  font-weight: 700;
  color: var(--gray-600);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--primary-100);
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
}

.doc-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.doc-field label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-400);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 4px;
}

.doc-field span {
  font-size: 14px;
  font-weight: 500;
  color: var(--gray-800);
}

.full-width { grid-column: 1 / -1; }

.coords-display {
  display: flex;
  gap: 16px;
  font-family: monospace;
  font-size: 13px;
  color: var(--primary);
  margin-bottom: 12px;
}

.map-preview {
  height: 200px;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--gray-100);
}

.photo-preview {
  border-radius: var(--radius);
  overflow: hidden;
}

.photo-preview img {
  width: 100%;
  max-height: 300px;
  object-fit: cover;
  display: block;
}

.cat-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.cat-tag {
  padding: 4px 12px;
  background: var(--primary-50);
  color: var(--primary);
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.doc-footer {
  padding: 20px 24px;
  background: var(--gray-50);
  text-align: center;
}

.status-line { margin-bottom: 12px; }

.doc-footer p {
  font-size: 11px;
  color: var(--gray-400);
  margin-top: 4px;
}

@media (max-width: 1024px) {
  .preview-layout { grid-template-columns: 1fr; }
  .preview-actions { order: -1; }
}
</style>
