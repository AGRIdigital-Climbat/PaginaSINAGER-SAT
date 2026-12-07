<template>
  <div class="galeria edan-theme">
    <div class="galeria-header">
      <div>
        <h1>Galería de evidencias</h1>
        <p>Fotografías de los reportes EDAN cargados en el panel</p>
      </div>
    </div>

    <!-- ═══════ FILTROS GEOGRAFÍA / TIPO EVENTO / FECHAS ═══════ -->
    <div class="filtros-card" v-if="!cargando">
      <div class="filtros-row">
        <div class="filtro-group filtro-buscador">
          <label>Búsqueda rápida</label>
          <div class="fb-wrap">
            <input v-model="qRapida" type="text" class="input" placeholder="Dpto, provincia, municipio, evento…" autocomplete="off"
              @focus="qAbierto = true; cargarGeo()" @blur="qAbierto = false" @input="qAbierto = true; qActIdx = -1" @keydown="tecladoRapido" />
            <ul v-if="qAbierto && sugerencias.length" class="fb-sug">
              <li v-for="(s, i) in sugerencias" :key="s.cat + '|' + s.val" :class="{ 'fb-act': i === qActIdx }" @mousedown.prevent="elegirSugg(s)" @mouseenter="qActIdx = i">
                <span class="fb-cat" :data-cat="s.cat.toLowerCase()">{{ s.cat }}</span>
                <span class="fb-txt"><template v-for="(p, pi) in partesRapida(s.val)" :key="pi"><b v-if="pi === 1" class="fb-hit">{{ p }}</b><template v-else>{{ p }}</template></template><i v-if="s.sub" class="fb-sub">{{ s.sub }}</i></span>
              </li>
            </ul>
          </div>
        </div>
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
          <select v-model="filtroTipoEvento" class="input">
            <option :value="null">Todos</option>
            <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">{{ t.nombre }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Desde (carga)</label>
          <input type="date" v-model="filtroDesde" @change="onFechasChange" class="input" />
        </div>
        <div class="filtro-group">
          <label>Hasta (carga)</label>
          <input type="date" v-model="filtroHasta" @change="onFechasChange" class="input" />
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="clearFiltros" title="Limpiar filtros">Limpiar</button>
        </div>
      </div>
    </div>

    <div class="galeria-toolbar" v-if="!cargando">
      <div class="galeria-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="text" v-model="busqueda" class="input" placeholder="Buscar localidad, municipio o detalle..." />
      </div>
      <select v-model="pillSeleccionada" class="galeria-select">
        <option value="">Todas las secciones</option>
        <option v-for="p in SECCIONES_IMPACTO" :key="p.id" :value="p.id">{{ p.label }}</option>
      </select>
      <select v-model.number="pageSize" @change="onPageSizeChange" class="galeria-select galeria-select-sm" title="Fotos por página">
        <option :value="24">24 por página</option>
        <option :value="48">48 por página</option>
      </select>
      <span class="galeria-contador">
        <b>{{ filasFiltradas.length }}</b> fotos<template v-if="totalServer !== null && filasFiltradas.length < totalServer"> (cargadas {{ fotosServer.length }}/{{ totalServer }})</template> · <b>{{ localidadesCount }}</b> localidades
      </span>
    </div>

    <div class="galeria-loading" v-if="cargando">
      <div class="loading-spinner"></div>
      <span>Cargando evidencias…</span>
    </div>

    <div class="galeria-vacio" v-else-if="hayError">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p>{{ mensajeError }}</p>
      <button type="button" class="btn btn-primary btn-sm" @click="reintentar">Reintentar</button>
    </div>

    <div class="galeria-vacio" v-else-if="!filasFiltradas.length">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      <p>{{ vacioTexto }}</p>
    </div>

    <template v-else>
      <div class="galeria-locales">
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
              :key="f.uuid"
              class="g-thumb"
              :title="`${f.pillLabel} · ${f.seccionLabel}${f.detalle ? ' · ' + f.detalle : ''}`"
              @click="abrir(f.idx)"
            >
              <img :src="srcDe(f)" :alt="`${f.localidad} ${f.seccionLabel}`" loading="lazy" @error="(e: any) => onImgError(e)" />
              <span class="g-thumb-tag">{{ f.pillLabel }}</span>
              <span class="g-thumb-badge">{{ f.localIdx }}/{{ p.fotos.length }}</span>
            </button>
          </div>
        </div>
      </div>

      <div class="galeria-more" v-if="hayMas">
        <button type="button" class="btn btn-ghost" :disabled="cargandoMas" @click="cargarPagina()">
          <span v-if="cargandoMas" class="loading-spinner loading-spinner-sm"></span>
          {{ cargandoMas ? 'Cargando…' : `Cargar más (quedan ${fotosRestantes})` }}
        </button>
      </div>
    </template>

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
            :src="srcDe(activaFotos)"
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
            <span>{{ activaIdx + 1 }} / {{ filasFiltradas.length }} — {{ activaFotos.localidad }} · {{ activaFotos.detalle || activaFotos.seccionLabel }}</span>
            <span v-if="activaFotos.lat && activaFotos.lon" class="lb-coords">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              {{ activaFotos.lat.toFixed(5) }}, {{ activaFotos.lon.toFixed(5) }}
            </span>
          </div>
          <div class="lb-bottom-actions">
            <button type="button" class="lb-mapa" @click="verReporte(activaFotos)" title="Ver reporte en el historial">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              Ver reporte
            </button>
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
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { SECCIONES_IMPACTO } from '../stores/dashboardEdan'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { alcanceResumen } from '../utils/scope'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'
import { dashboardEdanService } from '../api/dashboardEdan'
import { parseFechaLocal } from '../utils/fechas'
import { listarFotos, urlDescargaFoto, descargarFotoBlob, limpiarFotoCache } from '../api/fotosEdan'

