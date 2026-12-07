<template>
  <div class="alv">
    <div class="page-head">
      <div>
        <span class="page-eyebrow">RIDA · Soporte logístico</span>
        <div class="alv-title-row">
          <h1 class="page-title">Almacenes{{ etiquetaAlcance ? ' ' + etiquetaAlcance.toLowerCase() + 'es' : '' }}</h1>
          <span v-if="soloLectura" class="alv-readonly">Solo lectura</span>
        </div>
        <p class="page-subtitle">
          {{ soloLectura
            ? 'Consulta el estado de los almacenes municipales, su inventario y movimientos. Tu rol no puede realizar cambios.'
            : 'Gestiona los almacenes municipales: ingresos, pedidos, despachos y movimientos.' }}
        </p>
      </div>
      <div class="page-head-actions">
        <span class="alv-nivel-tag">Alcance: Municipal</span>
        <button type="button" class="btn btn-ghost" :disabled="cargando" @click="cargar()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
          Actualizar
        </button>
        <button type="button" class="btn btn-ghost" @click="verReportes()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          Reportes
        </button>
        <button v-if="puedeGestionar" type="button" class="btn btn-primary" @click="formAlmacen = { on: true, almacen: null }">+ Nuevo almacén</button>
      </div>
    </div>

    <!-- Resumen global (se llena junto con los KPIs por tarjeta) -->
    <div class="alv-resumen">
      <div class="alv-rkpi"><b>{{ almacenes.length }}</b><span>almacenes</span></div>
      <div class="alv-rkpi"><b>{{ totales.items }}</b><span>artículos</span></div>
      <div class="alv-rkpi"><b>{{ totales.unidades.toLocaleString('es-BO') }}</b><span>unidades</span></div>
      <div class="alv-rkpi" :class="{ hot: totales.pendientes > 0 }"><b>{{ totales.pendientes }}</b><span>en espera</span></div>
      <div class="alv-rkpi" :class="{ hot: totales.venc > 0 }"><b>{{ totales.venc }}</b><span>por vencer (90d)</span></div>
      <div class="alv-rkpi" :class="{ 'hot-red': totales.agotados > 0 }"><b>{{ totales.agotados }}</b><span>agotados</span></div>
    </div>

    <div class="alv-filtros">
            <div class="alv-search filtro-buscador">
        <label class="fb-label">Búsqueda rápida</label>
        <div class="fb-wrap">
          <svg class="fb-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="q" type="text" class="fb-input" placeholder="Buscar por nombre o código..." autocomplete="off" @input="deb()" />
          <button v-if="q" type="button" class="alv-search-clear" @click="q = ''; cargar()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      </div>
      <select v-model="estadoF" class="alv-input alv-input--sm" @change="cargar()">
        <option value="">Todos los estados</option>
        <option v-for="e in ESTADOS" :key="e" :value="e">{{ e }}</option>
      </select>
    </div>

    <div v-if="error" class="alv-alert">{{ error }}</div>
    <div v-if="cargando && !almacenes.length" class="alv-cargando">Cargando almacenes…</div>
    <div v-else-if="!almacenes.length && !cargando" class="alv-vacio">
      <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
      <p>No hay almacenes municipales que coincidan.</p>
      <button v-if="puedeGestionar" type="button" class="btn btn-primary" @click="formAlmacen = { on: true, almacen: null }">Crear el primero</button>
    </div>

    <div v-else class="alv-grid">
      <article
        v-for="a in almacenes"
        :key="idAlm(a)"
        class="alv-card"
        :class="claseEstado(f(a, 'estado'))"
      >
        <header class="alv-card-head">
          <span class="alv-dot" :class="puntoEstado(f(a, 'estado'))"></span>
          <h2 class="alv-card-nombre">{{ f(a, 'nombre', 'nombreAlmacen') || 'Almacén #' + idAlm(a) }}</h2>
          <span class="alv-badge" :class="tonoEstado(f(a, 'estado'))">{{ f(a, 'estado') || 'ACTIVO' }}</span>
        </header>
        <p class="alv-card-meta">
          <span v-if="nombreGeo(a)">{{ nombreGeo(a) }}</span>
          <span v-if="f(a, 'codigo')" class="alv-mono">{{ f(a, 'codigo') }}</span>
        </p>

        <div v-if="kpis[idAlm(a)]?.ok" class="alv-stats">
          <div class="alv-stat"><b>{{ kpis[idAlm(a)].items }}</b><span>artículos</span></div>
          <div class="alv-stat"><b>{{ kpis[idAlm(a)].unidades.toLocaleString('es-BO') }}</b><span>unidades</span></div>
          <div class="alv-stat" :class="{ warn: kpis[idAlm(a)].pendientes > 0 }"><b>{{ kpis[idAlm(a)].pendientes }}</b><span>en espera</span></div>
          <div class="alv-stat" :class="{ warn: kpis[idAlm(a)].venc > 0 }"><b>{{ kpis[idAlm(a)].venc }}</b><span>por vencer</span></div>
          <div class="alv-stat" :class="{ danger: kpis[idAlm(a)].agotados > 0 }"><b>{{ kpis[idAlm(a)].agotados }}</b><span>agotados</span></div>
        </div>
        <div v-else class="alv-stats is-loading">
          <span class="alv-skeleton" style="width:70%"></span>
          <span class="alv-skeleton" style="width:55%"></span>
          <span class="alv-skeleton" style="width:62%"></span>
        </div>

        <footer class="alv-card-foot">
          <button type="button" class="btn btn-primary btn-sm" @click="entrar(a)">{{ soloLectura ? 'Ver almacén' : 'Gestionar almacén' }}</button>
          <span v-if="puedeGestionar" class="alv-card-admin">
            <button type="button" class="alv-icon" title="Editar" @click="formAlmacen = { on: true, almacen: a }"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
            <button type="button" class="alv-icon alv-icon--del" title="Eliminar (solo si está vacío)" @click="eliminar(a)"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg></button>
          </span>
        </footer>
      </article>
    </div>

    <AlmacenFormModal
      v-if="formAlmacen.on"
      :almacen="formAlmacen.almacen"
      @cancelar="formAlmacen.on = false"
      @saved="trasGuardar()"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { almacenesService } from '../api/almacenes'
