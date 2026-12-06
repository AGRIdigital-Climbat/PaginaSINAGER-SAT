<template>
  <div class="calor-page">
    <!-- ═══════ FILTROS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group filtro-ano">
          <label>Año</label>
          <select v-model.number="ano" class="input">
            <option v-for="a in anos" :key="a" :value="a">{{ a }}</option>
          </select>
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
            <select v-model="filtroMun" @change="programarRecalculo" class="input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </template>
        <div class="filtro-group" v-else>
          <label>{{ alcanceGeo === 'departamento' ? 'Departamento' : 'Municipio' }}</label>
          <input type="text" class="input" :value="alcanceGeo === 'departamento' ? auth.departamentoNombre ?? '' : auth.municipioNombre ?? ''" disabled />
        </div>
        <div class="filtro-group">
          <label>Tipo Evento</label>
          <select v-model="filtroTipoEvento" @change="programarRecalculo" class="input">
            <option :value="null">Todos</option>
            <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">{{ t.nombre }}</option>
          </select>
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="clearFiltros" title="Limpiar filtros">Limpiar</button>
        </div>
      </div>
    </div>

    <div class="calor-body">
      <!-- ═══════ MAPA ═══════ -->
      <div ref="calorMapWrap" class="calor-map-wrap">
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
        
        <div ref="mapContainer" class="leaflet-map"></div>

        <!-- Leyenda de colores -->
        <div v-if="mapReady" class="calor-legend">
          <div class="legend-title">{{ metricaLabel }} · {{ ano }}</div>
          <div v-for="(c, i) in leyenda" :key="i" class="legend-item">
            <span class="legend-swatch" :style="{ background: c.color }"></span>
            <span>{{ c.etiqueta }}</span>
          </div>
        </div>

        <div v-if="mapLoading" class="map-loading-overlay">
          <div class="loading-spinner" style="width:28px;height:28px"></div>
          <span>Cargando mapa...</span>
        </div>
        <div v-if="mapReady && !mapLoading && totalRegistros === 0" class="empty-state-map">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <p class="empty-state-title">Sin registros</p>
          <p class="empty-state-text">No hay {{ metricaLabelLower }} en {{ ano }} con los filtros seleccionados</p>
        </div>
      </div>

      <!-- ═══════ PANEL RANKING ═══════ -->
      <aside class="calor-panel">
        <div class="panel-stats">
          <div class="stat-card stat-total">
            <span class="stat-num">{{ totalRegistros }}</span>
            <span class="stat-tag">{{ metricaLabel }} en {{ ano }}</span>
          </div>
          <div class="stat-row">
            <div class="stat-card">
              <span class="stat-num">{{ municipiosConDatos }}</span>
              <span class="stat-tag">Municipios con registros</span>
            </div>
            <div class="stat-card">
              <span class="stat-num">{{ maxCount }}</span>
              <span class="stat-tag">Máximo por municipio</span>
            </div>
          </div>
        </div>

        <h4 class="panel-title">Top municipios</h4>
        <div v-if="!ranking.length" class="panel-empty">Sin datos para mostrar.</div>
        <div v-else class="ranking-list">
          <div v-for="(r, i) in ranking" :key="r.id" class="ranking-row" @click="enfocarMunicipio(r.id)" :title="`Ver ${r.nombre} en el mapa`">
            <span class="ranking-pos">{{ i + 1 }}</span>
            <span class="ranking-dot" :style="{ background: r.color }"></span>
            <span class="ranking-name">{{ r.nombre }}</span>
            <div class="ranking-track">
              <div class="ranking-fill" :style="{ width: pctBarra(r.count), background: r.color }"></div>
            </div>
            <span class="ranking-count">{{ r.count }}</span>
          </div>
        </div>
        <p class="panel-note">Escala fija: 1–5, 6–10, 11–15, 16–20, 21–25, 26–30 y 31 o más. Gris = sin registros.</p>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { useCatalogosStore } from '../stores/catalogos'
import { useDashboardEdanStore } from '../stores/dashboardEdan'
import { useEdanStore } from '../stores/edan'
import { getMunicipiosGeoJson, filtrarGeoJson, type GeoScope } from '../utils/geojsonCache'
import { useMapaCalor, type MetricaCalor, type ClaseLeyenda } from '../composables/useMapaCalor'
import { rutaDetalle } from '../composables/useMapaCalor'

