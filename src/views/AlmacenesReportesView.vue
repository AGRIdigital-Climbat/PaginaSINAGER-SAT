<template>
  <div class="arp">
    <div class="page-head">
      <div>
        <span class="page-eyebrow">RIDA · Soporte logístico</span>
        <h1 class="page-title">Reportes de almacenes municipales</h1>
        <p class="page-subtitle">
          Métricas consolidadas de inventario, movimientos y órdenes de despacho
          calculadas a partir del stock, kardex y salidas de cada almacén.
        </p>
      </div>
      <div class="page-head-actions">
        <button type="button" class="btn btn-ghost" :disabled="cargando" @click="cargar()">Actualizar</button>
        <button type="button" class="btn btn-primary" :disabled="!filas.length" @click="exportar()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Exportar Excel
        </button>
        <button type="button" class="btn btn-ghost manual-btn arp-btn-manual" style="--manual-accent:#4338CA" @click="mostrarManual = true" title="Ver manual de reportes de almacenes">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          Manual
        </button>
      </div>
    </div>

    <div v-if="error" class="arp-alert">{{ error }}</div>
    <div v-if="cargando && !filas.length" class="arp-cargando">Calculando métricas de los almacenes…</div>

    <template v-else-if="!filas.length">
      <div class="arp-vacio">
        <p>No hay almacenes municipales en tu alcance para generar reportes.</p>
      </div>
    </template>

    <template v-else>
      <!-- KPIs globales -->
      <div class="arp-kpis">
        <div class="arp-kpi is-blue">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <b>{{ filas.length }}</b><span>almacenes</span>
        </div>
        <div class="arp-kpi is-green">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
          <b>{{ totales.items }}</b><span>artículos distintos</span>
        </div>
        <div class="arp-kpi is-slate">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
          <b>{{ totales.unidades.toLocaleString('es-BO') }}</b><span>unidades en stock</span>
        </div>
        <div class="arp-kpi" :class="totales.pendientes > 0 ? 'is-amber' : 'is-slate'">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <b>{{ totales.pendientes }}</b><span>en espera de acción</span>
        </div>
        <div class="arp-kpi" :class="totales.venc90 > 0 ? 'is-red' : 'is-slate'">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <b>{{ totales.venc90 }}</b><span>lotes por vencer (90d)</span>
        </div>
        <div class="arp-kpi" :class="totales.agotados > 0 ? 'is-red' : 'is-slate'">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
          <b>{{ totales.agotados }}</b><span>artículos agotados</span>
        </div>
        <div class="arp-kpi is-blue">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
          <b>{{ totales.enReparto }}</b><span>repartos en curso</span>
        </div>
      </div>

      <!-- Gráficos -->
      <div class="arp-charts">
        <section class="arp-card">
          <header class="arp-card-head">
            <h2>Entradas vs salidas por mes (últimos 12 meses)</h2>
            <span class="arp-hint">unidades movidas</span>
          </header>
          <div ref="elMov" class="arp-chart"></div>
          <p v-if="!movMeses.length" class="arp-vacio-inline">Sin movimientos registrados en el período.</p>
        </section>

        <section class="arp-card">
          <header class="arp-card-head">
            <h2>Órdenes de despacho por estado</h2>
            <span class="arp-hint">{{ totales.ordenes }} orden(es)</span>
          </header>
          <div ref="elEst" class="arp-chart"></div>
          <p v-if="!totales.ordenes" class="arp-vacio-inline">Todavía no hay órdenes de despacho creadas.</p>
        </section>
      </div>

      <!-- Tabla comparativa -->
      <section class="arp-card">
        <header class="arp-card-head">
          <h2>Comparativo por almacén</h2>
          <span class="arp-hint">semáforo: pendientes y vencimientos</span>
        </header>
        <div class="arp-tabla-wrap">
          <table class="arp-tabla">
            <thead>
              <tr>
                <th>Almacén</th>
                <th>Estado</th>
                <th class="num">Artículos</th>
                <th class="num">Unidades</th>
                <th class="num">En espera</th>
                <th class="num">Por despachar</th>
                <th class="num">En reparto</th>
                <th class="num">Por vencer</th>
                <th class="num">Agotados</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in filas" :key="r.id">
                <td class="arp-nombre">
                  <span class="arp-dot" :class="sem(r)"></span>
                  {{ r.nombre }}
                </td>
                <td><span class="arp-badge" :class="tonoEstado(r.estado)">{{ r.estado || 'ACTIVO' }}</span></td>
                <td class="num">{{ r.items }}</td>
                <td class="num">{{ r.unidades.toLocaleString('es-BO') }}</td>
                <td class="num" :class="{ 'arp-warn': r.pendientes > 0 }">{{ r.pendientes }}</td>
                <td class="num" :class="{ 'arp-warn': r.porDespachar > 0 }">{{ r.porDespachar }}</td>
                <td class="num">{{ r.enReparto }}</td>
                <td class="num" :class="{ 'arp-warn': r.venc90 > 0 }">{{ r.venc90 }}</td>
                <td class="num" :class="{ 'arp-danger': r.agotados > 0 }">{{ r.agotados }}</td>
                <td class="arp-acc">
                  <router-link :to="`/sinagersat/almacenes/${r.id}`" class="btn btn-ghost btn-sm">Abrir</router-link>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td><b>Total</b></td>
                <td></td>
                <td class="num"><b>{{ totales.items }}</b></td>
                <td class="num"><b>{{ totales.unidades.toLocaleString('es-BO') }}</b></td>
                <td class="num"><b>{{ totales.pendientes }}</b></td>
                <td class="num"><b>{{ totales.porDespachar }}</b></td>
                <td class="num"><b>{{ totales.enReparto }}</b></td>
                <td class="num"><b>{{ totales.venc90 }}</b></td>
                <td class="num"><b>{{ totales.agotados }}</b></td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <p class="arp-nota">
        Las métricas se calculan en el cliente consultando stock, kardex y salidas de cada almacén.
        Para volúmenes grandes conviene un endpoint agregado en backend (p. ej. <code>GET /almacenes/reportes/resumen</code>).
      </p>

      <!-- Cobertura de necesidades RIDA (por archivo; los cerrados se excluyen por defecto) -->
      <section v-if="cobertura" class="arp-card">
        <header class="arp-card-head">
          <div>
            <h2>Cobertura de necesidades RIDA</h2>
            <p class="arp-card-sub">Agrupado por archivo RIDA. Por defecto se muestran solo las atenciones activas.</p>
          </div>
          <label class="arp-toggle"><input type="checkbox" v-model="covMostrarCerradas" /> Incluir RIDA cerradas</label>
        </header>

        <div v-if="!covGrupos.length" class="arp-vacio-inline">Sin necesidades registradas.</div>
        <template v-else>
          <p v-if="covNota" class="arp-cov-nota">{{ covNota }}</p>

          <div class="arp-cov-tabs" role="tablist" aria-label="Archivos RIDA">
            <button
              v-for="g in covVisibles" :key="g.label" type="button" role="tab"
              class="arp-cov-tab" :class="{ on: covActual?.label === g.label, 'is-cerrada': g.cerrada }"
              :aria-selected="covActual?.label === g.label"
              @click="covSel = g.label"
            >
              <span class="arp-cov-tab-top">
                <span class="arp-cov-code">{{ g.label }}</span>
                <span class="arp-cov-count" :class="{ 'is-zero': g.rows.length === 0 }">{{ g.rows.length }} {{ g.rows.length === 1 ? 'necesidad' : 'necesidades' }}</span>
              </span>
              <span class="arp-cov-tab-meta">
                <span v-if="g.municipio" class="arp-cov-mun">{{ g.municipio }}</span>
                <span v-if="g.estado" class="arp-cov-estado" :class="{ 'is-cerrada': g.cerrada }">{{ g.estado }}</span>
                <span v-else-if="g.cerrada" class="arp-cov-estado is-cerrada">Cerrada</span>
              </span>
            </button>
          </div>

          <div v-if="!covVisibles.length" class="arp-vacio-inline">No hay RIDA activas con necesidades. Activa "Incluir RIDA cerradas" para revisarlas.</div>

          <template v-else-if="covActual">
            <div class="arp-cov-resumen">
              <div class="arp-cov-resumen-id">
                <span class="arp-cov-resumen-code">{{ covActual.label }}</span>
                <span v-if="covActual.municipio" class="arp-cov-resumen-mun">{{ covActual.municipio }}</span>
                <span v-if="covActual.estado" class="arp-badge" :class="covActual.cerrada ? 'arp-badge--neutral' : 'arp-badge--ok'">{{ covActual.estado }}</span>
              </div>
              <div class="arp-cov-resumen-kpis">
                <span class="arp-cov-kpi"><b>{{ covActual.rows.length }}</b> necesidades</span>
                <span class="arp-cov-kpi"><b>{{ covResumen.pendientes }}</b> con pendiente</span>
                <span class="arp-cov-kpi"><b>{{ covResumen.pendienteTotal }}</b> unidades pendientes</span>
                <span class="arp-cov-kpi" :class="covResumen.pct >= 100 ? 'is-ok' : covResumen.pct >= 50 ? 'is-mid' : 'is-low'"><b>{{ covResumen.pct }}%</b> cobertura</span>
              </div>
            </div>

            <div v-if="!covActual.rows.length" class="arp-vacio-inline">Este RIDA no tiene necesidades de cobertura registradas.</div>
            <div v-else class="arp-tabla-wrap">
              <table class="arp-tabla">
                <thead>
                  <tr><th>Necesidad</th><th class="num">Requerido</th><th class="num">Cubierto</th><th class="num">Pendiente</th><th style="width:32%">Avance</th></tr>
                </thead>
                <tbody>
                  <tr v-for="(c, i) in covActual.rows" :key="i">
                    <td class="arp-necesidad">{{ c.nombre }}</td>
                    <td class="num">{{ c.requerido ?? '—' }}</td>
                    <td class="num">{{ c.cubierto ?? '—' }}</td>
                    <td class="num" :class="{ 'arp-warn': (c.pendiente ?? 0) > 0 }">{{ c.pendiente ?? '—' }}</td>
                    <td>
                      <div class="arp-avance">
                        <div v-if="c.pct != null" class="arp-prog"><div class="arp-prog-fill" :class="c.pct >= 100 ? 'is-ok' : c.pct >= 50 ? 'is-mid' : 'is-low'" :style="{ width: c.pct + '%' }"></div></div>
                        <span v-if="c.pct != null" class="arp-pct">{{ c.pct }}%</span>
                        <span v-else class="arp-pct arp-pct--muted">—</span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </template>
      </section>
    </template>

    <!-- Manual de reportes (modal libro estándar) -->
    <ManualModal
      v-model="mostrarManual"
      :pages="manualPages"
      sistema="Métricas logísticas consolidadas"
      :perfil="manualPerfil"
      badge="REPORTES"
      portada-sub="Guía de KPIs, gráficos y cobertura RIDA"
      accent="#4338CA"
      anchor-id="arp-manual-libro"
      titulo="Manual de reportes de almacenes"
      titulo-line1="Manual de reportes"
      titulo-line2="de almacenes"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import * as XLSX from 'xlsx'
