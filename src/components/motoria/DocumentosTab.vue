<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { useModals } from '../../composables/useModals'
import { useTipos } from '../../composables/useTipos'
import { useConfirm } from '../../composables/useConfirm'
import { useAuthStore } from '../../stores/auth'
import { usePermiso } from '../../composables/usePermiso'
import { fechaCorta } from '../../utils/motoria'
import AppIcon from './AppIcon.vue'
import UploadModal from './UploadModal.vue'

const { openDocDetail, openDocEdit, openPdf, openDocChat, state } = useModals()
const { activos, loadTipos } = useTipos()
const { confirmar } = useConfirm()
const auth = useAuthStore()
const { mostrar: mostrarPermiso } = usePermiso()
const isAdmin = computed(() => auth.idRol === 1 || auth.idRol === 2 || auth.idRol === 3 || auth.idRol === 4 || auth.idRol === 18)

const docs = ref<any[]>([])
const cargando = ref(false)
const error = ref('')
const mostrarUpload = ref(false)

const busqueda = ref('')
const filtroTipo = ref('')
const ordenar = ref('reciente')

const docsFiltrados = computed(() => {
  let lista = [...docs.value]
  if (busqueda.value.trim()) {
    const q = busqueda.value.trim().toLowerCase()
    lista = lista.filter(d => d.titulo.toLowerCase().includes(q))
  }
  if (filtroTipo.value) {
    const tid = Number(filtroTipo.value)
    lista = lista.filter(d => d.tipo_id === tid)
  }
  if (ordenar.value === 'reciente') lista.sort((a, b) => new Date(b.creado_en).getTime() - new Date(a.creado_en).getTime())
  else if (ordenar.value === 'antiguo') lista.sort((a, b) => new Date(a.creado_en).getTime() - new Date(b.creado_en).getTime())
  else if (ordenar.value === 'titulo') lista.sort((a, b) => a.titulo.localeCompare(b.titulo))
  else if (ordenar.value === 'paginas') lista.sort((a, b) => (b.num_paginas || 0) - (a.num_paginas || 0))
  else if (ordenar.value === 'secciones') lista.sort((a, b) => (b.total_chunks || 0) - (a.total_chunks || 0))
  return lista
})

const tieneFiltros = computed(() => busqueda.value.trim() || filtroTipo.value)

function limpiarFiltros() { busqueda.value = ''; filtroTipo.value = ''; ordenar.value = 'reciente' }

const VISUAL: Record<number, { grad: string; badge: string; text: string }> = {
  1: { grad: 'linear-gradient(135deg,#9D174D 0%,#DB2777 55%,#F472B6 120%)', badge: '#FDF2F8', text: '#BE185D' },
  2: { grad: 'linear-gradient(135deg,#92400E 0%,#D97706 55%,#FBBF24 120%)', badge: '#FFFBEB', text: '#B45309' },
  3: { grad: 'linear-gradient(135deg,#3730A3 0%,#4F46E5 55%,#818CF8 120%)', badge: '#EEF2FF', text: '#4338CA' },
  4: { grad: 'linear-gradient(135deg,#1E40AF 0%,#2563EB 55%,#60A5FA 120%)', badge: '#EFF6FF', text: '#1D4ED8' },
  5: { grad: 'linear-gradient(135deg,#065F46 0%,#059669 55%,#34D399 120%)', badge: '#ECFDF5', text: '#047857' },
  6: { grad: 'linear-gradient(135deg,#0E7490 0%,#0891B2 55%,#22D3EE 120%)', badge: '#ECFEFF', text: '#0E7490' }
}

function nivelDe(p: number): number {
  if (p === 1) return 1
  if (p <= 3) return 2
  if (p <= 5) return 3
  if (p <= 8) return 4
  if (p <= 13) return 5
  return 6
}
function visual(doc: any) {
  const c = VISUAL[nivelDe(doc.prioridad ?? doc.tipo_id)] || VISUAL[6]
  return { background: c.grad }
}
function tipoStyle(doc: any) {
  const c = VISUAL[nivelDe(doc.prioridad ?? doc.tipo_id)] || VISUAL[6]
  return { background: c.badge, color: c.text }
}

async function loadDocumentos() {
  cargando.value = true; error.value = ''
  try { const r = await motoriaApi.documentos(); const d = await r.json(); docs.value = d.data || d.documentos || [] }
  catch { error.value = 'Error al cargar los documentos' }
  finally { cargando.value = false }
}

