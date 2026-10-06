<template>
  <div class="mapa-dig">
    <div v-if="cargandoGeo" class="mapa-dig-carga">
      <div class="mapa-dig-carga-mapa">
        <!-- badges de fecha fantasma SOBRE el mapa (mismo layout que los reales) -->
        <div class="mapa-dig-carga-fecha">
          <span class="mapa-dig-pie-lab">Día</span>
          <span v-for="n in 16" :key="n" class="mapa-dig-carga-badge" />
        </div>
        <!-- menú + controles fantasma (mismo layout que los reales) -->
        <div class="mapa-dig-carga-chips">
          <span class="mapa-dig-carga-chip busca" />
          <span class="mapa-dig-carga-chip">Ajustar a mi municipio</span>
          <span class="mapa-dig-carga-chip">Ver todo</span>
          <span class="mapa-dig-carga-chip">Menú: Temp. máxima ▾</span>
        </div>
        <!-- botón pantalla completa fantasma (mismo layout que el real) -->
        <span class="mapa-dig-carga-fs" />
        <div class="mapa-dig-carga-center">
          <span class="mapa-dig-carga-ring" />
          <strong class="mapa-dig-carga-titulo">Cargando mapa nacional…</strong>
          <span class="mapa-dig-carga-sub">343 municipios · coropleta de 16 días · Open-Meteo</span>
        </div>
      </div>
    </div>

    <div v-else-if="error || errorGeo" class="empty-state">
      <p class="empty-state-title">No se pudo cargar el mapa</p>
      <p class="empty-state-text">{{ errorGeo || error }}</p>
      <p class="hint" style="margin-top:6px">Si el servidor está reiniciándose, espere unos segundos y vuelva a intentarlo.</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px"
        @click="errorGeo ? cargarGeo() : emit('reintentar')">Reintentar</button>
    </div>

    <template v-else>
      <div ref="wrapEl" class="mapa-dig-wrap" :class="{ 'en-fullscreen': pantallaCompleta }">
        <!-- Botón pantalla completa sobre el mapa (mismo patrón que los mapas EDAN) -->
        <button v-if="!pantallaCompleta" type="button" class="mapa-dig-fs"
          title="Pantalla completa" aria-label="Pantalla completa" @click="alternarPantalla">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/>
          </svg>
        </button>
        <button v-else type="button" class="mapa-dig-fs"
          title="Salir pantalla completa" aria-label="Salir pantalla completa" @click="alternarPantalla">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M8 3v3a2 2 0 01-2 2H3m18 0h-3a2 2 0 01-2-2V3m0 18v-3a2 2 0 012-2h3M3 16h3a2 2 0 012 2v3"/>
          </svg>
        </button>

        <!-- Fila de controles SOBRE el mapa: buscador, encuadres y menú -->
        <div class="mapa-dig-top">
          <!-- Buscador de municipios: al elegir uno se centra el mapa SIN
               abrir el popup ni el modal (sólo al hacer click en el polígono) -->
          <div ref="buscaMunRef" class="mapa-dig-busca">
            <span class="mapa-dig-busca-ico" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>
            </span>
            <input class="mapa-dig-busca-input" type="text" v-model="qMun" placeholder="Buscar municipio…"
              aria-label="Buscar municipio en el mapa" autocomplete="off"
              @focus="munAbierto = true" @input="munAbierto = true"
              @keydown.esc="munAbierto = false"
              @keydown.enter.prevent="municipiosFiltrados.length && elegirMunicipio(municipiosFiltrados[0])" />
            <button v-if="qMun" type="button" class="mapa-dig-busca-clear" aria-label="Limpiar búsqueda"
              @click="limpiarBusca">✕</button>
            <div v-if="munAbierto" class="mapa-dig-busca-drop">
              <template v-if="municipiosFiltrados.length">
                <button v-for="m in municipiosFiltrados" :key="m.id" type="button" class="mapa-dig-busca-item"
                  @mousedown.prevent @click="elegirMunicipio(m)">
                  <b>{{ m.nombre }}</b>
                  <span v-if="m.departamento">{{ m.departamento }}</span>
                </button>
              </template>
              <div v-else class="mapa-dig-busca-vacio">
                {{ qMun.trim() ? 'Sin resultados para «' + qMun.trim() + '»' : 'Escriba el nombre del municipio' }}
              </div>
            </div>
          </div>

          <button type="button" class="mapa-dig-chip" :disabled="!tieneAlcance"
            :title="tituloAjustar" @click="ajustarMio">Ajustar a mi municipio</button>
          <button type="button" class="mapa-dig-chip" title="Volver a la vista nacional"
            @click="verTodo">Ver todo</button>

          <!-- Variables: menú flotante estilo Meteoblue (botón + panel desplegable) -->
          <div ref="menuEl" class="mapa-dig-menu" :class="{ abierto: menuAbierto }">
            <button type="button" class="mapa-dig-menu-btn" aria-haspopup="listbox"
              :aria-expanded="menuAbierto" aria-label="Menú de variables del pronóstico"
              @click="menuAbierto = !menuAbierto">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>
              <span>Menú: {{ variable.label }}</span>
              <span class="mapa-dig-menu-caret">▾</span>
            </button>
            <div v-if="menuAbierto" class="mapa-dig-menu-panel" role="listbox" aria-label="Variable">
              <div class="mapa-dig-menu-cab">Seleccione una variable</div>
              <button v-for="v in VARIABLES" :key="v.key" type="button" role="option"
                class="mapa-dig-menu-item" :class="{ on: varSel === v.key }"
                :aria-selected="varSel === v.key" @click="seleccionar(v.key)">
                <span>{{ v.label }}</span>
                <span class="mapa-dig-menu-unit">{{ v.unit }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Coropleta: sólo polígonos (sin marcadores, sin puntos, sin círculos) -->
        <div ref="mapEl" class="mapa-dig-mapa" />

        <!-- El mapa se pinta en cuanto llega la geo; los datos llegan aparte -->
        <div v-if="cargando" class="mapa-dig-carga-datos"><i />Cargando datos del pronóstico…</div>

        <!-- Popup flotante PROPIO (no el tooltip de Leaflet, que se corta contra
             el overflow:hidden del contenedor): sigue al cursor y se encaja
             dentro del mapa para quedar SIEMPRE visible. -->
        <div v-show="popup.visible" ref="popupEl" class="mapa-dig-popup"
          :style="{ transform: `translate(${popup.x}px, ${popup.y}px)` }" v-html="popup.html" />

        <!-- Modal detallado por municipio (estilo app de clima, solo diario) -->
        <SinbMunicipioModal :visible="munSel != null" :municipio="munFeat" :filas="filasMun" :fecha-sel="fechaSel"
          @close="munSel = null" @seleccionar-fecha="(f) => { fechaSel = f }" />

        <!-- Badges de fecha SOBRE el mapa, en la parte INFERIOR, con scroll horizontal -->
        <div class="mapa-dig-fecha-overlay">
          <span class="mapa-dig-pie-lab">Día</span>
          <div class="mapa-dig-scroll">
            <button v-for="f in fechas" :key="f" type="button" class="mapa-dig-fecha"
              :class="{ on: fechaSel === f }" @click="fechaSel = f">
              <span class="mapa-dig-fecha-dia">{{ fechaCorta(f) }}</span>
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { municipiosSharedGeoJson } from '../../api/mapas'
import { mensajeError } from '../../api/env'
import { disolverPor } from '../../../utils/geojsonCache'
import { useSinbAuthStore } from '../../stores/auth'
import SinbMunicipioModal from './SinbMunicipioModal.vue'

/* ═══ Mapa nacional del PRONÓSTICO DIGITAL — coropleta (degradé) por municipio.

   Sólo se usan POLÍGONOS rellenados: no hay `pointToLayer`, `L.circleMarker`,
   `L.circle` ni heat (evitar puntos y círculos, pedido del usuario).
     · capa base      → polígonos de /shared/municipios/geojson (343 municipios)
     · degradé        → fillColor por rangos FIJOS meteorológicos (estilo
                        Meteoblue/WMO): temp 5 °C, lluvia mm, probabilidad %,
                        humedad (máx/mín), viento (calma celeste → rojo
                        oscuro), radiación, UV (OMS), ET
     · delimitación   → contornos de departamento con disolverPor(geo,'departamento')
     · encuadre       → SIEMPRE nacional al cargar (todos los roles); "Ver todo"
                        repite ese encuadre y "Ajustar a mi municipio" lleva al
                        municipio de la sesión (si no tiene, al departamento).

   Datos por municipio y día: `filas` con { id_municipio, fecha, tempMax, tempMin,
   precip, prob, humedad, humedadMin, viento, radiacion, uv, eto, municipio,
   departamento, provincia, sunrise, sunset }. La API /mapa devuelve 343 × 16 días. ═══ */

const props = withDefaults(
  defineProps<{
    filas: any[]
    cargando?: boolean
    error?: string
  }>(),
  { cargando: false, error: '' }
)

const emit = defineEmits<{ reintentar: [] }>()

/* El municipio a encuadrar SIEMPRE sale de la sesión del usuario logueado. */
const auth = useSinbAuthStore()
auth.asegurarCargado()

/** `rangos` = cortes FIJOS meteorológicos (no cuantiles): la clase sale de
    v < rangos[0] | rangos[0] ≤ v < rangos[1] | … | v ≥ rangos[último].
    Hay siempre paleta.length = rangos.length + 1 clases. */
interface Variable { key: string; label: string; unit: string; dec: number; rangos: number[]; paleta: string[] }

/* Paletas fijas (orden de valor bajo → alto), dominios y cortes por variable
   (paleta.length = rangos.length + 1 SIEMPRE) con cortes en NÚMEROS REDONDOS:
   · Temperatura (-10…40 °C): -5, 0, 5, 10, 15, 20, 25, 35 → 9 colores
     azul oscuro → azul → celeste → verde → amarillo → naranja → rojo →
     carmesí → rojo oscuro
   · Humedad máx y mín (0…100 %): 10, 20, …, 90 (décadas) → 10 colores
     blanco → cian → azul (degradé interpolado, misma familia del usuario)
   · Lluvia (0…40 mm): 5, 10, 20, 30 → blanco → cian → azul → morado → carmesí
   · Prob. lluvia (0…100 %): 10, 30, 50, 70, 90
   · Viento (0…100 km/h): 10, 20, …, 90 (de 10 en 10) → 10 colores
     calma en celestes → verde → amarillo → naranja → ROJO cada vez más
     oscuro (viento más fuerte = rojo más intenso, hasta #7F0000)
   · Radiación (0…30 MJ/m²·día): 5, 10, 15, 20, 25, 30 → 7 colores
   · UV: escala oficial OMS/EPA → 3, 6, 8, 11 (bajo, moderado, alto, muy alto,
     extremo) — NO es una escala de múltiplos de 10, son los umbrales oficiales
   · Evapotranspiración (mm/día): clases FAO-56 ET₀ → 2, 4, 6, 8
   Nubes no está: la API /mapa no devuelve nubosidad.
   Todas las variables existen en GET /sinb/pronostico-digital/mapa (05/10/2026). */
const VARIABLES: Variable[] = [
  { key: 'tempMax', label: 'Temp. máxima', unit: '°C', dec: 1,
    rangos: [-5, 0, 5, 10, 15, 20, 25, 35],
    paleta: ['#00008B', '#1E90FF', '#87CEEB', '#90EE90', '#FFFF00', '#FFA500', '#FF4500', '#DC143C', '#8B0000'] },
  { key: 'tempMin', label: 'Temp. mínima', unit: '°C', dec: 1,
    rangos: [-5, 0, 5, 10, 15, 20, 25, 35],
    paleta: ['#00008B', '#1E90FF', '#87CEEB', '#90EE90', '#FFFF00', '#FFA500', '#FF4500', '#DC143C', '#8B0000'] },
  { key: 'precip', label: 'Lluvia', unit: 'mm', dec: 1, rangos: [5, 10, 20, 30],
    paleta: ['#FFFFFF', '#00FFFF', '#0000FF', '#800080', '#DC143C'] },
  { key: 'prob', label: 'Prob. de lluvia', unit: '%', dec: 0, rangos: [10, 30, 50, 70, 90],
    paleta: ['#FFFFFF', '#CCF5FF', '#66D9FF', '#1E90FF', '#0000FF', '#00008B'] },
  { key: 'humedad', label: 'Humedad máxima', unit: '%', dec: 0,
    rangos: [10, 20, 30, 40, 50, 60, 70, 80, 90],
    paleta: ['#FFFFFF', '#BFFFFF', '#7FFFFF', '#40FFFF', '#00FFFF',
      '#00CCFF', '#0099FF', '#0066FF', '#0033FF', '#0000FF'] },
  { key: 'humedadMin', label: 'Humedad mínima', unit: '%', dec: 0,
    rangos: [10, 20, 30, 40, 50, 60, 70, 80, 90],
    paleta: ['#FFFFFF', '#BFFFFF', '#7FFFFF', '#40FFFF', '#00FFFF',
      '#00CCFF', '#0099FF', '#0066FF', '#0033FF', '#0000FF'] },
  { key: 'viento', label: 'Viento', unit: 'km/h', dec: 1,
    rangos: [10, 20, 30, 40, 50, 60, 70, 80, 90],
    paleta: ['#E0F7FA', '#80DEEA', '#66BB6A', '#FFF176', '#FFA726',
      '#FF7043', '#EF5350', '#D32F2F', '#B71C1C', '#7F0000'] },
  { key: 'radiacion', label: 'Radiación', unit: 'MJ/m²', dec: 1,
    rangos: [5, 10, 15, 20, 25, 30],
    paleta: ['#4527A0', '#1E88E5', '#29B6F6', '#66BB6A', '#FFEE58', '#FFA726', '#E53935'] },
  { key: 'uv', label: 'Índice UV', unit: 'UV', dec: 0, rangos: [3, 6, 8, 11],
    paleta: ['#00E400', '#FFFF00', '#FF8C00', '#FF0000', '#B10DC9'] },
  { key: 'eto', label: 'Evapotranspiración', unit: 'mm', dec: 1, rangos: [2, 4, 6, 8],
    paleta: ['#E1F5FE', '#66D9FF', '#FFE082', '#FF7043', '#5D4037'] }
]
const SIN_DATO = '#E5E7EB'

const varSel = ref<string>('tempMax')
const fechaSel = ref('')
const errorGeo = ref('')
const cargandoGeo = ref(false)
const geoListo = ref(false)

/* ─── Menú flotante de variables (estilo Meteoblue): un botón con la variable
       activa abre un panel con todas las opciones + mini-degradé de referencia. ─── */
const menuAbierto = ref(false)
const menuEl = ref<HTMLElement | null>(null)

function seleccionar(key: string) {
  varSel.value = key
  menuAbierto.value = false
}

function cerrarMenuFuera(e: PointerEvent) {
  if (menuAbierto.value && menuEl.value && !menuEl.value.contains(e.target as Node)) {
    menuAbierto.value = false
  }
}

/* ─── Buscador de municipios + botones de encuadre SOBRE el mapa (fila del Menú).
       Al elegir un municipio se centra el mapa con el mismo efecto que
       "Ajustar a mi municipio": resalta el polígono y NO abre popup ni modal
       (sólo al hacer click en él). ─── */
const buscaMunRef = ref<HTMLElement | null>(null)
const qMun = ref('')
const munAbierto = ref(false)

function normTxt(v: any): string {
  return String(v ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/** Municipios para el buscador: desde la geo ya cargada (343 features). */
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

/* El rol 1 (superadmin) no tiene municipio asignado → el botón queda
   deshabilitado con su motivo en el título, en vez de no hacer nada. */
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

/** ✕ del buscador: limpia el texto y vuelve a mostrar la lista completa. */
function limpiarBusca() {
  qMun.value = ''
  munAbierto.value = true
}

/* ─── Pantalla completa del mapa (mismo patrón que los mapas EDAN:
       el contenedor pasa a position:fixed a pantalla completa, se bloquea el
       scroll del body y se refresca el tamaño de Leaflet). ─── */
const wrapEl = ref<HTMLElement | null>(null)
const pantallaCompleta = ref(false)

function alternarPantalla() {
  pantallaCompleta.value = !pantallaCompleta.value
  if (pantallaCompleta.value) {
    if (wrapEl.value) {
      wrapEl.value.style.cssText =
        'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:9999;border:0;border-radius:0'
      document.body.style.overflow = 'hidden'
      menuAbierto.value = false
      refrescarMapa()
    }
  } else {
    salirPantalla()
  }
}

/** El mapa pasa a height:100% (clase .en-fullscreen) y Leaflet recarga su tamaño. */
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

/* ─── Popup flotante propio: el tooltip de Leaflet se cortaba contra el
       overflow:hidden del contenedor; este panel vive FUERA de Leaflet,
       sigue al cursor y se encaja dentro del mapa (siempre visible). ─── */
const popup = reactive({ visible: false, x: 0, y: 0, html: '', id: 0 })
const popupEl = ref<HTMLElement | null>(null)
let popupRaf = 0
let puntoPopup = { x: 0, y: 0 }
/* Tras centrar un municipio desde el buscador el popup NO debe aparecer
   solo (los polígonos pasan bajo el cursor quieto); se desbloquea cuando
   el usuario mueve el cursor o hace click. */
let popupBloqueado = false

function mostrarPopup(id: number) {
  if (popupBloqueado) return
  const f = feats.get(id)
  if (!f) return
  popup.id = id
  popup.html = tooltipHtml(f)
  popup.visible = true
  void nextTick(encajarPopup)
}

function ocultarPopup() { popup.visible = false }

function moverPopup(e: any) {
  if (popupBloqueado) popupBloqueado = false /* el usuario ya está interactuando */
  const pt = e?.containerPoint
  if (!pt) return
  puntoPopup = { x: pt.x, y: pt.y }
  if (!popupRaf) popupRaf = requestAnimationFrame(() => { popupRaf = 0; encajarPopup() })
}

/** Posiciona el panel junto al cursor y lo encaja SIEMPRE dentro del wrap
    (si no cabe arriba se dibuja abajo; clamp a los 4 márgenes). */
function encajarPopup() {
  const w = wrapEl.value
  const p = popupEl.value
  if (!w || !p || !popup.visible) return
  const margen = 8
  const gap = 16
  const pw = p.offsetWidth || 220
  const ph = p.offsetHeight || 170
  const ww = w.clientWidth
  const wh = w.clientHeight
  let x = puntoPopup.x + gap
  let y = puntoPopup.y - ph - gap
  if (y < margen) y = puntoPopup.y + gap /* sin espacio arriba → bajo el cursor */
  x = Math.min(Math.max(margen, x), Math.max(margen, ww - pw - margen))
  y = Math.min(Math.max(margen, y), Math.max(margen, wh - ph - margen))
  popup.x = x
  popup.y = y
}

/* ─── Modal detallado por municipio (estilo app de clima, solo diario) ─── */
const munSel = ref<number | null>(null)

function abrirMunicipio(id: number) {
  resaltarMunicipio(id)
  munSel.value = id
  /* Centrar y hacer foco en el municipio al abrir el modal */
  const l = capas.get(id)
  if (l && map) {
    try {
      map.fitBounds(l.getBounds(), { padding: [40, 40] })
      map.panInsideBounds(l.getBounds(), { padding: [40, 40] })
    } catch { /* ignore */ }
  }
}

/** Buscador de la cabecera (DigitalesView): encuadra el municipio SIN abrir
    el modal ni el popup; el popup queda bloqueado hasta que el usuario
    mueva el cursor o haga click en el polígono. */
function centrarMunicipio(id: number) {
  const l = capas.get(id)
  if (!map || !l) return
  ocultarPopup()
  popup.visible = false
  popupBloqueado = true
  resaltarMunicipio(id)
  try {
    map.fitBounds(l.getBounds(), { padding: [50, 50], maxZoom: 12 })
  } catch { /* bounds no disponibles */ }
}

/* ─── Resaltado: contorno GRUESO del municipio elegido (buscador, click
       o "Ajustar a mi municipio"). Se repinta tras cada `pintar()`. ─── */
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

const filasMun = computed(() => {
  if (munSel.value == null) return []
  const id = munSel.value
  return props.filas
    .filter((f) => Number(f?.id_municipio) === id)
    .sort((a, b) => String(a?.fecha).localeCompare(String(b?.fecha)))
})

const munFeat = computed(() => {
  if (munSel.value == null) return null
  const f = feats.get(munSel.value)
  if (!f) return null
  return {
    id: munSel.value,
    nombre: f?.properties?.nombre,
    departamento: f?.properties?.departamento,
    provincia: f?.properties?.provincia,
    geometry: f?.geometry ?? null
  }
})

/* ─── Índices de datos (fecha → id_municipio → fila) ─── */
const fechas = computed(() => [...new Set(props.filas.map((f) => String(f?.fecha ?? '')).filter(Boolean))].sort())

watch(
  fechas,
  (f) => { if (f.length && !f.includes(fechaSel.value)) fechaSel.value = f[0] },
  { immediate: true }
)

const indice = computed(() => {
  const m = new Map<string, Map<number, any>>()
  for (const f of props.filas) {
    const id = Number(f?.id_municipio)
    const fecha = String(f?.fecha ?? '')
    if (!Number.isFinite(id) || !fecha) continue
    let porId = m.get(fecha)
    if (!porId) { porId = new Map(); m.set(fecha, porId) }
    porId.set(id, f)
  }
  return m
})

const porFecha = computed(() => indice.value.get(fechaSel.value) ?? new Map<number, any>())
const variable = computed(() => VARIABLES.find((v) => v.key === varSel.value) ?? VARIABLES[0])

/** Clase (índice de paleta) según los cortes FIJOS de la variable. */
function claseDe(valor: any): number | null {
  const v = Number(valor)
  if (!Number.isFinite(v)) return null
  const r = variable.value.rangos
  let i = 0
  while (i < r.length && v >= r[i]) i++
  return i
}

function colorDe(valor: any): string {
  const i = claseDe(valor)
  if (i == null) return SIN_DATO
  const p = variable.value.paleta
  return p[Math.min(i, p.length - 1)]
}

function filaDe(id: number) { return porFecha.value.get(id) ?? null }

const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

/** Badge de fecha: "Hoy" si coincide con el día local, si no "Lun. 23/10". */
function fechaCorta(f: string) {
  const m = String(f).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return String(f).slice(0, 10)
  const hoy = new Date()
  const esHoy =
    hoy.getFullYear() === Number(m[1]) &&
    hoy.getMonth() + 1 === Number(m[2]) &&
    hoy.getDate() === Number(m[3])
  if (esHoy) return 'Hoy'
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) /* fecha local, sin desfase UTC */
  return `${DIAS_SEMANA[d.getDay()]}. ${m[3]}/${m[2]}`
}

function esc(v: any): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/* ─── Leaflet (import dinámico, igual que MapaView) ─── */
const mapEl = ref<HTMLElement | null>(null)
let L: any = null
let map: any = null
let capaMun: any = null
let leyendaEl: HTMLElement | null = null
let ro: ResizeObserver | null = null
const capas = new Map<number, any>()
const feats = new Map<number, any>()
let geo: any = null

/** Geo cacheada a nivel de módulo: el FeatureCollection sólo cambia en despliegues.
    3 intentos con espera (la API a veces devuelve 502 o timeout). */
let geoCache: Promise<any> | null = null
function geoMunicipios() {
  if (!geoCache) {
    geoCache = (async () => {
      let ultimo: any = null
      for (let i = 0; i < 3; i++) {
        try {
          const g = await municipiosSharedGeoJson()
          if (!g?.features?.length) throw new Error('El GeoJSON de municipios vino vacío')
          return g
        } catch (e) {
          ultimo = e
          if (i < 2) await new Promise((r) => setTimeout(r, 700 * (i + 1)))
        }
      }
      throw ultimo
    })()
    geoCache.catch(() => { geoCache = null }) /* deja reintentar tras un fallo */
  }
  return geoCache
}

function estiloMun(f: any) {
  const id = Number(f?.properties?.id)
  const fila = filaDe(id)
  const hay = fila != null && Number.isFinite(Number(fila?.[variable.value.key]))
  return {
    fillColor: hay ? colorDe(fila[variable.value.key]) : SIN_DATO,
    color: '#FFFFFF',
    weight: 0.4,
    opacity: 0.9,
    fillOpacity: hay ? 0.88 : 0.4
  }
}

function tooltipHtml(f: any): string {
  const p = f?.properties ?? {}
  const fila = filaDe(Number(p.id))
  const filaTxt = (k: string, valor: string) =>
    `<div style="display:flex;justify-content:space-between;gap:10px"><span style="color:#6B7280">${k}</span><strong>${valor}</strong></div>`
  /* Todas las métricas se listan UNA sola vez; la elegida en el chip va resaltada.
     Junto a Viento se añade la DIRECCIÓN (grados + rosa de los vientos). */
  const celdas = VARIABLES.map((m) => {
    const n = Number(fila?.[m.key])
    const valor = fila && Number.isFinite(n) ? `${Number(n.toFixed(m.dec))} ${m.unit}` : null
    const on = m.key === varSel.value
    const cont = on ? 'background:#EFF6FF;border-radius:6px;padding:2px 6px;margin:0 -6px;' : ''
    const etiqueta = `color:${on ? '#0F172A' : '#6B7280'};${on ? 'font-weight:700;' : ''}`
    const celda =
      `<div style="display:flex;justify-content:space-between;gap:10px;${cont}">` +
      `<span style="${etiqueta}">${m.label}</span><strong>${valor ?? 'Sin dato'}</strong></div>`
    if (m.key !== 'viento') return celda
    const dir = Number(fila?.vientoDir)
    if (fila && Number.isFinite(dir)) {
      const txt = `${rosaDeVientos(dir)} · ${Math.round(dir)}°`
      return celda +
        `<div style="display:flex;justify-content:space-between;gap:10px;${cont}">` +
        `<span style="${etiqueta}">Dirección</span><strong>${txt}</strong></div>`
    }
    return celda
  })
  if (fila) {
    if (fila.sunrise) celdas.push(filaTxt('Amanecer', hora(fila.sunrise)))
    if (fila.sunset) celdas.push(filaTxt('Atardecer', hora(fila.sunset)))
  }
  const sub = fila?.departamento || p.departamento?.nombre || ''
  return (
    '<div style="font:12.5px/1.45 system-ui,-apple-system,sans-serif;min-width:180px;max-width:260px">' +
    `<div style="font-weight:800;font-size:13px;color:#0F172A">${esc(p.nombre ?? '')}</div>` +
    (sub ? `<div style="color:#6B7280;margin-bottom:6px">${esc(sub)}</div>` : '<div style="height:6px"></div>') +
    celdas.join('') +
    (fechaSel.value ? `<div style="margin-top:6px;color:#6B7280;font-size:11.5px">Día ${esc(fechaCorta(fechaSel.value))}</div>` : '') +
    '</div>'
  )
}

/** Rosa de los vientos en 8 puntos (N, NE, E, SE, S, SO, O, NO). */
function rosaDeVientos(grados: number): string {
  const ocho = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
  const g = ((grados % 360) + 360) % 360
  return ocho[Math.round(g / 45) % 8]
}

function hora(v: any) {
  const m = String(v ?? '').match(/T(\d{2}:\d{2})/)
  return m ? m[1] : String(v ?? '—')
}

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
      feats.set(id, f)
      /* Popup propio en vez de bindTooltip (el de Leaflet se cortaba). */
      lyr.on('mouseover', () => mostrarPopup(id))
      lyr.on('mouseout', ocultarPopup)
      /* Click para abrir modal detallado estilo app de clima (solo datos diarios)
         — también desbloquea el popup (el usuario ya hizo click). */
      lyr.on('click', () => {
        if (map?.dragging?.moved?.()) return
        popupBloqueado = false
        abrirMunicipio(id)
      })
    }
  }).addTo(map)

  map.on('mousemove', moverPopup)
  map.on('mouseout', ocultarPopup)

  /* Delimitación: contornos de departamento sin relleno (línea gruesa). */
  L.geoJSON(disolverPor(geo, 'departamento'), {
    style: () => ({ color: '#0F172A', weight: 1, opacity: 0.5, fill: false, interactive: false })
  }).addTo(map)

  montarLeyenda()

  ro = new ResizeObserver(() => map?.invalidateSize())
  ro.observe(mapEl.value)
  setTimeout(() => map?.invalidateSize(), 250)
}