import AlmacenFormModal from '../components/almacenes/AlmacenFormModal.vue'
import { f, detalleError, idAlm, nombreGeo } from '../utils/almUtils'
import { almacenesPuedeGestionar, almacenesSoloLectura, scopeAlmacenesParams } from '../utils/almacenesPermisos'

const router = useRouter()
const auth = useAuthStore()

const ESTADOS = ['ACTIVO', 'INACTIVO', 'MANTENIMIENTO']

const puedeGestionar = computed(() => almacenesPuedeGestionar())

const etiquetaAlcance = computed(() => {
  const r = Number(auth.idRol)
  if ([6, 7, 8].includes(r)) return 'Municipal'
  if ([5, 9].includes(r)) return 'Departamental'
  return 'Nacional'
})
const soloLectura = computed(() => almacenesSoloLectura())

type Kpi = { ok: boolean; items: number; unidades: number; pendientes: number; venc: number; agotados: number }
const almacenes = ref<any[]>([])
const kpis = ref<Record<number, Kpi>>({})
const q = ref('')
const estadoF = ref('')
const cargando = ref(false)
const error = ref('')
const formAlmacen = ref<{ on: boolean; almacen: any | null }>({ on: false, almacen: null })

const totales = computed(() =>
  Object.values(kpis.value).reduce(
    (t, k) => ({ items: t.items + k.items, unidades: t.unidades + k.unidades, pendientes: t.pendientes + k.pendientes, venc: t.venc + k.venc, agotados: t.agotados + k.agotados }),
    { items: 0, unidades: 0, pendientes: 0, venc: 0, agotados: 0 }
  )
)

