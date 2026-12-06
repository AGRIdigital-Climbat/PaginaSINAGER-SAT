<template>
  <div class="dashboard">
    <div class="welcome-section">
      <div class="welcome-content">
        <h1>Bienvenido, {{ auth.nombre }}</h1>
        <p>Sistema de Reporte de Eventos Adversos - SINAGER-SAT</p>
        <p v-if="isMunicipalUser" class="last-sync-text">Mostrando reportes de su municipio</p>
        <p v-else-if="reportes.lastSyncTime" class="last-sync-text">Ultima consulta: {{ reportes.lastSyncTime }}</p>
      </div>
      <div class="welcome-actions">
        <button class="btn btn-secondary" @click="handleSync" :disabled="reportes.isSyncing">
          <svg class="sync-icon" :class="{ spinning: reportes.isSyncing }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <polyline points="23 4 23 10 17 10"/>
            <polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
          {{ reportes.isSyncing ? 'Sincronizando...' : 'Sincronizar' }}
        </button>
        <router-link to="/sinagersat/edanlocal/nuevo" class="btn btn-primary btn-lg">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Nuevo Reporte
        </router-link>
      </div>
    </div>

    <transition name="fade">
      <div v-if="syncFeedback" class="sync-banner" :class="syncFeedback.type">
        <svg v-if="syncFeedback.type === 'success'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        {{ syncFeedback.message }}
      </div>
    </transition>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon stat-total">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <div class="stat-data">
          <span class="stat-value">{{ stats.total }}</span>
          <span class="stat-label">Total Reportes</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-pending">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </div>
        <div class="stat-data">
          <span class="stat-value">{{ stats.pendientes }}</span>
          <span class="stat-label">Enviados</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-reviewed">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </div>
        <div class="stat-data">
          <span class="stat-value">{{ stats.revision }}</span>
          <span class="stat-label">En revision</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-resolved">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        </div>
        <div class="stat-data">
          <span class="stat-value">{{ stats.aprobados }}</span>
          <span class="stat-label">Aprobados</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-rejected">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
        </div>
        <div class="stat-data">
          <span class="stat-value">{{ stats.rechazados }}</span>
          <span class="stat-label">Rechazados</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-consolidated">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
        </div>
        <div class="stat-data">
          <span class="stat-value">{{ sinConsolidar }}</span>
          <span class="stat-label">Sin consolidar</span>
        </div>
      </div>
    </div>

    <div class="dashboard-grid">
      <div class="section-card">
        <div class="section-header">
          <h2>Reportes Recientes</h2>
          <router-link to="/sinagersat/edanlocal/historial" class="btn btn-ghost btn-sm">Ver todos</router-link>
        </div>
        <div v-if="reportes.isLoading" class="loading-area">
          <div class="loading-spinner" style="width:32px;height:32px"></div>
        </div>
        <div v-else-if="recentReportes.length === 0" class="empty-state">
          <div class="empty-state-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>
          <p class="empty-state-title">Sin reportes aun</p>
          <p class="empty-state-text">Cree su primer reporte de evento adverso</p>
        </div>
        <div v-else class="report-list">
          <router-link
            v-for="r in recentReportes"
            :key="r.id_reporte"
            :to="`/sinagersat/edanlocal/${r.id_reporte}`"
            class="report-item"
          >
            <div class="report-item-icon">
              <span class="event-dot" :class="getEventClass(r.id_tipo_evento ?? 0)"></span>
            </div>
            <div class="report-item-content">
              <span class="report-item-title">{{ r.comunidad }}</span>
              <span class="report-item-desc">{{ getTipoNombre(r.id_tipo_evento || 0) }} - {{ formatDate(r.fecha_evento || '') }}</span>
            </div>
            <span class="badge" :class="getEstadoBadgeClass(r.estado?.nombre)">{{ r.estado?.nombre || 'Pendiente' }}</span>
          </router-link>
        </div>
      </div>

      <div class="section-card">
        <div class="section-header">
          <h2>Distribucion por Estado</h2>
        </div>
        <div class="chart-area">
          <div v-for="item in estadoChartData" :key="item.label" class="chart-bar-row">
            <span class="chart-label">{{ item.label }}</span>
            <div class="chart-bar-track">
              <div class="chart-bar-fill" :style="{ width: item.pct + '%', background: item.color }"></div>
            </div>
            <span class="chart-value">{{ item.count }}</span>
          </div>
        </div>

        <div class="section-header" style="margin-top:24px">
          <h2>Accesos Rapidos</h2>
        </div>
        <div class="quick-actions">
          <router-link to="/sinagersat/edanlocal/nuevo" class="quick-action">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            <span>Crear Reporte</span>
          </router-link>
          <router-link to="/sinagersat/edanlocal/historial" class="quick-action">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--secondary-light)" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <span>Ver Historial</span>
          </router-link>
          <router-link to="/sinagersat/perfil" class="quick-action">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span>Mi Perfil</span>
          </router-link>
        </div>
        </div>
      </div>
    </div>

    <div v-if="isAdmin" class="admin-section">
      <div class="section-card">
        <div class="section-header">
          <h2>Todos los Reportes del Sistema</h2>
          <span class="badge badge-primary">{{ reportes.totalAllReportes }} reportes</span>
        </div>

        <div class="admin-stats-grid">
          <div class="admin-stat">
            <span class="admin-stat-value">{{ reportes.allReportesPorEstado.total }}</span>
            <span class="admin-stat-label">Total</span>
          </div>
          <div class="admin-stat">
            <span class="admin-stat-value" style="color:var(--warning)">{{ reportes.allReportesPorEstado.pendientes }}</span>
            <span class="admin-stat-label">Enviados</span>
          </div>
          <div class="admin-stat">
            <span class="admin-stat-value" style="color:var(--primary)">{{ reportes.allReportesPorEstado.revision }}</span>
            <span class="admin-stat-label">En revision</span>
          </div>
          <div class="admin-stat">
            <span class="admin-stat-value" style="color:var(--success)">{{ reportes.allReportesPorEstado.aprobados }}</span>
            <span class="admin-stat-label">Aprobados</span>
          </div>
          <div class="admin-stat">
            <span class="admin-stat-value" style="color:var(--gray-400)">{{ reportes.allReportesPorEstado.cerrados }}</span>
            <span class="admin-stat-label">Cerrados</span>
          </div>
        </div>

        <div v-if="reportes.isLoadingAll" class="loading-area">
          <div class="loading-spinner" style="width:32px;height:32px"></div>
        </div>

        <div v-else-if="reportes.allReportes.length === 0" class="empty-state" style="padding:30px">
          <p class="empty-state-text">No hay reportes en el sistema</p>
        </div>

        <div v-else class="reports-table-container" style="border:none;box-shadow:none">
          <table class="reports-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Usuario</th>
                <th>Comunidad</th>
                <th>Tipo</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in reportes.allReportesFiltrados" :key="r.id_reporte" class="report-row">
                <td><span class="row-id">#{{ r.id_reporte }}</span></td>
                <td><span class="row-type">{{ r.usuario?.nombre || 'Usuario #' + r.id_usuario }}</span></td>
                <td><span class="row-community">{{ r.comunidad }}</span></td>
                <td><span class="row-type">{{ r.tipo_evento?.nombre || '-' }}</span></td>
                <td><span class="row-date">{{ formatDate(r.fecha_evento || '') }}</span></td>
                <td><span class="badge" :class="getEstadoBadgeClass(r.estado?.nombre)">{{ r.estado?.nombre || '-' }}</span></td>
                <td>
                  <router-link :to="`/sinagersat/edanlocal/${r.id_reporte}`" class="btn btn-ghost btn-sm">
                    Ver
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
                  </router-link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useReportesStore } from '../stores/reportes'
