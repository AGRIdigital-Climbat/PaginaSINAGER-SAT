<template>
  <div class="galeria edan-theme">
    <div class="galeria-header">
      <div>
        <h1>Galería de evidencias</h1>
        <p>Fotografías de los reportes EDAN cargados en el panel</p>
      </div>
    </div>

    <!-- ═══════ FILTROS GEOGRAFÍA / TIPO EVENTO / FECHAS ═══════ -->
    <div class="filtros-card" v-if="!store.isLoadingSecciones">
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
        <div class="filtro-group" v-else>
          <label>{{ alcanceGeo === 'departamento' ? 'Departamento' : 'Municipio' }}</label>
          <input type="text" class="input" :value="alcanceGeo === 'departamento' ? (auth.departamentoNombre ?? '') : (auth.municipioNombre ?? '')" disabled />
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
          <input type="date" v-model="filtroDesde" @change="aplicarFiltros" class="input" />
        </div>
        <div class="filtro-group">
          <label>Hasta</label>
          <input type="date" v-model="filtroHasta" @change="aplicarFiltros" class="input" />
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="clearFiltros" title="Limpiar filtros">Limpiar</button>
        </div>
      </div>
    </div>

    <div class="galeria-toolbar" v-if="!store.isLoadingSecciones">
      <div class="galeria-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="text" v-model="busqueda" class="input" placeholder="Buscar localidad, municipio o detalle..." />
      </div>
      <select v-model="pillSeleccionada" class="galeria-select">
        <option value="">Todas las secciones</option>
        <option v-for="p in SECCIONES_IMPACTO" :key="p.id" :value="p.id">{{ p.label }}</option>
      </select>
      <span class="galeria-contador">
        <b>{{ fotosFiltradas.length }}</b> fotos · <b>{{ localidadesCount }}</b> localidades
      </span>
    </div>

    <div class="galeria-loading" v-if="store.isLoadingSecciones || fotosCargando">
      <div class="loading-spinner"></div>
      <span>{{ store.isLoadingSecciones ? 'Cargando evaluaciones...' : 'Descargando evidencias...' }}</span>
    </div>

    <div class="galeria-vacio" v-else-if="!fotosFiltradas.length">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      <p>{{ prefetchEnCurso ? 'Cargando...' : 'Sin fotografías para los filtros actuales.' }}</p>
    </div>

    <div class="galeria-locales" v-else>
      <div v-for="p in paneles" :key="p.id" class="g-panel">
        <div class="g-panel-head">
          <div class="g-panel-head-col">
            <div class="g-panel-title">{{ p.localidad }}</div>
            <div class="g-panel-sub">{{ p.tipoEvento }}<template v-if="p.fecha"> · {{ fechaCorta(p.fecha) }}</template></div>
            <div class="g-panel-loc" v-if="p.ubicacion">{{ p.ubicacion }}</div>
          </div>
          <span class="g-panel-fotos">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <b>{{ p.fotos.length }}</b> fotos
          </span>
        </div>
        <div class="g-thumbs">
          <button
            v-for="f in p.fotos"
            :key="f.id"
            class="g-thumb"
            :title="`${f.pillLabel} · ${f.seccionLabel}${f.detalle ? ' · ' + f.detalle : ''}`"
            @click="abrir(f.idx)"
          >
            <img :src="f.url" :alt="`${f.localidad} ${f.seccionLabel}`" loading="lazy" @error="(e: any) => onImgError(e)" />
            <span class="g-thumb-tag">{{ f.pillLabel }}</span>
            <span class="g-thumb-badge">{{ f.localIdx }}/{{ p.fotos.length }}</span>
          </button>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div
        v-if="activaFotos"
        class="lb-overlay"
        tabindex="0"
        @click.self="cerrar"
        @keydown.esc="cerrar"
        @keydown.left.prevent="prev()"
        @keydown.right.prevent="next()"
      >
        <div class="lb-top">
          <span class="lb-badge">{{ activaFotos.municipio || activaFotos.localidad }} · {{ activaFotos.pillLabel }} · {{ activaFotos.seccionLabel }} · {{ fechaCorta(activaFotos.fecha) }}</span>
          <button class="lb-close" @click="cerrar">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="lb-nav lb-prev" @click="prev()">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        </div>
        <div
          class="lb-stage"
          @wheel.prevent="onZoomWheel"
          @mousedown="onPanStart"
          @mousemove="onPanMove"
          @mouseup="onPanEnd"
          @mouseleave="onPanEnd"
          @touchstart.passive="onTouchStart"
          @touchmove.prevent="onTouchMove"
          @touchend="onTouchEnd"
          @dblclick.prevent="onDblClick"
        >
          <img
            :src="activaFotos.url"
            :alt="activaFotos.localidad"
            :style="{ transform: `translate(${panX}px, ${panY}px) scale(${zoom})`, transition: isPanning ? 'none' : 'transform 0.2s ease' }"
            draggable="false"
            @error="(e: any) => onImgError(e)"
          />
        </div>
        <div class="lb-nav lb-next" @click="next()">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="9 18 15 12 9 6"/></svg>
        </div>
        <div class="lb-bottom">
          <div class="lb-bottom-left">
            <span>{{ activaIdx + 1 }} / {{ fotosFiltradas.length }} — {{ activaFotos.localidad }} · {{ activaFotos.detalle || activaFotos.seccionLabel }}</span>
            <span v-if="activaFotos.lat && activaFotos.lon" class="lb-coords">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              {{ activaFotos.lat.toFixed(5) }}, {{ activaFotos.lon.toFixed(5) }}
            </span>
          </div>
          <a
            v-if="activaFotos.lat && activaFotos.lon"
            :href="`https://www.google.com/maps?q=${activaFotos.lat},${activaFotos.lon}`"
            target="_blank"
            rel="noopener"
            class="lb-mapa"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
            Ver en mapa
          </a>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useDashboardEdanStore, SECCIONES_IMPACTO } from '../stores/dashboardEdan'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'
