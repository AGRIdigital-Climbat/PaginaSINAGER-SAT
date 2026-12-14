<template>
  <div class="historial-page admin-theme">
    <!-- ═══════ HEADER ═══════ -->
    <div class="page-head">
      <div>
        <h1 class="page-title">EDAN Local</h1>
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
        <div class="filtro-group filtro-buscador">
          <label>Búsqueda rápida</label>
          <div class="fb-wrap">
            <input
              v-model="qRapida"
              type="text"
              class="input"
              placeholder="Dpto, provincia, municipio, evento…"
              autocomplete="off"
              role="combobox"
              :aria-expanded="qAbierto && sugerencias.length > 0"
              aria-controls="fb-sug-lista-hist"
              @focus="qAbierto = true; cargarGeo()"
              @blur="qAbierto = false"
              @input="qAbierto = true; qActIdx = -1"
              @keydown="tecladoRapido"
            />
            <ul v-if="qAbierto && sugerencias.length" id="fb-sug-lista-hist" class="fb-sug">
              <li
                v-for="(s, i) in sugerencias"
                :key="s.cat + '|' + s.val"
                :class="{ 'fb-act': i === qActIdx }"
                @mousedown.prevent="elegirSugg(s)"
                @mouseenter="qActIdx = i"
              >
                <span class="fb-cat" :data-cat="s.cat.toLowerCase()">{{ s.cat }}</span>
                <span class="fb-txt">
                  <template v-for="(p, pi) in partesRapida(s.val)" :key="pi"><b v-if="pi === 1" class="fb-hit">{{ p }}</b><template v-else>{{ p }}</template></template>
                  <i v-if="s.sub" class="fb-sub">{{ s.sub }}</i>
                </span>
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
          <input type="date" v-model="filtroDesde" class="input" @change="aplicarFiltros" />
        </div>
        <div class="filtro-group">
          <label>Hasta</label>
          <input type="date" v-model="filtroHasta" class="input" @change="aplicarFiltros" />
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
      <span class="result-count">{{ reportes.totalServidor ?? filtered.length }} localidad{{ (reportes.totalServidor ?? filtered.length) === 1 ? '' : 'es' }}</span>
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
        <!-- Fila superior: #id + badge de tipo de evento · estado + acciones -->
        <div class="lc-top">
          <div class="lc-ident">
            <span class="lc-id">#{{ r.id_reporte }}</span>
            <span class="lc-badge-evento" :style="estiloEvento(r)">{{ tipoEvento(r) }}</span>
          </div>
          <div class="lc-side">
            <span class="lc-badge" :style="badgeStyle(r)">
              <span class="lc-dot" :style="{ background: estadoInfo(r).color }"></span>
              {{ estadoInfo(r).label }}
            </span>
            <div v-if="puedeEditarReporte(r) || puedeEliminarReporte(r)" class="lc-actions">
              <button v-if="puedeEditarReporte(r)" type="button" class="lc-btn lc-btn-edit" @click.stop="editLocalidad(r)">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                Editar
              </button>
              <button v-if="puedeEliminarReporte(r)" type="button" class="lc-btn lc-btn-del" @click.stop="pedirEliminar(r)">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                Eliminar
              </button>
            </div>
          </div>
        </div>

        <!-- Observación del rechazo UGR: solo estado 4 "Rechazado UGR" con texto -->
        <div v-if="estadoNum(r) === 4 && observacionUGR(r)" class="lc-obs">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <span><b>Observación UGR:</b> {{ observacionUGR(r) }}</span>
        </div>

        <!-- Nombre con tag de tipo de localidad -->
        <h3 class="lc-title">
          <span v-if="tipoLocalidadNombre(r)" class="lc-tag">{{ tipoLocalidadNombre(r) }}</span>
          {{ (r as any).comunidad || (r as any).nombre || 'Sin nombre' }}
        </h3>

        <!-- Meta: fecha · reportante · fotos -->
        <div class="lc-meta">
          <span class="lc-meta-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            {{ formatDate((r as any).fechaEvento || '') }}
          </span>
          <span class="lc-meta-sep">·</span>
          <span class="lc-meta-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            {{ reporterName(r) }}
          </span>
          <span class="lc-meta-sep">·</span>
          <span class="lc-meta-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
            {{ numFotos(r) }} foto{{ numFotos(r) === 1 ? '' : 's' }}
          </span>
        </div>

        <!-- Secciones activas -->
        <div v-if="seccionesActivas(r).length" class="lc-sections">
          <span v-for="s in seccionesActivas(r)" :key="s" class="lc-seccion">{{ s }}</span>
        </div>
      </article>
    </div>

    <!-- ═══════ PAGINACIÓN SERVER-SIDE ═══════ -->
    <div v-if="!reportes.isLoading && filtered.length > 0 && (totalPaginas > 1 || reportes.totalServidor != null)" class="paginacion">
      <span class="pag-info">
        Mostrando {{ rangoInicio }}–{{ rangoFin }}<template v-if="reportes.totalServidor != null"> de {{ reportes.totalServidor }}</template>
      </span>
      <label class="pag-size">
        <select class="input" :value="reportes.porPagina" @change="onPorPaginaChange">
          <option :value="25">25</option>
          <option :value="50">50</option>
          <option :value="100">100</option>
        </select>
      </label>
      <div class="pag-nav">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="reportes.pagina <= 1" @click="reportes.irPagina(reportes.pagina - 1)">Anterior</button>
        <span class="pag-info">Página {{ reportes.pagina }} de {{ totalPaginas }}</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="reportes.pagina >= totalPaginas" @click="reportes.irPagina(reportes.pagina + 1)">Siguiente</button>
      </div>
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
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { useCatalogosStore } from '../stores/catalogos'
import { usePermiso } from '../composables/usePermiso'
import { edanV2Service } from '../api/edanV2'
import { catalogosService } from '../api/catalogos'
import { listarFotos } from '../api/fotosEdan'
import { rangoUltimoAnio, parseFechaLocal, fechaEdanTS } from '../utils/fechas'
import { alcancePropioParams } from '../utils/scope'
import { esFormularioEditable } from '../utils/edanWizardRules'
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