function montarLeyenda() {
  if (!L || !map) return
  const ctrl = L.control({ position: 'bottomleft' })
  ctrl.onAdd = () => {
    const d = L.DomUtil.create('div', 'mapa-dig-leyenda')
    leyendaEl = d
    return d
  }
  ctrl.addTo(map)
  actualizarLeyenda()
}

function fmtRango(x: number) { return String(Number(x.toFixed(1))).replace('.', ',') }

function actualizarLeyenda() {
  if (!leyendaEl) return
  const v = variable.value
  const r = v.rangos
  const items = v.paleta.map((col, i) => {
    const inf = i === 0 ? null : r[i - 1]
    const sup = i >= r.length ? null : r[i]
    let txt: string
    if (inf == null) txt = `&lt; ${fmtRango(sup!)} ${v.unit}`
    else if (sup == null) txt = `≥ ${fmtRango(inf)} ${v.unit}`
    else txt = `${fmtRango(inf)} – ${fmtRango(sup)} ${v.unit}`
    return `<li><i style="background:${col}"></i><span>${txt}</span></li>`
  }).join('')
  leyendaEl.innerHTML =
    `<strong>${esc(v.label)}</strong>` +
    `<ul>${items}</ul>` +
    `<ul class="mapa-dig-leyenda-sd"><li><i style="background:${SIN_DATO}"></i><span>Sin dato</span></li></ul>`
}