import { useCatalogosStore } from '../stores/catalogos'
import { getEstadoBadgeClass } from '../utils/estados'

const auth = useAuthStore()
const reportes = useReportesStore()
const catalogos = useCatalogosStore()

const syncFeedback = ref<{ type: 'success' | 'error'; message: string } | null>(null)

const isAdmin = computed(() => auth.idRol === 1 || auth.idRol === 2 || auth.idRol === 3 || auth.idRol === 4 || auth.idRol === 18)
const isMunicipalUser = computed(() => auth.idRol === 6)

onMounted(() => {
  catalogos.fetchCatalogs()
  reportes.loadReportes()
  if (isAdmin.value) {
    reportes.loadAllReportes()
  }
})

async function handleSync() {
  syncFeedback.value = null
  try {
    await reportes.syncAll()
    const tasks: Promise<any>[] = [
      catalogos.fetchCatalogs(),
      catalogos.fetchDepartamentos()
    ]
    if (isAdmin.value) {
      tasks.push(reportes.loadAllReportes())
    }
    await Promise.all(tasks)
    const parts = [`${reportes.totalReportes} Eventos Adversos`]
    if (isAdmin.value) parts.push(`${reportes.totalAllReportes} total sistema`)
    syncFeedback.value = {
      type: 'success',
      message: `Sincronizacion completada. ${parts.join(', ')}.`
    }
  } catch (e: any) {
    const msg = e.response?.data?.detail || e.message || 'Error al sincronizar datos'
    syncFeedback.value = {
      type: 'error',
      message: typeof msg === 'string' ? msg : 'Error al sincronizar datos'
    }
  }
  setTimeout(() => { syncFeedback.value = null }, 6000)
}

