<template>
  <div class="historial-page admin-theme">
    <!-- ═══════ HEADER ═══════ -->
    <div class="page-head">
      <div>
        <h1 class="page-title">Reportes EDAN</h1>
        <p class="page-subtitle">{{ subtitle }}</p>
      </div>
      <button type="button" v-if="[2, 3, 4, 9].includes(auth.idRol ?? -1)" class="btn btn-primary btn-head btn-no-permiso" @click="mostrarSinPermiso()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Nuevo Reporte
      </button>
      <router-link v-else to="/sinagersat/edanlocal/nuevo" class="btn btn-primary btn-head">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Nuevo Reporte
      </router-link>
    </div>

    <!-- ═══════ FILTROS GEOGRAFÍA / TIPO EVENTO / FECHAS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <template v-if="!isLockedGeo">
          <div class="filtro-group">
            <label>Departamento</label>
            <select v-model="filtroDepto" @change="onDeptoChange" class="input">
              <option :value="null">Todos</option>
              <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Provincia</label>
            <select v-model="filtroProv" @change="onProvChange" class="input" :disabled="!filtroDepto">
              <option :value="null">Todas</option>
              <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Municipio</label>
            <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </template>
        <template v-else-if="alcanceGeo === 'departamento'">
          <div class="filtro-group">
            <label>Departamento</label>
            <select v-model="filtroDepto" class="input" disabled>
              <option :value="auth.idDepartamento">{{ auth.departamentoNombre ?? '' }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Provincia</label>
            <select v-model="filtroProv" @change="onProvChange" class="input">
              <option :value="null">Todas</option>
              <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Municipio</label>
            <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </template>
        <div class="filtro-group" v-else>
          <label>Municipio</label>
          <input type="text" class="input" :value="auth.municipioNombre ?? ''" disabled />
        </div>
        <div class="filtro-group">
          <label>Tipo Evento</label>
          <select v-model="filtroTipoEvento" @change="onTipoEventoChange" class="input">
            <option :value="null">Todos</option>
            <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">{{ t.nombre }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Desde</label>
          <input type="date" v-model="filtroDesde" class="input" />
        </div>
        <div class="filtro-group">
          <label>Hasta</label>
          <input type="date" v-model="filtroHasta" class="input" />
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="clearFiltros" title="Limpiar filtros">Limpiar</button>
        </div>
      </div>
    </div>

    <!-- ═══════ FILTROS SEGMENTADOS (ESTADOS) ═══════ -->
    <div class="filtros-bar">
      <button
        v-for="s in stats"
        :key="s.key"
        type="button"
        class="filtro-item"
        :class="{ active: filtro === s.key }"
        @click="filtro = s.key"
      >
        {{ s.label }}
        <span class="filtro-count">{{ s.count }}</span>
      </button>
    </div>

    <!-- ═══════ TOOLBAR: BUSCADOR + CONTEOS ═══════ -->
    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="searchInput" type="text" class="search-input" placeholder="Buscar por nombre o tipo de localidad..." />
        <button v-if="searchInput" type="button" class="search-clear" @click="searchInput = ''">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <span class="result-count">{{ filtered.length }} localidad{{ filtered.length === 1 ? '' : 'es' }}</span>
    </div>

    <!-- ═══════ CARGA / VACÍO ═══════ -->
    <div v-if="reportes.isLoading" class="loading-area">
      <div class="loading-spinner" style="width:34px;height:34px"></div>
    </div>

    <div v-else-if="filtered.length === 0" class="empty-state">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
      <p class="empty-title">{{ hayFiltros ? 'Sin resultados' : 'No hay localidades registradas' }}</p>
      <p class="empty-text">{{ hayFiltros ? 'Pruebe con otros filtros o nombre de localidad' : 'Cree su primer reporte desde "Nuevo Reporte"' }}</p>
    </div>

    <!-- ═══════ LISTA DE TARJETAS ═══════ -->
    <div v-else class="admin-list">
      <article v-for="r in filtered" :key="r.id_reporte" class="loc-card" @click="goDetail(r)">
        <div class="lc-header">
          <h3 class="lc-title">{{ tituloLocalidad(r) }}</h3>
          <span class="lc-badge" :style="badgeStyle(r)">
            <span class="lc-dot" :style="{ background: estadoInfo(r).color }"></span>
            {{ estadoInfo(r).label }}
          </span>
        </div>

        <div class="lc-info">
          <div class="lc-info-row">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <span>{{ tipoEvento(r) }}</span>
          </div>
          <div class="lc-info-row">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            <span>{{ formatDate((r as any).fechaEvento || '') }}</span>
          </div>
          <div class="lc-info-row">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span>{{ reporterName(r) }}</span>
          </div>
        </div>

        <div v-if="seccionesActivas(r).length" class="lc-sections">
          <span v-for="s in seccionesActivas(r)" :key="s" class="lc-seccion">{{ s }}</span>
        </div>

        <div class="lc-footer">
          <div class="lc-actions">
            <button v-if="esBorrador(r) && ![2, 3, 4, 9].includes(auth.idRol ?? -1)" type="button" class="lc-btn lc-btn-edit" @click.stop="editLocalidad(r)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Editar
            </button>
            <button v-if="esBorrador(r) && auth.idRol !== 1 && ![2, 3, 4, 9].includes(auth.idRol ?? -1)" type="button" class="lc-btn lc-btn-del" @click.stop="pedirEliminar(r)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              Eliminar
            </button>
          </div>
          <span class="lc-link">Ver detalle
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
          </span>
        </div>
      </article>
    </div>

    <!-- ═══════ MODAL ═══════ -->
    <div v-if="confirm.open" class="modal-overlay" @click.self="confirm.open = false">
      <div class="modal-card">
        <h3 class="modal-title">{{ confirm.titulo }}</h3>
        <p class="modal-mensaje">{{ confirm.mensaje }}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" @click="confirm.open = false">Cancelar</button>
          <button type="button" class="btn btn-danger" :disabled="deleting" @click="confirmarEliminar">
            {{ deleting ? 'Eliminando...' : 'Eliminar localidad' }}
          </button>
        </div>
      </div>
    </div>

    <Transition name="toast-fade">
      <div v-if="toast.visible" class="toast" :class="{ 'is-error': toast.error }">{{ toast.message }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { useCatalogosStore } from '../stores/catalogos'
import { usePermiso } from '../composables/usePermiso'
import { edanV2Service } from '../api/edanV2'
import type { ReporteResumen } from '../types'

const router = useRouter()
const reportes = useReportesStore()
const auth = useAuthStore()
const catalogos = useCatalogosStore()
const { mostrar: mostrarPermiso } = usePermiso()

function mostrarSinPermiso() {
  mostrarPermiso({ mensaje: 'Solo las personas asignadas de la comunidad y el/la UGR pueden crear reportes.' })
}

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

const subtitle = computed(() => {
  if (alcanceGeo.value === 'nacional') return 'Localidades EDAN de todo el país'
  if (alcanceGeo.value === 'departamento') return 'Localidades EDAN de su departamento'
  return 'Localidades EDAN de su municipio'
})

const searchInput = ref('')
const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroTipoEvento = ref<number | null>(null)
const filtroDesde = ref('')
const filtroHasta = ref('')

const hayFiltros = computed(() =>
  !!searchInput.value || !!filtroDesde.value || !!filtroHasta.value ||
  filtroTipoEvento.value != null || filtroDepto.value != null ||
  filtroProv.value != null || filtroMun.value != null
)
const filtro = ref<string | number>('todos')

/** Catálogo de estados de localidad cargado desde /edan/localidades-estado. */
const localidadEstados = ref<any[]>([])
const confirm = ref<{ open: boolean; titulo: string; mensaje: string; id: number | null }>({ open: false, titulo: '', mensaje: '', id: null })
const deleting = ref(false)
const toast = ref<{ visible: boolean; message: string; error?: boolean }>({ visible: false, message: '' })
let toastTimer: ReturnType<typeof setTimeout> | null = null

/* ══════════════ ESTADOS (espejo UgrLocalidadEstado) ══════════════ */

interface EstadoInfo {
  key: 'borrador' | 'enviadoUgr' | 'enRevisionUgr' | 'aprobadoUgr' | 'rechazadoUgr' | 'aprobadoAjuste'
  label: string
  color: string
}

/* Colores apagados, tono profesional */
const ESTADOS: Record<number, EstadoInfo> = {
  1: { key: 'borrador', label: 'Borrador', color: '#B45309' },
  2: { key: 'enviadoUgr', label: 'Enviado UGR', color: '#475569' },
  6: { key: 'enRevisionUgr', label: 'En revisión UGR', color: '#D97706' },
  3: { key: 'aprobadoUgr', label: 'Aprobado UGR', color: '#047857' },
  4: { key: 'rechazadoUgr', label: 'Rechazado UGR', color: '#B91C1C' },
  5: { key: 'aprobadoAjuste', label: 'Aprobado con ajuste', color: '#047857' }
}

function estadoNum(r: any): number {
  let id = r.idEdanLocalidadEstado ?? r.id_estado ?? r.estado?.id_estado
  if (id == null) {
    const n = String(r.estado?.nombre || r.estadoLocalidad || '').toLowerCase()
    if (n.includes('borrador')) id = 1
    else if (n.includes('revisi')) id = 6
    else if (n.includes('rechazado')) id = 4
    else if (n.includes('aprobado')) id = 3
    else if (n.includes('enviado')) id = 2
    else id = 1
  }
  return Number(id) || 1
}

function estadoInfo(r: any): EstadoInfo {
  return ESTADOS[estadoNum(r)] || ESTADOS[1]
}

/* ══════════════ LISTA FILTRADA ══════════════ */

function matchFechas(r: any): boolean {
  if (!filtroDesde.value && !filtroHasta.value) return true
  const fe = r.fechaEvento ? new Date(r.fechaEvento).getTime() : 0
  if (!fe) return false
  if (filtroDesde.value && fe < new Date(`${filtroDesde.value}T00:00:00`).getTime()) return false
  if (filtroHasta.value && fe > new Date(`${filtroHasta.value}T23:59:59`).getTime()) return false
  return true
}

const filtered = computed(() => {
  let list = reportes.reportes.filter((r: any) => !r.pendienteEliminacion && matchFechas(r))
  if (typeof filtro.value === 'number') {
    list = list.filter((r: any) => estadoNum(r) === filtro.value)
  }
  const q = searchInput.value.trim().toLowerCase()
  if (q) {
    list = list.filter((r: any) =>
      String(r.comunidad || r.nombre || '').toLowerCase().includes(q) ||
      tipoLocalidadNombre(r).toLowerCase().includes(q)
    )
  }
  return [...list].sort((a: any, b: any) =>
    String(b.fechaModificacion || b.fechaLlenado || '').localeCompare(String(a.fechaModificacion || a.fechaLlenado || ''))
  )
})

const stats = computed(() => {
  const base = reportes.reportes.filter((r: any) => !r.pendienteEliminacion && matchFechas(r))
  const contadores = new Map<number, number>()
  for (const r of base) {
    const id = estadoNum(r)
    contadores.set(id, (contadores.get(id) ?? 0) + 1)
  }
  const items: Array<{ key: string | number; label: string; count: number }> = []
  const catalogo = [...localidadEstados.value].sort((a, b) => Number(a?.orden ?? 0) - Number(b?.orden ?? 0))
  if (catalogo.length) {
    for (const est of catalogo) {
      const id = Number(est?.idEdanLocalidadEstado ?? est?.id_edan_localidad_estado ?? est?.id ?? 0)
      if (!id) continue
      items.push({
        key: id,
        label: String(est?.nombre ?? ESTADOS[id]?.label ?? `Estado ${id}`),
        count: contadores.get(id) ?? 0
      })
    }
  } else {
    for (const [id, e] of Object.entries(ESTADOS).sort((a, b) => Number(a[0]) - Number(b[0]))) {
      const nid = Number(id)
      items.push({ key: nid, label: e.label, count: contadores.get(nid) ?? 0 })
    }
  }
  items.unshift({ key: 'todos', label: 'Todas', count: base.length })
  return items
})

/* ══════════════ HELPERS DE TARJETA ══════════════ */

function tipoLocalidadNombre(r: any): string {
  const t = r.tipoLocalidad ?? r.tipo_localidad
  if (t && typeof t === 'object') return String(t.nombre ?? t.tipo_localidad_nombre ?? '')
  return String(t || '')
}

function tituloLocalidad(r: any): string {
  const nombre = r.comunidad || r.nombre || 'Sin nombre'
  const tipo = tipoLocalidadNombre(r)
  return tipo ? `${tipo}: ${nombre}` : nombre
}

function reporterName(r: any): string {
  return r.usuario?.nombre || r.usuarioName || r.nombreReportero || 'Sin reportante'
}

function tipoEvento(r: any): string {
  return r.tipoEventoNombre || r.tipoEvento?.nombre || 'Sin evento'
}

function badgeStyle(r: any) {
  const c = estadoInfo(r).color
  return { color: c, background: `${c}0d`, borderColor: `${c}30` }
}

function esBorrador(r: any): boolean {
  return estadoInfo(r).key === 'borrador'
}

const SECCION_LABELS: Array<[string, string]> = [
  ['impPoblacion', 'Población'],
  ['impSalud', 'Salud'],
  ['impInfraestructura', 'Infraestructura'],
  ['impServicios', 'Servicios'],
  ['impEducacion', 'Educación'],
  ['impVivienda', 'Vivienda'],
  ['impAgropecuario', 'Agropecuario'],
  ['impProteccion', 'Protección'],
  ['impNecesidades', 'Necesidades']
]

function seccionesActivas(r: any): string[] {
  return SECCION_LABELS.filter(([flag]) => r[flag]).map(([, label]) => label)
}

/* ══════════════ ACCIONES ══════════════ */

function goDetail(r: any) {
  router.push(`/sinagersat/edanlocal/${r.id_reporte}`)
}

function editLocalidad(reporte: ReporteResumen) {
  sessionStorage.setItem('localidad_edit', JSON.stringify(reporte))
  router.push({ name: 'edanlocal-nuevo', query: { editar: String(reporte.id_reporte) } })
}

function pedirEliminar(r: any) {
  confirm.value = {
    open: true,
    titulo: 'Eliminar localidad',
    mensaje: '¿Está seguro de eliminar esta localidad?\n\nEsta acción no se puede deshacer.',
    id: r.id_reporte
  }
}

async function confirmarEliminar() {
  if (confirm.value.id == null) return
  deleting.value = true
  const ok = await reportes.deleteLocalidad(confirm.value.id)
  deleting.value = false
  confirm.value.open = false
  if (ok) {
    toastShow('Localidad eliminada')
  } else {
    toastShow(reportes.error || 'Error al eliminar la localidad', true)
  }
}

function toastShow(message: string, error?: boolean) {
  if (toastTimer) clearTimeout(toastTimer)
  toast.value = { visible: true, message, error }
  toastTimer = setTimeout(() => {
    toast.value.visible = false
  }, 3000)
}

function formatDate(d: string) {
  if (!d) return 'Sin fecha'
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

/* ══════════════ FILTROS GEOGRAFÍA / TIPO EVENTO (vía API) ══════════════ */

let debounceFiltros: ReturnType<typeof setTimeout> | null = null

function paramsFiltros(): Record<string, any> {
  const p: Record<string, any> = {}
  if (alcanceGeo.value === 'nacional') {
    if (filtroDepto.value != null) p.id_departamento = filtroDepto.value
    if (filtroProv.value != null) p.id_provincia = filtroProv.value
    if (filtroMun.value != null) p.id_municipio = filtroMun.value
  } else if (alcanceGeo.value === 'departamento') {
    p.id_departamento = auth.idDepartamento
    if (filtroProv.value != null) p.id_provincia = filtroProv.value
    if (filtroMun.value != null) p.id_municipio = filtroMun.value
  }
  if (filtroTipoEvento.value != null) p.id_tipo_evento = filtroTipoEvento.value
  return p
}

function aplicarFiltros() {
  if (debounceFiltros) clearTimeout(debounceFiltros)
  debounceFiltros = setTimeout(() => {
    reportes.loadLocalidadesFiltradas(paramsFiltros())
  }, 350)
}

async function onDeptoChange() {
  filtroProv.value = null
  filtroMun.value = null
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
  aplicarFiltros()
}

async function onProvChange() {
  filtroMun.value = null
  if (filtroProv.value && filtroDepto.value) await catalogos.fetchMunicipios(filtroProv.value, filtroDepto.value)
  aplicarFiltros()
}

function onMunChange() {
  aplicarFiltros()
}

function onTipoEventoChange() {
  aplicarFiltros()
}

function clearFiltros() {
  // El departamento del rol 9 es su alcance fijo: "Limpiar" no puede borrarlo.
  filtroDepto.value = alcanceGeo.value === 'departamento' ? auth.idDepartamento : null
  filtroProv.value = null
  filtroMun.value = null
  filtroTipoEvento.value = null
  filtroDesde.value = ''
  filtroHasta.value = ''
  aplicarFiltros()
}

onMounted(async () => {
  if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
  if (!catalogos.tiposEvento.length) await catalogos.fetchCatalogs()
  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
    filtroDepto.value = auth.idDepartamento
    await catalogos.fetchProvincias(auth.idDepartamento)
  }
  reportes.loadLocalidadesFiltradas(paramsFiltros())
  edanV2Service.getLocalidadesEstados()
    .then((d) => { localidadEstados.value = d || [] })
    .catch(() => { localidadEstados.value = [] })
})
</script>

<style scoped>
.historial-page { max-width: 1400px; margin: 0 auto; }

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}
.page-title { font-size: 22px; font-weight: 800; color: var(--gray-800); margin: 0 0 2px; }
.page-subtitle { font-size: 12.5px; color: var(--gray-500); margin: 0; }
.btn-head { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }

/* ═══════ FILTROS ═══════ */

.filtros-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius);
  padding: 4px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}

