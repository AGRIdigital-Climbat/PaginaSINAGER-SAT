<template>
  <div class="ah-page">
    <div class="ah-top">
      <div>
        <p class="ah-kicker">RIDA · Respuesta inmediata</p>
        <h1 class="ah-title">Gestión de Respuesta Inmediata (UMEE)</h1>
        <p class="ah-sub">Bandeja de expedientes UMEE. Revisa qué casos requieren acción, entra al expediente y gestiona el flujo de aprobación.</p>
      </div>
      <div class="ah-top-actions">
        <span v-if="actualizadoLabel" class="ah-updated">Actualizado {{ actualizadoLabel }}</span>
        <button type="button" class="btn btn-ghost btn-sm" @click="cargar(true)" :disabled="cargando">{{ cargando ? 'Actualizando…' : 'Actualizar' }}</button>
      </div>
    </div>

    <section class="ah-kpis">
      <button type="button" class="ah-kpi" :class="{ on: filtroRapido==='accion' }" @click="setFiltroRapido('accion')">
        <span class="ah-kpi-label">Requieren acción</span>
        <span class="ah-kpi-num">{{ kpis.accion }}</span>
        <span class="ah-kpi-hint">pendientes de gestión</span>
      </button>
      <button type="button" class="ah-kpi" :class="{ on: filtroRapido==='proceso' }" @click="setFiltroRapido('proceso')">
        <span class="ah-kpi-label">En proceso</span>
        <span class="ah-kpi-num">{{ kpis.proceso }}</span>
        <span class="ah-kpi-hint">en flujo de aprobación</span>
      </button>
      <button type="button" class="ah-kpi" :class="{ on: filtroRapido==='observadas' }" @click="setFiltroRapido('observadas')">
        <span class="ah-kpi-label">Observadas / rechazadas</span>
        <span class="ah-kpi-num" :class="kpis.obs ? 'is-warn' : ''">{{ kpis.obs }}</span>
        <span class="ah-kpi-hint">requieren corrección o revisión</span>
      </button>
      <button type="button" class="ah-kpi" :class="{ on: filtroRapido==='cerradas' }" @click="setFiltroRapido('cerradas')">
        <span class="ah-kpi-label">Cerradas</span>
        <span class="ah-kpi-num is-ok">{{ kpis.cerradas }}</span>
        <span class="ah-kpi-hint">finalizadas</span>
      </button>
    </section>

    <div class="ah-panel">
      <div class="ah-panel-head">
        <div>
          <h2>Expedientes</h2>
          <p class="ah-panel-sub">{{ filtrados.length }} de {{ filas.length }} expediente(s){{ idEvento ? ' · filtrado por evento RIDA #' + idEvento : '' }}</p>
        </div>
      </div>

      <div class="ah-filtros">
        <div class="ah-field ah-field--grow filtro-buscador">
          <label>Búsqueda rápida</label>
          <div class="fb-wrap">
            <input v-model="q" type="text" class="ah-input" placeholder="Dpto, provincia, municipio, código RIDA..." autocomplete="off"
              @focus="qAbierto = true; cargarGeo()" @blur="qAbierto = false" @input="qAbierto = true; qActIdx = -1" @keydown="tecladoRapido" />
            <ul v-if="qAbierto && sugerencias.length" class="fb-sug">
              <li v-for="(s, i) in sugerencias" :key="s.cat + '|' + s.val" :class="{ 'fb-act': i === qActIdx }" @mousedown.prevent="elegirSugg(s)" @mouseenter="qActIdx = i">
                <span class="fb-cat" :data-cat="s.cat.toLowerCase()">{{ s.cat }}</span>
                <span class="fb-txt"><template v-for="(p, pi) in partesRapida(s.val)" :key="pi"><b v-if="pi === 1" class="fb-hit">{{ p }}</b><template v-else>{{ p }}</template></template><i v-if="s.sub" class="fb-sub">{{ s.sub }}</i></span>
              </li>
            </ul>
          </div>
        </div>
        <label class="ah-field">
          <span>Estado</span>
          <select v-model="estadoFiltro" class="ah-input">
            <option value="">Todos</option>
            <option v-for="e in estadosDisponibles" :key="e" :value="e">{{ etiquetaEstadoTexto(e) }}</option>
          </select>
        </label>
        <template v-if="!isLockedGeo">
          <label class="ah-field">
            <span>Departamento</span>
            <select v-model="filtroDepto" @change="onDeptoChange" class="ah-input">
              <option :value="null">Todos</option>
              <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
            </select>
          </label>
          <label class="ah-field">
            <span>Provincia</span>
            <select v-model="filtroProv" @change="onProvChange" class="ah-input" :disabled="!filtroDepto">
              <option :value="null">Todas</option>
              <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </label>
          <label class="ah-field">
            <span>Municipio</span>
            <select v-model="filtroMun" @change="onMunChange" class="ah-input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </label>
        </template>
        <template v-else-if="alcanceGeo === 'departamento'">
          <label class="ah-field">
            <span>Departamento</span>
            <select v-model="filtroDepto" class="ah-input" disabled>
              <option :value="auth.idDepartamento">{{ auth.departamentoNombre ?? '' }}</option>
            </select>
          </label>
          <label class="ah-field">
            <span>Provincia</span>
            <select v-model="filtroProv" @change="onProvChange" class="ah-input">
              <option :value="null">Todas</option>
              <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </label>
          <label class="ah-field">
            <span>Municipio</span>
            <select v-model="filtroMun" @change="onMunChange" class="ah-input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </label>
        </template>
        <label class="ah-field" v-else>
          <span>Municipio</span>
          <input type="text" class="ah-input" :value="auth.municipioNombre ?? ''" disabled />
        </label>

        <label class="ah-field">
          <span>Desde</span>
          <input type="date" v-model="filtroDesde" @change="onFechasChange" class="ah-input" />
        </label>
        <label class="ah-field">
          <span>Hasta</span>
          <input type="date" v-model="filtroHasta" @change="onFechasChange" class="ah-input" />
        </label>
        <label class="ah-field">
          <span>Orden</span>
          <select v-model="orden" class="ah-input">
            <option value="reciente">Más reciente</option>
            <option value="antiguo">Más antiguo</option>
            <option value="dias">Más días en estado</option>
          </select>
        </label>
      </div>

      <div class="ah-chips">
        <button type="button" class="ah-chip" :class="{ on: filtroRapido==='todos' }" @click="setFiltroRapido('todos')">Todos</button>
        <button type="button" class="ah-chip" :class="{ on: filtroRapido==='accion' }" @click="setFiltroRapido('accion')">Requieren acción</button>
        <button type="button" class="ah-chip" :class="{ on: filtroRapido==='proceso' }" @click="setFiltroRapido('proceso')">En proceso</button>
        <button type="button" class="ah-chip" :class="{ on: filtroRapido==='observadas' }" @click="setFiltroRapido('observadas')">Observadas/Rechazadas</button>
        <button type="button" class="ah-chip" :class="{ on: filtroRapido==='cerradas' }" @click="setFiltroRapido('cerradas')">Cerradas</button>
      </div>

      <div v-if="cargando && !filas.length" class="ah-loading">
        <div class="loading-spinner" style="width:28px;height:28px"></div>
        <span>Cargando expedientes…</span>
      </div>

      <div v-else-if="error" class="ah-error">{{ error }}</div>

      <div v-else-if="!filtrados.length" class="ah-empty">
        <p class="ah-empty-title">{{ filas.length ? 'Sin resultados' : 'No hay expedientes todavía' }}</p>
        <p class="ah-empty-sub">{{ filas.length ? 'Prueba con otro filtro o búsqueda.' : 'Los expedientes de Respuesta Inmediata se generan desde un evento RIDA.' }}</p>
        <button v-if="!filas.length" type="button" class="btn btn-primary btn-sm" @click="router.push('/sinagersat/rida/eventos')">Ir a eventos RIDA</button>
      </div>

      <div v-else class="ah-list">
        <article v-for="p in filtrados" :key="p.idSolicitud" class="ah-card" @click="abrir(p)">
          <div class="ah-card-main">
            <div class="ah-card-top">
              <span class="ah-estado" :class="tonoClase(p)">{{ etiquetaEstado(p) }}</span>
              <span class="ah-code">Solicitud #{{ p.idSolicitud }}</span>
              <span v-if="p.codigoRida" class="ah-code ah-code--rida">{{ p.codigoRida }}</span>
              <span v-if="p.nivelActual" class="ah-code">Nivel: {{ p.nivelActual }}</span>
              <span v-if="diasEnEstado(p) != null" class="ah-days" :class="{ 'is-warn': (diasEnEstado(p) || 0) >= 7 }">{{ diasEnEstado(p) }} día(s) en estado</span>
            </div>
            <h3 class="ah-card-title">{{ p.nombreMunicipio || 'Municipio no definido' }}<span class="ah-sep">·</span><span class="ah-card-subtitle">Respuesta Inmediata (UMEE)</span></h3>
            <div class="ah-meta">
              <span>{{ p.nombreDepartamento || '—' }}</span>
              <span class="ah-meta-dot"></span>
              <span>{{ fmtFecha(p.fechaUltimoEvento || p.fechaInicio) }}</span>
              <span v-if="p.asignadoNombre" class="ah-meta-dot"></span>
              <span v-if="p.asignadoNombre">Responsable: {{ p.asignadoNombre }}</span>
            </div>
          </div>

          <div class="ah-card-right">
            <div class="ah-next">
              <span class="ah-next-label">Siguiente paso</span>
              <span class="ah-next-value">{{ siguientePaso(p) }}</span>
            </div>
            <button type="button" class="btn btn-primary btn-sm ah-open" @click.stop="abrir(p)">Gestionar</button>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { rangoUltimoAnio } from '../utils/fechas'