import { fotoUrlV2 } from '../api/edanV2'
import { API_BASE_URL } from '../api/config'

interface FotoEntry {
  id: string
  url: string
  localidadId: string
  localidad: string
  municipio: string
  provincia: string
  departamento: string
  tipoEvento: string
  fecha: string
  pillId: string
  pillLabel: string
  seccionLabel: string
  detalle: string
  lat: number
  lon: number
  idx: number
  localIdx: number
}

interface PanelLocalidad {
  id: string
  localidad: string
  ubicacion: string
  tipoEvento: string
  fecha: string
  fotos: FotoEntry[]
}

const store = useDashboardEdanStore()
const auth = useAuthStore()
const catalogos = useCatalogosStore()

const alcanceGeo = computed(() => {
  const r = auth.idRol
  if (r === 1 || r === 2) return 'nacional'
  if (r === 6 || r === 7 || r === 8) return 'municipio'
  return 'departamento'
})
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

const filtroDepto = ref<number | null>(store.filters.id_departamento ?? null)
const filtroProv = ref<number | null>(store.filters.id_provincia ?? null)
const filtroMun = ref<number | null>(store.filters.id_municipio ?? null)
const filtroTipoEvento = ref<number | null>(store.filters.id_tipo_evento ?? null)
const filtroDesde = ref<string>(store.filters.fecha_evento_desde ?? '')
const filtroHasta = ref<string>(store.filters.fecha_evento_hasta ?? '')

let debounceFiltros: ReturnType<typeof setTimeout> | null = null

