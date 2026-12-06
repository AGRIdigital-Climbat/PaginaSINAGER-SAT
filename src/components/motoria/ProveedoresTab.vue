<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { useConfirm } from '../../composables/useConfirm'
import AppIcon from './AppIcon.vue'

const { confirmar } = useConfirm()

const proveedores = ref<any[]>([])
const cargando = ref(false)
const error = ref('')

const busqueda = ref('')
const filtroEstado = ref('todos')

const proveedoresFiltrados = computed(() => {
  let lista = [...proveedores.value]
  if (busqueda.value.trim()) {
    const q = busqueda.value.trim().toLowerCase()
    lista = lista.filter(p =>
      p.nombre.toLowerCase().includes(q) ||
      p.modelo_base.toLowerCase().includes(q) ||
      p.base_url.toLowerCase().includes(q)
    )
  }
  if (filtroEstado.value === 'habilitados') lista = lista.filter(p => p.estado_manual)
  else if (filtroEstado.value === 'deshabilitados') lista = lista.filter(p => !p.estado_manual)
  return lista
})

const segmentos = computed(() => {
  const hab = proveedores.value.filter(p => p.estado_manual).length
  return [
    { key: 'todos', label: 'Todos', count: proveedores.value.length },
    { key: 'habilitados', label: 'Habilitados', count: hab },
    { key: 'deshabilitados', label: 'Deshabilitados', count: proveedores.value.length - hab }
  ]
})

const modal = reactive({
  show: false,
  editando: false,
  id: null as number | null,
  nombre: '',
  base_url: '',
  modelo_base: '',
  apikey: '',
  estado_manual: true,
  apikeyConfigurada: false,
  guardando: false,
  err: '',
  ok: ''
})

const probandoId = ref<number | null>(null)

const toast = ref<{ visible: boolean; message: string; error?: boolean }>({ visible: false, message: '' })
let toastTimer: ReturnType<typeof setTimeout> | null = null

function toastShow(message: string, error?: boolean) {
  if (toastTimer) clearTimeout(toastTimer)
  toast.value = { visible: true, message, error }
  toastTimer = setTimeout(() => { toast.value.visible = false }, 3500)
}

function limpiarModal() {
  modal.show = false; modal.editando = false; modal.id = null
  modal.nombre = ''; modal.base_url = ''; modal.modelo_base = ''; modal.apikey = ''
  modal.estado_manual = true; modal.apikeyConfigurada = false
  modal.guardando = false; modal.err = ''; modal.ok = ''
}

function abrirNuevo() { limpiarModal(); modal.show = true }

function abrirEditar(p: any) {
  limpiarModal()
  modal.editando = true; modal.id = p.id
  modal.nombre = p.nombre || ''; modal.base_url = p.base_url || ''
  modal.modelo_base = p.modelo_base || ''
  modal.estado_manual = p.estado_manual !== false
  modal.apikeyConfigurada = !!p.apikey_configurada
  modal.show = true
}

async function cargar() {
  cargando.value = true; error.value = ''
  try {
    const r = await motoriaApi.proveedores(); const d = await r.json()
    if (!r.ok) { error.value = d.detail || d.mensaje || 'Error al cargar proveedores'; return }
    proveedores.value = d.data || d.proveedores || []
  } catch (e: any) { error.value = 'Error de conexion: ' + (e?.message || '') }
  finally { cargando.value = false }
}

async function guardar() {
  modal.err = ''; modal.ok = ''
  if (!modal.nombre.trim() || !modal.base_url.trim() || !modal.modelo_base.trim()) {
    modal.err = 'Nombre, base URL y modelo son obligatorios'; return
  }
  modal.guardando = true
  try {
    const payload: Record<string, any> = {
      nombre: modal.nombre.trim(), base_url: modal.base_url.trim(),
      modelo_base: modal.modelo_base.trim(), estado_manual: modal.estado_manual
    }
    if (modal.apikey.trim()) payload.apikey = modal.apikey.trim()
    const r = modal.editando ? await motoriaApi.editarProveedor(modal.id!, payload) : await motoriaApi.crearProveedor(payload)
    const d = await r.json()
    if (!r.ok) {
      modal.err = (r.status === 401 || r.status === 403) ? 'Sesión inválida o sin permisos. Vuelva a iniciar sesión.' : (d.detail || d.mensaje || 'Error al guardar')
      return
    }
    modal.ok = d.mensaje || d.message || (modal.editando ? 'Proveedor actualizado' : 'Proveedor creado')
    await cargar()
    setTimeout(() => { modal.show = false; limpiarModal() }, 800)
  } catch (e: any) { modal.err = 'Error de conexion: ' + (e?.message || '') }
  finally { modal.guardando = false }
}