/* ═══════════════════════════════════════════════════════════════════
   Fuente: GET /edan/fotografias (v2). El backend NO escopea por rol
   (solo token): el cliente manda el alcance + una defensa fail-closed
   por localidades permitidas (catálogo /edan/formularios, server-
   scoped). Sin fallback v1.
   ═══════════════════════════════════════════════════════════════════ */

const router = useRouter()
const auth = useAuthStore()
const catalogos = useCatalogosStore()

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

/* ── Mapeo tipo_entidad (tabla canónica) → píldora/sección ── */

function snakeKey(k: string): string {
  return k.replace(/[A-Z]/g, c => '_' + c.toLowerCase())
}

/** Tablas cuyo nombre difiere del snake del key del granule. */
const ALIAS_TIPO_ENTIDAD: Record<string, string> = {
  salud_establecimientos: 'establecimientos_salud',
  primera_respuesta: 'necesidad_primera_respuesta',
  proteccion_por_grupo_vulnerable: 'proteccion',
  necesidades_humanitarias: 'necesidad_humanitaria',
  vivienda: 'danos_vivienda'
}

interface InfoTipo { pillId: string; pillLabel: string; seccionLabel: string }

const infoPorTipo = new Map<string, InfoTipo>()
SECCIONES_IMPACTO.forEach(p => p.secciones.forEach(g => {
  infoPorTipo.set(snakeKey(g.key), { pillId: p.id, pillLabel: p.label, seccionLabel: g.label })
}))

function infoDeTipo(tipoEntidad: string): InfoTipo {
  const key = ALIAS_TIPO_ENTIDAD[tipoEntidad] ?? tipoEntidad
  return infoPorTipo.get(key) ?? { pillId: '', pillLabel: tipoEntidad || '—', seccionLabel: tipoEntidad || '—' }
}

/* ── Estado ── */

const docsCatalogo = ref<any[]>([])
const catalogoListo = ref(false)
const catalogoError = ref(false)

const fotosServer = ref<any[]>([])
const totalServer = ref<number | null>(null)
const pageSize = ref(24)
const cargandoFotos = ref(false)
const cargandoMas = ref(false)
const fotosError = ref(false)

const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroTipoEvento = ref<number | null>(null)

function hoyISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const filtroDesde = ref<string>(`${new Date().getFullYear()}-01-01`)
const filtroHasta = ref<string>(hoyISO())

const busqueda = ref('')
const pillSeleccionada = ref('')
const activa = ref<number | null>(null)
const zoom = ref(1)
const panX = ref(0)
const panY = ref(0)
const isPanning = ref(false)

let lastX = 0
let lastY = 0

const blobUrls = ref<Record<string, string>>({})

/* ── Alcance por rol (params server) ── */

/**
 * `GET /edan/fotografias` acepta `id_municipio` e `id_usuario` pero NO
 * `id_departamento`: los roles 5/9 se resuelven con la defensa client-side
 * (catálogo de localidades server-scopado a su departamento).
 */