function aplicarFiltros() {
  if (debounceFiltros) clearTimeout(debounceFiltros)
  debounceFiltros = setTimeout(() => {
    store.filters = {
      ...store.filters,
      id_departamento: filtroDepto.value,
      id_provincia: filtroProv.value,
      id_municipio: filtroMun.value,
      id_tipo_evento: filtroTipoEvento.value,
      fecha_evento_desde: filtroDesde.value || null,
      fecha_evento_hasta: filtroHasta.value || null
    }
    store.fetchTabData()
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
  filtroDepto.value = null
  filtroProv.value = null
  filtroMun.value = null
  filtroTipoEvento.value = null
  filtroDesde.value = ''
  filtroHasta.value = ''
  aplicarFiltros()
}

const busqueda = ref('')
const pillSeleccionada = ref('')
const activa = ref<number | null>(null)
const zoom = ref(1)
const panX = ref(0)
const panY = ref(0)
const isPanning = ref(false)

const fotoCache = new Map<string, string>()
const fotoCacheReady = ref(0)
const fotosCargando = ref(false)
let prefetchEnCurso = false

let lastX = 0
let lastY = 0

function nombreDe(o: any): string {
  return typeof o === 'object' && o ? (o.nombre ?? '') : ''
}

function itemsDe(doc: any, g: any): any[] {
  const v = doc?.[g.key]
  if (Array.isArray(v)) return v
  if (v && typeof v === 'object') {
    if (g.flag && doc?.[g.flag]) return [v]
    const hasValue = Object.entries(v).some(([k, val]) =>
      val !== false && val !== null && val !== '' && val !== undefined && k !== 'id_seccion' && k !== 'fecha_modificacion'
    )
    return hasValue ? [v] : []
  }
  return []
}

function detalleDe(it: any, field?: string): string {
  if (!field) return ''
  const v = it?.[field]
  if (typeof v === 'object' && v) return v.nombre ?? v.descripcion ?? ''
  return String(v ?? '')
}

function fechaCorta(iso?: string): string {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

const IMG_FALLBACK = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 1 1%22><rect fill=%22%23332f3d%22 width=%221%22 height=%221%22/></svg>'

function onImgError(e: any) {
  e.target.src = IMG_FALLBACK
}

function srcDe(ruta: string): string {
  if (!ruta) return ''
  if (ruta.startsWith('http') || ruta.startsWith('data:')) return ruta
  return fotoCache.get(ruta) || ''
}

async function prefetchFotos() {
  if (prefetchEnCurso) return
  prefetchEnCurso = true
  fotosCargando.value = true
  const rutas = new Set<string>()
  store.docsFiltrados.forEach(doc => {
    SECCIONES_IMPACTO.forEach(pill =>
      pill.secciones.forEach(g =>
        itemsDe(doc, g).forEach(it => {
          if (it?.fotografia) rutas.add(it.fotografia)
          ;(Array.isArray(it?.fotos) ? it.fotos : []).forEach((r: string) => rutas.add(r))
        })
      )
    )
  })

  const token = localStorage.getItem('rea_token')
  const V1_FOTOS = `${API_BASE_URL}/upload/descargar`
  const fetchOne = async (ruta: string) => {
    if (fotoCache.has(ruta)) return
    try {
      if (ruta.startsWith('data:')) { fotoCache.set(ruta, ruta); return }
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {}
      if (ruta.startsWith('http')) {
        try {
          const resp = await fetch(ruta, { headers })
          if (resp.ok) { fotoCache.set(ruta, URL.createObjectURL(await resp.blob())); return }
        } catch { /* acceso directo */ }
        fotoCache.set(ruta, ruta)
        return
      }
      const urls = [fotoUrlV2(ruta), `${V1_FOTOS}/${encodeURIComponent(ruta)}`]
      for (const url of urls) {
        try {
          const resp = await fetch(url, { headers })
          if (!resp.ok) throw new Error(String(resp.status))
          fotoCache.set(ruta, URL.createObjectURL(await resp.blob()))
          return
        } catch { /* intentar siguiente */ }
      }
      fotoCache.set(ruta, '')
    } catch {
      fotoCache.set(ruta, '')
    }
  }

  await Promise.allSettled(Array.from(rutas).map(fetchOne))
  prefetchEnCurso = false
  fotosCargando.value = false
  fotoCacheReady.value++
}

const fotos = computed<FotoEntry[]>(() => {
  fotoCacheReady.value
  const out: FotoEntry[] = []
  const seen = new Set<string>()
  store.docsFiltrados.forEach(doc => {
    const localidadId = String(doc.idEdanLocalidad ?? doc.idLocalidad ?? doc.localidad ?? '')
    SECCIONES_IMPACTO.forEach(pill => {
      pill.secciones.forEach(g => {
        itemsDe(doc, g).forEach(it => {
          const coordLat = Number(it?.coordenadaLat || it?.coordenada_lat || 0)
          const coordLon = Number(it?.coordenadaLon || it?.coordenada_lon || 0)
          const push = (ruta: string) => {
            if (!ruta) return
            const k = `${localidadId}|${ruta}`
            if (seen.has(k)) return
            seen.add(k)
            out.push({
              id: k,
              url: srcDe(ruta),
              localidadId,
              localidad: doc.localidad ?? '',
              municipio: nombreDe(doc.municipio),
              provincia: nombreDe(doc.provincia),
              departamento: nombreDe(doc.departamento),
              tipoEvento: doc.tipoEvento?.nombre || '',
              fecha: doc.fechaEvento ?? '',
              pillId: pill.id,
              pillLabel: pill.label,
              seccionLabel: g.label,
              detalle: detalleDe(it, g.detalleField),
              lat: coordLat,
              lon: coordLon,
              idx: 0,
              localIdx: 0
            })
          }
          if (it?.fotografia) push(it.fotografia)
          ;(Array.isArray(it?.fotos) ? it.fotos : []).forEach(push)
        })
      })
    })
  })
  return out.filter(f => f.url).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || a.localidad.localeCompare(b.localidad))
})

const fotosFiltradas = computed<FotoEntry[]>(() => {
  const q = busqueda.value.trim().toLowerCase()
  return fotos.value
    .filter(f => {
      if (pillSeleccionada.value && f.pillId !== pillSeleccionada.value) return false
      if (!q) return true
      return f.localidad.toLowerCase().includes(q) ||
        f.municipio.toLowerCase().includes(q) ||
        f.detalle.toLowerCase().includes(q)
    })
    .map((f, i) => ({ ...f, idx: i }))
})

const localidadesCount = computed(() => new Set(fotosFiltradas.value.map(f => f.localidadId)).size)

const paneles = computed<PanelLocalidad[]>(() => {
  const map = new Map<string, PanelLocalidad>()
  fotosFiltradas.value.forEach(f => {
    let p = map.get(f.localidadId)
    if (!p) {
      p = {
        id: f.localidadId,
        localidad: f.localidad,
        ubicacion: [f.municipio, f.provincia, f.departamento].filter(Boolean).join(' · '),
        tipoEvento: f.tipoEvento,
        fecha: f.fecha,
        fotos: []
      }
      map.set(f.localidadId, p)
    }
    p.fotos.push(f)
  })
  const lista = [...map.values()].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || a.localidad.localeCompare(b.localidad))
  lista.forEach(p => p.fotos.forEach((f, i) => { f.localIdx = i + 1 }))
  return lista
})

const activaFotos = computed(() => (activa.value === null ? null : fotosFiltradas.value[activa.value] ?? null))
const activaIdx = computed(() => activa.value ?? -1)

watch(activa, () => { zoom.value = 1; panX.value = 0; panY.value = 0 })
watch(fotosFiltradas, () => {
  if (activa.value !== null && activa.value >= fotosFiltradas.value.length) {
    activa.value = fotosFiltradas.value.length ? fotosFiltradas.value.length - 1 : null
  }
})

function abrir(i: number) {
  activa.value = i
}
function cerrar() {
  activa.value = null
  zoom.value = 1
  panX.value = 0
  panY.value = 0
}
function prev() {
  if (activa.value === null || !fotosFiltradas.value.length) return
  activa.value = (activa.value - 1 + fotosFiltradas.value.length) % fotosFiltradas.value.length
}
function next() {
  if (activa.value === null || !fotosFiltradas.value.length) return
  activa.value = (activa.value + 1) % fotosFiltradas.value.length
}

function onZoomWheel(e: WheelEvent) {
  const delta = e.deltaY > 0 ? 0.9 : 1.1
  zoom.value = Math.min(4, Math.max(0.5, zoom.value * delta))
}
function onDblClick() {
  zoom.value = zoom.value === 1 ? 2.5 : 1
  if (zoom.value === 1) { panX.value = 0; panY.value = 0 }
}
function onPanStart(e: MouseEvent) {
  isPanning.value = true
  lastX = e.clientX
  lastY = e.clientY
}
function onPanMove(e: MouseEvent) {
  if (!isPanning.value) return
  panX.value += e.clientX - lastX
  panY.value += e.clientY - lastY
  lastX = e.clientX
  lastY = e.clientY
}
function onPanEnd() {
  isPanning.value = false
}
function onTouchStart(e: TouchEvent) {
  if (e.touches.length !== 1) return
  isPanning.value = true
  lastX = e.touches[0].clientX
  lastY = e.touches[0].clientY
}
function onTouchMove(e: TouchEvent) {
  if (!isPanning.value || e.touches.length !== 1) return
  panX.value += e.touches[0].clientX - lastX
  panY.value += e.touches[0].clientY - lastY
  lastX = e.touches[0].clientX
  lastY = e.touches[0].clientY
}
function onTouchEnd() {
  isPanning.value = false
}

function onKey(e: KeyboardEvent) {
  if (activa.value === null) return
  if (e.key === 'Escape') cerrar()
  if (e.key === 'ArrowLeft') prev()
  if (e.key === 'ArrowRight') next()
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  const cargarCatalogos = async () => {
    if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
    if (!catalogos.tiposEvento.length) await catalogos.fetchCatalogs()
  }
  cargarCatalogos()
  if (!store.localidadDocs.length) store.fetchSecciones()
  else prefetchFotos()
})

