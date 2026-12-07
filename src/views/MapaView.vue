<template>
  <div class="mapa-page rea-theme">
    <!-- ═══════ FILTROS GEOGRAFÍA / TIPO EVENTO / FECHAS ═══════ -->
    <div class="filtros-card filtros-card-mapa">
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
          <input type="date" v-model="filtroDesde" class="input" @change="onFechasChange" />
        </div>
        <div class="filtro-group">
          <label>Hasta</label>
          <input type="date" v-model="filtroHasta" class="input" @change="onFechasChange" />
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="clearFiltros" title="Limpiar filtros">Limpiar</button>
        </div>
      </div>
    </div>

    <!-- Carga incremental de localidades (páginas de 1000, server-side) -->
    <div v-if="reportes.totalMapa != null && reportes.totalMapa > 0" class="mapa-carga-bar">
      <span class="carga-info">
        Mostrando {{ reportes.mapaSkip }}<template v-if="reportes.totalMapa != null"> de {{ reportes.totalMapa }}</template> localidades
      </span>
      <button
        v-if="reportes.totalMapa != null && reportes.mapaSkip < reportes.totalMapa"
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="reportes.mapaCargandoMas"
        @click="cargarMasLocalidades"
      >
        <span v-if="reportes.mapaCargandoMas" class="loading-spinner" style="width:12px;height:12px"></span>
        {{ reportes.mapaCargandoMas ? 'Cargando…' : 'Cargar más' }}
      </button>
    </div>

    <div ref="mapaWrapper" class="mapa-wrapper">
      <!-- Botón pantalla completa sobre el mapa -->
      <button v-if="!fullScreen" class="btn-fullscreen-overlay" @click="toggleFullScreen" title="Pantalla completa">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/>
        </svg>
      </button>
      <button v-else class="btn-fullscreen-overlay" @click="toggleFullScreen" title="Salir pantalla completa">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M8 3v3a2 2 0 01-2 2H3m18 0h-3a2 2 0 01-2-2V3m0 18v-3a2 2 0 012-2h3M3 16h3a2 2 0 012 2v3"/>
        </svg>
      </button>
    
      <!-- Controles superiores -->
      <div class="map-top-controls">
        <div class="map-layer-selector">
          <button :class="['btn-map-layer', mapLayer === 'street' ? 'active' : '']" @click="setMapLayer('street')" title="Vista calle">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 6v8c0 1.1.9 2 2 2h18a2 2 0 002-2V6a2 2 0 00-2-2H3a2 2 0 00-2 2z"/><path d="M8 22V10"/><path d="M8 14l3.5-2 3.5 2"/><path d="M16 22V10"/><path d="M3 6l9-4 9 4"/><path d="M12 2v8"/></svg>
            <span>Calle</span>
          </button>
          <button :class="['btn-map-layer', mapLayer === 'satellite' ? 'active' : '']" @click="setMapLayer('satellite')" title="Vista satélite">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 7l4 4L9 19l-4-4z"/><path d="M7 7l10 10"/><circle cx="15" cy="5" r="3"/><path d="M22 2l-5 5"/><path d="M2 22l5-5"/></svg>
            <span>Satélite</span>
          </button>
        </div>
        <button class="btn-map-refresh" @click="updateMarkersOnly" title="Actualizar marcadores" :disabled="refreshing">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" :class="{ 'spin': refreshing }"><path d="M21 12a9 9 0 00-9-9 9.75 9.75 0 00-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 009 9 9.75 9.75 0 006.74-2.74L21 16"/><path d="M16 21h5v-5"/></svg>
        </button>
      </div>

      <!-- Leyenda -->
      <div class="map-legend">
        <button class="btn-map-legend" @click="legendOpen = !legendOpen">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" :style="{transform: legendOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s'}"><polyline points="6 9 12 15 18 9"/></svg>
          <span>Leyenda de secciones</span>
        </button>
        <div v-show="legendOpen" class="legend-content">
          <div v-for="item in leyendaItems" :key="item.label" class="legend-item">
            <div class="legend-icon" :style="{background: item.color}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path v-if="item.label === 'Salud'" d="M12 2v20M2 12h20"/>
                <path v-else-if="item.label === 'Vías y puentes'" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                <path v-else-if="item.label === 'Infraestructura pública'" d="M3 21h18M5 21V7l8-4 8 4v14M8 21V11l4-2 4 2v10"/>
                <path v-else-if="item.label === 'Educación'" d="M22 10v6M10 13a4 4 0 00-8 0v6h8M16 10h6v9h-6"/>
                <path v-else-if="item.label === 'Viviendas'" d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
                <path v-else-if="item.label === 'Agricultura'" d="M12 22c4.97 0 9-4.03 9-9-4.03 0-9 4.03-9 9-4.97 0-9-4.03-9-9 4.03 0 9-4.03 9-9z"/>
                <path v-else-if="item.label === 'Pecuario'" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path v-else d="M12 2L2 7l10 5 10-5-10-5z"/>
              </svg>
            </div>
            <span>{{ item.label }}</span>
          </div>
        </div>
      </div>

      <!-- Mapa - SIEMPRE renderizado -->
      <div ref="mapContainer" class="leaflet-map"></div>

      <!-- Estado vacío sobre el mapa: solo cuando YA se cargó (el reset limpia
           la lista mientras carga y antes parpadeaba un "Sin resultados" falso). -->
      <div v-if="mapReady && !mapLoading && !cargandoFiltros && !reportes.mapaCargandoMas && expedientesFiltrados.length === 0" class="empty-state-map">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
        <p class="empty-state-title">{{ hayFiltrosMapa ? 'Sin resultados' : 'Sin coordenadas' }}</p>
        <p class="empty-state-text">{{ hayFiltrosMapa ? 'No hay localidades con los filtros seleccionados' : 'No hay reportes con coordenadas GPS para mostrar' }}</p>
      </div>

      <!-- Galeria inferior: un naipe por localidad, clic = filtrar mapa -->
      <div v-if="localidadNaipes.length > 0" class="map-foto-strip">
        <div class="foto-strip-groups">
          <div
            v-for="g in localidadNaipes"
            :key="g.id"
            class="naipe-card"
            :class="{ active: focusedLocalidad === g.id, dimmed: focusedLocalidad && focusedLocalidad !== g.id }"
            @click="focusLocalidad(g.id)"
            :title="`${g.label} · ${g.count} foto(s)`"
          >
            <div class="naipe-deck">
              <template v-if="g.naipes.length">
                <div v-if="g.naipes[1]" class="naipe-photo n2"><img :src="g.naipes[1]" :alt="g.label" @error="(e: any) => e.target.style.display='none'" /></div>
                <div v-if="g.naipes[2]" class="naipe-photo n3"><img :src="g.naipes[2]" :alt="g.label" @error="(e: any) => e.target.style.display='none'" /></div>
                <div v-if="g.naipes[3]" class="naipe-photo n4"><img :src="g.naipes[3]" :alt="g.label" @error="(e: any) => e.target.style.display='none'" /></div>
                <div class="naipe-photo n1">
                  <img :src="g.naipes[0]" :alt="g.label" @error="(e: any) => e.target.style.display='none'" />
                </div>
              </template>
              <div v-else class="naipe-placeholder">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              </div>
              <div class="naipe-badge">{{ g.count }}</div>
              <div class="naipe-suit">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 21s-7-6.1-7-11a7 7 0 0114 0c0 4.9-7 11-7 11z"/></svg>
              </div>
            </div>
            <div class="naipe-name">{{ g.label }}</div>
          </div>
        </div>
      </div>

      <!-- Banner de enfoque: localidad filtrada -->
      <div v-if="focusedExpediente" class="map-focus-banner">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.1-7-11a7 7 0 0114 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="3" fill="white"/></svg>
        <span class="map-focus-name">{{ focusedExpediente.comunidad || focusedExpediente.localidad || 'Localidad' }}</span>
        <button class="map-focus-clear" @click="clearFocus">Ver todas</button>
      </div>

      <!-- Filtro por fecha -->
      <div v-if="fechasConReportes.length > 0" ref="dateFilterEl" class="map-date-filter">
        <button
          v-for="fecha in fechasConReportes"
          :key="fecha.key"
          :class="['btn-date-chip', fechaSeleccionada === fecha.key ? 'active' : '']"
          @click="fechaSeleccionada = fecha.key"
        >
          <span class="chip-date">{{ fecha.label }}</span>
          <span class="chip-count">{{ fecha.count }}</span>
        </button>
      </div>

      <!-- Overlay de carga inicial / obtención de datos al filtrar -->
      <div v-if="mapLoading || cargandoFiltros" class="map-loading-overlay">
        <div class="loading-spinner" style="width:28px;height:28px"></div>
        <span>{{ mapLoading ? 'Cargando mapa...' : 'Obteniendo datos...' }}</span>
      </div>
    </div>

    <!-- Bottom sheet móvil: expediente de la localidad -->
    <div v-if="sheetVisible && selectedExpediente" class="exp-sheet-backdrop" @click.self="closeSheet">
      <div class="exp-sheet">
        <div class="exp-sheet-handle"></div>
        <div class="exp-sheet-head">
          <div style="min-width:0">
            <div class="exp-sheet-title">{{ selectedExpediente.comunidad || 'Localidad' }}</div>
            <div class="exp-sheet-sub">
              {{ selectedExpediente.tipo_evento_nombre || 'Reporte' }}
              <template v-if="selectedExpediente.fecha_evento"> · {{ formatDate(selectedExpediente.fecha_evento) }}</template>
            </div>
          </div>
          <button type="button" class="btn-close-sheet" @click="closeSheet">✕</button>
        </div>
        <div class="exp-sheet-content" v-html="buildExpedienteHtml(selectedExpediente)"></div>
      </div>
    </div>

    <!-- Visor fullscreen de fotos -->
    <Teleport to="body">
      <div v-if="fullscreenFoto" class="foto-fullscreen" @click.self="closeFullscreen" @keydown.esc="closeFullscreen" tabindex="0" ref="fullscreenEl">
        <div class="foto-fullscreen-badge foto-fullscreen-badge-tl">
          {{ fullscreenFoto.comunidad }} · {{ fullscreenFoto.seccion }}
        </div>
        <button class="btn-close" @click="closeFullscreen">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
        <div class="foto-fullscreen-container"
          @wheel.prevent="onZoomWheel"
          @mousedown="onPanStart"
          @touchstart.passive="onTouchStart"
          @touchmove.prevent="onTouchMove"
          @touchend="onTouchEnd"
        >
          <img
            :src="fullscreenFoto.url"
            :style="{ transform: `translate(${panX}px, ${panY}px) scale(${zoom})`, transition: isPanning ? 'none' : 'transform 0.2s ease' }"
            draggable="false"
            @error="(e: any) => e.target.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 1 1%22><rect fill=%22%23333%22 width=%221%22 height=%221%22/></svg>'"
          />
        </div>
        <div class="foto-fullscreen-badge foto-fullscreen-badge-bc">
          {{ fullscreenFoto.lat?.toFixed(6) }}, {{ fullscreenFoto.lon?.toFixed(6) }}
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'
import { listarFotos, urlDescargaFoto, descargarFotoBlob, limpiarFotoCache } from '../api/fotosEdan'
import { rangoUltimoAnio, parseFechaLocal } from '../utils/fechas'
import { getMunicipiosGeoJson, filtrarGeoJson, type GeoScope } from '../utils/geojsonCache'

const router = useRouter()
const reportes = useReportesStore()
const auth = useAuthStore()
const catalogos = useCatalogosStore()

const mapContainer = ref<HTMLDivElement | null>(null)
const mapLoading = ref(false)
/* Feedback al aplicar filtros: overlay "Obteniendo datos..." sobre el mapa. */
const cargandoFiltros = ref(false)
const mapReady = ref(false)
const mapLayer = ref<'street' | 'satellite'>('street')
const fechaSeleccionada = ref<string | null>(null)
const legendOpen = ref(false)
const refreshing = ref(false)
const fullscreenEl = ref<HTMLDivElement | null>(null)
const dateFilterEl = ref<HTMLDivElement | null>(null)

/* ══════════════ FILTROS GEOGRAFÍA / TIPO EVENTO / FECHAS ══════════════ */

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroTipoEvento = ref<number | null>(null)
/* Rango por defecto visible/pre-marcado: 1 de enero del año actual → hoy.
 * Se envía al server como `fecha_evento_*` en YYYY-MM-DD (format: date). */
const rangoDefecto = rangoUltimoAnio()
const filtroDesde = ref(rangoDefecto.desde)
const filtroHasta = ref(rangoDefecto.hasta)

/* Búsqueda rápida (sugerencias) */
const qRapida = ref('')
const qAbierto = ref(false)
const qActIdx = ref(-1)
const todosMun = ref<any[]>([])
let geoCargando = false
function norm(s: string): string { return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
async function cargarGeo() {
  if (todosMun.value.length || geoCargando) return
  geoCargando = true
  try { todosMun.value = await catalogosService.getTodosMunicipios() } catch { /* ignore */ } finally { geoCargando = false }
}
const todasProv = computed(() => { const m = new Map<number, any>(); for (const x of todosMun.value) { const p = x.provincia; if (p?.id) m.set(p.id, p) } return [...m.values()] })
interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }
const sugerencias = computed<Sugg[]>(() => {
  const n = norm(qRapida.value.trim()); if (n.length < 2) return []
  const out: Sugg[] = []; const esMunicipal = alcanceGeo.value === 'municipio'; const esDepto = alcanceGeo.value === 'departamento'
  if (!esMunicipal) {
    if (!isLockedGeo.value) for (const d of catalogos.departamentos) { if (norm(d.nombre).includes(n)) out.push({ cat: 'Departamento', val: String(d.nombre), sub: '', aplicar: () => aplicarDeptoRapido(d.id) }) }
    for (const m of todosMun.value) { if (esDepto && Number(m.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(m.nombre).includes(n)) out.push({ cat: 'Municipio', val: String(m.nombre), sub: [m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' · '), aplicar: () => aplicarMunicipioRapido(m.id, m.id_provincia, m.id_departamento) }) }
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
  filtroMun.value = null; resetFechaChip(); programarRefetch()
}
async function aplicarMunicipioRapido(id: number, idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = id; resetFechaChip(); programarRefetch()
}
function aplicarEventoRapido(id: number, nombre: string) { filtroTipoEvento.value = id; qRapida.value = nombre; resetFechaChip(); programarRefetch() }
function elegirSugg(s: Sugg) { qAbierto.value = false; qActIdx.value = -1; if (s.cat !== 'Evento') qRapida.value = s.val; s.aplicar() }
function tecladoRapido(ev: KeyboardEvent) { if (ev.key === 'Escape') { qAbierto.value = false; return } if (!qAbierto.value || !sugerencias.value.length) return; if (ev.key === 'ArrowDown') { ev.preventDefault(); qActIdx.value = Math.min(qActIdx.value + 1, sugerencias.value.length - 1) } else if (ev.key === 'ArrowUp') { ev.preventDefault(); qActIdx.value = Math.max(qActIdx.value - 1, 0) } else if (ev.key === 'Enter') { ev.preventDefault(); elegirSugg(sugerencias.value[Math.max(0, qActIdx.value)]) } }
function partesRapida(val: string): [string, string, string] { const n = norm(qRapida.value.trim()); const i = n ? norm(val).indexOf(n) : -1; if (i < 0) return [val, '', '']; return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)] }

const hayFiltrosMapa = computed(() =>
  !!filtroTipoEvento.value ||
  !!fechaSeleccionada.value || filtroDepto.value != null ||
  filtroProv.value != null || filtroMun.value != null ||
  filtroDesde.value !== rangoDefecto.desde || filtroHasta.value !== rangoDefecto.hasta
)

/* Alcance efectivo para los polígonos: unidad mínima = municipio */
const scopeGeo = computed<GeoScope>(() => {
  if (alcanceGeo.value === 'municipio') return { idMunicipio: auth.idMunicipio }
  if (alcanceGeo.value === 'departamento') return { idDepartamento: auth.idDepartamento }
  return {
    idDepartamento: filtroDepto.value ?? null,
    idProvincia: filtroProv.value ?? null,
    idMunicipio: filtroMun.value ?? null
  }
})

let debounceGeo: ReturnType<typeof setTimeout> | null = null

function paramsFiltrosGeo(): Record<string, unknown> {
  const p: Record<string, unknown> = {}
  // Alcance por rol (igual que el historial): 1-4 nacional con filtros del
  // usuario · 5/9 departamento fijo + prov/mun opcionales · 6/7/8 municipio
  // (el server escopea por token). Rol 7 en el MAPA: TODO su municipio
  // (sin id_usuario — decisión: el mapa no estrecha a "solo sus datos").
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
  // Fechas al servidor (default: 1 enero año actual → hoy), YYYY-MM-DD puro
  // (el API las declara `format: date`; con hora da 422 y se vacía el mapa).
  if (filtroDesde.value) p.fecha_evento_desde = filtroDesde.value
  if (filtroHasta.value) p.fecha_evento_hasta = filtroHasta.value
  return p
}

async function cargarFiltradas() {
  cargandoFiltros.value = true
  try {
    fotosYaListado.clear()
    limpiarIndiceFotos()
    await reportes.loadLocalidadesMapa(paramsFiltrosGeo(), { reset: true })
    // SIEMPRE marcar el chip de la FECHA MÁS RECIENTE tras cada recarga
    // (fechasConReportes está ordenado ascendente → el último es el más nuevo).
    const fechas = fechasConReportes.value
    fechaSeleccionada.value = fechas.length ? fechas[fechas.length - 1].key : null
  } finally {
    // Los datos ya llegaron: se apaga ANTES del prefetch de fotos para no
    // tapar el mapa durante la descarga de miniaturas.
    cargandoFiltros.value = false
  }
  await prefetchFotos()
}

/** "Cargar más": appenda la siguiente página de 1000 localidades y sus fotos. */
async function cargarMasLocalidades() {
  await reportes.cargarMasMapa()
  // Si la selección quedó vacía o ya no existe entre los chips, volver a
  // marcar la fecha más reciente (no pisar la elección manual del usuario).
  const fechas = fechasConReportes.value
  const actual = fechaSeleccionada.value
  if (!actual || !fechas.some(f => f.key === actual)) {
    fechaSeleccionada.value = fechas.length ? fechas[fechas.length - 1].key : null
  }
  await prefetchFotos()
}

function programarRefetch() {
  if (debounceGeo) clearTimeout(debounceGeo)
  // Feedback inmediato desde que el usuario aplica el filtro (incluye los
  // 350 ms del debounce); cargarFiltradas lo apaga al terminar la carga.
  cargandoFiltros.value = true
  debounceGeo = setTimeout(() => {
    void cargarFiltradas()
  }, 350)
}

/** Al cambiar cualquier filtro se limpia el chip de fecha: si no, el chip
 *  viejo (de los datos anteriores) vaciaba el mapa al cambiar de depto. */
function resetFechaChip() {
  fechaSeleccionada.value = null
}

async function onDeptoChange() {
  filtroProv.value = null
  filtroMun.value = null
  resetFechaChip()
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
  programarRefetch()
}

async function onProvChange() {
  filtroMun.value = null
  resetFechaChip()
  if (filtroProv.value && filtroDepto.value) await catalogos.fetchMunicipios(filtroProv.value, filtroDepto.value)
  programarRefetch()
}

function onMunChange() {
  resetFechaChip()
  programarRefetch()
}

function clearFiltros() {
  // El departamento del rol 9 es su alcance fijo: "Limpiar" no puede borrarlo.
  filtroDepto.value = alcanceGeo.value === 'departamento' ? auth.idDepartamento : null
  filtroProv.value = null
  filtroMun.value = null
  filtroTipoEvento.value = null
  // "Limpiar" vuelve al default (1 enero año actual → hoy).
  filtroDesde.value = rangoDefecto.desde
  filtroHasta.value = rangoDefecto.hasta
  fechaSeleccionada.value = null
  qRapida.value = ''
  qAbierto.value = false
  programarRefetch()
}

function onTipoEventoChange() {
  resetFechaChip()
  programarRefetch()
}

/** Cambiar Desde/Hasta recarga al server (los chips horizontales de fechas
 *  se derivan de los datos cargados) y limpia el chip activo: si no, el chip
 *  viejo o el rango sin refetch dejaban el mapa/chips desactualizados. */
function onFechasChange() {
  resetFechaChip()
  programarRefetch()
}

const selectedExpediente = ref<any>(null)
const sheetVisible = ref(false)

let mapInstance: any = null
let clusterGroup: any = null
let streetLayer: any = null
let satelliteLayer: any = null
let leafletLib: any = null
let municipioLayer: any = null

const fotoCache = new Map<string, string>()
const fotoCacheReady = ref(0)
const markerByItem = new Map<string, any>()

const isMobile = () => window.innerWidth < 768

const leyendaItems = [
  { label: 'Salud', color: '#ef4444' },
  { label: 'Vías y puentes', color: '#3b82f6' },
  { label: 'Infraestructura pública', color: '#f97316' },
  { label: 'Educación', color: '#8b5cf6' },
  { label: 'Viviendas', color: '#22c55e' },
  { label: 'Agricultura', color: '#eab308' },
  { label: 'Pecuario', color: '#ec4899' },
  { label: 'Infraestructura productiva', color: '#64748b' }
]

// Un expediente por localidad (todas sus secciones y fotos)
const expedientes = computed(() => reportes.mapExpedientes)

const fechasConReportes = computed(() => {
  const mapasPorFecha = new Map<string, { count: number; label: string; ids: Set<string> }>()
  expedientes.value.forEach(e => {
    const fecha = e.fecha_evento || ''
    if (!fecha) return
    const key = fecha
    // parseFechaLocal: en UTC (new Date directo) la etiqueta salía un día antes.
    const label = parseFechaLocal(fecha).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
    const existing = mapasPorFecha.get(key) || { count: 0, label, ids: new Set<string>() }
    if (!existing.ids.has(e.id_edan_localidad)) {
      existing.ids.add(e.id_edan_localidad)
      existing.count += 1
    }
    mapasPorFecha.set(key, existing)
  })
  return Array.from(mapasPorFecha.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, data]) => ({ key, ...data }))
})

