<template>
  <div class="perfil-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Mi Perfil</h1>
        <p class="page-subtitle">Gestione su información personal — rol {{ rolTexto }}</p>
      </div>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar la ficha del usuario</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargar">Reintentar</button>
    </div>

    <div class="perfil-layout">
      <div class="perfil-main">
        <!-- Cabecera con fondo en degradado + avatar -->
        <div class="profile-card">
          <div class="profile-header-bg"></div>
          <div class="profile-avatar-section">
            <div class="profile-avatar">{{ iniciales }}</div>
            <div class="profile-identity">
              <h2>{{ dato(nombreUsuario) }}</h2>
              <p>{{ rolTexto }} | @{{ dato(cuentaUsuario) }}</p>
            </div>
          </div>
        </div>

        <!-- ═══ Solo lectura ═══ -->
        <div class="card" v-if="!editing">
          <div class="card-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <h3>Información personal</h3>
            <button class="btn btn-primary btn-sm" style="margin-left:auto" :disabled="cargando" @click="startEdit">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Editar
            </button>
          </div>
          <div class="card-body">
            <div class="info-grid">
              <div class="info-block">
                <label>Nombre completo</label>
                <span>{{ dato(nombreUsuario) }}</span>
              </div>
              <div class="info-block">
                <label>Carnet de identidad</label>
                <span>{{ dato(carnet) }}</span>
              </div>
              <div class="info-block">
                <label>Correo electrónico</label>
                <span>{{ dato(correo) }}</span>
              </div>
              <div class="info-block">
                <label>Celular</label>
                <span>{{ dato(celular) }}</span>
              </div>
              <div class="info-block">
                <label>Cargo</label>
                <span>{{ dato(cargo) }}</span>
              </div>
              <div class="info-block">
                <label>Comunidad</label>
                <span>{{ dato(comunidad) }}</span>
              </div>
              <div class="info-block">
                <label>Departamento</label>
                <span>{{ dato(departamento) }}</span>
              </div>
              <div class="info-block">
                <label>Provincia</label>
                <span>{{ dato(provincia) }}</span>
              </div>
              <div class="info-block">
                <label>Municipio</label>
                <span>{{ dato(municipio) }}</span>
              </div>
              <div class="info-block">
                <label>Rol</label>
                <span class="badge badge-primary">{{ rolTexto }}</span>
              </div>
            </div>
            <div class="perfil-meta">
              <span>Usuario: <strong>@{{ dato(cuentaUsuario) }}</strong></span>
              <span>Identificador: <strong>{{ dato(idUsuario) }}</strong></span>
              <span>Estado: <strong>{{ activo ? 'Activo' : 'Inactivo' }}</strong></span>
              <span>Alcance de lectura: <strong>{{ textoAlcance }}</strong></span>
            </div>
          </div>
        </div>

        <!-- ═══ Edición ═══ -->
        <div class="card" v-else>
          <div class="card-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            <h3>Editar perfil</h3>
          </div>
          <div class="card-body">
            <div class="edit-form">
              <div class="section-divider"><span>Datos personales</span></div>
              <div class="form-grid">
                <div class="input-group">
                  <label>Nombre completo</label>
                  <input v-model="editForm.nombre" type="text" class="input" placeholder="Ej. María Elena Quispe Mamani" />
                </div>
                <div class="input-group">
                  <label>Carnet de identidad</label>
                  <input v-model="editForm.carnet" type="text" class="input" placeholder="Ej. 6543210 LP" />
                </div>
                <div class="input-group">
                  <label>Correo electrónico</label>
                  <input v-model="editForm.correo" type="email" class="input" placeholder="Ej. maria.quispe@correo.gob.bo" />
                </div>
                <div class="input-group">
                  <label>Celular</label>
                  <input v-model="editForm.celular" type="tel" class="input" placeholder="Ej. 71234567" />
                </div>
                <div class="input-group">
                  <label>Cargo</label>
                  <input v-model="editForm.cargo" type="text" class="input" placeholder="Ej. Observador comunitario" />
                </div>
                <div class="input-group">
                  <label>Comunidad</label>
                  <input v-model="editForm.comunidad" type="text" class="input" placeholder="Ej. Sapecho" />
                </div>
              </div>

              <div class="section-divider"><span>Ubicación geográfica</span></div>
              <div class="form-grid">
                <div class="input-group">
                  <label>Departamento</label>
                  <select class="input" v-model="editForm.id_departamento" @change="onDepartamentoChange">
                    <option :value="null">— Sin departamento —</option>
                    <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
                  </select>
                </div>
                <div class="input-group">
                  <label>Provincia</label>
                  <select class="input" v-model="editForm.id_provincia" :disabled="!editForm.id_departamento" @change="onProvinciaChange">
                    <option :value="null">— Sin provincia —</option>
                    <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
                  </select>
                </div>
                <div class="input-group">
                  <label>Municipio</label>
                  <select class="input" v-model="editForm.id_municipio" :disabled="!editForm.id_provincia || !editForm.id_departamento">
                    <option :value="null">— Sin municipio —</option>
                    <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
                  </select>
                </div>
              </div>

              <div class="edit-actions">
                <button class="btn btn-secondary" @click="cancelEdit">Cancelar</button>
                <button class="btn btn-primary" @click="saveProfile" :disabled="guardando || faltantes.length > 0">
                  <span v-if="guardando" class="loading-spinner"></span>
                  <span v-else>Guardar Cambios</span>
                </button>
              </div>

              <p class="hint" v-if="faltantes.length">Para guardar le falta: <strong>{{ faltantes.join(' · ') }}</strong></p>
              <div v-if="saveSuccess" class="alert alert-success">Perfil actualizado correctamente</div>
            </div>
          </div>
        </div>
      </div>

      <div class="perfil-sidebar">
        <div class="card">
          <div class="card-body">
            <h3 class="perfil-acc-titulo">Acciones</h3>
            <div class="perfil-acc-lista">
              <button class="btn btn-ghost" style="width:100%" :disabled="cargando || guardando" @click="cargar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>
                Actualizar ficha
              </button>
              <button class="btn btn-danger" style="width:100%" @click="handleLogout">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                Cerrar sesión
              </button>
            </div>
            <p class="perfil-acc-nota">Se limpiarán <code>sinb_token</code> y <code>sinb_user</code> de este dispositivo.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSinbAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'