const stats = computed(() => reportes.reportesPorEstado)

const sinConsolidar = computed(() => {
  return reportes.reportes.filter(r => !(r as any).idEdan && !(r as any).id_edan).length
})

const recentReportes = computed(() => {
  return [...reportes.reportes]
    .sort((a, b) => new Date(b.fecha_evento || 0).getTime() - new Date(a.fecha_evento || 0).getTime())
    .slice(0, 5)
})

const estadoChartData = computed(() => {
  const total = stats.value.total || 1
  return [
    { label: 'Enviados', count: stats.value.pendientes, pct: (stats.value.pendientes / total) * 100, color: '#d97706' },
    { label: 'En revision', count: stats.value.revision, pct: (stats.value.revision / total) * 100, color: '#991b1b' },
    { label: 'Aprobados', count: stats.value.aprobados, pct: (stats.value.aprobados / total) * 100, color: '#16a34a' },
    { label: 'Cerrados', count: stats.value.cerrados, pct: (stats.value.cerrados / total) * 100, color: '#64748b' },
    { label: 'Rechazados', count: stats.value.rechazados, pct: (stats.value.rechazados / total) * 100, color: '#dc2626' }
  ]
})

function getTipoNombre(id: number) {
  return catalogos.getTipoEventoNombre(id)
}

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  try {
    return new Date(dateStr).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch { return dateStr }
}

function getEventClass(_id: number) { return 'event-dot-default' }
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.welcome-section {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 32px;
  flex-wrap: wrap;
  gap: 16px;
}

.welcome-content h1 {
  font-size: 28px;
  font-weight: 800;
  color: var(--gray-900);
  letter-spacing: -0.03em;
}

.welcome-content p {
  color: var(--gray-500);
  font-size: 14px;
  margin-top: 4px;
}

.last-sync-text {
  font-size: 12px !important;
  color: var(--gray-400) !important;
  margin-top: 6px !important;
}

.welcome-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sync-icon.spinning {
  animation: syncRotate 1s linear infinite;
}

@keyframes syncRotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.sync-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 18px;
  border-radius: var(--radius-md);
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 24px;
}

.sync-banner.success {
  background: var(--success-light);
  color: var(--success);
  border: 1px solid var(--success);
}

.sync-banner.error {
  background: var(--danger-light);
  color: var(--danger);
  border: 1px solid var(--danger);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 32px;
}

.stat-card {
  background: var(--white);
  border-radius: var(--radius-md);
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--gray-100);
  transition: var(--transition);
}

.stat-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-total { background: var(--info-light); color: var(--info); }
.stat-pending { background: var(--warning-light); color: var(--warning); }
.stat-reviewed { background: var(--primary-100); color: var(--primary); }
.stat-resolved { background: var(--success-light); color: var(--success); }
.stat-rejected { background: var(--danger-light); color: var(--danger); }
.stat-consolidated { background: var(--primary-100); color: var(--primary-light); }

