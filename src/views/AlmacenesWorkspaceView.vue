<template>
  <div class="aw">
    <div class="aw-top">
      <nav class="aw-crumb">
        <router-link to="/sinagersat/almacenes">Almacenes</router-link>
        <span>›</span>
        <select class="aw-selector" :value="idAlmacen" @change="irAlmacen(Number(($event.target as HTMLSelectElement).value))">
          <option v-for="a in almacenes" :key="idAlm(a)" :value="idAlm(a)">{{ f(a, 'nombre', 'nombreAlmacen') || 'Almacén #' + idAlm(a) }}</option>
        </select>
        <span v-if="almacenActual" class="aw-badge" :class="claseEstado(f(almacenActual, 'estado'))">{{ f(almacenActual, 'estado') || 'ACTIVO' }}</span>
      </nav>
      <div class="aw-top-actions">
        <button type="button" class="btn btn-sm btn-ghost" @click="editarAbierto = true">Editar almacén</button>
        <button type="button" class="btn btn-sm btn-ghost" :disabled="cargando" @click="cargarTodo()">↻ Actualizar</button>
      </div>
    </div>

    <p v-if="almacenActual" class="aw-desc">{{ f(almacenActual, 'descripcion') || 'Bitácora del almacén: primero lo que espera una decisión, luego el inventario y por último la historia de movimientos.' }}</p>

    <div class="aw-kpis">
      <div class="aw-kpi"><b>{{ stock.length }}</b><span>artículos</span></div>
      <div class="aw-kpi"><b>{{ unidadesTotal.toLocaleString('es-BO') }}</b><span>unidades</span></div>
      <div class="aw-kpi" :class="{ hot: pedidosPendientes.length > 0 }"><b>{{ pedidosPendientes.length }}</b><span>pedidos por aprobar</span></div>
      <div class="aw-kpi" :class="{ hot: ordenesPorDespachar.length > 0 }"><b>{{ ordenesPorDespachar.length }}</b><span>órdenes por despachar</span></div>
      <div class="aw-kpi"><b>{{ ordenesEnReparto.length }}</b><span>en reparto</span></div>
    </div>

    <div v-if="error" class="aw-alert">{{ error }}</div>
    <div v-if="cargando && !cargado" class="aw-cargando">Cargando el almacén…</div>

    <section class="aw-seccion">
      <header class="aw-sec-head">
        <h2>🔔 Esperando acción</h2>
        <button type="button" class="btn btn-sm" @click="abrirOrden">+ Nueva orden de despacho</button>
      </header>

      <div v-if="!pedidosPendientes.length && !ordenesPorDespachar.length && !ordenesEnReparto.length" class="aw-tododia">
        ✓ Todo al día: no hay pedidos que aprobar ni órdenes esperando despacho o reparto.
      </div>

      <div v-if="pedidosPendientes.length" class="aw-grupo">
        <h3>Pedidos de mercadería por aprobar</h3>
        <div v-for="(p, idx) in pedidosPendientes" :key="'p' + idx" class="aw-fila">
          <div class="aw-fila-info">
            <b>{{ f(p, 'nroSolicitud') || '#' + f(p, 'idSolicitudSalida', 'id') }}</b>
            <span>{{ f(p, 'motivo') || 'Sin motivo indicado' }}</span>
            <span class="aw-fila-meta">{{ (f(p, 'detalle') || []).length }} artículo(s) · {{ f(p, 'fechaSolicitud', 'fecha_solicitud') || '—' }}</span>
          </div>
          <div class="aw-fila-acciones">
            <button type="button" class="btn btn-sm btn-success" @click="aprobarPedido(p)">Aprobar</button>
            <button type="button" class="btn btn-sm btn-danger" @click="rechazarPedido(p)">Rechazar</button>
          </div>
        </div>
      </div>

      <div v-if="ordenesPorDespachar.length" class="aw-grupo">
        <h3>Órdenes listas para despachar <span class="aw-hint">(al despachar se descuenta el stock)</span></h3>
        <div v-for="(o, idx) in ordenesPorDespachar" :key="'g' + idx" class="aw-fila">
          <div class="aw-fila-info">
            <b>{{ f(o, 'nroOrden', 'numeroOrden') || '#' + f(o, 'idEntrega', 'id') }}</b>
            <span>para {{ f(o, 'nombreQuienRecibe', 'nombre_quien_recibe') || '—' }} · {{ f(o, 'fechaSalida', 'fecha_salida') || '—' }}</span>
            <span class="aw-fila-meta">{{ (f(o, 'detalle') || []).length }} artículo(s)</span>
          </div>
          <div class="aw-fila-acciones">
            <button type="button" class="btn btn-sm btn-success" @click="abrirDespacho(o)">Despachar</button>
            <button type="button" class="btn btn-sm btn-ghost" @click="pecosaDetalle = o">Ver</button>
          </div>
        </div>
      </div>

      <div v-if="ordenesEnReparto.length" class="aw-grupo">
        <h3>Repartos en curso</h3>
        <div v-for="(o, idx) in ordenesEnReparto" :key="'r' + idx" class="aw-fila">
          <div class="aw-fila-info">
            <b>{{ f(o, 'nroOrden', 'numeroOrden') || '#' + f(o, 'idEntrega', 'id') }}</b>
            <span>{{ f(o, 'tipo') || 'SALIDA' }} · {{ f(o, 'nombreQuienRecibe', 'nombre_quien_recibe') || '—' }}</span>
            <span class="aw-fila-meta">despachada {{ f(o, 'fechaDespacho', 'fecha_despacho') || f(o, 'fechaSalida', 'fecha_salida') || '—' }}</span>
          </div>
          <div class="aw-fila-acciones">
            <button type="button" class="btn btn-sm" @click="pecosaDetalle = o">Ver reparto y entregas</button>
          </div>
        </div>
      </div>
    </section>

    <section class="aw-seccion">
      <header class="aw-sec-head">
        <h2>📦 Lo que hay</h2>
        <button type="button" class="btn btn-sm btn-primary" @click="abrirIngreso">+ Registrar ingreso</button>
      </header>
      <div class="aw-toolbar">
        <input v-model="busqueda" type="text" class="aw-input aw-input--sm" placeholder="Buscar artículo…" @input="buscarDebounce" />
        <span class="aw-hint">{{ stock.length }} artículo(s)</span>
      </div>
      <table v-if="stock.length" class="aw-tabla">
        <thead>
          <tr><th>Artículo</th><th class="num">Cantidad</th><th>Unidad</th><th>Lote</th><th>Vencimiento</th></tr>
        </thead>
        <tbody>
          <tr v-for="(a, idx) in stock" :key="idx">
            <td>{{ f(a, 'nombreArticulo', 'articulo', 'nombre') || '#' + f(a, 'idArticulo', 'id_articulo') }}</td>
            <td class="num"><b>{{ f(a, 'cantidad', 'stock') ?? '—' }}</b></td>
            <td>{{ f(a, 'unidad') || '—' }}</td>
            <td>{{ f(a, 'lote') || '—' }}</td>
            <td>
              <span v-if="vencimientoCercano(a)" class="aw-badge aw-badge--warn">⚠ {{ f(a, 'fechaVencimiento', 'fecha_vencimiento') }}</span>
              <span v-else>{{ f(a, 'fechaVencimiento', 'fecha_vencimiento') || '—' }}</span>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="aw-vacio">Sin artículos en el inventario. Registra el primer ingreso con «+ Registrar ingreso».</div>
    </section>

    <section class="aw-seccion">
      <header class="aw-sec-head">
        <h2>📖 Movimientos</h2>
        <div class="aw-encabezado-acciones">
          <select v-model="filtroTipo" class="aw-input aw-input--xs" @change="cargarMovimientos">
            <option value="">Ingresos y salidas</option>
            <option value="ENTRADA">Solo ingresos</option>
            <option value="SALIDA">Solo salidas</option>
            <option value="AJUSTE">Solo ajustes</option>
          </select>
          <select v-model="filtroDias" class="aw-input aw-input--xs" @change="cargarMovimientos">
            <option value="30">Últimos 30 días</option>
            <option value="90">Últimos 90 días</option>
            <option value="365">Último año</option>
            <option value="">Todo el historial</option>
          </select>
          <button type="button" class="btn btn-sm btn-ghost" :disabled="!movimientos.length" @click="exportarExcel">Excel</button>
        </div>
      </header>
      <table v-if="movimientos.length" class="aw-tabla">
        <thead>
          <tr><th>Fecha</th><th></th><th>Artículo</th><th class="num">Cantidad</th><th>Documento</th><th>Motivo / referencia</th></tr>
        </thead>
        <tbody>
          <tr v-for="(m, idx) in movimientos" :key="idx">
            <td>{{ f(m, 'fecha', 'fechaMovimiento', 'fecha_movimiento') || '—' }}</td>
            <td :class="claseDir(m)">{{ esEntrada(m) ? '↑' : '↓' }}</td>
            <td>{{ f(m, 'articulo', 'nombreArticulo', 'nombre') || '#' + f(m, 'idArticulo', 'id_articulo') }}</td>
            <td class="num">{{ f(m, 'cantidad') ?? '—' }}</td>
            <td class="aw-mono">{{ f(m, 'nroOrden', 'nro_orden', 'referencia') || f(m, 'referenciaTipo', 'referencia_tipo') || '—' }}</td>
            <td class="aw-suave">{{ f(m, 'motivo', 'observaciones', 'descripcion') || '—' }}</td>
          </tr>
        </tbody>
      </table>
      <div v-else class="aw-vacio">Sin movimientos en el período.</div>
    </section>

    <AlmacenFormModal
      v-if="editarAbierto && almacenActual"
      :almacen="almacenActual"
      @cancelar="editarAbierto = false"
      @saved="editarAbierto = false; cargarAlmacenes()"
    />

    <PecosaDetalleModal
      v-if="pecosaDetalle"
      :id-almacen="idAlmacen || 0"
      :pecosa="pecosaDetalle"
      @cerrar="pecosaDetalle = null"
      @cambio="recargarPecosas"
    />

    <div v-if="ingreso.on" class="aw-overlay" @click.self="ingreso.on = false">
      <div class="aw-modal">
        <h3>Registrar ingreso de mercadería</h3>
        <p class="aw-modal-sub">Suma stock al aprobarse. Tipo = cómo llegó (compra, donación, traslado…).</p>
        <div class="aw-campos">
          <div class="aw-dos">
            <label>Cómo llegó *
              <select v-model="ingreso.tipo" class="aw-input">
                <option value="">Seleccionar…</option>
                <option v-for="t in TIPOS_ENTRADA" :key="t" :value="t">{{ t }}</option>
              </select>
            </label>
            <label>Fecha *<input v-model="ingreso.fecha" type="date" class="aw-input" /></label>
          </div>
          <label>Proveedor o donante<input v-model="ingreso.proveedor" type="text" class="aw-input" placeholder="Ej. PDIS, Gobernación, compra N°…" /></label>
          <div class="aw-det-t">Artículos que entran *</div>
          <div v-for="(d, idx) in ingreso.detalle" :key="idx" class="aw-det-r">
            <select v-model.number="d.idArticulo" class="aw-input aw-art">
              <option :value="null">Artículo…</option>
              <option v-for="a in articulos" :key="a.idArticulo ?? a.id" :value="Number(a.idArticulo ?? a.id)">{{ a.nombre }}</option>
            </select>
            <input v-model.number="d.cantidad" type="number" min="1" class="aw-input aw-cant" placeholder="Cant." />
            <input v-model="d.lote" type="text" class="aw-input aw-lote" placeholder="Lote" />
            <input v-model="d.vencimiento" type="date" class="aw-input aw-lote" />
            <button type="button" class="aw-x" @click="ingreso.detalle.splice(idx, 1)">×</button>
          </div>
          <button type="button" class="btn btn-sm btn-ghost" @click="ingreso.detalle.push({ idArticulo: null, cantidad: 1, lote: '', vencimiento: '' })">+ Agregar artículo</button>
          <label>Observaciones<textarea v-model="ingreso.obs" rows="2" class="aw-input"></textarea></label>
        </div>
        <p v-if="ingreso.error" class="aw-err">{{ ingreso.error }}</p>
        <div class="aw-acciones">
          <button class="btn btn-ghost" @click="ingreso.on = false">Cancelar</button>
          <button class="btn btn-primary" :disabled="ingreso.guardando" @click="guardarIngreso">{{ ingreso.guardando ? 'Registrando…' : 'Registrar ingreso' }}</button>
        </div>
      </div>
    </div>

    <div v-if="orden.on" class="aw-overlay" @click.self="orden.on = false">
      <div class="aw-modal">
        <h3>Nueva orden de despacho</h3>
        <p class="aw-modal-sub">La orden nace <b>sin descontar stock</b>; el descuento ocurre al despachar. Lo normal es que la orden la genere el expediente de ayuda — créala aquí solo para apoyos logísticos directos.</p>
        <div class="aw-campos">
          <div class="aw-dos">
            <label>Vincular a solicitud de ayuda (opcional)
              <select v-model.number="orden.idSolicitud" class="aw-input">
                <option :value="null">Sin vincular</option>
                <option v-for="s in solicitudesAyuda" :key="s.idSolicitud" :value="s.idSolicitud">{{ etiquetaSolicitud(s) }}</option>
              </select>
            </label>
            <label>Fecha de salida *<input v-model="orden.fecha" type="date" class="aw-input" /></label>
          </div>
          <label>¿Quién recibe en destino? *<input v-model="orden.recibe" type="text" class="aw-input" placeholder="Nombre y cargo, ej. UGR Municipio Warnes" /></label>
          <div class="aw-det-t">Artículos a enviar * (del stock actual)</div>
          <div v-for="(d, idx) in orden.detalle" :key="idx" class="aw-det-r">
            <select v-model.number="d.idArticulo" class="aw-input aw-art">
              <option :value="null">Artículo…</option>
              <option v-for="a in stock" :key="idArticuloDe(a)" :value="idArticuloDe(a)">{{ f(a, 'nombreArticulo', 'articulo', 'nombre') || '#' + idArticuloDe(a) }} — hay {{ f(a, 'cantidad', 'stock') }}</option>
            </select>
            <input v-model.number="d.cantidad" type="number" min="1" class="aw-input aw-cant" placeholder="Cant." />
            <input v-model="d.lote" type="text" class="aw-input aw-lote" placeholder="Lote" />
            <button type="button" class="aw-x" @click="orden.detalle.splice(idx, 1)">×</button>
          </div>
          <button type="button" class="btn btn-sm btn-ghost" @click="orden.detalle.push({ idArticulo: null, cantidad: 1, lote: '' })">+ Agregar artículo</button>
          <label class="aw-check"><input v-model="orden.despachar" type="checkbox" /> Ya salió del almacén (marcar para que quede despachada de una vez)</label>
        </div>
        <p v-if="orden.error" class="aw-err">{{ orden.error }}</p>
        <div class="aw-acciones">
          <button class="btn btn-ghost" @click="orden.on = false">Cancelar</button>
          <button class="btn btn-primary" :disabled="orden.guardando" @click="guardarOrden">{{ orden.guardando ? 'Creando…' : 'Crear orden' }}</button>
        </div>
      </div>
    </div>

    <div v-if="despacho.on" class="aw-overlay" @click.self="despacho.on = false">
      <div class="aw-modal aw-modal--sm">
        <h3>Despachar {{ f(despacho.pecosa, 'nroOrden') || '#' + f(despacho.pecosa, 'idEntrega') }}</h3>
        <p class="aw-modal-sub">Confirma que la mercadería salió físicamente. Se descuenta el stock y habilita el registro de entregas por familia.</p>
        <div class="aw-campos">
          <div class="aw-dos">
            <label>Transporte<input v-model="despacho.transporte" type="text" class="aw-input" placeholder="Ej. Volqueta, camión" /></label>
            <label>Placa<input v-model="despacho.placa" type="text" class="aw-input" /></label>
          </div>
          <label>Responsable del envío<input v-model="despacho.responsable" type="text" class="aw-input" /></label>
          <label>Observaciones<input v-model="despacho.obs" type="text" class="aw-input" /></label>
        </div>
        <p v-if="despacho.error" class="aw-err">{{ despacho.error }}</p>
        <div class="aw-acciones">
          <button class="btn btn-ghost" @click="despacho.on = false">Cancelar</button>
          <button class="btn btn-success" :disabled="despacho.guardando" @click="confirmarDespacho">{{ despacho.guardando ? 'Despachando…' : 'Confirmar despacho' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as XLSX from 'xlsx'
import { almacenesService } from '../api/almacenes'
import { ridaNecesidadesService } from '../api/ridaNecesidades'
import { procesosService } from '../api/procesos'
import AlmacenFormModal from '../components/almacenes/AlmacenFormModal.vue'
import PecosaDetalleModal from '../components/almacenes/PecosaDetalleModal.vue'
import { f, idAlm, hoy, detalleError } from '../utils/almUtils'

const route = useRoute()
const router = useRouter()

const idAlmacen = computed(() => Number(route.params.idAlmacen ?? 0))
const TIPOS_ENTRADA = ['COMPRA', 'DONACION', 'TRANSFERENCIA', 'DEVOLUCION']

const almacenes = ref<any[]>([])
const almacenActual = ref<any>(null)
const cargando = ref(false)
const cargado = ref(false)
const error = ref('')
const editarAbierto = ref(false)

const stock = ref<any[]>([])
const busqueda = ref('')
const movimientos = ref<any[]>([])
const filtroTipo = ref('')
const filtroDias = ref('30')
const pecosas = ref<any[]>([])
const solicitudesSalida = ref<any[]>([])
const articulos = ref<any[]>([])
const solicitudesAyuda = ref<any[]>([])
const pecosaDetalle = ref<any>(null)

function estaCerrada(e: any): boolean { return String(f(e, 'estado') || '').toUpperCase() === 'CERRADA' }
function estaDespachada(e: any): boolean { return f(e, 'estadoDespacho', 'estado_despacho') === 'DESPACHADA' }
const pedidosPendientes = computed(() => solicitudesSalida.value.filter((e) => String(f(e, 'estado') || 'PENDIENTE').toUpperCase().includes('PENDIENTE')))
const ordenesPorDespachar = computed(() => pecosas.value.filter((e) => !estaDespachada(e) && !estaCerrada(e)))
const ordenesEnReparto = computed(() => pecosas.value.filter((e) => estaDespachada(e) && !estaCerrada(e)))
const unidadesTotal = computed(() => stock.value.reduce((n, t) => n + (Number(f(t, 'cantidad', 'stock')) || 0), 0))

function claseEstado(estado: string): string {
  const e = String(estado || '').toUpperCase()
  if (e === 'ACTIVO') return 'aw-badge--ok'
  if (e === 'MANTENIMIENTO') return 'aw-badge--warn'
  return 'aw-badge--neutral'
}
function etiquetaSolicitud(e: any): string {
  return `#${f(e, 'idSolicitud')} · ${f(e, 'municipioNombre', 'nombreMunicipio', 'municipio') || ''} · ${f(e, 'estado') || f(e, 'estadoGlobal') || ''}`
}
function idArticuloDe(e: any): number { return Number(f(e, 'idArticulo', 'id_articulo') ?? 0) }

async function cargarAlmacenes() {
  try { almacenes.value = await almacenesService.listar({ todos: true }) } catch { almacenes.value = [] }
  almacenActual.value = almacenes.value.find((a) => idAlm(a) === idAlmacen.value) || null
}

async function cargarTodo() {
  if (!idAlmacen.value) return
  cargando.value = true
  error.value = ''
  try {
    await cargarAlmacenes()
    const [rStock, rPecosas, rSolic] = await Promise.allSettled([
      almacenesService.stockFiltrado(idAlmacen.value, { q: busqueda.value || undefined, todos: true }),
      almacenesService.listarPecosas({ id_almacen: idAlmacen.value, todos: true }),
      almacenesService.listarSolicitudesSalida(idAlmacen.value, { todos: true })
    ])
    if (rStock.status === 'fulfilled') stock.value = rStock.value
    if (rPecosas.status === 'fulfilled') pecosas.value = rPecosas.value
    if (rSolic.status === 'fulfilled') solicitudesSalida.value = rSolic.value
    await cargarMovimientos()
    cargado.value = true
  } catch (e: any) {
    error.value = detalleError(e, 'No se pudo cargar el almacén.')
  } finally {
    cargando.value = false
  }
}

async function cargarMovimientos() {
  if (!idAlmacen.value) return
  const desde = filtroDias.value ? new Date(Date.now() - Number(filtroDias.value) * 864e5).toISOString().slice(0, 10) : undefined
  try {
    movimientos.value = await almacenesService.kardexFiltrado(idAlmacen.value, { tipo_movimiento: filtroTipo.value || undefined, fecha_desde: desde, todos: true })
  } catch (e: any) {
    movimientos.value = []
    error.value = detalleError(e, 'Error cargando movimientos.')
  }
}

async function recargarPecosas() {
  try { pecosas.value = await almacenesService.listarPecosas({ id_almacen: idAlmacen.value, todos: true }) } catch { /* keeper */ }
}

function esEntrada(e: any): boolean {
  return String(f(e, 'tipo', 'movimiento', 'tipoMovimiento', 'tipo_movimiento') || '').toUpperCase().includes('ENTRADA')
}
function claseDir(e: any): string { return esEntrada(e) ? 'aw-dir-in' : 'aw-dir-out' }
function vencimientoCercano(e: any): boolean {
  const v = f(e, 'fechaVencimiento', 'fecha_vencimiento')
  if (!v) return false
  const d = new Date(String(v).slice(0, 10) + 'T23:59:59')
  return !isNaN(d.getTime()) && d.getTime() - Date.now() < 90 * 864e5
}

let timerBusqueda: any = null
function buscarDebounce() {
  if (timerBusqueda) clearTimeout(timerBusqueda)
  timerBusqueda = setTimeout(async () => {
    timerBusqueda = null
    try { stock.value = await almacenesService.stockFiltrado(idAlmacen.value, { q: busqueda.value || undefined, todos: true }) } catch { /* ignore */ }
  }, 350)
}

function irAlmacen(id: number) { if (id) router.push(`/sinagersat/almacenes/${id}`) }

watch(idAlmacen, async (nuevo, viejo) => {
  if (nuevo && nuevo !== viejo) {
    cargado.value = false
    busqueda.value = ''
    await cargarTodo()
  }
})

async function aprobarPedido(e: any) {
  const just = window.prompt('Justificación de aprobación (opcional):') ?? ''
  try {
    await almacenesService.aprobarSolicitudSalida(idAlmacen.value, Number(f(e, 'idSolicitudSalida', 'id')), { motivoJustificacion: just.trim() || undefined })
    solicitudesSalida.value = await almacenesService.listarSolicitudesSalida(idAlmacen.value, { todos: true })
  } catch (err: any) {
    error.value = detalleError(err, 'No se pudo aprobar el pedido.')
  }
}

async function rechazarPedido(e: any) {
  const motivo = window.prompt('Motivo del rechazo (obligatorio):')
  if (!motivo || !motivo.trim()) return
  try {
    await almacenesService.rechazarSolicitudSalida(idAlmacen.value, Number(f(e, 'idSolicitudSalida', 'id')), motivo.trim())
    solicitudesSalida.value = await almacenesService.listarSolicitudesSalida(idAlmacen.value, { todos: true })
  } catch (err: any) {
    error.value = detalleError(err, 'No se pudo rechazar el pedido.')
  }
}

const ingreso = ref({
  on: false, guardando: false, error: '', tipo: '', fecha: hoy(), proveedor: '', obs: '',
  detalle: [{ idArticulo: null as number | null, cantidad: 1, lote: '', vencimiento: '' }] as any[]
})
function abrirIngreso() {
  ingreso.value = { on: true, guardando: false, error: '', tipo: '', fecha: hoy(), proveedor: '', obs: '', detalle: [{ idArticulo: null, cantidad: 1, lote: '', vencimiento: '' }] }
}
async function guardarIngreso() {
  const g = ingreso.value
  if (!g.tipo || !g.fecha) { g.error = 'Tipo y fecha son obligatorios.'; return }
  const det = g.detalle.filter((d) => d.idArticulo && d.cantidad > 0)
  if (!det.length) { g.error = 'Agrega al menos un artículo con cantidad.'; return }
  g.guardando = true
  try {
    await almacenesService.crearEntrada(idAlmacen.value, {
      tipo: g.tipo,
      fechaEntrada: g.fecha,
      proveedorDonante: g.proveedor || undefined,
      observaciones: g.obs || undefined,
      detalle: det.map((d) => ({ idArticulo: d.idArticulo, cantidad: d.cantidad, lote: d.lote || undefined, fechaVencimiento: d.vencimiento || undefined }))
    })
    ingreso.value.on = false
    await cargarTodo()
  } catch (e: any) {
    g.error = detalleError(e, 'No se pudo registrar el ingreso.')
  } finally {
    ingreso.value.guardando = false
  }
}

const orden = ref({
  on: false, guardando: false, error: '', idSolicitud: null as number | null, fecha: hoy(), recibe: '', despachar: false,
  detalle: [{ idArticulo: null as number | null, cantidad: 1, lote: '' }] as any[]
})
function abrirOrden() {
  orden.value = { on: true, guardando: false, error: '', idSolicitud: null, fecha: hoy(), recibe: '', despachar: false, detalle: [{ idArticulo: null, cantidad: 1, lote: '' }] }
}
async function guardarOrden() {
  const o = orden.value
  if (!o.fecha || !o.recibe.trim()) { o.error = 'Indica la fecha y quién recibe.'; return }
  const det = o.detalle.filter((d) => d.idArticulo && d.cantidad > 0)
  if (!det.length) { o.error = 'Agrega al menos un artículo con cantidad.'; return }
  o.guardando = true
  try {
    await almacenesService.crearPecosa(idAlmacen.value, {
      idSolicitud: o.idSolicitud || undefined,
      fechaSalida: o.fecha,
      nombreQuienRecibe: o.recibe.trim(),
      motivo: 'Apoyo logístico directo desde almacén',
      despachar: o.despachar,
      detalle: det.map((d) => ({ idArticulo: d.idArticulo, cantidad: d.cantidad, lote: d.lote || undefined }))
    })
    orden.value.on = false
    await cargarTodo()
  } catch (e: any) {
    o.error = detalleError(e, 'No se pudo crear la orden.')
  } finally {
    orden.value.guardando = false
  }
}

const despacho = ref({ on: false, guardando: false, error: '', pecosa: null as any, transporte: '', placa: '', responsable: '', obs: '' })
function abrirDespacho(pecosa: any) {
  despacho.value = { on: true, guardando: false, error: '', pecosa, transporte: '', placa: '', responsable: '', obs: '' }
}
async function confirmarDespacho() {
  const d = despacho.value
  const idEntrega = Number(f(d.pecosa, 'idEntrega', 'id'))
  if (!idEntrega) return
  d.guardando = true
  try {
    await almacenesService.despachar(idEntrega, {
      transporte: d.transporte || undefined,
      placa: d.placa || undefined,
      responsable: d.responsable || undefined,
      observaciones: d.obs || undefined
    })
    despacho.value.on = false
    await cargarTodo()
  } catch (e: any) {
    d.error = detalleError(e, 'No se pudo despachar.')
  } finally {
    despacho.value.guardando = false
  }
}

function exportarExcel() {
  const header = ['Fecha', 'Dirección', 'Artículo', 'Cantidad', 'Documento', 'Motivo']
  const filas = movimientos.value.map((m) => [
    f(m, 'fecha', 'fechaMovimiento', 'fecha_movimiento') ?? '',
    esEntrada(m) ? 'ENTRADA' : 'SALIDA',
    String(f(m, 'articulo', 'nombreArticulo') ?? '#' + f(m, 'idArticulo', 'id_articulo')),
    f(m, 'cantidad') ?? '',
    String(f(m, 'nroOrden', 'nro_orden', 'referencia', 'referenciaTipo', 'referencia_tipo') ?? ''),
    String(f(m, 'motivo', 'observaciones', 'descripcion') ?? '')
  ])
  const ws = XLSX.utils.aoa_to_sheet([header, ...filas])
  ws['!cols'] = [12, 10, 28, 10, 20, 34].map((wch) => ({ wch }))
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Movimientos')
  XLSX.writeFile(wb, `kardex_almacen_${idAlmacen.value}_${hoy()}.xlsx`)
}

function cargarCatalogos() {
  ridaNecesidadesService.articulos().then((a) => { articulos.value = a }).catch(() => { /* sin catalogo */ })
  procesosService.listar({ motor: 'AYUDA_HUMANITARIA', limit: 100 })
    .then((r) => { solicitudesAyuda.value = r.rows || [] })
    .catch(() => { /* sin solicitudes */ })
}

onMounted(async () => {
  cargarCatalogos()
  await cargarTodo()
})
</script>

<style scoped>
.aw{flex-direction:column;gap:1rem;max-width:1000px;margin:0 auto;display:flex}.aw-top{flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;display:flex}.aw-crumb{align-items:center;gap:8px;font-size:.85rem;display:flex}.aw-crumb a{color:var(--gray-500);text-decoration:none}.aw-crumb a:hover{color:var(--primary);text-decoration:underline}.aw-selector{border:1px solid var(--primary-200,#bfdbfe);background:var(--primary-50,#eff6ff);color:var(--primary);cursor:pointer;border-radius:8px;max-width:320px;padding:7px 10px;font-size:.9rem;font-weight:700}.aw-top-actions{gap:.5rem;display:flex}.aw-desc{color:var(--gray-500);margin:-.4rem 0 0;font-size:.78rem}.aw-kpis{flex-wrap:wrap;gap:.6rem;display:flex}.aw-kpi{background:var(--white);border:1px solid var(--gray-100);border-radius:10px;flex-direction:column;min-width:120px;padding:.55rem .9rem;display:flex}.aw-kpi b{color:var(--gray-900);font-size:1.15rem}.aw-kpi span{color:var(--gray-500);text-transform:uppercase;letter-spacing:.04em;font-size:.66rem}.aw-kpi.hot{background:#fffbeb;border-color:#fde68a}.aw-kpi.hot b{color:#b45309}.aw-alert{color:#b91c1c;background:#fee2e2;border-radius:8px;padding:.7rem 1rem;font-size:.82rem}.aw-cargando{text-align:center;color:var(--gray-500);padding:1.5rem}.aw-seccion{background:var(--white);border:1px solid var(--gray-100);border-radius:12px;padding:1rem 1.2rem}.aw-sec-head{flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:.6rem;display:flex}.aw-sec-head h2{color:var(--gray-800);margin:0;font-size:.95rem}.aw-encabezado-acciones{align-items:center;gap:6px;display:flex}.aw-tododia{color:#15803d;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:.7rem .9rem;font-size:.82rem}.aw-grupo{margin-top:.8rem}.aw-grupo h3{text-transform:uppercase;letter-spacing:.05em;color:var(--gray-500);margin:0 0 .4rem;font-size:.72rem}.aw-hint{text-transform:none;letter-spacing:0;color:var(--gray-400);font-size:.68rem;font-weight:400}.aw-fila{border:1px solid var(--gray-100);background:var(--white);border-radius:10px;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:.75rem;margin-bottom:.4rem;padding:.55rem .6rem;display:flex}.aw-fila:hover{border-color:var(--primary-200,#bfdbfe)}.aw-fila-info{flex-direction:column;gap:2px;min-width:0;display:flex}.aw-fila-info b{color:var(--gray-900);font-size:.85rem}.aw-fila-info span{color:var(--gray-600);font-size:.74rem}.aw-fila-meta{color:var(--gray-400)!important;font-size:.68rem!important}.aw-fila-acciones{gap:6px;display:flex}.aw-toolbar{flex-wrap:wrap;align-items:center;gap:.6rem;margin-bottom:.5rem;display:flex}.aw-input{border:1px solid var(--gray-200);background:var(--white);color:var(--gray-800);box-sizing:border-box;border-radius:8px;width:100%;padding:7px 10px;font-family:inherit;font-size:.78rem}.aw-input--sm{width:240px}.aw-input--xs{width:auto}.aw-tabla{border-collapse:collapse;width:100%;font-size:.78rem}.aw-tabla th{text-align:left;border-bottom:2px solid var(--gray-100);color:var(--gray-500);text-transform:uppercase;letter-spacing:.04em;padding:.5rem .6rem;font-size:.66rem}.aw-tabla td{border-bottom:1px solid var(--gray-100);color:var(--gray-800);padding:.5rem .6rem}.aw-tabla .num{text-align:right;font-variant-numeric:tabular-nums}.aw-dir-in{color:#15803d;text-align:center;font-weight:800}.aw-dir-out{color:#b45309;text-align:center;font-weight:800}.aw-mono{font-family:ui-monospace,monospace;font-size:.7rem}.aw-suave{color:var(--gray-500)}.aw-vacio{text-align:center;color:var(--gray-500);padding:1rem;font-size:.78rem}.aw-badge{text-transform:uppercase;background:var(--gray-100);color:var(--gray-600);border-radius:999px;padding:2px 9px;font-size:.62rem;font-weight:700}.aw-badge--ok{color:#15803d;background:#dcfce7}.aw-badge--warn{color:#92400e;background:#fef3c7}.aw-badge--neutral{background:var(--gray-100);color:var(--gray-500)}.aw-overlay{z-index:330;background:#090d1499;justify-content:center;align-items:flex-start;padding:2.5rem 1rem;display:flex;position:fixed;inset:0;overflow:auto}.aw-modal{background:var(--white);border-radius:14px;width:100%;max-width:540px;padding:1.25rem 1.4rem;box-shadow:0 18px 60px #0000004d}.aw-modal--sm{max-width:440px}.aw-modal h3{color:var(--gray-900);margin:0 0 .2rem;font-size:1rem}.aw-modal-sub{color:var(--gray-500);margin:0 0 .9rem;font-size:.74rem}.aw-campos{flex-direction:column;gap:.6rem;display:flex}.aw-campos label{color:var(--gray-600);flex-direction:column;gap:3px;font-size:.72rem;font-weight:600;display:flex}.aw-dos{grid-template-columns:1fr 1fr;gap:.6rem;display:grid}.aw-det-t{text-transform:uppercase;letter-spacing:.05em;color:var(--gray-500);margin-top:.3rem;font-size:.68rem;font-weight:700}.aw-det-r{align-items:center;gap:6px;display:flex}.aw-art{flex:1}.aw-cant{flex:none;width:74px!important}.aw-lote{flex:none;width:126px!important}.aw-x{color:var(--gray-400);cursor:pointer;background:0 0;border:none;border-radius:6px;flex:none;padding:2px 8px;font-size:1rem}.aw-x:hover{color:#b91c1c;background:#fee2e2}.aw-check{align-items:center;flex-direction:row!important;gap:8px!important;font-size:.78rem!important}.aw-err{color:#b91c1c;background:#fee2e2;border-radius:8px;margin:.6rem 0 0;padding:.5rem .7rem;font-size:.75rem}.aw-acciones{justify-content:flex-end;gap:.5rem;margin-top:1rem;display:flex}.btn{background:var(--primary);color:var(--white);cursor:pointer;border:none;border-radius:8px;padding:.45rem .9rem;font-family:inherit;font-size:.8rem;font-weight:600}.btn:hover{filter:brightness(1.08)}.btn:disabled{opacity:.55;cursor:wait}.btn-ghost{color:var(--primary);border:1px solid var(--primary);background:0 0}.btn-primary{background:var(--primary)}.btn-success{background:#15803d}.btn-danger{background:#b91c1c}.btn-sm{padding:.28rem .65rem;font-size:.72rem}
</style>
