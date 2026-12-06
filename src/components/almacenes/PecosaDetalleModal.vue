<template>
  <div class="pd-overlay" @click.self="emit('cerrar')">
    <div class="pd-modal">
      <header class="pd-head">
        <div>
          <h3>
            Orden {{ f(pecosa, 'nroOrden', 'numeroOrden') || '#' + idEntrega }}
            <span class="pd-badge" :class="chipClase">{{ chipTexto }}</span>
          </h3>
          <p class="pd-meta">
            {{ f(pecosa, 'tipo') || 'SALIDA' }} · sale {{ f(pecosa, 'fechaSalida', 'fecha_salida') || '—' }}
            · recibe: {{ f(pecosa, 'nombreQuienRecibe', 'nombre_quien_recibe') || '—' }}
            <template v-if="despachada"> · {{ f(pecosa, 'transporte') || '—' }} {{ f(pecosa, 'placa') ? '(' + f(pecosa, 'placa') + ')' : '' }}</template>
          </p>
        </div>
        <button type="button" class="pd-x" @click="emit('cerrar')">×</button>
      </header>

      <div v-if="cargando" class="pd-cargando">Cargando la orden…</div>

      <template v-else>
        <!-- Progreso de reparto -->
        <div class="pd-prog">
          <div class="pd-prog-head">
            <span>Reparto a familias</span>
            <b>{{ entregadas }} registrada(s)<template v-if="pendienteNum != null"> · {{ pendienteNum }} pendiente(s)</template></b>
          </div>
          <div class="pd-bar"><div class="pd-bar-fill" :style="{ width: progreso + '%' }"></div></div>
          <p v-if="!despachada" class="pd-aviso">
            La orden aún no se despachó: no se pueden registrar entregas y el stock no se ha descontado.
          </p>
        </div>

        <!-- Línea de tiempo del flujo -->
        <div class="pd-timeline">
          <div class="pd-step is-done"><span class="pd-dot"></span><span>Orden creada</span></div>
          <div class="pd-step" :class="despachada || cerrada ? 'is-done' : 'is-todo'"><span class="pd-dot"></span><span>Despachada</span></div>
          <div class="pd-step" :class="entregadas > 0 ? 'is-done' : 'is-todo'"><span class="pd-dot"></span><span>Entregas ({{ entregadas }})</span></div>
          <div class="pd-step" :class="cerrada ? 'is-done' : 'is-todo'"><span class="pd-dot"></span><span>Cerrada</span></div>
        </div>

        <!-- Artículos -->
        <div v-if="articulos.length" class="pd-bloque">
          <h4>Artículos de la orden</h4>
          <table class="pd-tabla">
            <thead><tr><th>Artículo</th><th class="num">Solicitado</th><th class="num">Entregado</th></tr></thead>
            <tbody>
              <tr v-for="(dd, i) in articulos" :key="i">
                <td>{{ f(dd, 'nombreArticulo', 'articulo') || ('#' + f(dd, 'idArticulo', 'id_articulo')) }}</td>
                <td class="num">{{ f(dd, 'cantidad') ?? '—' }}</td>
                <td class="num">
                  {{ f(dd, 'cantidadEntregadaAcumulada', 'cantidad_entregada_acumulada') ?? '—' }}
                  <div v-if="progPct(dd) != null" class="pd-miniprog"><div class="pd-miniprog-fill" :class="progPct(dd)! >= 100 ? 'is-ok' : 'is-mid'" :style="{ width: progPct(dd) + '%' }"></div></div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Entregas -->
        <div class="pd-bloque">
          <h4>Entregas registradas</h4>
          <table v-if="entregas.length" class="pd-tabla">
            <thead><tr><th>Jefe de familia</th><th>CI</th><th>Estado</th><th>Fecha / hora</th><th>Foto</th></tr></thead>
            <tbody>
              <tr v-for="(en, i) in entregas" :key="i">
                <td>{{ f(en, 'nombreJefeFamilia', 'nombre_jefe_familia') || '—' }}</td>
                <td>{{ f(en, 'ciJefeFamilia', 'ci_jefe_familia') || '—' }}</td>
                <td><span class="pd-badge" :class="esEntregado(en) ? 'pd-badge--ok' : 'pd-badge--neutral'">{{ f(en, 'estado') || '—' }}</span></td>
                <td>{{ f(en, 'fechaHoraEntrega', 'fecha_hora_entrega') || '—' }}</td>
                <td>{{ f(en, 'tieneEvidencia', 'tiene_evidencia') ? '📷' : '—' }}</td>
              </tr>
            </tbody>
          </table>
          <div v-else class="pd-vacio">Aún no hay entregas registradas para esta orden.</div>
        </div>

        <!-- Form de entrega embebido (componente existente con la orden preseleccionada) -->
        <div v-if="mostrarEntrega && puedeGestionar" class="pd-entrega">
          <EntregasEvidencias :id-entrega="idEntrega" @cambio="refrescar()" />
        </div>
      </template>

      <footer class="pd-acciones">
        <button v-if="puedeGestionar && despachada && !cerrada" type="button" class="btn btn-primary btn-sm" @click="mostrarEntrega = !mostrarEntrega">
          {{ mostrarEntrega ? 'Ocultar formulario de entrega' : '+ Registrar entrega a familia' }}
        </button>
        <button v-if="puedeGestionar" type="button" class="btn btn-sm btn-ghost" :disabled="firmando" @click="firmarActa('descargo')">Acta de descargo</button>
        <button v-if="puedeGestionar" type="button" class="btn btn-sm btn-ghost" :disabled="firmando" @click="firmarActa('municipio')">Acta al municipio</button>
        <button v-if="puedeGestionar && !cerrada" type="button" class="btn btn-sm btn-danger" @click="cerrarOrden()">Cerrar orden</button>
        <button type="button" class="btn btn-sm" @click="emit('cerrar')">Cerrar ventana</button>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { almacenesService } from '../../api/almacenes'
