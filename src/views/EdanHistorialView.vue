<template>
  <div class="edan-historial edan-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Evaluaciones EDAN</h1>
        <p class="page-subtitle">{{ isMunicipalUser ? 'Localidades del municipio: revise, apruebe, rechace o consolide' : 'Evaluacion de Danos y Analisis de Necesidades' }}</p>
      </div>
      <router-link to="/edan/nuevo" class="btn btn-primary" v-if="!isMunicipalUser">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Nueva Evaluacion
      </router-link>
    </div>

    <div class="filter-tabs edan-tabs" v-if="isMunicipalUser">
      <button
        v-for="t in tabs"
        :key="t.value"
        class="btn-filter"
        :class="{ active: tab === t.value }"
        @click="tab = t.value"
      >
        {{ t.label }}
      </button>
    </div>

    <UgrLocalidadesPanel v-if="isMunicipalUser && tab === 'localidades'" />

    <template v-if="!isMunicipalUser || tab === 'consolidados'">
      <div class="filter-tabs">
        <button v-for="tab2 in filterTabs" :key="tab2.value" class="btn-filter" :class="{ active: activeFilter === tab2.value }" @click="activeFilter = tab2.value">
          {{ tab2.label }}
          <span class="tab-count" v-if="tab2.count > 0">{{ tab2.count }}</span>
        </button>
      </div>

      <div v-if="store.isLoading" class="loading-area">
        <div class="loading-spinner" style="width:36px;height:36px"></div>
      </div>

      <div v-else-if="filteredEvaluaciones.length === 0" class="empty-state">
        <div class="empty-state-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <p class="empty-state-title">{{ activeFilter === 'todos' ? 'Sin evaluaciones' : 'Sin evaluaciones en este estado' }}</p>
        <p class="empty-state-text">{{ activeFilter === 'todos' ? 'Cree la primera evaluacion EDAN' : 'Intente con otro filtro' }}</p>
      </div>

      <div v-else class="cards-grid">
        <div v-for="e in filteredEvaluaciones" :key="e.idEdan" class="reporte-card" @click="$router.push(`/reportes/${e.idEdan}`)">
          <div class="card-top">
            <div class="card-badge" :class="getEstadoBadgeClass(typeof e.estado === 'string' ? e.estado : e.estado?.nombre)">
              <span class="badge-icon" v-html="getEstadoIcon(typeof e.estado === 'string' ? e.estado : e.estado?.nombre)"></span>
              {{ typeof e.estado === 'string' ? e.estado : e.estado?.nombre || 'Pendiente' }}
            </div>
            <span class="card-id">#{{ e.idEdan }}</span>
          </div>

          <div class="card-body">
            <h3 class="card-title">{{ e.municipio?.nombre || 'Sin municipio' }}</h3>
            <p class="card-type">{{ e.tipoEvento?.nombre || 'Sin tipo de evento' }}</p>
            <p class="card-date">{{ formatDate(e.fechaEvento || undefined) }} {{ e.horaEvento || '' }}</p>
          </div>

          <div class="card-stats">
            <div class="stat-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
              <span>{{ e.totalPoblacionAfectada || 0 }} pers.</span>
            </div>
            <div class="stat-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
              <span>{{ e.totalFamiliasAfectadas || 0 }} fam.</span>
            </div>
          </div>

          <div class="card-footer">
            <span class="card-location">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              {{ e.departamento?.nombre || '' }} / {{ e.provincia?.nombre || '' }}
            </span>
            <span class="card-arrow">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useEdanStore } from '../stores/edan'
import { useAuthStore } from '../stores/auth'
import UgrLocalidadesPanel from '../components/ugr/UgrLocalidadesPanel.vue'

const store = useEdanStore()
const auth = useAuthStore()
const isMunicipalUser = computed(() => auth.idRol === 6)
const activeFilter = ref('todos')
const tab = ref<'localidades' | 'consolidados'>(isMunicipalUser.value ? 'localidades' : 'consolidados')

const tabs = computed(() => [
  { label: 'Localidades', value: 'localidades' as const },
  { label: 'Consolidados', value: 'consolidados' as const }
])

onMounted(() => {
  store.loadEvaluaciones()
})

