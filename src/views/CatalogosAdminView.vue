<template>
  <div class="catalogos-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Catálogos del sistema</h1>
        <p class="page-subtitle">Mantenimiento de los datos maestros de la plataforma</p>
      </div>
    </div>

    <!-- ═══════ MENU HORIZONTAL: TABS POR GRUPO + CHIPS DE CATALOGOS ═══════ -->
    <div class="catalog-menu">
      <div class="catalog-tabs">
        <button
          v-for="g in grupos"
          :key="g.label"
          class="catalog-tab"
          :class="{ active: grupoActivo === g.label }"
          @click="seleccionarGrupo(g.label)"
        >
          {{ g.label }}
        </button>
      </div>

      <div class="catalog-tab-content">
        <div class="catalog-chips">
          <span class="catalog-legend">Catálogo</span>
          <button
            v-for="c in catalogsGrupoActivo"
            :key="c.key"
            class="catalog-chip"
            :class="{ active: activoKey === c.key }"
            @click="activoKey = c.key"
          >
            {{ c.label }}
          </button>
          <span class="catalog-count">{{ items.length }} registros</span>
          <div class="catalog-actions">
            <button class="btn btn-ghost btn-sm" @click="cargarCatalogo" :disabled="cargando" title="Actualizar lista">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
              Actualizar
            </button>
            <button v-if="puedeAgregar" class="btn btn-primary" @click="openNuevo">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Nuevo {{ cfg.labelSingular }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="cargando" class="loading-area">
      <div class="loading-spinner"></div>
    </div>

    <template v-else-if="items.length > 0 || busqueda">
      <!-- Toolbar -->
      <div class="table-toolbar">
        <div class="search-box">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="busqueda" type="text" :placeholder="`Buscar en ${cfg.label.toLowerCase()}...`" />
          <button v-if="busqueda" class="btn-icon-sm" @click="busqueda = ''">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="toolbar-actions">
          <span class="filter-count">{{ itemsFiltrados.length }} de {{ items.length }}</span>
          <button v-if="busqueda" class="btn btn-sm btn-secondary" @click="busqueda = ''">Limpiar búsqueda</button>
        </div>
      </div>

      <div v-if="itemsFiltrados.length === 0" class="empty-state">
        <div class="empty-state-icon">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5" stroke-linecap="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
        </div>
        <p class="empty-state-title">Sin resultados</p>
        <p class="empty-state-text">No hay registros que coincidan con la búsqueda</p>
      </div>

      <!-- Tabla -->
      <div v-else class="reports-table-container">
        <table class="reports-table">
          <thead>
            <tr>
              <th v-for="col in cfg.columnas" :key="col.key">
                <button
                  type="button"
                  class="th-sort"
                  :class="{ active: sortKey === col.key }"
                  @click="toggleSort(col)"
                  :title="`Ordenar por ${col.label}`"
                >
                  {{ col.label }}
                  <span class="sort-indicator" :class="{ visible: sortKey === col.key }">{{ sortIndicador(col) }}</span>
                </button>
              </th>
              <th v-if="puedeEditar || puedeEliminar" class="actions-column">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in itemsPaginados" :key="item[cfg.idField]" class="report-row">
              <td v-for="col in cfg.columnas" :key="col.key">
                <span v-if="col.formato === 'bool'" class="badge" :class="item[col.key] !== false ? 'badge-success' : 'badge-gray'">
                  {{ item[col.key] !== false ? 'Sí' : 'No' }}
                </span>
                <span v-else class="row-text">{{ valorCelda(item, col) }}</span>
              </td>
              <td v-if="puedeEditar || puedeEliminar">
                <div class="actions-cell">
                  <button v-if="puedeEditar" class="action-btn" @click="openEditar(item)" title="Editar">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/></svg>
                  </button>
                  <button v-if="puedeEliminar" class="action-btn warn" @click="openEliminar(item)" title="Eliminar">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Paginación -->
      <div v-if="totalPaginas > 1" class="pagination">
        <button class="btn btn-sm btn-secondary" :disabled="pagina === 1" @click="pagina = 1">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/></svg>
        </button>
        <button class="btn btn-sm btn-secondary" :disabled="pagina === 1" @click="pagina--">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <span class="page-info">Página {{ pagina }} de {{ totalPaginas }}</span>
        <button class="btn btn-sm btn-secondary" :disabled="pagina === totalPaginas" @click="pagina++">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
        <button class="btn btn-sm btn-secondary" :disabled="pagina === totalPaginas" @click="pagina = totalPaginas">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/></svg>
        </button>
      </div>
    </template>

    <div v-else class="empty-state">
      <div class="empty-state-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5" stroke-linecap="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
      </div>
      <p class="empty-state-title">Sin registros</p>
      <p class="empty-state-text">El catálogo "{{ cfg.label }}" aún no tiene registros. Cree el primero.</p>
    </div>

    <!-- ═══════ MODAL FORMULARIO ═══════ -->
    <div v-if="modal.open" class="modal-overlay" @click.self="modal.open = false">
      <div class="modal">
        <div class="modal-header">
          <h2>{{ modal.editando ? `Editar ${cfg.labelSingular}` : `Nuevo ${cfg.labelSingular}` }}</h2>
          <button class="btn-close" @click="modal.open = false">&times;</button>
        </div>
        <form @submit.prevent="guardar" class="modal-body">
          <div v-if="formError" class="alert alert-error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            {{ formError }}
          </div>

          <div class="form-grid">
            <div
              v-for="c in cfg.campos"
              :key="c.key"
              class="input-group"
              :class="{ 'col-full': c.tipo === 'textarea' || c.tipo === 'json' }"
            >
              <label :class="{ required: c.requerido }">{{ c.label }}</label>

              <input
                v-if="c.tipo === 'text'"
                v-model="formValues[c.key]"
                type="text"
                class="input"
                :required="c.requerido"
              />
              <textarea
                v-else-if="c.tipo === 'textarea'"
                v-model="formValues[c.key]"
                class="input"
                rows="3"
              ></textarea>
              <textarea
                v-else-if="c.tipo === 'json'"
                v-model="formValues[c.key]"
                class="input code-input"
                rows="4"
                spellcheck="false"
                placeholder='[{"campo":"edad","op":">=","valor":60}]'
              ></textarea>
              <input
                v-else-if="c.tipo === 'number'"
                v-model="formValues[c.key]"
                type="number"
                class="input"
                :required="c.requerido"
              />
              <select
                v-else-if="c.tipo === 'select'"
                v-model="formValues[c.key]"
                class="input"
                :required="c.requerido"
                :disabled="bloquearCampoGeo(c.key)"
                @change="onCampoChange(c.key)"
              >
                <option value="" disabled>Seleccione...</option>
                <option v-for="opt in campoOpciones(c)" :key="`${opt.label}-${opt.value}`" :value="opt.value">{{ opt.label }}</option>
              </select>
              <select v-else-if="c.tipo === 'bool'" v-model="formValues[c.key]" class="input">
                <option :value="true">Sí</option>
                <option :value="false">No</option>
              </select>

              <p v-if="c.hint" class="field-hint">{{ c.hint }}</p>

              <p v-if="c.fuente === 'provincias' && !formValues[c.dependeDe!]" class="error-text">
                Primero seleccione el departamento
              </p>
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="modal.open = false">Cancelar</button>
            <button type="submit" class="btn btn-primary" :disabled="guardando">
              <span v-if="guardando" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
              {{ modal.editando ? 'Guardar Cambios' : 'Crear' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ═══════ MODAL CONFIRMAR ELIMINACION ═══════ -->
    <div v-if="borrar.open" class="modal-overlay" @click.self="borrar.open = false">
      <div class="confirm-modal">
        <h3 class="modal-title">Eliminar {{ cfg.labelSingular }}</h3>
        <p class="modal-mensaje">¿Seguro que desea eliminar el registro "{{ nombreEliminar }}" del catálogo "{{ cfg.label }}"?</p>
        <div class="confirm-warning">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <p><strong>Se recomienda NO eliminar</strong> registros de catálogos. Si el registro está siendo utilizado por otros datos del sistema, la eliminación podría fallar o afectar información relacionada.</p>
        </div>
        <p class="modal-aclaracion">Esta acción no se puede deshacer.</p>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="borrar.open = false">Cancelar</button>
          <button class="btn btn-danger" :disabled="guardando" @click="confirmarEliminar">
            <span v-if="guardando" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            Confirmar Eliminación
          </button>
        </div>
      </div>
    </div>

    <!-- ═══════ TOAST ═══════ -->
    <Transition name="toast-fade">
      <div v-if="toast.visible" class="toast" :class="{ 'is-error': toast.error }">{{ toast.message }}</div>
    </Transition>

    <!-- ═══════ EDITOR GUIADO DE REGLAS DE CÁLCULO ═══════ -->
    <ReglaCalculoEditor
      v-if="cfg.key === 'reglasCalculo'"
      v-model:open="reglaEditor.open"
      :item="reglaEditor.item"
      @saved="onReglaGuardada"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { CATALOGOS, LOOKUPS, type CatalogoDef, type CampoCatalogo, type ColumnaCatalogo } from '../admin/catalogConfigs'
import { esRolBloqueado, esRolNombreBloqueado } from '../utils/roles'
import { catalogosAdminService } from '../api/catalogosAdmin'
import { useAuthStore } from '../stores/auth'
import ReglaCalculoEditor from '../components/ayuda/ReglaCalculoEditor.vue'

const PAGE_SIZE = 50

const auth = useAuthStore()

const activoKey = ref(CATALOGOS[0].key)

const cfg = computed<CatalogoDef>(() => CATALOGOS.find(c => c.key === activoKey.value) || CATALOGOS[0])

const CATALOGOS_GEOGRAFIA = ['departamentos', 'provincias', 'municipios']
const CATALOGOS_AGRI_PECUARIO = ['cultivos', 'pecuario']

// Backend v2.92: rol 2 (admin) = bypass total como superadmin.
const esSuperadmin = computed(() => auth.idRol === 1 || auth.idRol === 2 || auth.idRol === 18)
const esUgr = computed(() => auth.idRol === 6)

/** Campos padre de ambito geografico: no-superadmin no puede reasignarlos. */
const CAMPOS_GEO_PADRE = ['id_departamento', 'id_provincia']
function bloquearCampoGeo(key: string): boolean {
  return CAMPOS_GEO_PADRE.includes(key) && !esSuperadmin.value
}

/** Catalogo de solo lectura: nunca permite agregar, editar ni eliminar. */
const esSoloLectura = computed(() => cfg.value.soloLectura === true)

/** Roles extra declarados por el catálogo que pueden gestionarlo por completo. */
const rolGestiona = computed(
  () => auth.idRol != null && (cfg.value.rolesGestion ?? []).includes(auth.idRol)
)

/** Rol 1 o roles de gestión agregan en cualquier catálogo; UGR (6) solo en Cultivos y Pecuario. */
const puedeAgregar = computed(() =>
  !esSoloLectura.value && (rolGestiona.value || esSuperadmin.value || (esUgr.value && CATALOGOS_AGRI_PECUARIO.includes(cfg.value.key)))
)

/** Rol 1 o roles de gestión editan en cualquier catálogo; UGR (6) solo en Geografía. */
const puedeEditar = computed(() =>
  !esSoloLectura.value && (rolGestiona.value || esSuperadmin.value || (esUgr.value && CATALOGOS_GEOGRAFIA.includes(cfg.value.key)))
)

/** Rol 1 o roles de gestión eliminan. */
const puedeEliminar = computed(() => !esSoloLectura.value && (rolGestiona.value || esSuperadmin.value))

/* Alcance geografico (mismo criterio acordado en el resto de la app). */
const alcanceGeo = computed(() => {
  const r = auth.idRol
  if (r === 1 || r === 2 || r === 3 || r === 4 || r === 18) return 'nacional'
  if (r === 6 || r === 7 || r === 8) return 'municipio'
  return 'departamento'
})

/** Restringe los catalogos de Geografia al alcance del usuario. */
function filtrarPorAlcanceGeo(key: string, lista: any[]): any[] {
  const alcance = alcanceGeo.value
  if (alcance === 'nacional') return lista
  if (key === 'departamentos') {
    if (auth.idDepartamento == null) return []
    return lista.filter(d => Number(d.id) === Number(auth.idDepartamento))
  }
  if (key === 'provincias') {
    if (alcance === 'municipio') {
      if (auth.idProvincia == null) return []
      return lista.filter(p => Number(p.id) === Number(auth.idProvincia))
    }
    if (auth.idDepartamento == null) return []
    return lista.filter(p => Number(p.id_departamento) === Number(auth.idDepartamento))
  }
  if (key === 'municipios') {
    if (alcance === 'municipio') {
      if (auth.idMunicipio == null) return []
      return lista.filter(m => Number(m.id) === Number(auth.idMunicipio))
    }
    if (auth.idDepartamento == null) return []
    return lista.filter(m => Number(m.id_departamento) === Number(auth.idDepartamento))
  }
  return lista
}

const grupos = computed(() => {
  const map: { label: string; items: CatalogoDef[] }[] = []
  for (const c of CATALOGOS) {
    let g = map.find(g => g.label === c.grupo)
    if (!g) {
      g = { label: c.grupo, items: [] }
      map.push(g)
    }
    g.items.push(c)
  }
  return map
})

const grupoActivo = ref(grupos.value[0]?.label || '')

const catalogsGrupoActivo = computed(() => {
  const g = grupos.value.find(g => g.label === grupoActivo.value)
  return g?.items || []
})

function seleccionarGrupo(label: string) {
  if (grupoActivo.value === label) return
  const g = grupos.value.find(x => x.label === label)
  if (!g || !g.items.length) return
  grupoActivo.value = label
  const primero = g.items[0]
  if (activoKey.value === primero.key) return
  activoKey.value = primero.key
}

const cargando = ref(false)
const items = ref<any[]>([])
const busqueda = ref('')
const pagina = ref(1)

const departamentos = ref<any[]>([])
const provincias = ref<any[]>([])
const categoriasAyuda = ref<any[]>([])
const articulosAyuda = ref<any[]>([])
const tiposRehabilitacion = ref<any[]>([])

const itemsFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter(item =>
    cfg.value.columnas.some(col => {
      const v = col.resolver ? col.resolver(item) : item[col.key]
      return String(v ?? '').toLowerCase().includes(q)
    })
  )
})

const totalPaginas = computed(() => Math.max(1, Math.ceil(itemsFiltrados.value.length / PAGE_SIZE)))

const sortKey = ref<string | null>(cfg.value.idField)
const sortDir = ref<'asc' | 'desc'>('asc')

const itemsOrdenados = computed(() => {
  const arr = [...itemsFiltrados.value]
  if (!sortKey.value) return arr
  const col = cfg.value.columnas.find((c: ColumnaCatalogo) => c.key === sortKey.value)
  if (!col) return arr
  const dir = sortDir.value === 'asc' ? 1 : -1
  return arr.sort((a: any, b: any) => {
    let av: any
    let bv: any
    if (col.resolver) {
      av = col.resolver(a)
      bv = col.resolver(b)
    } else {
      av = a[col.key]
      bv = b[col.key]
    }
    if (av === null || av === undefined) return 1
    if (bv === null || bv === undefined) return -1
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir
    if (typeof av === 'boolean' && typeof bv === 'boolean') return (Number(av) - Number(bv)) * dir
    return String(av).localeCompare(String(bv), 'es', { numeric: true }) * dir
  })
})

const itemsPaginados = computed(() => {
  const start = (pagina.value - 1) * PAGE_SIZE
  return itemsOrdenados.value.slice(start, start + PAGE_SIZE)
})

function toggleSort(col: ColumnaCatalogo) {
  if (sortKey.value === col.key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = col.key
    sortDir.value = 'asc'
  }
}

function sortIndicador(col: ColumnaCatalogo): string {
  if (sortKey.value !== col.key) return ''
  return sortDir.value === 'asc' ? '▲' : '▼'
}

watch(activoKey, () => {
  const g = grupos.value.find(g => g.items.some(c => c.key === activoKey.value))
  if (g && g.label !== grupoActivo.value) grupoActivo.value = g.label
  sortKey.value = cfg.value.idField
  sortDir.value = 'asc'
  busqueda.value = ''
  pagina.value = 1
  cargarCatalogo()
})

watch(itemsFiltrados, () => {
  if (pagina.value > totalPaginas.value) pagina.value = 1
})

onMounted(async () => {
  await Promise.all([cargarDependencias(), cargarCatalogo()])
})

async function cargarDependencias() {
  try {
    departamentos.value = await catalogosAdminService.departamentos.listar()
  } catch { departamentos.value = [] }
  try {
    provincias.value = await catalogosAdminService.provincias.listar()
  } catch { provincias.value = [] }
  try {
    categoriasAyuda.value = await catalogosAdminService.categoriasAyuda.listar()
  } catch { categoriasAyuda.value = [] }
  try {
    articulosAyuda.value = await catalogosAdminService.articulosAyuda.listar()
  } catch { articulosAyuda.value = [] }
  try {
    tiposRehabilitacion.value = await catalogosAdminService.tiposRehabilitacion.listar()
  } catch { tiposRehabilitacion.value = [] }

  LOOKUPS.categoriasAyuda.clear()
  for (const c of categoriasAyuda.value) {
    LOOKUPS.categoriasAyuda.set(Number(c.id_categoria_ayuda), c.nombre || c.codigo || `#${c.id_categoria_ayuda}`)
  }
  LOOKUPS.articulosAyuda.clear()
  for (const a of articulosAyuda.value) {
    LOOKUPS.articulosAyuda.set(Number(a.id_articulo), a.nombre || a.codigo || `#${a.id_articulo}`)
  }
}

async function cargarCatalogo() {
  cargando.value = true
  try {
    const data = await catalogosAdminService[cfg.value.key].listar()
    if (cfg.value.key === 'roles') {
      items.value = data.filter((i: any) => !esRolBloqueado(i.id_rol) && !esRolNombreBloqueado(i.nombre))
    } else {
      items.value = CATALOGOS_GEOGRAFIA.includes(cfg.value.key)
        ? filtrarPorAlcanceGeo(cfg.value.key, data)
        : data
    }
  } catch (e: any) {
    items.value = []
    toastShow(extraerError(e) || 'Error al cargar el catálogo', true)
  } finally {
    cargando.value = false
  }
}

function valorCelda(item: any, col: ColumnaCatalogo): string {
  if (col.resolver) return col.resolver(item)
  const v = item[col.key]
  if (col.formato === 'bytes') return formatoBytes(v)
  return String(v ?? '-')
}

function formatoBytes(v: any): string {
  if (v === null || v === undefined || v === '') return '-'
  const n = Number(v)
  if (Number.isNaN(n)) return String(v)
  if (n >= 1073741824) return `${(n / 1073741824).toFixed(1)} GB`
  if (n >= 1048576) return `${(n / 1048576).toFixed(1)} MB`
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${n} B`
}

/* ═══════ FORMULARIO ═══════ */

const modal = reactive({ open: false, editando: false, id: null as number | string | null })
const formValues = reactive<Record<string, any>>({})
const formError = ref('')
const guardando = ref(false)

/** Editor guiado + simulador para el catálogo de reglas del motor (kits). */
const reglaEditor = reactive({ open: false, item: null as any })

function onReglaGuardada() {
  toastShow(reglaEditor.item ? 'Regla de cálculo actualizada correctamente' : 'Regla de cálculo creada correctamente')
  cargarCatalogo()
}

function valoresPorDefecto(): Record<string, any> {
  const v: Record<string, any> = {}
  for (const c of cfg.value.campos) {
    if (c.tipo === 'bool') v[c.key] = c.defecto === undefined ? false : c.defecto
    else v[c.key] = c.defecto === undefined ? '' : c.defecto
  }
  return v
}

function openNuevo() {
  if (!puedeAgregar.value) return
  if (cfg.value.key === 'reglasCalculo') {
    reglaEditor.item = null
    reglaEditor.open = true
    return
  }
  Object.assign(formValues, valoresPorDefecto())
  modal.editando = false
  modal.id = null
  formError.value = ''
  modal.open = true
}

function openEditar(item: any) {
  if (!puedeEditar.value) return
  if (cfg.value.key === 'reglasCalculo') {
    reglaEditor.item = item
    reglaEditor.open = true
    return
  }
  const v = valoresPorDefecto()
  for (const c of cfg.value.campos) {
    const raw = item[c.key]
    if (c.tipo === 'json') {
      v[c.key] = raw === undefined || raw === null || (Array.isArray(raw) && raw.length === 0)
        ? ''
        : JSON.stringify(raw, null, 2)
      continue
    }
    v[c.key] = c.tipo !== 'bool' && (raw === undefined || raw === null) ? v[c.key] : raw
  }
  // Normalización: algunos catálogos devuelven `estado` (ACTIVO/INACTIVO) en vez de `activo` bool.
  if (Object.prototype.hasOwnProperty.call(v, 'activo') && item?.activo == null && typeof item?.estado === 'string') {
    v.activo = item.estado.toUpperCase() === 'ACTIVO'
  }
  Object.assign(formValues, v)
  modal.editando = true
  modal.id = item[cfg.value.idField]
  formError.value = ''
  modal.open = true
}

function campoOpciones(c: CampoCatalogo): Array<{ value: any; label: string }> {
  if (c.fuente === 'departamentos') {
    let lista = departamentos.value
    if (!esSuperadmin.value) lista = lista.filter(d => Number(d.id) === Number(auth.idDepartamento))
    return lista.map(d => ({ value: d.id, label: d.nombre }))
  }
  if (c.fuente === 'provincias') {
    const depto = formValues[c.dependeDe || '']
    let lista = provincias.value.filter(p => !depto || Number(p.id_departamento) === Number(depto))
    if (!esSuperadmin.value) {
      lista = alcanceGeo.value === 'municipio'
        ? lista.filter(p => Number(p.id) === Number(auth.idProvincia))
        : lista.filter(p => Number(p.id_departamento) === Number(auth.idDepartamento))
    }
    return lista.map(p => ({ value: p.id, label: p.nombre }))
  }
  if (c.fuente === 'categoriasAyuda') {
    return categoriasAyuda.value.map(cat => ({ value: cat.id_categoria_ayuda, label: cat.nombre }))
  }
  if (c.fuente === 'articulosAyuda') {
    return articulosAyuda.value.map(a => ({ value: a.id_articulo, label: a.nombre || a.codigo || `#${a.id_articulo}` }))
  }
  if (c.fuente === 'tiposRehabilitacion') {
    return tiposRehabilitacion.value.map(t => ({ value: t.id_tipo_rehabilitacion, label: t.nombre || t.codigo || `#${t.id_tipo_rehabilitacion}` }))
  }
  return c.opciones || []
}

