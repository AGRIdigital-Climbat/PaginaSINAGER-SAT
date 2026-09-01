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

    <div v-else>
      <!-- Toolbar: Buscador + Acciones -->
      <div class="table-toolbar">
        <div class="search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="searchQuery" type="text" placeholder="Buscar por nombre, usuario, comunidad, municipio..." />
          <button v-if="searchQuery" class="btn-clear" @click="searchQuery = ''">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="toolbar-actions">
          <span v-if="hasActiveFilters" class="filter-count">{{ activeFiltersCount }} filtros activos</span>
          <button v-if="hasActiveFilters" class="btn btn-sm btn-secondary" @click="clearAllFilters">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
            Limpiar filtros
          </button>
          <button class="btn btn-sm btn-secondary" @click="exportToCSV" title="Exportar a CSV">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Exportar
          </button>
        </div>
      </div>

      <!-- Tabla -->
      <div class="reports-table-container">
        <table class="reports-table">
          <thead>
            <tr>
              <th class="sortable" @click="sort('id_usuario')">
                <span>ID</span>
                <svg v-if="sortField === 'id_usuario'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('nombre')">
                <span>Nombre</span>
                <svg v-if="sortField === 'nombre'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('usuario')">
                <span>Usuario</span>
                <svg v-if="sortField === 'usuario'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th class="sortable" @click="sort('carnet')">
                <span>Carnet</span>
                <svg v-if="sortField === 'carnet'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th>
                <div class="th-filterable">
                  <span>Rol</span>
                  <button v-if="filters.rol" class="filter-active" @click="filters.rol = ''">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  </button>
                </div>
                <select v-model="filters.rol" class="column-filter">
                  <option value="">Todos</option>
                  <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.nombre }}</option>
                </select>
              </th>
              <th>
                <div class="th-filterable">
                  <span>Departamento</span>
                  <button v-if="filters.id_departamento" class="filter-active" @click="filters.id_departamento = ''">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  </button>
                </div>
                <select v-model="filters.id_departamento" class="column-filter" @change="onFilterDepartamentoChange">
                  <option value="">Todos</option>
                  <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
                </select>
              </th>
              <th>
                <div class="th-filterable">
                  <span>Provincia</span>
                  <button v-if="filters.id_provincia" class="filter-active" @click="filters.id_provincia = ''">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  </button>
                </div>
                <select v-model="filters.id_provincia" class="column-filter" :disabled="!filters.id_departamento">
                  <option value="">Todas</option>
                  <option v-for="p in provinciasFiltro" :key="p.id" :value="p.id">{{ p.nombre }}</option>
                </select>
              </th>
              <th>
                <div class="th-filterable">
                  <span>Municipio</span>
                  <button v-if="filters.id_municipio" class="filter-active" @click="filters.id_municipio = ''">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  </button>
                </div>
                <select v-model="filters.id_municipio" class="column-filter" :disabled="!filters.id_provincia">
                  <option value="">Todos</option>
                  <option v-for="m in municipiosFiltro" :key="m.id" :value="m.id">{{ m.nombre }}</option>
                </select>
              </th>
              <th class="sortable" @click="sort('comunidad')">
                <span>Comunidad</span>
                <svg v-if="sortField === 'comunidad'" width="14" height="14" :class="{ 'rotate-180': sortDirection === 'desc' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="18 15 12 9 6 15"/></svg>
              </th>
              <th>
                <div class="th-filterable">
                  <span>Estado</span>
                  <button v-if="filters.activo !== undefined" class="filter-active" @click="filters.activo = undefined">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  </button>
                </div>
                <select v-model="filters.activo" class="column-filter">
                  <option :value="undefined">Todos</option>
                  <option :value="true">Activos</option>
                  <option :value="false">Inactivos</option>
                </select>
              </th>
              <th class="actions-column">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in paginatedUsuarios" :key="u.id_usuario" class="report-row">
              <td><span class="row-id">#{{ u.id_usuario }}</span></td>
              <td><span class="row-text">{{ u.nombre }}</span></td>
              <td><span class="row-text">{{ u.usuario }}</span></td>
              <td><span class="row-text">{{ u.carnet || '-' }}</span></td>
              <td><span class="badge" :class="getRolBadgeClass(u.id_rol)">{{ getRolNombre(u.id_rol) }}</span></td>
              <td><span class="row-text">{{ u.departamento?.nombre || '-' }}</span></td>
              <td><span class="row-text">{{ u.provincia?.nombre || '-' }}</span></td>
              <td><span class="row-text">{{ u.municipio?.nombre || '-' }}</span></td>
              <td><span class="row-text">{{ u.comunidad || '-' }}</span></td>
              <td>
                <span class="badge" :class="u.activo !== false ? 'badge-success' : 'badge-danger'">
                  {{ u.activo !== false ? 'Activo' : 'Inactivo' }}
                </span>
              </td>
              <td>
                <div class="actions-cell">
                  <button v-if="!isUgrMunicipio" class="btn-icon" @click="openEditModal(u)" title="Editar">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button class="btn-icon" @click="toggleActive(u)" :title="u.activo !== false ? 'Desactivar' : 'Activar'">
                    <svg v-if="u.activo !== false" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                    <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Paginaci├│n -->
      <div v-if="totalPages > 1" class="pagination">
        <button class="btn btn-sm btn-secondary" :disabled="currentPage === 1" @click="currentPage = 1">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <button class="btn btn-sm btn-secondary" :disabled="currentPage === 1" @click="currentPage--">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <span class="page-info">P├ígina {{ currentPage }} de {{ totalPages }}</span>
        <button class="btn btn-sm btn-secondary" :disabled="currentPage === totalPages" @click="currentPage++">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
        <button class="btn btn-sm btn-secondary" :disabled="currentPage === totalPages" @click="currentPage = totalPages">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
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
              <div class="input-group">
                <label>Correo electronico</label>
                <input v-model="form.correo" type="email" class="input" placeholder="correo@ejemplo.com" />
              </div>
              <div class="input-group">
                <label>Cargo</label>
                <input v-model="form.cargo" type="text" class="input" placeholder="Cargo o funcion" />
              </div>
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