function alcanceFotosParams(): Record<string, any> {
  const rol = Number(auth.idRol)
  if (rol === 7) return auth.userId ? { id_usuario: auth.userId } : {}
  if (rol === 6 || rol === 8) return auth.idMunicipio ? { id_municipio: auth.idMunicipio } : {}
  return {}
}

function paramsFechas(): Record<string, any> {
  const p: Record<string, any> = {}
  if (filtroDesde.value) p.fecha_creacion_desde = filtroDesde.value
  if (filtroHasta.value) p.fecha_creacion_hasta = filtroHasta.value
  return p
}

/* ── Defensa fail-closed: localidades permitidas ── */

const esNacional = computed(() => alcanceGeo.value === 'nacional')

const idsPermitidos = computed<Set<string> | null>(() => {
  if (esNacional.value) return null
  const rol = Number(auth.idRol)
  const set = new Set<string>()
  docsCatalogo.value.forEach((doc: any) => {
    if (rol === 7) {
      const dueno = Number(doc?.idUsuario ?? doc?.usuario?.idUsuario ?? NaN)
      if (dueno !== Number(auth.userId)) return
    }
    const id = String(doc?.idEdanLocalidad ?? '')
    if (id) set.add(id)
  })
  return set
})

/* ── Índice: uuid_registro → { doc, it } (detalle + coordenadas) ── */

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

const docsPorId = computed(() => {
  const m = new Map<string, any>()
  docsCatalogo.value.forEach((d: any) => {
    const id = String(d?.idEdanLocalidad ?? '')
    if (id) m.set(id, d)
  })
  return m
})

const indiceItems = computed(() => {
  const m = new Map<string, any>()
  docsCatalogo.value.forEach((doc: any) => {
    SECCIONES_IMPACTO.forEach(p => p.secciones.forEach(g => {
      itemsDe(doc, g).forEach((it: any) => {
        const u = it?.uuidRegistro ?? it?.uuid_registro
        if (u) m.set(String(u), { doc, it, granule: g })
      })
    }))
  })
  return m
})

/* ── Modelo de fila ── */

