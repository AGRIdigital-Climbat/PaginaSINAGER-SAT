<template>
  <div class="mapa-avi">
    <SinbDetalleModal :visible="!!detalle" tipo="estacional" :item="detalle" @close="detalle = null" />
    <div v-if="cargandoGeo" class="mapa-avi-carga">
      <div class="mapa-avi-carga-mapa">
        <!-- chips fantasma SOBRE el mapa (mismo layout que los reales) -->
        <div class="mapa-avi-carga-chips">
          <span class="mapa-avi-carga-chip busca" />
          <span class="mapa-avi-carga-chip grupo" />
          <span class="mapa-avi-carga-chip grupo" />
          <span class="mapa-avi-carga-chip ico" />
          <span class="mapa-avi-carga-chip ico" />
        </div>
        <span class="mapa-avi-carga-fs" />
        <div class="mapa-avi-carga-center">
          <span class="mapa-avi-carga-ring" />
          <strong class="mapa-avi-carga-titulo">Cargando mapa de pronósticos…</strong>
          <span class="mapa-avi-carga-sub">343 municipios · coropleta + marcadores por comunidad</span>
        </div>
      </div>
    </div>

    <div v-else-if="errorGeo" class="empty-state">
      <p class="empty-state-title">No se pudo cargar el mapa</p>
      <p class="empty-state-text">{{ errorGeo }}</p>
      <p class="hint" style="margin-top:6px">Si el servidor está reiniciándose, espere unos segundos y vuelva a intentarlo.</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargarGeo">Reintentar</button>
    </div>

    <template v-else>
      <div ref="wrapEl" class="mapa-avi-wrap" :class="{ 'en-fullscreen': pantallaCompleta }">
        <!-- Botón pantalla completa sobre el mapa (mismo patrón que Digitales) -->
        <button v-if="!pantallaCompleta" type="button" class="mapa-avi-fs"
          title="Pantalla completa" aria-label="Pantalla completa" @click="alternarPantalla">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/>
          </svg>
        </button>
        <button v-else type="button" class="mapa-avi-fs"
          title="Salir pantalla completa" aria-label="Salir pantalla completa" @click="alternarPantalla">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M8 3v3a2 2 0 01-2 2H3m18 0h-3a2 2 0 01-2-2V3m0 18v-3a2 2 0 012-2h3M3 16h3a2 2 0 012 2v3"/>
          </svg>
        </button>

        <!-- Fila de controles SOBRE el mapa: buscador + encuadres -->
        <div class="mapa-avi-top">
          <div ref="buscaMunRef" class="mapa-avi-busca">
            <span class="mapa-avi-busca-ico" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
            </span>
            <input class="mapa-avi-busca-input" type="text" v-model="qMun" placeholder="Buscar municipio…"
              aria-label="Buscar municipio en el mapa" autocomplete="off"
              @focus="munAbierto = true" @input="munAbierto = true"
              @keydown.esc="munAbierto = false"
              @keydown.enter.prevent="municipiosFiltrados.length && elegirMunicipio(municipiosFiltrados[0])" />
            <button v-if="qMun" type="button" class="mapa-avi-busca-clear" aria-label="Limpiar búsqueda"
              @click="limpiarBusca">✕</button>
            <div v-if="munAbierto" class="mapa-avi-busca-drop">
              <template v-if="municipiosFiltrados.length">
                <button v-for="m in municipiosFiltrados" :key="m.id" type="button" class="mapa-avi-busca-item"
                  @mousedown.prevent @click="elegirMunicipio(m)">
                  <b>{{ m.nombre }}</b>
                  <span v-if="m.departamento">{{ m.departamento }}</span>
                </button>
              </template>
              <div v-else class="mapa-avi-busca-vacio">
                {{ qMun.trim() ? 'Sin resultados para «' + qMun.trim() + '»' : 'Escriba el nombre del municipio' }}
              </div>
            </div>
          </div>

          <!-- Controles compartidos del padre (chips de Estado) en la MISMA fila -->
          <slot name="controles" />

          <button type="button" class="mapa-avi-ibtn" :disabled="!tieneAlcance"
            :title="tituloAjustar" aria-label="Ajustar a mi municipio" @click="ajustarMio">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </button>
          <button type="button" class="mapa-avi-ibtn" title="Volver a la vista nacional"
            aria-label="Ver todo" @click="verTodo">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
              <line x1="8" y1="11" x2="14" y2="11"/>
            </svg>
          </button>
        </div>

        <!-- Coropleta municipal + marcadores por comunidad -->
        <div ref="mapEl" class="mapa-avi-mapa" />

        <div v-if="cargando" class="mapa-avi-carga-datos"><i />Cargando pronósticos…</div>
        <div v-else-if="error" class="mapa-avi-vacio err">No se pudieron cargar los pronósticos</div>
        <div v-else-if="!estacionales.length" class="mapa-avi-vacio">Sin pronósticos {{ estadoLabel }}</div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { comunidadesGeoJson } from '../../api/mapas'
import { mensajeError } from '../../api/env'
import { getMunicipiosGeoJson, disolverPor } from '../../../utils/geojsonCache'
import { colorConteo, COLORES_CONTEO, RANGOS_CONTEO } from '../../utils/escalaConteos'
import { useSinbAuthStore } from '../../stores/auth'
import SinbDetalleModal from '../modales/SinbDetalleModal.vue'

/* ═══ Mapa nacional de PRONÓSTICOS DE LARGO PLAZO (estacionales) — réplica
     del diseño de Temporales/Avisos: coropleta por CANTIDAD de pronósticos
     en el municipio (gris sin datos · amarillo 1 · naranja 2–4 · rojo 5+),
     marcadores circulares índigo por COMUNIDAD y popup informativo con TODOS
     los campos que devuelve la API (cadena biocultural, contexto, bloques con
     escenarios, recomendaciones y observadores) — SIN botones: editar se
     gestiona en la pestaña Tabla. Fila glass de controles (buscador, selectores
     del padre, Ajustar a mi municipio, Ver todo) y pantalla completa. */

/** Fila seleccionada en el popup ("Ver más") → modal con toda la información. */
const detalle = ref<any | null>(null)