async function eliminar(doc: any) {
  const ok = await confirmar({
    titulo: 'Eliminar documento',
    mensaje: `Eliminar "${doc.titulo}" y todas sus secciones indexadas? Esta accion no se puede deshacer.`,
    confirmText: 'Eliminar',
    danger: true
  })
  if (!ok) return
  try {
    const r = await motoriaApi.borrarDocumento(doc.id)
    const ct = r.headers.get('content-type') || ''
    const d = ct.includes('application/json') ? await r.json().catch(() => null) : null
    if (!r.ok) {
      const fallback403 = !d ? `HTTP ${r.status}: respuesta no JSON (posible bloqueo WAF/Cloudflare o proxy). Revise Network.` : 'Sesión inválida o sin permisos. Vuelva a iniciar sesión.'
      if (r.status === 401 || r.status === 403) {
        alert(d?.detail || d?.mensaje || fallback403)
      } else {
        alert(d?.detail || d?.mensaje || `Error al eliminar (HTTP ${r.status})`)
      }
      return
    }
    await loadDocumentos()
  } catch (e: any) { alert('Error de conexión al eliminar el documento: ' + (e?.message || '')) }
}

function onSubido() { loadDocumentos() }
function onSubirClick() {
  if (auth.idRol !== 1 && auth.idRol !== 18) {
    mostrarPermiso({ mensaje: 'Solo el Superadministrador puede subir información.' })
    return
  }
  mostrarUpload.value = true
}
watch(() => state.docEdit.show, (show) => { if (!show) loadDocumentos() })
onMounted(async () => { await loadTipos(); await loadDocumentos() })
</script>

<template>
  <div class="mi-pane-libros">
    <header class="mi-header">
      <div class="mi-header-left">
        <h2>Biblioteca de normas</h2>
        <div class="mi-sub">{{ docs.length }} documento(s) en la base de conocimiento</div>
      </div>
      <div class="mi-header-right">
        <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="loadDocumentos" title="Actualizar">
          <AppIcon name="refresh" :size="16" />
        </button>
        <button class="mi-btn mi-btn-primary" :class="{ 'btn-no-permiso': auth.idRol !== 1 && auth.idRol !== 18 }" @click="onSubirClick">
          <AppIcon name="upload" :size="16" />
          Subir documento
        </button>
      </div>
    </header>

    <!-- ═══ FILTROS (intacto) ═══ -->
    <div class="mi-filtros-card">
      <div class="mi-filtros-row">
        <div class="mi-filtro-group" style="flex:2">
          <label>Buscar</label>
          <div class="mi-search-bar" style="margin-bottom:0">
            <AppIcon name="search" :size="16" class="mi-search-icon" />
            <input v-model="busqueda" class="mi-search-input" placeholder="Buscar por titulo..." />
          </div>
        </div>
        <div class="mi-filtro-group">
          <label>Tipo de norma</label>
          <select v-model="filtroTipo" class="mi-field-input">
            <option value="">Todos</option>
            <option v-for="t in activos" :key="t.id" :value="t.id">{{ t.prioridad }} . {{ t.nombre }}</option>
          </select>
        </div>
        <div class="mi-filtro-group">
          <label>Ordenar por</label>
          <select v-model="ordenar" class="mi-field-input">
            <option value="reciente">Mas reciente</option>
            <option value="antiguo">Mas antiguo</option>
            <option value="titulo">Titulo A-Z</option>
            <option value="paginas">Mas paginas</option>
            <option value="secciones">Mas secciones</option>
          </select>
        </div>
        <div class="mi-filtros-actions">
          <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="limpiarFiltros" :disabled="!tieneFiltros">Limpiar</button>
        </div>
      </div>
    </div>

    <!-- Skeleton -->
    <div v-if="cargando" class="libros-grid">
      <div v-for="i in 6" :key="i" class="libro-card">
        <div class="mi-skeleton" style="height:110px;border-radius:14px 14px 0 0"></div>
        <div class="libro-cuerpo">
          <div class="mi-skeleton" style="height:16px;width:90%;margin-bottom:8px"></div>
          <div class="mi-skeleton" style="height:12px;width:55%;margin-bottom:6px"></div>
          <div class="mi-skeleton" style="height:12px;width:40%"></div>
        </div>
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="mi-alert mi-alert--error">{{ error }}</div>

    <!-- Empty -->
    <div v-else-if="!docs.length" class="mi-empty">
      <div class="mi-empty-icon"><AppIcon name="book" :size="26" /></div>
      <strong>No hay documentos cargados</strong>
      <p>Use "Subir documento" para incorporar la primera norma a la biblioteca.</p>
    </div>

    <!-- Sin resultados de filtro -->
    <div v-else-if="!docsFiltrados.length" class="mi-empty">
      <div class="mi-empty-icon"><AppIcon name="search" :size="26" /></div>
      <strong>Sin resultados</strong>
      <p>No se encontraron documentos con los filtros aplicados.</p>
      <button class="mi-btn mi-btn-ghost" style="margin-top:12px" @click="limpiarFiltros">Limpiar filtros</button>
    </div>

    <!-- Grid de fichas -->
    <div v-else class="libros-grid">
      <div v-for="doc in docsFiltrados" :key="doc.id" class="libro-card">
        <div class="libro-visual" :style="visual(doc)">
          <div class="libro-visual-top">
            <span class="libro-tipo" :style="tipoStyle(doc)">{{ doc.tipo_nombre }}</span>
            <span class="libro-paginas">{{ doc.num_paginas || '—' }} pág.</span>
          </div>
          <AppIcon class="libro-icon" name="book" :size="40" />
        </div>
        <div class="libro-cuerpo">
          <h4 class="libro-titulo" :title="doc.titulo">{{ doc.titulo }}</h4>
          <div class="libro-chips">
            <span v-if="doc.fecha_publicacion" class="chip">
              <AppIcon name="calendar" :size="12" /> {{ fechaCorta(doc.fecha_publicacion) }}
            </span>
            <span class="chip">
              <AppIcon name="layers" :size="12" /> {{ doc.total_chunks }} secciones
            </span>
            <span class="chip">
              <AppIcon name="refresh" :size="12" /> {{ fechaCorta(doc.creado_en) }}
            </span>
          </div>
          <div class="libro-acciones">
            <button class="mi-btn-icon mi-btn-icon--chat" title="Preguntar" @click="openDocChat(doc)">
              <AppIcon name="chat" :size="16" />
            </button>
            <button class="mi-btn-icon" title="Ver PDF" @click="openPdf(doc)">
              <AppIcon name="eye" :size="16" />
            </button>
            <button class="mi-btn-icon" title="Detalle" @click="openDocDetail(doc.id)">
              <AppIcon name="list" :size="16" />
            </button>
            <button v-if="isAdmin" class="mi-btn-icon" title="Editar" @click="openDocEdit(doc)">
              <AppIcon name="pencil" :size="16" />
            </button>
            <button v-if="isAdmin" class="mi-btn-icon mi-btn-icon--danger" title="Eliminar" @click="eliminar(doc)">
              <AppIcon name="trash" :size="16" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <UploadModal :show="mostrarUpload" @close="mostrarUpload = false" @subido="onSubido" />
  </div>