function onCampoChange(key: string) {
  const dep = cfg.value.campos.find(c => c.dependeDe === key)
  if (dep) formValues[dep.key] = ''
}

async function guardar() {
  formError.value = ''

  /* Seguridad: un no-superadmin nunca puede sacar un registro de su ambito geografico. */
  if (!esSuperadmin.value && CATALOGOS_GEOGRAFIA.includes(cfg.value.key)) {
    if (auth.idDepartamento != null) formValues.id_departamento = auth.idDepartamento
    if (cfg.value.key === 'municipios' && auth.idProvincia != null) formValues.id_provincia = auth.idProvincia
  }

  const payload: Record<string, any> = {}

  for (const c of cfg.value.campos) {
    let v = formValues[c.key]

    if (c.tipo === 'number') {
      if (v === '' || v === null || v === undefined) {
        if (c.requerido) {
          formError.value = `El campo "${c.label}" es obligatorio`
          return
        }
        continue
      }
      const n = Number(v)
      if (Number.isNaN(n)) {
        formError.value = `El campo "${c.label}" debe ser numérico`
        return
      }
      v = n
    } else if (c.tipo === 'json') {
      if (typeof v === 'string') v = v.trim()
      if (v === '' || v === null || v === undefined) {
        if (c.requerido) {
          formError.value = `El campo "${c.label}" es obligatorio`
          return
        }
        continue
      }
      if (typeof v === 'string') {
        try {
          v = JSON.parse(v)
        } catch {
          formError.value = `El campo "${c.label}" debe ser un JSON válido`
          return
        }
      }
    } else if (c.tipo !== 'bool') {
      if (typeof v === 'string') v = v.trim()
      if (v === '' || v === null || v === undefined) {
        if (c.requerido) {
          formError.value = `El campo "${c.label}" es obligatorio`
          return
        }
        continue
      }
    }

    payload[c.key] = v
  }

  guardando.value = true
  try {
    const api = catalogosAdminService[cfg.value.key]
    if (modal.editando && modal.id !== null) {
      await api.actualizar(modal.id, payload)
      toastShow(`${cfg.value.labelSingular} actualizado correctamente`)
    } else {
      await api.crear(payload)
      toastShow(`${cfg.value.labelSingular} creado correctamente`)
    }
    modal.open = false
    await cargarCatalogo()
  } catch (e: any) {
    formError.value = extraerError(e) || 'Error al guardar el registro'
  } finally {
    guardando.value = false
  }
}