import { almacenesService } from '../api/almacenes'
import { ridaEventosService } from '../api/ridaEventos'
import { f, detalleError, idAlm } from '../utils/almUtils'
import { scopeAlmacenesParams } from '../utils/almacenesPermisos'
import { scopeParamsPorRol } from '../utils/scope'
import { useAuthStore } from '../stores/auth'
import ManualModal from '../components/rida/ManualModal.vue'
import type { ManualPagina } from '../types/manual'

const auth = useAuthStore()

type FilaAlmacen = {
  id: number
  nombre: string
  estado: string
  items: number
  unidades: number
  venc90: number
  agotados: number
  pendientes: number
  porDespachar: number
  enReparto: number
  cerradas: number
}

type CovGroup = { label: string; municipio: string; estado: string; cerrada: boolean; raw: any[] }
const filas = ref<FilaAlmacen[]>([])
const movMeses = ref<{ mes: string; entradas: number; salidas: number }[]>([])
const cobertura = ref<CovGroup[] | null>(null)
const covIgnoraFiltro = ref(false)
const covSel = ref('')
const covMostrarCerradas = ref(false)
const cargando = ref(false)
const error = ref('')

const PEND_RE = /pendient|faltante|restante|por.?atender|deuda|abiert/
const COB_RE = /cubri|atendid|dispon|stock|surtid|asignad|alloc|resuel/
const REQ_RE = /requer|exigid|necesario|necesit|solicit|demanda|total/

