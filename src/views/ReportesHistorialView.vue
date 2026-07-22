<template>
  <div class="historial-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Historial de Reportes</h1>
        <p class="page-subtitle">{{ isMunicipalUser ? 'Reportes de su municipio' : 'Todos sus reportes de eventos adversos' }}</p>
      </div>
      <router-link to="/reportes/nuevo" class="btn btn-primary">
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
              <router-link :to="`/reportes/${r.id_reporte}`" class="btn btn-ghost btn-sm">
                Ver
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
              </router-link>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { getEstadoBadgeClass } from '../utils/estados'

const reportes = useReportesStore()
const auth = useAuthStore()
const searchInput = ref('')

const isMunicipalUser = computed(() => auth.idRol === 6)

const filterTabs = computed(() => [
  { label: 'Todos', value: 'todos' as const, count: reportes.reportesPorEstado.total },
  { label: 'Enviados', value: 'pendiente' as const, count: reportes.reportesPorEstado.pendientes },
  { label: 'En revision', value: 'revision' as const, count: reportes.reportesPorEstado.revision },
  { label: 'Aprobados', value: 'aprobado' as const, count: reportes.reportesPorEstado.aprobados },
  { label: 'Cerrados', value: 'cerrado' as const, count: reportes.reportesPorEstado.cerrados },
  { label: 'Rechazados', value: 'rechazado' as const, count: reportes.reportesPorEstado.rechazados }
])

onMounted(() => {
  reportes.loadReportes()
})

let searchTimeout: ReturnType<typeof setTimeout>
function onSearch() {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    reportes.setSearch(searchInput.value)
  }, 300)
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
  margin-bottom: 20px;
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

@media (max-width: 768px) {
  .filter-tabs { overflow-x: auto; }
  .search-box { width: 100%; }
  .search-input { width: 100%; }

  .reports-table-container { overflow-x: auto; }
  .reports-table { min-width: 600px; }
}
</style>