/* Rol 7 (Responsable local): alcance "solo sus datos". */
const esRolPropio = computed(() => Number(auth.idRol) === 7)

/** Defensa client-side (fail-closed): el rol 7 solo ve SUS reportes,
 *  aunque el server no aplique el filtro `id_usuario`. */
function soloSusDatos(r: any): boolean {
  if (!esRolPropio.value) return true
  return Number(r.id_usuario) === Number(auth.userId)
}

const subtitle = computed(() => {
  if (esRolPropio.value) return 'Sus reportes EDAN locales (solo sus datos)'
  if (alcanceGeo.value === 'nacional') return 'Reportes EDAN locales de todo el país'
  if (alcanceGeo.value === 'departamento') return 'Reportes EDAN locales de su departamento'
  return 'Reportes EDAN locales de su municipio'
})

const searchInput = ref('')
const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroTipoEvento = ref<number | null>(null)
/* Rango por defecto visible/pre-marcado: 1 de enero del año actual → hoy.
 * Se envía al server como `fecha_evento_*` en YYYY-MM-DD (format: date). */
const rangoDefecto = rangoUltimoAnio()
const filtroDesde = ref(rangoDefecto.desde)
const filtroHasta = ref(rangoDefecto.hasta)

/* ── Búsqueda rápida (sugerencias) ──
   Misma UX que OND: sugiere geo/tipo de evento y al elegir aplica el filtro
   existente (sin reemplazar los selects). Respeta el alcance por rol. */
const qRapida = ref('')
const qAbierto = ref(false)
const qActIdx = ref(-1)
const todosMun = ref<any[]>([])
let geoCargando = false

function norm(s: string): string {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

async function cargarGeo() {
  if (todosMun.value.length || geoCargando) return
  geoCargando = true
  try { todosMun.value = await catalogosService.getTodosMunicipios() }
  catch { /* sin municipios en el índice: sigue funcionando con el resto */ }
  finally { geoCargando = false }
}

const todasProv = computed(() => {
  const m = new Map<number, any>()
  for (const x of todosMun.value) {
    const p = x.provincia
    if (p?.id) m.set(p.id, p)
  }
  return [...m.values()]
})

interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }

const sugerencias = computed<Sugg[]>(() => {
  const n = norm(qRapida.value.trim())
  if (n.length < 2) return []
  const out: Sugg[] = []
  const esMunicipal = alcanceGeo.value === 'municipio'
  const esDepto = alcanceGeo.value === 'departamento'

  // Geo: solo si el alcance lo permite
  if (!esMunicipal) {
    if (!isLockedGeo.value) {
      for (const d of catalogos.departamentos) {
        if (norm(d.nombre).includes(n)) out.push({ cat: 'Departamento', val: String(d.nombre), sub: '', aplicar: () => aplicarDeptoRapido(d.id) })
      }
    }
    for (const m of todosMun.value) {
      if (esDepto && Number(m.id_departamento) !== Number(auth.idDepartamento)) continue
      if (norm(m.nombre).includes(n)) {
        out.push({
          cat: 'Municipio', val: String(m.nombre),
          sub: [m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' · '),
          aplicar: () => aplicarMunicipioRapido(m.id, m.id_provincia, m.id_departamento)
        })
      }
    }
    for (const p of todasProv.value) {
      if (esDepto && Number(p.id_departamento) !== Number(auth.idDepartamento)) continue
      if (norm(p.nombre).includes(n)) out.push({ cat: 'Provincia', val: String(p.nombre), sub: p.departamento?.nombre ?? '', aplicar: () => aplicarProvinciaRapida(p.id, p.id_departamento) })
    }
  }

  for (const e of catalogos.tiposEvento) {
    if (norm(e.nombre).includes(n)) out.push({ cat: 'Evento', val: String(e.nombre), sub: '', aplicar: () => aplicarEventoRapido((e as any).id_tipo_evento ?? (e as any).id, e.nombre) })
  }

  const peso = (c: string) => ({ Departamento: 0, Municipio: 1, Provincia: 2, Evento: 3 } as Record<string, number>)[c] ?? 5
  out.sort((a, b) => (peso(a.cat) - peso(b.cat)) || a.val.localeCompare(b.val, 'es', { sensitivity: 'base' }))
  return out.slice(0, 12)
})

async function aplicarDeptoRapido(id: number) {
  if (isLockedGeo.value) return
  filtroDepto.value = id
  await onDeptoChange()
}
async function aplicarProvinciaRapida(idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) filtroDepto.value = idDepto
  filtroProv.value = idProv
  if (!isLockedGeo.value) await catalogos.fetchProvincias(idDepto).catch(() => {})
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = null
  aplicarFiltros()
}
async function aplicarMunicipioRapido(id: number, idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) filtroDepto.value = idDepto
  filtroProv.value = idProv
  filtroMun.value = id
  if (!isLockedGeo.value) await catalogos.fetchProvincias(idDepto).catch(() => {})
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  aplicarFiltros()
}
function aplicarEventoRapido(id: number, nombre: string) {
  filtroTipoEvento.value = id
  qRapida.value = nombre
  onTipoEventoChange()
}

function elegirSugg(s: Sugg) {
  qAbierto.value = false
  qActIdx.value = -1
  if (s.cat !== 'Evento') qRapida.value = s.val
  s.aplicar()
}

function tecladoRapido(ev: KeyboardEvent) {
  if (ev.key === 'Escape') { qAbierto.value = false; return }
  if (!qAbierto.value || !sugerencias.value.length) return
  if (ev.key === 'ArrowDown') { ev.preventDefault(); qActIdx.value = Math.min(qActIdx.value + 1, sugerencias.value.length - 1) }
  else if (ev.key === 'ArrowUp') { ev.preventDefault(); qActIdx.value = Math.max(qActIdx.value - 1, 0) }
  else if (ev.key === 'Enter') { ev.preventDefault(); elegirSugg(sugerencias.value[Math.max(0, qActIdx.value)]) }
}

function partesRapida(val: string): [string, string, string] {
  const n = norm(qRapida.value.trim())
  const i = n ? norm(val).indexOf(n) : -1
  if (i < 0) return [val, '', '']
  return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)]
}

const hayFiltros = computed(() =>
  !!searchInput.value || filtroTipoEvento.value != null || filtroDepto.value != null ||
  filtroProv.value != null || filtroMun.value != null ||
  filtroDesde.value !== rangoDefecto.desde || filtroHasta.value !== rangoDefecto.hasta
)
const filtro = ref<string | number>('todos')