async function borrar(p: any) {
  const ok = await confirmar({
    titulo: 'Eliminar proveedor',
    mensaje: `Eliminar el proveedor "${p.nombre}"?`,
    confirmText: 'Eliminar',
    danger: true
  })
  if (!ok) return
  try {
    const r = await motoriaApi.borrarProveedor(p.id); const d = await r.json()
    if (!r.ok) { alert((r.status === 401 || r.status === 403) ? 'Token invalido.' : (d.detail || d.mensaje || 'Error al eliminar')); return }
    await cargar()
  } catch { alert('Error de conexion al eliminar') }
}

async function probar(p: any) {
  probandoId.value = p.id
  try {
    const r = await motoriaApi.probarProveedor(p.id); const d = await r.json()
    if (!r.ok) {
      toastShow((r.status === 401 || r.status === 403) ? 'Sesión inválida o sin permisos. Vuelva a iniciar sesión.' : (d.detail || d.mensaje || 'Error al probar el proveedor'), true)
    } else {
      const modeloOk = d.estado_modelo === true
      toastShow(`${p.nombre}: ${modeloOk ? 'modelo OK — responde correctamente' : 'modelo en FALLO — no responde'}`, !modeloOk)
    }
    await cargar()
  } catch { toastShow('Error de conexión al probar el proveedor', true) }
  finally { probandoId.value = null }
}