// Filtros y busqueda
const searchQuery = ref('')
const filters = reactive({
  rol: '' as string | number,
  id_departamento: '' as string | number,
  id_provincia: '' as string | number,
  id_municipio: '' as string | number,
  activo: undefined as boolean | undefined
})

const provinciasFiltro = computed(() => {
  if (!filters.id_departamento) return []
  return catalogos.provincias.filter(p => p.id_departamento === Number(filters.id_departamento))
})

const municipiosFiltro = computed(() => {
  if (!filters.id_provincia) return []
  return catalogos.municipios.filter(m => m.id_provincia === Number(filters.id_provincia))
})

// Ordenamiento
const sortField = ref<keyof Usuario | 'comunidad'>('id_usuario')
const sortDirection = ref<'asc' | 'desc'>('asc')

function sort(field: keyof Usuario | 'comunidad') {
  if (sortField.value === field) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortField.value = field
    sortDirection.value = 'asc'
  }
}

// Paginacion
const currentPage = ref(1)
const itemsPerPage = 10

// Filtrado por busqueda
const filteredBySearch = computed(() => {
  if (!searchQuery.value) return usuarios.value
  const q = searchQuery.value.toLowerCase().trim()
  return usuarios.value.filter(u =>
    u.nombre.toLowerCase().includes(q) ||
    u.usuario.toLowerCase().includes(q) ||
    (u.carnet && u.carnet.toLowerCase().includes(q)) ||
    (u.comunidad && u.comunidad.toLowerCase().includes(q)) ||
    (u.municipio?.nombre && u.municipio.nombre.toLowerCase().includes(q))
  )
})