import EntregasEvidencias from './EntregasEvidencias.vue'
import { f, detalleError } from '../../utils/almUtils'
import { almacenesPuedeGestionar } from '../../utils/almacenesPermisos'

const props = defineProps<{ idAlmacen: number; pecosa: any }>()
const emit = defineEmits<{ (e: 'cerrar'): void; (e: 'cambio'): void }>()

const cargando = ref(true)
const firmando = ref(false)
const mostrarEntrega = ref(false)
const entregas = ref<any[]>([])
const pendienteNum = ref<number | null>(null)
const puedeGestionar = computed(() => almacenesPuedeGestionar())

const idEntrega = computed(() => Number(f(props.pecosa, 'idEntrega', 'id') ?? 0))
const cerrada = computed(() => String(f(props.pecosa, 'estado') || '').toUpperCase() === 'CERRADA')
const despachada = computed(() => f(props.pecosa, 'estadoDespacho', 'estado_despacho') === 'DESPACHADA')
const entregadas = computed(() => entregas.value.length)
const articulos = computed<any[]>(() => f(props.pecosa, 'detalle') || [])
const progreso = computed(() => {
  const pend = pendienteNum.value ?? 0
  const total = entregadas.value + pend
  return total > 0 ? Math.round((entregadas.value / total) * 100) : despachada.value ? 0 : 0
})
const chipTexto = computed(() => cerrada.value ? 'CERRADA' : despachada.value ? 'EN REPARTO' : 'POR DESPACHAR')
const chipClase = computed(() => cerrada.value ? 'pd-badge--neutral' : despachada.value ? 'pd-badge--info' : 'pd-badge--warn')

function esEntregado(en: any) { return String(f(en, 'estado') || '').toUpperCase().includes('ENTREGADO') }

/** % de entrega acumulada de un artículo de la orden (para el mini-progreso). */
function progPct(dd: any): number | null {
  const s = Number(f(dd, 'cantidad')) || 0
  if (!s) return null
  const e = Number(f(dd, 'cantidadEntregadaAcumulada', 'cantidad_entregada_acumulada') ?? 0) || 0
  return Math.max(0, Math.min(100, Math.round((e / s) * 100)))
}

/** Tras registrar entrega/evidencia: recargar listas locales y avisar al padre. */
async function refrescar() {
  await cargar()
  emit('cambio')
}

