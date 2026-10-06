<template>
  <Teleport to="body">
    <Transition name="mm-fade">
      <div v-if="visible" class="mm-overlay" @click.self="cerrar">
        <div class="mm-modal" role="dialog" :aria-label="titulo">
          <!-- Header -->
          <header class="mm-header">
            <div class="mm-header-txt">
              <h2 class="mm-title">
                <span class="mm-geo-lab">Municipio: </span>{{ municipio?.nombre || '—' }}
              </h2>
              <p class="mm-sub">
                <span class="mm-geo-lab">Departamento: </span>{{ municipio?.departamento?.nombre || municipio?.departamento || '—' }}
                <template v-if="municipio?.provincia?.nombre || municipio?.provincia">
                  · <span class="mm-geo-lab">Provincia: </span>{{ municipio?.provincia?.nombre || municipio?.provincia }}
                </template>
              </p>
              <p v-if="comSel" class="mm-com-line">
                <span class="mm-com-line-lab">Comunidad</span>
                <b>{{ comSel.nombre }}</b>
                <span class="mm-com-line-ine">{{ comSel.codigo_ine }}</span>
              </p>
            </div>
            <button type="button" class="mm-close" aria-label="Cerrar" @click="cerrar">✕</button>
          </header>

          <!-- Body -->
          <div class="mm-body">
            <!-- Hero: día + temperaturas + chips a la izquierda, mapa del municipio a la derecha -->
            <section class="mm-hero">
              <div class="mm-hero-grid">
                <div class="mm-daybar">
                  <div class="mm-dayblock">
                    <span class="mm-dayweek">{{ diaSemana(diaSeleccionadoRaw) }}</span>
                    <span class="mm-daydate">{{ fechaDdMmYyyy(diaSeleccionadoRaw) }}</span>
                  </div>
                  <div class="mm-temps">
                    <div class="mm-titem">
                      <span class="mm-tlabel">Máx.</span>
                      <span class="mm-tval" :style="{ color: colorTemp(tempMaxSel), textShadow: sombra(colorTemp(tempMaxSel)) }">{{ tempMaxHero }}°C</span>
                    </div>
                    <div class="mm-tsep"></div>
                    <div class="mm-titem">
                      <span class="mm-tlabel">Mín.</span>
                      <span class="mm-tval" :style="{ color: colorTemp(tempMinSel), textShadow: sombra(colorTemp(tempMinSel)) }">{{ tempMinHero }}°C</span>
                    </div>
                  </div>
                </div>

                <div class="mm-geomap" ref="mapaThumbRef" :title="titulo" v-if="municipio?.geometry"></div>

                  <div class="mm-pills">
                <div class="mm-pill"
                     v-if="probHero != null || lluviaHero != null"
                     :class="lluviaHero != null && lluviaHero > 0 ? claseLluvia(lluviaHero) : (probHero != null ? claseProb(probHero) : '')">
                  <span class="mm-pill-label">Lluvia</span>
                  <span class="mm-pill-val" :style="{ textShadow: sombraClara }">
                    <template v-if="probHero != null">{{ probHero }}%</template>
                    <template v-if="probHero != null && lluviaHero != null"> · </template>
                    <template v-if="lluviaHero != null">{{ lluviaHero }} mm</template>
                  </span>
                </div>
                <div class="mm-pill" v-if="humMaxHero != null || humMinHero != null">
                  <span class="mm-pill-label">Humedad</span>
                  <span class="mm-pill-val" :style="{ textShadow: sombraClara }">{{ humMaxHero ?? '—' }}{{ humMinHero != null ? ' / ' + humMinHero : '' }}%</span>
                </div>
                <div class="mm-pill" v-if="vientoHero != null" :class="claseViento(vientoHero)">
                  <span class="mm-pill-label">Viento</span>
                  <span class="mm-pill-val" :style="{ textShadow: sombraClara }">{{ vientoHero }} km/h{{ dirHeroTxt ? ' · ' + dirHeroTxt : '' }}</span>
                </div>
                <div class="mm-pill" v-if="radHero != null" :class="claseRadiacion(radHero)">
                  <span class="mm-pill-label">Radiación</span>
                  <span class="mm-pill-val" :style="{ textShadow: sombraClara }">{{ radHero }} MJ/m²</span>
                </div>
                <div class="mm-pill" v-if="uvHero != null" :class="claseUV(uvHero)">
                  <span class="mm-pill-label">Índice UV</span>
                  <span class="mm-pill-val">{{ uvHero }}</span>
                </div>

                <!-- Comunidades: total + buscador con listado en vivo (misma fila que los chips) -->
                <section class="mm-combar">
                  <div class="mm-com-count" :title="comCargando ? 'Cargando comunidades…' : 'Comunidades registradas en el municipio'">
                    <span class="mm-com-num">{{ comCargando ? '…' : (totalCom || '0') }}</span>
                    <span class="mm-com-count-lab">comunidades</span>
                  </div>

                  <div class="mm-com-search">
                    <input v-model="qCom" type="search" class="mm-com-input"
                      placeholder="Escriba para buscar una comunidad…"
                      @focus="comAbierto = true" @input="comAbierto = true" />
                    <div v-if="comAbierto" class="mm-com-drop">
                      <div v-if="comCargando" class="mm-com-vacio">Cargando comunidades…</div>
                      <template v-else>
                        <button v-for="c in comFiltradas" :key="c.codigo_ine" type="button"
                          class="mm-com-item" :class="{ on: comSel?.codigo_ine === c.codigo_ine }"
                          @mousedown.prevent @click="seleccionarComunidad(c)">
                          <span class="mm-com-nom">{{ c.nombre }}</span>
                          <span class="mm-com-ine">{{ c.codigo_ine }}</span>
                        </button>
                        <div v-if="!comFiltradas.length" class="mm-com-vacio">
                          {{ comunidades.length ? `Sin resultados para «${qCom}»` : 'Sin comunidades registradas' }}
                        </div>
                      </template>
                    </div>
                  </div>

                  <div v-if="comSel" class="mm-com-actual">
                    <span class="mm-com-actual-nom">{{ comSel.nombre }}</span>
                    <button type="button" class="mm-com-quit" aria-label="Volver al municipio" @click="limpiarComunidad">✕</button>
                  </div>

                  <p v-if="comCargandoPron" class="mm-com-estado">Cargando pronóstico de {{ comSel?.nombre }}…</p>
                  <p v-else-if="comErrorPron" class="mm-com-estado err">{{ comErrorPron }}</p>
                  <p v-else-if="comError" class="mm-com-estado err">{{ comError }}</p>
                </section>
                </div>
              </div>
            </section>

            <!-- Tendencia: temperatura + prob. lluvia + lluvia (eje X clickeable) -->
            <section class="mm-trend">
              <div class="mm-trend-head">
                <p class="mm-sect-title">Tendencia de los 16 días</p>
                <span class="mm-trend-hint">Clic en un día del eje para seleccionarlo</span>
              </div>
              <svg class="mm-trend-svg" :viewBox="`0 0 ${svgW} ${svgH}`">
                <!-- Banda mín-máx y líneas de temperatura -->
                <polygon :points="areaMinMax" class="mm-area-mm" />
                <polyline :points="lineMax" class="mm-line mm-line-max" />
                <polyline :points="lineMin" class="mm-line mm-line-min" />
                <!-- Límite 0 °C: segmentada, fina y roja -->
                <line v-if="lineaCero != null" :x1="pad" :x2="svgW - pad"
                  :y1="lineaCero" :y2="lineaCero" class="mm-line-zero" />
                <circle v-if="ptSelMax" :cx="ptSelMax.x" :cy="ptSelMax.y" r="4" class="mm-dot mm-dot-max" />
                <circle v-if="ptSelMin" :cx="ptSelMin.x" :cy="ptSelMin.y" r="4" class="mm-dot mm-dot-min" />

                <!-- Etiquetas de temperatura: todos los días -->
                <text v-for="l in etiquetasTemp" :key="'lt' + l.i"
                  :x="l.x" :y="l.ymax" text-anchor="middle"
                  class="mm-lab mm-lab-max" :class="{ on: l.fecha === fechaSel }">{{ l.txtMax }}</text>
                <text v-for="l in etiquetasTemp" :key="'ln' + l.i"
                  :x="l.x" :y="l.ymin" text-anchor="middle"
                  class="mm-lab mm-lab-min" :class="{ on: l.fecha === fechaSel }">{{ l.txtMin }}</text>

                <!-- Probabilidad de lluvia (%) -->
                <polyline :points="lineProb" class="mm-line mm-line-prob" />
                <circle v-if="ptSelProb" :cx="ptSelProb.x" :cy="ptSelProb.y" r="3.5" class="mm-dot mm-dot-prob" />
                <text v-for="l in etiquetasProb" :key="'lp' + l.i"
                  :x="l.x" :y="l.y" text-anchor="middle"
                  class="mm-lab mm-lab-prob" :class="{ on: l.fecha === fechaSel }">{{ l.txt }}</text>

                <!-- Barras de lluvia (mm) -->
                <rect v-for="b in barrasLluvia" :key="'ll' + b.i" :x="b.x" :y="b.y" :width="b.w" :height="b.h"
                  rx="2.5" class="mm-bar-lluvia" :class="{ on: filasOrd[b.i]?.fecha === fechaSel }" />
                <!-- Etiquetas de lluvia: solo si el valor es mayor a 0 -->
                <text v-for="l in etiquetasLluvia" :key="'lll' + l.i"
                  :x="l.x" :y="l.y" text-anchor="middle"
                  class="mm-lab mm-lab-lluvia" :class="{ on: filasOrd[l.i]?.fecha === fechaSel }">{{ l.txt }}</text>

                <!-- Eje X: semana + número de día (el día activo va resaltado) -->
                <g v-for="(r, i) in filasOrd" :key="'x' + r.fecha + i">
                  <text :x="x(i)" :y="216" text-anchor="middle" class="mm-x-semana" :class="{ on: r.fecha === fechaSel }">{{ partesFecha(r.fecha).sem }}</text>
                  <text :x="x(i)" :y="230" text-anchor="middle" class="mm-x-num" :class="{ on: r.fecha === fechaSel }">{{ partesFecha(r.fecha).num }}</text>
                  <circle v-if="r.fecha === fechaSel" :cx="x(i)" cy="238" r="2.2" class="mm-x-dot" />
                </g>

                <!-- Columnas clickeables (una por día) -->
                <rect v-for="c in columnas" :key="'hit' + c.fecha" :x="c.x" y="0" :width="c.w" :height="svgH"
                  class="mm-hit" @click="seleccionar(c.fecha)" />
              </svg>
              <div class="mm-leyenda">
                <span><i class="l-max"></i>Temp. máxima (°C)</span>
                <span><i class="l-min"></i>Temp. mínima (°C)</span>
                <span><i class="l-prob"></i>Prob. de lluvia (%)</span>
                <span><i class="l-lluvia"></i>Lluvia (mm)</span>
              </div>
            </section>

            <!-- Lista 16 días -->
            <section class="mm-list">
              <p class="mm-sect-title">Pronóstico de 16 días</p>
              <div class="mm-day-head">
                <span>Día</span>
                <span>Temperatura</span>
                <span>Precipitación</span>
                <span>Viento (km/h)</span>
                <span class="ta-c">Dirección</span>
                <span>Humedad (%)</span>
                <span>Radiación (MJ/m²)</span>
                <span class="ta-c">UV</span>
              </div>
              <div class="mm-list-wrap">
                <div v-for="r in filasOrd" :key="r.fecha + '-' + r.id_municipio"
                  class="mm-day" :class="{ on: r.fecha === fechaSel }" @click="seleccionar(r.fecha)">
                  <div class="mm-day-left">
                    <span class="mm-day-fecha">{{ fechaCorta(r.fecha) }}</span>
                    <span class="mm-day-week">{{ diaSemana(r.fecha) }}</span>
                  </div>

                  <span class="mm-day-temp">
                    <span :style="{ color: colorTemp(num(r.tempMax)), textShadow: sombra(colorTemp(num(r.tempMax))) }">{{ fmtNum(r.tempMax) }}°</span>
                    <i>/</i>
                    <span :style="{ color: colorTemp(num(r.tempMin)), textShadow: sombra(colorTemp(num(r.tempMin))) }">{{ fmtNum(r.tempMin) }}°</span>
                  </span>

                  <span class="mm-day-precip" :class="claseLluviaFila(r)" :style="{ textShadow: sombraClase(claseLluviaFila(r)) }">{{ fmtPrecip(r) }}</span>
                  <span class="mm-day-viento" :class="claseVientoFila(r)" :style="{ textShadow: sombraClase(claseVientoFila(r)) }">{{ fmtViento(r) }}</span>
                  <span class="mm-day-dir" :class="claseVientoFila(r)" :style="{ textShadow: sombraClase(claseVientoFila(r)) }">{{ fmtDir(r) }}</span>
                  <span class="mm-day-hum" :class="claseHumedadFila(r)" :style="{ textShadow: sombraClase(claseHumedadFila(r)) }">{{ fmtHumedad(r) }}</span>
                  <span class="mm-day-rad" :class="claseRadiacionFila(r)" :style="{ textShadow: sombraClase(claseRadiacionFila(r)) }">{{ fmtRad(r) }}</span>
                  <span class="mm-day-uv" :class="claseUVFila(r)" :style="{ textShadow: sombraClase(claseUVFila(r)) }">{{ uvFila(r) }}</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { censoService } from '../../../api/censo'
