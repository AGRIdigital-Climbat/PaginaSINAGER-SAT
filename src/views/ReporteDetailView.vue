<template>
  <div class="detail-page" v-if="reporte">
    <div class="page-header">
      <div>
        <h1 class="page-title">Detalle del Reporte #{{ reporte.id_reporte }}</h1>
        <p class="page-subtitle">{{ reporte.comunidad }} - {{ formatDate(reporte.fecha_evento) }}</p>
      </div>
      <div style="display:flex; gap:8px">
        <router-link to="/reportes" class="btn btn-secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Volver
        </router-link>
        <button v-if="reporte.id_reporte" class="btn btn-danger btn-sm" @click="confirmDelete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
          Eliminar
        </button>
      </div>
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
                <p>REA - SINAGER SAT</p>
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
              <img :src="imageUrl" alt="Evidencia" @error="imgError = true" v-if="!imgError" />
              <p v-else style="color:var(--gray-400);font-size:13px">Imagen no disponible</p>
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
      <router-link to="/reportes" class="btn btn-secondary" style="margin-top:16px">Volver al historial</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { reportesService } from '../api/reportes'
import { getEstadoBadgeClass } from '../utils/estados'
import type { ReporteResumen } from '../types'

const route = useRoute()
const router = useRouter()
const reportes = useReportesStore()
const auth = useAuthStore()
const mapContainer = ref<HTMLElement | null>(null)
const imgError = ref(false)

const reporte = ref<ReporteResumen | null>(null)
const loadError = ref('')
const isLoading = ref(true)

const imageUrl = computed(() => {
  if (!reporte.value?.fotografia) return ''
  return `https://showed-hockey-tag-klein.trycloudflare.com/api/v1/upload/descargar/${encodeURIComponent(reporte.value.fotografia)}`
})

onMounted(async () => {
  const id = Number(route.params.id)

  const fromStore = reportes.reportes.find(r => r.id_reporte === id)
  if (fromStore) {
    reporte.value = fromStore
    isLoading.value = false
    if (reporte.value.coordenada_lat && reporte.value.coordenada_lon) {
      await nextTick()
      initMap()
    }
    return
  }

  if (!auth.userId) {
    loadError.value = 'Usuario no autenticado'
    isLoading.value = false
    return
  }

  try {
    const data = await reportesService.getMisReportes(auth.userId)
    reporte.value = data.find(r => r.id_reporte === id) || null
    if (!reporte.value) {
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
    if (ok) router.push('/reportes')
  }
}
</script>

<style scoped>
.detail-page { max-width: 1100px; margin: 0 auto; }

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
</style>