const filterTabs = computed(() => [
  { label: 'Todos', value: 'todos', count: store.evaluaciones.length },
  { label: 'Enviados', value: 'enviado', count: store.evaluaciones.filter(e => (typeof e.estado === 'string' ? e.estado : e.estado?.nombre)?.toLowerCase() === 'enviado').length },
  { label: 'En revision', value: 'en revision', count: store.evaluaciones.filter(e => (typeof e.estado === 'string' ? e.estado : e.estado?.nombre)?.toLowerCase().includes('revision')).length },
  { label: 'Aprobados', value: 'aprobado', count: store.evaluaciones.filter(e => (typeof e.estado === 'string' ? e.estado : e.estado?.nombre)?.toLowerCase() === 'aprobado').length },
  { label: 'Rechazados', value: 'rechazado', count: store.evaluaciones.filter(e => (typeof e.estado === 'string' ? e.estado : e.estado?.nombre)?.toLowerCase() === 'rechazado').length }
])

const filteredEvaluaciones = computed(() => {
  if (activeFilter.value === 'todos') return store.evaluaciones
  return store.evaluaciones.filter(e => {
    const estado = (typeof e.estado === 'string' ? e.estado : e.estado?.nombre?.toLowerCase()) || ''
    if (activeFilter.value === 'en revision') return estado.includes('revision')
    return estado === activeFilter.value
  })
})

function getEstadoBadgeClass(nombre?: string): string {
  const n = (nombre || '').toLowerCase()
  if (n === 'enviado') return 'badge-enviado'
  if (n.includes('revision')) return 'badge-revision'
  if (n === 'aprobado') return 'badge-aprobado'
  if (n === 'rechazado') return 'badge-rechazado'
  if (n === 'cerrado') return 'badge-cerrado'
  return 'badge-enviado'
}

function getEstadoIcon(nombre?: string): string {
  const n = (nombre || '').toLowerCase()
  if (n === 'enviado') return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>'
  if (n.includes('revision')) return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>'
  if (n === 'aprobado') return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
  if (n === 'rechazado') return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>'
  if (n === 'cerrado') return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>'
  return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
}

function formatDate(d?: string) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}
</script>

<style scoped>
.edan-historial { max-width: 1200px; margin: 0 auto; }
.loading-area { display: flex; justify-content: center; padding: 60px; }

.filter-tabs {
  display: flex; gap: 4px; margin-bottom: 20px;
  background: var(--white); border-radius: var(--radius-md); padding: 4px;
  border: 1px solid var(--gray-100); box-shadow: var(--shadow-sm);
  overflow-x: auto;
}

.edan-tabs .btn-filter[class*="active"] {
  background: var(--primary);
  color: #fff;
}

.cards-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px; padding-bottom: 24px;
}

.reporte-card {
  background: var(--white); border-radius: var(--radius-md);
  border: 1px solid var(--gray-100); overflow: hidden;
  box-shadow: var(--shadow-sm); transition: var(--transition);
  cursor: pointer; display: flex; flex-direction: column;
}
.reporte-card:hover {
  box-shadow: var(--shadow-md); transform: translateY(-2px);
  border-color: var(--primary-200);
}

.card-top {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 16px; border-bottom: 1px solid var(--gray-50);
  background: var(--gray-50);
}
.card-badge {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 10px; border-radius: 12px;
  font-size: 11px; font-weight: 700; letter-spacing: 0.02em;
}
.badge-icon { display: flex; align-items: center; }
.badge-enviado { background: var(--primary-100); color: var(--primary-light); }
.badge-revision { background: var(--warning-light); color: var(--warning); }
.badge-aprobado { background: var(--success-light); color: var(--success); }
.badge-rechazado { background: var(--danger-light); color: var(--danger); }
.badge-cerrado { background: var(--gray-100); color: var(--gray-500); }

.card-id {
  font-family: monospace; font-size: 13px; font-weight: 600;
  color: var(--gray-400);
}

.card-body { padding: 16px; }
.card-title { font-size: 16px; font-weight: 700; color: var(--gray-900); margin-bottom: 4px; }
.card-type { font-size: 13px; font-weight: 600; color: var(--primary); margin-bottom: 2px; }
.card-date { font-size: 12px; color: var(--gray-400); }

.card-stats {
  display: flex; gap: 16px; padding: 0 16px 12px;
}
.stat-item {
  display: flex; align-items: center; gap: 6px;
  font-size: 12px; color: var(--gray-500);
}
.stat-item svg { color: var(--primary); }

.card-footer {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 16px; background: var(--gray-50);
  border-top: 1px solid var(--gray-100);
}
.card-location {
  display: flex; align-items: center; gap: 4px;
  font-size: 11px; color: var(--gray-400);
}
.card-arrow { color: var(--gray-300); transition: var(--transition); }
.reporte-card:hover .card-arrow { color: var(--primary); transform: translateX(2px); }

@media (max-width: 768px) {
  .cards-grid { grid-template-columns: 1fr; }
}
.edan-theme { }
</style>