/* ═══════ ELIMINAR ═══════ */

const borrar = reactive({ open: false, item: null as any })

const nombreEliminar = computed(() => {
  if (!borrar.item) return ''
  const fn = cfg.value.nombreParaRegistro
  return fn ? fn(borrar.item) : String(borrar.item[cfg.value.idField] ?? '')
})

function openEliminar(item: any) {
  if (!puedeEliminar.value) return
  borrar.item = item
  borrar.open = true
}

async function confirmarEliminar() {
  if (!borrar.item) return
  guardando.value = true
  try {
    await catalogosAdminService[cfg.value.key].eliminar(borrar.item[cfg.value.idField])
    toastShow(`${cfg.value.labelSingular} eliminado correctamente`)
    borrar.open = false
    await cargarCatalogo()
  } catch (e: any) {
    borrar.open = false
    toastShow(extraerError(e) || 'Error al eliminar el registro', true)
  } finally {
    guardando.value = false
  }
}

/* ═══════ TOAST ═══════ */

const toast = reactive({ visible: false, message: '', error: false })
let toastTimer: ReturnType<typeof setTimeout> | null = null

function toastShow(message: string, error = false) {
  toast.message = message
  toast.error = error
  toast.visible = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.visible = false }, 4000)
}

function extraerError(e: any): string {
  const d = e?.response?.data
  if (typeof d?.detail === 'string') return d.detail
  if (Array.isArray(d?.detail)) {
    const msgs = d.detail
      .map((v: any) => (typeof v?.msg === 'string' ? v.msg : null))
      .filter(Boolean)
    if (msgs.length) return msgs.join(' — ')
  }
  if (typeof d?.message === 'string') return d.message
  if (typeof e?.message === 'string') return e.message
  return ''
}
</script>