const props = withDefaults(
  defineProps<{
    estacionales: any[]
    cargando?: boolean
    error?: string
    estadoLabel?: string
  }>(),
  { cargando: false, error: '', estadoLabel: 'registrados' }
)

/* El municipio a encuadrar sale de la sesión del usuario logueado. */
const auth = useSinbAuthStore()
auth.asegurarCargado()

/* ─── Conteos y paletas ─── */
const SIN_DATOS = '#E5E7EB'
const PALETA_CATS = [
  '#DC2626', '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16', '#22C55E',
  '#14B8A6', '#0EA5E9', '#3B82F6', '#6366F1', '#A855F7', '#EC4899'
]
const CAT_SIN = '#64748B'

/* Color ÚNICO de los marcadores circulares: índigo (tono frío) para que nunca
   se confunda con la escala cálida de la coropleta (gris/amarillo/naranja/rojo). */
const COLOR_MARCADOR = '#4F46E5'

/** Categoría PRIMERA del estacional (pronosticos[].categoria_nombre) —
    colorea la tarjeta del popup; el popup lista todas las categorías. */
function nombreCat(a: any): string {
  const bloques = Array.isArray(a?.pronosticos) ? a.pronosticos : []
  for (const b of bloques) {
    const v = b?.categoria_nombre
    if (v != null && v !== '') return String(v)
  }
  return 'Sin categoría'
}

/** Categorías presentes (orden alfabético) → color estable por índice. */
const cats = computed(() => {
  const s = new Set(props.estacionales.map(nombreCat))
  return [...s].sort((a, b) => a.localeCompare(b, 'es'))
})

function colorCat(nombre: string): string {
  const i = cats.value.indexOf(nombre)
  if (i < 0) return CAT_SIN
  return PALETA_CATS[i % PALETA_CATS.length]
}

/** Pronósticos por municipio (clave = id_municipio). */
const conteos = computed(() => {
  const m = new Map<number, number>()
  for (const t of props.estacionales) {
    const id = Number(t?.id_municipio)
    if (Number.isFinite(id) && id > 0) m.set(id, (m.get(id) ?? 0) + 1)
  }
  return m
})

/* Coropleta: 6 tramos compartidos, bloques de 10 hasta 50 — utils/escalaConteos.ts.
   Paleta cálida sin azules/morados para no competir con el índigo del
   marcador circular. */
function colorMun(n: number): string {
  return colorConteo(n)
}

/* ─── Buscador de municipios + botones de encuadre (mismo diseño que Digitales) ─── */
const buscaMunRef = ref<HTMLElement | null>(null)
const qMun = ref('')
const munAbierto = ref(false)