const router = useRouter()

const auth = useAuthStore()
const catalogos = useCatalogosStore()
const dash = useDashboardEdanStore()
const edan = useEdanStore()
const calor = useMapaCalor()

/* ─── Filtros (métrica fija: EDAN consolidados) ─── */
const metrica: MetricaCalor = 'consolidados'
const ano = ref<number>(new Date().getFullYear())
const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroTipoEvento = ref<number | null>(null)

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

const scopeGeo = computed<GeoScope>(() => {
  if (alcanceGeo.value === 'municipio') return { idMunicipio: auth.idMunicipio }
  if (alcanceGeo.value === 'departamento') return { idDepartamento: auth.idDepartamento }
  return {
    idDepartamento: filtroDepto.value ?? null,
    idProvincia: filtroProv.value ?? null,
    idMunicipio: filtroMun.value ?? null
  }
})

const anos = computed(() => calor.anosDisponibles(metrica))

const metricaLabel = computed(() => 'EDAN consolidados')
const metricaLabelLower = computed(() => 'consolidados')
const unidad = computed(() => 'EDAN')

/* ─── Conteos + registros (listado del popup) ─── */
const filtrosCalor = computed(() => ({
  idDepartamento: alcanceGeo.value === 'nacional' ? filtroDepto.value : (alcanceGeo.value === 'departamento' ? auth.idDepartamento : null),
  idProvincia: alcanceGeo.value === 'nacional' ? filtroProv.value : null,
  idMunicipio: alcanceGeo.value === 'nacional' ? filtroMun.value : null,
  idTipoEvento: filtroTipoEvento.value
}))

const conteos = computed(() => calor.conteosPorMunicipio(metrica, ano.value, filtrosCalor.value))
const registros = computed(() => calor.registrosPorMunicipio(metrica, ano.value, filtrosCalor.value))

const cortes = computed(() => calor.calcularCortes([...conteos.value.values()].map(c => c.count)))
const maxCount = computed(() => {
  let m = 0
  conteos.value.forEach(c => { if (c.count > m) m = c.count })
  return m
})
const totalRegistros = computed(() => {
  let t = 0
  conteos.value.forEach(c => { t += c.count })
  return t
})
const municipiosConDatos = computed(() => conteos.value.size)

const leyenda = computed<ClaseLeyenda[]>(() => calor.construirLeyenda(cortes.value, maxCount.value))