/** Catálogo de estados de localidad cargado desde /edan/localidades-estado. */
const localidadEstados = ref<any[]>([])

/* ── Conteo de fotos por localidad (id_edan_localidad → nº) ── */

const fotoCounts = ref<Record<string, number>>({})

/** Carga el conteo de fotos en una sola consulta paginada (global). */
async function cargarConteosFotos() {
  const counts: Record<string, number> = {}
  let skip = 0
  const limit = 1000
  for (let page = 0; page < 10; page++) {
    try {
      const { items, total } = await listarFotos({}, skip, limit)
      for (const f of items) {
        const idLoc = String(f.idEdanLocalidad ?? f.id_edan_localidad ?? '')
        if (!idLoc) continue
        counts[idLoc] = (counts[idLoc] || 0) + 1
      }
      skip += limit
      if (total == null || skip >= total || !items.length) break
    } catch {
      break
    }
  }
  fotoCounts.value = counts
}

function numFotos(r: any): number {
  return fotoCounts.value[String(r.idEdanLocalidad ?? r.id_edan_localidad ?? r.id_reporte ?? '')] || 0
}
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
/* Nota: las fechas se filtran en el SERVIDOR (`fecha_evento_desde/hasta`);
   el buscador por nombre y el chip de estado se aplican sobre la página cargada. */

const filtered = computed(() => {
  let list = reportes.reportes.filter((r: any) => !r.pendienteEliminacion && soloSusDatos(r))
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
  return [...list].sort((a: any, b: any) => fechaEdanTS(b) - fechaEdanTS(a))
})

const stats = computed(() => {
  // Conteo por estado: sobre la página cargada (mejor esfuerzo);
  // "Todas" usa el total real del servidor (`total` del envelope).
  const base = reportes.reportes.filter((r: any) => !r.pendienteEliminacion && soloSusDatos(r))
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
  items.unshift({ key: 'todos', label: 'Todas', count: reportes.totalServidor ?? base.length })
  return items
})

/* ══════════════ HELPERS DE TARJETA ══════════════ */

function tipoLocalidadNombre(r: any): string {
  const t = r.tipoLocalidad ?? r.tipo_localidad
  if (t && typeof t === 'object') return String(t.nombre ?? t.tipo_localidad_nombre ?? '')
  return String(t || '')
}

function reporterName(r: any): string {
  return r.usuario?.nombre || r.usuarioName || r.nombreReportero || 'Sin reportante'
}

function tipoEvento(r: any): string {
  return r.tipoEventoNombre || r.tipoEvento?.nombre || 'Sin evento'
}

/* ── Badge de tipo de evento: color por `grupo` del catálogo (mismo criterio
     que EdanHistorialView) ── */

const COLOR_POR_GRUPO: Record<string, string> = {
  hidrologico: '#2563eb',
  geologico: '#c2410c',
  meteorologico: '#7c3aed',
  'cambio climatico': '#d97706',
  'antropico y tecnologico': '#dc2626',
  biologico: '#16a34a',
  otro: '#6b7280'
}

function normTexto(s: unknown): string {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
}

function colorPorTipo(idTipo: number | null, nombre: string): string {
  const gris = COLOR_POR_GRUPO.otro
  if (!nombre || nombre === 'Sin evento') return gris
  const cat = catalogos.tiposEvento as any[]
  const porId = idTipo ? cat.find((t: any) => Number(t.id_tipo_evento) === idTipo) : undefined
  const porNombre = porId || cat.find((t: any) => normTexto(t.nombre) === normTexto(nombre))
  if (porNombre?.grupo) {
    const c = COLOR_POR_GRUPO[normTexto(porNombre.grupo)]
    if (c) return c
  }
  const n = normTexto(nombre)
  if (/inund|riada|anegam|turbion|desborde/.test(n)) return COLOR_POR_GRUPO.hidrologico
  if (/desliz|sismo|terremot|temblor|lava|ceniza|volcan|lodo|hundim|derrumb|mazamorra/.test(n)) return COLOR_POR_GRUPO.geologico
  if (/sequi|derretim/.test(n)) return COLOR_POR_GRUPO['cambio climatico']
  if (/incendi|explosi|transporte|colapso|radiacion|contamin|escasez/.test(n)) return COLOR_POR_GRUPO['antropico y tecnologico']
  if (/plaga/.test(n)) return COLOR_POR_GRUPO.biologico
  if (/helad|graniz|torment|viento|tornado|lluvia|nevada|frio|calor|arena/.test(n)) return COLOR_POR_GRUPO.meteorologico
  return gris
}