.filtro-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: none;
  border-radius: calc(var(--radius) - 3px);
  background: transparent;
  color: var(--gray-500);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition);
  white-space: nowrap;
}

.filtro-item:hover { color: var(--gray-700); background: var(--gray-50); }

.filtro-item.active {
  background: var(--gray-800);
  color: #fff;
}

.filtro-count {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 10px;
  background: var(--gray-200);
  color: var(--gray-600);
}

.filtro-item.active .filtro-count { background: rgba(255, 255, 255, 0.18); color: #fff; }

/* ═══════ FILTROS CARD (GEOGRAFÍA / TIPO / FECHAS) ═══════ */

.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 14px 20px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}

.filtros-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}

.filtro-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 150px;
  flex: 1;
}

.filtro-group label {
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-500);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.filtro-group .input {
  padding: 8px 12px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  font-size: 13px;
  background: var(--white);
  color: var(--gray-800);
  transition: border-color 0.2s;
}

.filtro-group .input:focus {
  border-color: var(--primary);
  outline: none;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.filtro-group .input:disabled {
  background: var(--gray-100);
  color: var(--gray-400);
  cursor: not-allowed;
}

.filtros-actions {
  display: flex;
  gap: 8px;
  align-items: flex-end;
  padding-bottom: 2px;
}

@media (max-width: 768px) {
  .filtros-row { flex-direction: column; }
  .filtro-group { min-width: 100%; }
}

/* ═══════ TOOLBAR ═══════ */

.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  max-width: 480px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  padding: 0 12px;
  transition: var(--transition);
}