const ranking = computed(() => {
  return [...conteos.value.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
    .map(r => ({ ...r, nombre: nombresGeo.value.get(r.id) || r.nombre, color: calor.colorPara(r.count, cortes.value) }))
})

function pctBarra(count: number): string {
  if (!maxCount.value) return '0%'
  return `${Math.max(4, Math.round((count / maxCount.value) * 100))}%`
}

/* ─── Filtros: cascada + debounce ─── */
let debounceCalor: ReturnType<typeof setTimeout> | null = null
function programarRecalculo() {
  // Los cambios de alcance (depto/prov/mun) reconstruyen vía el watcher de scopeGeo.
  // Aquí solo repintamos (tipo evento, etc.): sin tocar el GeoJSON cacheado.
  if (debounceCalor) clearTimeout(debounceCalor)
  debounceCalor = setTimeout(() => { actualizarEstilos() }, 350)
}

async function onDeptoChange() {
  filtroProv.value = null
  filtroMun.value = null
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
  programarRecalculo()
}
async function onProvChange() {
  filtroMun.value = null
  if (filtroProv.value && filtroDepto.value) await catalogos.fetchMunicipios(filtroProv.value, filtroDepto.value)
  programarRecalculo()
}
function clearFiltros() {
  filtroDepto.value = null
  filtroProv.value = null
  filtroMun.value = null
  filtroTipoEvento.value = null
  ano.value = new Date().getFullYear()
  programarRecalculo()
}

/* ─── Mapa Leaflet ─── */
const mapContainer = ref<HTMLDivElement | null>(null)
const calorMapWrap = ref<HTMLElement | null>(null)
const fullScreen = ref(false)
let mapInstance: any = null

/** Alterna el modo pantalla completa. */
function toggleFullScreen() {
  fullScreen.value = !fullScreen.value
  if (fullScreen.value) {
    if (calorMapWrap.value) {
      calorMapWrap.value.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:9999'
      document.body.style.overflow = 'hidden'
      setTimeout(() => { if (mapInstance) mapInstance.invalidateSize() }, 100)
    }
  } else {
    if (calorMapWrap.value) {
      calorMapWrap.value.removeAttribute('style')
    }
    document.body.style.overflow = ''
    setTimeout(() => { if (mapInstance) mapInstance.invalidateSize() }, 100)
  }
}

const mapLoading = ref(false)
const mapReady = ref(false)
let leafletLib: any = null
let capaMunicipios: any = null
let geoCache: any = null
/** id municipio → nombre real (del GeoJSON de los 343 municipios). */
const nombresGeo = ref<Map<number, string>>(new Map())

function countDe(idMun: number): number {
  return conteos.value.get(idMun)?.count ?? 0
}

function nombreDe(feature: any, idMun: number): string {
  return nombresGeo.value.get(idMun) || conteos.value.get(idMun)?.nombre || feature?.properties?.nombre || `Municipio ${idMun}`
}

function estiloFeature(feature: any) {
  const id = Number(feature?.properties?.id)
  const count = countDe(id)
  const sel = seleccionadoId.value === id
  return {
    color: sel ? '#1d4ed8' : '#475569',
    weight: sel ? 3 : 0.6,
    opacity: sel ? 0.9 : 0.55,
    fillColor: calor.colorPara(count, cortes.value),
    fillOpacity: count > 0 ? 0.75 : 0.35
  }
}

/* ─── Municipio resaltado (clic en polígono o ranking) ─── */
const seleccionadoId = ref<number | null>(null)

function resaltar(id: number, layer: any = null) {
  seleccionadoId.value = id
  actualizarEstilos()
  if (layer && mapInstance) {
    try {
      mapInstance.fitBounds(layer.getBounds(), { padding: [60, 60], maxZoom: 11, animate: true })
    } catch { /* noop */ }
  }
}

function quitarResaltado() {
  if (seleccionadoId.value == null) return
  seleccionadoId.value = null
  actualizarEstilos()
}

function escHtml(s: any): string {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const MESES_CURTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/**
 * Fecha del evento TAL CUAL la manda la API (YYYY-MM-DD...): se corta el
 * string por posición. Sin `new Date`, sin `toLocaleDateString`, sin zona
 * horaria — nada que pueda mover el día ni el año.
 */
function fechaCortaCalor(f: any): string {
  if (!f) return ''
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(f))
  if (!m) return String(f)
  const mes = MESES_CURTOS[Number(m[2]) - 1]
  return mes ? `${m[3]} ${mes} ${m[1]}` : `${m[3]}/${m[2]}/${m[1]}`
}

/** Popup: cabecera + listado de consolidados con link al detalle. */
function popupHtml(feature: any): string {
  const id = Number(feature?.properties?.id)
  const count = countDe(id)
  const nombre = nombreDe(feature, id)
  const depto = feature?.properties?.departamento?.nombre || ''
  const prov = feature?.properties?.provincia?.nombre || ''
  const ubica = [prov, depto].filter(Boolean).join(' · ')
  const items = registros.value.get(id)?.items || []
  const MAX = 6
  const visibles = items.slice(0, MAX)
  const filas = visibles.map(r => {
    const fecha = fechaCortaCalor(r.fecha)
    const tipo = r.tipo ? ` · ${escHtml(r.tipo)}` : ''
    return `<a href="#" class="calor-link-detalle" data-id="${r.id}" title="Abrir consolidado #${r.id}">` +
      `<span class="calor-link-cod">${escHtml(r.codigo)}</span>` +
      `<span class="calor-link-meta">${fecha}${tipo}</span></a>`
  }).join('')
  const resto = items.length > MAX ? `<div class="calor-link-mas">y ${items.length - MAX} más…</div>` : ''
  const lista = items.length
    ? `<div class="calor-lista">${filas}${resto}</div>`
    : `<div class="calor-lista-vacia">Sin registros listados.</div>`
  return `<div class="calor-popup"><strong>${escHtml(nombre)}</strong>` +
    (ubica ? `<div class="calor-popup-sub">${escHtml(ubica)}</div>` : '') +
    `<div class="calor-popup-count"><b>${count}</b> ${unidad.value} · ${ano.value}</div>${lista}</div>`
}

/** Delegación de clics en los links del popup (HTML crudo de Leaflet). */
function onCalorPopupClick(ev: Event) {
  const target = (ev.target as HTMLElement)?.closest?.('.calor-link-detalle') as HTMLElement | null
  if (!target) return
  ev.preventDefault()
  ev.stopPropagation()
  const id = Number(target.getAttribute('data-id'))
  if (id) router.push(rutaDetalle(metrica, id))
}

async function refrescarCapa() {
  if (!mapInstance || !leafletLib || !capaMunicipios) return
  try {
    // El GeoJSON viene de caché (memoria + IndexedDB): sin red en refrescos.
    if (!geoCache) geoCache = await getMunicipiosGeoJson()
    // Pobla el mapa id → nombre desde el GeoJSON (el consolidado no trae nombre).
    const nom = new Map<number, string>()
    for (const f of geoCache?.features ?? []) {
      const id = Number(f?.properties?.id)
      if (id && f?.properties?.nombre) nom.set(id, String(f.properties.nombre))
    }
    nombresGeo.value = nom
    capaMunicipios.clearLayers()
    const recorte = filtrarGeoJson(geoCache, scopeGeo.value)
    capaMunicipios.addData(recorte)
    actualizarEstilos()
    try {
      const bounds = capaMunicipios.getBounds()
      // Encuadre nacional: si es Bolivia completa, padding mayor y zoom de país;
      // si es un recorte (depto/prov/mun), enmarca ese recorte con detalle.
      const esNacional = scopeGeo.value.idDepartamento == null && scopeGeo.value.idProvincia == null && scopeGeo.value.idMunicipio == null
      if (bounds && bounds.isValid()) {
        mapInstance.fitBounds(bounds, {
          padding: esNacional ? [24, 24] : [50, 50],
          maxZoom: esNacional ? 7 : 11,
          animate: true
        })
      }
    } catch { /* noop */ }
  } catch (e) {
    console.error('[MapaCalor] refrescarCapa:', e)
  }
}

/**
 * Repintado rápido: solo actualiza el color de cada polígono ya cargado.
 * No re-descarga ni re-parses el GeoJSON, no reconstruye capas.
 */
function actualizarEstilos() {
  if (!capaMunicipios) return
  capaMunicipios.eachLayer((layer: any) => {
    try { layer.setStyle(estiloFeature(layer.feature)) } catch { /* noop */ }
  })
}

function enfocarMunicipio(idMun: number) {
  if (!mapInstance || !capaMunicipios) return
  let found: any = null
  capaMunicipios.eachLayer((layer: any) => {
    if (Number(layer?.feature?.properties?.id) === idMun) found = layer
  })
  if (!found) return
  resaltar(idMun, found)
  try { found.openPopup() } catch { /* noop */ }
}

async function initMap() {
  if (!mapContainer.value || mapInstance) return
  const L: any = await import('leaflet')
  await import('leaflet/dist/leaflet.css')
  leafletLib = L

  await nextTick()
  if (!mapContainer.value) return

  const map = L.map(mapContainer.value, {
    center: [-17.7833, -63.1821],
    zoom: 6,
    zoomControl: true,
    attributionControl: false
  })
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true }).addTo(map)

  capaMunicipios = L.geoJSON(null, {
    style: (f: any) => estiloFeature(f),
    onEachFeature: (feature: any, layer: any) => {
      const id = Number(feature?.properties?.id)
      layer.bindTooltip(() => `${nombreDe(feature, id)} · <b>${countDe(id)}</b>`, {
        direction: 'top', offset: [0, -6], opacity: 0.92, sticky: true
      })
      layer.bindPopup(() => popupHtml(feature), { maxWidth: 300, maxHeight: 320 })
      layer.on('click', () => resaltar(id, layer))
      layer.on('popupclose', () => quitarResaltado())
    }
  }).addTo(map)

  mapInstance = map
  await refrescarCapa()
  mapReady.value = true
  setTimeout(() => map.invalidateSize(), 300)
}

