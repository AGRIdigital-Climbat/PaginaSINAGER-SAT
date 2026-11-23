<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getMunicipiosGeoJson, disolverPor, filtrarGeoJson } from '../../utils/geojsonCache'
import { ESCALA_FIJA, COLORES_CALOR } from '../../composables/useMapaCalor'
import { fmtNum } from '../utils/columnas'
import { colorRiesgo, RIESGO } from '../utils/graficos'
import OndApiLink from './OndApiLink.vue'
import type { ValorGeo } from '../utils/geo'

/* ═══════════════════════════════════════════════════════════════════
   Mapa coroplético OND. Rescata el diseño de MapaCalorView.vue:
   contenedor con sombra/bordes, botón de PANTALLA COMPLETA flotante,
   leyenda inferior-izquierda, overlay de carga/estado y panel lateral
   de ranking clicable. Capa base: GeoJSON de municipios (público,
   cacheado en IndexedDB por utils/geojsonCache.ts).

   Modos:
     · 'num'     valores absolutos → rampa ámbar→rojo con cortes por
                 cuantiles de los datos presentes.
     · 'pct'     porcentajes 0–100 → rampa verde con clases fijas.
     · 'riesgo'  categorías alto/medio/bajo → colores fijos.
   Agrupación: municipios (por defecto) o departamentos (disuelve los
   polígonos con disolverPor), según `agrupar`.
   ═══════════════════════════════════════════════════════════════════ */

interface Marcador { id: number; titulo: string; lineas: string[] }

const props = withDefaults(defineProps<{
  titulo: string
  sub?: string
  modo?: 'num' | 'pct' | 'riesgo'
  /** Etiqueta de la métrica para leyenda/tooltip/popup. */
  unidad: string
  /** municipioId (o deptoId si agrupar='departamento') → valor numérico. */
  valores?: Map<number, ValorGeo>
  /** Segunda métrica (nunca sumada con la primera): alterna con el selector. */
  valoresAlt?: Map<number, ValorGeo>
  /** Etiqueta de la segunda métrica. */
  unidadAlt?: string
  /** municipioId → categoría de riesgo ('alto'|'medio'|'bajo'). */
  categorias?: Map<number, string>
  /** municipioId → líneas extra para el popup. */
  detalles?: Map<number, string[]>
  agrupar?: 'municipio' | 'departamento'
  /** Recorte territorial activo (barra de filtros): el mapa SOLO dibuja y
   *  encuadra sobre departamento/provincia/municipio seleccionados. */
  scope?: { idDepartamento?: number | null; idProvincia?: number | null; idMunicipio?: number | null }
  /** 'cuantiles' (por defecto) o 'fija' — esta última replica la escala
   *  del Mapa de Calor EDAN (0, 1–5, 6–10, …, 26–30, 31 o más). */
  escala?: 'cuantiles' | 'fija'
  topN?: number
  endpoint?: string
  query?: () => Record<string, any>
  /** Puntos extra (ej. solicitudes pendientes) dibujados sobre el choropleth. */
  marcadores?: Marcador[]
  textoVacio?: string
}>(), {
  modo: 'num', sub: '', valores: undefined, valoresAlt: undefined, unidadAlt: undefined, categorias: undefined, detalles: undefined,
  agrupar: 'municipio', scope: undefined, escala: 'cuantiles', topN: 10, endpoint: '', query: undefined, marcadores: undefined,
  textoVacio: 'Sin datos geográficos con los filtros actuales.'
})

/* ── Paletas ───────────────────────────────────────────────────────── */
const RAMP_NUM = ['#FEF3C7', '#FCD34D', '#F59E0B', '#DC2626', '#7F1D1D']
const RAMP_PCT = ['#D1FAE5', '#6EE7B7', '#10B981', '#047857']
const COL_SIN = '#e5e7eb'

const valorDe = (id: number): number | null => vals.value?.get(id)?.valor ?? null

