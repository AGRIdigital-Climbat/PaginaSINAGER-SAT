<template>
  <div class="consolidar-page edan-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Consolidar EDAN Municipal</h1>
        <p class="page-subtitle">Agrupar localidades por tipo de evento en un EDAN municipal</p>
      </div>
      <router-link to="/app/edan" class="btn btn-secondary">Volver</router-link>
    </div>

    <div v-if="loading" class="loading-area">
      <div class="loading-spinner" style="width:36px;height:36px"></div>
    </div>

    <div v-else-if="error" class="alert alert-error">{{ error }}</div>

    <div v-else-if="grupos.length === 0" class="empty-state">
      <div class="empty-state-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      </div>
      <p class="empty-state-title">No hay localidades pendientes</p>
      <p class="empty-state-text">No se encontraron localidades aprobadas listas para consolidar</p>
    </div>

    <div v-else class="consolidar-content">
      <div v-for="grupo in grupos" :key="`${grupo.id_municipio}-${grupo.id_tipo_evento}`" class="consolidar-card">
        <div class="card-header-row">
          <div class="card-info">
            <h3>{{ grupo.tipo_evento_nombre }}</h3>
            <p>{{ grupo.municipio_nombre }} - {{ grupo.departamento_nombre }}</p>
          </div>
          <div class="card-stats">
            <span class="stat">{{ grupo.cantidad_localidades }} localidades</span>
            <span class="stat">{{ grupo.total_poblacion_afectada || 0 }} personas</span>
          </div>
        </div>
        <div class="card-body">
          <div class="localidades-grid">
            <label v-for="locId in grupo.localidad_ids" :key="locId" class="localidad-check">
              <input type="checkbox" :value="locId" v-model="grupo.selected" />
              <span class="localidad-id">#{{ locId }}</span>
            </label>
          </div>
          <div class="card-footer">
            <span class="selected-count">{{ grupo.selected.length }} de {{ grupo.cantidad_localidades }} seleccionadas</span>
            <button
              class="btn btn-primary"
              :disabled="grupo.selected.length === 0 || consolidating"
              @click="consolidarGrupo(grupo)"
            >
              {{ consolidating ? 'Consolidando...' : 'Consolidar' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="successMsg" class="alert alert-success" style="margin-top:16px">{{ successMsg }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { edanService } from '../api/edan'

const auth = useAuthStore()
const router = useRouter()

interface GrupoConsolidar {
  id_municipio: number
  municipio_nombre: string
  id_departamento: number
  departamento_nombre: string
  id_provincia: number
  provincia_nombre: string
  id_tipo_evento: number
  tipo_evento_nombre: string
  cantidad_localidades: number
  localidad_ids: number[]
  total_poblacion_afectada: number
  total_familias_afectadas: number
  total_familias_damnificadas: number
  selected: number[]
}

const grupos = ref<GrupoConsolidar[]>([])
const loading = ref(true)
const consolidating = ref(false)
const error = ref('')
const successMsg = ref('')

onMounted(async () => {
  try {
    const data = await edanService.getPendientesConsolidar(auth.idMunicipio || undefined)
    grupos.value = data.map((g: any) => ({
      ...g,
      selected: []
    }))
  } catch (e: any) {
    error.value = e.response?.data?.detail || 'Error al cargar pendientes'
  } finally {
    loading.value = false
  }
})

async function consolidarGrupo(grupo: GrupoConsolidar) {
  if (grupo.selected.length === 0) return
  consolidating.value = true
  error.value = ''
  successMsg.value = ''
  try {
    const consolidatePayload = {
      modoConsolidar: true,
      id_municipio: grupo.id_municipio,
      id_tipo_evento: grupo.id_tipo_evento,
      tipo_evento_nombre: grupo.tipo_evento_nombre,
      localidad_ids: grupo.selected
    }
    sessionStorage.setItem('consolidar_data', JSON.stringify(consolidatePayload))
    router.push({ name: 'edan-nuevo', query: { consolidar: 'true' } })
  } catch (e: any) {
    error.value = e.response?.data?.detail || 'Error al preparar consolidacion'
  } finally {
    consolidating.value = false
  }
}
</script>

<style scoped>
.consolidar-page { max-width: 1200px; margin: 0 auto; }
.consolidar-content { display: flex; flex-direction: column; gap: 20px; }
.consolidar-card { background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-md); overflow: hidden; }
.card-header-row { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px; background: var(--gray-50); border-bottom: 1px solid var(--gray-200); }
.card-info h3 { font-size: 16px; font-weight: 700; color: var(--gray-800); margin-bottom: 2px; }
.card-info p { font-size: 13px; color: var(--gray-500); }
.card-stats { display: flex; gap: 12px; }
.stat { font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 10px; background: var(--primary-50); color: var(--primary); }
.card-body { padding: 20px 24px; }
.localidades-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 8px; margin-bottom: 16px; }
.localidad-check { display: flex; align-items: center; gap: 6px; padding: 8px 12px; border: 1px solid var(--gray-200); border-radius: var(--radius); cursor: pointer; transition: all 0.15s; }
.localidad-check:hover { border-color: var(--primary-200); background: var(--primary-50); }
.localidad-check:has(input:checked) { border-color: var(--primary); background: var(--primary-50); }
.localidad-check input { width: 16px; height: 16px; accent-color: var(--primary); }
.localidad-id { font-size: 13px; font-weight: 600; color: var(--gray-700); }
.card-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 16px; border-top: 1px solid var(--gray-100); }
.selected-count { font-size: 13px; color: var(--gray-500); }
.loading-area { display: flex; justify-content: center; padding: 60px; }
.empty-state { text-align: center; padding: 60px; }
.empty-state-title { font-size: 16px; font-weight: 700; color: var(--gray-800); margin: 16px 0 4px; }
.empty-state-text { font-size: 13px; color: var(--gray-500); }
.alert { padding: 12px 16px; border-radius: var(--radius); font-size: 13px; margin-bottom: 12px; }
.alert-error { background: var(--danger-light); color: var(--danger); }
.alert-success { background: var(--success-light); color: var(--success); }
.edan-theme { --primary: #E67E22; --primary-light: #F0A04B; --primary-dark: #C24100; --primary-50: #FFF7ED; --primary-100: #FFEDD5; --primary-200: #FED7AA; }
</style>
