<template>
  <div class="tab-pane">
    <header class="tab-header">
      <div>
        <h3>Tipos de Norma</h3>
        <div class="sub">Gestiona la jerarquia normativa del sistema</div>
      </div>
      <div class="header-actions">
        <button class="btn-m btn-ghost" @click="loadAdmin">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
          Actualizar
        </button>
        <button class="btn-m btn-primary" @click="nuevoTipo">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
          Nuevo tipo
        </button>
      </div>
    </header>

    <div v-if="cargando" class="loading-area"><div class="spinner"></div></div>
    <div v-else-if="error" class="error-msg">{{ error }}</div>

    <div v-else class="tipos-list">
      <div v-for="t in todos" :key="t.id" class="tipo-item" :class="{ inactive: t.activo === false }">
        <div class="tipo-info">
          <span class="m-badge" :class="badgeClass(t.prioridad)">{{ nivel(t.prioridad) }}</span>
          <strong>{{ t.nombre }}</strong>
          <span class="tipo-prioridad">Prioridad {{ t.prioridad }}</span>
          <span v-if="t.activo === false" class="tipo-inactivo">Inactivo</span>
        </div>
        <div class="tipo-actions">
          <button class="btn-m btn-ghost btn-sm" @click="editarTipo(t)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
          </button>
          <button class="btn-m btn-ghost btn-sm btn-danger" @click="borrar(t)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          </button>
        </div>
      </div>
    </div>

    <div v-if="mostrarModal" class="modal-overlay" @click.self="mostrarModal = false">
      <div class="modal-box">
        <div class="modal-header">
          <h3>{{ editando ? 'Editar Tipo' : 'Nuevo Tipo de Norma' }}</h3>
          <button class="btn-close" @click="mostrarModal = false">&times;</button>
        </div>
        <form @submit.prevent="guardar" class="modal-body">
          <div v-if="modalError" class="error-msg">{{ modalError }}</div>
          <div class="input-group">
            <label class="required">Nombre</label>
            <input v-model="tipoForm.nombre" type="text" class="form-input" required />
          </div>
          <div class="input-group">
            <label class="required">Prioridad (1 = mas alta)</label>
            <input v-model.number="tipoForm.prioridad" type="number" min="1" max="99" class="form-input" required />
          </div>
          <div class="modal-actions">
            <button type="button" class="btn-m btn-ghost" @click="mostrarModal = false">Cancelar</button>
            <button type="submit" class="btn-m btn-primary" :disabled="guardando">
              {{ guardando ? 'Guardando...' : (editando ? 'Guardar cambios' : 'Crear tipo') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { badgeClass } from '../../utils/motoria'

interface Tipo { id: number; nombre: string; prioridad: number; activo?: boolean }

const todos = ref<Tipo[]>([])
const cargando = ref(false)
const error = ref('')
const mostrarModal = ref(false)
const editando = ref<Tipo | null>(null)
const guardando = ref(false)
const modalError = ref('')
const tipoForm = reactive({ nombre: '', prioridad: 1 })

function nivel(prioridad: number): string {
  if (prioridad === 1) return 'Constitucion'
  if (prioridad <= 3) return 'Nacional'
  if (prioridad <= 5) return 'Decreto / RM'
  if (prioridad <= 8) return 'Departamental'
  if (prioridad <= 13) return 'Reglamento / Guia'
  return 'Municipal'
}

async function loadAdmin() {
  cargando.value = true
  error.value = ''
  try {
    const r = await motoriaApi.tipos(true)
    const d = await r.json()
    todos.value = d.tipos || []
  } catch { error.value = 'Error al cargar los tipos de norma' }
  finally { cargando.value = false }
}

onMounted(() => { loadAdmin() })

function nuevoTipo() {
  editando.value = null
  tipoForm.nombre = ''
  tipoForm.prioridad = 1
  modalError.value = ''
  mostrarModal.value = true
}

function editarTipo(t: Tipo) {
  editando.value = t
  tipoForm.nombre = t.nombre
  tipoForm.prioridad = t.prioridad
  modalError.value = ''
  mostrarModal.value = true
}

async function guardar() {
  guardando.value = true
  modalError.value = ''
  try {
    let r: Response
    if (editando.value) {
      r = await motoriaApi.editarTipo(editando.value.id, { nombre: tipoForm.nombre, prioridad: tipoForm.prioridad })
    } else {
      r = await motoriaApi.crearTipo({ nombre: tipoForm.nombre, prioridad: tipoForm.prioridad })
    }
    const d = await r.json()
    if (d.error) { modalError.value = d.error; return }
    mostrarModal.value = false
    await loadAdmin()
  } catch (err: any) { modalError.value = 'Error: ' + err.message }
  finally { guardando.value = false }
}

async function borrar(t: Tipo) {
  if (!confirm(`Eliminar o desactivar el tipo "${t.nombre}"?`)) return
  try {
    const r = await motoriaApi.borrarTipo(t.id)
    const d = await r.json()
    alert(d.mensaje || 'Tipo eliminado')
    await loadAdmin()
  } catch { alert('Error al eliminar el tipo') }
}
</script>

<style scoped>
.tab-pane { max-width: 900px; margin: 0 auto; padding: 24px 0; }
.tab-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; }
.tab-header h3 { font-size: 20px; font-weight: 800; color: var(--gray-900); }
.tab-header .sub { font-size: 13px; color: var(--gray-500); margin-top: 4px; }
.header-actions { display: flex; gap: 8px; }

.btn-m { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; font-family: inherit; transition: all 0.15s; }
.btn-primary { background: var(--primary-light); color: #fff; }
.btn-primary:hover { background: var(--primary); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-ghost { background: transparent; color: var(--gray-500); border: 1px solid var(--gray-200); }
.btn-ghost:hover { background: var(--gray-50); color: var(--gray-900); }
.btn-sm { padding: 6px 10px; font-size: 12px; }
.btn-danger { color: var(--danger); }
.btn-danger:hover { background: rgba(225,29,72,0.09); }

.loading-area { display: flex; justify-content: center; padding: 60px; }
.spinner { width: 32px; height: 32px; border: 3px solid var(--gray-200); border-top-color: var(--primary-light); border-radius: 50%; animation: spin 0.6s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.error-msg { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: rgba(225,29,72,0.09); border: 1px solid rgba(225,29,72,0.3); border-radius: 10px; color: var(--danger); font-size: 13px; }

.tipos-list { display: flex; flex-direction: column; gap: 8px; }
.tipo-item { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; background: #fff; border: 1px solid var(--gray-200); border-radius: 10px; transition: box-shadow 0.15s; }
.tipo-item:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
.tipo-item.inactive { opacity: 0.5; }
.tipo-info { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.tipo-info strong { font-size: 14px; color: var(--gray-900); }
.tipo-prioridad { font-size: 11px; color: var(--gray-400); }
.tipo-inactivo { font-size: 10px; font-weight: 700; color: var(--danger); background: rgba(225,29,72,0.09); padding: 2px 6px; border-radius: 4px; }
.tipo-actions { display: flex; gap: 4px; }

.m-badge { display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 10px; font-weight: 700; }
.m-badge--lvl1 { background: rgba(180,83,9,0.1); color: var(--accent); }
.m-badge--lvl2 { background: rgba(194,65,12,0.1); color: #c2410c; }
.m-badge--lvl3 { background: rgba(3,105,161,0.1); color: var(--info); }
.m-badge--lvl4 { background: rgba(21,128,61,0.1); color: var(--success-dark); }
.m-badge--lvl5 { background: rgba(109,40,217,0.1); color: var(--purple); }
.m-badge--lvl6 { background: rgba(162,28,175,0.1); color: var(--danger); }

.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 200; display: flex; align-items: center; justify-content: center; padding: 20px; }
.modal-box { background: #fff; border-radius: 16px; width: 100%; max-width: 480px; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 40px rgba(0,0,0,0.15); }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--gray-200); }
.modal-header h3 { font-size: 18px; font-weight: 700; }
.btn-close { width: 32px; height: 32px; border: none; background: var(--gray-50); border-radius: 50%; font-size: 18px; cursor: pointer; color: var(--gray-500); display: flex; align-items: center; justify-content: center; }
.modal-body { padding: 24px; display: flex; flex-direction: column; gap: 16px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; padding-top: 16px; border-top: 1px solid var(--gray-200); }

.input-group { display: flex; flex-direction: column; gap: 6px; }
.input-group label { font-size: 13px; font-weight: 600; color: var(--gray-500); }
.input-group .required::after { content: ' *'; color: var(--danger); }
.form-input { width: 100%; padding: 10px 14px; border: 1.5px solid var(--gray-200); border-radius: 8px; font-size: 14px; font-family: inherit; color: var(--gray-900); background: #fff; outline: none; transition: border-color 0.15s; }
.form-input:focus { border-color: var(--primary-light); box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
</style>