/* ── Serie activa (afectadas / damnificadas — JAMÁS se suman) ──────── */
const seleccion = ref<'a' | 'b'>('a')
const tieneAlt = computed(() => props.modo === 'num' && !!props.valoresAlt)
const vals = computed(() => (seleccion.value === 'b' && props.valoresAlt) ? props.valoresAlt : props.valores)
const unidadAct = computed(() => (seleccion.value === 'b' && props.unidadAlt ? props.unidadAlt : props.unidad))

/* Cortes por cuantiles con números REDONDOS: cada corte sube al menor valor
   "nice" (1, 2, 2.5, 5 × 10ⁿ, mínimo 5). Así 485→500 y 2.105→2.500, pero la
   distribución real (muy sesgada) conserva separación entre clases. */
function niceCeil(x: number): number {
  if (x <= 0) return 0
  const exp = Math.floor(Math.log10(x))
  const base = Math.pow(10, exp)
  for (const m of [1, 2, 2.5, 5, 10]) if (x <= m * base) return m * base
  return 10 * base
}

const cortesNum = computed<number[]>(() => {
  if (props.modo !== 'num' || props.escala === 'fija') return []
  const vs = [...(vals.value?.values() || [])].map(v => v.valor).filter(v => v > 0).sort((a, b) => a - b)
  if (!vs.length) return []
  const q = (p: number) => vs[Math.min(vs.length - 1, Math.floor(p * (vs.length - 1)))]
  const c = [q(0.2), q(0.4), q(0.6), q(0.8)]
    .map(v => Math.max(5, niceCeil(v)))
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .sort((a, b) => a - b)
  return c
})

/* Escala FIJA (mapa de densidad): misma leyenda que MapaCalorView. */
function colorFijo(v: number): string {
  if (v <= 0) return COLORES_CALOR[0]
  let clase = 0
  for (const c of ESCALA_FIJA) { if (v > c) clase++; else break }
  return COLORES_CALOR[Math.min(1 + clase, COLORES_CALOR.length - 1)]
}

function colorPara(id: number): string {
  if (props.modo === 'riesgo') return colorRiesgo(props.categorias?.get(id))
  const v = valorDe(id)
  if (props.modo === 'pct') {
    if (v == null || v <= 0) return v === 0 ? '#f1f5f9' : COL_SIN
    if (v <= 25) return RAMP_PCT[0]
    if (v <= 50) return RAMP_PCT[1]
    if (v <= 75) return RAMP_PCT[2]
    return RAMP_PCT[3]
  }
  if (v == null || v <= 0) return props.escala === 'fija' ? COLORES_CALOR[0] : COL_SIN
  if (props.escala === 'fija') return colorFijo(v)
  const c = cortesNum.value
  for (let i = 0; i < c.length; i++) if (v <= c[i]) return RAMP_NUM[i]
  return RAMP_NUM[Math.min(c.length + 1, RAMP_NUM.length - 1)]
}

function textoValor(id: number): string {
  if (props.modo === 'riesgo') return props.categorias?.get(id) || 'sin dato'
  const v = valorDe(id)
  if (v == null) return 'sin dato'
  return props.modo === 'pct' ? `${v.toLocaleString('es-BO', { maximumFractionDigits: 1 })} %` : fmtNum(v)
}