import { consultarPronosticoComunidad, consultarPronosticoCoords } from '../../api/pronosticos'
import { extraerLista, mensajeError } from '../../api/env'

const props = defineProps<{
  visible: boolean
  municipio?: any | null
  filas: any[]
  fechaSel: string
}>()

const emit = defineEmits<{ close: []; 'seleccionar-fecha': [string] }>()

const titulo = computed(() => props.municipio?.nombre || 'Detalle del municipio')

const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const DIAS_SEMANA_FULL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

function num(v: any): number | null {
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function fmtNum(v: any): string {
  const n = num(v)
  if (n == null) return '—'
  return String(Math.round(n * 10) / 10).replace('.', ',')
}

function fechaCorta(f: string) {
  const m = String(f).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return String(f).slice(0, 10)
  const hoy = new Date()
  const esHoy =
    hoy.getFullYear() === Number(m[1]) &&
    hoy.getMonth() + 1 === Number(m[2]) &&
    hoy.getDate() === Number(m[3])
  if (esHoy) return 'Hoy'
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return `${DIAS_SEMANA[d.getDay()]}. ${m[3]}/${m[2]}`
}

function diaSemana(f: string) {
  const m = String(f).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return ''
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return DIAS_SEMANA_FULL[d.getDay()]
}

function rosaDeVientos(grados: number): string {
  const ocho = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
  const g = ((grados % 360) + 360) % 360
  return ocho[Math.round(g / 45) % 8]
}

function probFila(r: any): number | null {
  return num(r?.prob ?? r?.precipProb)
}

/* ─── Sombra de texto inteligente ─── */
/** [r,g,b] desde #abc / #aabbcc / rgb()/rgba(), o null si no se reconoce. */
function rgbDe(color?: string | null): [number, number, number] | null {
  if (!color) return null
  const s = String(color).trim()
  const mHex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (mHex) {
    let h = mHex[1]
    if (h.length === 3) h = h.split('').map((c) => c + c).join('')
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  const mRgb = s.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i)
  if (mRgb) return [Number(mRgb[1]), Number(mRgb[2]), Number(mRgb[3])]
  return null
}

/** Color claro → sombra gris oscura; color oscuro → sombra blanca.
    Los tonos naranja/ámbar (matiz 15°–55°) siempre llevan sombra blanca. */
function sombra(color?: string | null): string {
  const c = rgbDe(color)
  if (!c) return '0 1px 2px rgba(15, 23, 42, .5)'
  const [r, g, b] = c
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  /* Matiz (0–360) para detectar naranjas/ámbar */
  let hue = 0
  if (d !== 0) {
    if (max === r) hue = (60 * (((g - b) / d) % 6) + 360) % 360
    else if (max === g) hue = (60 * ((b - r) / d + 2) + 360) % 360
    else hue = (60 * ((r - g) / d + 4) + 360) % 360
  }
  const naranja = d !== 0 && hue >= 15 && hue <= 55
  const yiq = (r * 299 + g * 587 + b * 114) / 1000
  const esClaro = !naranja && yiq >= 150
  return esClaro
    ? '0 1px 3px rgba(51, 65, 85, .65), 0 0 1px rgba(51, 65, 85, .55)'
    : '0 1px 3px rgba(255, 255, 255, .9), 0 0 1px rgba(255, 255, 255, .95)'
}

/** Colores de las clases de intensidad usadas en la lista. */
const COLOR_CELDA: Record<string, string> = {
  'prob-bajo': '#0D9488',
  'prob-med': '#0369A1',
  'prob-alto': '#1E3A8A',
  'lluvia-leve': '#0284C7',
  'lluvia-mod': '#0369A1',
  'lluvia-intensa': '#1E40AF',
  'uv-bajo': '#16A34A',
  'uv-mod': '#CA8A04',
  'uv-alto': '#EA580C',
  'uv-muy-alto': '#DC2626',
  'uv-extremo': '#7C3AED',
  'viento-calma': '#15803D',
  'viento-mod': '#EA580C',
  'viento-fuerte': '#C2410C',
  'rad-bajo': '#EA580C',
  'rad-med': '#C2410C',
  'rad-alto': '#9A3412',
  'hum-muy-seco': '#C2410C',
  'hum-seco': '#EA580C',
  'hum-ok': '#0D9488',
  'hum-hum': '#0369A1',
  'hum-muy-hum': '#1E3A8A'
}

/** Sombra según la clase de intensidad de la celda. */
function sombraClase(clase?: string | null): string {
  return sombra(clase ? (COLOR_CELDA[clase] ?? '#334155') : '#334155')
}

/* Precalculada: texto blanco → sombra negra */
const sombraClara = sombra('#FFFFFF')

/* ─── Formato de la lista de 16 días (todos los valores con unidades) ─── */
/** Probabilidad de lluvia: % entero */
function fmtProb(r: any): string {
  const p = probFila(r)
  return p == null ? '—' : `${Math.round(p)}%`
}

/** Precipitación: mm */
function fmtMm(r: any): string {
  const mm = num(r?.precip)
  return mm == null ? '—' : `${fmtNum(mm)} mm`
}

/** Precipitación unificada en la tabla: prob% · mm */
function fmtPrecip(r: any): string {
  const p = fmtProb(r)
  const mm = fmtMm(r)
  if (p === '—' && mm === '—') return '—'
  if (p === '—') return mm
  if (mm === '—') return p
  return `${p} · ${mm}`
}

/** Viento: solo km/h */
function fmtViento(r: any): string {
  const v = num(r?.viento)
  return v == null ? '—' : `${fmtNum(v)} km/h`
}

/** Dirección del viento: rosa de los vientos */
function fmtDir(r: any): string {
  const d = num(r?.vientoDir)
  return d == null ? '—' : rosaDeVientos(d)
}

/** Humedad: máx / mín en % */
function fmtHumedad(r: any): string {
  const a = num(r?.humedad)
  const b = num(r?.humedadMin)
  if (a == null && b == null) return '—'
  return `${a == null ? '—' : Math.round(a)} / ${b == null ? '—' : Math.round(b)}%`
}

/** Radiación: MJ/m² */
function fmtRad(r: any): string {
  const n = num(r?.radiacion)
  return n == null ? '—' : `${fmtNum(n)} MJ/m²`
}

/** Índice UV: siempre entero */
function uvFila(r: any): string {
  const n = num(r?.uv)
  return n == null ? '—' : String(Math.round(n))
}

/** Color de la celda de lluvia (mm) por intensidad. */
function claseLluviaFila(r: any): string {
  const mm = num(r?.precip)
  if (mm != null && mm > 0) return claseLluvia(mm)
  const p = probFila(r)
  return p != null ? claseProb(p) : ''
}

/** Color de viento (la dirección hereda el mismo color). */
function claseVientoFila(r: any): string {
  const v = num(r?.viento)
  return v != null ? claseViento(v) : ''
}

/** Color de humedad por intensidad. */
function claseHumedadFila(r: any): string {
  const h = num(r?.humedad)
  return h != null ? claseHumedad(h) : ''
}

/** Color de radiación por intensidad. */
function claseRadiacionFila(r: any): string {
  const n = num(r?.radiacion)
  return n != null ? claseRadiacion(n) : ''
}

/** Color de la celda UV por escala OMS (vacío si no hay dato). */
function claseUVFila(r: any): string {
  const n = num(r?.uv)
  return n == null ? '' : claseUV(n)
}

/** Extrae dd/mm/yyyy desde fecha (ISO o corta) */
function fechaDdMmYyyy(f: string | null | undefined): string {
  if (!f) return '—'
  const s = String(f)
  // ISO YYYY-MM-DD
  const mIso = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (mIso) return `${mIso[3]}/${mIso[2]}/${mIso[1]}`
  // DD/MM/YYYY
  const mDmy = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (mDmy) return s
  // Abreviada DD/MM (ej. Lun. 07/10 o Mié. 07/10)
  const mDm = s.match(/(\d{2})\/(\d{2})/)
  if (mDm) return `${mDm[1]}/${mDm[2]}/${new Date().getFullYear()}`
  try {
    const d = new Date(s)
    if (!Number.isNaN(d.getTime())) {
      const dd = String(d.getDate()).padStart(2, '0')
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const yyyy = String(d.getFullYear())
      return `${dd}/${mm}/${yyyy}`
    }
  } catch { /* empty */ }
  return s
}

/* ─── Comunidades del municipio (shared) + pronóstico de 16 días por coords ─── */
const comunidades = ref<any[]>([])
const comCargando = ref(false)
const comError = ref('')
const qCom = ref('')
const comAbierto = ref(false)
const comSel = ref<any | null>(null)
const filasCom = ref<any[]>([])
const comCargandoPron = ref(false)
const comErrorPron = ref('')

const totalCom = computed(() => comunidades.value.length)

/** Sin acentos/minúsculas para comparar mientras se escribe. */
function normTxt(v: any): string {
  return String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

const comFiltradas = computed(() => {
  const q = normTxt(qCom.value)
  const arr = comunidades.value
  if (!q) return arr
  return arr.filter((c) => normTxt(c?.nombre).includes(q) || normTxt(c?.codigo_ine).includes(q))
})

/** Trae TODAS las comunidades del municipio (una sola petición, límite alto). */
async function cargarComunidades() {
  comunidades.value = []
  comError.value = ''
  limpiarComunidad()
  const id = Number((props.municipio as any)?.id ?? NaN)
  if (!Number.isFinite(id)) return
  comCargando.value = true
  try {
    const lista = await censoService.buscarComunidades('', id, 5000)
    if (Number((props.municipio as any)?.id ?? NaN) !== id) return
    comunidades.value = Array.isArray(lista) ? lista : []
  } catch (e) {
    comError.value = mensajeError(e)
  } finally {
    comCargando.value = false
  }
}

/** Alias defensivos. Campos REALES verificados 05/10/2026 (mismos que
    /diario y /mapa): temp_max, temp_min, precipitacion_suma,
    precipitacion_prob_max, humedad_relativa_max/min, viento_velocidad_max,
    viento_direccion, radiacion_solar, uv_index_max, evapotranspiracion,
    sunrise/sunset, fuente; la variante comunidad agrega codigo_ine,
    comunidad_nombre, latitud y longitud. */
function normalizarFilasCom(resp: any): any[] {
  const lista = extraerLista(resp)
  const alias: Record<string, string[]> = {
    fecha: ['fecha', 'date', 'time', 'fecha_dia', 'dia'],
    tempMax: ['temp_max', 'tempMax', 'temperature_2m_max', 'tmax', 'temp_maxima', 'max_temp'],
    tempMin: ['temp_min', 'tempMin', 'temperature_2m_min', 'tmin', 'temp_minima', 'min_temp'],
    prob: ['precipitacion_prob_max', 'prob_precipitacion_max', 'precipitation_probability_max', 'prob_lluvia', 'prob', 'precipProb'],
    precip: ['precipitacion_suma', 'precipitacion', 'precipitacion_mm', 'precip_mm', 'precipitation', 'precip', 'lluvia'],
    humedad: ['humedad_relativa_max', 'relative_humidity_2m_max', 'humedad_max', 'humedad'],
    humedadMin: ['humedad_relativa_min', 'relative_humidity_2m_min', 'humedad_min', 'humedadMin'],
    viento: ['viento_velocidad_max', 'wind_speed_10m_max', 'wind_speed', 'viento_max', 'viento'],
    vientoDir: ['viento_direccion', 'wind_direction_10m', 'direccion_viento', 'viento_dir', 'vientoDir'],
    radiacion: ['radiacion_solar', 'shortwave_radiation_sum', 'radiacion', 'solar'],
    uv: ['uv_index_max', 'uv_index', 'uv'],
    id_municipio: ['id_municipio', 'idMunicipio', 'id_mun']
  }
  const out: any[] = []
  for (const f of lista) {
    if (!f || typeof f !== 'object') continue
    const o: any = { ...f }
    for (const [dest, fuentes] of Object.entries(alias)) {
      if (o[dest] == null) {
        for (const k of fuentes) {
          if (o[k] != null) { o[dest] = o[k]; break }
        }
      }
    }
    if (o.fecha != null) out.push(o)
  }
  return out
}

/** Selecciona una comunidad → 16 días por sus coordenadas (fallback por INE). */
async function seleccionarComunidad(c: any) {
  if (!c?.codigo_ine) return
  comSel.value = c
  comAbierto.value = false
  qCom.value = String(c.nombre ?? '')
  filasCom.value = []
  comErrorPron.value = ''
  comCargandoPron.value = true
  const ine = String(c.codigo_ine)
  try {
    let resp: any = null
    try {
      resp = await consultarPronosticoComunidad(ine)
    } catch {
      const lat = num(c?.lat)
      const lon = num(c?.lon)
      if (lat != null && lon != null) resp = await consultarPronosticoCoords(lat, lon)
    }
    if (comSel.value?.codigo_ine !== ine) return
    const filas = normalizarFilasCom(resp)
    if (!filas.length) comErrorPron.value = 'La API no devolvió datos para esta comunidad.'
    else filasCom.value = filas
  } catch (e) {
    if (comSel.value?.codigo_ine === ine) comErrorPron.value = mensajeError(e)
  } finally {
    comCargandoPron.value = false
  }
}

/** Vuelve al pronóstico del municipio (limpia filas + marcador). */
function limpiarComunidad() {
  comSel.value = null
  filasCom.value = []
  comErrorPron.value = ''
  qCom.value = ''
  comAbierto.value = false
  quitarMarcadorComunidad()
}

const filasBase = computed(() => (comSel.value && filasCom.value.length ? filasCom.value : props.filas))

const filasOrd = computed(() => {
  const arr = [...filasBase.value]
  arr.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)))
  return arr
})