import { procesosService, type ProcesoBandeja } from '../api/procesos'

const route = useRoute()
const router = useRouter()
const catalogos = useCatalogosStore()
const auth = useAuthStore()

const filas = ref<ProcesoBandeja[]>([])
const cargando = ref(false)
const error = ref('')
const actualizadoAt = ref<Date | null>(null)

const q = ref('')
const estadoFiltro = ref('')
const municipioFiltro = ref('')

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')
const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroDesde = ref(rangoUltimoAnio().desde)
const filtroHasta = ref(rangoUltimoAnio().hasta)
const filtroRapido = ref<'todos' | 'accion' | 'proceso' | 'observadas' | 'cerradas'>('todos')
const orden = ref<'reciente' | 'antiguo' | 'dias'>('reciente')

const idEvento = computed(() => {
  const qv = route.query.evento
  const v = Array.isArray(qv) ? qv[0] : qv
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
})

const actualizadoLabel = computed(() => actualizadoAt.value ? actualizadoAt.value.toLocaleString('es-BO', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '')

function normEstado(p: ProcesoBandeja): string {
  return String(p.estadoGlobal || p.etapa || '').toUpperCase()
}
function etiquetaEstado(p: ProcesoBandeja): string {
  return etiquetaEstadoTexto(normEstado(p) || p.nivelActual || 'Sin estado')
}
function etiquetaEstadoTexto(v: string): string {
  const c = String(v || '').toUpperCase()
  if (!c) return 'Sin estado'
  if (c.includes('EN_APROBACION')) return 'En aprobación'
  if (c.includes('BORRADOR')) return 'Borrador'
  if (c.includes('ENVIAD')) return 'Enviada'
  if (c.includes('OBSERV')) return 'Observada'
  if (c.includes('RECHAZ')) return 'Rechazada'
  if (c.includes('CERR')) return 'Cerrada'
  if (c.includes('APROB')) return 'Aprobada'
  return c.replace(/_/g, ' ')
}
function tonoClase(p: ProcesoBandeja): string {
  const c = normEstado(p)
  if (c.includes('CERR')) return 'is-neutral'
  if (c.includes('RECHAZ') || c.includes('OBSERV')) return 'is-danger'
  if (c.includes('APROB')) return 'is-ok'
  return 'is-info'
}
function diasEnEstado(p: ProcesoBandeja): number | null {
  const n = Number(p.diasEnEstado)
  return Number.isFinite(n) ? n : null
}
function fmtFecha(v: any): string {
  if (!v) return '—'
  const s = String(v)
  const d = new Date(s)
  return isNaN(d.getTime()) ? s.slice(0, 10) : d.toLocaleDateString('es-BO')
}
function esCerrada(p: ProcesoBandeja) { return normEstado(p).includes('CERR') }
function esObservada(p: ProcesoBandeja) { const c = normEstado(p); return c.includes('OBSERV') || c.includes('RECHAZ') }
function esProceso(p: ProcesoBandeja) { return !esCerrada(p) && !esObservada(p) }
function esAccion(p: ProcesoBandeja) {
  const c = normEstado(p)
  return !esCerrada(p) && !esObservada(p) && (
    c.includes('PEND') || c.includes('APROBACION') || c.includes('EN_APROBACION') || c.includes('BORRADOR') || c.includes('ENVIAD') || c.includes('PREPAR') || c.includes('DESPACH') || c.includes('AUTORIZ')
  )
}

function siguientePaso(p: ProcesoBandeja): string {
  const c = normEstado(p)
  const n = String(p.nivelActual || '').toUpperCase()
  if (c.includes('CERR')) return 'Caso cerrado'
  if (c.includes('RECHAZ')) return 'Revisar rechazo / definir reapertura'
  if (c.includes('OBSERV')) return 'Corregir observaciones y reenviar'
  if (n.includes('CIERRE') || c.includes('ENTREG')) return 'Verificar cierre y acta de entrega'
  if (n.includes('ENTREGA') || c.includes('DESPACH')) return 'Confirmar entrega / recepción'
  if (n.includes('SUMINISTRO')) return 'Preparar suministro / solicitud de salida (PECOSA)'
  if (n.includes('AUTORIZ')) return 'Gestionar autorización y salida'
  if (n.includes('FACTIBILIDAD')) return 'Revisar factibilidad / disponibilidad'
  if (n.includes('REQUERIMIENTO')) return 'Registrar y validar requerimientos'
  if (n.includes('CONFORMACION')) return 'Conformar comando de incidente'
  if (n.includes('VALIDACION')) return 'Validar expediente y checklist'
  if (c.includes('ENVIAD') || c.includes('BORRADOR')) return 'Completar datos y enviar al motor'
  return 'Revisar expediente'
}

const municipios = computed(() => [...new Set(filas.value.map(f => f.nombreMunicipio).filter(Boolean) as string[])].sort((a,b)=>a.localeCompare(b,'es')))
const estadosDisponibles = computed(() => [...new Set(filas.value.map(f => normEstado(f)).filter(Boolean))].sort())

const kpis = computed(() => {
  const all = filas.value
  return {
    accion: all.filter(esAccion).length,
    proceso: all.filter(esProceso).length,
    obs: all.filter(esObservada).length,
    cerradas: all.filter(esCerrada).length
  }
})

function fechaBase(p: ProcesoBandeja): number | null {
  const f = String(p.fechaInicio || (p as any).fechaSolicitud || (p as any).fechaUltimoEvento || '').trim()
  if (!f) return null
  const t = new Date(f.length > 10 ? f : `${f}T00:00:00`).getTime()
  return Number.isNaN(t) ? null : t
}
function pasaFechas(p: ProcesoBandeja): boolean {
  if (!filtroDesde.value && !filtroHasta.value) return true
  const t = fechaBase(p)
  if (t == null) return false
  if (filtroDesde.value && t < new Date(`${filtroDesde.value}T00:00:00`).getTime()) return false
  if (filtroHasta.value && t > new Date(`${filtroHasta.value}T23:59:59`).getTime()) return false
  return true
}

/* Búsqueda rápida (sugerencias geo) */
const qAbierto = ref(false)
const qActIdx = ref(-1)
const todosMun = ref<any[]>([])
let geoCargando = false
function norm(s: string): string { return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
async function cargarGeo() { if (todosMun.value.length || geoCargando) return; geoCargando = true; try { todosMun.value = await catalogosService.getTodosMunicipios() } catch {} finally { geoCargando = false } }
const todasProv = computed(() => { const m = new Map<number, any>(); for (const x of todosMun.value) { const p = x.provincia; if (p?.id) m.set(p.id, p) } return [...m.values()] })
interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }
const sugerencias = computed<Sugg[]>(() => {
  const n = norm(q.value.trim()); if (n.length < 2) return []
  const out: Sugg[] = []; const esMunicipal = alcanceGeo.value === 'municipio'; const esDepto = alcanceGeo.value === 'departamento'
  if (!esMunicipal) {
    if (!isLockedGeo.value) for (const d of catalogos.departamentos) { if (norm(d.nombre).includes(n)) out.push({ cat: 'Departamento', val: String(d.nombre), sub: '', aplicar: () => aplicarDeptoRapido(d.id) }) }
    for (const m of todosMun.value) { if (esDepto && Number(m.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(m.nombre).includes(n)) out.push({ cat: 'Municipio', val: String(m.nombre), sub: [m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' ? '), aplicar: () => aplicarMunicipioRapido(m.id, m.id_provincia, m.id_departamento) }) }
    for (const p of todasProv.value) { if (esDepto && Number(p.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(p.nombre).includes(n)) out.push({ cat: 'Provincia', val: String(p.nombre), sub: p.departamento?.nombre ?? '', aplicar: () => aplicarProvinciaRapida(p.id, p.id_departamento) }) }
  }
  const peso = (c: string) => ({ Departamento: 0, Municipio: 1, Provincia: 2 } as Record<string, number>)[c] ?? 5
  out.sort((a, b) => (peso(a.cat) - peso(b.cat)) || a.val.localeCompare(b.val, 'es', { sensitivity: 'base' })); return out.slice(0, 12)
})
async function aplicarDeptoRapido(id: number) { if (isLockedGeo.value) return; filtroDepto.value = id; await onDeptoChange() }
async function aplicarProvinciaRapida(idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = null; cargar()
}
async function aplicarMunicipioRapido(id: number, idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = id; cargar()
}
function elegirSugg(s: Sugg) { qAbierto.value = false; qActIdx.value = -1; q.value = s.val; s.aplicar() }
function tecladoRapido(ev: KeyboardEvent) { if (ev.key === 'Escape') { qAbierto.value = false; return } if (!qAbierto.value || !sugerencias.value.length) return; if (ev.key === 'ArrowDown') { ev.preventDefault(); qActIdx.value = Math.min(qActIdx.value + 1, sugerencias.value.length - 1) } else if (ev.key === 'ArrowUp') { ev.preventDefault(); qActIdx.value = Math.max(qActIdx.value - 1, 0) } else if (ev.key === 'Enter' && qActIdx.value >= 0) { ev.preventDefault(); elegirSugg(sugerencias.value[qActIdx.value]) } }
function partesRapida(val: string): [string, string, string] { const n = norm(q.value.trim()); const i = n ? norm(val).indexOf(n) : -1; if (i < 0) return [val, '', '']; return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)] }

async function onDeptoChange() { filtroProv.value = null; filtroMun.value = null; if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value); cargar() }
async function onProvChange() { filtroMun.value = null; const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value; if (filtroProv.value && depto) await catalogos.fetchMunicipios(filtroProv.value, depto); cargar() }
async function onMunChange() { cargar() }
function onFechasChange() { /* filtra localmente */ }