function pickNum(x: any, re: RegExp, exclude?: RegExp): number | null {
  for (const [k, v] of Object.entries(x ?? {})) {
    const kl = k.toLowerCase()
    if (!re.test(kl) || (exclude && exclude.test(kl))) continue
    const n = Number(v)
    if (v != null && v !== '' && typeof v !== 'boolean' && Number.isFinite(n)) return n
  }
  return null
}
function txt(v: any): string {
  if (v == null) return ''
  if (typeof v === 'object') return String(v.nombre ?? v.name ?? v.codigo ?? '')
  return String(v)
}
const covGrupos = computed(() => {
  const grupos = (cobertura.value || []).map((g) => ({
    label: g.label, municipio: g.municipio, estado: g.estado, cerrada: g.cerrada,
    rows: (g.raw || []).map((x: any) => {
      const req = pickNum(x, REQ_RE, PEND_RE)
      const cub = pickNum(x, COB_RE, PEND_RE)
      const directPct = pickNum(x, /cobertura|porcentaje|pct/, PEND_RE)
      let pct: number | null = null
      if (directPct != null) pct = directPct > 1 && directPct <= 100 ? directPct : directPct * 100
      else if (req && cub != null) pct = (cub / req) * 100
      return {
        nombre: txt(f(x, 'necesidad', 'nombreNecesidad', 'nombre', 'articulo', 'producto')) || '—',
        requerido: req,
        cubierto: cub,
        pendiente: pickNum(x, PEND_RE),
        pct: pct == null ? null : Math.max(0, Math.min(100, Math.round(pct)))
      }
    })
  }))
  grupos.sort((a, b) => Number(a.cerrada) - Number(b.cerrada) || a.label.localeCompare(b.label))
  return grupos
})

const covSinDesglose = computed(() => covGrupos.value.length === 1 && (covGrupos.value[0].label === 'Sin RIDA asociado' || covGrupos.value[0].label === 'Cobertura combinada'))
const covNota = computed(() => {
  if (!cobertura.value) return ''
  if (covIgnoraFiltro.value && covSinDesglose.value) {
    return 'Se consultó la cobertura RIDA por archivo, pero el servidor devolvió exactamente lo mismo para todos: el endpoint aún no acepta id_evento_rida. Se muestra combinada para no duplicar ruido.'
  }
  if (covSinDesglose.value) {
    return 'El endpoint devuelve la cobertura mezclada, sin referencia al RIDA de origen: las atenciones cerradas se suman a las activas. Para evitar ese ruido la API debería traer id_evento_rida / codigo_rida por necesidad, o aceptar el filtro id_evento_rida.'
  }
  return ''
})
const covVisibles = computed(() => covGrupos.value.filter((g) => covMostrarCerradas.value || !g.cerrada))
const covActual = computed(() => {
  const visible = covVisibles.value
  const picked = visible.find((g) => g.label === covSel.value)
  if (picked) return picked
  return visible.find((g) => g.rows.length > 0) || visible[0] || null
})
const covResumen = computed(() => {
  const rows = covActual.value?.rows || []
  const req = rows.reduce((s: number, r: any) => s + (Number(r.requerido) || 0), 0)
  const cub = rows.reduce((s: number, r: any) => s + (Number(r.cubierto) || 0), 0)
  const pendienteTotal = rows.reduce((s: number, r: any) => s + (Number(r.pendiente) || 0), 0)
  const pendientes = rows.filter((r: any) => (Number(r.pendiente) || 0) > 0).length
  const pct = req > 0 ? Math.max(0, Math.min(100, Math.round((cub / req) * 100))) : (rows.length ? 100 : 0)
  return { req, cub, pendienteTotal, pendientes, pct }
})

const elMov = ref<HTMLElement | null>(null)
const elEst = ref<HTMLElement | null>(null)
let chartMov: any = null
let chartEst: any = null
let echarts: any = null

const totales = computed(() => filas.value.reduce((t, r) => ({
  items: t.items + r.items,
  unidades: t.unidades + r.unidades,
  venc90: t.venc90 + r.venc90,
  agotados: t.agotados + r.agotados,
  pendientes: t.pendientes + r.pendientes,
  porDespachar: t.porDespachar + r.porDespachar,
  enReparto: t.enReparto + r.enReparto,
  cerradas: t.cerradas + r.cerradas,
  ordenes: t.ordenes + r.porDespachar + r.enReparto + r.cerradas
}), { items: 0, unidades: 0, venc90: 0, agotados: 0, pendientes: 0, porDespachar: 0, enReparto: 0, cerradas: 0, ordenes: 0 }))

