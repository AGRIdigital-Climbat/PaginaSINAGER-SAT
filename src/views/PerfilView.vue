<template>
  <div class="perfil-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Mi Perfil</h1>
        <p class="page-subtitle">Gestione su informacion personal</p>
      </div>
    </div>

    <div class="perfil-layout">
      <div class="perfil-main">
        <div class="profile-card">
          <div class="profile-header-bg"></div>
          <div class="profile-avatar-section">
            <div class="profile-avatar">{{ userInitials }}</div>
            <div class="profile-identity">
              <h2>{{ auth.nombre }}</h2>
              <p>{{ auth.rol || 'Operador' }} | {{ auth.usuario }}</p>
            </div>
          </div>
        </div>

        <div class="card" v-if="!editing">
          <div class="card-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <h3>Informacion Personal</h3>
            <button class="btn btn-primary btn-sm" style="margin-left:auto" @click="startEdit">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Editar
            </button>
          </div>
          <div class="card-body">
            <div class="info-grid">
              <div class="info-block">
                <label>Nombre Completo</label>
                <span>{{ auth.nombre || '-' }}</span>
              </div>
              <div class="info-block">
                <label>Carnet de Identidad</label>
                <span>{{ auth.carnet || auth.usuario || '-' }}</span>
              </div>
              <div class="info-block">
                <label>Celular</label>
                <span>{{ auth.celular || '-' }}</span>
              </div>
              <div class="info-block">
                <label>Comunidad</label>
                <span>{{ auth.comunidad || '-' }}</span>
              </div>
              <div class="info-block">
                <label>Departamento</label>
                <span>{{ auth.departamentoNombre || '-' }}</span>
              </div>
              <div class="info-block">
                <label>Provincia</label>
                <span>{{ auth.provinciaNombre || '-' }}</span>
              </div>
              <div class="info-block">
                <label>Municipio</label>
                <span>{{ auth.municipioNombre || '-' }}</span>
              </div>
              <div class="info-block">
                <label>Rol</label>
                <span class="badge badge-primary">{{ auth.rol || 'Operador' }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="card" v-else>
          <div class="card-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            <h3>Editar Perfil</h3>
          </div>
          <div class="card-body">
            <div class="edit-form">
              <div class="section-divider"><span>Datos Personales</span></div>
              <div class="form-grid">
                <div class="input-group">
                  <label>Nombre Completo</label>
                  <input v-model="editForm.nombre" type="text" class="input" />
                </div>
                <div class="input-group">
                  <label>Celular</label>
                  <input v-model="editForm.celular" type="tel" class="input" />
                </div>
                <div class="input-group">
                  <label>Comunidad</label>
                  <input v-model="editForm.comunidad" type="text" class="input" />
                </div>
              </div>

              <div class="section-divider"><span>Ubicacion Geografica</span></div>
              <div class="form-grid">
                <div class="input-group">
                  <label>Departamento</label>
                  <select v-model="editForm.id_departamento" class="input" @change="onDepartamentoChange">
                    <option :value="null">Seleccione...</option>
                    <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
                  </select>
                </div>
                <div class="input-group">
                  <label>Provincia</label>
                  <select v-model="editForm.id_provincia" class="input" :disabled="!editForm.id_departamento" @change="onProvinciaChange">
                    <option :value="null">Seleccione...</option>
                    <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
                  </select>
                </div>
                <div class="input-group">
                  <label>Municipio</label>
                  <select v-model="editForm.id_municipio" class="input" :disabled="!editForm.id_provincia">
                    <option :value="null">Seleccione...</option>
                    <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
                  </select>
                </div>
              </div>

              <div class="edit-actions">
                <button class="btn btn-secondary" @click="cancelEdit">Cancelar</button>
                <button class="btn btn-primary" @click="saveProfile" :disabled="auth.isLoading">
                  <span v-if="auth.isLoading" class="loading-spinner"></span>
                  <span v-else>Guardar Cambios</span>
                </button>
              </div>

              <div v-if="saveSuccess" class="alert alert-success">Perfil actualizado correctamente</div>
            </div>
          </div>
        </div>
      </div>

      <div class="perfil-sidebar">
        <div class="card">
          <div class="card-body">
            <h3 style="font-size:14px;font-weight:700;margin-bottom:16px;color:var(--gray-800)">Acciones</h3>
            <div style="display:flex;flex-direction:column;gap:8px">
              <router-link to="/sinagersat/edanlocal/nuevo" class="btn btn-primary" style="width:100%">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Nuevo Reporte
              </router-link>
              <router-link to="/sinagersat/edanlocal/historial" class="btn btn-secondary" style="width:100%">Ver Historial</router-link>
              <button class="btn btn-danger" style="width:100%;margin-top:8px" @click="handleLogout">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                Cerrar Sesion
              </button>
            </div>
          </div>
        </div>

        <div class="card" style="margin-top:16px">
          <div class="card-body">
            <h3 style="font-size:14px;font-weight:700;margin-bottom:12px;color:var(--gray-800)">Resumen de Actividad</h3>
            <div style="display:flex;flex-direction:column;gap:10px">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="font-size:13px;color:var(--gray-500)">Total reportes</span>
                <span style="font-size:16px;font-weight:800;color:var(--gray-800)">{{ reportes.totalReportes }}</span>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="font-size:13px;color:var(--gray-500)">Enviados</span>
                <span style="font-size:16px;font-weight:800;color:var(--warning)">{{ reportes.reportesPorEstado.pendientes }}</span>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="font-size:13px;color:var(--gray-500)">Aprobados</span>
                <span style="font-size:16px;font-weight:800;color:var(--success)">{{ reportes.reportesPorEstado.aprobados }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'
import { useReportesStore } from '../stores/reportes'

const auth = useAuthStore()
const catalogos = useCatalogosStore()
const reportes = useReportesStore()
const router = useRouter()

const editing = ref(false)
const saveSuccess = ref(false)

const userInitials = computed(() => {
  const n = auth.nombre || ''
  const parts = n.split(' ').filter(Boolean)
  return (parts[0]?.[0] || '') + (parts[1]?.[0] || '') || 'U'
})

const editForm = reactive({
  nombre: '',
  celular: '',
  comunidad: '',
  id_departamento: null as number | null,
  id_provincia: null as number | null,
  id_municipio: null as number | null,
  departamentoNombre: '',
  provinciaNombre: '',
  municipioNombre: ''
})

onMounted(() => {
  catalogos.fetchDepartamentos()
  reportes.loadReportes()
})

function startEdit() {
  editForm.nombre = auth.nombre || ''
  editForm.celular = auth.celular || ''
  editForm.comunidad = auth.comunidad || ''
  editForm.id_departamento = auth.idDepartamento
  editForm.id_provincia = auth.idProvincia
  editForm.id_municipio = auth.idMunicipio
  editForm.departamentoNombre = auth.departamentoNombre || ''
  editForm.provinciaNombre = auth.provinciaNombre || ''
  editForm.municipioNombre = auth.municipioNombre || ''
  editing.value = true
  saveSuccess.value = false
}

function cancelEdit() {
  editing.value = false
  saveSuccess.value = false
}

function onDepartamentoChange() {
  editForm.id_provincia = null
  editForm.id_municipio = null
  if (editForm.id_departamento) {
    catalogos.fetchProvincias(editForm.id_departamento)
  }
}

function onProvinciaChange() {
  editForm.id_municipio = null
  if (editForm.id_provincia && editForm.id_departamento) {
    catalogos.fetchMunicipios(editForm.id_provincia, editForm.id_departamento)
  }
}

async function saveProfile() {
  const depto = catalogos.departamentos.find(d => d.id === editForm.id_departamento)
  const prov = catalogos.provincias.find(p => p.id === editForm.id_provincia)
  const muni = catalogos.municipios.find(m => m.id === editForm.id_municipio)

  const ok = await auth.updateProfile({
    nombre: editForm.nombre,
    celular: editForm.celular,
    comunidad: editForm.comunidad,
    id_departamento: editForm.id_departamento || undefined,
    id_provincia: editForm.id_provincia || undefined,
    id_municipio: editForm.id_municipio || undefined,
    departamentoNombre: depto?.nombre,
    provinciaNombre: prov?.nombre,
    municipioNombre: muni?.nombre
  })

  if (ok) {
    editing.value = false
    saveSuccess.value = true
    setTimeout(() => { saveSuccess.value = false }, 3000)
  }
}

function handleLogout() {
  if (confirm('Esta seguro que desea cerrar sesion?')) {
    auth.logout()
    router.push('/login')
  }
}
</script>

<style scoped>
.perfil-page { max-width: 1100px; margin: 0 auto; }

.perfil-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 24px;
  align-items: start;
}

.profile-card {
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow);
  overflow: hidden;
  margin-bottom: 20px;
}

