<template>
  <div class="ugr-localidades-page edan-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Localidades del Municipio</h1>
        <p class="page-subtitle">Revise, apruebe o rechace las localidades enviadas por los responsables locales</p>
      </div>
    </div>

    <!-- Resumen chips -->
    <div class="resumen-chips">
      <button class="chip" :class="{ active: filtro === 'todas' }" @click="filtro = 'todas'">
        <span class="chip-count">{{ resumen.total || 0 }}</span> Total
      </button>
      <button class="chip chip-warning" :class="{ active: filtro === 'pendientes' }" @click="filtro = 'pendientes'">
        <span class="chip-count">{{ resumen.pendientes || 0 }}</span> Por revisar
      </button>
      <button class="chip chip-success" :class="{ active: filtro === 'aprobadas' }" @click="filtro = 'aprobadas'">
        <span class="chip-count">{{ resumen.aprobadas || 0 }}</span> Aprobadas
      </button>
      <button class="chip chip-danger" :class="{ active: filtro === 'rechazadas' }" @click="filtro = 'rechazadas'">
        <span class="chip-count">{{ resumen.rechazadas || 0 }}</span> Rechazadas
      </button>
      <button class="chip chip-info" :class="{ active: filtro === 'consolidadas' }" @click="filtro = 'consolidadas'">
        <span class="chip-count">{{ resumen.consolidadas || 0 }}</span> Consolidadas
      </button>
    </div>

    <!-- Buscador -->
    <div class="search-bar">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <input v-model="busqueda" type="text" placeholder="Buscar por localidad, tipo de evento..." />
    </div>

    <div v-if="loading" class="loading-area">
      <div class="loading-spinner" style="width:36px;height:36px"></div>
    </div>

    <div v-else-if="localidadesFiltradas.length === 0" class="empty-state">
      <p class="empty-state-title">Sin localidades</p>
      <p class="empty-state-text">No se encontraron localidades con los filtros actuales</p>
    </div>

    <!-- Tarjetas de localidades -->
    <div v-else class="localidades-list">
      <div v-for="loc in localidadesFiltradas" :key="loc.idEdanLocalidad || loc.id_edan_localidad" class="localidad-card">
        <div class="card-top">
          <div class="card-info">
            <h3>{{ loc.localidad || 'Sin nombre' }}</h3>
            <p>{{ loc.tipoEvento?.nombre || loc.tipo_evento?.nombre || 'Sin tipo' }} · {{ formatDate(loc.fechaEvento || loc.fecha_evento) }}</p>
          </div>
          <span class="badge" :class="getBadgeClass(loc)">{{ getEstadoLabel(loc) }}</span>
        </div>

        <div class="card-stats">
          <span><strong>{{ loc.totalPoblacionAfectada || loc.total_poblacion_afectada || 0 }}</strong> personas</span>
          <span><strong>{{ loc.totalFamiliasAfectadas || loc.total_familias_afectadas || 0 }}</strong> familias</span>
          <span><strong>{{ loc.totalFamiliasDamnificadas || loc.total_familias_damnificadas || 0 }}</strong> damnificadas</span>
        </div>

        <div class="card-actions">
          <button class="btn btn-sm btn-secondary" @click="verDetalle(loc)">Ver detalle</button>
          <template v-if="esRevisable(loc)">
            <button class="btn btn-sm btn-success" :disabled="procesando" @click="aprobar(loc)">Aprobar</button>
            <button class="btn btn-sm btn-danger" :disabled="procesando" @click="rechazar(loc)">Rechazar</button>
          </template>
          <span v-if="loc.idEdan || loc.id_edan" class="consolidado-tag">Consolidada en EDAN #{{ loc.idEdan || loc.id_edan }}</span>
        </div>
      </div>
    </div>

    <!-- Mensaje de resultado -->
    <div v-if="mensaje" class="alert" :class="mensajeTipo === 'ok' ? 'alert-success' : 'alert-error'" style="margin-top:16px">
      {{ mensaje }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { edanLocalidadesService } from '../api/edanLocalidades'

const router = useRouter()
const auth = useAuthStore()

const localidades = ref<any[]>([])
const loading = ref(true)
const procesando = ref(false)
const busqueda = ref('')
const filtro = ref('todas')
const mensaje = ref('')
const mensajeTipo = ref('ok')
const resumen = ref<any>({})

onMounted(async () => {
  await cargarLocalidades()
})

async function cargarLocalidades() {
  loading.value = true
  try {
    if (auth.idMunicipio) {
      const data = await edanLocalidadesService.getByMunicipio(auth.idMunicipio)
      localidades.value = data
      calcularResumen()
    }
  } catch (e: any) {
    mensaje.value = e.response?.data?.detail || 'Error al cargar localidades'
    mensajeTipo.value = 'error'
  } finally {
    loading.value = false
  }
}

function calcularResumen() {
  const total = localidades.value.length
  const consolidadas = localidades.value.filter(l => (l.idEdan || l.id_edan) > 0).length
  const aprobadas = localidades.value.filter(l => getEstadoId(l) === 3).length
  const rechazadas = localidades.value.filter(l => getEstadoId(l) === 4).length
  const pendientes = localidades.value.filter(l => getEstadoId(l) === 2 || getEstadoId(l) === 6).length
  resumen.value = { total, consolidadas, aprobadas, rechazadas, pendientes }
}

function getEstadoId(loc: any): number {
  return loc.idEdanLocalidadEstado || loc.id_edan_localidad_estado || 1
}

function getEstadoLabel(loc: any): string {
  const id = getEstadoId(loc)
  const labels: Record<number, string> = {
    1: 'Borrador', 2: 'Enviado UGR', 3: 'Aprobado', 4: 'Rechazado', 5: 'Aprobado con ajuste', 6: 'En revision'
  }
  return labels[id] || 'Borrador'
}

function getBadgeClass(loc: any): string {
  const id = getEstadoId(loc)
  const classes: Record<number, string> = {
    1: 'badge-gray', 2: 'badge-sent', 3: 'badge-success', 4: 'badge-danger', 5: 'badge-review', 6: 'badge-review'
  }
  return classes[id] || 'badge-gray'
}

function esRevisable(loc: any): boolean {
  const id = getEstadoId(loc)
  return id === 2 || id === 6
}

const localidadesFiltradas = computed(() => {
  let lista = [...localidades.value]

  if (filtro.value === 'pendientes') lista = lista.filter(l => getEstadoId(l) === 2 || getEstadoId(l) === 6)
  else if (filtro.value === 'aprobadas') lista = lista.filter(l => getEstadoId(l) === 3)
  else if (filtro.value === 'rechazadas') lista = lista.filter(l => getEstadoId(l) === 4)
  else if (filtro.value === 'consolidadas') lista = lista.filter(l => (l.idEdan || l.id_edan) > 0)

  if (busqueda.value.trim()) {
    const q = busqueda.value.toLowerCase()
    lista = lista.filter(l =>
      (l.localidad || '').toLowerCase().includes(q) ||
      (l.tipoEvento?.nombre || l.tipo_evento?.nombre || '').toLowerCase().includes(q)
    )
  }

  return lista
})

function verDetalle(loc: any) {
  const id = loc.idEdanLocalidad || loc.id_edan_localidad
  router.push(`/app/reportes/${id}`)
}

async function aprobar(loc: any) {
  procesando.value = true
  mensaje.value = ''
  try {
    const id = loc.idEdanLocalidad || loc.id_edan_localidad
    await edanLocalidadesService.updateState(id, 3)
    mensaje.value = `Localidad "${loc.localidad}" aprobada correctamente`
    mensajeTipo.value = 'ok'
    await cargarLocalidades()
  } catch (e: any) {
    mensaje.value = e.response?.data?.detail || 'Error al aprobar'
    mensajeTipo.value = 'error'
  } finally {
    procesando.value = false
  }
}

async function rechazar(loc: any) {
  if (!confirm(`Rechazar la localidad "${loc.localidad}"?`)) return
  procesando.value = true
  mensaje.value = ''
  try {
    const id = loc.idEdanLocalidad || loc.id_edan_localidad
    await edanLocalidadesService.updateState(id, 4)
    mensaje.value = `Localidad "${loc.localidad}" rechazada`
    mensajeTipo.value = 'ok'
    await cargarLocalidades()
  } catch (e: any) {
    mensaje.value = e.response?.data?.detail || 'Error al rechazar'
    mensajeTipo.value = 'error'
  } finally {
    procesando.value = false
  }
}

function formatDate(d?: string) {
  if (!d) return '-'
  try { return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return d }
}
</script>

<style scoped>
.ugr-localidades-page { max-width: 1100px; margin: 0 auto; }
.resumen-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.chip { display: flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 20px; border: 1px solid var(--gray-200); background: var(--white); font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.15s; color: var(--gray-600); }
.chip:hover { border-color: var(--primary-200); background: var(--primary-50); }
.chip.active { border-color: var(--primary); background: var(--primary-50); color: var(--primary); }
.chip-count { font-weight: 800; font-size: 15px; }
.chip-warning.active { border-color: var(--accent); background: var(--warning-light); color: var(--warning); }
.chip-success.active { border-color: var(--success); background: var(--success-light); color: var(--success); }
.chip-danger.active { border-color: var(--danger); background: var(--danger-light); color: var(--danger); }
.chip-info.active { border-color: var(--primary-light); background: var(--primary-100); color: var(--primary-light); }

.search-bar { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border: 1px solid var(--gray-200); border-radius: var(--radius); background: var(--white); margin-bottom: 16px; }
.search-bar input { flex: 1; border: none; outline: none; font-size: 13px; background: transparent; }
.search-bar svg { color: var(--gray-400); flex-shrink: 0; }

.localidades-list { display: flex; flex-direction: column; gap: 12px; }
.localidad-card { background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-md); padding: 16px 20px; transition: box-shadow 0.15s; }
.localidad-card:hover { box-shadow: var(--shadow-md); }
.card-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
.card-info h3 { font-size: 15px; font-weight: 700; color: var(--gray-800); margin-bottom: 2px; }
.card-info p { font-size: 12px; color: var(--gray-500); }
.card-stats { display: flex; gap: 16px; font-size: 12px; color: var(--gray-600); margin-bottom: 12px; }
.card-stats strong { color: var(--gray-800); }
.card-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.consolidado-tag { font-size: 11px; color: var(--primary); font-weight: 600; background: var(--primary-50); padding: 3px 8px; border-radius: 8px; }

