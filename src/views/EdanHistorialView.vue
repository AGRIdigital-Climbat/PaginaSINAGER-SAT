<template>
  <div class="edan-historial">
    <div class="page-header">
      <div>
        <h1 class="page-title">Evaluaciones EDAN</h1>
        <p class="page-subtitle">{{ isMunicipalUser ? 'Evaluaciones de su municipio' : 'Evaluacion de Danos y Analisis de Necesidades' }}</p>
      </div>
      <router-link to="/edan/nuevo" class="btn btn-primary">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Nueva Evaluacion
      </router-link>
    </div>

    <div v-if="store.isLoading" class="loading-area">
      <div class="loading-spinner" style="width:36px;height:36px"></div>
    </div>

    <div v-else-if="store.evaluaciones.length === 0" class="empty-state">
      <div class="empty-state-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      </div>
      <p class="empty-state-title">Sin evaluaciones</p>
      <p class="empty-state-text">Cree la primera evaluacion EDAN</p>
    </div>

    <div v-else class="reports-table-container">
      <table class="reports-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Municipio</th>
            <th>Tipo Evento</th>
            <th>Fecha</th>
            <th>Afectados</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in store.evaluaciones" :key="e.id_edan" class="report-row">
            <td><span class="row-id">#{{ e.id_edan }}</span></td>
            <td><span class="row-community">{{ e.municipio?.nombre || '-' }}</span></td>
            <td><span class="row-type">{{ e.tipoEvento?.nombre || '-' }}</span></td>
            <td><span class="row-date">{{ formatDate(e.fechaEvento) }}</span></td>
            <td><span class="row-type">{{ e.totalPoblacionAfectada || 0 }} pers.</span></td>
            <td><span class="badge" :class="getEstadoBadgeClass(e.estado?.nombre)">{{ e.estado?.nombre || 'Pendiente' }}</span></td>
            <td>
              <router-link :to="`/edan/${e.id_edan}`" class="btn btn-ghost btn-sm">
                Ver <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
              </router-link>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useEdanStore } from '../stores/edan'
import { useAuthStore } from '../stores/auth'
import { getEstadoBadgeClass } from '../utils/estados'

const store = useEdanStore()
const auth = useAuthStore()
const isMunicipalUser = computed(() => auth.idRol === 6)

onMounted(() => {
  store.loadEvaluaciones()
})

function formatDate(d?: string) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}
</script>

<style scoped>
.edan-historial { max-width: 1200px; margin: 0 auto; }
.loading-area { display: flex; justify-content: center; padding: 60px; }
.reports-table-container { background: var(--white); border-radius: var(--radius-md); box-shadow: var(--shadow-sm); border: 1px solid var(--gray-100); overflow: hidden; }
.reports-table { width: 100%; border-collapse: collapse; }
.reports-table thead { background: var(--gray-50); border-bottom: 1px solid var(--gray-100); }
.reports-table th { padding: 12px 16px; text-align: left; font-size: 11px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: 0.04em; }
.reports-table td { padding: 14px 16px; border-bottom: 1px solid var(--gray-50); }
.report-row { transition: var(--transition); }
.report-row:hover { background: var(--gray-50); }
.row-id { font-family: monospace; font-size: 13px; font-weight: 600; color: var(--gray-500); }
.row-community { font-size: 14px; font-weight: 600; color: var(--gray-800); }
.row-type { font-size: 13px; color: var(--gray-600); }
.row-date { font-size: 13px; color: var(--gray-500); }
@media (max-width: 768px) { .reports-table-container { overflow-x: auto; } .reports-table { min-width: 650px; } }
</style>