const filtrados = computed(() => {
  let rows = [...filas.value]
  rows = rows.filter(pasaFechas)
  const qq = q.value.trim().toLowerCase()
  if (qq) {
    rows = rows.filter(p => {
      const hay = [p.idSolicitud, p.codigoRida, p.nombreMunicipio, p.nombreDepartamento, p.nivelActual, etiquetaEstado(p), p.asignadoNombre]
        .map(v => String(v ?? '').toLowerCase()).join(' ')
      return hay.includes(qq)
    })
  }
  if (estadoFiltro.value) rows = rows.filter(p => normEstado(p) === estadoFiltro.value.toUpperCase())
  if (filtroRapido.value === 'accion') rows = rows.filter(esAccion)
  else if (filtroRapido.value === 'proceso') rows = rows.filter(esProceso)
  else if (filtroRapido.value === 'observadas') rows = rows.filter(esObservada)
  else if (filtroRapido.value === 'cerradas') rows = rows.filter(esCerrada)

  rows.sort((a,b) => {
    if (orden.value === 'dias') return (diasEnEstado(b) || 0) - (diasEnEstado(a) || 0)
    const da = String(a.fechaUltimoEvento || a.fechaInicio || '').slice(0, 19)
    const db = String(b.fechaUltimoEvento || b.fechaInicio || '').slice(0, 19)
    return orden.value === 'antiguo' ? da.localeCompare(db) : db.localeCompare(da)
  })
  return rows
})

