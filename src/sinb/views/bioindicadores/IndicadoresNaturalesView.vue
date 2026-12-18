<template>
  <div class="sinb-indicadores">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Fichas técnicas de indicadores</h1>
        <p class="sinb-page-sub">
          Catálogo de los seres vivos que la comunidad observa —
          <strong>{{ indicadores.length }}</strong> indicador{{ indicadores.length === 1 ? '' : 'es' }}
          en {{ grupos.length }} grupo{{ grupos.length === 1 ? '' : 's' }}.
          <router-link :to="{ path: '/sinb/catalogos', query: { recurso: 'indicador' } }" class="ind-editar-enlace">
            ✎ Descripción y datos se editan en Catálogos › Indicador natural
          </router-link>
        </p>
      </div>
      <div class="sinb-page-actions">
        <button type="button" class="manual-btn" style="--manual-accent:#15803D" @click="mostrarManual = true" title="Ver manual de indicadores naturales">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          Manual
        </button>
        <router-link v-if="puedeCrear" class="btn btn-primary btn-sm" :to="{ path: '/sinb/catalogos', query: { recurso: 'indicador' } }">+ Nuevo indicador</router-link>
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
      </div>
    </div>

    <!-- Píldoras de grupo (con conteo) -->
    <div class="ind-pils">
      <button
        type="button"
        class="ind-pil"
        :class="{ active: grupoSel === '' }"
        @click="cambiarGrupo('')"
      >
        <span class="ind-pil-txt">Todos</span>
        <span class="ind-pil-n">{{ indicadores.length }}</span>
      </button>
      <button
        v-for="g in grupos"
        :key="String(g.id)"
        type="button"
        class="ind-pil"
        :class="{ active: grupoSel === String(g.id) }"
        @click="cambiarGrupo(String(g.id))"
      >
        <i class="ind-pil-dot" :style="{ background: palFor(g).b1 }" />
        <span class="ind-pil-txt">{{ texto(g.nombre) }}</span>
        <span class="ind-pil-n">{{ contPorGrupo[String(g.id)] ?? 0 }}</span>
      </button>
    </div>

    <!-- Búsqueda + estado -->
    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por código, nombre científico o común…" />
      </div>
      <select class="input ind-estado-sel" v-model="estadoSel" @change="pagina = 0" title="Filtrar por estado">
        <option value="">Estado: todos</option>
        <option value="ACTIVO">Activo</option>
        <option value="INACTIVO">Inactivo</option>
      </select>
      <span class="result-count">{{ filtrados.length }} de {{ indicadores.length }} indicador{{ indicadores.length === 1 ? '' : 'es' }}</span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar el catálogo de indicadores</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargar">Reintentar</button>
    </div>

    <!-- Esqueleto -->
    <div v-else-if="cargando" class="ind-grid">
      <div v-for="n in 6" :key="n" class="ind-skel" />
    </div>

    <!-- Fichas -->
    <div v-else-if="visibles.length" class="ind-grid">
      <article
        v-for="i in visibles"
        :key="clave(i)"
        class="ind-ficha"
        :style="{ '--b1': palInd(i).b1, '--b2': palInd(i).b2, '--fondo': palInd(i).fondo }"
      >
        <header class="ind-banda">
          <span class="ind-icono" v-html="iconoInd(i)" />
          <span class="ind-codigo">{{ texto(i.codigo, 'S/C') }}</span>
          <span class="ind-chip-grupo">{{ nombreGrupo(i) }}</span>
          <span class="ind-chip-estado">{{ etiquetaEstado(i.estado) }}</span>
        </header>

        <div class="ind-body">
          <h3 class="ind-cient">{{ texto(i.nombre_cientifico, 'Nombre científico sin registrar') }}</h3>
          <p class="ind-comun" v-if="i.nombre_comun">{{ texto(i.nombre_comun) }}</p>
          <p class="ind-desc">{{ texto(i.descripcion, 'Sin descripción registrada.') }}</p>
          <div class="ind-tags">
            <span class="ind-badge"><b>{{ nCaract[clave(i)] ?? 0 }}</b> {{ palabra(nCaract[clave(i)] ?? 0, 'característica', 'características') }}</span>
            <span class="ind-badge"><b>{{ nComport[clave(i)] ?? 0 }}</b> {{ palabra(nComport[clave(i)] ?? 0, 'comportamiento', 'comportamientos') }}</span>
            <span class="ind-badge"><b>{{ nSignif[clave(i)] ?? 0 }}</b> {{ palabra(nSignif[clave(i)] ?? 0, 'significado', 'significados') }}</span>
            <span class="ind-badge"><b>{{ nEvid[clave(i)] ?? 0 }}</b> {{ palabra(nEvid[clave(i)] ?? 0, 'foto', 'fotos') }}</span>
            <span v-if="requiereConsentimiento(i)" class="ind-badge ind-badge-cand">🔒 Consentimiento</span>
          </div>
          <SinbFotosIndicador
            v-if="clave(i)"
            class="ind-fotos"
            :id="clave(i)"
            modo="tira"
            :max="5"
            :alto="48"
            titulo="Fotos"
          />
        </div>

        <footer class="ind-pie">
          <button
            type="button"
            class="ind-btn ind-btn-rep"
            :disabled="!(nReportes[clave(i)] > 0)"
            :title="nReportes[clave(i)] > 0 ? 'Ver detalle del reporte' : 'Sin reportes con este indicador'"
            @click.stop="abrirReportes(i)"
          >
            <b>{{ nReportes[clave(i)] ?? 0 }}</b> {{ palabra(nReportes[clave(i)] ?? 0, 'reporte', 'reportes') }}
          </button>
          <button type="button" class="ind-btn ind-btn-ficha" title="Abrir ficha técnica del indicador" @click.stop="abrir(i)">
            Abrir ficha →
          </button>
        </footer>
      </article>
    </div>

    <div v-else class="empty-state">
      <p class="empty-state-title">Sin indicadores para la búsqueda actual</p>
      <p class="empty-state-text">Pruebe con otro grupo, estado o texto de búsqueda.</p>
    </div>

    <div v-if="!cargando && !error && filtrados.length > TAM" class="toolbar ind-pag">
      <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0" @click="pagina--">← Anterior</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas" @click="pagina++">Siguiente →</button>
      </div>
    </div>

    <!-- Selector de reportes (varios por indicador) -->
    <Teleport to="body">
      <Transition name="rep-fade">
        <div v-if="listaRep" class="rep-overlay" @click.self="listaRep = false">
          <div class="rep-modal" role="dialog" aria-label="Reportes del indicador" :style="estiloPal">
            <h3 class="rep-titulo">Reportes que mencionan el indicador</h3>
            <p class="rep-sub">
              {{ repsElegir.length }} {{ palabra(repsElegir.length, 'reporte', 'reportes') }} ·
              seleccione uno para ver su detalle completo.
            </p>
            <SinbFotosIndicador
              v-if="repIndId"
              class="rep-fotos"
              :id="repIndId"
              modo="tira"
              :max="6"
              :alto="48"
              titulo="Fotos del indicador"
            />
            <div class="rep-lista">
              <button
                v-for="r in repsElegir"
                :key="String(r.id)"
                type="button"
                class="rep-item"
                @click="abrirDetalle(r)"
              >
                <span class="rep-item-top">
                  <b>{{ nombreComunidad(r) }}</b>
                  <i class="rep-item-est">{{ estadoRep(r) }}</i>
                </span>
                <span class="rep-item-mun">
                  <svg class="rep-item-pin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span class="rep-item-mun-txt">{{ municipioDe(r) }}</span>
                  <span class="rep-item-ine">INE {{ texto(r.codigo_comunidad, '—') }}</span>
                </span>
                <span class="rep-item-meta">{{ texto(r.codigo, 'Reporte') }} · emitido {{ fechaCortaRep(r) }}</span>
              </button>
            </div>
            <div class="rep-acciones">
              <button type="button" class="btn btn-ghost btn-sm" @click="listaRep = false">Cerrar</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- Detalle del pronóstico de largo plazo (mismo popup de estacionales) -->
    <SinbDetalleModal
      :visible="!!detalle"
      tipo="estacional"
      :item="detalle"
      :b1="palSel.b1"
      :b2="palSel.b2"
      @close="detalle = null"
    />

    <ManualModal
      v-model="mostrarManual"
      :pages="manualPaginas"
      sistema="SINAGER - SAT / SIN-B"
      :perfil="manualPerfil"
      badge="Indicadores"
      portada-sub="Guía de fichas técnicas de indicadores naturales"
      accent="#15803D"
      anchor-id="manual-sinb-indicadores"
      titulo="Manual de indicadores naturales"
      titulo-line1="Manual de"
      titulo-line2="Indicadores naturales"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { listarTodoCatalogo } from '../../api/catalogos'