let timer: ReturnType<typeof setTimeout> | null = null
function deb() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => { timer = null; cargar() }, 350)
}

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    almacenes.value = await almacenesService.listar(scopeAlmacenesParams({
      q: q.value || undefined,
      estado: estadoF.value || undefined,
      todos: true
    }))
    kpis.value = {}
    // KPI por almacén en paralelo (best effort: la API de stock/salidas es lenta o puede fallar)
    await Promise.allSettled(almacenes.value.map(async (a) => {
      const id = idAlm(a)
      const [st, ps, sl] = await Promise.allSettled([
        almacenesService.stockFiltrado(id, { todos: true }),
        almacenesService.listarPecosas({ id_almacen: id, estado_despacho: 'GENERADA', todos: true }),
        almacenesService.listarSolicitudesSalida(id, { todos: true })
      ])
      const stock = st.status === 'fulfilled' ? st.value as any[] : []
      const unidades = stock.reduce((s, x) => s + (Number(f(x, 'cantidad', 'stock')) || 0), 0)
      const agotados = stock.filter((x) => { const c = f(x, 'cantidad', 'stock'); return c != null && c !== '' && Number(c) <= 0 }).length
      const venc = stock.filter((x) => vencePronto(f(x, 'fechaVencimiento', 'fecha_vencimiento'))).length
      const pendientes =
        (ps.status === 'fulfilled' ? (ps.value as any[]).filter((p) => !esCerradaP(p)).length : 0) +
        (sl.status === 'fulfilled' ? (sl.value as any[]).filter((s) => String(f(s, 'estado') || 'PENDIENTE').toUpperCase().includes('PENDIENTE')).length : 0)
      kpis.value = {
        ...kpis.value,
        [id]: { ok: true, items: stock.length, unidades, pendientes, venc, agotados }
      }
    }))
  } catch (e: any) {
    error.value = detalleError(e, 'No se pudieron cargar los almacenes.')
  } finally {
    cargando.value = false
  }
}

function vencePronto(v: any): boolean {
  if (!v) return false
  const d = new Date(String(v).slice(0, 10) + 'T23:59:59')
  return !isNaN(d.getTime()) && d.getTime() - Date.now() < 90 * 864e5
}

function esCerradaP(p: any) { return String(f(p, 'estado') || '').toUpperCase() === 'CERRADA' }

function tonoEstado(e: string) {
  const s = String(e || '').toUpperCase()
  if (s === 'ACTIVO') return 'alv-badge--ok'
  if (s === 'MANTENIMIENTO') return 'alv-badge--warn'
  return 'alv-badge--neutral'
}
function puntoEstado(e: string) {
  const s = String(e || '').toUpperCase()
  if (s === 'ACTIVO') return 'is-green'
  if (s === 'MANTENIMIENTO') return 'is-amber'
  return 'is-gray'
}
function claseEstado(e: string) {
  return String(e || '').toUpperCase() === 'INACTIVO' ? 'is-inactiva' : ''
}

function entrar(a: any) { router.push(`/sinagersat/almacenes/${idAlm(a)}`) }
function verReportes() { router.push('/sinagersat/almacenes/reportes') }

async function eliminar(a: any) {
  const id = idAlm(a)
  const nombre = f(a, 'nombre', 'nombreAlmacen') || `#${id}`
  error.value = ''
  // Regla: solo se puede eliminar un almacén VACÍO (sin stock, sin órdenes, sin solicitudes).
  try {
    const [st, ps, sl] = await Promise.allSettled([
      almacenesService.stockFiltrado(id, { todos: true }),
      almacenesService.listarPecosas({ id_almacen: id, todos: true }),
      almacenesService.listarSolicitudesSalida(id, { todos: true })
    ])
    if (st.status !== 'fulfilled' && ps.status !== 'fulfilled' && sl.status !== 'fulfilled') {
      error.value = 'No se pudo verificar el contenido del almacén. Reintenta antes de eliminar.'
      return
    }
    const items = st.status === 'fulfilled' ? (st.value as any[]).length : 0
    const ordenes = ps.status === 'fulfilled' ? (ps.value as any[]).length : 0
    const solicitudesN = sl.status === 'fulfilled' ? (sl.value as any[]).length : 0
    if (items + ordenes + solicitudesN > 0) {
      error.value = `"${nombre}" no puede eliminarse porque tiene datos: ${items} artículo(s), ${ordenes} orden(es), ${solicitudesN} solicitud(es). Usa "Editar almacén" → estado INACTIVO para retirarlo de la operación.`
      return
    }
  } catch (e: any) {
    error.value = detalleError(e, 'No se pudo verificar el contenido del almacén.')
    return
  }
  if (!window.confirm(`¿Eliminar el almacén "${nombre}"? Está vacío. Esta acción no se puede deshacer.`)) return
  try {
    await almacenesService.eliminarAlmacen(id)
    await cargar()
  } catch (e: any) {
    error.value = detalleError(e, 'No se pudo eliminar el almacén.')
  }
}

