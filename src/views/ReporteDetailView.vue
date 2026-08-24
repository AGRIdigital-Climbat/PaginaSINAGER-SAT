<template>
  <div class="detail-page rea-theme" v-if="reporte">
    <div class="page-header">
      <div>
        <h1 class="page-title">Detalle del Reporte #{{ reporte.id_reporte }}</h1>
        <p class="page-subtitle">{{ reporte.comunidad }} - {{ formatDate(reporte.fecha_evento) }}</p>
      </div>
      <div style="display:flex; gap:8px; align-items:center">
        <span v-if="loadingEstado" class="btn btn-sm btn-secondary" style="opacity:0.6;cursor:not-allowed">Procesando...</span>
        <template v-if="!loadingEstado && auth.idRol === 6">
          <button class="btn btn-sm btn-success" @click="handleCrearEdan">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            Crear EDAN
          </button>
          <button class="btn btn-sm btn-danger" @click="handleRechazar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            Rechazado
          </button>
        </template>
        <button
          v-if="reporte.id_usuario === auth.userId"
          class="btn btn-sm btn-primary"
          @click="handleEdit"
        >
          Editar
        </button>
        <router-link to="/app/reportes" class="btn btn-secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Volver
        </router-link>
        <button v-if="reporte.id_reporte" class="btn btn-danger btn-sm" @click="confirmDelete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
          Eliminar
        </button>
      </div>
    </div>

    <div v-if="estadoError" class="alert-error">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      {{ estadoError }}
    </div>

    <div class="detail-layout">
      <div class="detail-main">
        <div class="detail-document">
          <div class="doc-header">
            <div class="doc-header-top">
              <svg width="36" height="36" viewBox="0 0 48 48" fill="none">
                <rect width="48" height="48" rx="12" fill="rgba(255,255,255,0.2)"/>
                <path d="M12 24C12 17.4 17.4 12 24 12s12 5.4 12 12-5.4 12-12 12" stroke="white" stroke-width="3" stroke-linecap="round"/>
                <path d="M24 18v12M18 24h12" stroke="white" stroke-width="3" stroke-linecap="round"/>
              </svg>
              <div>
                <h2>REPORTE DE EVENTO ADVERSO</h2>
                <p>Eventos Adversos - SINAGER SAT</p>
              </div>
            </div>
            <div class="doc-badges">
              <span class="badge" :class="getEstadoBadgeClass(reporte.estado?.nombre)">{{ reporte.estado?.nombre || 'Pendiente' }}</span>
            </div>
          </div>

          <div class="doc-section">
            <h3><span class="section-num">01</span> Ubicacion</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Departamento</label><span>{{ reporte.departamento?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Provincia</label><span>{{ reporte.provincia?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Municipio</label><span>{{ reporte.municipio?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Comunidad</label><span>{{ reporte.comunidad }}</span></div>
            </div>
          </div>

          <div class="doc-section">
            <h3><span class="section-num">02</span> Datos del Evento</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Tipo de Evento</label><span>{{ reporte.tipo_evento?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Fecha</label><span>{{ formatDate(reporte.fecha_evento) }}</span></div>
              <div class="doc-field"><label>Hora</label><span>{{ formatTime(reporte.hora_evento) }}</span></div>
              <div class="doc-field full-width" v-if="reporte.descripcion">
                <label>Descripcion</label>
                <span>{{ reporte.descripcion }}</span>
              </div>
            </div>
          </div>

          <div class="doc-section" v-if="reporte.coordenada_lat && reporte.coordenada_lon">
            <h3><span class="section-num">03</span> Coordenadas GPS</h3>
            <div class="coords-display">
              <span>Lat: {{ Number(reporte.coordenada_lat).toFixed(6) }}</span>
              <span>Lon: {{ Number(reporte.coordenada_lon).toFixed(6) }}</span>
            </div>
            <div class="map-preview" ref="mapContainer"></div>
          </div>

          <div class="doc-section" v-if="reporte.fotografia">
            <h3><span class="section-num">04</span> Evidencia Fotografica</h3>
            <div class="photo-preview">
              <img :src="imageBlobUrl" alt="Evidencia" @error="imgError = true" v-if="imageBlobUrl && !imgError" />
              <p v-else style="color:var(--gray-400);font-size:13px">Imagen no disponible</p>
            </div>
          </div>

          <div class="doc-section" v-if="localityPhotos.length">
            <h3><span class="section-num">04</span> Fotografías de las secciones</h3>
            <div class="locality-photos">
              <div v-for="(photo, index) in localityPhotos" :key="`${photo.url}-${index}`" class="locality-photo">
                <img :src="photo.url" :alt="`Fotografía de ${photo.label}`" />
                <span>{{ photo.label }}</span>
              </div>
            </div>
          </div>

          <div class="doc-section" v-if="reporte.categorias?.length">
            <h3><span class="section-num">05</span> Categorias de Afectacion</h3>
            <div class="cat-tags">
              <span v-for="cat in reporte.categorias" :key="cat.id_categoria" class="cat-tag">{{ cat.nombre }}</span>
            </div>
          </div>

          <div class="doc-footer">
            <p>SINAGER-SAT - Verificacion de datos</p>
            <p v-if="reporte.fecha_reporte">Fecha de reporte: {{ formatDate(reporte.fecha_reporte) }}</p>
          </div>
        </div>
      </div>

      <div class="detail-sidebar">
        <div class="card">
          <div class="card-body">
            <h3 style="font-size:14px;font-weight:700;margin-bottom:16px;color:var(--gray-800)">Informacion del Reporte</h3>
            <div class="info-rows">
              <div class="info-row">
                <span class="info-label">ID Reporte</span>
                <span class="info-value">#{{ reporte.id_reporte }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Estado</span>
                <span class="badge" :class="getEstadoBadgeClass(reporte.estado?.nombre)">{{ reporte.estado?.nombre || 'Pendiente' }}</span>
              </div>
              <div class="info-row" v-if="reporte.usuario">
                <span class="info-label">Reportado por</span>
                <span class="info-value">{{ reporte.usuario?.nombre }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">Fecha Evento</span>
                <span class="info-value">{{ formatDate(reporte.fecha_evento) }}</span>
              </div>
              <div class="info-row" v-if="reporte.fecha_reporte">
                <span class="info-label">Fecha Reporte</span>
                <span class="info-value">{{ formatDate(reporte.fecha_reporte) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div v-else-if="isLoading" class="loading-page">
    <div class="loading-spinner" style="width:40px;height:40px"></div>
  </div>

  <div v-else class="loading-page">
    <div style="text-align:center">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
      <p style="margin-top:12px;font-size:14px;color:var(--gray-500)">{{ loadError || 'Reporte no encontrado' }}</p>
      <router-link to="/app/reportes" class="btn btn-secondary" style="margin-top:16px">Volver al historial</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'
import { reportesService } from '../api/reportes'
import { edanLocalidadesService } from '../api/edanLocalidades'
import { getEstadoBadgeClass } from '../utils/estados'
import type { ReporteResumen } from '../types'
import api from '../api/config'

const route = useRoute()
const router = useRouter()
const reportes = useReportesStore()
const auth = useAuthStore()
const catalogos = useCatalogosStore()
const mapContainer = ref<HTMLElement | null>(null)
const imgError = ref(false)
const imageBlobUrl = ref('')
const localityPhotos = ref<Array<{ label: string; url: string }>>([])
const loadingEstado = ref(false)
const estadoError = ref('')

const reporte = ref<ReporteResumen | null>(null)
const loadError = ref('')
const isLoading = ref(true)

const loadImage = async () => {
  if (!reporte.value?.fotografia) return
  imgError.value = false
  try {
    const url = `/upload/descargar/${encodeURIComponent(reporte.value.fotografia)}`
    const response = await api.get(url, { responseType: 'blob' })
    if (imageBlobUrl.value) URL.revokeObjectURL(imageBlobUrl.value)
    imageBlobUrl.value = URL.createObjectURL(response.data)
  } catch {
    imgError.value = true
  }
}

async function loadLocalityPhotos() {
  const idLocalidad = (reporte.value as any)?.idEdanLocalidad
  if (!idLocalidad) return
  const sections = [
    ['Salud', 'salud-establecimientos'],
    ['Viales', 'danos-viales'],
    ['Infraestructura pública', 'danos-infra-publica'],
    ['Servicios básicos', 'servicios-basicos'],
    ['Educación', 'unidades-educativas'],
    ['Vivienda', 'danos-vivienda'],
    ['Agricultura', 'danos-agricultura'],
    ['Pecuario', 'danos-pecuarios'],
    ['Infraestructura productiva', 'infra-productiva']
  ]
  const photos: Array<{ label: string; url: string }> = []
  const results = await Promise.all(sections.map(async ([label, section]) => {
    try { return { label, items: await edanLocalidadesService.getSection(idLocalidad, section) } } catch { return { label, items: [] } }
  }))
  for (const result of results) {
    for (const item of result.items as any[]) {
      const photo = item.fotografia
      if (!photo) continue
      try {
        if (String(photo).startsWith('data:') || String(photo).startsWith('http')) {
          photos.push({ label: result.label, url: photo })
        } else {
          const response = await api.get(`/upload/descargar/${encodeURIComponent(photo)}`, { responseType: 'blob' })
          photos.push({ label: result.label, url: URL.createObjectURL(response.data) })
        }
      } catch { /* unavailable photo */ }
    }
  }
  localityPhotos.value = photos
}

async function autoChangeToRevision() {
  if (auth.idRol !== 6) return
  if (!reporte.value) return
  const estadoActual = reporte.value.estado?.nombre?.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (estadoActual !== 'enviado') return

  await catalogos.fetchCatalogs()
  const estadoRevision = catalogos.estados.find(e =>
    e.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === 'en revision'
  )
  if (!estadoRevision) {
    estadoError.value = 'No se encontro el estado En revision'
    return
  }

  loadingEstado.value = true
  const ok = await reportes.cambiarEstado(reporte.value.id_reporte, estadoRevision.id_estado)
  loadingEstado.value = false

  if (ok) {
    reporte.value.estado = estadoRevision
    reporte.value.id_estado = estadoRevision.id_estado
  } else {
    estadoError.value = 'No se pudo cambiar el estado a En revision'
  }
}

onMounted(async () => {
  const id = Number(route.params.id)

  // Locality reports are stored in EDAN_LOCALIDADES, including drafts.
  await reportes.loadReportes()
  const fromStore = reportes.reportes.find(r => r.id_reporte === id)
  if (fromStore) {
    reporte.value = fromStore
    loadImage()
    loadLocalityPhotos()
    await autoChangeToRevision()
    isLoading.value = false
    if (reporte.value.coordenada_lat && reporte.value.coordenada_lon) {
      await nextTick()
      initMap()
    }
    return
  }

  try {
    const data = await reportesService.getById(id)
    if (data) {
      reporte.value = data as ReporteResumen
      loadImage()
      loadLocalityPhotos()
      await autoChangeToRevision()
    } else {
      loadError.value = `Reporte #${id} no encontrado`
    }
  } catch (e: any) {
    loadError.value = e.response?.data?.detail || 'Error al cargar el reporte'
  } finally {
    isLoading.value = false
  }

  if (reporte.value?.coordenada_lat && reporte.value?.coordenada_lon) {
    await nextTick()
    setTimeout(() => initMap(), 300)
  }
})

async function initMap() {
  if (!reporte.value?.coordenada_lat || !reporte.value?.coordenada_lon || !mapContainer.value) return
  try {
    const L = await import('leaflet')
    await nextTick()
    if (!mapContainer.value) return
    const lat = Number(reporte.value.coordenada_lat)
    const lon = Number(reporte.value.coordenada_lon)
    if (isNaN(lat) || isNaN(lon)) return
    const map = L.map(mapContainer.value, { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false })
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', { maxZoom: 19, subdomains: 'abcd' }).addTo(map)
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
  } catch (e) { console.error(e) }
}

function formatDate(d?: string) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'long', year: 'numeric' })
}

function formatTime(t?: string) {
  if (!t) return '-'
  const parts = t.split(':')
  const hour = parseInt(parts[0])
  const min = parts[1] || '00'
  if (hour < 12) return `${hour || 12}:${min} AM`
  return `${hour === 12 ? 12 : hour - 12}:${min} PM`
}

async function confirmDelete() {
  if (!reporte.value?.id_reporte) return
  if (confirm('Esta seguro que desea eliminar este reporte?')) {
    const ok = await reportes.eliminarReporte(reporte.value.id_reporte)
    if (ok) router.push('/app/reportes')
  }
}

function handleEdit() {
  if (!reporte.value?.id_reporte) return
  sessionStorage.setItem('localidad_edit', JSON.stringify(reporte.value))
  router.push({ name: 'reporte-nuevo', query: { editar: String(reporte.value.id_reporte) } })
}

async function handleCrearEdan() {
  if (!reporte.value?.id_reporte) return
  if (!confirm('Se creara una evaluacion EDAN para este reporte. El estado cambiara a Aprobado. Desea continuar?')) return

  await catalogos.fetchCatalogs()
  const estadoAprobado = catalogos.estados.find(e => e.nombre.toLowerCase() === 'aprobado')
  if (!estadoAprobado) {
    estadoError.value = 'No se encontro el estado Aprobado'
    return
  }

  loadingEstado.value = true
  const ok = await reportes.cambiarEstado(reporte.value.id_reporte, estadoAprobado.id_estado)
  loadingEstado.value = false

  if (ok) {
    reporte.value.estado = estadoAprobado
    reporte.value.id_estado = estadoAprobado.id_estado
    const query: Record<string, string> = { from: 'reporte' }
    if (reporte.value.id_tipo_evento) query.tipo_evento = String(reporte.value.id_tipo_evento)
    if (reporte.value.fecha_evento) query.fecha = reporte.value.fecha_evento
    if (reporte.value.hora_evento) query.hora = reporte.value.hora_evento
    if (reporte.value.coordenada_lat) query.lat = String(reporte.value.coordenada_lat)
    if (reporte.value.coordenada_lon) query.lon = String(reporte.value.coordenada_lon)
    if (reporte.value.comunidad) query.comunidad = reporte.value.comunidad
    if (reporte.value.id_departamento) query.id_departamento = String(reporte.value.id_departamento)
    if (reporte.value.id_provincia) query.id_provincia = String(reporte.value.id_provincia)
    if (reporte.value.id_municipio) query.id_municipio = String(reporte.value.id_municipio)
    router.push({ name: 'edan-nuevo', query })
  } else {
    estadoError.value = reportes.error || 'No se pudo cambiar el estado a Aprobado'
  }
}

async function handleRechazar() {
  if (!reporte.value?.id_reporte) return
  if (!confirm('Se rechazara este reporte. Esta accion no se puede deshacer. Desea continuar?')) return

  await catalogos.fetchCatalogs()
  const estadoRechazado = catalogos.estados.find(e => e.nombre.toLowerCase() === 'rechazado')
  if (!estadoRechazado) {
    estadoError.value = 'No se encontro el estado Rechazado'
    return
  }

  loadingEstado.value = true
  const ok = await reportes.cambiarEstado(reporte.value.id_reporte, estadoRechazado.id_estado)
  loadingEstado.value = false

  if (ok) {
    reporte.value.estado = estadoRechazado
    reporte.value.id_estado = estadoRechazado.id_estado
  } else {
    estadoError.value = reportes.error || 'No se pudo cambiar el estado a Rechazado'
  }
}
</script>

<style scoped>
.detail-page { max-width: 1100px; margin: 0 auto; }

.alert-error {
  display: flex; align-items: center; gap: 8px;
  padding: 12px 16px; border-radius: var(--radius);
  background: #fef2f2; border: 1px solid #fecaca;
  color: #dc2626; font-size: 13px; font-weight: 600;
  margin-bottom: 16px;
}

.btn-success {
  background: #16a34a; color: white;
}
.btn-success:hover { background: #15803d; }

.btn-sm {
  padding: 6px 12px; font-size: 12px; font-weight: 600;
  border-radius: var(--radius); border: none; cursor: pointer;
  display: inline-flex; align-items: center; gap: 6px;
  transition: var(--transition);
}

.detail-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 24px;
  align-items: start;
}

.detail-document {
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

.doc-header h2 { font-size: 16px; font-weight: 800; }
.doc-header p { font-size: 11px; opacity: 0.8; margin-top: 2px; }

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

.doc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }

.doc-field label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-400);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 4px;
}

.doc-field span { font-size: 14px; font-weight: 500; color: var(--gray-800); }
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

.photo-preview { border-radius: var(--radius); overflow: hidden; }
.photo-preview img { width: 100%; max-height: 300px; object-fit: cover; display: block; }
.locality-photos { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
.locality-photo { overflow: hidden; border: 1px solid var(--gray-200); border-radius: var(--radius); background: var(--gray-50); }
.locality-photo img { width: 100%; height: 150px; object-fit: cover; display: block; }
.locality-photo span { display: block; padding: 8px 10px; font-size: 11px; color: var(--gray-600); font-weight: 600; }

.cat-tags { display: flex; flex-wrap: wrap; gap: 6px; }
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

.doc-footer p { font-size: 11px; color: var(--gray-400); margin-top: 4px; }

.info-rows { display: flex; flex-direction: column; gap: 12px; }

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.info-label { font-size: 13px; color: var(--gray-500); }
.info-value { font-size: 13px; font-weight: 600; color: var(--gray-800); }

.loading-page {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 60vh;
}

@media (max-width: 1024px) {
  .detail-layout { grid-template-columns: 1fr; }
  .detail-sidebar { order: -1; }
}
.rea-theme { --primary: #991B1B; --primary-light: #C0392B; --primary-dark: #7F1D1D; --primary-50: #FEF2F2; --primary-100: #FEE2E2; --primary-200: #FECACA; }
</style>