.stat-value {
  font-size: 28px;
  font-weight: 800;
  color: var(--gray-900);
  line-height: 1;
  display: block;
}

.stat-label {
  font-size: 12px;
  color: var(--gray-500);
  margin-top: 2px;
  display: block;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr 400px;
  gap: 24px;
}

.section-card {
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--gray-100);
  padding: 24px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.section-header h2 {
  font-size: 16px;
  font-weight: 700;
  color: var(--gray-800);
}

.loading-area {
  display: flex;
  justify-content: center;
  padding: 40px;
}

.report-list {
  display: flex;
  flex-direction: column;
}

.report-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--gray-50);
  text-decoration: none;
  transition: var(--transition);
}

.report-item:last-child { border-bottom: none; }

.report-item:hover { background: var(--gray-50); margin: 0 -12px; padding-left: 12px; padding-right: 12px; border-radius: var(--radius); }

.event-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--gray-300);
  display: inline-block;
}

.event-dot-default { background: var(--primary); }

.report-item-content {
  flex: 1;
  min-width: 0;
}

.report-item-title {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--gray-800);
}

.report-item-desc {
  display: block;
  font-size: 12px;
  color: var(--gray-400);
  margin-top: 2px;
}

.chart-area {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chart-bar-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.chart-label {
  width: 90px;
  font-size: 12px;
  color: var(--gray-500);
  flex-shrink: 0;
}

.chart-bar-track {
  flex: 1;
  height: 8px;
  background: var(--gray-100);
  border-radius: 4px;
  overflow: hidden;
}

.chart-bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.5s ease;
  min-width: 2px;
}

.chart-value {
  width: 24px;
  text-align: right;
  font-size: 13px;
  font-weight: 700;
  color: var(--gray-700);
}

.quick-actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.quick-action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 16px 8px;
  border-radius: var(--radius-md);
  border: 1px solid var(--gray-100);
  background: var(--gray-50);
  text-decoration: none;
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-600);
  transition: var(--transition);
}

.quick-action:hover {
  background: var(--white);
  border-color: var(--primary-200);
  color: var(--primary);
  box-shadow: var(--shadow);
}

.admin-section { margin-top: 32px; }

.admin-stats-grid {
  display: flex; gap: 16px; margin-bottom: 20px; flex-wrap: wrap;
}

.admin-stat {
  display: flex; flex-direction: column; align-items: center; padding: 12px 20px;
  background: var(--gray-50); border-radius: var(--radius); border: 1px solid var(--gray-100);
  min-width: 100px;
}

.admin-stat-value { font-size: 24px; font-weight: 800; color: var(--gray-900); }
.admin-stat-label { font-size: 11px; font-weight: 600; color: var(--gray-500); margin-top: 2px; }

.reports-table-container {
  background: var(--white); border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm); border: 1px solid var(--gray-100); overflow: hidden;
}

.reports-table { width: 100%; border-collapse: collapse; }

.reports-table thead {
  background: var(--gray-50); border-bottom: 1px solid var(--gray-100);
}

.reports-table th {
  padding: 12px 16px; text-align: left; font-size: 11px; font-weight: 700;
  color: var(--gray-500); text-transform: uppercase; letter-spacing: 0.04em;
}

.reports-table td {
  padding: 14px 16px; border-bottom: 1px solid var(--gray-50);
}

.report-row { transition: var(--transition); }
.report-row:hover { background: var(--gray-50); }

.row-id { font-family: monospace; font-size: 13px; font-weight: 600; color: var(--gray-500); }
.row-community { font-size: 14px; font-weight: 600; color: var(--gray-800); }
.row-type { font-size: 13px; color: var(--gray-600); }
.row-date { font-size: 13px; color: var(--gray-500); }

@media (max-width: 1024px) {
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
  .dashboard-grid { grid-template-columns: 1fr; }
}

@media (max-width: 480px) {
  .stats-grid { grid-template-columns: 1fr; }
  .quick-actions { grid-template-columns: 1fr; }
  .welcome-content h1 { font-size: 22px; }
  .admin-stats-grid { flex-direction: column; }
}
</style>