.search-box:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-100);
}

.search-input {
  border: none;
  outline: none;
  padding: 9px 0;
  font-family: inherit;
  font-size: 13px;
  background: transparent;
  color: var(--gray-800);
  flex: 1;
}

.search-clear {
  border: none;
  background: transparent;
  color: var(--gray-400);
  cursor: pointer;
  padding: 3px;
  display: flex;
}
.search-clear:hover { color: var(--gray-600); }

.result-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-400);
}

/* ═══════ CARGA / VACÍO ═══════ */

.loading-area { display: flex; justify-content: center; padding: 70px; }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 70px 20px;
  background: var(--white);
  border: 1px dashed var(--gray-200);
  border-radius: var(--radius-lg);
}
.empty-state svg { opacity: 0.5; margin-bottom: 6px; }
.empty-title { font-size: 14px; font-weight: 700; color: var(--gray-500); margin: 0; }
.empty-text { font-size: 12.5px; color: var(--gray-400); margin: 0; }

/* ═══════ LISTA ═══════ */

.admin-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 12px;
}

.loc-card {
  display: flex;
  flex-direction: column;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  cursor: pointer;
  transition: var(--transition);
}

.loc-card:hover {
  border-color: var(--gray-200);
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}

.lc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 14px 14px 0;
}