/* ── Leyenda ───────────────────────────────────────────────────────── */
const leyenda = computed<Array<{ color: string; etiqueta: string }>>(() => {
  if (props.modo === 'riesgo') {
    const cuenta = (cat: string) => [...(props.categorias?.values() || [])].filter(c => c === cat).length
    return [
      { color: RIESGO.alto, etiqueta: `Alto (${cuenta('alto')})` },
      { color: RIESGO.medio, etiqueta: `Medio (${cuenta('medio') + cuenta('moderado')})` },
      { color: RIESGO.bajo, etiqueta: `Bajo (${cuenta('bajo')})` },
      { color: RIESGO.sin, etiqueta: 'Sin proyección' }
    ]
  }
  if (props.modo === 'pct') {
    return [
      { color: RAMP_PCT[0], etiqueta: '1 – 25 %' },
      { color: RAMP_PCT[1], etiqueta: '26 – 50 %' },
      { color: RAMP_PCT[2], etiqueta: '51 – 75 %' },
      { color: RAMP_PCT[3], etiqueta: '76 – 100 %' },
      { color: COL_SIN, etiqueta: 'Sin dato' }
    ]
  }
  const c = cortesNum.value
  const items = [{ color: COL_SIN, etiqueta: 'Sin dato' }]
  if (props.escala === 'fija') {
    /* Leyenda fija, casi idéntica a la del Mapa de Calor EDAN. */
    const fija = [{ color: COLORES_CALOR[0], etiqueta: '0 (sin registros)' }]
    let desde = 1
    for (let i = 0; i < ESCALA_FIJA.length; i++) {
      const hasta = ESCALA_FIJA[i]
      fija.push({ color: COLORES_CALOR[Math.min(1 + i, COLORES_CALOR.length - 1)], etiqueta: `${fmtNum(desde)} – ${fmtNum(hasta)}` })
      desde = hasta + 1
    }
    fija.push({ color: COLORES_CALOR[COLORES_CALOR.length - 1], etiqueta: `${fmtNum(desde)} o más` })
    return fija
  }
  if (!c.length) return items
  let desde = 1
  c.forEach((hasta, i) => { items.push({ color: RAMP_NUM[i], etiqueta: `${fmtNum(desde)} – ${fmtNum(hasta)}` }); desde = hasta + 1 })
  items.push({ color: RAMP_NUM[Math.min(c.length + 1, RAMP_NUM.length - 1)], etiqueta: `${fmtNum(desde)} o más` })
  return items
})

/* ── Panel de estadísticas + ranking (de la SERIE activa) ──────────── */
const total = computed(() => [...(vals.value?.values() || [])].reduce((s, v) => s + v.valor, 0))
const conDatos = computed(() => props.modo === 'riesgo'
  ? (props.categorias?.size || 0)
  : [...(vals.value?.values() || [])].filter(v => v.valor > 0).length)
const maximo = computed(() => Math.max(0, ...(vals.value?.size ? [...vals.value.values()].map(v => v.valor) : [0])))

const ranking = computed<ValorGeo[]>(() => {
  if (props.modo === 'riesgo') {
    /* En modo riesgo el ranking muestra recurrencia (si vino en extra) o conteo por nivel. */
    const niveles = new Map<string, ValorGeo>()
    for (const [id, cat] of props.categorias || []) {
      const vg = vals.value?.get(id)
      const k = cat || 'sin dato'
      const cur = niveles.get(k) || { id: 0, nombre: k.charAt(0).toUpperCase() + k.slice(1), valor: 0 }
      cur.valor += vg?.valor || 1
      niveles.set(k, cur)
    }
    return [...niveles.values()].sort((a, b) => b.valor - a.valor)
  }
  return [...(vals.value?.values() || [])].filter(v => v.valor > 0).sort((a, b) => b.valor - a.valor).slice(0, props.topN)
})

const hayDatos = computed(() => conDatos.value > 0)

/* ── Leaflet ───────────────────────────────────────────────────────── */
const mapWrap = ref<HTMLElement | null>(null)
const cont = ref<HTMLElement | null>(null)
const fullScreen = ref(false)
const cargando = ref(false)
const listo = ref(false)
const errorGeo = ref('')
let map: any = null
let L: any = null
let geoLayer: any = null
let markerLayer: any = null
let resizeObs: ResizeObserver | null = null
let encuadrado = false

function escHtml(s: any): string {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&gt;').replace(/>/g, '&quot;').replace(/"/g, '&quot;')
}

/** Id con el que se busca el valor: dpto si la capa está disuelta o si es
 *  vista por departamento (incluso sin disolver, p. ej. al aislar provincia). */
function lookupId(feature: any): number {
  const p = feature?.properties || {}
  if (props.agrupar === 'departamento') return Number(p.departamento?.id ?? p.id)
  return Number(p.id)
}