function pintar() {
  if (!L || !capaMun) return
  capas.forEach((lyr, id) => {
    try {
      lyr.setStyle(estiloMun({ properties: { id } }))
    } catch { /* capa removida */ }
  })
  /* Si el popup está visible, refresca su contenido (cambió fecha/variable). */
  if (popup.visible) {
    const f = feats.get(popup.id)
    if (f) { popup.html = tooltipHtml(f); void nextTick(encajarPopup) }
    else ocultarPopup()
  }
  /* El resaltado del municipio elegido debe sobrevivir al repintado */
  if (munResaltado != null) aplicarResalte(capas.get(munResaltado))
  actualizarLeyenda()
}

/**
 * 'nacional' → Bolivia completa (encuadre por defecto de TODOS los roles).
 * 'alcance'  → el municipio de la sesión; si el usuario no tiene municipio
 *              asignado cae a su departamento y, si tampoco, al nacional.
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

/* La tarjeta del padre (DigitalesView) muestra los botones de encuadre
   “Ajustar a mi municipio” y “Ver todo”, y el buscador de municipios;
   llama a esto vía ref. */
defineExpose({ encajar, centrarMunicipio })

/* Reintento automático: si la API está en 502/reinicio, se espera 10 s y se
   vuelve a intentar manteniendo el esqueleto en pantalla (máx 3 veces). */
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