<style scoped>
.catalogos-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}

/* ═══════ MENU HORIZONTAL ═══════ */
.catalog-menu {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.catalog-tabs {
  display: flex;
  align-items: center;
  gap: 2px;
  border-bottom: 2px solid var(--gray-100);
  padding: 0 12px;
  overflow-x: auto;
}

.catalog-tab {
  padding: 12px 18px;
  border: none;
  background: transparent;
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-500);
  cursor: pointer;
  border-bottom: 3px solid transparent;
  margin-bottom: -2px;
  white-space: nowrap;
  transition: var(--transition);
  border-radius: 8px 8px 0 0;
}

.catalog-tab:hover:not(.active) {
  color: var(--gray-800);
  background: var(--gray-100);
}

.catalog-tab.active {
  color: #fff;
  background: var(--primary);
  border-bottom-color: var(--primary);
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
}

.catalog-tab-content {
  padding: 14px 16px;
}

.catalog-chips {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.catalog-legend {
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-500);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-right: 2px;
}

.catalog-chip {
  padding: 6px 14px;
  border-radius: 20px;
  border: 1px solid var(--gray-200);
  background: var(--white);
  font-size: 13px;
  font-weight: 500;
  color: var(--gray-600);
  cursor: pointer;
  transition: var(--transition);
  white-space: nowrap;
}

