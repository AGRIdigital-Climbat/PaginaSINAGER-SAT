<template>
  <div class="consolidado-page edan-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">EDAN consolidado</h1>
        <p class="page-subtitle">EDANs consolidados del municipio: revise, descargue o administre documentos</p>
      </div>
      <div class="header-actions">
        <button v-if="auth.idRol === 6" class="btn btn-secondary" @click="load">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 11-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
          Actualizar
        </button>
      </div>
    </div>

    <div class="search-bar">
      <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <input
        v-model="query"
        type="text"
        placeholder="Buscar código, municipio, departamento o tipo..."
        class="search-input"
      />
    </div>

    <div v-if="loading" class="loading-area">
      <div class="loading-spinner" style="width: 36px; height: 36px"></div>
    </div>

    <div v-else-if="loadError" class="empty-state">
      <div class="empty-state-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      </div>
      <p class="empty-state-title">No se pudo cargar</p>
      <p class="empty-state-text">{{ loadError }}</p>
    </div>

    <div v-else-if="filtered.length === 0" class="empty-state">
      <div class="empty-state-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      </div>
      <p class="empty-state-title">{{ query.trim() ? 'Sin resultados para la búsqueda' : 'No hay EDANs en este municipio' }}</p>
      <p class="empty-state-text">{{ query.trim() ? 'Intente con otro término' : 'Los EDANs consolidados aparecerán aquí' }}</p>
    </div>

    <div v-else class="cards-list">
      <div
        v-for="e in filtered"
        :key="e.idEdan"
        class="edan-card"
        @click="router.push(`/sinagersat/edanmunicipal/consolidado/${e.idEdan}`)"
      >
        <div class="card-row-top">
          <span class="estado-dot" :style="{ background: estadoColor(e) }"></span>
          <span class="card-tipo">{{ tipoEvento(e) || codigo(e) }}</span>
          <span class="card-badge" :class="estadoBadgeClass(estadoNombre(e))">
            {{ estadoNombre(e) }}
          </span>
          <svg class="chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </div>
        <div class="card-codigo">{{ codigo(e) }}</div>
        <div v-if="ubicacion(e)" class="card-row-meta">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <span>{{ ubicacion(e) }}</span>
        </div>
        <div class="card-row-meta">
          <span class="meta-item" v-if="localidades(e) !== 0">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>
            {{ localidades(e) }} localidad{{ localidades(e) === 1 ? '' : 'es' }}
          </span>
          <span v-if="localidades(e) !== 0 && fechaLegible(e)" class="meta-sep">·</span>
          <span v-if="fechaLegible(e)" class="meta-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            {{ fechaLegible(e) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { edanV2Service } from '../api/edanV2'
import { useEstadosEdan } from '../composables/useEstadosEdan'

const router = useRouter()
const auth = useAuthStore()
const { color: estadoColorDinamico, badgeClass: estadoBadgeClass, cargar: cargarEstados } = useEstadosEdan()

const edanes = ref<any[]>([])
const query = ref('')
const loading = ref(true)
const loadError = ref('')

function safeStr(v: any, fallback = ''): string {
  if (v == null) return fallback
  if (typeof v === 'string') return v
  if (typeof v === 'object' && v != null) return String(v.nombre ?? v.name ?? fallback)
  return String(v)
}

function estadoNombre(e: any): string {
  const s = e.estado
  if (s == null) return 'Sin estado'
  if (typeof s === 'string') return s
  return safeStr(s.nombre ?? s.label, 'Sin estado')
}

function tipoEvento(e: any): string {
  return safeStr(e.tipoEvento?.nombre ?? e.tipoEventoNombre ?? e.tipoEvento?.name ?? '')
}

function codigo(e: any): string {
  return safeStr(e.codigoEdan ?? e.codigo_edan, 'Sin código')
}

function municipio(e: any): string {
  return safeStr(e.municipio?.nombre ?? e.municipioNombre ?? e.municipio?.name ?? '')
}

function departamento(e: any): string {
  return safeStr(e.departamento?.nombre ?? e.departamentoNombre ?? e.departamento?.name ?? '')
}