/**
 * El contenedor del mapa sólo existe cuando el padre dejó de cargar
 * (v-if del template), así que se inicializa recién en ese momento.
 */
async function asegurarMapa() {
  if (!geoListo.value || props.error || errorGeo.value || map) return
  await nextTick()
  if (!mapEl.value) return
  await iniciarMapa()
  pintar()
  encajar('nacional')  /* vista nacional para TODOS los roles */
}

watch([fechaSel, varSel], () => pintar())
watch(() => props.filas, () => pintar(), { deep: false })
watch([() => props.cargando, () => props.error, geoListo], () => { void asegurarMapa() }, { immediate: true })

onMounted(() => {
  document.addEventListener('pointerdown', cerrarMenuFuera)
  document.addEventListener('pointerdown', cerrarBuscaFuera)
  document.addEventListener('keydown', teclaPantalla)
  cargarGeo()
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', cerrarMenuFuera)
  document.removeEventListener('pointerdown', cerrarBuscaFuera)
  document.removeEventListener('keydown', teclaPantalla)
  if (popupRaf) cancelAnimationFrame(popupRaf)
  popupRaf = 0
  popup.visible = false
  munSel.value = null
  if (pantallaCompleta.value) salirPantalla()
  ro?.disconnect()
  ro = null
  leyendaEl = null
  capas.clear()
  feats.clear()
  try { map?.remove() } catch { /* mapa ya destruido */ }
  map = null
  capaMun = null
})
</script>