import { todasLasFotos } from '../../api/galeria'
import { listarTodosEstacionalesCacheado } from '../../api/pronosticos'
import { comunidadesGeoJsonCacheado } from '../../api/mapas'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import SinbDetalleModal from '../../components/modales/SinbDetalleModal.vue'
import SinbFotosIndicador from '../../components/fotos/SinbFotosIndicador.vue'
import ManualModal from '../../../components/rida/ManualModal.vue'
import { manualSinbIndicadoresPages } from '../../../utils/manualSinb'
import { puedeEscribir } from '../../utils/roles'

/* ═══ Fichas técnicas de INDICADORES NATURALES (catálogo /sinb/indicador-natural).

   Cada indicador se muestra como una "ficha de laboratorio": banda de color
   propia de su grupo, código en monoespaciada, nombre científico en itálica,
   descripción y CONTADORES de la cadena biocultural agregados en cliente:
     · características  ← GET /sinb/caracteristica (id_indicador_natural)
     · comportamientos  ← GET /sinb/comportamiento → su característica → indicador
     · significados     ← GET /sinb/significado → su comportamiento → … → indicador
     · fotos            ← fan-out GET /sinb/indicador-natural/{id}/fotos (la API
        global de galería fue retirada; la caché la comparte con GaleriaView).
     · reportes         ← GET /sinb/pronostico-largo (cadena_biocultural.
        id_indicador_natural; caché compartida con la ficha del indicador).
   El clic abre la FichaIndicadorView existente (ficha + mapa + galería). ═══ */

