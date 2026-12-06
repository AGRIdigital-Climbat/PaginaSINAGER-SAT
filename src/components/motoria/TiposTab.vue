<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { useModals } from '../../composables/useModals'
import { useTipos } from '../../composables/useTipos'
import { useConfirm } from '../../composables/useConfirm'
import AppIcon from './AppIcon.vue'

const { openTipoModal, state } = useModals()
const { loadTipos, claseDe } = useTipos()
const { confirmar } = useConfirm()

const todos = ref<any[]>([])
const cargando = ref(false)
const error = ref('')

const busqueda = ref('')
const filtroEstado = ref('todos')

function nivel(prioridad: number) {
  if (prioridad === 1) return 'Constitución'
  if (prioridad <= 3) return 'Leyes nacionales'
  if (prioridad <= 5) return 'Decretos / RS'
  if (prioridad <= 8) return 'Departamental'
  if (prioridad <= 13) return 'Reglamento / Guía'
  return 'Municipal'
}

const NIVELES = ['Constitución', 'Leyes nacionales', 'Decretos / RS', 'Departamental', 'Reglamento / Guía', 'Municipal']

const tiposFiltrados = computed(() => {
  let lista = [...todos.value]
  if (busqueda.value.trim()) {
    const q = busqueda.value.trim().toLowerCase()
    lista = lista.filter(t => t.nombre.toLowerCase().includes(q))
  }
  if (filtroEstado.value === 'activos') lista = lista.filter(t => t.activo !== false)
  else if (filtroEstado.value === 'inactivos') lista = lista.filter(t => t.activo === false)
  else if (filtroEstado.value.startsWith('nivel:')) {
    const n = filtroEstado.value.slice(6)
    lista = lista.filter(t => nivel(t.prioridad) === n)
  }
  return lista
})

const segmentos = computed(() => {
  const activos = todos.value.filter(t => t.activo !== false).length
  const list: Array<{ key: string; label: string; count: number }> = [
    { key: 'todos', label: 'Todos', count: todos.value.length },
    { key: 'activos', label: 'Activos', count: activos },
    { key: 'inactivos', label: 'Inactivos', count: todos.value.length - activos }
  ]
  const porNivel = new Map<string, number>()
  for (const t of todos.value) {
    const n = nivel(t.prioridad)
    porNivel.set(n, (porNivel.get(n) ?? 0) + 1)
  }
  for (const n of NIVELES) {
    const count = porNivel.get(n) ?? 0
    if (count > 0) list.push({ key: 'nivel:' + n, label: n, count })
  }
  return list
})

async function loadAdmin() {
  cargando.value = true; error.value = ''
  try {
    const r = await motoriaApi.tipos(true); const d = await r.json()
    todos.value = d.data || d.tipos || []
  } catch { error.value = 'Error al cargar los tipos de norma' }
  finally { cargando.value = false }
}

function nuevoTipo() { openTipoModal(null) }

async function borrar(t: any) {
  const ok = await confirmar({
    titulo: 'Eliminar tipo',
    mensaje: `Eliminar o desactivar el tipo "${t.nombre}"?`,
    confirmText: 'Eliminar',
    danger: true
  })
  if (!ok) return
  try {
    const r = await motoriaApi.borrarTipo(t.id)
    const ct = r.headers.get('content-type') || ''
    const d = ct.includes('application/json') ? await r.json().catch(() => null) : null
    if (!r.ok) {
      const fallback403 = !d ? `HTTP ${r.status}: respuesta no JSON (posible bloqueo WAF/Cloudflare o proxy). Revise Network.` : 'Sesión inválida o sin permisos. Vuelva a iniciar sesión.'
      alert((r.status === 401 || r.status === 403) ? (d?.detail || d?.mensaje || fallback403) : (d?.detail || d?.mensaje || `Error al eliminar el tipo (HTTP ${r.status})`))
      return
    }
    await loadTipos(); await loadAdmin()
  } catch (e: any) { alert('Error de conexión al eliminar el tipo: ' + (e?.message || '')) }
}

watch(() => state.tipo.show, (show) => { if (!show) loadAdmin() })
onMounted(async () => { await loadTipos(); await loadAdmin() })
</script>