function matchRangoFecha(e: any): boolean {
  if (!filtroDesde.value && !filtroHasta.value) return true
  // Todo en HORA LOCAL: antes `fe` se parseaba en UTC y con "Desde = día X"
  // el mapa OCULTABA los registros del día X (y el server sí los traía).
  const fe = e.fecha_evento ? parseFechaLocal(e.fecha_evento).getTime() : 0
  if (!fe) return false
  if (filtroDesde.value && fe < parseFechaLocal(filtroDesde.value).getTime()) return false
  if (filtroHasta.value) {
    const [y, m, d] = filtroHasta.value.split('-').map(Number)
    if (Number.isFinite(y) && fe > new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999).getTime()) return false
  }
  return true
}

const expedientesFiltrados = computed(() => {
  return expedientes.value.filter(e => {
    if (fechaSeleccionada.value && (e.fecha_evento || '') !== fechaSeleccionada.value) return false
    if (filtroTipoEvento.value != null &&
        String(e.tipo_evento?.id_tipo_evento ?? e.tipo_evento?.idTipoEvento ?? '') !== String(filtroTipoEvento.value)) return false
    if (!matchRangoFecha(e)) return false
    return true
  })
})

function getFotoUrl(ruta: string): string {
  if (!ruta) return ''
  if (ruta.startsWith('http') || ruta.startsWith('data:')) return ruta
  // Solo blob descargado por v2 (uuid/url_descarga); sin fallback /upload/descargar.
  return fotoCache.get(ruta) || ''
}