.btn-success { background: var(--success); color: white; border: none; }
.btn-success:hover { background: var(--success-dark); }
.btn-danger { background: var(--danger); color: white; border: none; }
.btn-danger:hover { background: var(--danger-dark); }
.btn-sm { padding: 6px 12px; font-size: 12px; font-weight: 600; border-radius: var(--radius); cursor: pointer; }

.badge { padding: 3px 10px; border-radius: 10px; font-size: 11px; font-weight: 700; }
.badge-gray { background: var(--gray-100); color: var(--gray-500); }
.badge-sent { background: var(--primary-100); color: var(--primary-light); }
.badge-success { background: var(--success-light); color: var(--success); }
.badge-danger { background: var(--danger-light); color: var(--danger); }
.badge-review { background: var(--warning-light); color: var(--warning); }

.loading-area { display: flex; justify-content: center; padding: 60px; }
.empty-state { text-align: center; padding: 60px; }
.empty-state-title { font-size: 16px; font-weight: 700; color: var(--gray-800); margin-bottom: 4px; }
.empty-state-text { font-size: 13px; color: var(--gray-500); }
.alert { padding: 12px 16px; border-radius: var(--radius); font-size: 13px; font-weight: 600; }
.alert-success { background: var(--success-light); color: var(--success); }
.alert-error { background: var(--danger-light); color: var(--danger); }
.edan-theme { }
</style>