const rowSel = computed(() => filasOrd.value.find((r) => String(r.fecha) === String(props.fechaSel)) ?? filasOrd.value[0] ?? null)

const diaSeleccionadoRaw = computed(() => rowSel.value?.fecha || '')

/* ─── Mapa mini (Leaflet) del polígono del municipio ─── */
const mapaThumbRef = ref<HTMLElement | null>(null)
let Lmod: any = null
let mapThumb: any = null
let marcadorCom: any = null

/** Pin de la comunidad seleccionada (divIcon; sin circleMarker/marcadores de coropleta). */
const PIN_COM =
  '<span style="display:block;width:14px;height:14px;border-radius:50% 50% 50% 0;' +
  'transform:rotate(-45deg);background:#DC2626;border:2px solid #fff;' +
  'box-shadow:0 1px 3px rgba(15,23,42,.55)"></span>'

function quitarMarcadorComunidad() {
  if (marcadorCom) {
    try { marcadorCom.remove() } catch { /* ya removido */ }
    marcadorCom = null
  }
}

function pintarMarcadorComunidad() {
  quitarMarcadorComunidad()
  if (!mapThumb || !Lmod) return
  const lat = num(comSel.value?.lat)
  const lon = num(comSel.value?.lon)
  if (lat == null || lon == null) return
  const L: any = (Lmod as any).default ?? Lmod
  try {
    marcadorCom = L.marker([lat, lon], {
      keyboard: false,
      icon: L.divIcon({ className: 'mm-com-pin', html: PIN_COM, iconSize: [16, 16], iconAnchor: [8, 16] })
    }).addTo(mapThumb)
  } catch { /* ignore */ }
}