async function cargar() {
  cargando.value = true
  try {
    // Enriquecer la orden con su detalle completo (el listado puede venir parcial)
    const full = await almacenesService.detallePecosa(idEntrega.value).catch(() => null)
    if (full && typeof full === 'object' && !Array.isArray(full)) {
      Object.assign(props.pecosa, { ...full })
    }
    const [ents, pend] = await Promise.all([
      almacenesService.listarEntregasBeneficiario(idEntrega.value, { todos: true }).catch(() => []),
      props.idAlmacen
        ? almacenesService.pendienteEntregar(props.idAlmacen, idEntrega.value).catch(() => null)
        : Promise.resolve(null)
    ])
    entregas.value = Array.isArray(ents) ? ents : []
    pendienteNum.value = numPendiente(pend)
  } finally {
    cargando.value = false
  }
}

/** El endpoint pendiente-entregar no está tipado: extraer un número defensivo. */
function numPendiente(x: any): number | null {
  if (x == null) return null
  if (typeof x === 'number') return x
  if (Array.isArray(x)) return x.length
  const n = f(x, 'cantidad', 'total', 'pendiente', 'faltante', 'familias_pendientes', 'pendiente')
  if (n != null && Number.isFinite(Number(n))) return Number(n)
  if (Array.isArray(x.familias)) return x.familias.length
  return null
}

async function firmarActa(kind: 'descargo' | 'municipio') {
  if (!puedeGestionar.value) return
  const quien = window.prompt(kind === 'descargo'
    ? '¿Quién firma el acta de descargo (nombre)?'
    : '¿Quién recibe por el municipio (nombre)?')
  if (!quien || !quien.trim()) return
  const cargo = window.prompt('Cargo de quien firma:') || ''
  firmando.value = true
  try {
    const payload: Record<string, any> = { nombreRecibe: quien.trim(), cargoRecibe: cargo.trim() || undefined }
    if (kind === 'descargo') await almacenesService.actaDescargo(idEntrega.value, payload)
    else await almacenesService.actaMunicipio(idEntrega.value, payload)
    emit('cambio')
  } catch (e: any) {
    window.alert(detalleError(e, 'No se pudo registrar el acta.'))
  } finally {
    firmando.value = false
  }
}

async function cerrarOrden() {
  if (!puedeGestionar.value) return
  if (!window.confirm('¿Cerrar la orden? No se podrán registrar más entregas.')) return
  try {
    await almacenesService.cerrarPecosa(props.idAlmacen, idEntrega.value)
    emit('cambio')
    emit('cerrar')
  } catch (e: any) {
    window.alert(detalleError(e, 'No se pudo cerrar la orden.'))
  }
}

onMounted(cargar)
</script>