function colorEvento(r: any): string {
  return colorPorTipo(Number(r.id_tipo_evento) || null, tipoEvento(r))
}

function estiloEvento(r: any): Record<string, string> {
  const c = colorEvento(r)
  return { backgroundColor: `${c}1f`, color: c, borderColor: `${c}59` }
}

function badgeStyle(r: any) {
  const c = estadoInfo(r).color
  return { color: c, background: `${c}0d`, borderColor: `${c}30` }
}

function esBorrador(r: any): boolean {
  return estadoInfo(r).key === 'borrador'
}

/**
 * Regla ÚNICA de edición, idéntica a la del wizard
 * (`ReporteFormView.puedeEditar` = dueño + borrador(1)/rechazado(4)).
 * Así el listado no ofrece "Editar" un formulario que el wizard abriría en
 * solo-lectura, ni esconde el de un EDAN devuelto que sí se puede corregir.
 * `id_usuario` llega en el listado (`/edan/localidades/filtrar`), verificado.
 */
function puedeEditarReporte(r: any): boolean {
  // Rol 1 (superadmin) puede editar excepcionalmente cualquier EDAN; rol 6/7: dueño + borrador/rechazado.
  return esFormularioEditable(r.id_usuario ?? r.idUsuario, estadoNum(r), auth.userId, auth.idRol)
}

/** Eliminar conserva su semántica actual (solo borrador, y roles de captura). */
function puedeEliminarReporte(r: any): boolean {
  if (!esBorrador(r)) return false
  const rol = auth.idRol ?? -1
  return rol !== 1 && rol !== 18 && ![2, 3, 4, 9].includes(rol)
}

/** Motivo del rechazo UGR (`observacion_estado`, ya viene en GET filtrar/detalle). */
function observacionUGR(r: any): string {
  return String(r.observacionEstado ?? r.observacion_estado ?? '').trim()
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
  // parseFechaLocal: `YYYY-MM-DD` → hora local (con new Date(d) en UTC
  // mostraba el día ANTERIOR en Bolivia, ej. 2026-09-15 → "14 sept").
  return parseFechaLocal(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

/* ══════════════ FILTROS GEOGRAFÍA / TIPO EVENTO (vía API) ══════════════ */

let debounceFiltros: ReturnType<typeof setTimeout> | null = null

function paramsFiltros(): Record<string, any> {
  const p: Record<string, any> = {}
  // Compatibilidad por rol/geografía:
  //  - r1-4 (nacional): los filtros geo que elija el usuario.
  //  - r5/9 (departamento): id_departamento fijo = su departamento + prov/mun elegidos.
  //  - r6/8 (municipio): el server ya escopea por token; no se mandan geo.
  //  - r7 (propio): el server da su municipio y la web añade id_usuario (AND).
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
  // (el API las declara `format: date`; con hora da 422 y se vacía la lista).
  if (filtroDesde.value) p.fecha_evento_desde = filtroDesde.value
  if (filtroHasta.value) p.fecha_evento_hasta = filtroHasta.value
  // Chip de estado → filtro AND server-side (id_edan_localidad_estado).
  if (typeof filtro.value === 'number') p.id_estado = filtro.value
  // Rol 7: "solo sus datos" — la web manda id_usuario SIEMPRE (defensa client-side).
  Object.assign(p, alcancePropioParams())
  return p
}

function aplicarFiltros() {
  if (debounceFiltros) clearTimeout(debounceFiltros)
  debounceFiltros = setTimeout(() => {
    reportes.loadLocalidadesFiltradas(paramsFiltros(), { resetPagina: true })
  }, 350)
}

/* Cambiar el chip de estado recarga server-side (id_estado viaja como filtro AND). */
watch(filtro, () => aplicarFiltros())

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
  // "Limpiar" vuelve al default (1 enero año actual → hoy).
  filtroDesde.value = rangoDefecto.desde
  filtroHasta.value = rangoDefecto.hasta
  filtro.value = 'todos'
  searchInput.value = ''
  qRapida.value = ''
  qAbierto.value = false
  aplicarFiltros()
}

onMounted(async () => {
  if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
  if (!catalogos.tiposEvento.length) await catalogos.fetchCatalogs()
  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
    filtroDepto.value = auth.idDepartamento
    await catalogos.fetchProvincias(auth.idDepartamento)
  }
  reportes.loadLocalidadesFiltradas(paramsFiltros(), { resetPagina: true })
  cargarConteosFotos().catch(() => { /* tolerante: el conteo es opcional */ })
  edanV2Service.getLocalidadesEstados()
    .then((d) => { localidadEstados.value = d || [] })
    .catch(() => { localidadEstados.value = [] })
})