import { obtenerUsuario, actualizarPerfil, type PerfilUpdate } from '../api/usuarios'
import { SINB_STORAGE_TOKEN, SINB_STORAGE_USER } from '../api/client'
import { mensajeError } from '../api/env'
import { getAlcanceGeo } from '../utils/roles'

/* ═══ C12 — Mi perfil con el DISEÑO de SINAGERSAT (src/views/PerfilView.vue)
   trasladado a SIN-B: cabecera con fondo en degradado + avatar, tarjeta de
   «Información personal» con botón Editar, formulario por secciones
   (Datos personales · Ubicación geográfica) y sidebar «Acciones».

   Lógica SIN-B intacta:
   GET  /usuarios/{id}  → UsuarioResponse (datos + territorio + rol anidados)
   PUT  /usuarios/{id}  → PerfilUpdate: nombre, celular, carnet, comunidad,
                          correo, cargo, id_departamento, id_provincia, id_municipio
   (la contraseña, el rol y el estado los administra Sistemas). ═══ */

const router = useRouter()
const auth = useSinbAuthStore()
const catalogos = useCatalogosStore()

const cargando = ref(false)
const guardando = ref(false)
const error = ref('')
const editing = ref(false)
const saveSuccess = ref(false)
const usuario = ref<any>(null)

const editForm = reactive({
  nombre: '',
  correo: '',
  celular: '',
  carnet: '',
  cargo: '',
  comunidad: '',
  id_departamento: null as number | null,
  id_provincia: null as number | null,
  id_municipio: null as number | null
})

const idUsuario = computed(() => usuario.value?.id_usuario ?? auth.user.userId ?? null)