// Filtrado por columnas
const filteredByColumns = computed(() => {
  let result = filteredBySearch.value
  if (filters.rol) {
    result = result.filter(u => u.id_rol === Number(filters.rol))
  }
  if (filters.id_departamento) {
    result = result.filter(u => u.id_departamento === Number(filters.id_departamento))
  }
  if (filters.id_provincia) {
    result = result.filter(u => u.id_provincia === Number(filters.id_provincia))
  }
  if (filters.id_municipio) {
    result = result.filter(u => u.id_municipio === Number(filters.id_municipio))
  }
  if (filters.activo !== undefined) {
    result = result.filter(u => u.activo === filters.activo)
  }
  return result
})

// Ordenamiento
const sortedUsuarios = computed(() => {
  const result = [...filteredByColumns.value]
  result.sort((a, b) => {
    let aVal: any = a[sortField.value as keyof Usuario]
    let bVal: any = b[sortField.value as keyof Usuario]
    
    if (sortField.value === 'comunidad') {
      aVal = a.comunidad || ''
      bVal = b.comunidad || ''
    }
    
    if (aVal == null) aVal = ''
    if (bVal == null) bVal = ''
    
    if (typeof aVal === 'string') {
      aVal = aVal.toLowerCase()
      bVal = bVal.toLowerCase()
    }
    
    if (aVal < bVal) return sortDirection.value === 'asc' ? -1 : 1
    if (aVal > bVal) return sortDirection.value === 'asc' ? 1 : -1
    return 0
  })
  return result
})

// Paginacion
const totalPages = computed(() => Math.max(1, Math.ceil(sortedUsuarios.value.length / itemsPerPage)))
const paginatedUsuarios = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return sortedUsuarios.value.slice(start, start + itemsPerPage)
})

const hasActiveFilters = computed(() => {
  return searchQuery.value || 
    filters.rol !== '' || 
    filters.id_departamento !== '' || 
    filters.id_provincia !== '' || 
    filters.id_municipio !== '' || 
    filters.activo !== undefined
})

const activeFiltersCount = computed(() => {
  let count = 0
  if (searchQuery.value) count++
  if (filters.rol) count++
  if (filters.id_departamento) count++
  if (filters.id_provincia) count++
  if (filters.id_municipio) count++
  if (filters.activo !== undefined) count++
  return count
})

function clearAllFilters() {
  searchQuery.value = ''
  filters.rol = ''
  filters.id_departamento = ''
  filters.id_provincia = ''
  filters.id_municipio = ''
  filters.activo = undefined
  currentPage.value = 1
}

function onFilterDepartamentoChange() {
  filters.id_provincia = ''
  filters.id_municipio = ''
}

// Exportar a CSV
function exportToCSV() {
  const headers = ['ID', 'Nombre', 'Usuario', 'Carnet', 'Rol', 'Departamento', 'Provincia', 'Municipio', 'Comunidad', 'Estado']
  const rows = sortedUsuarios.value.map(u => [
    u.id_usuario,
    `"${u.nombre.replace(/"/g, '""')}"`,
    `"${u.usuario.replace(/"/g, '""')}"`,
    `"${(u.carnet || '').replace(/"/g, '""')}"`,
    getRolNombre(u.id_rol),
    u.departamento?.nombre || '-',
    u.provincia?.nombre || '-',
    u.municipio?.nombre || '-',
    `"${(u.comunidad || '').replace(/"/g, '""')}"`,
    u.activo !== false ? 'Activo' : 'Inactivo'
  ])
  
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `usuarios_${new Date().toISOString().split('T')[0]}.csv`
  link.click()
}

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
  celular: '', correo: '', cargo: '',
      id_rol: '' as string | number,
  id_departamento: '' as string | number,
  id_provincia: '' as string | number,
  id_municipio: '' as string | number,
  comunidad: ''
})