function normTxt(v: any): string {
  return String(v ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

const municipiosGeo = computed(() => {
  if (!geoListo.value) return []
  return ((geo?.features ?? []) as any[])
    .map((f) => ({
      id: Number(f?.properties?.id),
      nombre: String(f?.properties?.nombre ?? ''),
      departamento: String(f?.properties?.departamento?.nombre ?? '')
    }))
    .filter((m) => Number.isFinite(m.id) && m.nombre)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
})

/** id_municipio → nombre (para la línea "Municipio:" del popup). */
const munPorId = computed(() => {
  const m = new Map<number, string>()
  for (const x of municipiosGeo.value) m.set(x.id, x.nombre)
  return m
})

const municipiosFiltrados = computed(() => {
  const q = normTxt(qMun.value.trim())
  const base = !q
    ? municipiosGeo.value
    : municipiosGeo.value.filter((m) => normTxt(m.nombre).includes(q) || normTxt(m.departamento).includes(q))
  return base.slice(0, 40)
})

function elegirMunicipio(m: { id: number; nombre: string }) {
  qMun.value = m.nombre
  munAbierto.value = false
  centrarMunicipio(m.id)
}

function verTodo() {
  qMun.value = ''
  munAbierto.value = false
  encajar('nacional')
}

const tieneAlcance = computed(() => Number(auth.idMunicipio) > 0 || Number(auth.idDepartamento) > 0)
const tituloAjustar = computed(() =>
  auth.municipioNombre
    ? `Encuadre sobre ${auth.municipioNombre}`
    : 'Su usuario no tiene municipio ni departamento asignado'
)

function ajustarMio() {
  qMun.value = auth.municipioNombre || ''
  munAbierto.value = false
  encajar('alcance')
}

function cerrarBuscaFuera(e: PointerEvent) {
  if (munAbierto.value && buscaMunRef.value && !buscaMunRef.value.contains(e.target as Node)) {
    munAbierto.value = false
  }
}

function limpiarBusca() {
  qMun.value = ''
  munAbierto.value = true
}

/* ─── Pantalla completa (mismo patrón que los mapas EDAN/Digitales) ─── */
const wrapEl = ref<HTMLElement | null>(null)
const pantallaCompleta = ref(false)

function alternarPantalla() {
  pantallaCompleta.value = !pantallaCompleta.value
  if (pantallaCompleta.value) {
    if (wrapEl.value) {
      wrapEl.value.style.cssText =
        'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:9999;border:0;border-radius:0'
      document.body.style.overflow = 'hidden'
      refrescarMapa()
    }
  } else {
    salirPantalla()
  }
}

function refrescarMapa() {
  setTimeout(() => map?.invalidateSize(), 100)
  setTimeout(() => map?.invalidateSize(), 300)
}

function salirPantalla() {
  wrapEl.value?.removeAttribute('style')
  document.body.style.overflow = ''
  pantallaCompleta.value = false
  refrescarMapa()
}

function teclaPantalla(e: KeyboardEvent) {
  if (e.key === 'Escape' && pantallaCompleta.value) salirPantalla()
}

/* ─── Formateo defensivo (mismos helpers que AvisosView) ─── */
function esc(v: any): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function fechaCorta(v: any) {
  if (!v) return '—'
  const s = String(v)
  try {
    const d = new Date(s)
    if (Number.isNaN(d.getTime())) return s.slice(0, 10)
    return d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch { return s }
}

function etiquetaEstado(e: any): string {
  const mapa: Record<string, string> = { EMITIDO: 'Emitido', EN_REVISION: 'En revisión', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado' }
  return mapa[String(e ?? '').toUpperCase()] || (e != null && e !== '' ? String(e) : 'Sin estado')
}

/** Sufijo de clase CSS del badge de estado (colores del popup). */
function claseEstado(e: any): string {
  const v = String(e ?? '').toUpperCase()
  if (v === 'ACEPTADO') return 'ace'
  if (v === 'RECHAZADO') return 'rec'
  if (v === 'EN_REVISION') return 'rev'
  return 'emi'
}

function etiquetaConfianza(c: any): string {
  const mapa: Record<string, string> = { ALTA: 'Alta', MEDIA: 'Media', BAJA: 'Baja' }
  return mapa[String(c ?? '').toUpperCase()] || '—'
}

/* Iconos SVG en línea (trazo) para las filas de datos del popup */
const ICO_TAG = '<svg viewBox="0 0 24 24"><path d="M20.6 13.4L12 22l-9-9V4h9l8.6 8.6z"/><circle cx="7.5" cy="7.5" r="1.3"/></svg>'
const ICO_CAL = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>'
const ICO_CONF = '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.4-3 8.3-7 9.6C8 19.3 5 15.4 5 11V6l7-3z"/><path d="M9 11.5l2 2 4-4"/></svg>'
const ICO_HASH = '<svg viewBox="0 0 24 24"><path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18"/></svg>'

/** Popup del marcador: SOLO lectura, con TODA la información de la API.
    Cabecera en degradado índigo con el NOMBRE de la comunidad protagonista
    (Municipio: X + chip del código INE) y, por estacional, una tarjeta con
    borde superior de color de categoría, chips de TODAS las categorías +
    badge de estado, el texto del observador destacado, todas las filas de
    datos con icono, la cadena biocultural, el contexto, los bloques con sus
    escenarios, las recomendaciones y la lista de observadores. */
function popupHtml(items: any[], nomCom = ''): string {
  /* Más reciente primero: la página 1 del carrusel es la fecha más nueva. */
  const ts = (x: any) => {
    const t = Date.parse(String(x?.fecha_emision ?? x?.fecha ?? ''))
    return Number.isNaN(t) ? 0 : t
  }
  const lista = [...items].sort((a, b) => ts(b) - ts(a))
  const first = lista[0] ?? {}
  const idMun = Number(first?.id_municipio)
  const mun = (Number.isFinite(idMun) ? munPorId.value.get(idMun) : '') ?? ''
  const cod = String(first?.codigo_comunidad ?? '')
  /* El NOMBRE de la comunidad es el protagonista; el municipio va en la línea
     secundaria y el código INE en su PROPIA línea (chip monoespaciado). */
  const titulo = nomCom || cod || 'Comunidad con pronóstico'
  const subHtml = mun ? `<span class="avi-pop-mun">Municipio: <b>${esc(mun)}</b></span>` : ''
  const ineHtml = nomCom && cod ? `<div class="avi-pop-ine">${esc(cod)}</div>` : ''

  const fila = (ico: string, label: string, valor: any, cls = '') =>
    `<li>${ico}<span>${esc(label)}</span><b class="${cls}">${esc(valor)}</b></li>`

  const cards = lista.map((a) => {
    const bloques = Array.isArray(a?.pronosticos) ? a.pronosticos : []
    const catsArr: string[] = bloques
      .map((b: any) => b?.categoria_nombre)
      .filter((v: any) => v != null && v !== '')
      .map((v: any) => String(v))
    const col = colorCat(nombreCat(a))
    const est = claseEstado(a?.estado)
    /* Confianza (estacional): vive en b.escenarios[] (spec 1.4.0). */
    const conf = bloques
      .flatMap((b: any) => (Array.isArray(b?.escenarios) ? b.escenarios : []))
      .map((s: any) => s?.confianza)
      .find((v: any) => v != null && v !== '')

    const chipsHtml = (catsArr.length ? catsArr : ['Sin categoría'])
      .map((n) => `<span class="avi-pop-chip"><i style="background:${esc(colorCat(n))}"></i><span>${esc(n)}</span></span>`)
      .join('')

    /* Resumen breve: sólo lo importante (todo el detalle vive en el modal). */
    const metaHtml =
      fila(ICO_TAG, 'Código', a?.codigo ?? '—') +
      fila(ICO_CAL, 'Emisión', fechaCorta(a?.fecha_emision)) +
      fila(ICO_CAL, 'Inicio', fechaCorta(a?.periodo_inicio)) +
      fila(ICO_CAL, 'Fin', fechaCorta(a?.periodo_fin)) +
      fila(ICO_CONF, 'Confianza', etiquetaConfianza(conf)) +
      fila(ICO_HASH, 'Tipo', a?.tipo_registro ?? '—')

    return (
      '<div class="avi-pop-card" style="--c:' + col + '">' +
      '<div class="avi-pop-card-top">' +
      `<div class="avi-pop-chips">${chipsHtml}</div>` +
      `<span class="avi-pop-est ${est}">${esc(etiquetaEstado(a?.estado))}</span>` +
      '</div>' +
      `<div class="avi-pop-msg">${esc(a?.texto_observador ?? '—')}</div>` +
      '<ul class="avi-pop-meta">' + metaHtml + '</ul>' +
      `<button type="button" class="avi-pop-ver" data-pop-detalle="${esc(String(a?.id ?? ''))}">Ver más</button>` +
      '</div>'
    )
  }).join('')

  /* Contador arriba (sólo con varias tarjetas) y botones ◀▶ a los costados
     del carrusel — el JS de popupopen los enlaza al scroll-snap. */
  const contHtml = lista.length > 1 ? `<b class="avi-pop-cont">1/${lista.length}</b>` : ''
  const navHtml =
    lista.length > 1
      ? '<button type="button" class="avi-pop-nav avi-pop-nav-l" data-pop-dir="-1" aria-label="Anterior">◀</button>' +
        '<button type="button" class="avi-pop-nav avi-pop-nav-r" data-pop-dir="1" aria-label="Siguiente">▶</button>'
      : ''

  return (
    '<div class="avi-pop">' +
    '<div class="avi-pop-head">' +
    `<div class="avi-pop-tit"><span class="avi-pop-nom">${esc(titulo)}</span>${contHtml}</div>` +
    (subHtml ? `<div class="avi-pop-sub">${subHtml}</div>` : '') +
    ineHtml +
    '</div>' +
    '<div class="avi-pop-body">' +
    navHtml +
    `<div class="avi-pop-list">${cards}</div>` +
    '</div>' +
    '</div>'
  )
}

/* ─── Leaflet (import dinámico, igual que SinbMapaDigitales) ─── */
/* Centra el popup en el viewport del mapa (reemplaza al autoPan de Leaflet):
   mide el popup ya posicionado y panea el mapa hasta que su centro coincida
   con el centro útil del viewport (bajo la fila glass, sobre el borde). */
function centrarPopup(popupEl: HTMLElement) {
  if (!map) return
  const cont = map.getContainer()
  const mr = cont.getBoundingClientRect()
  const pr = popupEl.getBoundingClientRect()
  if (!mr.width || !pr.width) return
  const safeTop = 110
  const cy = mr.height > safeTop + 80 ? (safeTop + mr.height - 24) / 2 : mr.height / 2
  const dx = (pr.left + pr.width / 2 - mr.left) - mr.width / 2
  const dy = (pr.top + pr.height / 2 - mr.top) - cy
  if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return
  map.panBy([dx, dy], { animate: true, duration: 0.3 })
}

const mapEl = ref<HTMLElement | null>(null)
let L: any = null
let map: any = null
let capaMun: any = null
let capaMarc: any = null
let leyendaEl: HTMLElement | null = null
let ro: ResizeObserver | null = null
const capas = new Map<number, any>()
let geo: any = null
const errorGeo = ref('')
const cargandoGeo = ref(true)
const geoListo = ref(false)

/** Geo cacheada (memoria + IndexedDB vía geojsonCache) con 3 reintentos. */
let geoCache: Promise<any> | null = null
function geoMunicipios() {
  if (!geoCache) {
    geoCache = (async () => {
      let ultimo: any = null
      for (let i = 0; i < 3; i++) {
        try {
          const g = await getMunicipiosGeoJson()
          if (g?.type !== 'FeatureCollection' || !Array.isArray(g?.features) || !g.features.length) {
            throw new Error('El GeoJSON de municipios vino vacío o en un formato inesperado')
          }
          return g
        } catch (e) {
          ultimo = e
          if (i < 2) await new Promise((r) => setTimeout(r, 700 * (i + 1)))
        }
      }
      throw ultimo
    })()
    geoCache.catch(() => { geoCache = null })
  }
  return geoCache
}

function estiloMun(f: any) {
  const id = Number(f?.properties?.id)
  const n = conteos.value.get(id) ?? 0
  return {
    fillColor: colorMun(n),
    color: '#FFFFFF',
    weight: 0.4,
    opacity: 0.9,
    fillOpacity: n > 0 ? 0.88 : 0.4
  }
}

/* ─── Resaltado: contorno GRUESO del municipio elegido (buscador / ajustar) ─── */
const RESALTE = { color: '#000000', weight: 3.5, opacity: 1 }
let munResaltado: number | null = null

function aplicarResalte(l: any) {
  try { l?.setStyle(RESALTE) } catch { /* capa removida */ }
}

function resaltarMunicipio(id: number) {
  if (munResaltado != null && munResaltado !== id) {
    const prev = capas.get(munResaltado)
    if (prev) { try { capaMun?.resetStyle(prev) } catch { /* ignore */ } }
  }
  munResaltado = id
  aplicarResalte(capas.get(id))
}

function quitarResaltado() {
  if (munResaltado == null) return
  const l = capas.get(munResaltado)
  if (l) { try { capaMun?.resetStyle(l) } catch { /* ignore */ } }
  munResaltado = null
}

/** Encuadre sobre un municipio (buscador): SIN popup ni marcador nuevo. */
function centrarMunicipio(id: number) {
  const l = capas.get(id)
  if (!map || !l) return
  try { map.closePopup() } catch { /* sin popup */ }
  resaltarMunicipio(id)
  try {
    map.fitBounds(l.getBounds(), { padding: [50, 50], maxZoom: 12 })
  } catch { /* bounds no disponibles */ }
}

/* ─── Marcadores por comunidad (coordenada real vía /sinb/mapa/comunidades/geojson) ─── */
const comCache = new Map<number, Promise<any>>()

function comunidadesDe(id: number): Promise<any> {
  let p = comCache.get(id)
  if (!p) {
    p = comunidadesGeoJson({ id_municipio: id })
    p.catch(() => comCache.delete(id))
    comCache.set(id, p)
  }
  return p
}

let marcGen = 0

async function refrescarMarcadores() {
  if (!map || !L || !capaMarc) return
  const gen = ++marcGen
  const lista = props.estacionales
  const ids = [...new Set(lista.map((t) => Number(t?.id_municipio)).filter((n) => Number.isFinite(n) && n > 0))]

  /* Coordenadas y NOMBRE de las comunidades de los municipios con datos */
  const coords = new Map<string, [number, number]>()
  const noms = new Map<string, string>()
  await Promise.all(ids.map(async (id) => {
    try {
      const g = await comunidadesDe(id)
      for (const f of (g?.features ?? [])) {
        const cod = String(f?.properties?.codigo_ine ?? '')
        const c = f?.geometry?.coordinates
        if (cod && Array.isArray(c) && c.length >= 2) coords.set(cod, [Number(c[1]), Number(c[0])])
        const nm = f?.properties?.nombre
        if (cod && nm) noms.set(cod, String(nm))
      }
    } catch { /* sin coords para ese municipio → fallback al centroide */ }
  }))
  if (gen !== marcGen || !map || !capaMarc) return

  /* Agrupa los pronósticos por comunidad (o por municipio si falta el código) */
  const grupos = new Map<string, { cod: string; idMun: number; items: any[] }>()
  for (const t of lista) {
    const idMun = Number(t?.id_municipio)
    const cod = String(t?.codigo_comunidad ?? '')
    if (!cod && !Number.isFinite(idMun)) continue
    const key = cod || `mun:${idMun}`
    let g = grupos.get(key)
    if (!g) { g = { cod, idMun, items: [] }; grupos.set(key, g) }
    g.items.push(t)
  }

  capaMarc.clearLayers()
  for (const g of grupos.values()) {
    let ll = g.cod ? coords.get(g.cod) : undefined
    if (!ll) {
      const lyr = capas.get(g.idMun)
      try { const b = lyr.getBounds(); ll = [b.getCenter().lat, b.getCenter().lng] } catch { /* sin bounds */ }
    }
    if (!ll) continue
    const n = g.items.length
    const nom = (g.cod ? noms.get(g.cod) : '') ?? ''
    const icon = L.divIcon({
      className: 'mapa-avi-marc-wrap',
      html:
        `<div class="mapa-avi-marc" style="background:${COLOR_MARCADOR}">` +
        (n > 1 ? `<span>${n}</span>` : '') +
        '</div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      popupAnchor: [0, -13]
    })
    const etiqueta = `${nom || g.cod || 'Comunidad'} — ${n} pronóstico${n === 1 ? '' : 's'}`
    const m = L.marker(ll, { icon, title: etiqueta, riseOnHover: true })
    /* Centrado propio (centrarPopup): el popup SIEMPRE aparece en el centro
       del viewport, por debajo de la fila glass de controles (buscador/chips)
       y nunca queda tapado ni recortado. keepInView es la red de seguridad. */
    m.bindPopup(popupHtml(g.items, nom), {
      maxWidth: 420,
      minWidth: 250,
      keepInView: true,
      autoPan: false
    })
    /* Popup: wizard ◀▶ (scroll-snap) + "Ver más" → modal de detalle.
       Guard por nodo: Leaflet reutiliza el elemento entre aperturas. */
    m.on('popupopen', () => {
      const root = m.getPopup()?.getElement?.()
      if (!root) return
      centrarPopup(root)
      if (root.dataset.popInit) return
      root.dataset.popInit = '1'
      const list = root.querySelector('.avi-pop-list')
      if (!list) return
      root.addEventListener('click', (ev: Event) => {
        const el = ev.target as HTMLElement
        const det = el?.closest?.('[data-pop-detalle]') as HTMLElement | null
        if (det) {
          const id = String(det.getAttribute('data-pop-detalle') ?? '')
          const it = g.items.find((x: any) => String(x?.id) === id)
          if (it) detalle.value = it
          return
        }
        const t = el?.closest?.('[data-pop-dir]') as HTMLElement | null
        if (!t) return
        list.scrollBy({ left: Number(t.getAttribute('data-pop-dir')) * list.clientWidth, behavior: 'smooth' })
      })
      const cont = root.querySelector('.avi-pop-cont')
      const total = root.querySelectorAll('.avi-pop-card').length
      if (!cont || total < 2) return
      const upd = () => {
        const w = list.clientWidth || 1
        const i = Math.max(0, Math.min(total - 1, Math.round(list.scrollLeft / w)))
        cont.textContent = `${i + 1}/${total}`
      }
      list.addEventListener('scroll', upd, { passive: true })
      upd()
    })
    m.addTo(capaMarc)
  }
}

/* ─── Leyenda (control de Leaflet, estilos globales .mapa-avi-leyenda) ─── */
function montarLeyenda() {
  if (!L || !map) return
  const ctrl = L.control({ position: 'bottomleft' })
  ctrl.onAdd = () => {
    const d = L.DomUtil.create('div', 'mapa-avi-leyenda')
    leyendaEl = d
    return d
  }
  ctrl.addTo(map)
  actualizarLeyenda()
}

function actualizarLeyenda() {
  if (!leyendaEl) return
  const escala: Array<[string, string]> = [
    [SIN_DATOS, 'Sin pronósticos'],
    ...COLORES_CONTEO.map((c, i): [string, string] => [c, RANGOS_CONTEO[i]])
  ]
  const catsHtml = `<li><i class="punto" style="background:${COLOR_MARCADOR}"></i><span>Comunidad con pronóstico</span></li>`
  leyendaEl.innerHTML =
    '<strong>Pronósticos por municipio</strong><ul>' +
    escala.map(([col, txt]) => `<li><i style="background:${col}"></i><span>${txt}</span></li>`).join('') +
    '</ul>' +
    `<strong class="seg">Marcador circular</strong><ul>${catsHtml}</ul>`
}

function pintar() {
  if (!L || !capaMun) return
  capas.forEach((lyr, id) => {
    try { lyr.setStyle(estiloMun({ properties: { id } })) } catch { /* capa removida */ }
  })
  if (munResaltado != null) aplicarResalte(capas.get(munResaltado))
  actualizarLeyenda()
}

/**
 * 'nacional' → Bolivia completa (encuadre por defecto).
 * 'alcance'  → el municipio de la sesión; sin municipio cae al departamento.
 */
function encajar(modo: 'alcance' | 'nacional') {
  if (!map || !L || !capaMun) return
  auth.asegurarCargado()
  const idMunicipio = Number(auth.idMunicipio)
  const idDepartamento = Number(auth.idDepartamento)
  try {
    if (modo === 'alcance') {
      if (Number.isFinite(idMunicipio) && idMunicipio > 0) {
        const l = capas.get(idMunicipio)
        if (l) {
          map.fitBounds(l.getBounds(), { padding: [60, 60] })
          resaltarMunicipio(idMunicipio)
          return
        }
      }
      if (Number.isFinite(idDepartamento) && idDepartamento > 0) {
        const b = L.latLngBounds([])
        geo?.features?.forEach((f: any) => {
          if (Number(f?.properties?.departamento?.id) !== idDepartamento) return
          const l = capas.get(Number(f?.properties?.id))
          if (l) b.extend(l.getBounds())
        })
        if (b.isValid()) { quitarResaltado(); map.fitBounds(b, { padding: [30, 30] }); return }
      }
    }
    quitarResaltado()
    const bounds = capaMun.getBounds()
    if (bounds?.isValid?.()) map.fitBounds(bounds, { padding: [16, 16] })
    else map.setView([-17.7833, -63.1821], 6)
  } catch { /* bounds no disponibles */ }
}

defineExpose({ encajar, centrarMunicipio })

async function iniciarMapa() {
  if (map) { map.invalidateSize(); return }
  L = await import('leaflet')
  await import('leaflet/dist/leaflet.css')
  await nextTick()
  if (!mapEl.value) return
  map = L.map(mapEl.value, { zoomControl: true, attributionControl: false })
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true }).addTo(map)

  capaMun = L.geoJSON(geo, {
    style: estiloMun,
    onEachFeature: (f: any, lyr: any) => {
      const id = Number(f?.properties?.id)
      capas.set(id, lyr)
      /* Hover: engrosar el contorno (sin popup: el clic vive en los marcadores) */
      lyr.on('mouseover', () => { try { lyr.setStyle({ weight: 2, color: '#0F172A' }) } catch { /* ignore */ } })
      lyr.on('mouseout', () => {
        try { lyr.setStyle(estiloMun(f)) } catch { /* ignore */ }
        if (munResaltado === id) aplicarResalte(lyr)
      })
    }
  }).addTo(map)

  /* Delimitación: contornos de departamento sin relleno (línea gruesa). */
  L.geoJSON(disolverPor(geo, 'departamento'), {
    style: () => ({ color: '#0F172A', weight: 1, opacity: 0.5, fill: false, interactive: false })
  }).addTo(map)

  capaMarc = L.layerGroup().addTo(map)

  montarLeyenda()

  ro = new ResizeObserver(() => map?.invalidateSize())
  ro.observe(mapEl.value)
  setTimeout(() => map?.invalidateSize(), 250)
}

/* Reintento automático: si la API está en 502/reinicio, espera 10 s (máx 3). */
const AUTO_MAX = 3
const AUTO_ESPERA = 10000
let autoReintentos = 0

async function cargarGeo() {
  errorGeo.value = ''
  cargandoGeo.value = true
  try {
    geo = await geoMunicipios()
    geoListo.value = true
    autoReintentos = 0
    cargandoGeo.value = false
  } catch (e) {
    if (autoReintentos < AUTO_MAX) {
      autoReintentos++
      setTimeout(() => { void cargarGeo() }, AUTO_ESPERA)
      return /* el esqueleto sigue visible mientras espera */
    }
    errorGeo.value = mensajeError(e)
    cargandoGeo.value = false
  }
}

async function asegurarMapa() {
  if (!geoListo.value || errorGeo.value || map) return
  await nextTick()
  if (!mapEl.value) return
  await iniciarMapa()
  pintar()
  void refrescarMarcadores()
  encajar('nacional') /* vista nacional para TODOS los roles */
}

watch(() => props.estacionales, () => {
  pintar()
  void refrescarMarcadores()
})

onMounted(() => {
  document.addEventListener('pointerdown', cerrarBuscaFuera)
  document.addEventListener('keydown', teclaPantalla)
  cargarGeo()
})

watch(geoListo, () => { void asegurarMapa() })

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', cerrarBuscaFuera)
  document.removeEventListener('keydown', teclaPantalla)
  if (pantallaCompleta.value) salirPantalla()
  ro?.disconnect()
  ro = null
  leyendaEl = null
  capas.clear()
  comCache.clear()
  marcGen++
  try { map?.remove() } catch { /* mapa ya destruido */ }
  map = null
  capaMun = null
  capaMarc = null
})
</script>