// Solo URLs listas para <img> sin token (blob cacheado o http/data directo)
function thumbUrl(ruta: string): string {
  const r = ruta || ''
  if (r.startsWith('http') || r.startsWith('data:')) return r
  return fotoCache.get(r) || ''
}

interface LocalidadNaipe { id: string; label: string; count: number; naipes: string[]; exp: any }

// Naipes por localidad (id_edan_localidad): conteo de fotos + fotos para el mazo
const localidadNaipes = computed<LocalidadNaipe[]>(() => {
  // Dependencia reactiva: recalcular cuando el prefetch de fotos termina
  fotoCacheReady.value
  const map = new Map<string, LocalidadNaipe>()
  const seen = new Set<string>()

  expedientesFiltrados.value.forEach((e: any) => {
    const id = `${e.id_edan_localidad}`
    if (!map.has(id)) {
      map.set(id, {
        id,
        label: e.comunidad || e.localidad || e.nombre || `Localidad ${id}`,
        count: 0,
        naipes: [],
        exp: e
      })
    }
    const g = map.get(id)!
    e.secciones.forEach((s: any) => {
      s.items.forEach((it: any) => {
        const push = (ruta: string) => {
          if (!ruta) return
          const k = `${id}|${ruta}`
          if (seen.has(k)) return
          seen.add(k)
          g.count += 1
          const url = thumbUrl(ruta)
          if (g.naipes.length < 4 && url) g.naipes.push(url)
        }
        if (it.fotografia) push(it.fotografia)
        it.fotos.forEach(push)
      })
    })
  })

  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label))
})

const fullscreenFoto = ref<{ url: string; comunidad: string; seccion: string; lat: number; lon: number } | null>(null)

// Foco por localidad: al pulsar un naipe el mapa muestra solo sus marcadores
const focusedLocalidad = ref<string | null>(null)

const focusedExpediente = computed(() => {
  const id = focusedLocalidad.value
  if (!id) return null
  return expedientesFiltrados.value.find(e => String(e.id_edan_localidad) === id) || null
})

function focusLocalidad(id: string) {
  focusedLocalidad.value = id
  applyFocus()
  fitToLocalidad(id)
}