async function trasGuardar() {
  formAlmacen.value = { on: false, almacen: null }
  await cargar()
}

onMounted(cargar)
</script>

<style scoped>
.alv { display: flex; flex-direction: column; gap: 1rem; width: 100%; }
.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
.page-head-actions { display: flex; gap: 8px; align-items: center; }
.page-eyebrow { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: var(--primary); margin-bottom: 2px; }
.page-title { font-size: 22px; font-weight: 800; color: var(--gray-800); margin: 0; }
.page-subtitle { font-size: 12.5px; color: var(--gray-500); margin: 4px 0 0; max-width: 720px; }
.alv-title-row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.alv-readonly { font-size: 0.66rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #92400E; background: #FEF3C7; border: 1px solid #FDE68A; border-radius: 999px; padding: 2px 10px; }

/* Resumen global */
.alv-resumen { display: flex; gap: 0.6rem; flex-wrap: wrap; }
.alv-rkpi { background: var(--white); border: 1px solid var(--gray-200); border-radius: 10px; padding: 0.6rem 1rem; display: flex; flex-direction: column; min-width: 125px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03); }
.alv-rkpi b { font-size: 1.15rem; color: var(--gray-900); }
.alv-rkpi span { font-size: 0.64rem; color: var(--gray-500); text-transform: uppercase; letter-spacing: 0.04em; }
.alv-rkpi.hot { border-color: #FDE68A; background: #FFFBEB; }
.alv-rkpi.hot b { color: #B45309; }
.alv-rkpi.hot-red { border-color: #FECACA; background: #FEF2F2; }
.alv-rkpi.hot-red b { color: #B91C1C; }

/* Filtros: buscador + estado + alcance en una sola línea */
.alv-filtros { display: flex; gap: 0.6rem; align-items: center; flex-wrap: nowrap; }
.alv-search { flex: 1 1 auto; min-width: 220px; max-width: 520px; }
.alv-search .fb-label { display:block; font-size:10px; font-weight:700; color: var(--gray-500); text-transform:uppercase; letter-spacing:.4px; margin-bottom:4px; }
.alv-search .fb-wrap { position: relative; display:flex; align-items:center; }
.alv-search .fb-icon { position: absolute; left: 10px; pointer-events: none; }
.alv-search .fb-input { width: 100%; border: 1px solid var(--gray-200); border-radius: 8px; padding: 8px 30px 8px 32px; font-size: 0.8rem; font-family: inherit; background: var(--white); color: var(--gray-700); }
.alv-search .fb-input:focus { outline: 2px solid var(--primary-50, #EFF6FF); border-color: var(--primary); }
.alv-search-clear { position: absolute; right: 6px; border: none; background: transparent; cursor: pointer; color: var(--gray-400); padding: 4px; display: flex; border-radius: 6px; }
.alv-search-clear:hover { color: var(--gray-700); background: var(--gray-50); }
.alv-input { border: 1px solid var(--gray-200); border-radius: 8px; padding: 8px 11px; font-size: 0.8rem; font-family: inherit; background: var(--white); color: var(--gray-800); min-width: 0; }
.alv-input--sm { flex: 0 0 auto; width: 172px; }
.alv-nivel-tag { flex: 0 0 auto; font-size: 0.72rem; font-weight: 700; color: var(--primary); background: var(--primary-50, #EFF6FF); border: 1px solid var(--primary-200, #BFDBFE); border-radius: 999px; padding: 4px 12px; white-space: nowrap; }
@media (max-width: 720px) {
  .alv-filtros { flex-wrap: wrap; }
  .alv-search { flex: 1 1 100%; max-width: none; }
}

.alv-alert { padding: 0.7rem 1rem; background: #FEE2E2; color: #B91C1C; border-radius: 8px; font-size: 0.82rem; }
.alv-cargando, .alv-vacio { padding: 2.5rem; text-align: center; color: var(--gray-500); font-size: 0.85rem; }
.alv-vacio { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.alv-vacio .btn { margin-top: 4px; }

/* Tarjetas */
.alv-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 0.9rem; }
.alv-card { background: var(--white); border: 1px solid var(--gray-200); border-radius: 12px; padding: 1rem 1.1rem; display: flex; flex-direction: column; gap: 0.6rem; transition: box-shadow 0.15s, border-color 0.15s; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03); }
.alv-card:hover { box-shadow: 0 6px 20px rgba(15, 23, 42, 0.08); border-color: var(--primary-200, #BFDBFE); }
.alv-card.is-inactiva { opacity: 0.8; }
.alv-card-head { display: flex; align-items: center; gap: 8px; }
.alv-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
.alv-dot.is-green { background: #15803D; }
.alv-dot.is-amber { background: #D97706; }
.alv-dot.is-gray { background: #94A3B8; }
.alv-card-nombre { font-size: 1rem; font-weight: 700; color: var(--gray-900); margin: 0; flex: 1; min-width: 0; }
.alv-card-meta { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 0; font-size: 0.74rem; color: var(--gray-500); min-height: 1.1em; }
.alv-mono { font-family: ui-monospace, monospace; font-size: 0.7rem; color: var(--gray-400); }

.alv-stats { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; background: var(--gray-50, #F8FAFC); border: 1px solid var(--gray-100); border-radius: 10px; padding: 0.55rem 0.65rem; }
.alv-stats.is-loading { display: flex; flex-direction: column; align-items: stretch; gap: 6px; min-height: 46px; justify-content: center; }
.alv-skeleton { display: block; height: 8px; border-radius: 4px; background: linear-gradient(90deg, var(--gray-100) 25%, var(--gray-200, #E2E8F0) 50%, var(--gray-100) 75%); background-size: 200% 100%; animation: alv-shimmer 1.2s infinite; }
@keyframes alv-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.alv-stat { display: flex; flex-direction: column; align-items: center; text-align: center; }
.alv-stat b { font-size: 0.95rem; color: var(--gray-900); }
.alv-stat span { font-size: 0.6rem; color: var(--gray-500); text-transform: uppercase; letter-spacing: 0.03em; }
.alv-stat.warn b { color: #B45309; }
.alv-stat.danger b { color: #B91C1C; }
.alv-kpi-cargando { color: var(--gray-400); font-size: 0.78rem; }

.alv-card-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 0.15rem; }
.alv-card-admin { display: flex; gap: 2px; }
.alv-icon { border: none; background: transparent; cursor: pointer; color: var(--gray-400); padding: 5px 7px; border-radius: 7px; display: inline-flex; align-items: center; }
.alv-icon:hover { background: var(--gray-50); color: var(--primary); }
.alv-icon--del:hover { color: #B91C1C; background: #FEE2E2; }

.alv-badge { font-size: 0.62rem; font-weight: 700; letter-spacing: 0.04em; border-radius: 999px; padding: 2px 9px; text-transform: uppercase; background: var(--gray-100); color: var(--gray-600); }
.alv-badge--ok { background: #DCFCE7; color: #15803D; }
.alv-badge--warn { background: #FEF3C7; color: #92400E; }
.alv-badge--neutral { background: var(--gray-100); color: var(--gray-500); }

.btn { padding: 0.45rem 0.9rem; border: none; background: var(--primary); color: var(--white); border-radius: 8px; cursor: pointer; font-size: 0.8rem; font-weight: 600; font-family: inherit; display: inline-flex; align-items: center; gap: 6px; }
.btn:hover { filter: brightness(1.08); }
.btn:disabled { opacity: 0.55; cursor: wait; }
.btn-ghost { background: transparent; color: var(--primary); border: 1px solid var(--primary); }
.btn-primary { background: var(--primary); }
.btn-sm { padding: 0.32rem 0.7rem; font-size: 0.75rem; }

@media (max-width: 560px) {
  .alv-stats { grid-template-columns: repeat(2, 1fr); }
}
</style>
