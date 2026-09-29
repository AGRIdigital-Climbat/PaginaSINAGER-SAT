<template>
  <div class="dashboard edan-theme">
    <div class="welcome-section">
      <div class="welcome-content">
        <h1>Gráficos y tablas</h1>
        <p>Panel de análisis EDAN - Evaluacion de Danos y Analisis de Necesidades - SINAGER-SAT</p>
      </div>
      <div class="welcome-actions">
        <button class="btn btn-secondary" @click="handleSync" :disabled="dash.isLoadingSecciones">
          <svg class="sync-icon" :class="{ spinning: dash.isLoadingSecciones }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <polyline points="23 4 23 10 17 10"/>
            <polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
          {{ dash.isLoadingSecciones ? 'Sincronizando...' : 'Sincronizar' }}
        </button>
        <router-link to="/sinagersat/edanmunicipal/nuevo" class="btn btn-primary">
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

    <div v-if="dash.error" class="sync-banner error">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
      {{ dash.error }}
    </div>

    <EdanFiltrosBar @export="exportarExcelGlobal" />

    <EdanKpiCards />

    <div class="tabs-nav">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        class="tab-btn"
        :class="{ active: dash.activeTab === tab.id }"
        @click="setTab(tab.id)"
      >
        <span class="tab-icon" v-html="tab.icon"></span>
        {{ tab.label }}
      </button>
    </div>

    <div class="tab-content">
      <component :is="activeComponent" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useCatalogosStore } from '../stores/catalogos'
import { useDashboardEdanStore } from '../stores/dashboardEdan'
import { exportDashboardToExcel } from '../utils/exportExcelEdan'
import EdanFiltrosBar from '../components/dashboard-edan/EdanFiltrosBar.vue'
import EdanKpiCards from '../components/dashboard-edan/EdanKpiCards.vue'
import TabResumenEdan from '../components/dashboard-edan/TabResumenEdan.vue'
import TabImpactosEdan from '../components/dashboard-edan/TabImpactosEdan.vue'
import TabDatosEdan from '../components/dashboard-edan/TabDatosEdan.vue'

const catalogos = useCatalogosStore()
const dash = useDashboardEdanStore()

const syncFeedback = ref<{ type: 'success' | 'error'; message: string } | null>(null)

const tabs = [
  { id: 'resumen', label: 'Resumen', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3v18h18"/><path d="M7 15l3-4 3 3 4-6"/></svg>' },
  { id: 'impactos', label: 'Impactos', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>' },
  { id: 'datos', label: 'Datos', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="9" y1="4" x2="9" y2="20"/></svg>' }
]

const activeComponent = computed(() => {
  switch (dash.activeTab) {
    case 'resumen': return TabResumenEdan
    case 'impactos': return TabImpactosEdan
    case 'datos': return TabDatosEdan
    default: return TabResumenEdan
  }
})

function setTab(tab: string) {
  dash.activeTab = tab as any
  if (tab !== 'datos') dash.clearKpi()
  dash.fetchTabData()
}

async function cargarDashboard() {
  await Promise.all([
    catalogos.fetchCatalogs(),
    catalogos.fetchDepartamentos()
  ])
  await dash.refreshAll()
}

onMounted(() => { cargarDashboard() })

async function handleSync() {
  syncFeedback.value = null
  try {
    await Promise.all([
      catalogos.fetchCatalogs(),
      catalogos.fetchDepartamentos()
    ])
    await dash.refreshAll()
    syncFeedback.value = {
      type: 'success',
      message: `Sincronizacion completada. ${dash.totalesDashboard.evaluaciones} evaluaciones EDAN.`
    }
  } catch {
    syncFeedback.value = { type: 'error', message: 'Error al sincronizar evaluaciones EDAN' }
  }
  setTimeout(() => { syncFeedback.value = null }, 5000)
}

function exportarExcelGlobal() {
  exportDashboardToExcel({
    resumen: dash.resumen ?? undefined,
    geografico: dash.geografico,
    agricultura: dash.agricultura,
    pecuario: dash.pecuario,
    localidades: dash.localidadesPlanas,
    secciones: dash.secciones
  })
}
</script>

<style scoped>
.dashboard { max-width: 1400px; margin: 0 auto; }

.welcome-section {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 24px; flex-wrap: wrap; gap: 16px;
}
.welcome-content h1 { font-size: 28px; font-weight: 800; color: var(--gray-900); letter-spacing: -0.03em; }
.welcome-content p { color: var(--gray-500); font-size: 14px; margin-top: 4px; }
.welcome-actions { display: flex; align-items: center; gap: 10px; }

.sync-icon.spinning { animation: syncRotate 1s linear infinite; }
@keyframes syncRotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

.sync-banner {
  display: flex; align-items: center; gap: 10px;
  padding: 14px 18px; border-radius: var(--radius-md);
  font-size: 13px; font-weight: 500; margin-bottom: 20px;
}
.sync-banner.success { background: var(--success-light); color: var(--success); }
.sync-banner.error { background: var(--danger-light); color: var(--danger); }

.tabs-nav {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  border-bottom: 2px solid var(--gray-200);
  margin-bottom: 20px;
}
.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
  color: var(--gray-500);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;
}
.tab-btn:hover { color: var(--gray-800); }
.tab-btn.active {
  color: var(--primary);
  border-bottom-color: var(--primary);
}
.tab-btn .tab-icon { display: inline-flex; }

.tab-content { min-height: 480px; }

@media (max-width: 768px) {
  .welcome-content h1 { font-size: 22px; }
  .tab-btn { flex: 1; justify-content: center; }
}
</style>