function destruirThumb() {
  marcadorCom = null
  if (mapThumb) {
    try { mapThumb.remove() } catch { /* ya destruido */ }
    mapThumb = null
  }
}

async function montarThumb() {
  if (!props.visible || !mapaThumbRef.value) return
  const g = (props.municipio as any)?.geometry
  if (!g?.coordinates) { destruirThumb(); return }
  if (!Lmod) {
    Lmod = await import('leaflet')
    await import('leaflet/dist/leaflet.css')
  }
  const L: any = (Lmod as any).default ?? Lmod
  destruirThumb()
  mapThumb = L.map(mapaThumbRef.value, {
    zoomControl: false,
    attributionControl: false,
    scrollWheelZoom: false,
    dragging: false,
    doubleClickZoom: false,
    boxZoom: false,
    keyboard: false,
    touchZoom: false,
    zoomSnap: 0.25
  })
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '© OpenStreetMap'
  }).addTo(mapThumb)
  const capa = L.geoJSON(
    { type: 'Feature', properties: {}, geometry: g },
    {
      style: {
        color: '#0F172A',
        weight: 2.5,
        fillColor: '#64748B',
        fillOpacity: 0.35,
        opacity: 1
      }
    }
  ).addTo(mapThumb)
  const b = capa.getBounds?.()
  if (b?.isValid?.()) mapThumb.fitBounds(b, { padding: [8, 8] })
  else mapThumb.setView([-16.5, -68.1], 6)
  pintarMarcadorComunidad()
  setTimeout(() => { try { mapThumb?.invalidateSize() } catch { /* ignore */ } }, 260)
}