function setFiltroRapido(v: typeof filtroRapido.value) {
  filtroRapido.value = filtroRapido.value === v && v !== 'todos' ? 'todos' : v
  if (v !== 'todos') estadoFiltro.value = ''
}

function filtrosGeo(): any {
  const p: any = { motor: 'RESPUESTA_INMEDIATA', idEventoRida: idEvento.value ?? undefined, todos: true }
  if (alcanceGeo.value === 'nacional') {
    if (filtroDepto.value != null) p.idDepartamento = filtroDepto.value
    if (filtroProv.value != null) p.idProvincia = filtroProv.value
    if (filtroMun.value != null) p.idMunicipio = filtroMun.value
  } else if (alcanceGeo.value === 'departamento') {
    if (filtroProv.value != null) p.idProvincia = filtroProv.value
    if (filtroMun.value != null) p.idMunicipio = filtroMun.value
  }
  return p
}

async function cargar(suave = false) {
  if (!suave) cargando.value = true
  error.value = ''
  try {
    const pageLimit = 100
    let skip = 0
    let rows: ProcesoBandeja[] = []
    let total = Infinity
    while (rows.length < total && skip < 2000) {
      const res = await procesosService.listar({ ...filtrosGeo(), limit: pageLimit, skip } as any)
      const chunk = (res.rows || []) as ProcesoBandeja[]
      total = Number(res.total ?? chunk.length)
      rows = rows.concat(chunk)
      if (!chunk.length) break
      skip += pageLimit
      if (chunk.length < pageLimit) break
    }
    filas.value = rows
    actualizadoAt.value = new Date()
  } catch (e: any) {
    const d = e?.response?.data?.detail
    error.value = Array.isArray(d) ? d.map((x: any) => x?.msg || JSON.stringify(x)).join(' · ') : (d || e?.message || 'No se pudieron cargar los expedientes.')
  } finally {
    cargando.value = false
  }
}