// Reservada para validaciones numéricas futuras.
// function numOrNull(v: any): number | null {
//   const n = Number(v)
//   return v == null || v === '' || Number.isNaN(n) ? null : n
// }
function tonoEstado(e: string) {
  const s = String(e || '').toUpperCase()
  if (s === 'ACTIVO') return 'arp-badge--ok'
  if (s === 'MANTENIMIENTO') return 'arp-badge--warn'
  return 'arp-badge--neutral'
}
function sem(r: FilaAlmacen) {
  if (r.venc90 > 0) return 'is-red'
  if (r.pendientes > 0 || r.porDespachar > 0) return 'is-amber'
  return 'is-green'
}
function estaVencidoCorto(v: any, dias: number): boolean {
  if (!v) return false
  const d = new Date(String(v).slice(0, 10) + 'T23:59:59')
  return !isNaN(d.getTime()) && d.getTime() - Date.now() < dias * 864e5
}
function esEntrada(k: any) { return String(f(k, 'tipo', 'movimiento', 'tipoMovimiento', 'tipo_movimiento') || '').toUpperCase().includes('ENTRADA') }

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const almacenes = await almacenesService.listar(scopeAlmacenesParams({ todos: true }))
    const resultado: FilaAlmacen[] = []
    const serie: Record<string, { entradas: number; salidas: number }> = {}

    await Promise.allSettled(almacenes.map(async (a) => {
      const id = idAlm(a)
      const [st, kd, ps, sl] = await Promise.allSettled([
        almacenesService.stockFiltrado(id, { todos: true }),
        almacenesService.kardexFiltrado(id, { fecha_desde: new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10) })
          .catch(() => almacenesService.kardex(id)),
        almacenesService.listarPecosas({ id_almacen: id, todos: true }),
        almacenesService.listarSolicitudesSalida(id, { todos: true })
      ])

      const stock = st.status === 'fulfilled' ? st.value as any[] : []
      const kardex = kd.status === 'fulfilled' ? kd.value as any[] : []
      const pecosas = ps.status === 'fulfilled' ? ps.value as any[] : []
      const sols = sl.status === 'fulfilled' ? sl.value as any[] : []

      const unidades = stock.reduce((s, x) => s + (Number(f(x, 'cantidad', 'stock')) || 0), 0)
      const venc90 = stock.filter((x) => estaVencidoCorto(f(x, 'fechaVencimiento', 'fecha_vencimiento'), 90)).length
      const agotados = stock.filter((x) => { const c = f(x, 'cantidad', 'stock'); return c != null && c !== '' && Number(c) <= 0 }).length

      const cerrada = (p: any) => String(f(p, 'estado') || '').toUpperCase() === 'CERRADA'
      const despachada = (p: any) => f(p, 'estadoDespacho', 'estado_despacho') === 'DESPACHADA'
      const porDespachar = pecosas.filter((p) => !despachada(p) && !cerrada(p)).length
      const enReparto = pecosas.filter((p) => despachada(p) && !cerrada(p)).length
      const cerradas = pecosas.filter(cerrada).length
      const pendientes =
        sols.filter((s) => String(f(s, 'estado') || 'PENDIENTE').toUpperCase().includes('PENDIENTE')).length + porDespachar

      for (const k of kardex) {
        const fecha = String(f(k, 'fecha', 'fechaMovimiento', 'fecha_movimiento') || '')
        const mes = fecha.slice(0, 7)
        if (!/^\d{4}-\d{2}$/.test(mes)) continue
        serie[mes] ??= { entradas: 0, salidas: 0 }
        const cant = Number(f(k, 'cantidad')) || 0
        if (esEntrada(k)) serie[mes].entradas += cant
        else serie[mes].salidas += cant
      }

      resultado.push({
        id,
        nombre: f(a, 'nombre', 'nombreAlmacen') || `Almacén #${id}`,
        estado: String(f(a, 'estado') || 'ACTIVO'),
        items: stock.length,
        unidades,
        venc90,
        agotados,
        pendientes,
        porDespachar,
        enReparto,
        cerradas
      })
    }))

    resultado.sort((x, y) => x.nombre.localeCompare(y.nombre))
    filas.value = resultado

    const meses = Object.keys(serie).sort().slice(-12)
    movMeses.value = meses.map((m) => ({ mes: m, ...serie[m] }))

    await cargarCobertura()
    covSel.value = ''

    await nextTick()
    await renderCharts()
  } catch (e: any) {
    error.value = detalleError(e, 'No se pudieron calcular los reportes.')
  } finally {
    cargando.value = false
  }
}

async function ensureEcharts() {
  if (echarts) return
  echarts = await import('echarts/core')
  const { BarChart, PieChart } = await import('echarts/charts')
  const { GridComponent, TooltipComponent, LegendComponent } = await import('echarts/components')
  const { CanvasRenderer } = await import('echarts/renderers')
  echarts.use([BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])
}
function labelMes(m: string) {
  const d = new Date(m + '-01T00:00:00')
  return isNaN(d.getTime()) ? m : d.toLocaleDateString('es-BO', { month: 'short', year: '2-digit' })
}
async function renderCharts() {
  if (!movMeses.value.length && !totales.value.ordenes) return
  await ensureEcharts()
  if (elMov.value) {
    if (chartMov) chartMov.dispose()
    chartMov = echarts.init(elMov.value)
    chartMov.setOption({
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0 },
      grid: { left: 44, right: 16, top: 16, bottom: 36 },
      xAxis: { type: 'category', data: movMeses.value.map(m => labelMes(m.mes)) },
      yAxis: { type: 'value' },
      series: [
        { name: 'Entradas', type: 'bar', data: movMeses.value.map(m => m.entradas), itemStyle: { color: '#15803D' }, barMaxWidth: 28 },
        { name: 'Salidas', type: 'bar', data: movMeses.value.map(m => m.salidas), itemStyle: { color: '#B91C1C' }, barMaxWidth: 28 }
      ]
    })
  }
  if (elEst.value) {
    if (chartEst) chartEst.dispose()
    chartEst = echarts.init(elEst.value)
    const data = [
      { value: totales.value.porDespachar, name: 'Por despachar', itemStyle: { color: '#D97706' } },
      { value: totales.value.enReparto, name: 'En reparto', itemStyle: { color: '#2563EB' } },
      { value: totales.value.cerradas, name: 'Cerradas', itemStyle: { color: '#15803D' } }
    ].filter(d => d.value > 0)
    chartEst.setOption({
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [{ type: 'pie', radius: ['45%', '70%'], center: ['50%', '42%'], data, label: { formatter: '{b}: {c}' } }]
    })
  }
}
function onResize() { chartMov?.resize(); chartEst?.resize() }