function estiloFeature(feature: any) {
  const id = lookupId(feature)
  const c = colorPara(id)
  /* En modo riesgo, el gris "sin proyección" se muestra tenue para no
     confundirse con niveles reales; en modos numéricos vale COL_SIN. */
  const sinDato = props.modo === 'riesgo' ? !(props.categorias?.get(id)) : c === COL_SIN
  return {
    color: '#000000', weight: 1, opacity: 1,
    fillColor: c,
    fillOpacity: sinDato ? 0.28 : 0.78
  }
}

function popupHtml(feature: any): string {
  const id = lookupId(feature)
  const nombre = vals.value?.get(id)?.nombre || feature?.properties?.nombre || `#${id}`
  const dep = feature?.properties?.departamento?.nombre || ''
  const det = (props.detalles?.get(id) || []).map((d: string) => `<div class="ondm-li">· ${escHtml(d)}</div>`).join('')
  return `<div class="ondm-pop"><strong>${escHtml(nombre)}</strong>` +
    (dep ? `<div class="ondm-sub">${escHtml(dep)}</div>` : '') +
    `<div class="ondm-vals"><b>${escHtml(textoValor(id))}</b> · ${escHtml(unidadAct.value)}</div>` +
    (det ? `<div class="ondm-det">${det}</div>` : '') +
    `</div>`
}

function scopeKey(): string {
  const s = props.scope
  return s ? `${s.idDepartamento ?? ''}|${s.idProvincia ?? ''}|${s.idMunicipio ?? ''}` : ''
}
let ultimoScopeKey = ''

function renderCapas(geo: any) {
  if (!map || !L) return

  /* Recorte territorial: si la barra de filtros llegó a dpto/provincia/
     municipio, el mapa deja de dibujar el país entero y se ajusta a él. */
  const s = props.scope
  const hayRecorte = !!(s && (s.idDepartamento != null || s.idProvincia != null || s.idMunicipio != null))
  let base = geo
  if (hayRecorte) {
    const f = filtrarGeoJson(geo, { idDepartamento: s?.idDepartamento ?? null, idProvincia: s?.idProvincia ?? null, idMunicipio: s?.idMunicipio ?? null })
    if (f?.features?.length) base = f
  }
  /* Con provincia/municipio aislados no tiene sentido disolver: se muestran
     los municipios reales (coloreados por su departamento en la vista deptal). */
  const disolver = props.agrupar === 'departamento' && s?.idProvincia == null && s?.idMunicipio == null
  const fc = disolver ? disolverPor(base, 'departamento') : base

  const sk = scopeKey()
  if (sk !== ultimoScopeKey) { encuadrado = false; ultimoScopeKey = sk }

  if (geoLayer) { map.removeLayer(geoLayer); geoLayer = null }
  if (markerLayer) { map.removeLayer(markerLayer); markerLayer = null }

  geoLayer = L.geoJSON(fc, {
    style: estiloFeature,
    onEachFeature: (feature: any, layer: any) => {
      const id = lookupId(feature)
      layer.bindTooltip(() => `<b>${escHtml(vals.value?.get(id)?.nombre || feature?.properties?.nombre || '#' + id)}</b> · ${escHtml(textoValor(id))}`,
        { sticky: true, direction: 'top', className: 'ondm-tip', opacity: 0.95 })
      layer.bindPopup(() => popupHtml(feature), { maxWidth: 320, className: 'ondm-popwrap' })
      layer.on('mouseover', (e: any) => { e.target.setStyle({ weight: 2.4, color: '#000000', opacity: 1 }) })
      layer.on('mouseout', (e: any) => { geoLayer.resetStyle(e.target) })
    }
  }).addTo(map)

  if (!encuadrado && !fullScreen.value && fc.features?.length) {
    const maxZ = s?.idMunicipio != null ? 11 : s?.idProvincia != null ? 9 : props.agrupar === 'departamento' ? 7 : 8
    try { map.fitBounds(geoLayer.getBounds(), { padding: [16, 16], maxZoom: maxZ }) } catch { /* noop */ }
    encuadrado = true
  }

  /* Marcadores (solicitudes pendientes, incidentes…) sobre el choropleth. */
  if (props.marcadores?.length) {
    markerLayer = L.layerGroup().addTo(map)
    const porId = new Map<number, any>()
    geoLayer.eachLayer((ly: any) => { const id = Number(ly?.feature?.properties?.id); if (id) porId.set(id, ly) })
    for (const m of props.marcadores) {
      const ly = porId.get(m.id)
      if (!ly) continue
      const centro = ly.getBounds().getCenter()
      L.circleMarker(centro, { radius: 7, color: '#7c2d12', weight: 1.5, fillColor: '#F97316', fillOpacity: 0.9 })
        .bindTooltip(`<b>${escHtml(m.titulo)}</b>`, { sticky: true, direction: 'top', className: 'ondm-tip' })
        .bindPopup(`<div class="ondm-pop"><strong>${escHtml(m.titulo)}</strong>${m.lineas.map(x => `<div class="ondm-li">· ${escHtml(x)}</div>`).join('')}</div>`)
        .addTo(markerLayer)
    }
  }
  listo.value = true
}