const tempMaxSel = computed(() => num(rowSel.value?.tempMax))
const tempMinSel = computed(() => num(rowSel.value?.tempMin))
const probSel = computed(() => probFila(rowSel.value))
const humMaxSel = computed(() => num(rowSel.value?.humedad))
const humMinSel = computed(() => num(rowSel.value?.humedadMin))
const vientoSel = computed(() => num(rowSel.value?.viento))
const dirSel = computed(() => num(rowSel.value?.vientoDir))

const tempMaxHero = computed(() => fmtNum(tempMaxSel.value))
const tempMinHero = computed(() => fmtNum(tempMinSel.value))
const probHero = computed(() => (probSel.value == null ? null : Math.round(probSel.value)))
const humMaxHero = computed(() => (humMaxSel.value == null ? null : Math.round(humMaxSel.value)))
const humMinHero = computed(() => (humMinSel.value == null ? null : Math.round(humMinSel.value)))
const vientoHero = computed(() => (vientoSel.value == null ? null : Math.round(vientoSel.value * 10) / 10))
const dirHeroTxt = computed(() => (dirSel.value == null ? '' : rosaDeVientos(dirSel.value)))
const lluviaHero = computed(() => {
  const n = num(rowSel.value?.precip)
  return n == null ? null : Math.round(n * 10) / 10
})
const radHero = computed(() => {
  const n = num(rowSel.value?.radiacion)
  return n == null ? null : fmtNum(n)
})
const uvHero = computed(() => {
  const n = num(rowSel.value?.uv)
  return n == null ? null : String(Math.round(n))
})

/** Colores de temperatura según la escala fija meteorológica (azul frío → rojo cálido). */
const TEMP_RANGOS = [-5, 0, 5, 10, 15, 20, 25, 35]
const TEMP_PAleta = ['#00008B', '#1E90FF', '#87CEEB', '#90EE90', '#FFFF00', '#FFA500', '#FF4500', '#DC143C', '#8B0000']

function claseTemp(v: number | null): number {
  if (v == null) return 4
  let i = 0
  while (i < TEMP_RANGOS.length && v >= TEMP_RANGOS[i]) i++
  return Math.min(i, TEMP_PAleta.length - 1)
}

function colorTemp(v: number | null): string {
  return TEMP_PAleta[claseTemp(v)]
}

/** Probabilidad de lluvia: 0–30% celeste, 31–60% azul, 61–90% azul oscuro. */
function claseProb(p: number): string {
  if (p <= 30) return 'prob-bajo'
  if (p <= 60) return 'prob-med'
  return 'prob-alto'
}

/** Lluvia en mm: 0–5 leve, 5–15 moderada, >15 intensa. */
function claseLluvia(mm: number): string {
  if (mm <= 5) return 'lluvia-leve'
  if (mm <= 15) return 'lluvia-mod'
  return 'lluvia-intensa'
}

/** Viento km/h: 0–10 calma, 11–30 moderado, >30 fuerte. */
function claseViento(v: number): string {
  if (v <= 10) return 'viento-calma'
  if (v <= 30) return 'viento-mod'
  return 'viento-fuerte'
}

/** Radiación MJ/m²: 0–10 bajo, 10–20 medio, >20 alto. */
function claseRadiacion(r: string | number): string {
  const n = Number(r)
  if (n <= 10) return 'rad-bajo'
  if (n <= 20) return 'rad-med'
  return 'rad-alto'
}

/** Humedad % (máxima): ≤30 muy seco, ≤50 seco, ≤70 intermedio, ≤85 húmedo, >85 muy húmedo. */
function claseHumedad(h: number): string {
  if (h <= 30) return 'hum-muy-seco'
  if (h <= 50) return 'hum-seco'
  if (h <= 70) return 'hum-ok'
  if (h <= 85) return 'hum-hum'
  return 'hum-muy-hum'
}

/** Índice UV: escala OMS → bajo, moderado, alto, muy alto, extremo. */
function claseUV(u: string | number): string {
  const n = Number(u)
  if (n <= 3) return 'uv-bajo'
  if (n <= 6) return 'uv-mod'
  if (n <= 8) return 'uv-alto'
  if (n <= 11) return 'uv-muy-alto'
  return 'uv-extremo'
}

/* ─── Tendencia (SVG): banda de temperatura + prob. de lluvia + barras de
       lluvia, con eje X de días y columnas clickeables. ─── */
const svgW = 680
const svgH = 244
const pad = 24
/* Zonas verticales (el eje X ocupa la parte baja) */
const Z_TEMP = { top: 14, bottom: 106 }
const Z_PROB = { top: 124, bottom: 156 }
const Z_LLUVIA = { top: 172, bottom: 204 }

const tmaxArr = computed(() => filasOrd.value.map((r) => num(r.tempMax)))
const tminArr = computed(() => filasOrd.value.map((r) => num(r.tempMin)))
const probArr = computed(() => filasOrd.value.map((r) => probFila(r)))
const lluviaArr = computed(() => filasOrd.value.map((r) => num(r.precip)))

function dominioTemps() {
  const vals: number[] = []
  tmaxArr.value.forEach((v) => { if (v != null) vals.push(v) })
  tminArr.value.forEach((v) => { if (v != null) vals.push(v) })
  if (!vals.length) return { min: 0, max: 20 }
  let min = Math.min(...vals)
  let max = Math.max(...vals)
  const margen = Math.max(0.5, (max - min) * 0.15)
  min = Math.floor(min - margen)
  max = Math.ceil(max + margen)
  return { min, max }
}

function x(i: number) {
  const n = filasOrd.value.length || 1
  return pad + (i / (n - 1 === 0 ? 1 : n - 1)) * (svgW - pad * 2)
}

/** Y de temperatura dentro de Z_TEMP. */
function y(v: number | null, d: ReturnType<typeof dominioTemps>) {
  if (v == null) return (Z_TEMP.top + Z_TEMP.bottom) / 2
  const t = (v - d.min) / Math.max(0.001, d.max - d.min)
  return Z_TEMP.bottom - t * (Z_TEMP.bottom - Z_TEMP.top)
}

/** Y de probabilidad (0–100 %) dentro de Z_PROB. */
function yProb(v: number | null) {
  const p = Math.max(0, Math.min(100, v ?? 0))
  return Z_PROB.bottom - (p / 100) * (Z_PROB.bottom - Z_PROB.top)
}