watch(() => store.docsFiltrados, () => prefetchFotos(), { deep: true })

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  fotoCache.forEach(url => { if (url.startsWith('blob:')) URL.revokeObjectURL(url) })
  fotoCache.clear()
})
</script>

<style scoped>
.galeria {
  max-width: 1400px;
  margin: 0 auto;
}
.galeria-header { margin-bottom: 20px; }
.galeria-header h1 {
  font-size: 24px;
  font-weight: 800;
  color: var(--gray-900);
  letter-spacing: -0.03em;
}
.galeria-header p { color: var(--gray-500); font-size: 14px; margin-top: 4px; }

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

.galeria-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}
.galeria-search {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 0 12px;
  flex: 1;
  max-width: 380px;
}
.galeria-search .input {
  border: none;
  outline: none;
  padding: 10px 0;
  background: transparent;
  font-size: 13px;
  flex: 1;
}
.galeria-select {
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  font-size: 13px;
  background: var(--bg-card);
  color: var(--gray-900);
  max-width: 280px;
}
.galeria-contador {
  font-size: 13px;
  color: var(--gray-500);
}
.galeria-contador b { color: var(--gray-900); }

.galeria-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 80px 0;
  color: var(--gray-500);
  font-size: 14px;
}
.galeria-vacio {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 80px 0;
  color: var(--gray-400);
  font-size: 14px;
}