/* ══════════════ PAGINACIÓN SERVER-SIDE ══════════════ */

const totalPaginas = computed(() => {
  const t = reportes.totalServidor
  if (t == null || t <= 0) return 1
  return Math.max(1, Math.ceil(t / reportes.porPagina))
})
const rangoInicio = computed(() => (reportes.pagina - 1) * reportes.porPagina + 1)
const rangoFin = computed(() => rangoInicio.value - 1 + filtered.value.length)

function onPorPaginaChange(e: Event) {
  reportes.setPorPagina(Number((e.target as HTMLSelectElement).value))
}
</script>

<style scoped>
.historial-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}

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

/* Búsqueda rápida (sugerencias) */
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
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.loc-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: 12px;
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: box-shadow 0.2s ease, border-color 0.2s ease;
}

.loc-card:hover {
  border-color: var(--gray-200);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
}

/* Fila superior: ident + badge de evento | estado + acciones */
.lc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.lc-ident {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.lc-id { font-size: 12px; font-weight: 700; color: var(--gray-500); }

.lc-badge-evento {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.4;
  white-space: nowrap;
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.lc-badge-evento::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.85;
  flex-shrink: 0;
}

.lc-side {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  flex-wrap: wrap;
}

/* Nombre con tag de tipo de localidad */
.lc-title {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 14px;
  font-weight: 600;
  color: var(--gray-900);
  margin: 0;
  transition: color 0.15s ease;
}
.loc-card:hover .lc-title { color: var(--primary); }

.lc-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  background: var(--gray-100);
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-600);
}

/* Meta: fecha · reportante · fotos */
.lc-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.lc-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--gray-500);
}
.lc-meta-item svg { opacity: 0.7; flex-shrink: 0; }
.lc-meta-sep { color: var(--gray-300); }

/* Secciones activas */
.lc-sections {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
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

/* Badge de estado (píldora) */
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

.lc-actions { display: flex; gap: 6px; }

.lc-actions { display: flex; gap: 6px; }

.lc-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 11px;
  border-radius: 8px;
  border: 1px solid var(--gray-200);
  font-size: 11.5px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  transition: var(--transition);
  background: var(--white);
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
/* Motivo del rechazo UGR visible en la tarjeta del historial */
.lc-obs {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  margin-top: 8px;
  background: #FEF2F2;
  border-left: 3px solid #B91C1C;
  color: #7F1D1D;
  font-size: 12px;
  line-height: 1.45;
  padding: 8px 10px;
  border-radius: 0 8px 8px 0;
}
.lc-obs b { font-weight: 700; }
.lc-obs svg { flex: none; margin-top: 2px; }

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

/* ═══════ PAGINACIÓN SERVER-SIDE ═══════ */
.paginacion {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 14px;
  padding: 8px 10px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
}
.pag-info { font-size: 12.5px; color: var(--gray-500); }
.pag-size .input { padding: 5px 8px; font-size: 12.5px; }
.pag-nav { display: inline-flex; align-items: center; gap: 8px; }
.pag-nav .btn:disabled { opacity: 0.45; cursor: not-allowed; }

@media (max-width: 768px) {
  .page-head { flex-direction: column; align-items: flex-start; }
  .filtros-bar { width: 100%; }
  .lc-top { flex-direction: column; align-items: flex-start; }
  .lc-side { width: 100%; justify-content: space-between; }
}
</style>