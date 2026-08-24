<template>
  <div class="usuarios-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ isUgrMunicipio ? 'Responsables Locales' : 'Gestion de Usuarios' }}</h1>
        <p class="page-subtitle">{{ isUgrMunicipio ? 'Crear responsables locales de su municipio' : 'Registrar y administrar usuarios del sistema' }}</p>
      </div>
      <button class="btn btn-primary" @click="openCreateModal">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        {{ isUgrMunicipio ? 'Nuevo Responsable' : 'Nuevo Usuario' }}
      </button>
    </div>

    <div v-if="loading" class="loading-area">
      <div class="loading-spinner" style="width:36px;height:36px"></div>
    </div>

    <div v-else-if="usuarios.length === 0" class="empty-state">
      <div class="empty-state-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
      </div>
      <p class="empty-state-title">Sin usuarios registrados</p>
      <p class="empty-state-text">Cree el primer usuario del sistema</p>
    </div>

    <div v-else class="reports-table-container">
      <table class="reports-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Usuario</th>
            <th>Carnet</th>
            <th>Rol</th>
            <th>Ubicacion</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in usuarios" :key="u.id_usuario" class="report-row">
            <td><span class="row-id">#{{ u.id_usuario }}</span></td>
            <td><span class="row-community">{{ u.nombre }}</span></td>
            <td><span class="row-type">{{ u.usuario }}</span></td>
            <td><span class="row-type">{{ u.carnet || '-' }}</span></td>
            <td><span class="badge" :class="getRolBadgeClass(u.id_rol)">{{ getRolNombre(u.id_rol) }}</span></td>
            <td><span class="row-date">{{ getUbicacion(u) }}</span></td>
            <td><span class="badge" :class="u.activo !== false ? 'badge-success' : 'badge-danger'">{{ u.activo !== false ? 'Activo' : 'Inactivo' }}</span></td>
            <td>
              <div style="display:flex;gap:4px">
                <button v-if="!isUgrMunicipio" class="btn btn-ghost btn-sm" @click="openEditModal(u)" title="Editar">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="btn btn-ghost btn-sm" @click="toggleActive(u)" :title="u.activo !== false ? 'Desactivar' : 'Activar'">
                  <svg v-if="u.activo !== false" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                  <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <div class="modal-header">
          <h2>{{ editingUser ? 'Editar Usuario' : 'Nuevo Usuario' }}</h2>
          <button class="btn-close" @click="closeModal">&times;</button>
        </div>
        <form @submit.prevent="handleSubmit" class="modal-body">
          <div v-if="formError" class="alert alert-error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            {{ formError }}
          </div>

          <div class="form-section">
            <h3>Datos de Acceso</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Usuario (Carnet)</label>
                <input v-model="form.usuario" type="text" class="input" placeholder="CI como usuario" :disabled="!!editingUser" required />
              </div>
              <div class="input-group">
                <label :class="{ required: !editingUser }">Contrasena</label>
                <input v-model="form.contrasena" type="password" class="input" :placeholder="editingUser ? 'Dejar vacio para no cambiar' : 'Minimo 6 caracteres'" :required="!editingUser" minlength="6" />
              </div>
            </div>
          </div>

          <div class="form-section">
            <h3>Datos Personales</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Nombre Completo</label>
                <input v-model="form.nombre" type="text" class="input" placeholder="Nombre y apellidos" required />
              </div>
              <div class="input-group">
                <label>Carnet de Identidad</label>
                <input v-model="form.carnet" type="text" class="input" placeholder="Numero de CI" />
              </div>
              <div class="input-group">
                <label>Celular</label>
                <input v-model="form.celular" type="tel" class="input" placeholder="Numero de celular" />
              </div>
              <div class="input-group">
                <label class="required">Rol</label>
                <select v-model="form.id_rol" class="input" required :disabled="isUgrMunicipio">
                  <option value="" disabled>Seleccione un rol</option>
                  <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.nombre }}</option>
                </select>
              </div>
            </div>
          </div>

          <div class="form-section">
            <h3>Ubicacion Geografica</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Departamento</label>
                <select v-model="form.id_departamento" class="input" @change="onDepartamentoChange" required :disabled="isUgrMunicipio">
                  <option value="" disabled>Seleccione</option>
                  <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label class="required">Provincia</label>
                <select v-model="form.id_provincia" class="input" @change="onProvinciaChange" required :disabled="isUgrMunicipio || !form.id_departamento">
                  <option value="" disabled>Seleccione</option>
                  <option v-for="p in provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label class="required">Municipio</label>
                <select v-model="form.id_municipio" class="input" required :disabled="isUgrMunicipio || !form.id_provincia">
                  <option value="" disabled>Seleccione</option>
                  <option v-for="m in municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label>Comunidad</label>
                <input v-model="form.comunidad" type="text" class="input" placeholder="Nombre de la comunidad" />
              </div>
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">Cancelar</button>
            <button type="submit" class="btn btn-primary" :disabled="submitting">
              <span v-if="submitting" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
              {{ editingUser ? 'Guardar Cambios' : 'Crear Usuario' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useCatalogosStore } from '../stores/catalogos'
import { useAuthStore } from '../stores/auth'
import { usuariosService } from '../api/usuarios'
import type { Usuario } from '../types'

const catalogos = useCatalogosStore()
const auth = useAuthStore()

const isUgrMunicipio = computed(() => auth.idRol === 6)

const usuarios = ref<Usuario[]>([])
const loading = ref(true)
const showModal = ref(false)
const editingUser = ref<Usuario | null>(null)
const submitting = ref(false)
const formError = ref('')

const provincias = ref<any[]>([])
const municipios = ref<any[]>([])

const roles = computed(() => {
  const apiRoles = catalogos.roles.map(r => ({ id: r.id_rol, nombre: r.nombre }))
  if (!apiRoles.length) {
    return [
      { id: 1, nombre: 'Superadmin' },
      { id: 2, nombre: 'Admin' },
      { id: 3, nombre: 'VIDECI Regional' },
      { id: 4, nombre: 'UGR Sectores' },
      { id: 5, nombre: 'UGR Gobernacion' },
      { id: 6, nombre: 'UGR Municipio' },
      { id: 7, nombre: 'Responsable Local' },
      { id: 8, nombre: 'Alcalde' }
    ]
  }
  if (isUgrMunicipio.value) {
    return apiRoles.filter(r => r.id === 7 || r.id === 8)
  }
  return apiRoles
})

const form = reactive({
  usuario: '',
  contrasena: '',
  nombre: '',
  carnet: '',
  celular: '',
  id_rol: '' as string | number,
  id_departamento: '' as string | number,
  id_provincia: '' as string | number,
  id_municipio: '' as string | number,
  comunidad: ''
})

onMounted(async () => {
  await Promise.all([
    catalogos.fetchDepartamentos(),
    catalogos.fetchCatalogs(),
    loadUsuarios()
  ])
})

async function loadUsuarios() {
  loading.value = true
  try {
    let data: Usuario[]
    if (isUgrMunicipio.value && auth.idMunicipio) {
      data = await usuariosService.getUsuarios({ id_municipio: auth.idMunicipio })
      data = data.filter(u => u.id_municipio === auth.idMunicipio)
    } else {
      data = await usuariosService.getUsuarios()
    }
    usuarios.value = data
  } catch (e: any) {
    console.error('Error loading users:', e)
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  editingUser.value = null
  formError.value = ''

  if (isUgrMunicipio.value) {
    Object.assign(form, {
      usuario: '', contrasena: '', nombre: '', carnet: '', celular: '',
      id_rol: 7,
      id_departamento: auth.idDepartamento || '',
      id_provincia: auth.idProvincia || '',
      id_municipio: auth.idMunicipio || '',
      comunidad: ''
    })
  } else {
    Object.assign(form, {
      usuario: '', contrasena: '', nombre: '', carnet: '', celular: '',
      id_rol: '', id_departamento: '', id_provincia: '', id_municipio: '', comunidad: ''
    })
  }

  provincias.value = []
  municipios.value = []

  if (isUgrMunicipio.value && auth.idDepartamento) {
    catalogos.fetchProvincias(Number(auth.idDepartamento)).then(() => {
      provincias.value = catalogos.provincias
      if (auth.idProvincia) {
        catalogos.fetchMunicipios(Number(auth.idProvincia), Number(auth.idDepartamento)).then(() => {
          municipios.value = catalogos.municipios
        })
      }
    })
  }

  showModal.value = true
}

function openEditModal(user: Usuario) {
  editingUser.value = user
  formError.value = ''
  Object.assign(form, {
    usuario: user.usuario || '',
    contrasena: '',
    nombre: user.nombre || '',
    carnet: user.carnet || '',
    celular: user.celular || '',
    id_rol: user.id_rol || '',
    id_departamento: user.id_departamento || user.departamento?.id || '',
    id_provincia: user.id_provincia || user.provincia?.id || '',
    id_municipio: user.id_municipio || user.municipio?.id || '',
    comunidad: user.comunidad || ''
  })
  provincias.value = []
  municipios.value = []
  if (form.id_departamento) {
    catalogos.fetchProvincias(Number(form.id_departamento)).then(() => {
      provincias.value = catalogos.provincias
      if (form.id_provincia) {
        catalogos.fetchMunicipios(Number(form.id_provincia), Number(form.id_departamento)).then(() => {
          municipios.value = catalogos.municipios
        })
      }
    })
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingUser.value = null
  formError.value = ''
}

async function onDepartamentoChange() {
  form.id_provincia = ''
  form.id_municipio = ''
  provincias.value = []
  municipios.value = []
  if (form.id_departamento) {
    await catalogos.fetchProvincias(Number(form.id_departamento))
    provincias.value = catalogos.provincias
  }
}

async function onProvinciaChange() {
  form.id_municipio = ''
  municipios.value = []
  if (form.id_provincia) {
    await catalogos.fetchMunicipios(Number(form.id_provincia), Number(form.id_departamento))
    municipios.value = catalogos.municipios
  }
}

async function handleSubmit() {
  formError.value = ''
  submitting.value = true
  try {
    if (editingUser.value) {
      const payload: any = {
        nombre: form.nombre,
        id_rol: Number(form.id_rol),
        id_departamento: Number(form.id_departamento),
        id_provincia: Number(form.id_provincia),
        id_municipio: Number(form.id_municipio),
        comunidad: form.comunidad || undefined,
        carnet: form.carnet || undefined,
        celular: form.celular || undefined,
      }
      if (form.contrasena) payload.contrasena = form.contrasena
      await usuariosService.updateUsuario(editingUser.value.id_usuario, payload)
    } else {
      await usuariosService.createUsuario({
        usuario: form.usuario.trim(),
        contrasena: form.contrasena,
        nombre: form.nombre.trim(),
        id_rol: isUgrMunicipio.value ? 7 : Number(form.id_rol),
        carnet: form.carnet || undefined,
        celular: form.celular || undefined,
        id_departamento: Number(form.id_departamento),
        id_provincia: Number(form.id_provincia),
        id_municipio: Number(form.id_municipio),
        comunidad: form.comunidad || undefined,
      })
    }
    closeModal()
    await loadUsuarios()
  } catch (e: any) {
    formError.value = e.response?.data?.detail || e.response?.data?.message || 'Error al guardar usuario'
  } finally {
    submitting.value = false
  }
}

async function toggleActive(user: Usuario) {
  const action = user.activo !== false ? 'desactivar' : 'activar'
  if (!confirm(`Desea ${action} al usuario ${user.nombre}?`)) return
  try {
    await usuariosService.updateUsuario(user.id_usuario, { activo: user.activo === false })
    await loadUsuarios()
  } catch (e: any) {
    alert(e.response?.data?.detail || 'Error al actualizar usuario')
  }
}

function getRolNombre(id?: number) {
  return roles.value.find(r => r.id === id)?.nombre || 'Sin rol'
}

function getRolBadgeClass(id?: number) {
  const colors: Record<number, string> = {
    1: 'badge-danger', 2: 'badge-primary', 3: 'badge-info',
    4: 'badge-success', 5: 'badge-warning', 6: 'badge-gray',
    7: 'badge-info', 8: 'badge-success'
  }
  return colors[id || 0] || 'badge-gray'
}

function getUbicacion(u: Usuario) {
  const parts = [u.municipio?.nombre, u.departamento?.nombre].filter(Boolean)
  return parts.length ? parts.join(', ') : '-'
}
</script>

<style scoped>
.usuarios-page { max-width: 1200px; margin: 0 auto; }

.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000;
  display: flex; align-items: center; justify-content: center; padding: 20px;
}

.modal {
  background: var(--white); border-radius: var(--radius-md); width: 100%; max-width: 720px;
  max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow-lg);
}

.modal-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 24px; border-bottom: 1px solid var(--gray-100);
}