function ubicacion(e: any): string {
  return [municipio(e), departamento(e)].filter(s => s.trim().length > 0).join(', ')
}

function localidades(e: any): number {
  const n = Number(e.totalLocalidades ?? e.num_localidades ?? e.localidades?.length ?? 0)
  return isFinite(n) ? n : 0
}

function estadoColor(e: any): string {
  return estadoColorDinamico(estadoNombre(e))
}

function formatFecha(fecha: string, hora?: string): string {
  let f = ''
  if (fecha) {
    try {
      const dt = new Date(fecha)
      if (!isNaN(dt.getTime())) {
        f = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`
      } else {
        f = fecha
      }
    } catch {
      f = fecha
    }
  }
  let h = ''
  if (hora) {
    const t = String(hora).trim()
    if (/^\d{1,2}:\d{2}/.test(t)) h = t.slice(0, 5)
    else h = t
  }
  if (f && h) return `${f} ${h}`
  return f || h
}

function fechaLegible(e: any): string {
  return formatFecha(e.fechaEvento ?? e.fecha_evento ?? '', e.horaEvento ?? e.hora_evento ?? '')
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return edanes.value
  return edanes.value.filter((e) => {
    const needle = [
      codigo(e),
      municipio(e),
      departamento(e),
      tipoEvento(e)
    ].join(' ').toLowerCase()
    return needle.includes(q)
  })
})

async function load() {
  loading.value = true
  loadError.value = ''
  const idMunicipio = auth.idMunicipio
  if (!idMunicipio) {
    loadError.value = 'Su usuario no tiene un municipio asignado.'
    loading.value = false
    return
  }
  try {
    edanes.value = await edanV2Service.misReportes()
  } catch (e: any) {
    loadError.value = e.response?.data?.detail || e.message || 'Error al cargar los EDANs del municipio.'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  cargarEstados()
  load()
})
</script>

<style scoped>
.consolidado-page { max-width: 720px; margin: 0 auto; }

.search-bar {
  position: relative;
  margin-bottom: 16px;
}
.search-bar .search-icon {
  position: absolute;
  left: 13px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--gray-400);
  transition: color 0.15s;
}
.search-bar:focus-within .search-icon {
  color: var(--primary);
}
.search-input {
  width: 100%;
  padding: 10px 14px 10px 40px;
  font-size: 14px;
  font-family: inherit;
  border: 1.5px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--white);
  color: var(--gray-900);
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.search-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(26,54,93,0.08); }

.loading-area { display: flex; justify-content: center; padding: 60px 0; }

.empty-state {
  text-align: center;
  padding: 60px 16px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-lg);
}
.empty-state-icon { color: var(--gray-300); }
.empty-state-title { font-size: 15px; font-weight: 600; color: var(--gray-700); margin-top: 12px; }
.empty-state-text { font-size: 13px; color: var(--gray-400); margin-top: 4px; }

.cards-list { display: flex; flex-direction: column; gap: 8px; }

.edan-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 16px;
  cursor: pointer;
  transition: box-shadow 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
}
.edan-card:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--primary-200);
  transform: translateY(-1px);
}
.edan-card:active {
  transform: translateY(0);
  box-shadow: var(--shadow-sm);
}

.card-row-top { display: flex; align-items: center; gap: 10px; }
.estado-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(255,255,255,0.8);
}
.card-tipo {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--gray-900);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card-badge {
  flex-shrink: 0;
  font-size: 11px;
  letter-spacing: 0.02em;
}
.chevron {
  color: var(--gray-300);
  flex-shrink: 0;
  transition: color 0.15s, transform 0.15s;
}
.edan-card:hover .chevron {
  color: var(--primary);
  transform: translateX(2px);
}

.card-codigo {
  padding-left: 20px;
  margin-top: 4px;
  font-size: 12px;
  font-weight: 500;
  color: var(--gray-500);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-row-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-left: 20px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--gray-500);
  min-width: 0;
}
.card-row-meta svg { flex-shrink: 0; opacity: 0.7; }
.card-row-meta span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.meta-item { display: inline-flex; align-items: center; gap: 4px; }
.meta-sep { color: var(--gray-300); }
</style>