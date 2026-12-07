<template>
  <div class="ah-page">
    <div class="ah-top">
      <div>
        <p class="ah-kicker">RIDA · Rehabilitación e insumos</p>
        <h1 class="ah-title">Gestión de Rehabilitación e Insumos</h1>
        <p class="ah-sub">Bandeja de expedientes de rehabilitación. Revisa qué casos requieren acción, entra al expediente y gestiona PECOSA, maquinaria, entrega y descargo.</p>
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
        <p class="ah-empty-sub">{{ filas.length ? 'Prueba con otro filtro o búsqueda.' : 'Los expedientes de Rehabilitación e Insumos se generan desde un evento RIDA.' }}</p>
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
            <h3 class="ah-card-title">{{ p.nombreMunicipio || 'Municipio no definido' }}<span class="ah-sep">·</span><span class="ah-card-subtitle">Rehabilitación e Insumos</span></h3>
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
  const n = String(p.nivelActual || '').toUpperCase()
  return !esCerrada(p) && !esObservada(p) && (
    c.includes('PEND') || c.includes('APROBACION') || c.includes('EN_APROBACION') || c.includes('BORRADOR') || c.includes('ENVIAD') ||
    n.includes('VALID') || n.includes('REVISION') || n.includes('SUMINISTRO') || n.includes('DESPACHO') || n.includes('ENTREGA') || n.includes('DESCARGO')
  )
}

function siguientePaso(p: ProcesoBandeja): string {
  const c = normEstado(p)
  const n = String(p.nivelActual || '').toUpperCase()
  if (c.includes('CERR')) return 'Caso cerrado'
  if (c.includes('RECHAZ')) return 'Revisar rechazo / definir reapertura'
  if (c.includes('OBSERV')) return 'Corregir observaciones y reenviar'
  if (n.includes('DESCARGO') || c.includes('DESCARGO')) return 'Registrar descargo y cerrar'
  if (n.includes('ENTREGA') || c.includes('ENTREGA')) return 'Registrar acta de entrega municipal'
  if (n.includes('DESPACHO')) return 'Registrar orden/despacho'
  if (n.includes('SUMINISTRO')) return 'Registrar PECOSA / maquinaria y preparar suministro'
  if (n.includes('REVISION')) return 'Revisión técnica/administrativa'
  if (n.includes('DGPR')) return 'Aprobación DGPR'
  if (n.includes('VICEMIN')) return 'Aprobación Viceministro'
  if (n.includes('VALID')) return 'Validar expediente y documentos iniciales'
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
  const p: any = { motor: 'REHABILITACION_INSUMOS', idEventoRida: idEvento.value ?? undefined, todos: true }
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
  router.push(`/sinagersat/rehabilitacion/${p.idSolicitud}`)
}

watch(idEvento, () => cargar())
onMounted(async () => {
  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) { filtroDepto.value = auth.idDepartamento; catalogos.fetchProvincias(auth.idDepartamento) }
  else { catalogos.fetchDepartamentos() }
  await cargar()
})
</script>