<style scoped>
.pd-overlay { position: fixed; inset: 0; background: rgba(9, 13, 20, 0.6); z-index: 340; display: flex; align-items: flex-start; justify-content: center; padding: 2.5rem 1rem; overflow: auto; animation: pd-fade 0.15s ease-out; }
.pd-modal { background: var(--white, #fff); border-radius: 14px; padding: 1.3rem 1.5rem; width: 100%; max-width: 1100px; box-shadow: 0 18px 60px rgba(0, 0, 0, 0.3); animation: pd-rise 0.18s ease-out; }
@keyframes pd-fade { from { opacity: 0; } }
@keyframes pd-rise { from { opacity: 0; transform: translateY(12px) scale(0.98); } }
.pd-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.pd-head h3 { margin: 0; font-size: 1rem; color: var(--gray-900, #0f172a); display: flex; align-items: center; gap: 8px; }
.pd-meta { font-size: 0.74rem; color: var(--gray-500, #64748b); margin: 0.3rem 0 0; }
.pd-x { border: none; background: transparent; font-size: 1.3rem; color: var(--gray-400, #94a3b8); cursor: pointer; padding: 0 8px; }
.pd-cargando { padding: 1.5rem; text-align: center; color: var(--gray-400); }

.pd-prog { margin: 1rem 0 0.4rem; }
.pd-timeline { display: flex; align-items: center; gap: 0; margin: 0.9rem 0 0.2rem; flex-wrap: wrap; }
.pd-step { display: flex; align-items: center; gap: 6px; font-size: 0.72rem; color: var(--gray-400, #94a3b8); font-weight: 600; white-space: nowrap; }
.pd-step + .pd-step::before { content: ''; width: 26px; height: 2px; background: var(--gray-200, #e2e8f0); margin: 0 8px; border-radius: 2px; }
.pd-step.is-done { color: #15803D; }
.pd-step.is-done + .pd-step.is-done::before { background: #86EFAC; }
.pd-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--gray-300, #cbd5e1); flex-shrink: 0; }
.pd-step.is-done .pd-dot { background: #15803D; box-shadow: 0 0 0 3px rgba(21, 128, 61, 0.15); }
.pd-miniprog { height: 4px; background: var(--gray-100, #f1f5f9); border-radius: 999px; overflow: hidden; margin-top: 3px; min-width: 54px; }
.pd-miniprog-fill { height: 100%; border-radius: 999px; }
.pd-miniprog-fill.is-ok { background: #15803D; }
.pd-miniprog-fill.is-mid { background: #D97706; }
.pd-prog-head { display: flex; justify-content: space-between; font-size: 0.78rem; color: var(--gray-600, #475569); margin-bottom: 4px; }
.pd-bar { height: 8px; background: var(--gray-100, #f1f5f9); border-radius: 999px; overflow: hidden; }
.pd-bar-fill { height: 100%; background: linear-gradient(90deg, #2563EB, #15803D); border-radius: 999px; transition: width 0.3s; }
.pd-aviso { font-size: 0.74rem; color: #92400E; background: #FEF3C7; border-radius: 8px; padding: 0.5rem 0.7rem; margin: 0.6rem 0 0; }

.pd-bloque { margin-top: 1rem; }
.pd-bloque h4 { margin: 0 0 0.4rem; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--gray-500, #64748b); }
.pd-tabla { width: 100%; border-collapse: collapse; font-size: 0.78rem; }
.pd-tabla th { text-align: left; padding: 0.45rem 0.6rem; border-bottom: 2px solid var(--gray-100, #f1f5f9); color: var(--gray-500, #64748b); font-size: 0.66rem; text-transform: uppercase; }
.pd-tabla td { padding: 0.45rem 0.6rem; border-bottom: 1px solid var(--gray-100, #f1f5f9); color: var(--gray-800, #1e293b); }
.pd-tabla .num { text-align: right; font-variant-numeric: tabular-nums; }
.pd-vacio { font-size: 0.75rem; color: var(--gray-400, #94a3b8); padding: 0.5rem 0; }

.pd-entrega { margin-top: 1rem; border: 1px dashed var(--gray-200, #e2e8f0); border-radius: 10px; padding: 0.4rem; background: #fafcff; }

.pd-badge { font-size: 0.6rem; font-weight: 700; letter-spacing: 0.04em; border-radius: 999px; padding: 2px 9px; text-transform: uppercase; }
.pd-badge--ok { background: #DCFCE7; color: #15803D; }
.pd-badge--warn { background: #FEF3C7; color: #92400E; }
.pd-badge--info { background: #DBEAFE; color: #1D4ED8; }
.pd-badge--neutral { background: var(--gray-100, #f1f5f9); color: var(--gray-500, #64748b); }

.pd-acciones { display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: flex-end; margin-top: 1.2rem; padding-top: 0.9rem; border-top: 1px solid var(--gray-100, #f1f5f9); }
.btn { padding: 0.42rem 0.85rem; border: none; background: var(--primary, #1A365D); color: #fff; border-radius: 8px; cursor: pointer; font-size: 0.78rem; font-weight: 600; font-family: inherit; }
.btn:disabled { opacity: 0.55; cursor: wait; }
.btn-ghost { background: transparent; color: var(--primary, #1A365D); border: 1px solid var(--primary, #1A365D); }
.btn-primary { background: var(--primary, #1A365D); }
.btn-danger { background: #B91C1C; }
.btn-sm { padding: 0.3rem 0.65rem; font-size: 0.72rem; }
</style>