/* ─── Datos (defensivos: servidor → store → —) ─── */
function dato(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

const nombreUsuario = computed(() => usuario.value?.nombre ?? auth.nombre)
const cuentaUsuario = computed(() => usuario.value?.usuario ?? auth.user.usuario)
const cargo = computed(() => usuario.value?.cargo)
const carnet = computed(() => usuario.value?.carnet)
const correo = computed(() => usuario.value?.correo)
const celular = computed(() => usuario.value?.celular)
const comunidad = computed(() => usuario.value?.comunidad ?? auth.comunidad)

const departamento = computed(() =>
  nombreTerritorio(usuario.value?.departamento) || auth.departamentoNombre)
const provincia = computed(() =>
  nombreTerritorio(usuario.value?.provincia) || auth.provinciaNombre)
const municipio = computed(() =>
  nombreTerritorio(usuario.value?.municipio) || auth.municipioNombre)

const rolTexto = computed(() =>
  nombreTerritorio(usuario.value?.rol) || auth.rol || 'Operador')

const activo = computed(() => {
  const v = usuario.value?.activo
  if (v == null) return true
  return v === true || v === 1 || v === '1' || v === 'true'
})

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

const iniciales = computed(() => {
  const partes = String(nombreUsuario.value ?? '').split(' ').filter(Boolean)
  return ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase() || 'U'
})

function nombreTerritorio(o: any): string {
  if (!o) return ''
  if (typeof o === 'string') return o
  return o.nombre ?? o.name ?? ''
}

const faltantes = computed(() => {
  const f: string[] = []
  if (!String(editForm.nombre ?? '').trim()) f.push('Nombre completo')
  if (editForm.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.correo.trim())) f.push('Correo inválido')
  return f
})

/* ─── Carga ─── */
function volcarForm() {
  const u = usuario.value ?? {}
  editForm.nombre = u.nombre ?? auth.nombre ?? ''
  editForm.correo = u.correo ?? ''
  editForm.celular = u.celular ?? ''
  editForm.carnet = u.carnet ?? ''
  editForm.cargo = u.cargo ?? ''
  editForm.comunidad = u.comunidad ?? auth.comunidad ?? ''
  editForm.id_departamento = numero(u.id_departamento ?? auth.idDepartamento)
  editForm.id_provincia = numero(u.id_provincia ?? auth.idProvincia)
  editForm.id_municipio = numero(u.id_municipio ?? auth.idMunicipio)
}

function numero(v: any): number | null {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

async function cargar() {
  const id = idUsuario.value
  cargando.value = true
  error.value = ''
  try {
    if (id == null) {
      error.value = 'No se pudo identificar la cuenta en este dispositivo. Cierre sesión y vuelva a ingresar.'
      usuario.value = null
      volcarForm()
      return
    }
    const data: any = await obtenerUsuario(id)
    usuario.value = Array.isArray(data) ? (data[0] ?? null) : data
    if (!usuario.value) error.value = 'El servidor devolvió una ficha de usuario vacía.'
    volcarForm()
    await catalogos.fetchDepartamentos()
    const d = editForm.id_departamento
    const p = editForm.id_provincia
    if (d) {
      await catalogos.fetchProvincias(d)
      if (p) await catalogos.fetchMunicipios(p, d)
    }
  } catch (e) {
    error.value = mensajeError(e)
    volcarForm()
  } finally {
    cargando.value = false
  }
}

/* ─── Edición ─── */
function startEdit() {
  volcarForm()
  editing.value = true
  saveSuccess.value = false
  error.value = ''
}

function cancelEdit() {
  editing.value = false
  saveSuccess.value = false
  error.value = ''
  volcarForm()
}

async function onDepartamentoChange() {
  editForm.id_provincia = null
  editForm.id_municipio = null
  catalogos.provincias = []
  catalogos.municipios = []
  const d = editForm.id_departamento
  if (d) await catalogos.fetchProvincias(d)
}

async function onProvinciaChange() {
  editForm.id_municipio = null
  catalogos.municipios = []
  const p = editForm.id_provincia
  const d = editForm.id_departamento
  if (p && d) await catalogos.fetchMunicipios(p, d)
}

async function saveProfile() {
  if (faltantes.value.length) return
  const id = idUsuario.value
  if (id == null) {
    error.value = 'No se pudo identificar la cuenta para guardar los cambios.'
    return
  }
  guardando.value = true
  error.value = ''
  saveSuccess.value = false
  const body: PerfilUpdate = {
    nombre: editForm.nombre.trim() || null,
    correo: editForm.correo.trim() || null,
    celular: editForm.celular.trim() || null,
    carnet: editForm.carnet.trim() || null,
    cargo: editForm.cargo.trim() || null,
    comunidad: editForm.comunidad.trim() || null,
    id_departamento: editForm.id_departamento,
    id_provincia: editForm.id_provincia,
    id_municipio: editForm.id_municipio
  }
  try {
    const data: any = await actualizarPerfil(id, body)
    const resp = Array.isArray(data) ? (data[0] ?? null) : data
    if (resp && typeof resp === 'object') usuario.value = resp
    else usuario.value = { ...(usuario.value ?? {}), ...body }
    refrescarSesion()
    editing.value = false
    saveSuccess.value = true
    setTimeout(() => { saveSuccess.value = false }, 3000)
    await cargar()
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    guardando.value = false
  }
}

/** Sincroniza el store y localStorage con los datos recién guardados. */
function refrescarSesion() {
  const u = usuario.value ?? {}
  auth.user.nombre = u.nombre ?? editForm.nombre
  auth.user.comunidad = u.comunidad ?? editForm.comunidad
  auth.user.idDepartamento = numero(u.id_departamento ?? editForm.id_departamento)
  auth.user.idProvincia = numero(u.id_provincia ?? editForm.id_provincia)
  auth.user.idMunicipio = numero(u.id_municipio ?? editForm.id_municipio)
  try {
    localStorage.setItem(SINB_STORAGE_USER, JSON.stringify(auth.user))
  } catch {
    /* almacenamiento no disponible: el store sigue vivo en memoria */
  }
}

/* ─── Cerrar sesión ─── */
function handleLogout() {
  const confirmar = window.confirm('¿Está seguro que desea cerrar sesión? Se limpiarán los datos locales de la sesión.')
  if (!confirmar) return
  auth.logout()
  localStorage.removeItem(SINB_STORAGE_TOKEN)
  localStorage.removeItem(SINB_STORAGE_USER)
  router.push('/sinb/login')
}

onMounted(() => {
  auth.asegurarCargado()
  void cargar()
})
</script>

<style scoped>
.perfil-page { max-width: 1400px; margin: 0 auto; }

.perfil-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 24px;
  align-items: start;
}