function clearFocus() {
  if (!focusedLocalidad.value) return
  focusedLocalidad.value = null
  applyFocus()
  fitMapBounds()
}

function localidadIdOfMarkerKey(k: string): string {
  return k.split('|')[0]
}

function applyFocus() {
  if (!mapInstance || !clusterGroup) return
  const target = focusedLocalidad.value
  clusterGroup.clearLayers()
  markerByItem.forEach((m, k) => {
    if (!target || localidadIdOfMarkerKey(k) === target) clusterGroup.addLayer(m)
  })
}

function fitToLocalidad(id: string) {
  if (!mapInstance) return
  try { mapInstance.invalidateSize() } catch { /* noop */ }
  const puntos: Array<[number, number]> = []
  markerByItem.forEach((m, k) => {
    if (localidadIdOfMarkerKey(k) === id) {
      const ll = m.getLatLng()
      if (ll) puntos.push([ll.lat, ll.lng])
    }
  })
  const validos = puntos.filter(([lat, lon]) => !isNaN(lat) && !isNaN(lon) && isFinite(lat) && isFinite(lon))
  if (clusterGroup) clusterGroup.refreshClusters()
  if (validos.length === 0) {
    mapInstance.setView([-17.7863, -63.1812], 13)
    return
  }
  if (validos.length === 1) {
    mapInstance.setView(validos[0], 17)
  } else {
    mapInstance.fitBounds(validos, { padding: [80, 80], maxZoom: 17, animate: true })
  }
}
const zoom = ref(1)
const panX = ref(0)
const panY = ref(0)
const isPanning = ref(false)
let panStartX = 0
let panStartY = 0
let panStartPanX = 0
let panStartPanY = 0
let lastTouchDist = 0

function onGlobalClick(ev: Event) {
  const target = (ev.target as HTMLElement)?.closest?.('.exp-btn-report') as HTMLElement | null
  if (!target) return
  ev.preventDefault()
  ev.stopPropagation()
  const id = target.getAttribute('data-id')
  if (id) {
    closeSheet()
    router.push(`/sinagersat/edanlocal/${id}`)
  }
}

onMounted(async () => {
  mapLoading.value = true
  document.addEventListener('click', onGlobalClick, true)
  try {
    if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
    if (!catalogos.tiposEvento.length) await catalogos.fetchCatalogs()
    if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
      filtroDepto.value = auth.idDepartamento
      await catalogos.fetchProvincias(auth.idDepartamento)
    }
    await cargarFiltradas()
    await nextTick()
    await initMap()
  } catch (e) {
    console.error('[MapaView] Error en onMounted:', e)
  } finally {
    mapLoading.value = false
  }
})

onBeforeUnmount(() => {
  if (debounceGeo) clearTimeout(debounceGeo)
  document.removeEventListener('click', onGlobalClick, true)
  if (mapInstance) {
    mapInstance.remove()
    mapInstance = null
  }
  fotoCache.forEach(url => { if (url.startsWith('blob:')) URL.revokeObjectURL(url) })
  fotoCache.clear()
  limpiarFotoCache()
  window.removeEventListener('keydown', onEscKey)
})

watch(expedientesFiltrados, async () => {
  clearFocus()
  if (mapInstance && clusterGroup) {
    await rebuildMarkers()
    fitMapBounds()
  }
})

watch(scopeGeo, async () => {
  if (mapInstance && leafletLib) {
    await loadGeoJson(leafletLib, mapInstance)
  }
})

function scrollChipsAlFinal() {
  const el = dateFilterEl.value
  if (el) el.scrollLeft = el.scrollWidth
}

watch(fechasConReportes, async () => {
  await nextTick()
  scrollChipsAlFinal()
})

watch(mapLayer, (newLayer) => {
  if (!mapInstance) return
  if (newLayer === 'street' && streetLayer) {
    satelliteLayer?.remove()
    streetLayer.addTo(mapInstance)
  } else if (newLayer === 'satellite' && satelliteLayer) {
    streetLayer?.remove()
    satelliteLayer.addTo(mapInstance)
  }
})

function setMapLayer(layer: 'street' | 'satellite') {
  mapLayer.value = layer
}

/* ══════════════ FOTOS v2 (solo uuid/url_descarga; sin fallback v1) ══════════════
   1) Listado geo-scopado de GET /edan/fotografias (1 página de 1000, SIN
      fechas: la foto puede ser posterior al evento) → índices ruta/uuid.
   2) Localidades no cubiertas → listado por id_edan_localidad (una vez c/u).
   3) Blobs descargados con caché + cola de 6 (descargarFotoBlob). */
const fotoUrlPorRuta = new Map<string, string>()
const fotoUrlPorUuid = new Map<string, string>()
const fotoUrlPorUuidRegistro = new Map<string, string[]>()
const fotosYaListado = new Set<string>()

function limpiarIndiceFotos() {
  fotoUrlPorRuta.clear()
  fotoUrlPorUuid.clear()
  fotoUrlPorUuidRegistro.clear()
}

function alcanceFotosParams(): Record<string, any> {
  const p: Record<string, any> = {}
  // /edan/fotografias acepta id_municipio/id_usuario (NO id_departamento).
  if (alcanceGeo.value === 'municipio' && auth.idMunicipio) p.id_municipio = auth.idMunicipio
  return p
}

function indexarFotos(items: any[]) {
  items.forEach((f: any) => {
    const url = urlDescargaFoto(f)
    if (!url) return
    const ruta = String(f.rutaArchivo ?? '')
    if (ruta && !fotoUrlPorRuta.has(ruta)) fotoUrlPorRuta.set(ruta, url)
    const uuid = String(f.uuidFotografia ?? '')
    if (uuid && !fotoUrlPorUuid.has(uuid)) fotoUrlPorUuid.set(uuid, url)
    const reg = String(f.uuidRegistro ?? '')
    if (reg) {
      const arr = fotoUrlPorUuidRegistro.get(reg) ?? []
      arr.push(url)
      fotoUrlPorUuidRegistro.set(reg, arr)
    }
  })
}

/** Cola simple: a lo sumo `max` tareas en paralelo. */
async function conCola<T>(arr: T[], fn: (t: T) => Promise<void>, max = 6) {
  let i = 0
  const workers = Array.from({ length: Math.min(max, arr.length || 1) }, async () => {
    while (i < arr.length) {
      const idx = i++
      await fn(arr[idx])
    }
  })
  await Promise.all(workers)
}

async function prefetchFotos() {
  // 1) Listado geo-scopado inicial. Rol 5/9: /edan/fotografias no tiene
  //    id_departamento → se resuelve por localidad (paso 2).
  if (alcanceGeo.value !== 'departamento') {
    try {
      const { items } = await listarFotos(alcanceFotosParams(), 0, 1000)
      indexarFotos(items)
    } catch { /* lo faltante lo cubre el lazy por localidad */ }
  }

  // 2) Pares ruta → (uuid de foto, fila dueña, localidad) de los expedientes
  interface FotoRef { ruta: string; idLocalidad: string; uuid: string | null; uuidRegistro: string | null }
  const pares: FotoRef[] = []
  expedientes.value.forEach(e => {
    e.secciones.forEach((s: any) => {
      s.items.forEach((it: any) => {
        const idL = `${e.id_edan_localidad}`
        const uuidReg = it.uuidRegistro ?? null
        if (it.fotografia) pares.push({ ruta: it.fotografia, idLocalidad: idL, uuid: null, uuidRegistro: uuidReg })
        it.fotos.forEach((r: string, i: number) => {
          pares.push({ ruta: r, idLocalidad: idL, uuid: it.fotoUuids?.[i] ?? null, uuidRegistro: uuidReg })
        })
      })
    })
  })

  const resolverUrl = (p: FotoRef): string =>
    fotoUrlPorRuta.get(p.ruta) ||
    (p.uuid ? fotoUrlPorUuid.get(p.uuid) || '' : '') ||
    (p.uuidRegistro ? (fotoUrlPorUuidRegistro.get(p.uuidRegistro) || [''])[0] : '') || ''

  const fetchOne = async (p: FotoRef) => {
    if (fotoCache.has(p.ruta)) return
    if (p.ruta.startsWith('data:') || p.ruta.startsWith('http')) return
    let url = resolverUrl(p)
    if (!url && !fotosYaListado.has(p.idLocalidad)) {
      fotosYaListado.add(p.idLocalidad)
      try {
        const { items } = await listarFotos({ id_edan_localidad: p.idLocalidad }, 0, 500)
        indexarFotos(items)
        url = resolverUrl(p)
      } catch { /* sin foto */ }
    }
    if (!url) { fotoCache.set(p.ruta, ''); return }
    const blobUrl = await descargarFotoBlob(url)
    fotoCache.set(p.ruta, blobUrl || '')
  }

  await conCola(pares, fetchOne, 6)
  fotoCacheReady.value++
}