const router = useRouter()
const auth = useSinbAuthStore()
const mostrarManual = ref(false)
const manualPerfil = computed(() => auth.nombre || auth.rol || 'Usuario SIN-B')
const manualPaginas = manualSinbIndicadoresPages
const puedeCrear = computed(() => puedeEscribir(auth.idRol))

const cargando = ref(true)
const error = ref('')
const indicadores = ref<any[]>([])
const grupos = ref<any[]>([])

const busqueda = ref('')
const grupoSel = ref('')
const estadoSel = ref('')
const pagina = ref(0)
const TAM = 12

/** Contadores de la cadena, por id de indicador (clave = String(id)). */
const nCaract = reactive<Record<string, number>>({})
const nComport = reactive<Record<string, number>>({})
const nSignif = reactive<Record<string, number>>({})
const nEvid = reactive<Record<string, number>>({})
/** Reportes de pronóstico largo que mencionan el indicador
    (cadena_biocultural.id_indicador_natural) — misma caché que la ficha. */
const nReportes = reactive<Record<string, number>>({})

/* ── Utilidades defensivas (mismas convenciones que CadenaView) ── */
function texto(v: any, alt = '—'): string {
  if (v == null || v === '' || typeof v === 'object') return alt
  return String(v)
}
function clave(i: any): string {
  return String(i?.id ?? i?.id_indicador_natural ?? i?.indicador?.id ?? '')
}
function etiquetaEstado(e: any): string {
  const mapa: Record<string, string> = { ACTIVO: 'Activo', INACTIVO: 'Inactivo', ELIMINADO: 'Eliminado' }
  return mapa[String(e ?? '').toUpperCase()] || texto(e, '—')
}
/** Singular/plural para los badges de contadores ("1 reporte", "4 comportamientos"). */
function palabra(n: number, singular: string, plural: string): string {
  return n === 1 ? singular : plural
}
/** ¿El indicador exige consentimiento? (defensivo: bool | 1 | 'true'). */
function requiereConsentimiento(i: any): boolean {
  return i?.requiere_consentimiento === true || i?.requiere_consentimiento === 1 || i?.requiere_consentimiento === 'true'
}
function nombreGrupo(i: any): string {
  if (i?.grupo_nombre) return String(i.grupo_nombre)
  const g = grupos.value.find((x: any) => String(x?.id) === String(i?.id_grupo))
  return g?.nombre ? String(g.nombre) : 'Sin grupo'
}

/* ── Paleta SEMÁNTICA por grupo: mismo criterio de clave que los iconos
   (plantas verde, animales ámbar, clima cielo, astros índigo, constelaciones
   violeta, eventos atmosféricos gris-tormenta, tradicionales rosa, agua cyan,
   tierra piedra). Grupos sin coincidencia rotan la paleta por hash. ── */
interface Pal { b1: string; b2: string; fondo: string; borde: string }
const PALETA_GRUPO: Record<string, Pal> = {
  fauna: { b1: '#92400e', b2: '#d97706', fondo: '#fff7ed', borde: '#fed7aa' },
  flora: { b1: '#15803d', b2: '#22c55e', fondo: '#f0fdf4', borde: '#bbf7d0' },
  clima: { b1: '#0369a1', b2: '#38bdf8', fondo: '#f0f9ff', borde: '#bae6fd' },
  astro: { b1: '#3730a3', b2: '#6366f1', fondo: '#eef2ff', borde: '#c7d2fe' },
  constelacion: { b1: '#6d28d9', b2: '#a78bfa', fondo: '#f5f3ff', borde: '#ddd6fe' },
  atmosferico: { b1: '#334155', b2: '#64748b', fondo: '#f1f5f9', borde: '#cbd5e1' },
  tradicional: { b1: '#9d174d', b2: '#f472b6', fondo: '#fdf2f8', borde: '#fbcfe8' },
  agua: { b1: '#0e7490', b2: '#06b6d4', fondo: '#ecfeff', borde: '#a5f3fc' },
  tierra: { b1: '#44403c', b2: '#a8a29e', fondo: '#f5f5f4', borde: '#d6d3d1' }
}