async function initMap() {
  if (!cont.value || map) return
  cargando.value = true
  errorGeo.value = ''
  try {
    L = await import('leaflet')
    await import('leaflet/dist/leaflet.css')
    map = L.map(cont.value, { zoomControl: true, scrollWheelZoom: true, attributionControl: true }).setView([-16.8, -64.7], 5)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true, attribution: '&copy; OpenStreetMap' }).addTo(map)
    resizeObs = new ResizeObserver(() => map?.invalidateSize())
    resizeObs.observe(cont.value)
    const geo = await getMunicipiosGeoJson()
    renderCapas(geo)
  } catch (e: any) {
    errorGeo.value = e?.message || 'No se pudo cargar la cartografía'
  } finally {
    cargando.value = false
  }
}

/* Al cambiar filtros/datos: repintar estilos. El geojson queda en la
   caché de memoria de utils/geojsonCache tras el primer fetch → barato. */
function repintar() {
  if (!map || !L || !listo.value) return
  getMunicipiosGeoJson().then(geo => { if (geo) renderCapas(geo) }).catch(() => {})
}

watch(() => [vals.value, props.categorias, props.detalles, props.marcadores, props.agrupar, props.modo,
  props.scope?.idDepartamento ?? null, props.scope?.idProvincia ?? null, props.scope?.idMunicipio ?? null], () => {
  if (listo.value) repintar()
})

function enfocar(id: number) {
  if (!geoLayer) return
  geoLayer.eachLayer((ly: any) => {
    const fid = Number(ly?.feature?.properties?.id)
    if (fid === id || lookupId(ly?.feature) === id) {
      try { map.fitBounds(ly.getBounds(), { padding: [50, 50], maxZoom: 11, animate: true }); ly.openPopup() } catch { /* noop */ }
    }
  })
}

/* ── Pantalla completa (mismo patrón que MapaCalorView) ────────────── */
function toggleFullScreen() {
  fullScreen.value = !fullScreen.value
  if (fullScreen.value) {
    if (mapWrap.value) {
      mapWrap.value.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:9999;border-radius:0'
      document.body.style.overflow = 'hidden'
      setTimeout(() => { if (map) { map.invalidateSize(); if (geoLayer) map.fitBounds(geoLayer.getBounds(), { padding: [24, 24] }) } }, 120)
    }
  } else {
    mapWrap.value?.removeAttribute('style')
    document.body.style.overflow = ''
    setTimeout(() => map?.invalidateSize(), 120)
  }
}

onMounted(() => { nextTick(initMap) })
onBeforeUnmount(() => {
  if (fullScreen.value && mapWrap.value) { mapWrap.value.removeAttribute('style'); document.body.style.overflow = '' }
  resizeObs?.disconnect()
  map?.remove(); map = null
})
</script>