const areaMinMax = computed(() => {
  const d = dominioTemps()
  const pts: string[] = []
  const n = filasOrd.value.length
  for (let i = 0; i < n; i++) pts.push(`${x(i)},${y(tmaxArr.value[i], d)}`)
  for (let i = n - 1; i >= 0; i--) pts.push(`${x(i)},${y(tminArr.value[i], d)}`)
  return pts.join(' ')
})

const lineMax = computed(() => {
  const d = dominioTemps()
  return tmaxArr.value.map((v, i) => `${x(i)},${y(v, d)}`).join(' ')
})

const lineMin = computed(() => {
  const d = dominioTemps()
  return tminArr.value.map((v, i) => `${x(i)},${y(v, d)}`).join(' ')
})

const lineProb = computed(() =>
  probArr.value.map((v, i) => `${x(i)},${yProb(v)}`).join(' ')
)

/** Barras de lluvia (mm) escaladas contra el máximo de la serie. */
const lluviaMax = computed(() => Math.max(1, ...lluviaArr.value.map((v) => v ?? 0)))

const barrasLluvia = computed(() => {
  const n = filasOrd.value.length || 1
  const ancho = Math.max(4, Math.min(14, ((svgW - pad * 2) / n) * 0.55))
  return lluviaArr.value.map((v, i) => {
    const h = v == null || v <= 0 ? 0 : ((v / lluviaMax.value) * (Z_LLUVIA.bottom - Z_LLUVIA.top))
    return {
      i,
      x: x(i) - ancho / 2,
      y: Z_LLUVIA.bottom - h,
      w: ancho,
      h,
      fecha: filasOrd.value[i]?.fecha
    }
  }).filter((b) => b.h > 0)
})

const idxSel = computed(() => filasOrd.value.findIndex((r) => String(r.fecha) === String(props.fechaSel)))

/** Y de la línea de 0 °C dentro de Z_TEMP (null si el dominio no cruza 0). */
const lineaCero = computed(() => {
  const d = dominioTemps()
  if (d.min > 0 || d.max < 0) return null
  return y(0, d)
})

/** Etiquetas de temperatura (máx y mín) para todos los días. */
const etiquetasTemp = computed(() => {
  const d = dominioTemps()
  return filasOrd.value.map((r, i) => ({
    i,
    fecha: r.fecha,
    x: x(i),
    ymax: y(tmaxArr.value[i], d) - 7,
    txtMax: tmaxArr.value[i] == null ? '' : `${fmtNum(tmaxArr.value[i])}°`,
    ymin: y(tminArr.value[i], d) + 13,
    txtMin: tminArr.value[i] == null ? '' : `${fmtNum(tminArr.value[i])}°`
  }))
})

/** Etiquetas de probabilidad (%) para todos los días. */
const etiquetasProb = computed(() =>
  filasOrd.value.map((r, i) => ({
    i,
    fecha: r.fecha,
    x: x(i),
    y: yProb(probArr.value[i]) - 6,
    txt: probArr.value[i] == null ? '' : `${Math.round(probArr.value[i])}%`
  })).filter((l) => l.txt)
)

/** Etiquetas de lluvia sobre las barras: solo si el valor es mayor a 0. */
const etiquetasLluvia = computed(() =>
  barrasLluvia.value
    .filter((b) => (lluviaArr.value[b.i] ?? 0) > 0)
    .map((b) => ({
      i: b.i,
      x: b.x + b.w / 2,
      y: b.y - 4,
      txt: fmtNum(lluviaArr.value[b.i])
    }))
)

const ptSelMax = computed(() => {
  const d = dominioTemps()
  const i = idxSel.value
  if (i < 0) return null
  const v = tmaxArr.value[i]
  if (v == null) return null
  return { x: x(i), y: y(v, d) }
})

const ptSelMin = computed(() => {
  const d = dominioTemps()
  const i = idxSel.value
  if (i < 0) return null
  const v = tminArr.value[i]
  if (v == null) return null
  return { x: x(i), y: y(v, d) }
})

const ptSelProb = computed(() => {
  const i = idxSel.value
  if (i < 0) return null
  const v = probArr.value[i]
  if (v == null) return null
  return { x: x(i), y: yProb(v) }
})

/** Columnas del eje X: una banda clickeable por día (para seleccionar). */
const columnas = computed(() => {
  const n = filasOrd.value.length || 1
  const paso = (svgW - pad * 2) / Math.max(1, n - 1)
  return filasOrd.value.map((r, i) => ({
    fecha: String(r.fecha),
    cx: x(i),
    x: x(i) - paso / 2,
    w: paso
  }))
})

/** "Lun" + "06" para el eje X. */
function partesFecha(f: string) {
  const m = String(f).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return { sem: '', num: String(f).slice(0, 10) }
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return { sem: DIAS_SEMANA[d.getDay()], num: m[3] }
}

function cerrar() { emit('close') }
function seleccionar(fecha: string) { emit('seleccionar-fecha', fecha) }

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.visible) cerrar()
}

watch(
  () => props.visible,
  (v) => {
    document.body.style.overflow = v ? 'hidden' : ''
    if (v) {
      nextTick(() => { void montarThumb() })
    } else {
      destruirThumb()
    }
  },
  { immediate: true }
)

watch(
  () => [props.visible, (props.municipio as any)?.id],
  () => {
    if (props.visible) {
      nextTick(() => { void montarThumb() })
    } else {
      destruirThumb()
    }
  }
)

/* Carga las comunidades del municipio al abrir/cambiar y sincroniza el pin */
watch(
  () => [props.visible, (props.municipio as any)?.id] as const,
  ([vis]) => {
    if (vis) void cargarComunidades()
    else { comunidades.value = []; limpiarComunidad(); comError.value = '' }
  },
  { immediate: true }
)

watch(comSel, () => { nextTick(() => pintarMarcadorComunidad()) })

/* Cierra el despliegue de comunidades al hacer clic fuera */
function onClickDoc(e: MouseEvent) {
  const el = e.target as HTMLElement | null
  if (comAbierto.value && !el?.closest?.('.mm-com-search')) comAbierto.value = false
}
watch(comAbierto, (v) => {
  if (v) document.addEventListener('mousedown', onClickDoc)
  else document.removeEventListener('mousedown', onClickDoc)
})

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  document.removeEventListener('mousedown', onClickDoc)
  document.body.style.overflow = ''
  destruirThumb()
})
</script>

<style scoped>
.mm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  padding: 24px;
  overflow-y: auto;
}