.catalog-chip:hover {
  border-color: var(--primary-200);
  color: var(--primary);
  background: var(--primary-50);
}

.catalog-chip.active {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--white);
}

.catalog-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-500);
  background: var(--gray-100);
  border-radius: 20px;
  padding: 4px 10px;
  margin-left: auto;
}

.catalog-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.loading-area {
  display: flex;
  justify-content: center;
  padding: 60px 0;
}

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

.search-box .btn-icon-sm {
  position: absolute;
  right: 8px;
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
  min-width: 640px;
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
}

.th-sort {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  color: inherit;
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  white-space: nowrap;
  transition: color 0.15s ease;
}

.th-sort:hover { color: var(--primary); }

.th-sort.active { color: var(--primary); }

.sort-indicator {
  font-size: 9px;
  line-height: 1;
  opacity: 0;
  transition: opacity 0.15s ease;
}

.sort-indicator.visible { opacity: 1; }

.reports-table td {
  padding: 14px 16px;
  border-bottom: 1px solid var(--gray-50);
  vertical-align: middle;
}

.report-row { transition: var(--transition); }
.report-row:hover { background: var(--gray-50); }

.row-text { font-size: 14px; color: var(--gray-800); }

.actions-cell {
  display: flex;
  gap: 6px;
  justify-content: center;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: none;
  border-radius: 8px;
  background: var(--gray-100);
  color: var(--gray-500);
  cursor: pointer;
  transition: var(--transition);
}