.galeria-locales {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.g-panel {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 18px 20px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
}
.g-panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.g-panel-head-col { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.g-panel-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--gray-900);
}
.g-panel-sub {
  font-size: 12px;
  color: var(--gray-500);
}
.g-panel-loc {
  font-size: 12px;
  color: var(--primary);
  font-weight: 500;
}
.g-panel-fotos {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--gray-500);
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  border-radius: 999px;
  padding: 4px 12px;
  flex-shrink: 0;
}
.g-panel-fotos b { color: var(--gray-900); }

.g-thumbs {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 6px;
}
.g-thumb {
  position: relative;
  flex: 0 0 auto;
  width: 200px;
  height: 150px;
  border: none;
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: zoom-in;
  padding: 0;
  background: var(--gray-100);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.g-thumb:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.18);
}
.g-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.g-thumb-tag {
  position: absolute;
  left: 8px;
  bottom: 8px;
  background: rgba(15, 23, 42, 0.7);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  max-width: 65%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.g-thumb-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgba(15, 23, 42, 0.65);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
}

.lb-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(10, 12, 18, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  outline: none;
}
.lb-top {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  gap: 12px;
}
.lb-badge {
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  font-weight: 600;
}
.lb-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  cursor: pointer;
  transition: background 0.2s;
  flex-shrink: 0;
}
.lb-close:hover { background: rgba(255, 255, 255, 0.25); }
.lb-stage {
  max-width: 92vw;
  max-height: 84vh;
  overflow: hidden;
  cursor: grab;
  display: flex;
  align-items: center;
  justify-content: center;
}
.lb-stage:active { cursor: grabbing; }
.lb-stage img {
  display: block;
  max-width: 92vw;
  max-height: 84vh;
  user-select: none;
}
.lb-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 68px;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  cursor: pointer;
  border-radius: var(--radius-md);
  transition: background 0.2s;
}
.lb-nav:hover { background: rgba(255, 255, 255, 0.25); }
.lb-prev { left: 16px; }
.lb-next { right: 16px; }
.lb-bottom {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  color: rgba(255, 255, 255, 0.9);
  font-size: 13px;
  font-weight: 500;
}
.lb-bottom-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}
.lb-coords {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
}
.lb-mapa {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: rgba(255, 255, 255, 0.9);
  text-decoration: none;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.15);
  flex-shrink: 0;
  transition: background 0.2s;
}
.lb-mapa:hover { background: rgba(255, 255, 255, 0.2); }
</style>