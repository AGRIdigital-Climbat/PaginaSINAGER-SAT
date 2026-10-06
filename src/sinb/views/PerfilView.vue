<template>
  <div class="sinb-perfil">
    <div class="sinb-page-header">
      <div>
        <p class="sinb-kicker">Configuración · SIN-B</p>
        <h1 class="sinb-page-title">Mi perfil</h1>
        <p class="sinb-page-sub">Datos de cuenta, contacto y alcance geográfico — rol {{ rolTexto }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <span class="sinb-badge" :class="activo ? 'sinb-badge-verde' : 'sinb-badge-sindato'">
          {{ activo ? 'Cuenta activa' : 'Cuenta inactiva' }}
        </span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="cargando" @click="cargar">Actualizar</button>
      </div>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar la ficha del usuario</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargar">Reintentar</button>
    </div>

    <!-- ═══ Datos en tarjetas ═══ -->
    <div class="perfil-cartas">
      <div class="perfil-carta">
        <div class="perfil-carta-head">
          <span class="perfil-avatar">{{ iniciales }}</span>
          <div>
            <p class="perfil-nombre">{{ dato(nombreUsuario) }}</p>
            <p class="perfil-sub">@{{ dato(cuentaUsuario) }} · {{ rolTexto }}</p>
          </div>
        </div>
        <div class="perfil-filas">
          <div><p class="sinb-field-label">Identificador</p><p class="sinb-field-value">{{ dato(idUsuario) }}</p></div>
          <div><p class="sinb-field-label">Cargo</p><p class="sinb-field-value">{{ dato(cargo) }}</p></div>
          <div><p class="sinb-field-label">Carnet de identidad</p><p class="sinb-field-value">{{ dato(carnet) }}</p></div>
          <div><p class="sinb-field-label">Estado</p><p class="sinb-field-value">{{ activo ? 'Activo' : 'Inactivo' }}</p></div>
        </div>
      </div>

      <div class="perfil-carta">
        <p class="perfil-carta-titulo">Contacto</p>
        <div class="perfil-filas">
          <div><p class="sinb-field-label">Correo electrónico</p><p class="sinb-field-value">{{ dato(correo) }}</p></div>
          <div><p class="sinb-field-label">Celular</p><p class="sinb-field-value">{{ dato(celular) }}</p></div>
          <div><p class="sinb-field-label">Comunidad</p><p class="sinb-field-value">{{ dato(comunidad) }}</p></div>
          <div><p class="sinb-field-label">Usuario</p><p class="sinb-field-value">{{ dato(cuentaUsuario) }}</p></div>
        </div>
      </div>

      <div class="perfil-carta">
        <p class="perfil-carta-titulo">Alcance geográfico</p>
        <div class="perfil-filas">
          <div><p class="sinb-field-label">Departamento</p><p class="sinb-field-value">{{ dato(departamento) }}</p></div>
          <div><p class="sinb-field-label">Provincia</p><p class="sinb-field-value">{{ dato(provincia) }}</p></div>
          <div><p class="sinb-field-label">Municipio</p><p class="sinb-field-value">{{ dato(municipio) }}</p></div>
          <div><p class="sinb-field-label">Comunidad</p><p class="sinb-field-value">{{ dato(comunidad) }}</p></div>
        </div>
        <p class="perfil-alcance">Alcance de lectura: <strong>{{ textoAlcance }}</strong></p>
      </div>
    </div>

    <div v-if="ok" class="wiz-ok" style="margin:16px 0">{{ ok }}</div>

    <!-- ═══ Formulario editable (mismo patrón vertical que TemporalesFormView) ═══ -->
    <div class="wiz-card">
      <p class="sinb-kicker">Editar mis datos</p>
      <p class="perfil-form-sub">Solo datos personales y geografía — la contraseña, el rol y el estado los administra el equipo de sistemas.</p>

      <div class="wiz-fields">
        <div class="wiz-field">
          <label>1. Nombre completo <span class="req">*</span></label>
          <input type="text" class="input" v-model="form.nombre" placeholder="Ej. María Elena Quispe Mamani" />
          <p class="hint">Como aparece en su carnet de identidad. Ej. “Juan Carlos Rojas Pérez”.</p>
        </div>

        <div class="wiz-field">
          <label>2. Correo electrónico</label>
          <input type="email" class="input" v-model="form.correo" placeholder="Ej. maria.quispe@correo.gob.bo" />
          <p class="hint">Donde recibirá las notificaciones de SIN-B. Ej. nombre@dominio.gob.bo.</p>
        </div>

        <div class="wiz-field">
          <label>3. Celular</label>
          <input type="text" class="input" v-model="form.celular" placeholder="Ej. 71234567" />
          <p class="hint">Nueve dígitos con lada sin espacios. Ej. 71234567.</p>
        </div>

        <div class="wiz-field">
          <label>4. Carnet de identidad</label>
          <input type="text" class="input" v-model="form.carnet" placeholder="Ej. 6543210 LP" />
          <p class="hint">Número y extensión del CI. Ej. 6543210 LP.</p>
        </div>

        <div class="wiz-field">
          <label>5. Cargo</label>
          <input type="text" class="input" v-model="form.cargo" placeholder="Ej. Técnico meteorólogo" />
          <p class="hint">Función que desempeña en la institución. Ej. “Observador comunitario”.</p>
        </div>

        <div class="wiz-field">
          <label>6. Comunidad</label>
          <input type="text" class="input" v-model="form.comunidad" placeholder="Ej. San Juan de Corocoro" />
          <p class="hint">Nombre de la comunidad con la que se identifica. Ej. “Sapecho”.</p>
        </div>

        <div class="wiz-field">
          <label>7. Departamento</label>
          <select class="input" v-model="form.id_departamento" @change="onDepartamentoChange">
            <option :value="null">— Sin departamento —</option>
            <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
          </select>
          <p class="hint">Departamento donde trabaja. Ej. La Paz.</p>
        </div>

        <div class="wiz-field">
          <label>8. Provincia</label>
          <select class="input" v-model="form.id_provincia" :disabled="!form.id_departamento" @change="onProvinciaChange">
            <option :value="null">— Sin provincia —</option>
            <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
          </select>
          <p class="hint">Se carga al elegir el departamento. Ej. Aroma.</p>
        </div>

        <div class="wiz-field">
          <label>9. Municipio</label>
          <select class="input" v-model="form.id_municipio" :disabled="!form.id_provincia || !form.id_departamento">
            <option :value="null">— Sin municipio —</option>
            <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
          </select>
          <p class="hint">Se carga al elegir la provincia. Ej. Sajama.</p>
        </div>
      </div>

      <div class="wizard-nav">
        <button type="button" class="btn btn-ghost" :disabled="guardando" @click="restaurar">Descartar cambios</button>
        <div class="wiz-nav-right">
          <p class="wiz-falta" v-if="faltantes.length">Para guardar le falta: <strong>{{ faltantes.join(' · ') }}</strong></p>
          <p class="wiz-falta wiz-falta-ok" v-else>✓ Listo para guardar</p>
          <button type="button" class="btn btn-primary" :disabled="guardando || faltantes.length > 0" @click="guardar">
            {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ═══ Cerrar sesión ═══ -->
    <div class="perfil-salir">
      <div>
        <p class="perfil-salir-titulo">Cerrar sesión</p>
        <p class="perfil-salir-texto">
          Se limpiarán los datos locales de la sesión (<code>sinb_token</code> / <code>sinb_user</code>) de este
          dispositivo y volverá a la pantalla de acceso de SIN-B.
        </p>
      </div>
      <button type="button" class="btn btn-ghost" @click="cerrarSesion">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
          <polyline points="16 17 21 12 16 7"/>
          <line x1="21" y1="12" x2="9" y2="12"/>
        </svg>
        Cerrar sesión
      </button>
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

/* ═══ C12 — Mi perfil (funcional).
   GET  /usuarios/{id}  → UsuarioResponse (datos + departamento/provincia/municipio/rol anidados).
   PUT  /usuarios/{id}  → PerfilUpdate: nombre, celular, carnet, comunidad, correo,
                          cargo, id_departamento, id_provincia, id_municipio.
   Cerrar sesión: replicar la lógica de SinbLayout (limpiar sinb_token/sinb_user). ═══ */

const router = useRouter()
const auth = useSinbAuthStore()
const catalogos = useCatalogosStore()

const cargando = ref(false)
const guardando = ref(false)
const error = ref('')
const ok = ref('')
const usuario = ref<any>(null)

const form = reactive({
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

/* ─── Datos en tarjetas (defensivos: servidor → store → —) ─── */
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
  if (!String(form.nombre ?? '').trim()) f.push('Nombre completo')
  if (form.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) f.push('Correo inválido')
  return f
})

/* ─── Carga ─── */
function volcarForm() {
  const u = usuario.value ?? {}
  form.nombre = u.nombre ?? auth.nombre ?? ''
  form.correo = u.correo ?? ''
  form.celular = u.celular ?? ''
  form.carnet = u.carnet ?? ''
  form.cargo = u.cargo ?? ''
  form.comunidad = u.comunidad ?? auth.comunidad ?? ''
  form.id_departamento = numero(u.id_departamento ?? auth.idDepartamento)
  form.id_provincia = numero(u.id_provincia ?? auth.idProvincia)
  form.id_municipio = numero(u.id_municipio ?? auth.idMunicipio)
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
  ok.value = ''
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
    await cargarTerritorio()
  } catch (e) {
    error.value = mensajeError(e)
    volcarForm()
  } finally {
    cargando.value = false
  }
}

/** Precarga de la cascada Departamento → Provincia → Municipio. */
async function cargarTerritorio() {
  await catalogos.fetchDepartamentos()
  const d = form.id_departamento
  const p = form.id_provincia
  if (d) {
    await catalogos.fetchProvincias(d)
    if (p) await catalogos.fetchMunicipios(p, d)
  }
}

async function onDepartamentoChange() {
  form.id_provincia = null
  form.id_municipio = null
  catalogos.provincias = []
  catalogos.municipios = []
  const d = form.id_departamento
  if (d) await catalogos.fetchProvincias(d)
}

async function onProvinciaChange() {
  form.id_municipio = null
  catalogos.municipios = []
  const p = form.id_provincia
  const d = form.id_departamento
  if (p && d) await catalogos.fetchMunicipios(p, d)
}

function restaurar() {
  volcarForm()
  ok.value = ''
  error.value = ''
}

/* ─── Guardar (PUT /usuarios/{id}) ─── */
async function guardar() {
  if (faltantes.value.length) return
  const id = idUsuario.value
  if (id == null) {
    error.value = 'No se pudo identificar la cuenta para guardar los cambios.'
    return
  }
  guardando.value = true
  error.value = ''
  ok.value = ''
  const body: PerfilUpdate = {
    nombre: form.nombre.trim() || null,
    correo: form.correo.trim() || null,
    celular: form.celular.trim() || null,
    carnet: form.carnet.trim() || null,
    cargo: form.cargo.trim() || null,
    comunidad: form.comunidad.trim() || null,
    id_departamento: form.id_departamento,
    id_provincia: form.id_provincia,
    id_municipio: form.id_municipio
  }
  try {
    const data: any = await actualizarPerfil(id, body)
    const resp = Array.isArray(data) ? (data[0] ?? null) : data
    if (resp && typeof resp === 'object') usuario.value = resp
    else usuario.value = { ...(usuario.value ?? {}), ...body }
    ok.value = 'Perfil actualizado ✓'
    refrescarSesion()
    const d = form.id_departamento
    const p = form.id_provincia
    await catalogos.fetchDepartamentos(true)
    if (d) {
      await catalogos.fetchProvincias(d)
      if (p) await catalogos.fetchMunicipios(p, d)
    }
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    guardando.value = false
  }
}

/** Sincroniza el store y localStorage con los datos recién guardados. */
function refrescarSesion() {
  const u = usuario.value ?? {}
  auth.user.nombre = u.nombre ?? form.nombre
  auth.user.comunidad = u.comunidad ?? form.comunidad
  auth.user.idDepartamento = numero(u.id_departamento ?? form.id_departamento)
  auth.user.idProvincia = numero(u.id_provincia ?? form.id_provincia)
  auth.user.idMunicipio = numero(u.id_municipio ?? form.id_municipio)
  try {
    localStorage.setItem(SINB_STORAGE_USER, JSON.stringify(auth.user))
  } catch {
    /* almacenamiento no disponible: el store sigue vivo en memoria */
  }
}

/* ─── Cerrar sesión (misma lógica que SinbLayout) ─── */
function cerrarSesion() {
  const confirmar = window.confirm('¿Cerrar sesión en SIN-B? Se limpiarán los datos locales de la sesión.')
  if (!confirmar) return
  auth.logout()
  localStorage.removeItem(SINB_STORAGE_TOKEN)
  localStorage.removeItem(SINB_STORAGE_USER)
  router.push('/sinb/login')
}

onMounted(() => {
  auth.asegurarCargado()
  cargar()
})
</script>

<style scoped>
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }

/* Tarjetas de datos */
.perfil-cartas { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
.perfil-carta {
  background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: var(--radius-lg, 16px); padding: 18px 20px;
  display: flex; flex-direction: column; gap: 14px; box-shadow: 0 1px 3px rgba(9, 13, 20, 0.04);
}
.perfil-carta-titulo { font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: var(--gray-400, #9ca3af); margin: 0; }
.perfil-carta-head { display: flex; align-items: center; gap: 12px; }
.perfil-avatar {
  width: 46px; height: 46px; border-radius: 50%; flex-shrink: 0;
  background: linear-gradient(135deg, var(--sinb, #2ecc71), var(--sinb-700, #15803d));
  color: var(--white, #fff); display: flex; align-items: center; justify-content: center;
  font-size: 15px; font-weight: 800;
}
.perfil-nombre { font-size: 15.5px; font-weight: 800; color: var(--gray-900, #111827); margin: 0; line-height: 1.2; }
.perfil-sub { font-size: 12.5px; color: var(--gray-500, #6b7280); margin: 2px 0 0; }
.perfil-filas { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.perfil-alcance { font-size: 12.5px; color: var(--gray-500, #6b7280); margin: 0; border-top: 1px dashed var(--gray-200, #e5e7eb); padding-top: 10px; }
.perfil-alcance strong { color: var(--sinb-accent, #15803d); }

/* Formulario vertical (CSS de TemporalesFormView) */
.perfil-form-sub { font-size: 13px; color: var(--gray-500, #6b7280); margin: 0 0 18px; }
.wiz-card { background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: var(--radius-lg, 16px); padding: 26px 28px; box-shadow: 0 1px 3px rgba(9, 13, 20, 0.04); margin-top: 16px; }
.wiz-fields { display: flex; flex-direction: column; gap: 18px; max-width: 560px; }
.wiz-field label { display: block; font-size: 13.5px; font-weight: 700; color: var(--gray-700, #374151); margin-bottom: 6px; }
.wiz-field .input { width: 100%; padding: 10px 12px; font-size: 14px; border-radius: 10px; }
.req { color: #dc2626; font-weight: 800; }
.hint { font-size: 12px; color: var(--gray-400, #9ca3af); margin: 6px 0 0; line-height: 1.5; }
.wizard-nav { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--gray-100, #f3f4f6); flex-wrap: wrap; }
.wiz-nav-right { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.wiz-falta { font-size: 12.5px; color: #b45309; margin: 0; }
.wiz-falta-ok { color: var(--sinb-accent, #15803d); font-weight: 600; }
.wiz-ok { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 10px; padding: 12px 16px; font-size: 14px; }

/* Cerrar sesión */
.perfil-salir {
  margin-top: 16px; background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
  border-left: 4px solid #dc2626; border-radius: 12px; padding: 16px 20px;
  display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;
}
.perfil-salir-titulo { font-size: 14px; font-weight: 800; color: var(--gray-900, #111827); margin: 0 0 4px; }
.perfil-salir-texto { font-size: 12.5px; color: var(--gray-500, #6b7280); margin: 0; line-height: 1.55; }
.perfil-salir-texto code { background: var(--gray-100, #f3f4f6); border-radius: 4px; padding: 1px 5px; font-size: 11.5px; }
</style>