<template>
  <section class="ond-map-block">
    <header class="map-head">
      <div class="map-head-l">
        <h3>{{ titulo }}</h3>
        <span v-if="sub" class="map-sub">{{ sub }}</span>
      </div>
      <div class="map-head-r">
        <div v-if="tieneAlt" class="unit-switch" role="tablist" aria-label="Métrica del mapa">
          <button type="button" role="tab" :aria-selected="seleccion === 'a'" :class="{ active: seleccion === 'a' }" @click="seleccion = 'a'">{{ unidad }}</button>
          <button type="button" role="tab" :aria-selected="seleccion === 'b'" :class="{ active: seleccion === 'b' }" @click="seleccion = 'b'">{{ unidadAlt }}</button>
        </div>
        <OndApiLink v-if="endpoint" :endpoint="endpoint" :query="query" />
      </div>
    </header>

    <div class="map-body" :class="{ 'es-full': fullScreen }">
      <div ref="mapWrap" class="ond-map-wrap">
        <button class="btn-fullscreen-overlay" @click="toggleFullScreen" :title="fullScreen ? 'Salir pantalla completa' : 'Pantalla completa'">
          <svg v-if="!fullScreen" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/></svg>
          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3v3a2 2 0 01-2 2H3m18 0h-3a2 2 0 01-2-2V3m0 18v-3a2 2 0 012-2h3M3 16h3a2 2 0 012 2v3"/></svg>
        </button>

        <div ref="cont" class="leaflet-map"></div>

        <div v-if="listo" class="ondm-legend">
          <div class="legend-title">{{ unidadAct }}</div>
          <div v-for="(c, i) in leyenda" :key="i" class="legend-item">
            <span class="legend-swatch" :style="{ background: c.color }"></span>
            <span>{{ c.etiqueta }}</span>
          </div>
        </div>

        <div v-if="cargando" class="map-loading-overlay">
          <div class="loading-spinner"></div>
          <span>Cargando cartografía…</span>
        </div>

        <div v-if="errorGeo" class="map-error-overlay">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          {{ errorGeo }}
        </div>

        <div v-if="listo && !hayDatos" class="ondm-empty">{{ textoVacio }}</div>
      </div>

      <aside class="ond-rank">
        <div class="panel-stats">
          <div class="stat-card stat-total">
            <span class="stat-num">{{ modo === 'riesgo' ? conDatos : fmtNum(total) }}</span>
            <span class="stat-tag">{{ modo === 'riesgo' ? 'Municipios proyectados' : unidadAct }}</span>
          </div>
          <div class="stat-row">
            <div class="stat-card">
              <span class="stat-num">{{ conDatos }}</span>
              <span class="stat-tag">{{ agrupar === 'departamento' ? 'Dptos. con datos' : 'Municipios con datos' }}</span>
            </div>
            <div class="stat-card" v-if="modo !== 'riesgo'">
              <span class="stat-num">{{ fmtNum(maximo) }}</span>
              <span class="stat-tag">Máximo</span>
            </div>
          </div>
        </div>

        <h4 class="panel-title">{{ modo === 'riesgo' ? 'Niveles de riesgo' : 'Top ' + topN }}</h4>
        <div v-if="!ranking.length" class="panel-empty">Sin datos para el ranking.</div>
        <div v-else class="ranking-list">
          <div v-for="(r, i) in ranking" :key="r.id + '-' + r.nombre" class="ranking-row" @click="enfocar(r.id)" :title="`Ver ${r.nombre} en el mapa`">
            <span class="ranking-pos">{{ i + 1 }}</span>
            <span class="ranking-dot" :style="{ background: modo === 'riesgo' ? colorRiesgo(r.nombre) : colorPara(r.id) }"></span>
            <span class="ranking-name">{{ r.nombre }}</span>
            <span class="ranking-track"><span class="ranking-fill" :style="{ width: (maximo ? Math.min(100, (r.valor / maximo) * 100) : 0) + '%', background: modo === 'riesgo' ? colorRiesgo(r.nombre) : colorPara(r.id) }"></span></span>
            <span class="ranking-count">{{ modo === 'riesgo' ? fmtNum(r.valor) : fmtNum(r.valor) }}</span>
          </div>
        </div>

        <p v-if="marcadores && marcadores.length" class="panel-note">
          ● Los puntos naranjas marcan municipios con solicitudes de asistencia pendientes.
        </p>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.ond-map-block { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; margin-bottom: 14px; }