onMounted(async () => {
  mapLoading.value = true
  document.addEventListener('click', onCalorPopupClick, true)
  try {
    if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
    if (!catalogos.tiposEvento.length) await catalogos.fetchCatalogs()
    if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
      filtroDepto.value = auth.idDepartamento
      await catalogos.fetchProvincias(auth.idDepartamento)
    }
    await Promise.allSettled([
      dash.localidadDocs.length ? Promise.resolve() : dash.fetchSecciones(true),
      edan.consolidadosTodos.length ? Promise.resolve() : edan.loadConsolidadosTodos()
    ])
    if (!anos.value.includes(ano.value)) ano.value = anos.value[0] ?? new Date().getFullYear()
    await nextTick()
    await initMap()
  } catch (e) {
    console.error('[MapaCalor] onMounted:', e)
  } finally {
    mapLoading.value = false
  }
})

onBeforeUnmount(() => {
  if (debounceCalor) clearTimeout(debounceCalor)
  document.removeEventListener('click', onCalorPopupClick, true)
  if (mapInstance) { mapInstance.remove(); mapInstance = null }
})

/* Datos (año/filtros) → solo repinta. Scope geográfico → reconstruye. */
watch([ano, conteos], () => { actualizarEstilos() })
watch(scopeGeo, () => { void refrescarCapa() })
</script>