</template>

<style scoped>
.mi-pane-libros { }

.btn-no-permiso { opacity: 0.55; cursor: not-allowed; }

.libros-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
  margin-top: 4px;
}

.libro-card {
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid var(--gray-200);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(15,23,42,.06);
  transition: box-shadow .22s, transform .18s, border-color .22s;
}
.libro-card:hover {
  box-shadow: 0 14px 34px rgba(26,54,93,.14);
  transform: translateY(-4px);
  border-color: rgba(26,54,93,.18);
}

/* ── Banda superior de color ── */
.libro-visual {
  position: relative;
  height: 112px;
  padding: 16px 18px 0;
  color: #fff;
  overflow: hidden;
}
.libro-visual::before {
  content: '';
  position: absolute;
  right: -26px;
  bottom: -58px;
  width: 150px;
  height: 150px;
  border-radius: 50%;
  background: rgba(255,255,255,.14);
}
.libro-visual::after {
  content: '';
  position: absolute;
  right: 46px;
  bottom: -46px;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: rgba(255,255,255,.1);
}
.libro-visual-top {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.libro-tipo {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: .02em;
  background: rgba(255,255,255,.92);
  box-shadow: 0 2px 6px rgba(0,0,0,.08);
}
.libro-paginas {
  font-size: 11px;
  font-weight: 700;
  color: #1E293B;
  background: rgba(255,255,255,.95);
  box-shadow: 0 2px 6px rgba(0,0,0,.08);
  padding: 4px 12px;
  border-radius: 999px;
}
.libro-icon {
  position: absolute;
  right: 22px;
  bottom: 14px;
  z-index: 1;
  opacity: .92;
  filter: drop-shadow(0 4px 8px rgba(0,0,0,.18));
}

.libro-cuerpo {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 18px 14px;
  min-width: 0;
}

.libro-titulo {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--gray-900);
  line-height: 1.4;
  margin: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.libro-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 500;
  color: var(--gray-500);
  background: var(--gray-50);
  border: 1px solid var(--gray-100);
  padding: 3px 9px;
  border-radius: 999px;
  white-space: nowrap;
}
.chip .app-icon { color: var(--gray-400); }

.libro-acciones {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px dashed var(--gray-200);
}
.libro-acciones .mi-btn-icon:last-child { margin-left: auto; }

@media (max-width: 700px) {
  .libros-grid { grid-template-columns: 1fr; }
}
</style>