.map-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.map-head-r { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
/* Conmutador de métrica: mismo diseño del unit-switch de Censo 2024. */
.unit-switch {
  display: inline-flex; flex-wrap: wrap; gap: 2px; background: var(--gray-100, #f1f5f9);
  border-radius: 9px; padding: 3px; border: 1px solid var(--gray-200, #e2e8f0);
  align-self: flex-start;
}
.unit-switch button {
  border: none; background: none; padding: 6px 10px; border-radius: 7px;
  font-size: 12px; font-weight: 600; color: var(--gray-500, #64748b); cursor: pointer;
  transition: background 0.2s, color 0.2s, box-shadow 0.2s; white-space: nowrap;
}
.unit-switch button:hover { color: var(--gray-800, #1e293b); }
.unit-switch button.active {
  background: var(--white, #fff); color: var(--primary, #1A365D); box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12);
}
.map-head-l { display: flex; flex-direction: column; gap: 1px; }
.map-head-l h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
.map-sub { font-size: 11px; color: var(--gray-500, #64748b); }

.map-body { display: flex; gap: 14px; }
.ond-map-wrap {
  position: relative; flex: 1; min-width: 0; min-height: 430px;
  border-radius: 10px; overflow: hidden;
  border: 1px solid var(--gray-200, #e2e8f0); box-shadow: 0 4px 14px rgba(15, 23, 42, .08); background: #fff;
}
.leaflet-map { width: 100%; height: 100%; position: absolute; inset: 0; z-index: 1; }
:deep(.leaflet-container) { width: 100%; height: 100%; font: inherit; }

.btn-fullscreen-overlay {
  position: absolute; top: 12px; right: 12px; z-index: 1001;
  width: 36px; height: 36px; border-radius: 10px;
  background: rgba(255,255,255,.9); backdrop-filter: blur(8px);
  border: 1px solid var(--gray-200, #e2e8f0); box-shadow: 0 2px 8px rgba(0,0,0,.15);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: background .2s, transform .2s; color: #334155;
}
.btn-fullscreen-overlay:hover { background: #fff; transform: scale(1.05); }

.ondm-legend {
  position: absolute; left: 12px; bottom: 12px; z-index: 1000;
  background: rgba(255,255,255,.92); backdrop-filter: blur(8px);
  border: 1px solid var(--gray-200, #e2e8f0); border-radius: 10px;
  box-shadow: 0 4px 12px rgba(0,0,0,.15); padding: 10px 12px;
  display: flex; flex-direction: column; gap: 5px; max-width: 240px;
}
.legend-title { font-size: 11px; font-weight: 800; color: var(--gray-800, #1e293b); margin-bottom: 2px; }
.legend-item { display: flex; align-items: center; gap: 8px; font-size: 11.5px; color: var(--gray-600, #475569); }
.legend-swatch { width: 16px; height: 16px; border-radius: 4px; border: 1px solid rgba(0,0,0,.15); flex-shrink: 0; }

.map-loading-overlay {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 10px; background: rgba(248,250,252,.85); z-index: 10; font-size: 13px; font-weight: 600; color: var(--gray-600, #475569);
}
.loading-spinner { width: 28px; height: 28px; border: 3px solid #cbd5e1; border-top-color: var(--primary, #1A365D); border-radius: 50%; animation: spin .8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.map-error-overlay { position: absolute; top: 56px; left: 50%; transform: translateX(-50%); z-index: 1200; display: flex; gap: 8px; align-items: center; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; font-size: 12px; font-weight: 600; border-radius: 9px; padding: 8px 14px; }
.ondm-empty { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); z-index: 1100; background: rgba(255,251,235,.95); border: 1px solid #fde68a; color: #92400e; font-size: 12px; font-weight: 700; border-radius: 999px; padding: 6px 14px; }

.ond-rank {
  width: 300px; flex-shrink: 0; max-height: 520px; overflow-y: auto;
  background: #fff; border: 1px solid var(--gray-200, #e2e8f0);
  border-radius: 12px; padding: 14px;
  display: flex; flex-direction: column; gap: 12px;
}
.panel-stats { display: flex; flex-direction: column; gap: 8px; }
.stat-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.stat-card { background: #f8fafc; border: 1px solid #f1f5f9; border-radius: 10px; padding: 10px 12px; text-align: center; }
.stat-total { background: linear-gradient(135deg, #fff7ed, #fff); border-color: #fed7aa; }
.stat-num { display: block; font-size: 21px; font-weight: 800; color: var(--gray-900, #0f172a); }
.stat-tag { display: block; font-size: 10.5px; color: var(--gray-500, #64748b); margin-top: 2px; line-height: 1.3; }
.panel-title { font-size: 13px; font-weight: 800; color: var(--gray-800, #1e293b); margin: 0; }
.panel-empty { font-size: 12.5px; color: var(--gray-400, #94a3b8); text-align: center; padding: 12px 0; }
.ranking-list { display: flex; flex-direction: column; gap: 8px; }
.ranking-row { display: flex; align-items: center; gap: 8px; cursor: pointer; padding: 4px; border-radius: 8px; }
.ranking-row:hover { background: #f8fafc; }
.ranking-pos { font-size: 11px; font-weight: 800; color: var(--gray-400, #94a3b8); width: 16px; text-align: right; flex-shrink: 0; }
.ranking-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; border: 1px solid rgba(0,0,0,.12); }
.ranking-name { font-size: 12px; font-weight: 600; color: var(--gray-700, #334155); flex: 0 1 92px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ranking-track { flex: 1; height: 7px; background: #f1f5f9; border-radius: 999px; overflow: hidden; }
.ranking-fill { display: block; height: 100%; border-radius: 999px; transition: width .4s ease; }
.ranking-count { font-size: 12px; font-weight: 800; color: var(--gray-900, #0f172a); font-family: monospace; min-width: 30px; text-align: right; }
.panel-note { font-size: 10.5px; color: var(--gray-400, #94a3b8); line-height: 1.5; margin: 0; }

@media (max-width: 1100px) {
  .map-body { flex-direction: column; }
  .ond-rank { width: 100%; max-height: none; }
}

/* Sin rectángulo de foco al hacer clic en polígonos (misma solución que
   MapaCalorView / CensoPoblacionView: el navegador pinta un outline sobre
   el <path> SVG enfocado — feo sobre el choropleth). */
:deep(.leaflet-interactive:focus) { outline: none; }
:deep(.leaflet-container:focus) { outline: none; }
:deep(path.leaflet-interactive:focus) { outline: none; }
.ond-map-wrap :deep(.leaflet-interactive) { outline: none !important; }
.ond-map-wrap :deep(.leaflet-interactive.leaflet-active) { outline: none; }
</style>

<style>
/* Estilos de tooltip/popup de Leaflet (fuera de scoped porque el DOM lo crea Leaflet). */
.ondm-tip { border-radius: 8px !important; border: 1px solid #e2e8f0 !important; box-shadow: 0 4px 14px rgba(15,23,42,.14) !important; font-size: 12px !important; padding: 5px 10px !important; }
.ondm-popwrap .leaflet-popup-content-wrapper { border-radius: 10px; box-shadow: 0 8px 28px rgba(15,23,42,.2); }
.ondm-popwrap .leaflet-popup-content { margin: 11px 14px; font-size: 12.5px; }
.ondm-pop strong { font-size: 13.5px; color: #0f172a; }
.ondm-sub { font-size: 11px; color: #64748b; margin: 1px 0 3px; }
.ondm-vals { margin-top: 2px; color: #334155; }
.ondm-vals b { color: #b45309; font-size: 13px; }
.ondm-det { margin-top: 6px; border-top: 1px dashed #e2e8f0; padding-top: 5px; display: flex; flex-direction: column; gap: 2px; }
.ondm-li { font-size: 11.5px; color: #475569; }
</style>