function hashStr(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}
function palFor(g: any): Pal {
  return PALETA_GRUPO[claveIcono(String(g?.nombre ?? ''))] ?? PALETA_GRUPO.flora
}
function palInd(i: any): Pal {
  const g = grupos.value.find((x: any) => String(x?.id) === String(i?.id_grupo))
  return palFor(g ?? { nombre: nombreGrupo(i) })
}

/* ── Icono SEMÁNTICO por grupo: se elige según palabras clave del nombre
   (animales, plantas, meteorología, astros, constelaciones, eventos
   atmosféricos, eventos tradicionales…). Fallback determinista por hash. ── */
const ico = (d: string) =>
  `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
const ICONOS_GRUPO: Record<string, string> = {
  fauna: ico('<circle cx="5.5" cy="10" r="1.9"/><circle cx="9.8" cy="6.8" r="1.9"/><circle cx="14.2" cy="6.8" r="1.9"/><circle cx="18.5" cy="10" r="1.9"/><path d="M12 11.2c-2.9 0-5.4 2.1-5.4 4.6 0 1.9 1.7 3.2 5.4 3.2s5.4-1.3 5.4-3.2c0-2.5-2.5-4.6-5.4-4.6z"/>'), // huella
  flora: ico('<path d="M12 22V10"/><path d="M12 10c0-4.4 3.4-7.4 7.5-7.5C19.4 7 16.4 10 12 10z"/><path d="M12 14c0-3.3-2.7-5.8-6-6 .2 3.3 2.7 6 6 6z"/>'), // brote
  clima: ico('<circle cx="9" cy="9" r="3.2"/><path d="M9 2.8v1.4M2.8 9h1.4M4.6 4.6l1 1M13.4 4.6l-1 1"/><path d="M10.2 19h7.3a3.4 3.4 0 00.4-6.8 5 5 0 00-9.7-1"/>'), // sol con nube
  astro: ico('<path d="M19 13.5A7.5 7.5 0 1110.5 4 6 6 0 0019 13.5z"/><path d="M17.5 3.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>'), // luna con estrella
  constelacion: ico('<circle cx="5" cy="6" r="1.4"/><circle cx="12" cy="3.8" r="1.4"/><circle cx="19" cy="8" r="1.4"/><circle cx="8.5" cy="14" r="1.4"/><circle cx="16" cy="18.6" r="1.4"/><path d="M5 6l7-2.2L19 8l-10.5 6 7.5 4.6"/>'), // estrellas unidas
  atmosferico: ico('<path d="M19 16.9A5 5 0 0018 7h-1.3a8 8 0 10-11 11.3"/><polyline points="13 11 9 17 15 17 11 23"/>'), // nube con rayo
  tradicional: ico('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'), // música/fiesta
  agua: ico('<path d="M12 2.7S6 9.1 6 13.5a6 6 0 1012 0C18 9.1 12 2.7 12 2.7z"/>'), // gota
  tierra: ico('<path d="M3 20l6-14 4 8 3-5 5 11z"/>') // montañas
}
const CLAVES_ICONO = Object.keys(ICONOS_GRUPO)

function normaliza(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}
/* Orden relevante: 'constelación' antes que 'astro'; 'atmosférico' (con rayo)
   antes que 'clima/meteorológico'. */
const REGLAS_ICONO: [RegExp, string][] = [
  [/animal|fauna|\bave\b|aves|pajar|insect|mamifer|reptil|anfibio|pez|pesca/, 'fauna'],
  [/plant|flora|arbol|hoja|cultivo|siembra|cosecha|hierba|herbar/, 'flora'],
  [/constelacion|astrolog/, 'constelacion'],
  [/astro|luna|estrel|planeta|eclipse|sol de|cielo nocturno/, 'astro'],
  [/atmosfer|tormenta|rayo|granizo|ciclon|huracan|helada|escarcha|fenomeno/, 'atmosferico'],
  [/clima|meteorologic|lluvia|precipit|viento|temperatura|nubla|sequia|friaje/, 'clima'],
  [/tradicional|fiesta|festividad|ritual|costumbre|celebracion|carnaval|cultura|musica|danza|evento/, 'tradicional'],
  [/agua|rio|lago|manantial|acuif|hidro|glaciar|nevado/, 'agua'],
  [/suelo|tierra|mineral|montan|geolog|relieve|volcan/, 'tierra']
]
function claveIcono(nombre: string): string {
  const k = normaliza(nombre || '')
  for (const [re, key] of REGLAS_ICONO) if (re.test(k)) return key
  return CLAVES_ICONO[hashStr(k) % CLAVES_ICONO.length]
}
function iconoParaGrupo(g: any): string {
  return ICONOS_GRUPO[claveIcono(String(g?.nombre ?? ''))] ?? ICONOS_GRUPO.flora
}
function iconoInd(i: any): string {
  const g = grupos.value.find((x: any) => String(x?.id) === String(i?.id_grupo))
  return iconoParaGrupo(g ?? { nombre: nombreGrupo(i) })
}

/* ── Filtros en cliente ── */
const contPorGrupo = computed<Record<string, number>>(() => {
  const m: Record<string, number> = {}
  for (const i of indicadores.value) {
    const k = String(i?.id_grupo ?? '')
    if (k) m[k] = (m[k] ?? 0) + 1
  }
  return m
})

const filtrados = computed<any[]>(() => {
  const q = busqueda.value.trim().toLowerCase()
  return indicadores.value.filter((i) => {
    if (grupoSel.value && String(i?.id_grupo ?? '') !== grupoSel.value) return false
    if (estadoSel.value && String(i?.estado ?? '').toUpperCase() !== estadoSel.value) return false
    if (q) {
      const hit = [i?.codigo, i?.nombre_cientifico, i?.nombre_comun, i?.descripcion, nombreGrupo(i)]
        .some((v) => v != null && v !== '' && String(v).toLowerCase().includes(q))
      if (!hit) return false
    }
    return true
  })
})
const paginas = computed(() => Math.max(1, Math.ceil(filtrados.value.length / TAM)))
const visibles = computed(() => filtrados.value.slice(pagina.value * TAM, pagina.value * TAM + TAM))

function cambiarGrupo(id: string) {
  grupoSel.value = id
  pagina.value = 0
}

function abrir(i: any) {
  const k = clave(i)
  if (k) router.push(`/sinb/bioindicadores/indicador/${encodeURIComponent(k)}`)
}

/* ── Detalle del pronóstico de largo plazo desde el badge "x reportes".
   Mismo popup de /sinb/pronostico/estacionales (SinbDetalleModal tipo
   'estacional'). Si el indicador tiene 1 reporte se abre directo; si tiene
   varios, primero un selector y luego el detalle del elegido. ── */
const repsPorInd = ref<Record<string, any[]>>({})
const listaRep = ref(false)
const repsElegir = ref<any[]>([])
/** Id del indicador del selector de reportes (para mostrar sus fotos). */
const repIndId = ref('')
const detalle = ref<any | null>(null)
/** Paleta del grupo del indicador elegido (colorea el botón de reportes
    dentro de la ficha y el selector modal de reportes). */
const palSel = ref<Pal>(PALETA_GRUPO.flora)
const estiloPal = computed(() => ({
  '--b1': palSel.value.b1,
  '--b2': palSel.value.b2,
  '--fondo': palSel.value.fondo,
  '--borde': palSel.value.borde
}))
/** Nombre/municipio por código INE (GeoJSON de comunidades en caché). */
const comPorCod = ref<Map<string, any>>(new Map())

function cargarComunidades() {
  comunidadesGeoJsonCacheado()
    .then((gj: any) => {
      const m = new Map<string, any>()
      for (const f of gj?.features ?? []) {
        const cod = String(f?.properties?.id ?? f?.properties?.codigo_ine ?? f?.properties?.codigo ?? '')
        if (cod) m.set(cod, f.properties)
      }
      comPorCod.value = m
    })
    .catch(() => { /* sin nombres: el listado usa el código INE */ })
}

function nombreComunidad(r: any): string {
  const p = comPorCod.value.get(String(r?.codigo_comunidad ?? ''))
  return texto(r?.comunidad_nombre ?? r?.nombre_comunidad ?? p?.nombre, '')
    || `Com. INE ${texto(r?.codigo_comunidad, '—')}`
}

function municipioDe(r: any): string {
  const p = comPorCod.value.get(String(r?.codigo_comunidad ?? ''))
  return texto(r?.municipio_nombre ?? p?.municipio, 'Sin municipio')
}

function abrirReportes(i: any) {
  const rs = (repsPorInd.value[clave(i)] ?? [])
    .slice()
    .sort((a: any, b: any) => fechaOrden(b) - fechaOrden(a))
  if (!rs.length) return
  palSel.value = palInd(i)
  repIndId.value = clave(i)
  if (rs.length === 1) {
    detalle.value = rs[0]
    return
  }
  repsElegir.value = rs
  listaRep.value = true
}

function abrirDetalle(r: any) {
  listaRep.value = false
  detalle.value = r
}

function fechaOrden(r: any): number {
  const t = new Date(String(r?.fecha_emision ?? r?.periodo_inicio ?? r?.creado_en ?? '')).getTime()
  return Number.isFinite(t) ? t : 0
}

function fechaCortaRep(r: any): string {
  const s = r?.fecha_emision ?? r?.periodo_inicio ?? ''
  if (!s) return '—'
  const d = new Date(String(s))
  if (Number.isNaN(d.getTime())) return String(s).slice(0, 10)
  return d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

function estadoRep(r: any): string {
  const mapa: Record<string, string> = { EMITIDO: 'Emitido', EN_REVISION: 'En revisión', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado' }
  return mapa[String(r?.estado ?? '').toUpperCase()] || 'Sin estado'
}

/* ── Carga: catálogo + agregación de la cadena en cliente ── */
async function cargar() {
  cargando.value = true
  error.value = ''
  const rs = await Promise.allSettled([
    listarTodoCatalogo('/sinb/indicador-natural'),
    listarTodoCatalogo('/sinb/grupo'),
    listarTodoCatalogo('/sinb/caracteristica'),
    listarTodoCatalogo('/sinb/comportamiento'),
    listarTodoCatalogo('/sinb/significado')
  ])
  if (rs[0].status === 'fulfilled') indicadores.value = rs[0].value
  else { error.value = mensajeError(rs[0].reason); indicadores.value = [] }
  grupos.value = rs[1].status === 'fulfilled' ? rs[1].value : []

  const cars = rs[2].status === 'fulfilled' ? rs[2].value : []
  const comps = rs[3].status === 'fulfilled' ? rs[3].value : []
  const sigs = rs[4].status === 'fulfilled' ? rs[4].value : []

  const car2ind: Record<string, string> = {}
  for (const c of cars) {
    const ck = String(c?.id ?? '')
    const ik = String(c?.id_indicador_natural ?? '')
    if (ck && ik) { car2ind[ck] = ik; nCaract[ik] = (nCaract[ik] ?? 0) + 1 }
  }
  const comp2ind: Record<string, string> = {}
  for (const b of comps) {
    const bk = String(b?.id ?? '')
    const ik = car2ind[String(b?.id_caracteristica ?? '')]
    if (bk && ik) { comp2ind[bk] = ik; nComport[ik] = (nComport[ik] ?? 0) + 1 }
  }
  for (const s of sigs) {
    const ik = comp2ind[String(s?.id_comportamiento ?? '')]
    if (ik) nSignif[ik] = (nSignif[ik] ?? 0) + 1
  }

  cargando.value = false
  // Conteos de fotos y de reportes en segundo plano (con caché compartida):
  // no bloquea el listado; los números aparecen cuando termina el barrido.
  void cargarConteos()
}

async function cargarConteos() {
  const ids = indicadores.value.map((i: any) => clave(i)).filter(Boolean)
  cargarComunidades()

  // Reportes que mencionan cada indicador (una sola barrida, con caché):
  // además se guardan las filas por indicador para abrir el detalle directo.
  void listarTodosEstacionalesCacheado()
    .then((rs) => {
      const m: Record<string, any[]> = {}
      for (const r of rs) {
        const k = String(r?.cadena_biocultural?.id_indicador_natural ?? '')
        if (!k) continue
        nReportes[k] = (nReportes[k] ?? 0) + 1
        if (!m[k]) m[k] = []
        m[k].push(r)
      }
      repsPorInd.value = m
    })
    .catch(() => { /* sin conteo: las fichas conservan 0 */ })

  // Fotos por indicador (fan-out con caché compartida con la galería).
  if (!ids.length) return
  try {
    const lista = await todasLasFotos(ids, 8)
    const conteo: Record<string, number> = {}
    for (const f of lista) {
      const k = String((f as any)?.id_indicador_natural ?? '')
      if (k) conteo[k] = (conteo[k] ?? 0) + 1
    }
    for (const k of Object.keys(conteo)) nEvid[k] = conteo[k]
  } catch {
    /* sin conteo de fotos: las fichas conservan 0 */
  }
}

onMounted(() => {
  auth.asegurarCargado()
  void cargar()
})
</script>

<style scoped>
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }
.ind-editar-enlace { color: var(--sinb-accent, #15803d); font-weight: 700; text-decoration: underline; text-underline-offset: 2px; }
.ind-editar-enlace:hover { color: var(--sinb, #2ecc71); }
.sinb-indicadores { display: flex; flex-direction: column; gap: 16px; }

/* ── Píldoras de grupo ── */
.ind-pils { display: flex; gap: 8px; flex-wrap: wrap; }
.ind-pil {
  display: inline-flex; align-items: center; gap: 7px;
  background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 999px; padding: 7px 13px;
  font-size: 13px; font-weight: 700; color: var(--gray-600, #4b5563);
  cursor: pointer; transition: border-color .15s, box-shadow .15s, color .15s;
}
.ind-pil:hover:not(.active) { border-color: var(--sinb, #2ecc71); color: var(--sinb-accent, #15803d); }
.ind-pil.active { background: var(--sinb-50, #f0fdf4); border-color: var(--sinb, #2ecc71); color: var(--sinb-accent, #15803d); box-shadow: 0 1px 3px rgba(9, 13, 20, .06); }
.ind-pil-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
.ind-pil-n { background: var(--gray-100, #f3f4f6); border-radius: 999px; padding: 1px 8px; font-size: 11px; font-weight: 800; color: var(--gray-500, #6b7280); }
.ind-pil.active .ind-pil-n { background: var(--sinb-100, #dcfce7); color: var(--sinb-accent, #15803d); }

/* ── Toolbar ── */
.ind-estado-sel { width: auto; font-size: 13px; padding: 8px 10px; border-radius: 10px; white-space: nowrap; }

/* ── Grilla de fichas ── */
.ind-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
@media (max-width: 1024px) { .ind-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .ind-grid { grid-template-columns: 1fr; } }

.ind-ficha {
  display: flex; flex-direction: column;
  background: var(--white, #fff);
  border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 16px; overflow: hidden; cursor: default;
  box-shadow: 0 1px 3px rgba(9, 13, 20, 0.04);
  transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
}
.ind-ficha:hover {
  transform: translateY(-3px);
  box-shadow: 0 12px 28px -8px rgba(15, 23, 42, 0.22);
  border-color: var(--b1);
}

.ind-banda {
  display: flex; align-items: center; gap: 9px;
  padding: 10px 14px;
  background: linear-gradient(135deg, var(--b1) 0%, var(--b2) 100%);
  color: #fff;
}
.ind-icono { display: inline-flex; opacity: .92; }
.ind-codigo {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px; font-weight: 800; letter-spacing: .06em;
}
.ind-chip-grupo {
  margin-left: auto;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 999px; padding: 2px 10px;
  font-size: 11px; font-weight: 800; letter-spacing: .03em;
  max-width: 46%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ind-chip-estado {
  background: rgba(255, 255, 255, 0.22);
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 999px; padding: 2px 10px;
  font-size: 11px; font-weight: 800; letter-spacing: .03em;
}

.ind-body { padding: 14px 16px 10px; display: flex; flex-direction: column; gap: 4px; flex: 1; }
.ind-cient { margin: 0; font-size: 16px; font-weight: 800; font-style: italic; color: var(--gray-900, #111827); line-height: 1.3; }
.ind-comun { margin: 0; font-size: 13px; font-weight: 700; color: var(--b1); }
.ind-desc {
  margin: 6px 0 0; font-size: 12.5px; color: var(--gray-500, #6b7280); line-height: 1.5;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.ind-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; align-items: center; }
.ind-fotos { margin-top: 10px; }
.ind-badge {
  display: inline-flex; align-items: baseline; gap: 4px;
  font-size: 11.5px; font-weight: 600; color: var(--gray-600, #4b5563);
  background: var(--gray-100, #f3f4f6);
  border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 999px; padding: 3px 10px; white-space: nowrap;
}
.ind-badge b { font-size: 12px; font-weight: 800; color: var(--gray-900, #111827); }
.ind-badge-cand { background: #fff7ed; border-color: #fed7aa; color: #9a3412; }

.ind-pie {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 14px 12px;
  border-top: 1px dashed var(--gray-200, #e5e7eb);
  background: linear-gradient(180deg, #fff 0%, var(--fondo, #fff) 160%);
  flex-wrap: wrap;
}
/* Los dos botones se distribuyen a lo ancho de la ficha (50/50). */
.ind-pie .ind-btn { flex: 1 1 0; justify-content: center; min-width: 0; }
/* ── Botones rectangulares redondeados del pie: x reportes + Abrir ficha ── */
.ind-btn {
  display: inline-flex; align-items: center; gap: 5px;
  border-radius: 10px; border: 1.5px solid transparent;
  padding: 7px 14px; font-size: 12.5px; font-weight: 800;
  cursor: pointer; transition: background .15s, border-color .15s, box-shadow .15s, filter .15s;
}
.ind-btn:focus-visible { outline: 2px solid #4F46E5; outline-offset: 2px; }
/* "x reportes": hereda el color del grupo de la ficha (--b1/--fondo). */
.ind-btn-rep { background: var(--fondo, #eef2ff); border-color: var(--b1, #c7d2fe); color: var(--b1, #4338ca); }
.ind-btn-rep b { font-size: 13.5px; font-weight: 800; color: var(--b1, #4F46E5); }
.ind-btn-rep:hover:not(:disabled) {
  background: var(--b1, #4F46E5); border-color: var(--b1, #4F46E5); color: #fff;
  box-shadow: 0 2px 6px rgba(9, 13, 20, .18);
}
.ind-btn-rep:hover:not(:disabled) b { color: #fff; }
.ind-btn-rep:disabled { opacity: .55; cursor: not-allowed; }
/* "Abrir ficha": hereda el color del grupo de la ficha (--b1). */
.ind-btn-ficha { background: var(--b1, #2563eb); border-color: var(--b1, #2563eb); color: #fff; }
.ind-btn-ficha:hover { filter: brightness(.88); box-shadow: 0 2px 6px rgba(9, 13, 20, .18); }

/* ── Selector de reportes (varios por indicador) ── */
.rep-overlay {
  position: fixed; inset: 0; z-index: 1150;
  background: rgba(15, 23, 42, .55);
  display: flex; align-items: center; justify-content: center;
  padding: 24px;
}
.rep-modal {
  background: #fff; border-radius: 16px; width: min(520px, 100%);
  max-height: calc(100vh - 48px); overflow: hidden;
  display: flex; flex-direction: column;
  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, .35);
  border-top: 4px solid var(--b1, #4F46E5);
}
.rep-titulo { margin: 0; padding: 16px 20px 0; font-size: 16px; font-weight: 800; color: var(--b1, #0f172a); }
.rep-sub { margin: 4px 0 0; padding: 0 20px; font-size: 13px; color: #64748b; }
.rep-fotos { margin: 10px 20px 0; }
.rep-lista { padding: 14px 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
.rep-item {
  display: flex; flex-direction: column; gap: 3px; text-align: left;
  border: 1px solid #e5e7eb; background: #f8fafc; border-radius: 12px;
  padding: 10px 13px; cursor: pointer; transition: border-color .15s, box-shadow .15s, background .15s;
}
.rep-item:hover { background: var(--fondo, #eef2ff); border-color: var(--b2, #818cf8); box-shadow: 0 2px 6px rgba(9, 13, 20, .12); }
.rep-item-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.rep-item-top b { font-size: 14px; color: #0f172a; font-weight: 800; line-height: 1.3; }
.rep-item-est {
  flex-shrink: 0; font-style: normal; font-size: 10.5px; font-weight: 800;
  letter-spacing: .04em; text-transform: uppercase;
  background: var(--fondo, #eef2ff); color: var(--b1, #4338ca);
  border: 1px solid var(--b1, #c7d2fe);
  border-radius: 999px; padding: 2px 8px;
}
.rep-item-mun {
  display: flex; align-items: center; gap: 6px;
  font-size: 12.5px; color: #475569; font-weight: 600;
}
.rep-item-pin { color: #64748b; flex-shrink: 0; }
.rep-item-mun-txt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rep-item-ine {
  margin-left: auto;
  flex-shrink: 0; font-size: 10.5px; font-weight: 800; letter-spacing: .04em;
  background: #f1f5f9; border: 1px solid #e2e8f0; color: #64748b;
  border-radius: 6px; padding: 1px 6px;
}
.rep-item-meta { font-size: 11.5px; color: #94a3b8; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.rep-acciones { padding: 0 20px 16px; display: flex; justify-content: flex-end; }
.rep-fade-enter-active, .rep-fade-leave-active { transition: opacity .18s ease; }
.rep-fade-enter-from, .rep-fade-leave-to { opacity: 0; }
@media (max-width: 560px) { .rep-overlay { padding: 0; } .rep-modal { width: 100%; max-height: 100%; height: 100%; border-radius: 0; } }

/* ── Esqueleto ── */
.ind-skel {
  height: 220px; border-radius: 16px;
  background: linear-gradient(110deg, var(--gray-200, #E5E7EB) 32%, #FFFFFF 50%, var(--gray-200, #E5E7EB) 68%);
  background-size: 220% 100%;
  animation: indShimmer 1.4s ease-in-out infinite;
}
@keyframes indShimmer { from { background-position: 180% 0; } to { background-position: -40% 0; } }

.ind-pag { margin-top: 4px; border: 0; padding: 0; background: transparent; }
.manual-btn{--manual-accent:#15803D;--manual-accent-contrast:#fff;display:inline-flex;align-items:center;gap:8px;background:var(--manual-accent);color:var(--manual-accent-contrast);border:1px solid var(--manual-accent);font-weight:700;padding:8px 14px;border-radius:9px;font-size:12.5px;cursor:pointer;animation:manual-pulse 1.8s ease-in-out infinite;transform-origin:center;white-space:nowrap}
.manual-btn:hover,.manual-btn:focus-visible{background:color-mix(in srgb,var(--manual-accent) 85%, #000);border-color:color-mix(in srgb,var(--manual-accent) 85%, #000);color:var(--manual-accent-contrast);animation:none;transform:translateY(-1px)}
@keyframes manual-pulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 color-mix(in srgb,var(--manual-accent) 35%, transparent)}50%{transform:scale(1.06);box-shadow:0 0 0 8px color-mix(in srgb,var(--manual-accent) 0%, transparent)}}
@media (prefers-reduced-motion: reduce){.manual-btn{animation:none}}
</style>