.profile-header-bg {
  height: 80px;
  background: linear-gradient(135deg, var(--primary-dark), var(--primary-light));
}

.profile-avatar-section {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 24px 24px;
  margin-top: -36px;
}

.profile-avatar {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--primary), var(--primary-light));
  color: var(--white);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 800;
  border: 4px solid var(--white);
  box-shadow: var(--shadow);
  flex-shrink: 0;
}

.profile-identity h2 {
  font-size: 20px;
  font-weight: 800;
  color: var(--gray-900);
  margin-top: 36px;
}

.profile-identity p {
  font-size: 13px;
  color: var(--gray-500);
  margin-top: 2px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 24px;
  border-bottom: 1px solid var(--gray-100);
}

.card-header h3 {
  font-size: 15px;
  font-weight: 700;
  color: var(--gray-800);
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.info-block label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-400);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 4px;
}

.info-block span {
  font-size: 14px;
  font-weight: 500;
  color: var(--gray-800);
}

.section-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 0 16px;
}

.section-divider::before,
.section-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--gray-200);
}

.section-divider span {
  font-size: 11px;
  font-weight: 700;
  color: var(--gray-400);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  white-space: nowrap;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 16px;
}

.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 24px;
}

.alert {
  padding: 12px 14px;
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 500;
  margin-top: 16px;
}

.alert-success {
  background: var(--success-light);
  color: var(--success);
  border: 1px solid var(--success);
}

@media (max-width: 1024px) {
  .perfil-layout { grid-template-columns: 1fr; }
  .info-grid { grid-template-columns: 1fr; }
  .form-grid { grid-template-columns: 1fr; }
}
</style>