function openFullscreen(url: string, comunidad: string, seccion: string, lat: number, lon: number) {
  zoom.value = 1
  panX.value = 0
  panY.value = 0
  fullscreenFoto.value = { url, comunidad, seccion, lat, lon }
  nextTick(() => {
    fullscreenEl.value?.focus()
    window.addEventListener('keydown', onEscKey)
  })
}

function closeFullscreen() {
  fullscreenFoto.value = null
  zoom.value = 1
  panX.value = 0
  panY.value = 0
  window.removeEventListener('keydown', onEscKey)
}

function onEscKey(e: KeyboardEvent) {
  if (e.key === 'Escape') closeFullscreen()
}

function onZoomWheel(e: WheelEvent) {
  const delta = e.deltaY > 0 ? -0.15 : 0.15
  zoom.value = Math.min(4, Math.max(0.5, zoom.value + delta))
  if (zoom.value <= 1) { panX.value = 0; panY.value = 0 }
}

function onPanStart(e: MouseEvent) {
  if (e.button !== 0) return
  isPanning.value = true
  panStartX = e.clientX
  panStartY = e.clientY
  panStartPanX = panX.value
  panStartPanY = panY.value
  const onMove = (ev: MouseEvent) => {
    panX.value = panStartPanX + (ev.clientX - panStartX)
    panY.value = panStartPanY + (ev.clientY - panStartY)
  }
  const onUp = () => {
    isPanning.value = false
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

function onTouchStart(e: TouchEvent) {
  if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX
    const dy = e.touches[0].clientY - e.touches[1].clientY
    lastTouchDist = Math.sqrt(dx * dx + dy * dy)
  } else if (e.touches.length === 1 && zoom.value > 1) {
    isPanning.value = true
    panStartX = e.touches[0].clientX
    panStartY = e.touches[0].clientY
    panStartPanX = panX.value
    panStartPanY = panY.value
  }
}

function onTouchMove(e: TouchEvent) {
  if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX
    const dy = e.touches[0].clientY - e.touches[1].clientY
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (lastTouchDist > 0) {
      const scale = dist / lastTouchDist
      zoom.value = Math.min(4, Math.max(0.5, zoom.value * scale))
    }
    lastTouchDist = dist
  } else if (isPanning.value && e.touches.length === 1) {
    panX.value = panStartPanX + (e.touches[0].clientX - panStartX)
    panY.value = panStartPanY + (e.touches[0].clientY - panStartY)
  }
}

function onTouchEnd() {
  lastTouchDist = 0
  isPanning.value = false
}

function closeSheet() {
  sheetVisible.value = false
  selectedExpediente.value = null
}

function markerKey(exp: any, itemKey: string): string {
  return `${String(exp.id_edan_localidad)}|${itemKey}`
}

async function updateMarkersOnly() {
  if (!mapInstance || !clusterGroup) return
  refreshing.value = true
  focusedLocalidad.value = null
  try {
    await cargarFiltradas()
    await rebuildMarkers()
    fitMapBounds()
  } catch (e) {
    console.error('[MapaView] Error en updateMarkersOnly:', e)
  } finally {
    refreshing.value = false
  }
}

const fullScreen = ref(false)
const mapaWrapper = ref<HTMLElement | null>(null)

/** Alterna el modo pantalla completa. */
function toggleFullScreen() {
  fullScreen.value = !fullScreen.value
  if (fullScreen.value) {
    if (mapaWrapper.value) {
      mapaWrapper.value.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:9999'
      document.body.style.overflow = 'hidden'
      setTimeout(() => {
        if (mapInstance) mapInstance.invalidateSize()
      }, 100)
    }
  } else {
    if (mapaWrapper.value) {
      mapaWrapper.value.removeAttribute('style')
    }
    document.body.style.overflow = ''
    setTimeout(() => {
      if (mapInstance) mapInstance.invalidateSize()
    }, 100)
  }
}

async function initMap() {
  if (!mapContainer.value) return
  if (mapInstance) { mapInstance.invalidateSize(); return }

  try {
    const L: any = await import('leaflet')
    await import('leaflet/dist/leaflet.css')
    leafletLib = L

    const mc = await import('leaflet.markercluster')
    const MarkerClusterGroup = mc.MarkerClusterGroup || (mc.default && mc.default.MarkerClusterGroup)
    await import('leaflet.markercluster/dist/MarkerCluster.css')
    await import('leaflet.markercluster/dist/MarkerCluster.Default.css')

    if (!MarkerClusterGroup) throw new Error('MarkerClusterGroup no disponible')

    L.MarkerClusterGroup = MarkerClusterGroup
    L.markerClusterGroup = (options: any) => new MarkerClusterGroup(options)

    await nextTick()
    if (!mapContainer.value) return

    const map = L.map(mapContainer.value, {
      center: [-17.7833, -63.1821],
      zoom: 6,
      zoomControl: true,
      attributionControl: false,
      fadeAnimation: true,
      zoomAnimation: true
    })

    streetLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, crossOrigin: true
    })
    satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, crossOrigin: true
    })

    streetLayer.addTo(map)

    clusterGroup = L.markerClusterGroup({
      maxClusterRadius: 60,
      disableClusteringAtZoom: 15,
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      removeOutsideVisibleBounds: true,
      iconCreateFunction: (cluster: any) => {
        let total = 0
        cluster.getAllChildMarkers().forEach((m: any) => {
          total += Number(m.options?.fotoCount || 0)
        })
        const count = total
        const size = count >= 100 ? 40 : count >= 10 ? 34 : 28
        const html = `<div class="cluster-icon" style="width:${size}px;height:${size}px"><span>${count}</span></div>`
        return L.divIcon({ html, className: 'map-cluster', iconSize: [size, size] })
      }
    })
    clusterGroup.addTo(map)
    mapInstance = map

    addMarkers(L)
    await loadGeoJson(L, map)
    fitMapBounds()
    mapReady.value = true

    setTimeout(() => map.invalidateSize(), 300)
  } catch (e) {
    console.error('[MapaView] Error en initMap:', e)
  }
}

async function rebuildMarkers() {
  if (!mapInstance || !clusterGroup) return
  if (!leafletLib) leafletLib = await import('leaflet')
  clusterGroup.clearLayers()
  markerByItem.clear()
  addMarkers(leafletLib)
}

function openExpediente(exp: any, marker: any, itemKey?: string) {
  selectedExpediente.value = exp
  const activeClave = itemKey ? itemKey.split('|')[0] : undefined
  if (isMobile()) {
    sheetVisible.value = true
  } else if (marker) {
    marker.setPopupContent(buildExpedienteHtml(exp, activeClave))
    marker.openPopup()
  }
}