.action-btn:hover {
  background: var(--gray-200);
  color: var(--gray-800);
}

.action-btn.warn {
  background: var(--danger-light);
  color: var(--danger);
}

.action-btn.warn:hover {
  background: var(--danger);
  color: var(--white);
}

.actions-column {
  width: 90px;
  text-align: center;
}

/* Paginación */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 20px;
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

.modal-body { padding: 24px; }

.form-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 14px;
}

.form-grid .col-full { grid-column: 1 / -1; }

.input-group label {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-600);
}

.input-group .required::after {
  content: ' *';
  color: var(--danger);
}

.modal-actions {
  display: flex; justify-content: flex-end; gap: 10px;
  padding-top: 20px; border-top: 1px solid var(--gray-100);
  margin-top: 8px;
}

.alert {
  display: flex; align-items: center; gap: 8px; padding: 12px 16px;
  border-radius: var(--radius); font-size: 13px; font-weight: 500; margin-bottom: 16px;
}

.alert-error {
  background: var(--danger-light); color: var(--danger); border: 1px solid var(--danger);
}

.error-text { font-size: 12px; color: var(--danger); margin-top: 4px; }

.field-hint {
  font-size: 12px;
  font-style: italic;
  color: var(--gray-500);
  margin-top: 4px;
  line-height: 1.45;
}