.lc-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--gray-800);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 0;
}

.lc-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  white-space: nowrap;
  flex-shrink: 0;
}

.lc-dot { width: 6px; height: 6px; border-radius: 50%; }

.lc-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 14px 0;
}

.lc-info-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--gray-500);
}
.lc-info-row svg { color: var(--gray-400); flex-shrink: 0; }
.lc-info-row span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.lc-sections {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 10px 14px 0;
}

.lc-seccion {
  padding: 2px 8px;
  font-size: 10px;
  font-weight: 600;
  color: var(--gray-500);
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  border-radius: 5px;
  white-space: nowrap;
}

.lc-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px 12px;
  margin-top: auto;
}

.lc-actions { display: flex; gap: 6px; }

.lc-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 6px;
  border: 1px solid var(--gray-200);
  font-size: 11.5px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  transition: var(--transition);
}

.lc-btn-edit {
  color: var(--gray-700);
  background: var(--white);
}
.lc-btn-edit:hover { background: var(--gray-50); color: var(--primary); }

.lc-btn-del {
  color: #B91C1C;
  background: var(--white);
  border-color: #E8D0D0;
}
.lc-btn-del:hover { background: #FBF4F4; }

.lc-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 700;
  color: var(--primary);
}
.lc-link svg { transition: transform 0.15s ease; }
.loc-card:hover .lc-link svg { transform: translateX(2px); }