interface FotoRow {
  uuid: string
  idLocalidad: string
  localidad: string
  municipio: string
  provincia: string
  departamento: string
  tipoEvento: string
  tipoEventoId: number | null
  deptoId: number | null
  provId: number | null
  munId: number | null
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

function nombreDe(o: any): string {
  return typeof o === 'object' && o ? (o.nombre ?? '') : ''
}

function numOrNull(v: any): number | null {
  const n = Number(v)
  return v == null || v === '' || Number.isNaN(n) ? null : n
}

const filasFiltradas = computed<FotoRow[]>(() => {
  const q = busqueda.value.trim().toLowerCase()
  const permitidos = idsPermitidos.value
  const out: FotoRow[] = []
  fotosServer.value.forEach((f: any) => {
    const idLoc = String(f?.idEdanLocalidad ?? '')
    if (permitidos && !permitidos.has(idLoc)) return
    const info = infoDeTipo(String(f?.tipoEntidad ?? ''))
    const doc = docsPorId.value.get(idLoc)
    if (filtroDepto.value != null && numOrNull(doc?.departamento?.id ?? doc?.municipio?.idDepartamento) !== filtroDepto.value) return
    if (filtroProv.value != null && numOrNull(doc?.provincia?.id ?? doc?.provincia?.idProvincia) !== filtroProv.value) return
    if (filtroMun.value != null && numOrNull(doc?.municipio?.id ?? doc?.municipio?.idMunicipio) !== filtroMun.value) return
    if (filtroTipoEvento.value != null && numOrNull(doc?.tipoEvento?.id ?? doc?.tipoEvento?.idTipoEvento) !== filtroTipoEvento.value) return
    if (pillSeleccionada.value && info.pillId !== pillSeleccionada.value) return
    const join = indiceItems.value.get(String(f?.uuidRegistro ?? ''))
    const detalle = join ? detalleDe(join.it, join.granule.detalleField) : ''
    if (q) {
      const nombre = String(doc?.localidad ?? '').toLowerCase()
      const mun = nombreDe(doc?.municipio).toLowerCase()
      if (!nombre.includes(q) && !mun.includes(q) && !detalle.toLowerCase().includes(q)) return
    }
    const lat = join ? Number(join.it?.coordenadaLat || 0) : 0
    const lon = join ? Number(join.it?.coordenadaLon || 0) : 0
    out.push({
      uuid: String(f?.uuidFotografia ?? ''),
      idLocalidad: idLoc,
      localidad: String(doc?.localidad ?? (idLoc ? `Localidad #${idLoc}` : '—')),
      municipio: nombreDe(doc?.municipio),
      provincia: nombreDe(doc?.provincia),
      departamento: nombreDe(doc?.departamento),
      tipoEvento: nombreDe(doc?.tipoEvento),
      tipoEventoId: numOrNull(doc?.tipoEvento?.id ?? doc?.tipoEvento?.idTipoEvento),
      deptoId: numOrNull(doc?.departamento?.id ?? doc?.municipio?.idDepartamento),
      provId: numOrNull(doc?.provincia?.id ?? doc?.provincia?.idProvincia),
      munId: numOrNull(doc?.municipio?.id ?? doc?.municipio?.idMunicipio),
      fecha: String(f?.fechaCreacion ?? ''),
      pillId: info.pillId,
      pillLabel: info.pillLabel,
      seccionLabel: info.seccionLabel,
      detalle,
      lat: Number.isFinite(lat) ? lat : 0,
      lon: Number.isFinite(lon) ? lon : 0,
      idx: 0,
      localIdx: 0
    })
  })
  return out.map((fr, i) => ({ ...fr, idx: i }))
})

const localidadesCount = computed(() => new Set(filasFiltradas.value.map(f => f.idLocalidad)).size)

interface PanelLocalidad {
  id: string
  localidad: string
  ubicacion: string
  tipoEvento: string
  fecha: string
  fotos: FotoRow[]
}

const paneles = computed<PanelLocalidad[]>(() => {
  const map = new Map<string, PanelLocalidad>()
  filasFiltradas.value.forEach(f => {
    let p = map.get(f.idLocalidad)
    if (!p) {
      p = {
        id: f.idLocalidad,
        localidad: f.localidad,
        ubicacion: [f.municipio, f.provincia, f.departamento].filter(Boolean).join(' · '),
        tipoEvento: f.tipoEvento,
        fecha: f.fecha,
        fotos: []
      }
      map.set(f.idLocalidad, p)
    }
    p.fotos.push(f)
  })
  const lista = [...map.values()]
  lista.forEach(p => p.fotos.forEach((f, i) => { f.localIdx = i + 1 }))
  return lista
})

/* ── Estados ── */

const cargando = computed(() => !catalogoListo.value || (cargandoFotos.value && !fotosServer.value.length))

const hayError = computed(() => catalogoError.value || fotosError.value)

const mensajeError = computed(() => {
  if (catalogoError.value) return 'Error cargando el catálogo de localidades.'
  return 'Error cargando las fotografías.'
})

const vacioTexto = computed(() => {
  if (!esNacional.value && !docsCatalogo.value.length) {
    return 'No hay localidades en su alcance.'
  }
  if (busqueda.value.trim() || pillSeleccionada.value || filtroTipoEvento.value != null || filtroDepto.value != null) {
    return 'Sin fotografías para los filtros actuales.'
  }
  return 'Sin fotografías para el rango de fechas seleccionado.'
})

const hayMas = computed(() => totalServer.value !== null && fotosServer.value.length < totalServer.value)
const fotosRestantes = computed(() => Math.max(0, (totalServer.value ?? 0) - fotosServer.value.length))

/* ── Carga ── */

async function cargarCatalogo() {
  catalogoError.value = false
  try {
    docsCatalogo.value = await dashboardEdanService.filtrarLocalidades({ ...alcanceResumen() })
  } catch {
    docsCatalogo.value = []
    catalogoError.value = true
  } finally {
    catalogoListo.value = true
  }
}

async function prefetchBlobs(items: any[]) {
  await Promise.allSettled(items.map(async (it: any) => {
    const uuid = String(it?.uuidFotografia ?? '')
    if (!uuid || blobUrls.value[uuid]) return
    const url = await descargarFotoBlob(urlDescargaFoto(it))
    if (url) blobUrls.value = { ...blobUrls.value, [uuid]: url }
  }))
}

async function cargarPagina() {
  if (cargandoMas.value || cargandoFotos.value) return
  if (fotosServer.value.length === 0) cargandoFotos.value = true
  else cargandoMas.value = true
  fotosError.value = false
  try {
    const params = { ...alcanceFotosParams(), ...paramsFechas() }
    const { items, total } = await listarFotos(params, fotosServer.value.length, pageSize.value)
    totalServer.value = total
    fotosServer.value = [...fotosServer.value, ...items]
    prefetchBlobs(items)
  } catch {
    fotosError.value = true
  } finally {
    cargandoFotos.value = false
    cargandoMas.value = false
  }
}

async function recargar() {
  fotosServer.value = []
  totalServer.value = null
  await cargarPagina()
}

function reintentar() {
  if (catalogoError.value) {
    catalogoListo.value = false
    cargarCatalogo().then(() => recargar())
  } else {
    recargar()
  }
}


/* B?squeda r?pida (sugerencias) */
const qRapida = ref('')
const qAbierto = ref(false)
const qActIdx = ref(-1)
const todosMun = ref<any[]>([])
let geoCargando = false
function norm(s: string): string { return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
async function cargarGeo() { if (todosMun.value.length || geoCargando) return; geoCargando = true; try { todosMun.value = await catalogosService.getTodosMunicipios() } catch {} finally { geoCargando = false } }
const todasProv = computed(() => { const m = new Map<number, any>(); for (const x of todosMun.value) { const p = x.provincia; if (p?.id) m.set(p.id, p) } return [...m.values()] })
interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }
const sugerencias = computed<Sugg[]>(() => {
  const n = norm(qRapida.value.trim()); if (n.length < 2) return []
  const out: Sugg[] = []; const esMunicipal = alcanceGeo.value === 'municipio'; const esDepto = alcanceGeo.value === 'departamento'
  if (!esMunicipal) {
    if (!isLockedGeo.value) for (const d of catalogos.departamentos) { if (norm(d.nombre).includes(n)) out.push({ cat: 'Departamento', val: String(d.nombre), sub: '', aplicar: () => aplicarDeptoRapido(d.id) }) }
    for (const m of todosMun.value) { if (esDepto && Number(m.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(m.nombre).includes(n)) out.push({ cat: 'Municipio', val: String(m.nombre), sub: [m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' ? '), aplicar: () => aplicarMunicipioRapido(m.id, m.id_provincia, m.id_departamento) }) }
    for (const p of todasProv.value) { if (esDepto && Number(p.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(p.nombre).includes(n)) out.push({ cat: 'Provincia', val: String(p.nombre), sub: p.departamento?.nombre ?? '', aplicar: () => aplicarProvinciaRapida(p.id, p.id_departamento) }) }
  }
  for (const e of catalogos.tiposEvento) { if (norm(e.nombre).includes(n)) out.push({ cat: 'Evento', val: String(e.nombre), sub: '', aplicar: () => aplicarEventoRapido((e as any).id_tipo_evento ?? (e as any).id, e.nombre) }) }
  const peso = (c: string) => ({ Departamento: 0, Municipio: 1, Provincia: 2, Evento: 3 } as Record<string, number>)[c] ?? 5
  out.sort((a, b) => (peso(a.cat) - peso(b.cat)) || a.val.localeCompare(b.val, 'es', { sensitivity: 'base' })); return out.slice(0, 12)
})
async function aplicarDeptoRapido(id: number) { if (isLockedGeo.value) return; filtroDepto.value = id; await onDeptoChange() }
async function aplicarProvinciaRapida(idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = null
}
async function aplicarMunicipioRapido(id: number, idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = id
}
function aplicarEventoRapido(id: number, nombre: string) { filtroTipoEvento.value = id; qRapida.value = nombre }
function elegirSugg(s: Sugg) { qAbierto.value = false; qActIdx.value = -1; if (s.cat !== 'Evento') qRapida.value = s.val; s.aplicar() }
function tecladoRapido(ev: KeyboardEvent) { if (ev.key === 'Escape') { qAbierto.value = false; return } if (!qAbierto.value || !sugerencias.value.length) return; if (ev.key === 'ArrowDown') { ev.preventDefault(); qActIdx.value = Math.min(qActIdx.value + 1, sugerencias.value.length - 1) } else if (ev.key === 'ArrowUp') { ev.preventDefault(); qActIdx.value = Math.max(qActIdx.value - 1, 0) } else if (ev.key === 'Enter') { ev.preventDefault(); elegirSugg(sugerencias.value[Math.max(0, qActIdx.value)]) } }
function partesRapida(val: string): [string, string, string] { const n = norm(qRapida.value.trim()); const i = n ? norm(val).indexOf(n) : -1; if (i < 0) return [val, '', '']; return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)] }
/* ── Filtros UI ── */

let debounceFechas: ReturnType<typeof setTimeout> | null = null

function onFechasChange() {
  if (debounceFechas) clearTimeout(debounceFechas)
  debounceFechas = setTimeout(() => { recargar() }, 350)
}

async function onDeptoChange() {
  filtroProv.value = null
  filtroMun.value = null
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
}

async function onProvChange() {
  filtroMun.value = null
  if (filtroProv.value && filtroDepto.value) await catalogos.fetchMunicipios(filtroProv.value, filtroDepto.value)
}

function onMunChange() { /* client-side vía filasFiltradas */ }

function onPageSizeChange() {
  recargar()
}

function clearFiltros() {
  filtroDepto.value = null
  filtroProv.value = null
  filtroMun.value = null
  filtroTipoEvento.value = null
  filtroDesde.value = `${new Date().getFullYear()}-01-01`
  filtroHasta.value = hoyISO()
  busqueda.value = ''
  pillSeleccionada.value = ''
  qRapida.value = ''
  qAbierto.value = false
  recargar()
}

/* ── Blobs / imágenes ── */

const IMG_FALLBACK = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 1 1%22><rect fill=%22%23332f3d%22 width=%221%22 height=%221%22/></svg>'

function onImgError(e: any) {
  e.target.src = IMG_FALLBACK
}

function srcDe(f: { uuid: string }): string {
  return blobUrls.value[f.uuid] || IMG_FALLBACK
}

function fechaCorta(iso?: string): string {
  if (!iso) return '-'
  const d = parseFechaLocal(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

/* ── Lightbox ── */

const activaFotos = computed(() => (activa.value === null ? null : filasFiltradas.value[activa.value] ?? null))
const activaIdx = computed(() => activa.value ?? -1)

watch(activa, () => { zoom.value = 1; panX.value = 0; panY.value = 0 })
watch(filasFiltradas, () => {
  if (activa.value !== null && activa.value >= filasFiltradas.value.length) {
    activa.value = filasFiltradas.value.length ? filasFiltradas.value.length - 1 : null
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
  if (activa.value === null || !filasFiltradas.value.length) return
  activa.value = (activa.value - 1 + filasFiltradas.value.length) % filasFiltradas.value.length
}
function next() {
  if (activa.value === null || !filasFiltradas.value.length) return
  activa.value = (activa.value + 1) % filasFiltradas.value.length
}

function verReporte(f: FotoRow) {
  if (!f?.idLocalidad) return
  router.push({ name: 'edanlocal-historial', query: { id_edan_localidad: f.idLocalidad } })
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
  if (!catalogos.departamentos.length) catalogos.fetchDepartamentos()
  if (!catalogos.tiposEvento.length) catalogos.fetchCatalogs()
  cargarCatalogo().then(() => recargar())
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  limpiarFotoCache()
  blobUrls.value = {}
})
</script>

<style scoped>
.galeria {
  display: flex;
  flex-direction: column;
  width: 100%;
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


/* B?squeda r?pida */
.filtro-buscador { min-width: 240px; flex: 1.4; position: relative; }
.fb-wrap { position: relative; }
.fb-sug { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 40; background: #fff; border: 1px solid #d1d5db; border-radius: 8px; box-shadow: 0 8px 18px rgba(15,23,42,.12); max-height: 280px; overflow-y: auto; list-style: none; margin: 0; padding: 4px 0; }
.fb-sug li { display: flex; align-items: center; gap: 8px; padding: 8px 10px; cursor: pointer; font-size: 13px; }
.fb-sug li:hover, .fb-sug li.fb-act { background: #f0f9ff; }
.fb-cat { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .3px; padding: 2px 6px; border-radius: 4px; background: #e5e7eb; color: #374151; white-space: nowrap; flex-shrink: 0; }
.fb-cat[data-cat="departamento"] { background: #dbeafe; color: #1d4ed8; }
.fb-cat[data-cat="provincia"] { background: #ede9fe; color: #6d28d9; }
.fb-cat[data-cat="municipio"] { background: #dcfce7; color: #166534; }
.fb-cat[data-cat="evento"] { background: #ffedd5; color: #c2410c; }
.fb-txt { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fb-hit { color: #0f766e; }
.fb-sub { margin-left: 6px; color: #6b7280; font-style: normal; font-size: 11px; }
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
.galeria-select-sm { max-width: 150px; }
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
.galeria-more {
  display: flex;
  justify-content: center;
  padding: 20px 0 8px;
}
.galeria-more .btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 240px;
  justify-content: center;
}
.loading-spinner-sm {
  width: 14px;
  height: 14px;
  border-width: 2px;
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
  gap: 12px;
  flex-wrap: wrap;
}
.lb-bottom-left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}
.lb-bottom-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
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
  cursor: pointer;
}
.lb-mapa:hover { background: rgba(255, 255, 255, 0.2); }
</style>