onMounted(async () => {
  const tasks: Promise<any>[] = [loadUsuarios()]
  if (!catalogos.departamentos.length) tasks.push(catalogos.fetchDepartamentos())
  if (!catalogos.tiposEvento.length) tasks.push(catalogos.fetchCatalogs())
  await Promise.all(tasks)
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
      usuario: '', contrasena: '', nombre: '', carnet: '', celular: '', correo: '', cargo: '',
      id_rol: 7,
      id_departamento: auth.idDepartamento || '',
      id_provincia: auth.idProvincia || '',
      id_municipio: auth.idMunicipio || '',
      comunidad: ''
    })
  } else {
    Object.assign(form, {
      usuario: '', contrasena: '', nombre: '', carnet: '', celular: '', correo: '', cargo: '',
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
    celular: user.celular || '', correo: (user as any).correo || '', cargo: (user as any).cargo || '',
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
        celular: form.celular || undefined, correo: form.correo || undefined, cargo: form.cargo || undefined,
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
</script>

<style scoped>
.usuarios-page { max-width: 1400px; margin: 0 auto; }

/* Toolbar */
.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  padding: 16px;
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--gray-100);
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
  max-width: 400px;
}

.search-box svg {
  position: absolute;
  left: 12px;
  color: var(--gray-400);
  pointer-events: none;
}

.search-box input {
  width: 100%;
  padding: 10px 36px 10px 40px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  font-size: 14px;
  color: var(--gray-800);
}

.search-box input:focus {
  outline: none;
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-50);
}

.btn-clear {
  position: absolute;
  right: 8px;
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: var(--gray-400);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}

.btn-clear:hover {
  background: var(--gray-100);
  color: var(--gray-600);
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.filter-count {
  font-size: 12px;
  color: var(--gray-500);
  font-weight: 500;
}

/* Tabla */
.reports-table-container {
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--gray-100);
  overflow-x: auto;
}

.reports-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 1200px;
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
  white-space: nowrap;
  vertical-align: top;
}

.th-filterable {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.filter-active {
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
}

.filter-active:hover {
  color: var(--primary-dark);
}

.column-filter {
  width: 100%;
  margin-top: 8px;
  padding: 6px 8px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-sm);
  font-size: 12px;
  background: var(--white);
  cursor: pointer;
}

.column-filter:disabled {
  background: var(--gray-50);
  cursor: not-allowed;
  opacity: 0.6;
}

.sortable {
  cursor: pointer;
  user-select: none;
}

.sortable:hover {
  background: var(--gray-100);
}

.sortable svg {
  display: inline-block;
  vertical-align: middle;
  margin-left: 4px;
  transition: transform 0.2s ease;
}

.sortable svg.rotate-180 {
  transform: rotate(180deg);
}

.reports-table td {
  padding: 14px 16px;
  border-bottom: 1px solid var(--gray-50);
  vertical-align: middle;
}

.report-row { transition: var(--transition); }
.report-row:hover { background: var(--gray-50); }

.row-id { font-family: monospace; font-size: 13px; font-weight: 600; color: var(--gray-500); }
.row-text { font-size: 14px; color: var(--gray-800); }

.actions-cell {
  display: flex;
  gap: 4px;
}

.btn-icon {
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gray-500);
  transition: var(--transition);
}

.btn-icon:hover {
  background: var(--gray-100);
  color: var(--gray-700);
}

.actions-column {
  width: 100px;
  text-align: center;
}

/* Paginacion */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 20px;
  border-top: 1px solid var(--gray-100);
  background: var(--gray-50);
}

.page-info {
  font-size: 13px;
  color: var(--gray-600);
  font-weight: 500;
  min-width: 120px;
  text-align: center;
}

/* Modal */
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
  background: var(--danger-light); color: var(--danger); border: 1px solid var(--danger);
}

.badge-info { background: var(--primary-50); color: var(--primary-light); }

@media (max-width: 1024px) {
  .table-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .search-box {
    max-width: none;
  }
  .toolbar-actions {
    justify-content: space-between;
  }
}

@media (max-width: 768px) {
  .form-grid { grid-template-columns: 1fr; }
  .reports-table-container { overflow-x: auto; }
  .reports-table { min-width: 1400px; }
}
</style>