<style scoped>
.calor-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  gap: 14px;
  width: 100%;
}

/* ─── Filtros ─── */
.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 14px 20px;
  box-shadow: var(--shadow-sm);
  flex-shrink: 0;
}
.filtros-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
.filtro-group { display: flex; flex-direction: column; gap: 4px; min-width: 140px; flex: 1; }
.filtro-group label { font-size: 11px; font-weight: 600; color: var(--gray-500); text-transform: uppercase; letter-spacing: 0.5px; }
.filtro-group .input {
  padding: 8px 12px; border: 1px solid var(--gray-200); border-radius: var(--radius-md);
  font-size: 13px; background: var(--white); color: var(--gray-800);
}
.filtro-group .input:focus { border-color: var(--primary); outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,.1); }
.filtro-group .input:disabled { background: var(--gray-100); color: var(--gray-400); cursor: not-allowed; }
.filtro-ano { max-width: 130px; }
.filtros-actions { display: flex; align-items: flex-end; padding-bottom: 2px; }

/* ─── Cuerpo: mapa + panel ─── */
.calor-body { flex: 1; min-height: 0; display: flex; gap: 14px; }
.calor-map-wrap {
  position: relative; flex: 1; min-width: 0; min-height: 420px;
  border-radius: var(--radius-md); overflow: hidden;
  border: 1px solid var(--gray-200); box-shadow: var(--shadow-md); background: var(--white);
}
.leaflet-map { width: 100%; height: 100%; position: relative; z-index: 1; }
:deep(.leaflet-container) { width: 100%; height: 100%; }

/* ─── Leyenda ─── */
.calor-legend {
  position: absolute; left: 12px; bottom: 12px; z-index: 1000;
  background: rgba(255,255,255,.92); backdrop-filter: blur(8px);
  border: 1px solid var(--gray-200); border-radius: var(--radius-md);
  box-shadow: 0 4px 12px rgba(0,0,0,.15); padding: 10px 12px;
  display: flex; flex-direction: column; gap: 5px; max-width: 240px;
}
.legend-title { font-size: 11px; font-weight: 800; color: var(--gray-800); margin-bottom: 2px; }
.legend-item { display: flex; align-items: center; gap: 8px; font-size: 11.5px; color: var(--gray-600); }
.legend-swatch { width: 16px; height: 16px; border-radius: 4px; border: 1px solid rgba(0,0,0,.15); flex-shrink: 0; }