function extraerFilasCov(cov: any): any[] {
  if (Array.isArray(cov)) return cov
  if (Array.isArray(cov?.items)) return cov.items
  if (Array.isArray(cov?.rows)) return cov.rows
  if (Array.isArray(cov?.data)) return cov.data
  if (cov && typeof cov === 'object') return [cov]
  return []
}
function estaCerrado(ev: any): boolean {
  const est = txt(ev.estado).toUpperCase()
  return !!ev.fechaCierre || !!ev.anulado || /CERR|ANUL|FINALIZ/.test(est)
}
function etiquetaEvento(ev: any): string {
  if (ev.codigo) return String(ev.codigo)
  if (ev.codigoEdan) return `${ev.codigoEdan}-R`
  return `RIDA #${ev.idEventoRida}`
}

async function cargarCobertura() {
  let eventos: any[] = []
  try {
    eventos = await ridaEventosService.listar({ todos: true, ...scopeParamsPorRol() } as any)
  } catch { eventos = [] }
  covIgnoraFiltro.value = false

  const objetivos = (eventos || []).filter((e) => e && e.idEventoRida).slice(0, 15)
  if (objetivos.length > 1) {
    const resultados = await Promise.allSettled(
      objetivos.map((ev) => almacenesService.coberturaNecesidadesRida({ id_evento_rida: ev.idEventoRida } as any))
    )
    const filasPor = resultados.map((r) => (r.status === 'fulfilled' ? extraerFilasCov(r.value) : null))
    const conDatos = filasPor.filter((x): x is any[] => Array.isArray(x))
    if (conDatos.length) {
      const firmas = new Set(conDatos.map((rows) => JSON.stringify(rows)))
      if (conDatos.length > 1 && firmas.size === 1) {
        covIgnoraFiltro.value = true
      } else {
        cobertura.value = objetivos
          .map((ev, i) => ({
            label: etiquetaEvento(ev),
            municipio: txt(ev.municipio),
            estado: txt(ev.estado),
            cerrada: estaCerrado(ev),
            raw: filasPor[i] || []
          }))
          .filter((g) => g.raw.length > 0 || !g.cerrada)
        if (cobertura.value.length) return
      }
    }
  }

  try {
    const rows = extraerFilasCov(await almacenesService.coberturaNecesidadesRida(scopeAlmacenesParams({})))
    cobertura.value = rows.length
      ? [{ label: covIgnoraFiltro.value ? 'Cobertura combinada' : 'Sin RIDA asociado', municipio: '', estado: '', cerrada: false, raw: rows }]
      : null
  } catch {
    cobertura.value = null
  }
}

/* ═══════════════ MANUAL DE REPORTES DE ALMACENES (modal libro) ═══════════════ */

const mostrarManual = ref(false)

const manualPerfil = computed(() => {
  const from = String(auth.rol ?? '').trim()
  if (from) return from
  const map: Record<number, string> = { 1: 'Superadministrador', 2: 'Admin', 5: 'VIDECI Departamental', 6: 'UGR Municipio', 9: 'VIDECI Regional' }
  return map[Number(auth.idRol)] || 'Usuario'
})

type PerfilReportes = 'admin' | 'ugr' | 'depart' | 'general'
const perfilReportes = computed<PerfilReportes>(() => {
  const id = Number(auth.idRol)
  if (id === 1 || id === 2) return 'admin'
  if (id === 6) return 'ugr'
  if (id === 5 || id === 9) return 'depart'
  return 'general'
})

const repTuyoPorPerfil: Record<PerfilReportes, string[]> = {
  admin: [
    'Ves todo el país en modo lectura: ideal para el informe nacional y para detectar rojos/ámbar lejanos.',
    'No operas mercadería desde aquí: identifica el almacén problemático, pulsa "Abrir" y coordina la acción con su UGR.',
    'Exporta el Excel comparativo como anexo mensual de gestión o para el informe a Videcid.'
  ],
  ugr: [
    'Tu alcance te muestra el almacén de tu municipio: revisa tu semáforo antes de la operación diaria.',
    'Si apareces rojo por vencimientos, arma la orden de despacho con FEFO desde el workspace (el lote que vence antes, sale antes).',
    'Cierra repartos con acta de descargo y acta al municipio: así tu cobertura RIDA sube de % de forma real.'
  ],
  depart: [
    'Usa la tabla comparativa para decidir re-asignaciones entre municipios: un municipio verde con cobertura baja puede necesitar apoyo del almacén departamental.',
    'En "Cobertura de necesidades RIDA", compara los archivos de tu departamento y prioriza el de menor %.',
    'Tus exportaciones Excel sirven de insumo para las reuniones departamentales.'
  ],
  general: [
    'Tu acceso depende del alcance geográfico asignado: verás solo los almacenes de tu territorio.',
    'La lectura sugerida es: semáforos → KPIs de alerta → cobertura del RIDA que te interesa.',
    'Para operar stock (ingresos, despachos, entregas) se necesita el rol UGR Municipio (6).'
  ]
}