<style scoped>
/* ─── Estado de carga (esqueleto animado con el mismo layout real) ─── */
.mapa-avi-carga-mapa {
  position: relative;
  height: 560px;
  border: 1px solid var(--gray-200, #E5E7EB);
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(110deg, var(--gray-100, #F3F4F6) 32%, #FFFFFF 50%, var(--gray-100, #F3F4F6) 68%);
  background-size: 220% 100%;
  animation: avShimmer 1.5s ease-in-out infinite;
}
.mapa-avi-carga-mapa::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: linear-gradient(rgba(15, 23, 42, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(15, 23, 42, 0.05) 1px, transparent 1px);
  background-size: 56px 56px;
  pointer-events: none;
}
.mapa-avi-carga-chips { position: absolute; top: 10px; right: 56px; z-index: 3; display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.mapa-avi-carga-fs {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 3;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(110deg, var(--gray-200, #E5E7EB) 32%, #FFFFFF 50%, var(--gray-200, #E5E7EB) 68%);
  background-size: 220% 100%;
  animation: avShimmer 1.5s ease-in-out infinite;
}
.mapa-avi-carga-chip {
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.65);
  border: 1.5px solid rgba(148, 163, 184, 0.5);
  color: var(--gray-400, #9CA3AF);
  font-size: 12.5px;
  font-weight: 700;
  animation: avPulse 1.4s ease-in-out infinite;
}
.mapa-avi-carga-chip.busca { width: 210px; height: 34px; padding: 0; border-radius: 10px; }
.mapa-avi-carga-chip.grupo { width: 165px; height: 30px; padding: 0; }
.mapa-avi-carga-chip.ico { width: 36px; height: 36px; padding: 0; border-radius: 10px; }
.mapa-avi-carga-center {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
  padding: 0 20px;
}
.mapa-avi-carga-ring {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 4px solid rgba(15, 23, 42, 0.12);
  border-top-color: #0F172A;
  border-right-color: #0EA5E9;
  animation: avSpin 0.85s linear infinite;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.12);
}
.mapa-avi-carga-titulo { font-size: 17px; font-weight: 800; color: var(--gray-700, #374151); letter-spacing: -0.01em; }
.mapa-avi-carga-sub { font-size: 13px; font-weight: 600; color: var(--gray-400, #9CA3AF); }

@keyframes avShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
@keyframes avSpin { to { transform: rotate(360deg); } }
@keyframes avPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }

/* Pastilla sobre el mapa mientras llegan los datos / sin datos */
.mapa-avi-carga-datos,
.mapa-avi-vacio {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 700;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 16px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid var(--gray-200, #E5E7EB);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.18);
  font-size: 13px;
  font-weight: 700;
  color: var(--gray-700, #374151);
  pointer-events: none;
  max-width: 86%;
  text-align: center;
}
.mapa-avi-vacio { color: var(--gray-500, #6B7280); border-style: dashed; }
.mapa-avi-vacio.err { color: #B91C1C; border-color: #FECACA; background: #FEF2F2; }
.mapa-avi-carga-datos i {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: 2.5px solid rgba(15, 23, 42, 0.15);
  border-top-color: #0F172A;
  border-right-color: #0EA5E9;
  animation: avSpin 0.8s linear infinite;
}

@media (max-width: 720px) {
  .mapa-avi-carga-mapa { height: 440px; }
  .mapa-avi-carga-titulo { font-size: 15px; }
}
.mapa-avi-wrap { position: relative; border: 1px solid var(--gray-200, #E5E7EB); border-radius: 12px; overflow: hidden; }
.mapa-avi-mapa { position: relative; z-index: 0; height: 560px; width: 100%; background: var(--gray-100, #F3F4F6); }
.mapa-avi-wrap.en-fullscreen .mapa-avi-mapa { height: 100%; }

/* ─── Fila de controles SOBRE el mapa (buscador + encuadres) ─── */
.mapa-avi-top {
  position: absolute;
  top: 10px;
  right: 56px;
  left: 10px;
  z-index: 620;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  pointer-events: none;
}
.mapa-avi-top > * { pointer-events: auto; }

/* Buscador de municipios (glass) */
.mapa-avi-busca { position: relative; width: 210px; }
.mapa-avi-busca-ico {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  color: #64748B;
  pointer-events: none;
}
.mapa-avi-busca-input {
  width: 100%;
  height: 34px;
  padding: 0 30px 0 31px;
  border-radius: 10px;
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.18);
  font-size: 13px;
  font-weight: 700;
  color: #0F172A;
  outline: none;
  transition: background 0.15s, border-color 0.15s, box-shadow 0.15s;
}
.mapa-avi-busca-input::placeholder { color: #64748B; font-weight: 600; }
.mapa-avi-busca-clear {
  position: absolute;
  right: 7px;
  top: 50%;
  transform: translateY(-50%);
  width: 20px;
  height: 20px;
  border: 0;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.14);
  color: #334155;
  font-size: 11px;
  font-weight: 800;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s;
}
.mapa-avi-busca-clear:hover { background: rgba(15, 23, 42, 0.3); color: #0F172A; }
.mapa-avi-busca-input:focus {
  background: rgba(255, 255, 255, 0.96);
  border-color: #0EA5E9;
  box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2);
}
.mapa-avi-busca-drop {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 5;
  min-width: 230px;
  max-height: 300px;
  overflow-y: auto;
  padding: 4px;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.65);
  border-radius: 12px;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.24);
}
.mapa-avi-busca-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1px;
  width: 100%;
  padding: 7px 10px;
  border: 0;
  background: transparent;
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
}
.mapa-avi-busca-item:hover { background: #EFF6FF; }
.mapa-avi-busca-item b { font-size: 13px; font-weight: 700; color: #0F172A; }
.mapa-avi-busca-item span { font-size: 11.5px; color: #6B7280; }
.mapa-avi-busca-vacio { padding: 11px 10px; font-size: 12.5px; color: #9CA3AF; text-align: center; }

/* ─── Botón pantalla completa (arriba-derecha) ─── */
.mapa-avi-fs {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 630;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid var(--gray-200, #E5E7EB);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.15);
  color: var(--gray-700, #374151);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
}
.mapa-avi-fs:hover { background: #fff; transform: scale(1.05); }

/* Botones solo-icono de encuadre (Ajustar a mi municipio · Ver todo):
   mismo acabado glass que el botón de pantalla completa. */
.mapa-avi-ibtn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid var(--gray-200, #E5E7EB);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.15);
  color: var(--gray-700, #374151);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s, opacity 0.2s;
}
.mapa-avi-ibtn:hover:not(:disabled) { background: #fff; transform: scale(1.05); }
.mapa-avi-ibtn:disabled { opacity: 0.55; cursor: not-allowed; }

@media (max-width: 720px) {
  .mapa-avi-mapa { height: 440px; }
}
</style>

<!-- Estilos de Leaflet (leyenda, marcadores, popup): el HTML se inserta con
     JS fuera del alcance de los estilos scoped, así que van globales. -->
<style>
.mapa-avi-mapa .leaflet-interactive { cursor: default; }
.mapa-avi-mapa .leaflet-marker-icon { cursor: pointer; }

/* Leyenda (control bottomleft) */
.mapa-avi-leyenda {
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: 10px;
  padding: 9px 11px;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.15);
  font: 12px/1.4 system-ui, -apple-system, sans-serif;
  color: #0F172A;
  max-width: 220px;
  max-height: 45vh;
  overflow-y: auto;
}
.mapa-avi-leyenda strong { display: block; font-size: 12.5px; margin-bottom: 6px; }
.mapa-avi-leyenda strong.seg { margin-top: 8px; padding-top: 7px; border-top: 1px dashed #E5E7EB; }
.mapa-avi-leyenda ul { list-style: none; margin: 0; padding: 0; }
.mapa-avi-leyenda li { display: flex; align-items: center; gap: 7px; padding: 2px 0; }
.mapa-avi-leyenda li i { width: 15px; height: 11px; border-radius: 3px; border: 1px solid rgba(15, 23, 42, 0.15); flex: 0 0 auto; }
.mapa-avi-leyenda li i.punto { width: 13px; height: 13px; border-radius: 50%; }

/* Marcador circular de comunidad */
.mapa-avi-marc-wrap { background: none !important; border: 0 !important; }
.mapa-avi-marc {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2.5px solid #FFFFFF;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #FFFFFF;
  font: 800 11px/1 system-ui, -apple-system, sans-serif;
  transition: transform 0.12s ease;
}
.mapa-avi-marc:hover { transform: scale(1.15); }
.mapa-avi-marc span { text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45); }

/* ═══ Popup del marcador: solo lectura, con TODOS los datos de la API ═══
   Cabecera en degradado índigo con el NOMBRE de la comunidad protagonista
   (Municipio: X + chip con el código) y tarjetas por pronóstico con borde
   superior de color de categoría. */
/* ── Altura inteligente: el popup NUNCA se recorta — la cabecera queda fija
   y la lista de tarjetas hace scroll interno; además autoPan (arriba) lo
   mantiene siempre visible por debajo de la fila de controles. ── */
.avi-pop {
  font: 12.5px/1.5 system-ui, -apple-system, sans-serif;
  color: #0F172A;
  min-width: 250px;
  width: min(400px, calc(100vw - 44px));
  max-height: min(64vh, 420px);
  display: flex;
  flex-direction: column;
}
.avi-pop-head {
  flex: 0 0 auto;
  background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
  color: #fff;
  padding: 11px 13px 12px;
  border-radius: 11px 11px 0 0;
}
.avi-pop-tit { display: flex; align-items: center; gap: 8px; }
.avi-pop-nom {
  flex: 1;
  font-size: 16.5px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: 0.01em;
  overflow-wrap: anywhere;
  word-break: break-word;
  text-shadow: 0 1px 2px rgba(15, 23, 42, 0.25);
}
.avi-pop-sub {
  margin-top: 3px;
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
}
.avi-pop-sub .avi-pop-mun { color: rgba(255, 255, 255, 0.92); overflow-wrap: anywhere; }
.avi-pop-sub .avi-pop-mun b { font-weight: 700; color: #fff; }
.avi-pop-ine {
  display: inline-flex;
  align-items: center;
  margin-top: 7px;
  font: 600 11px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  letter-spacing: 0.05em;
  color: rgba(255, 255, 255, 0.78);
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 6px;
  padding: 4px 8px;
}

.avi-pop-list {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: row;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
  scroll-padding-left: 34px;
  padding: 11px 0 12px;
  gap: 0;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.avi-pop-list::-webkit-scrollbar { display: none; }
.avi-pop-card {
  background: #fff;
  border: 1px solid #E5E7EB;
  border-top: 3px solid var(--c, #94A3B8);
  border-radius: 10px;
  padding: 9px 10px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
  /* ViewPager: una tarjeta por página (margen 34px + basis = 100% del ancho);
     el canalón lateral deja libre la zona de las flechas ◀▶ */
  flex: 0 0 calc(100% - 68px);
  margin: 0 34px;
  scroll-snap-align: start;
  overflow-y: auto;
  overscroll-behavior: contain;
  min-height: 0;
  align-self: stretch;
}
.avi-pop-card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.avi-pop-chips { display: flex; flex-wrap: wrap; gap: 5px; min-width: 0; }
.avi-pop-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  background: #F1F5F9;
  border: 1px solid #E2E8F0;
  border-radius: 999px;
  padding: 3px 9px;
}
.avi-pop-chip i { width: 8px; height: 8px; border-radius: 50%; background: var(--c, #94A3B8); flex: 0 0 auto; }
.avi-pop-chip > span {
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #334155;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.avi-pop-est {
  flex: 0 0 auto;
  font-size: 10.5px;
  font-weight: 800;
  padding: 3px 9px;
  border-radius: 999px;
  letter-spacing: 0.03em;
}
.avi-pop-est.emi { background: #EEF2FF; color: #4338CA; }
.avi-pop-est.rev { background: #FEF3C7; color: #92400E; }
.avi-pop-est.ace { background: #10B981; color: #fff; }
.avi-pop-est.rec { background: #FEE2E2; color: #B91C1C; }

.avi-pop-msg {
  margin-top: 8px;
  background: #F8FAFC;
  border-left: 3px solid var(--c, #94A3B8);
  border-radius: 0 8px 8px 0;
  padding: 7px 9px;
  font-size: 13.5px;
  font-weight: 600;
  color: #1E293B;
  word-break: break-word;
}
.avi-pop-meta {
  list-style: none;
  margin: 8px 0 0;
  padding: 7px 0 0;
  border-top: 1px dashed #E5E7EB;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.avi-pop-meta li { display: flex; align-items: center; gap: 7px; font-size: 11.5px; }
.avi-pop-meta svg {
  width: 13px;
  height: 13px;
  flex: 0 0 auto;
  fill: none;
  stroke: #94A3B8;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.avi-pop-meta span { color: #64748B; min-width: 66px; flex: 0 0 auto; }
.avi-pop-meta b { margin-left: auto; color: #0F172A; font-weight: 700; text-align: right; word-break: break-word; }
.avi-pop-meta b.mono {
  font: 600 10.5px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: #475569;
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Observadores (viene ya en el GET /sinb/pronostico-largo) */
.avi-pop-obs {
  background: #F8FAFC;
  border: 1px solid #E2E8F0;
  border-radius: 10px;
  padding: 7px 9px 8px;
}
.avi-pop-obs strong {
  display: block;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748B;
  margin-bottom: 5px;
}
.avi-pop-obs ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
.avi-pop-obs li { display: flex; flex-direction: column; gap: 1px; font-size: 11.5px; }
.avi-pop-obs li b { color: #0F172A; font-weight: 700; overflow-wrap: anywhere; }
.avi-pop-obs li span { color: #64748B; }
.avi-pop-obs li em { color: #94A3B8; font-style: normal; font-size: 10.5px; }

/* "Ver más" → abre el modal con toda la información */
.avi-pop-ver {
  display: block;
  width: 100%;
  margin-top: 9px;
  padding: 7px 10px;
  border: 1px solid #C7D2FE;
  border-radius: 9px;
  background: linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%);
  color: #4F46E5;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.02em;
  cursor: pointer;
  text-align: center;
}
.avi-pop-ver:hover { background: #4F46E5; border-color: #4F46E5; color: #fff; }

/* ── Pager del popup (ViewPager): contador arriba + ◀▶ a los costados ── */
.avi-pop-body {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
}
.avi-pop-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 5;
  width: 25px;
  height: 25px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid #E2E8F0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.96);
  color: #4F46E5;
  font-size: 10px;
  line-height: 1;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.18);
}
.avi-pop-nav:hover { background: #EEF2FF; border-color: #C7D2FE; }
.avi-pop-nav-l { left: 5px; }
.avi-pop-nav-r { right: 5px; }
.avi-pop-cont {
  flex: 0 0 auto;
  margin-left: 2px;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 999px;
  padding: 3px 9px;
  white-space: nowrap;
}

.leaflet-popup-content-wrapper { border-radius: 12px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.2); }
.leaflet-popup-content { margin: 0; }
/* Más altura cuando el mapa está en pantalla completa; menos en pantallas
   pequeñas (el mapa baja a 380px) — siempre cabe por debajo de la fila glass. */
.mapa-avi-wrap.en-fullscreen .avi-pop { max-height: min(66vh, 620px); }
@media (max-width: 720px) { .avi-pop { max-height: min(60vh, 300px); } }
</style>