.map-loading-overlay {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; background: rgba(254,242,242,.85); z-index: 10;
  font-size: 13px; font-weight: 600; color: var(--gray-600);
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

.empty-state-map {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: rgba(248,250,252,.75); z-index: 500; color: var(--gray-400); pointer-events: none;
}
.empty-state-map svg { opacity: .5; margin-bottom: 12px; }
.empty-state-title { font-size: 16px; font-weight: 600; color: var(--gray-600); margin-bottom: 4px; }
.empty-state-text { font-size: 13px; color: var(--gray-500); }

/* ─── Panel ranking ─── */
.calor-panel {
  width: 300px; flex-shrink: 0; overflow-y: auto;
  background: var(--white); border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg); padding: 16px;
  display: flex; flex-direction: column; gap: 12px;
}
.panel-stats { display: flex; flex-direction: column; gap: 8px; }
.stat-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.stat-card { background: var(--gray-50); border: 1px solid var(--gray-100); border-radius: 10px; padding: 10px 12px; text-align: center; }
.stat-total { background: linear-gradient(135deg, var(--primary-50), #fff); border-color: var(--primary-100, #dbeafe); }
.stat-num { display: block; font-size: 22px; font-weight: 800; color: var(--gray-900); }
.stat-tag { display: block; font-size: 10.5px; color: var(--gray-500); margin-top: 2px; line-height: 1.3; }
.panel-title { font-size: 13px; font-weight: 800; color: var(--gray-800); margin: 0; }
.panel-empty { font-size: 12.5px; color: var(--gray-400); text-align: center; padding: 12px 0; }
.ranking-list { display: flex; flex-direction: column; gap: 8px; }
.ranking-row { display: flex; align-items: center; gap: 8px; cursor: pointer; padding: 4px; border-radius: 8px; }
.ranking-row:hover { background: var(--gray-50); }
.ranking-pos { font-size: 11px; font-weight: 800; color: var(--gray-400); width: 16px; text-align: right; flex-shrink: 0; }
.ranking-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; border: 1px solid rgba(0,0,0,.12); }
.ranking-name { font-size: 12px; font-weight: 600; color: var(--gray-700); flex: 0 1 90px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ranking-track { flex: 1; height: 7px; background: var(--gray-100); border-radius: 999px; overflow: hidden; }
.ranking-fill { height: 100%; border-radius: 999px; transition: width .4s ease; }
.ranking-count { font-size: 12px; font-weight: 800; color: var(--gray-900); font-family: monospace; min-width: 28px; text-align: right; }
.panel-note { font-size: 10.5px; color: var(--gray-400); line-height: 1.5; margin: 0; }

/* ─── Sin rectángulo de foco al hacer clic en polígonos ─── */
:deep(.leaflet-interactive:focus) { outline: none; }
:deep(.leaflet-container:focus) { outline: none; }
:deep(path.leaflet-interactive:focus) { outline: none; }

/* ─── Popup con listado de consolidados ─── */
:deep(.calor-popup) { font-family: Inter, system-ui, sans-serif; font-size: 12px; color: #0f172a; min-width: 200px; }
:deep(.calor-popup-sub) { font-size: 10.5px; color: #64748b; margin-top: 1px; }
:deep(.calor-popup-count) { margin-top: 6px; font-size: 12px; padding-bottom: 6px; border-bottom: 1px solid #eef2f7; }
:deep(.calor-popup-count b) { font-size: 15px; }
:deep(.calor-lista) { display: flex; flex-direction: column; max-height: 180px; overflow-y: auto; margin-top: 4px; }
:deep(.calor-link-detalle) {
  display: flex; flex-direction: column; gap: 1px; padding: 6px 8px;
  border-radius: 8px; text-decoration: none; cursor: pointer;
}
:deep(.calor-link-detalle:hover) { background: #eff6ff; }
:deep(.calor-link-cod) { font-size: 12px; font-weight: 700; color: #1d4ed8; }
:deep(.calor-link-meta) { font-size: 10.5px; color: #64748b; }
:deep(.calor-link-mas) { font-size: 11px; color: #94a3b8; padding: 4px 8px; }
:deep(.calor-lista-vacia) { font-size: 11.5px; color: #94a3b8; padding: 6px 8px; }

@media (max-width: 1024px) {
  .calor-body { flex-direction: column; overflow-y: auto; }
  .calor-map-wrap { min-height: 380px; flex: none; height: 46vh; }
  .calor-panel { width: 100%; overflow: visible; }
}
@media (max-width: 768px) {
  .filtro-group { min-width: 100%; }
  .filtro-ano { max-width: none; }
}
</style>