.modal-header h2 { font-size: 18px; font-weight: 700; color: var(--gray-900); }

.btn-close {
  width: 32px; height: 32px; border: none; background: var(--gray-100);
  border-radius: 50%; font-size: 18px; cursor: pointer; color: var(--gray-500);
  display: flex; align-items: center; justify-content: center;
}

.modal-body { padding: 24px; }

.form-section { margin-bottom: 24px; }

.form-section h3 {
  font-size: 13px; font-weight: 700; color: var(--gray-600);
  text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 14px;
  padding-bottom: 8px; border-bottom: 1px solid var(--gray-100);
}

.form-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 14px;
}

.modal-actions {
  display: flex; justify-content: flex-end; gap: 10px;
  padding-top: 20px; border-top: 1px solid var(--gray-100);
}

.alert {
  display: flex; align-items: center; gap: 8px; padding: 12px 16px;
  border-radius: var(--radius); font-size: 13px; font-weight: 500; margin-bottom: 16px;
}

.alert-error {
  background: #fef2f2; color: #991b1b; border: 1px solid #fecaca;
}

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

.badge-info { background: #eff6ff; color: #1d4ed8; }

@media (max-width: 768px) {
  .form-grid { grid-template-columns: 1fr; }
  .reports-table-container { overflow-x: auto; }
  .reports-table { min-width: 800px; }
}
</style>
