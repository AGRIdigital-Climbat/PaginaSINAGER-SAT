<template>
  <div class="dashboard edan-theme">
    <div class="welcome-section">
      <div class="welcome-content">
        <h1>Indicadores EDAN</h1>
        <p>Evaluacion de Danos y Analisis de Necesidades - SINAGER-SAT</p>
      </div>
      <div class="welcome-actions">
        <button class="btn btn-secondary" @click="handleSync" :disabled="edan.isLoading">
          <svg class="sync-icon" :class="{ spinning: edan.isLoading }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <polyline points="23 4 23 10 17 10"/>
            <polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
          {{ edan.isLoading ? 'Sincronizando...' : 'Sincronizar' }}
        </button>
        <router-link to="/app/edan/nuevo" class="btn btn-primary btn-lg">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Nuevo EDAN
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
        <div class="stat-icon stat-edan-total">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <div class="stat-data">
          <span class="stat-value">{{ edanStats.total }}</span>
          <span class="stat-label">Evaluaciones</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-edan-poblacion">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
        </div>
        <div class="stat-data">
          <span class="stat-value">{{ edanStats.poblacionAfectada }}</span>
          <span class="stat-label">Poblacion Afectada</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-edan-familias">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        </div>
        <div class="stat-data">
          <span class="stat-value">{{ edanStats.familiasAfectadas }}</span>
          <span class="stat-label">Familias Afectadas</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-edan-damnificadas">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        </div>
        <div class="stat-data">
          <span class="stat-value">{{ edanStats.familiasDamnificadas }}</span>
          <span class="stat-label">Familias Damnificadas</span>
        </div>
      </div>
    </div>

    <div class="edan-detail-grid">
      <div class="edan-detail-item">
        <span class="edan-detail-value">{{ edanStats.localidades }}</span>
        <span class="edan-detail-label">Localidades Afectadas</span>
      </div>
      <div class="edan-detail-item">
        <span class="edan-detail-value">{{ edanStats.establecimientosSalud }}</span>
        <span class="edan-detail-label">Establecimientos de Salud</span>
      </div>
      <div class="edan-detail-item">
        <span class="edan-detail-value">{{ edanStats.comunidades }}</span>
        <span class="edan-detail-label">Comunidades Registradas</span>
      </div>
    </div>

    <div class="dashboard-grid">
      <div class="section-card">
        <div class="section-header">
          <h2>Evaluaciones EDAN Recientes</h2>
          <router-link to="/app/edan" class="btn btn-ghost btn-sm">Ver todas</router-link>
        </div>
        <div v-if="edan.isLoading" class="loading-area">
          <div class="loading-spinner" style="width:32px;height:32px"></div>
        </div>
        <div v-else-if="recentEdanes.length === 0" class="empty-state" style="padding:30px">
          <p class="empty-state-text">No hay evaluaciones EDAN aun</p>
        </div>
        <div v-else class="report-list">
          <router-link
            v-for="e in recentEdanes"
            :key="e.idEdan"
            :to="`/app/edan/${e.idEdan}`"
            class="report-item"
          >
            <div class="report-item-icon edan-dot"></div>
            <div class="report-item-content">
              <span class="report-item-title">{{ e.municipio?.nombre || 'Municipio' }}</span>
              <span class="report-item-desc">{{ e.tipoEvento?.nombre || '-' }} - {{ formatDate(e.fechaEvento || '') }} - {{ e.totalPoblacionAfectada }} pers.</span>
            </div>
            <span class="badge badge-edan">{{ e.totalFamiliasAfectadas }} fam.</span>
          </router-link>
        </div>
      </div>

      <div class="section-card">
        <div class="section-header">
          <h2>Accesos Rapidos</h2>
        </div>
        <div class="quick-actions">
          <router-link to="/app/edan/nuevo" class="quick-action">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            <span>Nuevo EDAN</span>
          </router-link>
          <router-link to="/app/edan" class="quick-action">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--secondary-light)" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <span>Historial EDAN</span>
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useEdanStore } from '../stores/edan'
import { useCatalogosStore } from '../stores/catalogos'

const edan = useEdanStore()
const catalogos = useCatalogosStore()
const syncFeedback = ref<{ type: 'success' | 'error'; message: string } | null>(null)

onMounted(() => {
  catalogos.fetchCatalogs()
  edan.loadEvaluaciones()
})

async function handleSync() {
  syncFeedback.value = null
  try {
    await Promise.all([
      catalogos.fetchCatalogs(),
      catalogos.fetchDepartamentos(),
      edan.loadEvaluaciones()
    ])
    syncFeedback.value = {
      type: 'success',
      message: `Sincronizacion completada. ${edan.totalEvaluaciones} evaluaciones EDAN.`
    }
  } catch {
    syncFeedback.value = { type: 'error', message: 'Error al sincronizar evaluaciones EDAN' }
  }
  setTimeout(() => { syncFeedback.value = null }, 5000)
}