<style scoped>
/* ─── Estado de carga (esqueleto animado con el mismo layout real) ─── */
.mapa-dig-carga-mapa {
  position: relative;
  height: 480px;
  border: 1px solid var(--gray-200, #E5E7EB);
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(110deg, var(--gray-100, #F3F4F6) 32%, #FFFFFF 50%, var(--gray-100, #F3F4F6) 68%);
  background-size: 220% 100%;
  animation: mdShimmer 1.5s ease-in-out infinite;
}
.mapa-dig-carga-mapa::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: linear-gradient(rgba(15, 23, 42, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(15, 23, 42, 0.05) 1px, transparent 1px);
  background-size: 56px 56px;
  pointer-events: none;
}
/* Badges fantasma SOBRE el mapa (banda inferior) + menú fantasma (derecha, junto al de pantalla completa) */
.mapa-dig-carga-fecha { position: absolute; bottom: 10px; left: 10px; right: 10px; z-index: 2; display: flex; align-items: center; gap: 6px; overflow: hidden; }
.mapa-dig-carga-chips { position: absolute; top: 10px; right: 56px; z-index: 3; display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.mapa-dig-carga-fs {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 3;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(110deg, var(--gray-200, #E5E7EB) 32%, #FFFFFF 50%, var(--gray-200, #E5E7EB) 68%);
  background-size: 220% 100%;
  animation: mdShimmer 1.5s ease-in-out infinite;
}
.mapa-dig-carga-chip {
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.65);
  border: 1.5px solid rgba(148, 163, 184, 0.5);
  color: var(--gray-400, #9CA3AF);
  font-size: 12.5px;
  font-weight: 700;
  animation: mdPulse 1.4s ease-in-out infinite;
}
.mapa-dig-carga-chip.busca { width: 210px; height: 34px; padding: 0; border-radius: 10px; }
.mapa-dig-carga-center {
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
.mapa-dig-carga-ring {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 4px solid rgba(15, 23, 42, 0.12);
  border-top-color: #0F172A;
  border-right-color: #0EA5E9;
  animation: mdSpin 0.85s linear infinite;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.12);
}
.mapa-dig-carga-titulo { font-size: 17px; font-weight: 800; color: var(--gray-700, #374151); letter-spacing: -0.01em; }
.mapa-dig-carga-sub { font-size: 13px; font-weight: 600; color: var(--gray-400, #9CA3AF); }
.mapa-dig-carga-badge {
  flex: 0 0 auto;
  width: 62px;
  height: 40px;
  border-radius: 10px;
  background: linear-gradient(110deg, var(--gray-200, #E5E7EB) 32%, #FFFFFF 50%, var(--gray-200, #E5E7EB) 68%);
  background-size: 220% 100%;
  animation: mdShimmer 1.5s ease-in-out infinite;
}
.mapa-dig-carga-badge:nth-child(2) { animation-delay: 0.06s; }
.mapa-dig-carga-badge:nth-child(3) { animation-delay: 0.12s; }
.mapa-dig-carga-badge:nth-child(4) { animation-delay: 0.18s; }
.mapa-dig-carga-badge:nth-child(5) { animation-delay: 0.24s; }
.mapa-dig-carga-badge:nth-child(6) { animation-delay: 0.3s; }
.mapa-dig-carga-badge:nth-child(7) { animation-delay: 0.36s; }
.mapa-dig-carga-badge:nth-child(8) { animation-delay: 0.42s; }
.mapa-dig-carga-badge:nth-child(9) { animation-delay: 0.48s; }
.mapa-dig-carga-badge:nth-child(10) { animation-delay: 0.54s; }
.mapa-dig-carga-badge:nth-child(11) { animation-delay: 0.6s; }
.mapa-dig-carga-badge:nth-child(12) { animation-delay: 0.66s; }
.mapa-dig-carga-badge:nth-child(13) { animation-delay: 0.72s; }
.mapa-dig-carga-badge:nth-child(14) { animation-delay: 0.78s; }
.mapa-dig-carga-badge:nth-child(15) { animation-delay: 0.84s; }
.mapa-dig-carga-badge:nth-child(16) { animation-delay: 0.9s; }
.mapa-dig-carga-badge:nth-child(17) { animation-delay: 0.96s; }

@keyframes mdShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
@keyframes mdSpin { to { transform: rotate(360deg); } }
@keyframes mdPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }

/* Pastilla sobre el mapa mientras llegan los datos (el mapa ya está visible) */
.mapa-dig-carga-datos {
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
}
.mapa-dig-carga-datos i {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: 2.5px solid rgba(15, 23, 42, 0.15);
  border-top-color: #0F172A;
  border-right-color: #0EA5E9;
  animation: mdSpin 0.8s linear infinite;
}

@media (max-width: 720px) {
  .mapa-dig-carga-mapa { height: 380px; }
  .mapa-dig-carga-chips { right: 56px; }
  .mapa-dig-carga-titulo { font-size: 15px; }
  .mapa-dig-busca { width: 150px; }
  .mapa-dig-chip { font-size: 12px; padding: 6px 9px; }
}
.mapa-dig-wrap { position: relative; border: 1px solid var(--gray-200, #E5E7EB); border-radius: 12px; overflow: hidden; }
/* z-index:0 → contexto de apilamiento: LOS CONTROLES DE LEAFLET (leyenda y
   zoom, z-index 800) quedan atrapados dentro del mapa y nunca tapan al popup
   (640), a los badges de fecha (610), al menú (620) ni al botón FS (630). */
.mapa-dig-mapa { position: relative; z-index: 0; height: 480px; width: 100%; background: var(--gray-100, #F3F4F6); }
/* En pantalla completa el wrap mide 100vh → el mapa llena todo el contenedor
   (mismo enfoque que los mapas EDAN, que usan height:100%). */
.mapa-dig-wrap.en-fullscreen .mapa-dig-mapa { height: 100%; }

/* ─── Fila de controles SOBRE el mapa (buscador, encuadres y menú, misma fila) ─── */
.mapa-dig-top {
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
  pointer-events: none; /* el mapa sigue siendo arrastrable en los huecos */
}
.mapa-dig-top > * { pointer-events: auto; }

/* Botón-chip glass (mismo estilo que el Menú) */
.mapa-dig-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 10px;
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.18);
  color: #0F172A;
  font-size: 13px;
  font-weight: 800;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.15s;
}
.mapa-dig-chip:hover:not(:disabled) { background: rgba(255, 255, 255, 0.92); }
.mapa-dig-chip:disabled { opacity: 0.55; cursor: not-allowed; }

/* Buscador de municipios (glass, alineado con el menú) */
.mapa-dig-busca { position: relative; width: 210px; }
.mapa-dig-busca-ico {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  color: #64748B;
  pointer-events: none;
}
.mapa-dig-busca-input {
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
.mapa-dig-busca-input::placeholder { color: #64748B; font-weight: 600; }
.mapa-dig-busca-clear {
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
.mapa-dig-busca-clear:hover { background: rgba(15, 23, 42, 0.3); color: #0F172A; }
.mapa-dig-busca-input:focus {
  background: rgba(255, 255, 255, 0.96);
  border-color: #0EA5E9;
  box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2);
}
.mapa-dig-busca-drop {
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
.mapa-dig-busca-item {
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
.mapa-dig-busca-item:hover { background: #EFF6FF; }
.mapa-dig-busca-item b { font-size: 13px; font-weight: 700; color: #0F172A; }
.mapa-dig-busca-item span { font-size: 11.5px; color: #6B7280; }
.mapa-dig-busca-vacio { padding: 11px 10px; font-size: 12.5px; color: #9CA3AF; text-align: center; }

/* ─── Menú flotante de variables (dentro de la fila; el panel cae debajo) ─── */
.mapa-dig-menu { position: relative; }

/* ─── Botón pantalla completa (arriba-derecha, junto al Menú) ─── */
.mapa-dig-fs {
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
.mapa-dig-fs:hover { background: #fff; transform: scale(1.05); }
.mapa-dig-menu-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border-radius: 10px;
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.18);
  color: #0F172A;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  transition: background 0.15s;
}
.mapa-dig-menu-btn:hover { background: rgba(255, 255, 255, 0.92); }
.mapa-dig-menu-caret { font-size: 10px; color: #6B7280; transition: transform 0.15s; }
.mapa-dig-menu.abierto .mapa-dig-menu-caret { transform: rotate(180deg); }
.mapa-dig-menu-panel {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  left: auto;
  min-width: 240px;
  max-height: 340px;
  overflow-y: auto;
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.65);
  border-radius: 12px;
  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.24);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.mapa-dig-menu-cab {
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--gray-500, #6B7280);
  padding: 5px 10px 6px;
  margin-bottom: 4px;
  border-bottom: 1px dashed rgba(15, 23, 42, 0.16);
}
.mapa-dig-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 10px;
  border: 0;
  background: transparent;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 700;
  color: var(--gray-700, #374151);
  cursor: pointer;
  text-align: left;
}
.mapa-dig-menu-item:hover { background: var(--gray-100, #F3F4F6); }
.mapa-dig-menu-item.on { background: #0F172A; color: #fff; }
.mapa-dig-menu-unit { font-size: 11.5px; font-weight: 700; color: var(--gray-400, #9CA3AF); flex: 0 0 auto; }
.mapa-dig-menu-item.on .mapa-dig-menu-unit { color: rgba(255, 255, 255, 0.7); }

/* Badges de fecha SOBRE el mapa (banda INFERIOR con scroll horizontal).
   Contenedor TRANSPARENTE: sólo los chips llevan fondo. */
.mapa-dig-fecha-overlay {
  position: absolute;
  bottom: 10px;
  left: 10px;
  right: 10px;
  z-index: 610;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.mapa-dig-pie-lab {
  flex: 0 0 auto;
  font-size: 12px;
  font-weight: 800;
  color: var(--gray-700, #374151);
  text-transform: uppercase;
  letter-spacing: .04em;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  border: 1.5px solid rgba(15, 23, 42, 0.14);
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.7);
}
.mapa-dig-scroll { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; flex: 1; min-width: 0; }
.mapa-dig-scroll::-webkit-scrollbar { height: 6px; }
.mapa-dig-scroll::-webkit-scrollbar-thumb { background: var(--gray-200, #E5E7EB); border-radius: 999px; }
.mapa-dig-fecha {
  flex: 0 0 auto;
  padding: 6px 12px;
  border-radius: 10px;
  border: 1.5px solid var(--gray-200, #E5E7EB);
  background: #fff;
  color: var(--gray-700, #374151);
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  text-align: center;
  line-height: 1.2;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}
.mapa-dig-fecha:hover { border-color: var(--gray-400, #9CA3AF); }
.mapa-dig-fecha.on { background: #0F172A; border-color: #0F172A; color: #fff; }
.mapa-dig-fecha-dia { display: block; white-space: nowrap; }

/* ─── Popup flotante propio: vive fuera de Leaflet (no se corta), sigue al
       cursor y se encaja dentro del mapa. Sólo lectura, no intercepta el mouse. ─── */
.mapa-dig-popup {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 640;
  max-width: 260px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  border: 1px solid rgba(15, 23, 42, 0.08);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.22);
  font: 12.5px/1.45 system-ui, -apple-system, sans-serif;
  color: #0F172A;
  pointer-events: none;
  will-change: transform;
}

@media (max-width: 720px) {
  .mapa-dig-mapa { height: 380px; }
  .mapa-dig-menu-panel { min-width: 214px; max-height: 300px; }
  .mapa-dig-fecha-overlay { gap: 7px; }
}
</style>

<!-- Estilos de la leyenda: Leaflet crea el div con JS, fuera del alcance de
     los estilos scoped, así que van globales con el prefijo .mapa-dig-leyenda. -->
<style>
/* Sube los controles inferiores de Leaflet para que no queden tapados por la
   banda de badges de fecha (bottom: 10px, altura ≈ 44px sobre el mapa). */
.mapa-dig-mapa .leaflet-bottom.leaflet-left { bottom: 56px; }
.mapa-dig-mapa .leaflet-bottom.leaflet-right { bottom: 56px; }
.mapa-dig-leyenda {
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: 10px;
  padding: 9px 11px;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.15);
  font: 12px/1.4 system-ui, -apple-system, sans-serif;
  color: #0F172A;
  max-width: 210px;
}
.mapa-dig-leyenda strong { display: block; font-size: 12.5px; margin-bottom: 6px; }
.mapa-dig-leyenda ul { list-style: none; margin: 0; padding: 0; }
.mapa-dig-leyenda li { display: flex; align-items: center; gap: 7px; padding: 2px 0; }
.mapa-dig-leyenda li i { width: 15px; height: 11px; border-radius: 3px; border: 1px solid rgba(15, 23, 42, 0.15); flex: 0 0 auto; }
.mapa-dig-leyenda-sd { margin-top: 5px !important; border-top: 1px dashed #E5E7EB; padding-top: 5px !important; color: #6B7280; }
.mapa-dig-mapa .leaflet-interactive:focus { outline: none; }
.mapa-dig-mapa .leaflet-interactive { cursor: pointer; }
</style>