<template>
  <div class="mi-pane-tipos">
    <header class="mi-header">
      <div class="mi-header-left">
        <h2>Tipos de norma</h2>
        <div class="mi-sub">Jerarquia de la normativa boliviana. La prioridad 1 es la de mayor jerarquia</div>
      </div>
      <div class="mi-header-right">
        <button class="mi-btn mi-btn-primary" @click="nuevoTipo">
          <AppIcon name="plus" :size="16" />
          Nuevo tipo
        </button>
      </div>
    </header>

    <!-- ═══ FILTROS (incluye la jerarquia como segmentos) ═══ -->
    <template v-if="!cargando && todos.length">
      <div class="mi-filtros-card">
        <div class="mi-filtros-row">
          <div class="mi-filtro-group" style="flex:2">
            <label>Buscar</label>
            <div class="mi-search-bar" style="margin-bottom:0">
              <AppIcon name="search" :size="16" class="mi-search-icon" />
              <input v-model="busqueda" class="mi-search-input" placeholder="Buscar por nombre..." />
            </div>
          </div>
          <div class="mi-filtros-actions">
            <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="busqueda = ''; filtroEstado = 'todos'" :disabled="!busqueda && filtroEstado === 'todos'">Limpiar</button>
          </div>
        </div>
      </div>
      <div class="mi-filtros-bar">
        <button
          v-for="s in segmentos"
          :key="s.key"
          class="mi-filtro-item"
          :class="{ active: filtroEstado === s.key }"
          @click="filtroEstado = s.key"
        >
          {{ s.label }}
          <span class="mi-filtro-count">{{ s.count }}</span>
        </button>
      </div>
    </template>

    <div v-if="cargando" class="mi-skeleton" style="height:200px;border-radius:var(--radius-md)"></div>
    <p v-else-if="error" class="mi-alert mi-alert--error">{{ error }}</p>

    <div v-else-if="!todos.length" class="mi-empty">
      <div class="mi-empty-icon"><AppIcon name="scale" :size="26" /></div>
      <strong>Sin tipos de norma</strong>
      <p>Agregue tipos para clasificar los documentos de la biblioteca.</p>
      <button class="mi-btn mi-btn-primary" @click="nuevoTipo" style="margin-top:12px">
        <AppIcon name="plus" :size="16" /> Crear el primero
      </button>
    </div>

    <div v-else-if="!tiposFiltrados.length" class="mi-empty">
      <div class="mi-empty-icon"><AppIcon name="search" :size="26" /></div>
      <strong>Sin resultados</strong>
      <p>No se encontraron tipos con los filtros aplicados.</p>
      <button class="mi-btn mi-btn-ghost" style="margin-top:12px" @click="busqueda = ''; filtroEstado = 'todos'">Limpiar filtros</button>
    </div>

    <div v-else class="mi-table-wrap">
      <table class="mi-table">
        <thead>
          <tr>
            <th>Prioridad</th>
            <th>Tipo de norma</th>
            <th>Nivel</th>
            <th>Estado</th>
            <th style="text-align:right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in tiposFiltrados" :key="t.id" :style="!t.activo ? 'opacity:.5' : ''">
            <td><span class="prio-badge">{{ t.prioridad }}</span></td>
            <td><span class="mi-badge" :class="claseDe(t.prioridad)">{{ t.nombre }}</span></td>
            <td style="color:var(--gray-400)">{{ nivel(t.prioridad) }}</td>
            <td><span class="mi-badge" :class="t.activo ? 'mi-badge--ok' : 'mi-badge--no'">{{ t.activo ? 'Activo' : 'Inactivo' }}</span></td>
            <td>
              <div class="mi-actions" style="justify-content:flex-end">
                <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="openTipoModal(t)">
                  <AppIcon name="pencil" :size="14" />
                  Editar
                </button>
                <button class="mi-btn mi-btn-danger mi-btn-sm" @click="borrar(t)">
                  <AppIcon name="trash" :size="14" />
                  Eliminar
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.prio-badge {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  font-family: monospace;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--primary);
}
</style>