// ─────────────────────────────────────────────────────────────────
// HTML del expediente (usado en popup de Leaflet y bottom sheet)
// ─────────────────────────────────────────────────────────────────
function jsStr(s: string): string {
  return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' ')
}
function escHtml(s: string): string {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function seccionFotos(s: any): number {
  return s.items.reduce((acc: number, it: any) => acc + it.fotos.length + (it.fotografia ? 1 : 0), 0)
}

// Franja horizontal con TODAS las fotos de la sección (scroll horizontal)
function seccionThumbsHtml(exp: any, s: any): string {
  const thumbs: string[] = []
  const pushThumb = (ruta: string, it: any) => {
    const src = getFotoUrl(ruta)
    if (!src) return
    const la = it.coords?.[0] ?? exp.lat
    const lo = it.coords?.[1] ?? exp.lon
    thumbs.push(`<img class="exp-thumb" src="${src}" alt="foto" loading="lazy"
      onclick="__exp.foto('${jsStr(src)}', '${jsStr(exp.comunidad)}', '${jsStr(s.label)}', ${Number(la)}, ${Number(lo)})"
      onerror="this.style.display='none'" />`)
  }
  s.items.forEach((it: any) => {
    if (it.fotografia) pushThumb(it.fotografia, it)
    it.fotos.forEach((r: string) => pushThumb(r, it))
  })
  if (!thumbs.length) return '<div class="exp-no-foto">Sin evidencia fotográfica</div>'
  return `<div class="exp-thumbs">${thumbs.join('')}</div>`
}

function buildExpedienteHtml(exp: any, activeClave?: string): string {
  const loc = (o: any) => typeof o === 'string' ? o : o?.nombre || ''
  const ubica = [loc(exp.municipio), loc(exp.provincia), loc(exp.departamento)].filter(Boolean).join(' · ')
  const estado = exp.estado_nombre
  const active = activeClave || exp.secciones[0]?.clave

  const chips = exp.secciones.map((s: any) => `
    <button type="button" class="exp-chip${s.clave === active ? ' exp-chip-active' : ''}" data-cat="${s.clave}" style="--c:${s.color}" onclick="__exp.chip('${s.clave}', this)">
      ${s.label} <b class="exp-chip-count">${s.items.length}</b>
    </button>`).join('')

  const secciones = exp.secciones.map((s: any) => {
    const rows = s.items.map((it: any) => itemRowHtml(exp, it)).join('')
    return `
    <div class="exp-seccion" data-cat="${s.clave}" style="${s.clave === active ? '' : 'display:none'}">
      <div class="exp-seccion-title">
        <span class="exp-dot" style="background:${s.color}"></span>${s.label}
        <small class="exp-seccion-meta">${s.items.length} ítem(s) · ${seccionFotos(s)} foto(s)</small>
      </div>
      ${seccionThumbsHtml(exp, s)}
      ${rows}
    </div>`
  }).join('')

  return `
  <div class="exp-popup">
    <div class="exp-head">
      <div class="exp-head-col">
        <div class="exp-title">${escHtml(exp.comunidad || 'Localidad')}</div>
        <div class="exp-subtitle">${escHtml(exp.tipo_evento_nombre || 'Reporte')}${exp.fecha_evento ? ' · ' + formatDate(exp.fecha_evento) : ''}</div>
        ${ubica ? `<div class="exp-loc">${escHtml(ubica)}</div>` : ''}
      </div>
      ${estado ? `<span class="exp-estado">${escHtml(estado)}</span>` : ''}
    </div>

    ${exp.descripcion ? `<div class="exp-desc">${escHtml(exp.descripcion)}</div>` : ''}

    <div class="exp-chips">${chips}</div>

    <div class="exp-secciones">${secciones}</div>

    <div class="exp-foot">
      <a href="#" class="exp-btn-report" data-id="${escHtml(String(exp.id_edan_localidad))}" style="--c:${exp.color}">Ver reporte completo</a>
      <a href="${getMapUrlMarker(exp)}" target="_blank" rel="noopener" class="exp-btn-map">Abrir en maps</a>
    </div>
  </div>`
}

function itemRowHtml(exp: any, it: any): string {
  const datosHtml = Object.entries(it.datos || {}).map(([k, v]) =>
    `<span class="exp-kv"><b>${escHtml(k)}</b>${escHtml(String(v))}</span>`).join('')

  const coordsHtml = it.coords
    ? `<button type="button" class="exp-punto" onclick="__exp.punto('${jsStr(String(exp.id_edan_localidad))}','${jsStr(it.itemKey)}', event)">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
        ${it.coords[0].toFixed(5)}, ${it.coords[1].toFixed(5)}
      </button>`
    : `<span class="exp-sin-coords">Sin coordenada</span>`

  const fotosCount = it.fotoCount || 0
  const fotoTag = fotosCount > 0
    ? `<span class="exp-item-fotos"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg> ${fotosCount} foto(s)</span>`
    : ''

  return `
  <div class="exp-item exp-item-photos">
    ${datosHtml ? `<div class="exp-kvs">${datosHtml}</div>` : ''}
    <div class="exp-item-coords">${fotoTag}${coordsHtml}</div>
  </div>`
}

// Click handlers inyectados en el HTML (popup y bottom sheet)
;(window as unknown as { __exp: any }).__exp = {
  chip(clave: string, el: any) {
    const root = el?.closest?.('.exp-popup') as HTMLElement | null
    if (!root) return
    root.querySelectorAll('.exp-chip').forEach((c: Element) => {
      c.classList.toggle('exp-chip-active', c.getAttribute('data-cat') === clave)
    })
    root.querySelectorAll('.exp-seccion').forEach((s: Element) => {
      const se = s as HTMLElement
      se.style.display = se.getAttribute('data-cat') === clave ? '' : 'none'
    })
  },
  foto(src: string, comunidad: string, seccion: string, lat: number, lon: number) {
    openFullscreen(src, comunidad, seccion, lat, lon)
  },
  punto(id: string, itemKey: string, ev: Event) {
    ev.preventDefault()
    ev.stopPropagation()
    const exp = expedientesFiltrados.value.find(e => String(e.id_edan_localidad) === id)
    const marker = markerByItem.get(markerKey(exp || { id_edan_localidad: id }, itemKey))
    if (!exp || !marker || !mapInstance) return
    const it = exp.secciones.flatMap((s: any) => s.items).find((i: any) => i.itemKey === itemKey)
    const la = it?.coords?.[0] ?? exp.lat
    const lo = it?.coords?.[1] ?? exp.lon
    mapInstance.setView([la, lo], 16)
    closeSheet()
    openExpediente(exp, marker, itemKey)
  }
}

function getMapUrlMarker(exp: any) {
  return `https://www.google.com/maps?q=${exp.lat},${exp.lon}&z=15`
}

function addMarkers(L: any) {
  if (!clusterGroup) return
  clusterGroup.clearLayers()

  const sectionIcons: Record<string, string> = {
    'Salud': 'M12 2v20M2 12h20',
    'Vías y puentes': 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
    'Infraestructura pública': 'M3 21h18M5 21V7l8-4 8 4v14M8 21V11l4-2 4 2v10',
    'Educación': 'M22 10v6M10 13a4 4 0 00-8 0v6h8M16 10h6v9h-6',
    'Viviendas': 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z',
    'Agricultura': 'M12 22c4.97 0 9-4.03 9-9-4.03 0-9 4.03-9 9-4.97 0-9-4.03-9-9 4.03 0 9-4.03 9-9z',
    'Pecuario': 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
    'Infraestructura productiva': 'M12 2L2 7l10 5 10-5-10-5z'
  }

  expedientesFiltrados.value.forEach(exp => {
    exp.secciones.forEach((s: any) => {
      s.items.forEach((it: any) => {
        if (!it.coords) return
        const [lat, lon] = it.coords
        if (isNaN(lat) || isNaN(lon) || !isFinite(lat) || !isFinite(lon)) return

        const iconPath = sectionIcons[s.label] || 'M12 2L2 7l10 5 10-5-10-5z'
        const iconHtml = `
          <div class="cmarker" style="background:${s.color}">
            ${it.fotoCount > 0
              ? `<span class="cmarker-num">${it.fotoCount}</span>`
              : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPath}"/></svg>`}
          </div>`

        const icon = L.divIcon({
          className: 'cmarker-wrap',
          html: iconHtml,
          iconSize: [30, 30],
          iconAnchor: [15, 15]
        })

        const marker = L.marker([lat, lon], { icon, fotoCount: it.fotoCount || 0 })
          .bindTooltip(`${exp.comunidad || 'Localidad'} · ${s.label}${it.fotoCount ? ` · ${it.fotoCount} foto(s)` : ''}`, {
            direction: 'top', offset: [0, -12], opacity: 0.92, className: 'community-tooltip'
          })
          .bindPopup('')

        markerByItem.set(markerKey(exp, it.itemKey), marker)
        marker.on('click', () => openExpediente(exp, marker, it.itemKey))

        clusterGroup.addLayer(marker)
      })
    })
  })
}

function fitMapBounds() {
  if (!mapInstance) return
  if (focusedLocalidad.value) {
    fitToLocalidad(focusedLocalidad.value)
    return
  }
  const puntos: Array<[number, number]> = []
  expedientesFiltrados.value.forEach(e => {
    e.secciones.forEach((s: any) => {
      s.items.forEach((it: any) => {
        if (it.coords) puntos.push([Number(it.coords[0]), Number(it.coords[1])])
      })
    })
  })
  const validos = puntos.filter(([lat, lon]) => !isNaN(lat) && !isNaN(lon) && isFinite(lat) && isFinite(lon))
  if (validos.length === 0) {
    poligonosFitBounds()
    return
  }
  if (validos.length === 1) {
    mapInstance.setView(validos[0], 14)
  } else {
    mapInstance.fitBounds(validos, { padding: [40, 40], maxZoom: 15 })
  }
}

function formatDate(d: string) {
  if (!d) return ''
  // parseFechaLocal: `YYYY-MM-DD` → hora local (en UTC mostraba el día antes).
  return parseFechaLocal(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

async function loadGeoJson(L: any, map: any) {
  try {
    if (municipioLayer) {
      map.removeLayer(municipioLayer)
      municipioLayer = null
    }
    const geo = await getMunicipiosGeoJson()
    if (!geo || !Array.isArray(geo.features)) return
    if (!municipioLayer) {
      municipioLayer = L.geoJSON(null, {
        style: { color: '#EA580C', weight: 2.5, opacity: 0.8, fillColor: '#FFEDD5', fillOpacity: 0.15, interactive: false }
      }).addTo(map)
    }
    municipioLayer.clearLayers()
    municipioLayer.addData(filtrarGeoJson(geo, scopeGeo.value))
  } catch (e) {
    console.error('[MapaView] loadGeoJson: error', e)
  }
}

function poligonosFitBounds() {
  if (!municipioLayer || !mapInstance) return
  try {
    const bounds = municipioLayer.getBounds()
    if (bounds && bounds.isValid()) {
      mapInstance.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 })
    }
  } catch { /* noop */ }
}
</script>

<style scoped>
.mapa-page {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  width: 100%;
}

/* ═══════ FILTROS CARD (GEOGRAFÍA / TIPO / FECHAS) ═══════ */

.filtros-card-mapa {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 14px 20px;
  margin-bottom: 14px;
  box-shadow: var(--shadow-sm);
  flex-shrink: 0;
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

/* ═══════ CARGA INCREMENTAL (páginas de 1000) ═══════ */
.mapa-carga-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin: -6px 0 10px;
  padding: 6px 12px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  flex-shrink: 0;
}
.mapa-carga-bar .carga-info { font-size: 12px; color: var(--gray-500); }
.mapa-carga-bar .btn:disabled { opacity: 0.55; cursor: not-allowed; }

.mapa-wrapper {
  position: relative;
  flex: 1;
  min-height: 480px;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--gray-200);
  box-shadow: var(--shadow-md);
  background: var(--white);
}

.leaflet-map {
  width: 100%;
  height: 100%;
  min-height: 480px;
  position: relative;
  z-index: 1;
}

:deep(.leaflet-container) {
  width: 100%;
  height: 100%;
}

.btn-fullscreen-overlay {
  position: absolute; top: 12px; right: 12px; z-index: 1001;
  width: 36px; height: 36px; border-radius: var(--radius-md);
  background: rgba(255,255,255,0.9); backdrop-filter: blur(8px);
  border: 1px solid var(--gray-200); box-shadow: 0 2px 8px rgba(0,0,0,0.15);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: background 0.2s, transform 0.2s;
}
.btn-fullscreen-overlay:hover {
  background: var(--white); transform: scale(1.05);
}

.rotate-180 {
  transform: rotate(180deg);
  transition: transform 0.2s ease;
}

.map-top-controls {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 8px;
  z-index: 1000;
}

.map-layer-selector {
  display: flex;
  gap: 4px;
  background: rgba(255,255,255,0.85);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-radius: var(--radius);
  padding: 4px;
  border: 1px solid var(--gray-200);
  box-shadow: var(--shadow-md);
}

.map-top-controls .btn-map-refresh {
  position: static;
  background: rgba(255,255,255,0.85);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid var(--gray-200);
}

.map-layer-selector .btn-map-layer {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 12px;
  height: 36px;
}

/* El botón de la leyenda va dentro del panel .map-legend (no absoluto) */
.map-legend .btn-map-legend {
  position: static;
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.map-legend .btn-map-legend svg { margin-left: auto; order: 2; }

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.map-legend {
  position: absolute;
  top: 12px;
  left: 60px;
  background: rgba(255,255,255,0.85);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-radius: var(--radius-md);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  border: 1px solid var(--gray-200);
  z-index: 1002;
  overflow: hidden;
  min-width: 200px;
}
.legend-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 8px 12px 12px;
  border-top: 1px solid var(--gray-100);
}
.legend-item { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--gray-600); }
.legend-icon {
  width: 20px; height: 20px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}

.empty-state-map {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: rgba(248,250,252,0.92); z-index: 500; color: var(--gray-400);
}
.empty-state-map svg { opacity: 0.5; margin-bottom: 12px; }
.empty-state-title { font-size: 16px; font-weight: 600; color: var(--gray-600); margin-bottom: 4px; }
.empty-state-text { font-size: 13px; color: var(--gray-500); }

.map-date-filter {
  position: absolute; bottom: 10px; left: 12px; right: 12px;
  display: flex; gap: 8px; overflow-x: auto; overflow-y: hidden;
  padding: 10px 12px 2px;
  z-index: 1000; max-width: calc(100% - 24px);
  scrollbar-width: thin;
  scrollbar-color: rgba(156, 163, 175, 0.6) transparent;
  overscroll-behavior-x: contain;
}
.map-date-filter::-webkit-scrollbar { height: 5px; }
.map-date-filter::-webkit-scrollbar-track { background: transparent; }
.map-date-filter::-webkit-scrollbar-thumb {
  background: rgba(156, 163, 175, 0.6);
  border-radius: 999px;
}
.map-date-filter::-webkit-scrollbar-thumb:hover { background: rgba(156, 163, 175, 0.85); }
.map-date-filter .btn-date-chip {
  background: rgba(255,255,255,0.82);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}
/* Chip ACTIVO: marcado bien visible (relleno sólido + sombra + escala). */
.map-date-filter .btn-date-chip.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
  font-weight: 800;
  transform: scale(1.07);
  box-shadow: 0 3px 12px rgba(59, 130, 246, 0.5);
  outline: 2px solid rgba(59, 130, 246, 0.35);
  outline-offset: 1px;
}
.map-date-filter .btn-date-chip.active .chip-count {
  background: #fff;
  color: var(--primary);
}
.chip-date { font-weight: 700; }
.chip-count {
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--primary);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  line-height: 1;
  flex-shrink: 0;
}
.map-loading-overlay {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; background: rgba(254,242,242,0.85); z-index: 10;
  font-size: 13px; font-weight: 600; color: var(--gray-600);
}

/* ─── Marcador con conteo de fotos ─── */
:deep(.cmarker-wrap) {
  background: transparent;
  border: none;
}
:deep(.cmarker) {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 3px solid #fff;
  box-shadow: 0 2px 8px rgba(0,0,0,0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 800;
  font-size: 11px;
  font-family: Inter, system-ui, sans-serif;
}
:deep(.cmarker-num) {
  text-shadow: 0 1px 2px rgba(0,0,0,0.4);
}

/* ─── Cluster con contador de fotos ─── */
:deep(.map-cluster) {
  background: transparent;
  border: none;
}
:deep(.cluster-icon) {
  border-radius: 50%;
  background: linear-gradient(145deg, #2563eb, #1d4ed8);
  color: #fff;
  font-weight: 800;
  font-size: 12px;
  font-family: Inter, system-ui, sans-serif;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.22), 0 3px 8px rgba(0,0,0,0.3);
  border: 2px solid rgba(255,255,255,0.95);
  cursor: pointer;
  text-align: center;
  line-height: 1;
}

/* ─── Expediente: popup y bottom sheet ─── */
:deep(.exp-popup) {
  min-width: 280px;
  max-width: 320px;
  max-height: 50vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: Inter, system-ui, sans-serif;
  color: #0f172a;
  font-size: 12px;
}
:deep(.exp-popup .exp-head) {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  flex-shrink: 0;
}
:deep(.exp-popup .exp-head-col) { min-width: 0; }
:deep(.exp-popup .exp-title) {
  font-weight: 800;
  font-size: 14px;
  color: #0f172a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
:deep(.exp-popup .exp-subtitle) { font-size: 11px; color: #475569; margin-top: 2px; }
:deep(.exp-popup .exp-loc) { font-size: 10px; color: #94a3b8; margin-top: 2px; }
:deep(.exp-popup .exp-estado) {
  flex-shrink: 0;
  font-size: 9px;
  font-weight: 700;
  color: #0f766e;
  background: #f0fdfa;
  border: 1px solid #99f6e4;
  padding: 3px 8px;
  border-radius: 20px;
  text-transform: uppercase;
}
:deep(.exp-popup .exp-resumen) {
  display: flex;
  gap: 6px;
  margin-bottom: 10px;
}
:deep(.exp-popup .exp-resumen-cell) {
  flex: 1;
  background: #f8fafc;
  border: 1px solid #eef2f7;
  border-radius: 8px;
  padding: 6px 8px;
  text-align: center;
}
:deep(.exp-popup .exp-resumen-cell b) { display: block; font-size: 14px; color: #0f172a; }
:deep(.exp-popup .exp-resumen-cell span) { font-size: 9px; color: #94a3b8; text-transform: uppercase; font-weight: 600; }
:deep(.exp-popup .exp-desc) {
  background: #fffbeb;
  border: 1px solid #fef3c7;
  color: #78350f;
  border-radius: 8px;
  padding: 6px 8px;
  font-size: 11px;
  margin-bottom: 10px;
  flex-shrink: 0;
}
:deep(.exp-popup .exp-secciones) {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
}
:deep(.exp-popup .exp-chips) {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
  flex-shrink: 0;
}
:deep(.exp-popup .exp-chip) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 20px;
  border: 1.5px solid var(--c, #64748b);
  background: #fff;
  color: var(--c, #64748b);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
:deep(.exp-popup .exp-chip:hover) { background: var(--c, #64748b); color: #fff; }
:deep(.exp-popup .exp-chip.exp-chip-active) { background: var(--c, #64748b); color: #fff; }
:deep(.exp-popup .exp-chip-count) {
  background: var(--c, #64748b);
  color: #fff;
  border-radius: 10px;
  min-width: 18px;
  font-size: 10px;
  padding: 1px 5px;
  text-align: center;
}
:deep(.exp-popup .exp-seccion-title) {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
  font-size: 11px;
  color: #0f172a;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  margin: 4px 0 6px;
}
:deep(.exp-popup .exp-dot) {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}
:deep(.exp-popup .exp-seccion-meta) { color: #94a3b8; font-weight: 600; text-transform: none; }
:deep(.exp-popup .exp-item) {
  border: 1px solid #eef2f7;
  background: #fff;
  border-radius: 8px;
  padding: 8px;
  margin-bottom: 8px;
}
:deep(.exp-popup .exp-item-photos) {
  border: 1px dashed #eef2f7;
  padding: 6px 8px;
  margin-bottom: 6px;
}
:deep(.exp-popup .exp-item-fotos) {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  font-weight: 600;
  color: #64748b;
}
:deep(.exp-popup .exp-kvs) {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  margin-bottom: 6px;
}
:deep(.exp-popup .exp-kv) {
  display: inline-flex;
  gap: 4px;
  font-size: 10px;
  color: #475569;
  background: #f1f5f9;
  padding: 2px 7px;
  border-radius: 6px;
}
:deep(.exp-popup .exp-kv b) { color: #94a3b8; font-weight: 600; }
:deep(.exp-popup .exp-item-coords) {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 6px;
}
:deep(.exp-popup .exp-item-photos .exp-item-coords) { margin-bottom: 0; }
:deep(.exp-popup .exp-punto) {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  font-size: 9px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  padding: 3px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s;
}
:deep(.exp-popup .exp-punto:hover) { border-color: var(--primary); color: var(--primary); background: #fff; }
:deep(.exp-popup .exp-sin-coords) {
  font-size: 9px;
  font-style: italic;
  color: #cbd5e1;
}
:deep(.exp-popup .exp-thumbs) {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 2px 0 6px;
}
:deep(.exp-popup .exp-thumbs::-webkit-scrollbar) { display: none; }
:deep(.exp-popup .exp-thumb) {
  flex-shrink: 0;
  width: 78px;
  height: 60px;
  object-fit: cover;
  border-radius: 6px;
  border: 2px solid #e2e8f0;
  cursor: zoom-in;
  transition: border-color 0.15s, transform 0.15s;
}
:deep(.exp-popup .exp-thumb:hover) { border-color: var(--primary); transform: scale(1.04); }
:deep(.exp-popup .exp-no-foto) {
  font-size: 10px;
  color: #cbd5e1;
  font-style: italic;
  padding: 4px 0;
}
:deep(.exp-popup .exp-foot) {
  display: flex;
  gap: 6px;
  margin-top: 12px;
  flex-shrink: 0;
}
:deep(.exp-popup .exp-btn-report) {
  flex: 1;
  text-align: center;
  text-decoration: none;
  padding: 9px 10px;
  border-radius: 8px;
  background: var(--c, var(--primary));
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}
:deep(.exp-popup .exp-btn-report:hover) { opacity: 0.9; }
:deep(.exp-popup .exp-btn-map) {
  padding: 9px 10px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  color: #64748b;
  font-size: 11px;
  font-weight: 600;
  text-decoration: none;
}

/* ─── Bottom sheet móvil ─── */
.exp-sheet-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9998;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: flex-end;
}
.exp-sheet {
  width: 100%;
  max-width: 520px;
  margin: 0 auto;
  background: var(--white);
  border-radius: 18px 18px 0 0;
  box-shadow: 0 -8px 30px rgba(0,0,0,0.25);
  max-height: 72vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.exp-sheet-handle {
  width: 44px;
  height: 4px;
  border-radius: 2px;
  background: #e2e8f0;
  margin: 8px auto 0;
  flex-shrink: 0;
}
.exp-sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px 10px;
  border-bottom: 1px solid var(--gray-100);
}
.exp-sheet-title { font-weight: 800; font-size: 15px; color: #0f172a; }
.exp-sheet-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
.btn-close-sheet {
  border: none;
  background: var(--gray-100);
  color: var(--gray-600);
  width: 30px;
  height: 30px;
  border-radius: 50%;
  font-size: 13px;
  cursor: pointer;
  flex-shrink: 0;
}
.exp-sheet-content {
  flex: 1;
  overflow-y: auto;
  padding: 14px 16px 16px;
  -webkit-overflow-scrolling: touch;
}

.map-foto-strip {
  position: absolute;
  bottom: 52px;
  left: 0;
  right: 0;
  background: transparent;
  padding: 8px 12px;
  z-index: 999;
  pointer-events: none;
}
.foto-strip-groups {
  display: flex;
  flex-direction: row;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 6px;
  scrollbar-width: none;
  pointer-events: auto;
}
.foto-strip-groups::-webkit-scrollbar { display: none; }

.naipe-card {
  flex-shrink: 0;
  width: 92px;
  padding: 8px 8px 6px;
  background: rgba(255,255,255,0.82);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,0.7);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  cursor: pointer;
  transition: opacity 0.2s, box-shadow 0.2s, transform 0.15s;
}
.naipe-card:hover { transform: translateY(-3px); box-shadow: 0 8px 20px rgba(0,0,0,0.22); }
.naipe-card.active {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.35), 0 8px 20px rgba(0,0,0,0.22);
}
.naipe-card.dimmed { opacity: 0.35; }

.naipe-deck {
  position: relative;
  width: 76px;
  height: 76px;
  margin: 0 auto;
}
.naipe-photo {
  position: absolute;
  top: 0;
  left: 0;
  width: 76px;
  height: 76px;
  border-radius: 9px;
  overflow: hidden;
  border: 2px solid var(--white);
  box-shadow: 0 2px 6px rgba(0,0,0,0.18);
  background: var(--gray-100);
}
.naipe-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.naipe-photo.n1 { z-index: 4; transform: rotate(0deg); }
.naipe-photo.n2 { z-index: 3; transform: rotate(-7deg) translate(-6px, 3px); }
.naipe-photo.n3 { z-index: 2; transform: rotate(6deg) translate(6px, 2px); }
.naipe-photo.n4 { z-index: 1; transform: rotate(0deg) translate(0, 8px) scale(0.96); opacity: 0.85; }
.naipe-placeholder {
  position: absolute;
  inset: 0;
  border-radius: 9px;
  background: var(--gray-100);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gray-400);
}
.naipe-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  z-index: 6;
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--primary);
  color: var(--white);
  font-size: 13px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(37, 99, 235, 0.4);
  border: 2px solid var(--white);
}
.naipe-suit {
  position: absolute;
  bottom: 4px;
  left: 4px;
  z-index: 6;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--primary);
  color: var(--white);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 4px rgba(0,0,0,0.25);
}
.naipe-name {
  margin-top: 6px;
  font-size: 10px;
  font-weight: 600;
  color: var(--gray-700);
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100%;
}

.map-focus-banner {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1001;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 200px);
  padding: 7px 12px;
  border-radius: 999px;
  background: rgba(255,255,255,0.92);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 4px 14px rgba(0,0,0,0.18);
  border: 1px solid rgba(37, 99, 235, 0.35);
  color: var(--primary);
}
.map-focus-name {
  font-size: 12px;
  font-weight: 700;
  color: var(--gray-800);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.map-focus-clear {
  border: none;
  border-radius: 999px;
  background: var(--primary);
  color: var(--white);
  font-size: 11px;
  font-weight: 700;
  padding: 5px 12px;
  cursor: pointer;
  flex-shrink: 0;
}
.map-focus-clear:hover { background: var(--primary-dark, #1d4ed8); }

.foto-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 99999;
  background: rgba(0,0,0,0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: zoom-in;
}
.foto-fullscreen-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  touch-action: none;
}
.foto-fullscreen-container img {
  max-width: 90vw;
  max-height: 90vh;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
}
.foto-fullscreen-badge {
  position: absolute;
  padding: 8px 14px;
  background: rgba(0,0,0,0.6);
  color: white;
  font-size: 13px;
  font-weight: 600;
  border-radius: 8px;
  pointer-events: none;
}
.foto-fullscreen-badge-tl {
  top: 16px;
  left: 16px;
}
.foto-fullscreen-badge-bc {
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  font-family: monospace;
  font-size: 12px;
}
@media (max-width: 768px) {
  .leaflet-map { height: 320px; }
  .foto-fullscreen-container img { max-width: 100vw; max-height: 80vh; }
}

.rea-theme { }
</style>