.profile-card {
  background: var(--white, #fff);
  border-radius: var(--radius-md, 10px);
  box-shadow: var(--shadow, 0 1px 3px rgba(0,0,0,.06));
  overflow: hidden;
  margin-bottom: 20px;
}

.profile-header-bg {
  height: 80px;
  background: linear-gradient(135deg, var(--sinb-700, #15803d), var(--sinb, #2ecc71));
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
  background: linear-gradient(135deg, var(--sinb, #2ecc71), var(--sinb-700, #15803d));
  color: var(--white, #fff);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 800;
  border: 4px solid var(--white, #fff);
  box-shadow: var(--shadow, 0 1px 3px rgba(0,0,0,.06));
  flex-shrink: 0;
}

.profile-identity h2 {
  font-size: 20px;
  font-weight: 800;
  color: var(--gray-900, #111827);
  margin-top: 36px;
}

.profile-identity p {
  font-size: 13px;
  color: var(--gray-500, #6b7280);
  margin-top: 2px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 24px;
  border-bottom: 1px solid var(--gray-100, #f3f4f6);
}

.card-header h3 {
  font-size: 15px;
  font-weight: 700;
  color: var(--gray-800, #1f2937);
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
  color: var(--gray-400, #9ca3af);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 4px;
}

.info-block span {
  font-size: 14px;
  font-weight: 500;
  color: var(--gray-800, #1f2937);
}

.perfil-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px dashed var(--gray-200, #e5e7eb);
  font-size: 12.5px;
  color: var(--gray-500, #6b7280);
}
.perfil-meta strong { color: var(--gray-800, #1f2937); }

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
  background: var(--gray-200, #e5e7eb);
}

.section-divider:first-child { margin-top: 0; }

.section-divider span {
  font-size: 11px;
  font-weight: 700;
  color: var(--gray-400, #9ca3af);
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
  border-radius: var(--radius, 8px);
  font-size: 13px;
  font-weight: 500;
  margin-top: 16px;
}

.alert-success {
  background: var(--success-light, #d1fae5);
  color: var(--success, #059669);
  border: 1px solid var(--success, #059669);
}

.hint { font-size: 12.5px; color: #b45309; margin: 12px 0 0; }

.perfil-acc-titulo {
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 16px;
  color: var(--gray-800, #1f2937);
}
.perfil-acc-lista { display: flex; flex-direction: column; gap: 8px; }
.perfil-acc-nota {
  font-size: 12px;
  color: var(--gray-500, #6b7280);
  line-height: 1.5;
  margin: 14px 0 0;
}
.perfil-acc-nota code {
  background: var(--gray-100, #f3f4f6);
  border-radius: 4px;
  padding: 1px 5px;
  font-size: 11.5px;
}

@media (max-width: 1024px) {
  .perfil-layout { grid-template-columns: 1fr; }
  .info-grid { grid-template-columns: 1fr; }
  .form-grid { grid-template-columns: 1fr; }
}
</style>