function abrir(p: ProcesoBandeja) {
  router.push(`/sinagersat/umee/expediente/${p.idSolicitud}`)
}

watch(idEvento, () => cargar())
onMounted(async () => {
  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) { filtroDepto.value = auth.idDepartamento; catalogos.fetchProvincias(auth.idDepartamento) }
  else { catalogos.fetchDepartamentos() }
  await cargar()
})
</script>

﻿<style scoped>
.ah-page { width: 100%;
  display: flex;
  flex-direction: column; padding: 1rem 1.25rem 1.5rem; box-sizing: border-box; color: var(--gray-800); }
.ah-top { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; margin-bottom: 1rem; }
.ah-kicker { margin: 0 0 0.2rem; font-size: 0.66rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gray-500); }
.ah-title { margin: 0; font-size: 1.45rem; color: var(--gray-900); }
.ah-sub { margin: 0.35rem 0 0; font-size: 0.8rem; color: var(--gray-500); max-width: 760px; }
.ah-top-actions { display: flex; align-items: center; gap: 0.75rem; margin-left: auto; }
.ah-updated { font-size: 0.72rem; color: var(--gray-400); }

.ah-kpis { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.ah-kpi { background: #fff; border: 1px solid var(--gray-200); border-radius: 14px; padding: 0.9rem 1rem; text-align: left; cursor: pointer; transition: border-color .15s, box-shadow .15s, transform .1s; }
.ah-kpi:hover { border-color: #B9D3B5; transform: translateY(-1px); }
.ah-kpi.on { border-color: #1a5c14; box-shadow: 0 0 0 2px rgba(26,92,20,0.06); }
.ah-kpi-label { display: block; font-size: 0.64rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--gray-500); margin-bottom: 0.35rem; }
.ah-kpi-num { display: block; font-size: 1.8rem; line-height: 1; font-weight: 800; color: var(--gray-900); }
.ah-kpi-num.is-warn { color: #B45309; }
.ah-kpi-num.is-ok { color: #166534; }
.ah-kpi-hint { display: block; margin-top: 0.35rem; font-size: 0.7rem; color: var(--gray-400); }

.ah-panel { background: #fff; border: 1px solid var(--gray-200); border-radius: 16px; padding: 1rem; }
.ah-panel-head { margin-bottom: 0.9rem; }
.ah-panel-head h2 { margin: 0; font-size: 1rem; color: var(--gray-900); }
.ah-panel-sub { margin: 0.25rem 0 0; font-size: 0.76rem; color: var(--gray-500); }

.ah-filtros { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: flex-end; margin-bottom: 0.8rem; }
.ah-field { display: flex; flex-direction: column; gap: 0.3rem; min-width: 170px; }
.ah-field span { font-size: 0.68rem; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: 0.04em; }
.ah-field--grow { flex: 1; min-width: 240px; }
/* Búsqueda rápida */
.filtro-buscador { position: relative; }
.filtro-buscador > label { font-size: 0.72rem; font-weight: 700; color: var(--gray-500); }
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
.ah-input { width: 100%; box-sizing: border-box; border: 1px solid var(--gray-300); border-radius: 10px; padding: 0.58rem 0.75rem; font: inherit; font-size: 0.8rem; color: var(--gray-800); background: #fff; }
.ah-input:focus { outline: none; border-color: #7FAF79; box-shadow: 0 0 0 3px rgba(26,92,20,0.06); }

.ah-chips { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.9rem; }
.ah-chip { border: 1px solid var(--gray-200); background: #fff; color: var(--gray-600); padding: 0.4rem 0.75rem; border-radius: 999px; font-size: 0.72rem; font-weight: 600; cursor: pointer; }
.ah-chip.on { background: #1a3d16; color: #fff; border-color: #1a3d16; }

.ah-loading { display: flex; align-items: center; gap: 0.75rem; padding: 1.5rem 0.5rem; color: var(--gray-500); font-size: 0.85rem; }
.ah-error { background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; padding: 0.75rem 0.9rem; border-radius: 10px; font-size: 0.8rem; }
.ah-empty { padding: 2rem 1rem; text-align: center; border: 1px dashed var(--gray-200); border-radius: 14px; background: #FAFCFA; }
.ah-empty-title { margin: 0; font-size: 0.95rem; font-weight: 700; color: var(--gray-700); }
.ah-empty-sub { margin: 0.35rem 0 0.9rem; font-size: 0.78rem; color: var(--gray-500); }

.ah-list { display: flex; flex-direction: column; }
.ah-card { display: flex; justify-content: space-between; gap: 1rem; align-items: center; padding: 0.95rem 0.25rem; border-bottom: 1px solid var(--gray-100); cursor: pointer; border-radius: 10px; }
.ah-card:hover { background: #FAFCFA; }
.ah-card:last-child { border-bottom: 0; }
.ah-card-main { min-width: 0; flex: 1; }
.ah-card-top { display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap; margin-bottom: 0.3rem; }
.ah-estado { display: inline-flex; padding: 0.18rem 0.55rem; border-radius: 999px; font-size: 0.63rem; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; white-space: nowrap; }
.ah-estado.is-ok { background: #DCFCE7; color: #166534; }
.ah-estado.is-warn { background: #FEF3C7; color: #92400E; }
.ah-estado.is-danger { background: #FEE2E2; color: #B91C1C; }
.ah-estado.is-info { background: #DBEAFE; color: #1D4ED8; }
.ah-estado.is-neutral { background: #F3F4F6; color: #4B5563; }
.ah-code { font-size: 0.72rem; color: var(--gray-500); font-weight: 600; }
.ah-code--rida { color: #1a5c14; }
.ah-days { margin-left: auto; font-size: 0.7rem; color: var(--gray-400); }
.ah-days.is-warn { color: #B45309; font-weight: 700; }
.ah-card-title { margin: 0; font-size: 0.92rem; font-weight: 700; color: var(--gray-900); }
.ah-sep { margin: 0 0.4rem; color: var(--gray-300); }
.ah-card-subtitle { font-weight: 500; color: var(--gray-600); }
.ah-meta { margin-top: 0.3rem; display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; font-size: 0.74rem; color: var(--gray-500); }
.ah-meta-dot { width: 3px; height: 3px; border-radius: 50%; background: var(--gray-300); flex-shrink: 0; }

.ah-card-right { display: flex; align-items: center; gap: 1rem; flex-shrink: 0; }
.ah-next { text-align: right; min-width: 180px; }
.ah-next-label { display: block; font-size: 0.62rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--gray-400); margin-bottom: 0.2rem; }
.ah-next-value { display: block; font-size: 0.76rem; color: var(--gray-700); font-weight: 500; line-height: 1.35; }
.ah-open { white-space: nowrap; }

@media (max-width: 1100px) {
  .ah-kpis { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .ah-card { flex-direction: column; align-items: flex-start; }
  .ah-card-right { width: 100%; justify-content: space-between; }
  .ah-next { text-align: left; }
}
@media (max-width: 640px) {
  .ah-kpis { grid-template-columns: 1fr; }
}
</style>