<style scoped>
.ah-page {
  display: flex;
  flex-direction: column; min-height: 100%;
  width: 100%;
}
.ah-top { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; margin-bottom:16px; flex-wrap:wrap; }
.ah-kicker { margin:0 0 4px; font-size:11px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:#2563eb; }
.ah-title { margin:0; font-size:24px; font-weight:800; color:#0f172a; letter-spacing:-.02em; }
.ah-sub { margin:6px 0 0; font-size:13px; color:#64748b; max-width:760px; line-height:1.55; }
.ah-top-actions { display:flex; align-items:center; gap:10px; }
.ah-updated { font-size:12px; color:#94a3b8; }

.ah-kpis { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:12px; margin-bottom:16px; }
.ah-kpi { text-align:left; background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:14px 16px; cursor:pointer; transition:all .15s; box-shadow:0 1px 2px rgba(15,23,42,.04); }
.ah-kpi:hover { border-color:#cbd5e1; transform:translateY(-1px); }
.ah-kpi.on { border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.08); }
.ah-kpi-label { display:block; font-size:12px; font-weight:700; color:#64748b; }
.ah-kpi-num { display:block; margin-top:6px; font-size:28px; font-weight:800; color:#0f172a; line-height:1; }
.ah-kpi-num.is-warn { color:#b45309; }
.ah-kpi-num.is-ok { color:#15803d; }
.ah-kpi-hint { display:block; margin-top:6px; font-size:11px; color:#94a3b8; }

.ah-panel { background:#fff; border:1px solid #e2e8f0; border-radius:14px; padding:16px; box-shadow:0 1px 2px rgba(15,23,42,.04); }
.ah-panel-head { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:14px; }
.ah-panel-head h2 { margin:0; font-size:16px; font-weight:800; color:#0f172a; }
.ah-panel-sub { margin:4px 0 0; font-size:12px; color:#64748b; }

.ah-filtros { display:flex; gap:10px; flex-wrap:wrap; align-items:flex-end; }
.ah-field { display:flex; flex-direction:column; gap:5px; min-width:160px; }
.ah-field--grow { flex:1; min-width:240px; }
/* B?squeda r?pida */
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
.ah-field span { font-size:11px; font-weight:700; color:#64748b; }
.ah-input { width:100%; padding:9px 12px; border:1px solid #dbe2ea; border-radius:9px; font-size:13px; color:#0f172a; background:#fff; box-sizing:border-box; }
.ah-input:focus { outline:none; border-color:#93c5fd; box-shadow:0 0 0 3px rgba(37,99,235,.08); }

.ah-chips { display:flex; gap:8px; flex-wrap:wrap; margin-top:12px; }
.ah-chip { border:1px solid #e2e8f0; background:#fff; color:#475569; font-size:12px; font-weight:700; padding:6px 12px; border-radius:999px; cursor:pointer; }
.ah-chip:hover { border-color:#cbd5e1; color:#0f172a; }
.ah-chip.on { background:#eff6ff; border-color:#93c5fd; color:#1d4ed8; }

.ah-loading { display:flex; align-items:center; gap:10px; padding:28px 6px; color:#64748b; font-size:13px; }
.loading-spinner { border:2px solid #e2e8f0; border-top-color:#2563eb; border-radius:50%; animation:spin .8s linear infinite; }
@keyframes spin { to { transform:rotate(360deg); } }
.ah-error { margin-top:14px; padding:12px 14px; border-radius:10px; background:#fef2f2; border:1px solid #fecaca; color:#b91c1c; font-size:13px; }
.ah-empty { padding:34px 16px; text-align:center; }
.ah-empty-title { margin:0; font-size:15px; font-weight:700; color:#334155; }
.ah-empty-sub { margin:6px 0 14px; font-size:13px; color:#64748b; }

.ah-list { display:flex; flex-direction:column; gap:10px; margin-top:14px; }
.ah-card { display:flex; justify-content:space-between; gap:16px; padding:16px; border:1px solid #e2e8f0; border-radius:12px; background:#fcfdff; cursor:pointer; transition:all .15s; }
.ah-card:hover { border-color:#bfdbfe; box-shadow:0 4px 12px rgba(15,23,42,.05); transform:translateY(-1px); }
.ah-card-main { min-width:0; flex:1; }
.ah-card-top { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px; }
.ah-estado { display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; font-size:11px; font-weight:800; }
.ah-estado.is-info { background:#eff6ff; color:#1d4ed8; }
.ah-estado.is-ok { background:#ecfdf5; color:#047857; }
.ah-estado.is-danger { background:#fff1f2; color:#be123c; }
.ah-estado.is-neutral { background:#f1f5f9; color:#475569; }
.ah-code { font-size:11px; color:#64748b; font-weight:600; }
.ah-code--rida { color:#0369a1; }
.ah-days { margin-left:auto; font-size:11px; color:#64748b; font-weight:600; }
.ah-days.is-warn { color:#b45309; }
.ah-card-title { margin:0; font-size:16px; font-weight:800; color:#0f172a; line-height:1.3; }
.ah-sep { margin:0 8px; color:#cbd5e1; }
.ah-card-subtitle { color:#334155; font-weight:700; }
.ah-meta { margin-top:8px; display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:12px; color:#64748b; }
.ah-meta-dot { width:3px; height:3px; border-radius:50%; background:#cbd5e1; }

.ah-card-right { display:flex; flex-direction:column; align-items:flex-end; justify-content:space-between; gap:12px; min-width:240px; }
.ah-next { text-align:right; }
.ah-next-label { display:block; font-size:10px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:#94a3b8; margin-bottom:4px; }
.ah-next-value { display:block; font-size:13px; font-weight:700; color:#1e3a8a; line-height:1.4; }
.ah-open { white-space:nowrap; }

.btn { border:none; border-radius:9px; padding:9px 14px; font-size:13px; font-weight:700; cursor:pointer; font-family:inherit; }
.btn-sm { padding:8px 12px; font-size:12px; }
.btn-primary { background:#2563eb; color:#fff; }
.btn-primary:hover { background:#1d4ed8; }
.btn-ghost { background:#fff; color:#334155; border:1px solid #dbe2ea; }
.btn-ghost:hover { background:#f8fafc; }
.btn:disabled { opacity:.6; cursor:default; }

@media (max-width: 1100px) { .ah-kpis { grid-template-columns:repeat(2, minmax(0,1fr)); } }
@media (max-width: 860px) {
  .ah-card { flex-direction:column; }
  .ah-card-right { min-width:0; align-items:flex-start; }
  .ah-next { text-align:left; }
  .ah-days { margin-left:0; }
}
@media (max-width: 640px) { .ah-kpis { grid-template-columns:1fr; } .ah-title { font-size:21px; } }
</style>