const manualPages = computed<ManualPagina[]>(() => [
  {
    kicker: 'Manual',
    title: '¿Para qué sirve esta pantalla?',
    lead: 'Es el tablero consolidado de los almacenes dentro de tu alcance: métricas de inventario, movimientos y órdenes de despacho, calculadas a partir del stock, el kardex y las salidas de cada almacén.',
    blocks: [
      {
        title: 'Qué responde de un vistazo',
        items: [
          '¿Cuánta ayuda hay almacenada y en qué estado? (filas de KPIs grandes).',
          '¿Cómo se movió la mercadería en los últimos 12 meses? (gráfico entradas vs salidas).',
          '¿Cuántas órdenes están por despachar, en reparto o cerradas? (gráfico de dona).',
          '¿Qué almacén necesita atención hoy? (tabla comparativa con semáforo).',
          '¿Hasta dónde llegó la ayuda de cada evento? (cobertura de necesidades por RIDA).'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Semana post-inundación: abres Reportes y ves "lotes por vencer (90d) = 6" en rojo y el almacén de Santa Cruz con semáforo ámbar por 3 pedidos en espera. Pulsas "Abrir" en esa fila, vas al workspace, despachas con FEFO y el semáforo vuelve a verde.'
      }
    ],
    hint: 'No es una pantalla de operación: aquí se detecta y prioriza; se actúa dentro de cada almacén.',
    accent: '#4338CA'
  },
  {
    kicker: 'KPIs',
    title: 'Los 7 números grandes (y sus colores)',
    lead: 'Cada tarjeta es un agregado de todos los almacenes visibles para ti:',
    blocks: [
      {
        title: 'Qué mide cada una',
        items: [
          'ALMACENES: cuántos almacenes entran en tu alcance geográfico.',
          'ARTÍCULOS DISTINTOS: ítems únicos con filas de stock en el conjunto.',
          'UNIDADES EN STOCK: suma de cantidades (formato local: 12.500).',
          'EN ESPERA DE ACCIÓN: solicitudes pendientes + órdenes por despachar (ámbar si >0).',
          'LOTES POR VENCER (90D): vencidos o próximos a vencer en 90 días (rojo si >0).',
          'ARTÍCULOS AGOTADOS: filas con cantidad ≤ 0 (rojo si >0).',
          'REPARTOS EN CURSO: PECOSA despachadas que aún no se cierran (azul).'
        ]
      },
      {
        title: 'Ejemplo de lectura',
        kind: 'example',
        text: '"Artículos agotados = 4" en rojo significa que hay ítems sin stock: no podrán salir en próximos despachos hasta reabastecer o recibir una TRANSFERENCIA.'
      }
    ],
    accent: '#3730A3'
  },
  {
    kicker: 'Gráficos',
    title: 'Entradas vs salidas y órdenes por estado',
    blocks: [
      {
        title: 'Barras: últimos 12 meses',
        items: [
          'Verde = unidades que ENTRARON ese mes (NEA: compras, donaciones, transferencias, devoluciones).',
          'Rojo = unidades que SALIERON (despachos y transferencias a otros almacenes).',
          'Pasa el cursor sobre las barras para ver el valor exacto del mes.'
        ]
      },
      {
        title: 'Dona: estado de las órdenes',
        items: [
          'Por despachar (ámbar) · En reparto (azul) · Cerradas (verde). Solo dibuja los estados con valores >0.'
        ]
      },
      {
        title: 'Cómo interpretarlos',
        kind: 'rule',
        items: [
          'Pico de salidas sin pico de entradas previo: el stock cae rápido, planifica reposición ya.',
          'Muchas "por despachar" acumuladas: cuello de botella (aprobaste y no despachas).',
          'Pocas "cerradas" frente a muchas "en reparto": repartos a medias, empuja entregas y actas.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Ene–Mar: entradas 12.000 (donaciones de verano) y salidas 3.000: el almacén queda cargado; es buen momento para despachar antes de que los lotes se acerquen al vencimiento.'
      }
    ],
    accent: '#6D28D9'
  },
  {
    kicker: 'Comparativa',
    title: 'Tabla por almacén: el semáforo',
    lead: 'Una fila por almacén con su carga operativa; el punto de color junto al nombre resume su urgencia:',
    blocks: [
      {
        title: 'Colores del semáforo',
        items: [
          'ROJO: tiene lotes por vencer o vencidos (prioridad 1: es ayuda que se pierde).',
          'ÁMBAR: tiene pedidos en espera u órdenes por despachar (atraso operativo).',
          'VERDE: sin pendientes ni vencimientos cerca.'
        ]
      },
      {
        title: 'Columnas',
        text: 'Artículos · Unidades · En espera · Por despachar · En reparto · Por vencer · Agotados (con resaltados en ámbar/rojo cuando >0). El pie "Total" suma todo tu alcance. "Abrir" navega al workspace de ese almacén.'
      },
      {
        title: 'Ejemplo de uso diario',
        kind: 'example',
        text: 'Orden mental sugerido: atiende primero los rojos (vencimientos), luego los ámbar con muchos pendientes, y al final confirma que los verdes sigan verdes.'
      }
    ],
    accent: '#B45309'
  },
  {
    kicker: 'Cobertura',
    title: 'Cobertura de necesidades por RIDA',
    lead: 'Mide cuánta de la necesidad calculada (motor E1) ya fue cubierta con stock real (motor E2), agrupada por archivo RIDA.',
    blocks: [
      {
        title: 'Cómo recorrerla',
        items: [
          'Pestañas por RIDA: código, municipio, N° de necesidades y estado; las cerradas se ocultan por defecto (casilla "Incluir RIDA cerradas").',
          'KPIs del RIDA elegido: necesidades, con pendiente, unidades pendientes y % de cobertura (verde ≥100, ámbar ≥50, rojo <50).',
          'Tabla por necesidad: Requerido · Cubierto · Pendiente y barra de avance con %.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'RIDA-015 (inundación): 300 kits requeridos, 180 cubiertos, 120 pendientes → 60% en ámbar. El plan: una PECOSA de 120 kits desde el almacén con ese stock y, al cerrar entregas, el % subirá a 100.'
      },
      {
        title: 'Si sale una nota técnica',
        kind: 'rule',
        text: 'Mensajes como "El endpoint devuelve la cobertura mezclada…" o "el servidor devolvió exactamente lo mismo para todos…" indican que el backend aún no separa por archivo RIDA: lee la cifra como total y no por evento.'
      }
    ],
    accent: '#0E7490'
  },
  {
    kicker: 'Herramientas',
    title: 'Actualizar y Exportar Excel',
    blocks: [
      {
        title: 'Botones de la cabecera',
        items: [
          '"Actualizar": recalcula todo (recorre almacenes, kardex, órdenes y cobertura). Verás "Calculando métricas de los almacenes…" mientras trabaja.',
          '"Exportar Excel": descarga la comparativa completa (Almacén, Estado, Artículos, Unidades, En espera, Por despachar, En reparto, Cerradas, Por vencer, Agotados) para actas e informes.',
          '"Manual": este libro.'
        ]
      },
      {
        title: 'Estados que verás',
        items: [
          '"No hay almacenes municipales en tu alcance…": tu rol/territorio no tiene almacenes visibles.',
          '"Sin movimientos registrados en el período": el gráfico de barras queda vacío (no es error).',
          'Las métricas se calculan en el cliente consultando cada almacén: con muchos almacenes tarda unos segundos.'
        ]
      }
    ],
    hint: 'Exporta el Excel ANTES de resolver: documenta el estado del día para la auditoría.',
    accent: '#15803D'
  },
  {
    kicker: 'Tu rol',
    title: 'Qué te corresponde',
    lead: `Según tu perfil: ${manualPerfil.value}. El alcance geográfico ya filtra automáticamente qué almacenes y RIDA ves.`,
    blocks: [{ title: 'Cómo sacarle partido según tu rol', items: repTuyoPorPerfil[perfilReportes.value] }],
    hint: 'Regla de oro: un semáforo rojo hoy es ayuda que mañana se vence. Atiéndelo primero.',
    accent: '#475569',
    end: true
  }
])

/* ═══════════════ /MANUAL ═══════════════ */

function exportar() {
  const head = ['Almacén', 'Estado', 'Artículos', 'Unidades', 'En espera', 'Por despachar', 'En reparto', 'Cerradas', 'Por vencer (90d)', 'Agotados']
  const rows = filas.value.map((r) => [r.nombre, r.estado, r.items, r.unidades, r.pendientes, r.porDespachar, r.enReparto, r.cerradas, r.venc90, r.agotados])
  const wb = XLSX.utils.book_new()
  const ws = XLSX.utils.aoa_to_sheet([head, ...rows])
  ws['!cols'] = [28, 14, 10, 10, 10, 14, 11, 10, 16, 10].map((wch) => ({ wch }))
  XLSX.utils.book_append_sheet(wb, ws, 'Resumen almacenes')

  const movHead = ['Mes', 'Entradas (unidades)', 'Salidas (unidades)']
  const movRows = movMeses.value.map((m) => [m.mes, m.entradas, m.salidas])
  const ws2 = XLSX.utils.aoa_to_sheet([movHead, ...movRows])
  ws2['!cols'] = [10, 18, 18].map((wch) => ({ wch }))
  XLSX.utils.book_append_sheet(wb, ws2, 'Movimientos mensuales')

  const hoy = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(wb, `reportes_almacenes_${hoy}.xlsx`)
}

onMounted(() => {
  cargar()
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  chartMov?.dispose(); chartEst?.dispose()
})
</script>

<style scoped>
/* Botón Manual: mismo color de acento que el modal del manual de reportes (#4338CA) */
.arp-btn-manual { --manual-accent:#4338CA; }
.arp-page { width: 100%; padding: 1rem 1.25rem 1.5rem; box-sizing: border-box; color: var(--gray-800); }
.arp-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem; }
.arp-kicker { margin: 0 0 0.2rem; font-size: 0.66rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gray-500); }
.arp-head h1 { margin: 0; font-size: 1.35rem; color: var(--gray-900); }
.arp-sub { margin: 0.35rem 0 0; font-size: 0.8rem; color: var(--gray-500); max-width: 820px; }
.arp-head-actions { display: flex; align-items: center; gap: 0.6rem; }
.arp-estado { font-size: 0.72rem; font-weight: 600; color: var(--gray-500); }
.arp-btn { border: 1px solid var(--gray-300); background: #fff; color: var(--gray-700); border-radius: 8px; padding: 0.45rem 0.85rem; font-size: 0.76rem; font-weight: 600; cursor: pointer; }
.arp-btn--ghost { background: #fff; }
.arp-btn--primary { background: #1a3d16; color: #fff; border-color: #1a3d16; }
.arp-btn:disabled { opacity: 0.55; cursor: default; }

.arp-error { background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; padding: 0.7rem 0.9rem; border-radius: 10px; font-size: 0.8rem; margin-bottom: 0.9rem; }
.arp-kpis { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 0.75rem; margin-bottom: 1rem; }
.arp-kpi { background: #fff; border: 1px solid var(--gray-200); border-radius: 14px; padding: 0.85rem 1rem; min-width: 0; }
.arp-kpi-label { display: block; font-size: 0.64rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--gray-500); margin-bottom: 0.35rem; }
.arp-kpi-num { display: block; font-size: 1.7rem; line-height: 1; font-weight: 800; color: var(--gray-900); }
.arp-kpi--warn .arp-kpi-num { color: #B45309; }
.arp-kpi--danger .arp-kpi-num { color: #B91C1C; }

.arp-skeleton { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; }
.arp-skel { height: 110px; border-radius: 14px; background: linear-gradient(90deg,#f3f4f6 25%,#eceff1 37%,#f3f4f6 63%); background-size: 400% 100%; animation: arp-shimmer 1.2s infinite; }
.arp-skel--wide { grid-column: span 2; height: 260px; }
@keyframes arp-shimmer { 0%{background-position:100% 0} 100%{background-position:0 0} }

.arp-grid { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 1rem; margin-bottom: 1rem; }
.arp-card { background: #fff; border: 1px solid var(--gray-200); border-radius: 16px; padding: 1rem 1rem 0.9rem; margin-bottom: 1rem; }
.arp-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.8rem; margin-bottom: 0.8rem; flex-wrap: wrap; }
.arp-card-head h2 { margin: 0; font-size: 0.95rem; color: var(--gray-900); }
.arp-card-sub { margin: 0.2rem 0 0; font-size: 0.74rem; color: var(--gray-500); }
.arp-chart { width: 100%; height: 290px; }
.arp-chart--donut { height: 290px; }
.arp-vacio-inline { font-size: 0.8rem; color: var(--gray-500); text-align: center; padding: 1.1rem 0.5rem; margin: 0; background: var(--gray-50, #F8FAFC); border: 1px dashed var(--gray-200); border-radius: 10px; }

.arp-tabla-wrap { overflow: auto; border: 1px solid var(--gray-200); border-radius: 12px; }
.arp-tabla { width: 100%; border-collapse: collapse; font-size: 0.77rem; min-width: 720px; }
.arp-tabla th { text-align: left; padding: 0.65rem 0.7rem; font-size: 0.64rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--gray-500); background: #F8FAF8; border-bottom: 1px solid var(--gray-200); white-space: nowrap; }
.arp-tabla td { padding: 0.65rem 0.7rem; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); vertical-align: middle; }
.arp-tabla tbody tr:hover { background: #FAFCFA; }
.arp-tabla .num { text-align: right; font-variant-numeric: tabular-nums; }
.arp-totales td { background: #F8FAF8; border-top: 1px solid var(--gray-200); border-bottom: 0; }
.arp-nombre { font-weight: 600; color: var(--gray-800); }
.arp-link { color: #1a5c14; text-decoration: none; }
.arp-link:hover { text-decoration: underline; }
.arp-warn { color: #B45309; font-weight: 700; }
.arp-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; vertical-align: middle; background: #9CA3AF; }
.arp-dot.is-green { background: #16A34A; }
.arp-dot.is-amber { background: #D97706; }
.arp-dot.is-red { background: #DC2626; }
.arp-badge { font-size: 0.62rem; font-weight: 700; letter-spacing: 0.04em; border-radius: 999px; padding: 2px 9px; text-transform: uppercase; background: var(--gray-100); color: var(--gray-600); white-space: nowrap; }
.arp-badge--ok { background: #DCFCE7; color: #15803D; }
.arp-badge--warn { background: #FEF3C7; color: #92400E; }
.arp-badge--neutral { background: var(--gray-100); color: var(--gray-500); }

.arp-prog { height: 8px; background: #E5E7EB; border-radius: 999px; overflow: hidden; display: inline-block; width: calc(100% - 44px); vertical-align: middle; }
.arp-prog-fill { height: 100%; border-radius: 999px; background: #D97706; }
.arp-prog-fill.is-ok { background: #16A34A; }
.arp-prog-fill.is-mid { background: #D97706; }
.arp-prog-fill.is-low { background: #DC2626; }
.arp-pct { display: inline-block; width: 38px; text-align: right; font-size: 0.72rem; font-weight: 700; color: var(--gray-700); vertical-align: middle; margin-left: 6px; }
.arp-pct--muted { color: var(--gray-400); font-weight: 500; }
.arp-avance { display: flex; align-items: center; gap: 0; min-width: 140px; }
.arp-necesidad { font-weight: 500; color: var(--gray-800); }

.arp-nota { margin: 0 0 1rem; font-size: 0.72rem; color: var(--gray-500); line-height: 1.5; }
.arp-nota code { background: var(--gray-100); padding: 1px 5px; border-radius: 4px; font-size: 0.68rem; }

/* Cobertura RIDA */
.arp-toggle { display: inline-flex; align-items: center; gap: 0.45rem; font-size: 0.76rem; color: var(--gray-600); cursor: pointer; user-select: none; white-space: nowrap; }
.arp-toggle input { width: 15px; height: 15px; accent-color: #1a3d16; }
.arp-cov-nota { margin: 0 0 0.85rem; padding: 0.7rem 0.85rem; background: #FFFBEB; border: 1px solid #FDE68A; color: #92400E; border-radius: 10px; font-size: 0.74rem; line-height: 1.5; }
.arp-cov-tabs { display: flex; gap: 0.6rem; flex-wrap: wrap; margin-bottom: 0.9rem; }
.arp-cov-tab { appearance: none; border: 1px solid var(--gray-200); background: #fff; border-radius: 12px; padding: 0.7rem 0.9rem; cursor: pointer; text-align: left; min-width: 220px; max-width: 340px; display: flex; flex-direction: column; gap: 0.3rem; transition: border-color .15s, box-shadow .15s, background .15s; }
.arp-cov-tab:hover { border-color: #86a97f; background: #FAFCFA; }
.arp-cov-tab.on { border-color: #1a5c14; background: #F4F8F3; box-shadow: 0 0 0 2px rgba(26,92,20,0.08); }
.arp-cov-tab.is-cerrada { opacity: 0.82; }
.arp-cov-tab-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.6rem; }
.arp-cov-code { font-size: 0.8rem; font-weight: 700; color: var(--gray-900); line-height: 1.25; word-break: break-word; }
.arp-cov-count { font-size: 0.64rem; font-weight: 700; color: #166534; background: #DCFCE7; padding: 2px 8px; border-radius: 999px; white-space: nowrap; flex-shrink: 0; }
.arp-cov-count.is-zero { color: var(--gray-500); background: var(--gray-100); }
.arp-cov-tab-meta { display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
.arp-cov-mun { font-size: 0.7rem; color: var(--gray-500); }
.arp-cov-estado { font-size: 0.62rem; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; color: #166534; }
.arp-cov-estado.is-cerrada { color: var(--gray-500); }

.arp-cov-resumen { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; flex-wrap: wrap; padding: 0.85rem 0; margin-bottom: 0.2rem; border-top: 1px solid var(--gray-100); }
.arp-cov-resumen-id { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
.arp-cov-resumen-code { font-size: 0.92rem; font-weight: 700; color: var(--gray-900); }
.arp-cov-resumen-mun { font-size: 0.76rem; color: var(--gray-500); }
.arp-cov-resumen-kpis { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
.arp-cov-kpi { font-size: 0.74rem; color: var(--gray-600); }
.arp-cov-kpi b { color: var(--gray-900); font-size: 0.84rem; }
.arp-cov-kpi.is-ok b { color: #15803D; }
.arp-cov-kpi.is-mid b { color: #B45309; }
.arp-cov-kpi.is-low b { color: #B91C1C; }

@media (max-width: 1100px) {
  .arp-kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .arp-grid { grid-template-columns: 1fr; }
}
@media (max-width: 700px) {
  .arp-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .arp-cov-tab { min-width: 100%; max-width: none; }
}
</style>