const edanStats = computed(() => {
  const evals = edan.evaluaciones
  return {
    total: evals.length,
    poblacionAfectada: evals.reduce((s, e) => s + (e.totalPoblacionAfectada || 0), 0),
    familiasAfectadas: evals.reduce((s, e) => s + (e.totalFamiliasAfectadas || 0), 0),
    familiasDamnificadas: evals.reduce((s, e) => s + (e.totalFamiliasDamnificadas || 0), 0),
    localidades: evals.reduce((s, e) => s + (e.localidadesAfectadas || 0), 0),
    establecimientosSalud: evals.reduce((s, e) => s + (e.establecimientosSalud?.length || 0), 0),
    comunidades: evals.reduce((s, e) => s + (e.comunidadesAfectadas?.length || 0), 0)
  }
})

const recentEdanes = computed(() => {
  return [...edan.evaluaciones]
    .sort((a, b) => new Date(b.fechaEvento || 0).getTime() - new Date(a.fechaEvento || 0).getTime())
    .slice(0, 5)
})

function formatDate(d?: string) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}
</script>

<style scoped>
.dashboard { max-width: 1200px; margin: 0 auto; }

.welcome-section {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 32px; flex-wrap: wrap; gap: 16px;
}
.welcome-content h1 { font-size: 28px; font-weight: 800; color: var(--gray-900); letter-spacing: -0.03em; }
.welcome-content p { color: var(--gray-500); font-size: 14px; margin-top: 4px; }
.welcome-actions { display: flex; align-items: center; gap: 10px; }

.sync-icon.spinning { animation: syncRotate 1s linear infinite; }
@keyframes syncRotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

.sync-banner {
  display: flex; align-items: center; gap: 10px;
  padding: 14px 18px; border-radius: var(--radius-md);
  font-size: 13px; font-weight: 500; margin-bottom: 24px;
}
.sync-banner.success { background: var(--success-light); color: var(--success); }
.sync-banner.error { background: var(--danger-light); color: var(--danger); }

.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }

.stat-card {
  display: flex; align-items: center; gap: 14px;
  padding: 20px; background: var(--white);
  border-radius: var(--radius-md); border: 1px solid var(--gray-100);
  box-shadow: var(--shadow-sm); transition: var(--transition);
}
.stat-card:hover { box-shadow: var(--shadow-md); transform: translateY(-1px); }

.stat-icon {
  width: 52px; height: 52px; border-radius: 14px;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.stat-data { display: flex; flex-direction: column; }
.stat-value { font-size: 26px; font-weight: 800; color: var(--gray-900); line-height: 1; }
.stat-label { font-size: 12px; color: var(--gray-500); margin-top: 4px; font-weight: 500; }

.stat-edan-total { background: var(--primary-50); color: var(--primary); }
.stat-edan-poblacion { background: var(--warning-light); color: var(--warning); }
.stat-edan-familias { background: var(--primary-100); color: var(--primary-light); }
.stat-edan-damnificadas { background: var(--danger-light); color: var(--danger); }

.edan-detail-grid { display: flex; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
.edan-detail-item {
  display: flex; flex-direction: column; align-items: center; padding: 16px 24px;
  background: var(--primary-50); border-radius: var(--radius-md); border: 1px solid var(--primary-200);
  min-width: 160px; flex: 1;
}
.edan-detail-value { font-size: 28px; font-weight: 800; color: var(--primary); }
.edan-detail-label { font-size: 12px; font-weight: 600; color: var(--primary-dark); margin-top: 4px; }

.badge-edan { background: var(--primary-50); color: var(--primary); font-weight: 700; }
.edan-dot { background: var(--primary) !important; }

.dashboard-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }

.section-card {
  background: var(--white); border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm); border: 1px solid var(--gray-100);
  padding: 24px; transition: var(--transition);
}
.section-card:hover { box-shadow: var(--shadow-md); }

.section-header {
  display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;
}
.section-header h2 { font-size: 16px; font-weight: 700; color: var(--gray-800); }

.loading-area { display: flex; justify-content: center; padding: 40px; }

.report-list { display: flex; flex-direction: column; }
.report-item {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 0; border-bottom: 1px solid var(--gray-50);
  text-decoration: none; transition: var(--transition);
}
.report-item:last-child { border-bottom: none; }
.report-item:hover { background: var(--gray-50); margin: 0 -12px; padding-left: 12px; padding-right: 12px; border-radius: var(--radius); }

.report-item-icon { width: 10px; height: 10px; border-radius: 50%; background: var(--gray-300); display: inline-block; }
.report-item-content { flex: 1; min-width: 0; }
.report-item-title { display: block; font-size: 14px; font-weight: 600; color: var(--gray-800); }
.report-item-desc { display: block; font-size: 12px; color: var(--gray-500); margin-top: 2px; }

.quick-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.quick-action {
  display: flex; flex-direction: column; align-items: center; gap: 10px;
  padding: 20px; background: var(--gray-50); border-radius: var(--radius-md);
  text-decoration: none; color: var(--gray-700); border: 1px solid var(--gray-100);
  transition: var(--transition); font-size: 13px; font-weight: 600;
}
.quick-action:hover { background: var(--primary-50); border-color: var(--primary-200); transform: translateY(-1px); }

@media (max-width: 1024px) {
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
  .dashboard-grid { grid-template-columns: 1fr; }
}
@media (max-width: 480px) {
  .stats-grid { grid-template-columns: 1fr; }
  .welcome-content h1 { font-size: 22px; }
  .edan-detail-grid { flex-direction: column; }
}
</style>