.mm-modal {
  background: #fff;
  border-radius: 16px;
  width: min(980px, 96vw);
  max-height: min(92vh, 860px);
  margin: auto;
  box-shadow: 0 40px 80px -20px rgba(15, 23, 42, 0.45);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.mm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 24px;
  background: linear-gradient(135deg, #0F172A 0%, #1F2937 100%);
  color: #fff;
  flex-shrink: 0;
}

.mm-header-txt { min-width: 0; flex: 1; }
.mm-title { margin: 0; font-size: 19px; font-weight: 800; color: #fff; letter-spacing: -0.01em; line-height: 1.3; }
.mm-geo-lab { font-size: 19px; font-weight: 800; color: rgba(255, 255, 255, .75); }
.mm-sub { margin: 3px 0 0; font-size: 13px; color: rgba(255, 255, 255, .85); line-height: 1.35; }
.mm-sub .mm-geo-lab { font-size: 13px; font-weight: 600; color: rgba(255, 255, 255, .7); }

.mm-close {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: none;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  font-size: 16px;
  cursor: pointer;
  transition: background .15s;
}

.mm-close:hover { background: rgba(255, 255, 255, .25); }

.mm-body { padding: 20px 24px 0; overflow-y: auto; flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 20px; }

/* ─── Comunidades: contador + buscador con listado en vivo ─── */
.mm-combar {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  background: transparent;
  border: none;
  padding: 0;
}

.mm-com-count {
  display: flex;
  align-items: baseline;
  gap: 7px;
  background: #EFF6FF;
  border: 1px solid #BFDBFE;
  border-radius: 14px;
  padding: 6px 12px;
  white-space: nowrap;
}

.mm-com-num { font-size: 18px; font-weight: 800; color: #0284C7; line-height: 1; }
.mm-com-count-lab {
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: .04em;
  color: #0369A1;
}

.mm-com-search { position: relative; min-width: 0; }

.mm-com-input {
  width: 100%;
  height: 36px;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  padding: 0 12px;
  font-size: 13.5px;
  font-weight: 600;
  color: #0F172A;
  background: #F8FAFC;
  outline: none;
  transition: border-color .12s, box-shadow .12s, background .12s;
}
.mm-com-input::placeholder { color: #94A3B8; font-weight: 600; }
.mm-com-input:focus { border-color: #0284C7; background: #fff; box-shadow: 0 0 0 3px rgba(2, 132, 199, .15); }

.mm-com-drop {
  position: absolute;
  z-index: 70;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  max-height: 232px;
  overflow-y: auto;
  background: #fff;
  border: 1px solid #E2E8F0;
  border-radius: 12px;
  box-shadow: 0 14px 32px -10px rgba(15, 23, 42, .3);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.mm-com-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  border: none;
  background: transparent;
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
  transition: background .1s;
}
.mm-com-item:hover { background: #F1F5F9; }
.mm-com-item.on { background: #EFF6FF; }
.mm-com-nom {
  font-size: 13.5px;
  font-weight: 700;
  color: #0F172A;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mm-com-item.on .mm-com-nom { color: #0284C7; }
.mm-com-ine { font-size: 11px; font-weight: 700; color: #94A3B8; white-space: nowrap; }
.mm-com-vacio { padding: 10px; font-size: 12.5px; font-weight: 600; color: #94A3B8; }

.mm-com-actual {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 260px;
  background: #0F172A;
  border-radius: 14px;
  padding: 6px 8px 6px 12px;
}
.mm-com-actual-nom {
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mm-com-quit {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, .2);
  color: #fff;
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  transition: background .12s;
}
.mm-com-quit:hover { background: rgba(255, 255, 255, .4); }

.mm-com-estado {
  grid-column: 1 / -1;
  margin: 0;
  font-size: 12.5px;
  font-weight: 700;
  color: #0369A1;
}
.mm-com-estado.err { color: #DC2626; }

/* Distintivo de la comunidad activa en el header (alto contraste sobre el header oscuro) */
.mm-com-line {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  width: fit-content;
  max-width: 100%;
  margin: 8px 0 0;
  padding: 5px 6px 5px 12px;
  border-radius: 999px;
  background: linear-gradient(135deg, #0284C7 0%, #0EA5E9 55%, #38BDF8 100%);
  color: #fff;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: .01em;
  line-height: 1.2;
  box-shadow: 0 2px 12px rgba(2, 132, 199, .6), inset 0 1px 0 rgba(255, 255, 255, .35);
}
.mm-com-line-lab {
  font-size: 10.5px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: .08em;
  color: rgba(255, 255, 255, .85);
  border-right: 1px solid rgba(255, 255, 255, .4);
  padding-right: 8px;
}
.mm-com-line b {
  color: #fff;
  font-weight: 800;
  text-shadow: 0 1px 2px rgba(8, 47, 73, .45);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mm-com-line-ine {
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(15, 23, 42, .28);
  border: 1px solid rgba(255, 255, 255, .3);
  font-size: 11.5px;
  font-weight: 700;
  color: #F0F9FF;
  white-space: nowrap;
}

.mm-hero {
  padding: 14px 16px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid #F1F5F9;
  box-shadow: 0 1px 2px rgba(15, 23, 42, .02);
}

.mm-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 232px;
  grid-template-rows: auto auto;
  gap: 16px;
  align-items: stretch;
}

.mm-daybar {
  grid-column: 1;
  grid-row: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 8px;
  min-width: 0;
}

.mm-geomap {
  grid-column: 2;
  grid-row: 1;
  min-height: 112px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #E2E8F0;
  background: #E8EEF4;
  box-shadow: inset 0 0 0 1px rgba(15, 23, 42, .03);
}

.mm-geomap .leaflet-container {
  width: 100%;
  height: 100%;
  min-height: 112px;
  background: #E8EEF4;
  font: inherit;
}

.mm-dayblock {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.15;
}

.mm-dayweek {
  font-size: 11px;
  font-weight: 600;
  color: #94A3B8;
  text-transform: uppercase;
  letter-spacing: .04em;
}

.mm-daydate {
  font-size: 16px;
  font-weight: 800;
  color: #0F172A;
  letter-spacing: -0.01em;
}

.mm-temps {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.mm-titem {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.mm-tlabel {
  font-size: 11px;
  color: #94A3B8;
  font-weight: 600;
}

.mm-tval {
  font-size: 34px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: .9;
  color: #0F172A;
  -webkit-text-stroke: 3px #fff;
  paint-order: stroke fill;
}

.mm-tsep {
  width: 1px;
  height: 20px;
  background: #E5E7EB;
  align-self: center;
}

/* Pills compactas */
.mm-pills {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 14px;
  row-gap: 14px;
}

.mm-pill {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 32px;
  padding: 0 14px;
  border-radius: 16px;
  background: #0891B2;
  border: none;
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  transition: filter .1s;
}

.mm-pill:hover {
  filter: brightness(1.1);
}

.mm-pill-label {
  color: rgba(255, 255, 255, .92);
  font-weight: 600;
  font-size: 12.5px;
}

.mm-pill-val {
  color: #FFFFFF;
  font-weight: 800;
  font-size: 13.5px;
}

/* Color del chip según intensidad (texto blanco con sombra) */

.mm-pill.prob-bajo { background: #0D9488; }
.mm-pill.prob-med { background: #0369A1; }
.mm-pill.prob-alto { background: #1E3A8A; }

.mm-pill.lluvia-leve { background: #0284C7; }
.mm-pill.lluvia-mod { background: #0369A1; }
.mm-pill.lluvia-intensa { background: #1E40AF; }

.mm-pill.viento-calma { background: #15803D; }
.mm-pill.viento-mod { background: #EA580C; }
.mm-pill.viento-fuerte { background: #C2410C; }

.mm-pill.rad-bajo { background: #EA580C; }
.mm-pill.rad-med { background: #C2410C; }
.mm-pill.rad-alto { background: #9A3412; }

.mm-pill.uv-bajo { background: #16A34A; }
.mm-pill.uv-mod { background: #CA8A04; }
.mm-pill.uv-alto { background: #EA580C; }
.mm-pill.uv-muy-alto { background: #DC2626; }
.mm-pill.uv-extremo { background: #7C3AED; }

.mm-sect-title { margin: 0 0 8px; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; color: #64748B; }

/* ─── Tendencia: temp + prob. lluvia + lluvia, eje X con días clickeables ─── */
.mm-trend { padding: 14px 16px 10px; border-radius: 14px; background: #FFFFFF; border: 1px solid #F1F5F9; }
.mm-trend-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.mm-trend-hint { font-size: 11.5px; color: #94A3B8; }
.mm-trend-svg { display: block; width: 100%; height: auto; overflow: visible; }
.mm-area-mm { fill: rgba(255, 152, 0, .18); }
.mm-line { fill: none; stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
.mm-line-max { stroke: #DC2626; }
.mm-line-min { stroke: #2563EB; }
.mm-line-prob { stroke: #38BDF8; stroke-width: 2; stroke-dasharray: 5 4; }
.mm-line-zero { stroke: #DC2626; stroke-width: 1; stroke-dasharray: 4 4; opacity: .9; }
.mm-dot { fill: #fff; stroke-width: 2.5; }
.mm-dot-max { stroke: #DC2626; }
.mm-dot-min { stroke: #2563EB; }
.mm-dot-prob { stroke: #38BDF8; fill: #38BDF8; }
.mm-lab {
  font-size: 7.5px;
  font-weight: 600;
  paint-order: stroke;
  stroke: #FFFFFF;
  stroke-width: 2.5px;
  stroke-linejoin: round;
}
.mm-lab.on { font-size: 10px; font-weight: 800; }
.mm-lab-max { fill: #DC2626; }
.mm-lab-min { fill: #2563EB; }
.mm-lab-prob { fill: #0284C7; }
.mm-lab-lluvia { fill: #0369A1; }
.mm-bar-lluvia { fill: #38BDF8; transition: fill .15s; }
.mm-bar-lluvia.on { fill: #0284C7; }
.mm-x-semana { font-size: 8.5px; font-weight: 700; fill: #94A3B8; }
.mm-x-semana.on { fill: #0F172A; font-size: 9.5px; }
.mm-x-num { font-size: 10px; font-weight: 700; fill: #94A3B8; }
.mm-x-num.on { fill: #0F172A; font-weight: 800; font-size: 11px; }
.mm-x-dot { fill: #0284C7; }
.mm-hit { fill: transparent; cursor: pointer; }
.mm-hit:hover { fill: rgba(15, 23, 42, .05); }
.mm-leyenda { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-top: 8px; font-size: 11.5px; color: #475569; font-weight: 700; }
.mm-leyenda span { display: inline-flex; align-items: center; gap: 6px; }
.mm-leyenda i { width: 16px; height: 3px; border-radius: 2px; display: inline-block; }
.mm-leyenda i.l-max { background: #DC2626; }
.mm-leyenda i.l-min { background: #2563EB; }
.mm-leyenda i.l-prob { background: #38BDF8; }
.mm-leyenda i.l-lluvia { width: 9px; height: 12px; background: #38BDF8; border-radius: 2px; }

.mm-list { display: flex; flex-direction: column; gap: 8px; padding-bottom: 8px; }
.mm-day-head, .mm-day {
  display: grid;
  grid-template-columns: 86px 110px 130px 100px 64px 96px minmax(120px, 1fr) 44px;
  gap: 8px;
  align-items: center;
}
/* Separación vertical entre columnas */
.mm-day-head > *, .mm-day > * {
  border-right: 1px solid #E8EDF3;
  min-width: 0;
}
.mm-day-head > *:last-child, .mm-day > *:last-child { border-right: none; }
.mm-day-head {
  padding: 0 12px 2px;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: .05em;
  color: #94A3B8;
}
.mm-day-head .ta-r { text-align: right; }
.mm-day-head .ta-l { text-align: left; }
.mm-day-head .ta-c { text-align: center; }
.mm-day-head > :not(:first-child) { text-align: center; }

.mm-list-wrap { display: flex; flex-direction: column; }
.mm-day {
  padding: 9px 12px;
  border-bottom: 1px solid #F1F5F9;
  border-left: 3px solid transparent;
  cursor: pointer;
  transition: background .12s, border-color .12s;
}
.mm-day:nth-child(even) { background: #FCFDFE; }
.mm-day:hover { background: #F8FAFC; }
.mm-day.on { background: #EFF6FF; border-left-color: #0284C7; }

.mm-day-left { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.mm-day-fecha { font-size: 13.5px; font-weight: 800; color: #0F172A; white-space: nowrap; }
.mm-day-week { font-size: 11.5px; color: #64748B; white-space: nowrap; }
.mm-day.on .mm-day-fecha { color: #0284C7; }
.mm-day.on .mm-day-week { color: #0284C7; }

.mm-day-temp {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 4px;
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.mm-day-temp i { font-style: normal; font-weight: 700; color: #94A3B8; }

.mm-day-precip, .mm-day-viento, .mm-day-dir, .mm-day-hum, .mm-day-rad {
  font-size: 13.5px;
  font-weight: 700;
  color: #334155;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mm-day-viento { text-align: center; }
.mm-day-dir { text-align: center; font-weight: 800; color: #475569; }
.mm-day-uv {
  font-size: 14px;
  font-weight: 800;
  text-align: center;
  color: #334155;
}
.mm-day > :not(.mm-day-left) { text-align: center; }

/* Colores por intensidad (celdas de la lista) */
.mm-day-precip.lluvia-leve { color: #0284C7; }
.mm-day-precip.lluvia-mod { color: #0369A1; }
.mm-day-precip.lluvia-intensa { color: #1E40AF; }
.mm-day-precip.prob-bajo { color: #0D9488; }
.mm-day-precip.prob-med { color: #0369A1; }
.mm-day-precip.prob-alto { color: #1E3A8A; }
.mm-day-uv.uv-bajo { color: #16A34A; }
.mm-day-uv.uv-mod { color: #CA8A04; }
.mm-day-uv.uv-alto { color: #EA580C; }
.mm-day-uv.uv-muy-alto { color: #DC2626; }
.mm-day-uv.uv-extremo { color: #7C3AED; }

.mm-day-viento.viento-calma, .mm-day-dir.viento-calma { color: #15803D; }
.mm-day-viento.viento-mod, .mm-day-dir.viento-mod { color: #EA580C; }
.mm-day-viento.viento-fuerte, .mm-day-dir.viento-fuerte { color: #C2410C; }

.mm-day-hum.hum-muy-seco { color: #C2410C; }
.mm-day-hum.hum-seco { color: #EA580C; }
.mm-day-hum.hum-ok { color: #0D9488; }
.mm-day-hum.hum-hum { color: #0369A1; }
.mm-day-hum.hum-muy-hum { color: #1E3A8A; }

.mm-day-rad.rad-bajo { color: #EA580C; }
.mm-day-rad.rad-med { color: #C2410C; }
.mm-day-rad.rad-alto { color: #9A3412; }

.mm-fade-enter-active, .mm-fade-leave-active { transition: opacity .18s ease; }
.mm-fade-enter-from, .mm-fade-leave-to { opacity: 0; }

@media (max-width: 720px) {
  .mm-overlay { padding: 0; }
  .mm-modal { width: 100%; height: 100%; max-height: 100%; border-radius: 0; }
  .mm-temp-max { font-size: 52px; }
  .mm-list { overflow-x: auto; }
  .mm-day-head, .mm-day { min-width: 815px; }
}
</style>