/* ═══════ MODAL ═══════ */

.modal-overlay {
  position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5);
  display: flex; align-items: center; justify-content: center;
  z-index: 1100; padding: 16px;
}
.modal-card {
  width: 100%; max-width: 420px;
  background: var(--white); border-radius: var(--radius-lg);
  padding: 24px; box-shadow: var(--shadow-xl);
}
.modal-title { font-size: 16px; font-weight: 800; color: var(--gray-800); margin-bottom: 8px; }
.modal-mensaje { font-size: 13px; color: var(--gray-500); line-height: 1.5; margin-bottom: 20px; white-space: pre-line; }
.modal-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; }
.modal-actions .btn { padding: 8px 14px; font-size: 13px; }

/* ═══════ TOAST ═══════ */

.toast {
  position: fixed; bottom: 24px; right: 24px; z-index: 1200;
  padding: 12px 20px; border-radius: var(--radius);
  background: var(--gray-800); color: #fff;
  font-size: 13px; font-weight: 600; box-shadow: var(--shadow-lg);
}
.toast.is-error { background: var(--danger); }
.toast-fade-enter-active, .toast-fade-leave-active { transition: all 0.25s ease; }
.toast-fade-enter-from { opacity: 0; transform: translateY(12px); }
.toast-fade-leave-to { opacity: 0; transform: translateY(12px); }

.btn-no-permiso {
  opacity: 0.55;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .page-head { flex-direction: column; align-items: flex-start; }
  .filtros-bar { width: 100%; }
  .admin-list { grid-template-columns: 1fr; }
  .lc-footer { flex-direction: column; align-items: stretch; }
  .lc-actions { justify-content: flex-end; }
}
</style>