function fechaLarga(f: string): string {
  if (!f) return '—'
  const d = new Date(f)
  return isNaN(d.getTime()) ? f : d.toLocaleString('es-BO', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

onMounted(cargar)
</script>

<template>
  <div class="mi-pane-prov">
    <header class="mi-header">
      <div class="mi-header-left">
        <h2>Proveedores de IA</h2>
        <div class="mi-sub">Proveedores externos OpenAI-compatible (Groq, DeepSeek, etc.). La apikey se guarda cifrada en el servidor.</div>
      </div>
      <div class="mi-header-right" v-if="!cargando">
        <button class="mi-btn mi-btn-primary" @click="abrirNuevo">
          <AppIcon name="plus" :size="16" />
          Nuevo proveedor
        </button>
      </div>
    </header>


    <div v-if="error" class="mi-alert mi-alert--error">{{ error }}</div>

    <!-- ═══ FILTROS (estilo EDAN) ═══ -->
    <template v-if="!cargando && proveedores.length">
      <div class="mi-filtros-card">
        <div class="mi-filtros-row">
          <div class="mi-filtro-group" style="flex:2">
            <label>Buscar</label>
            <div class="mi-search-bar" style="margin-bottom:0">
              <AppIcon name="search" :size="16" class="mi-search-icon" />
              <input v-model="busqueda" class="mi-search-input" placeholder="Buscar por nombre, modelo o URL..." />
            </div>
          </div>
          <div class="mi-filtros-actions">
            <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="busqueda = ''; filtroEstado = 'todos'" :disabled="!busqueda && filtroEstado === 'todos'">Limpiar</button>
          </div>
        </div>
      </div>
      <div class="mi-filtros-bar">
        <button v-for="s in segmentos" :key="s.key" class="mi-filtro-item" :class="{ active: filtroEstado === s.key }" @click="filtroEstado = s.key">
          {{ s.label }}
          <span class="mi-filtro-count">{{ s.count }}</span>
        </button>
      </div>
    </template>

    <div v-if="cargando" class="mi-skeleton" style="height:240px;border-radius:var(--radius-md);margin-top:14px"></div>

    <div v-else-if="!proveedores.length" class="mi-empty">
      <div class="mi-empty-icon"><AppIcon name="server" :size="26" /></div>
      <strong>Sin proveedores registrados</strong>
      <p>Agregue un proveedor externo para usar modelos como Groq o DeepSeek.</p>
      <button class="mi-btn mi-btn-primary" @click="abrirNuevo" style="margin-top:12px">
        <AppIcon name="plus" :size="16" /> Agregar el primero
      </button>
    </div>

    <div v-else-if="!proveedoresFiltrados.length" class="mi-empty">
      <div class="mi-empty-icon"><AppIcon name="search" :size="26" /></div>
      <strong>Sin resultados</strong>
      <p>No se encontraron proveedores con los filtros aplicados.</p>
      <button class="mi-btn mi-btn-ghost" style="margin-top:12px" @click="busqueda = ''; filtroEstado = 'todos'">Limpiar filtros</button>
    </div>

    <div v-else class="mi-table-wrap">
      <table class="mi-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Modelo</th>
            <th>Base URL</th>
            <th>Manual</th>
            <th>Estado</th>
            <th>Ult. verificacion</th>
            <th>API key</th>
            <th style="text-align:right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in proveedoresFiltrados" :key="p.id">
            <td><b>{{ p.nombre }}</b></td>
            <td style="font-family:monospace;font-size:12px">{{ p.modelo_base }}</td>
            <td style="color:var(--gray-400);max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" :title="p.base_url">{{ p.base_url }}</td>
            <td><span class="mi-badge" :class="p.estado_manual ? 'mi-badge--ok' : 'mi-badge--no'">{{ p.estado_manual ? 'Habilitado' : 'Deshabilitado' }}</span></td>
            <td><span class="mi-badge" :class="p.estado_modelo ? 'mi-badge--ok' : 'mi-badge--no'">{{ p.estado_modelo ? 'OK' : 'FALLO' }}</span></td>
            <td style="color:var(--gray-400)">{{ fechaLarga(p.ultima_verificacion) }}</td>
            <td style="color:var(--gray-400)">{{ p.apikey_configurada ? 'Configurada' : 'Sin key' }}</td>
            <td>
              <div class="mi-actions" style="justify-content:flex-end">
                <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="probar(p)" :disabled="probandoId === p.id">
                  <AppIcon v-if="probandoId === p.id" name="refresh" :size="14" class="mi-spin" />
                  <AppIcon v-else name="zap" :size="14" />
                  Probar
                </button>
                <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="abrirEditar(p)">
                  <AppIcon name="pencil" :size="14" />
                  Editar
                </button>
                <button class="mi-btn mi-btn-danger mi-btn-sm" @click="borrar(p)">
                  <AppIcon name="trash" :size="14" />
                  Eliminar
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal nuevo/editar -->
    <Transition name="fade">
      <div v-if="modal.show" class="mi-modal-overlay" @click.self="modal.guardando || (modal.show = false)">
        <div class="mi-modal mi-modal--sm">
          <div class="mi-modal-head">
            <h3>{{ modal.editando ? 'Editar proveedor' : 'Nuevo proveedor' }}</h3>
            <button class="mi-modal-close" @click="modal.guardando || (modal.show = false)">
              <AppIcon name="x" :size="16" />
            </button>
          </div>
          <div class="mi-modal-body">
            <div v-if="modal.err" class="mi-alert mi-alert--error" style="margin-bottom:14px">{{ modal.err }}</div>
            <div v-if="modal.ok" class="mi-alert mi-alert--success" style="margin-bottom:14px">{{ modal.ok }}</div>
            <form @submit.prevent="guardar" @click.stop>
              <div class="mi-field">
                <span class="mi-field-label">Nombre <b>*</b></span>
                <input v-model="modal.nombre" class="mi-field-input" placeholder="Ej: Groq" autocomplete="off" name="prov_nombre" :disabled="modal.guardando" />
              </div>
              <div class="mi-field">
                <span class="mi-field-label">Base URL <b>*</b></span>
                <input v-model="modal.base_url" class="mi-field-input" placeholder="https://api.groq.com/openai/v1" autocomplete="off" name="prov_url" :disabled="modal.guardando" />
              </div>
              <div class="mi-field">
                <span class="mi-field-label">Modelo base <b>*</b></span>
                <input v-model="modal.modelo_base" class="mi-field-input" placeholder="openai/gpt-oss-20b" autocomplete="off" name="prov_modelo" :disabled="modal.guardando" />
              </div>
              <div class="mi-field">
                <span class="mi-field-label">
                  API key
                  <span v-if="modal.editando && modal.apikeyConfigurada" style="font-weight:400;font-size:11px;color:var(--gray-400)">(dejar vacio para conservar la actual)</span>
                </span>
                <input v-model="modal.apikey" type="password" class="mi-field-input" placeholder="Clave del proveedor" autocomplete="off" data-lpignore="true" name="apikey_field" :disabled="modal.guardando" />
              </div>
              <label class="mi-field-check" style="margin-bottom:18px">
                <input v-model="modal.estado_manual" type="checkbox" :disabled="modal.guardando" />
                Proveedor habilitado
              </label>
              <div class="mi-modal-foot" style="padding:0;border:none;margin-top:6px">
                <button type="button" class="mi-btn mi-btn-ghost" @click="modal.show = false" :disabled="modal.guardando">Cancelar</button>
                <button type="submit" class="mi-btn mi-btn-primary" :disabled="modal.guardando">
                  <span v-if="modal.guardando" class="mi-spin mi-spin--white"></span>
                  {{ modal.editando ? 'Guardar cambios' : 'Crear proveedor' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Transition>

    <Transition name="toast-fade">
      <div v-if="toast.visible" class="prov-toast" :class="{ 'is-error': toast.error }">
        <AppIcon :name="toast.error ? 'info' : 'check'" :size="16" />
        <span>{{ toast.message }}</span>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity .15s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.prov-toast { position: fixed; bottom: 24px; right: 24px; z-index: 300; background: var(--success, #16a34a); color: #fff; padding: 14px 18px; border-radius: 12px; display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 600; box-shadow: 0 12px 32px rgba(0,0,0,.2); max-width: min(420px, calc(100vw - 32px)); }
.prov-toast.is-error { background: var(--danger, #dc2626); }
.toast-fade-enter-active, .toast-fade-leave-active { transition: all .25s ease; }
.toast-fade-enter-from, .toast-fade-leave-to { opacity: 0; transform: translateY(12px); }
</style>