.code-input {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.5;
}

.confirm-warning {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  text-align: left;
  background: var(--danger-light);
  border: 1px solid rgba(220, 38, 38, 0.25);
  border-radius: var(--radius);
  padding: 12px 14px;
  margin-bottom: 14px;
}

.confirm-warning svg {
  flex-shrink: 0;
  color: var(--danger);
  margin-top: 1px;
}

.confirm-warning p {
  font-size: 13px;
  color: var(--gray-700);
  line-height: 1.55;
}

.confirm-warning strong { color: var(--danger); }

.modal-aclaracion {
  font-size: 12px;
  color: var(--gray-500);
  font-style: italic;
  margin-bottom: 20px;
}

.confirm-modal {
  background: var(--white); border-radius: var(--radius-lg); width: 100%; max-width: 440px;
  padding: 28px; box-shadow: var(--shadow-xl); text-align: center;
}

.modal-title { font-size: 17px; font-weight: 800; color: var(--gray-800); margin-bottom: 8px; }

.modal-mensaje {
  font-size: 13px; color: var(--gray-500); line-height: 1.55; margin-bottom: 20px;
  white-space: pre-line;
}

.confirm-modal .modal-actions {
  justify-content: center;
  border-top: none;
  padding-top: 0;
}

/* Toast */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1200;
  background: var(--success);
  color: var(--white);
  padding: 12px 22px;
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: 600;
  box-shadow: var(--shadow-lg);
}

.toast.is-error { background: var(--danger); }

.toast-fade-enter-active, .toast-fade-leave-active { transition: all 0.25s ease; }
.toast-fade-enter-from { opacity: 0; transform: translate(-50%, 12px); }
.toast-fade-leave-to { opacity: 0; transform: translate(-50%, 12px); }

@media (max-width: 1024px) {
  .table-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .search-box { max-width: none; }
}

@media (max-width: 768px) {
  .form-grid { grid-template-columns: 1fr; }
  .catalog-chips { gap: 6px; }
  .catalog-actions { width: 100%; justify-content: flex-end; }
  .catalog-count { margin-left: 0; }
  .reports-table { min-width: 720px; }
}
</style>