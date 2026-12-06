<template>
  <section v-if="esTurnoDeterminacion" class="det-card">
    <div class="det-bar">
      <div class="det-bar-titulos">
        <h2 class="det-title">Paso 2 · Determinación de artículos</h2>
        <p class="det-sub">
          El motor calcula los artículos a partir del empadronamiento. Revisa, ajusta
          cantidades y aprueba la determinación para habilitar la autorización.
        </p>
      </div>
      <span class="det-chip" :class="chipClase">{{ chipTexto }}</span>
    </div>

    <div v-if="cargando" class="det-loading">
      <div class="loading-spinner" style="width:14px;height:14px;border-width:2px"></div>
      <span>Cargando artículos del expediente…</span>
    </div>

    <template v-else>
      <p v-if="error" class="det-error">{{ error }}</p>

      <div class="det-toolbar">
        <button type="button" class="btn btn-secondary det-btn" :disabled="previewCargando || aplicando" @click="calcular">
          <span v-if="previewCargando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          {{ previewCargando ? 'Calculando…' : 'Calcular artículos' }}
        </button>
        <span v-if="previewActivo && !persistido" class="det-hint">Vista previa — aún no se guarda en la base.</span>
      </div>

      <!-- TABLA 1: detalle del cálculo (colapsable) -->
      <div v-if="calculados.length" class="det-tabla det-tabla--1">
        <button type="button" class="det-toggle" @click="verDetalle = !verDetalle">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" :style="{ transform: verDetalle ? 'rotate(90deg)' : 'none' }"><polyline points="9 18 15 12 9 6"/></svg>
          Detalle del cálculo ({{ calculados.length }} filas)
        </button>
        <div v-show="verDetalle" class="det-scroll">
          <table class="det-table">
            <thead>
              <tr>
                <th>Kit</th>
                <th>Artículo</th>
                <th class="num">Base/día</th>
                <th class="num">Días</th>
                <th class="num">Pob.</th>
                <th class="num">Cantidad</th>
                <th v-if="hayPesoCalc" class="num">Peso (kg)</th>
                <th v-if="hayVolumenCalc" class="num">Volumen (m³)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(c, i) in calculados" :key="`${c.idRegla}-${c.idDetalleRegla}-${i}`">
                <td>
                  <span class="det-kit">{{ c.nombreRegla }}</span>
                  <span class="det-criterio">{{ c.criterioAplicacion }}</span>
                </td>
                <td>{{ c.articulo }}</td>
                <td class="num">{{ num(c.cantidadBaseDiaria) }}</td>
                <td class="num">{{ c.diasDuracion ?? 1 }}</td>
                <td class="num">{{ c.poblacion }}</td>
                <td class="num det-strong">{{ num(c.cantidad) }}</td>
                <td v-if="hayPesoCalc" class="num">{{ num(pesoDe(c)) }}</td>
                <td v-if="hayVolumenCalc" class="num">{{ num(volumenDe(c)) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TABLA 2: artículos a entregar -->
      <div class="det-tabla det-tabla--2">
        <div class="det-tabla-head">
          <h3>Artículos a entregar</h3>
          <span class="det-badge">{{ articulos.length }}</span>
          <span class="det-spacer"></span>
          <span v-if="diasAsistencia" class="det-meta">Días: <strong>{{ diasAsistencia }}</strong></span>
          <span v-if="hayPeso" class="det-meta">Peso: <strong>{{ num(totalPeso) }} kg</strong></span>
          <span v-if="hayVolumen" class="det-meta">Volumen: <strong>{{ num(totalVolumen) }} m³</strong></span>
        </div>
        <p v-if="!articulos.length" class="det-vacio">
          Todavía no hay artículos calculados. Pulsa «Calcular artículos» para generarlos.
        </p>
        <div v-else class="det-scroll">
          <table class="det-table det-table--edit">
            <thead>
              <tr>
                <th>Artículo</th>
                <th>Unidad</th>
                <th class="num">Cantidad</th>
                <th class="mid">Aprobado</th>
                <th>Observaciones</th>
                <th v-if="hayPeso" class="num">Peso (kg)</th>
                <th v-if="hayVolumen" class="num">Volumen (m³)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(a, i) in articulos" :key="a.idArticulo">
                <td>
                  {{ a.articulo }}
                  <span v-if="a.fuente === 'manual'" class="det-fuente">manual</span>
                </td>
                <td class="det-unidad">{{ a.unidad || '—' }}</td>
                <td class="num">
                  <input
                    v-model.number="articulos[i].cantidad"
                    type="number"
                    step="any"
                    min="0"
                    class="det-input"
                    :disabled="guardando[a.idArticulo]"
                    @change="guardarFila(i)"
                  />
                </td>
                <td class="mid">
                  <input
                    type="checkbox"
                    :checked="a.aprobado !== false"
                    :disabled="guardando[a.idArticulo]"
                    @change="toggleAprobado(i)"
                  />
                </td>
                <td>
                  <input
                    v-model.trim="articulos[i].observaciones"
                    type="text"
                    class="det-input det-input--txt"
                    placeholder="—"
                    :disabled="guardando[a.idArticulo]"
                    @change="guardarFila(i)"
                  />
                </td>
                <td v-if="hayPeso" class="num det-strong">{{ num(pesoDe(a)) }}</td>
                <td v-if="hayVolumen" class="num det-strong">{{ num(volumenDe(a)) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="det-acciones">
        <button type="button" class="btn btn-primary det-btn" :disabled="!articulos.length || aplicando || aprobando" @click="aplicar">
          <span v-if="aplicando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          {{ aplicando ? 'Aplicando…' : 'Aplicar cálculo' }}
        </button>
        <label class="det-check">
          <input type="checkbox" v-model="forzar" :disabled="aplicando" />
          Sobrescribir ajustes manuales
        </label>
        <span class="det-spacer"></span>
        <button type="button" class="btn btn-success det-btn" :disabled="aprobando || aplicando" @click="aprobarDeterminacion">
          <span v-if="aprobando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          {{ aprobando ? 'Aprobando…' : 'Aprobar determinación' }}
        </button>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
/* Pantalla 1 — Paso 2 «Determinación de artículos» del expediente de ayuda
 * humanitaria (AYUDA_HUMANITARIA_BACKEND.md §2.6/§5.4, v2.57.0).
 *
 * El panel solo se muestra cuando el nivel activo del motor es `determinacion`,
 * estado derivado de `GET /{id}/aprobacion` (no depende de un `mi_nivel`).
 * Flujo: Calcular (preview) → editar cantidad/observaciones (PUT manual) →
 * Aplicar (POST con forzar) → Aprobar determinación (PUT aprobación).
 */
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ayudaHumanitariaService } from '../../api/ayudaHumanitaria'
import type {
  CalculoArticulo,
  CalculoDetalle,
  CalculoPreview,
  ExpedienteArticulo,
  NivelAprobacionAyuda
} from '../../types/ayudaHumanitaria'

const props = defineProps<{ idSolicitud: number }>()
const emit = defineEmits<{ aprobado: [] }>()

const NIVELES: NivelAprobacionAyuda[] = [
  'evaluacion',
  'determinacion',
  'autorizacion',
  'almacen',
  'despacho',
  'entrega',
  'cierre'
]

const cargando = ref(true)
const error = ref('')

const articulos = ref<CalculoArticulo[]>([])
const calculados = ref<CalculoDetalle[]>([])
/** Días de asistencia del cálculo (parámetro global), si el backend lo envía. */
const diasAsistencia = ref<number | null>(null)
/** `true` cuando los `articulos` mostrados provienen de la base (persistidos). */
const persistido = ref(false)
/** `true` tras pulsar Calcular, mientras no se aplique (vista previa). */
const previewActivo = ref(false)
const esTurnoDeterminacion = ref(false)

/** Estados de cada nivel; `cadena` fija el orden real de la modalidad. */
let estados = {} as Record<NivelAprobacionAyuda, string>
let cadena: NivelAprobacionAyuda[] = NIVELES.slice()

const verDetalle = ref(false)
const forzar = ref(false)

const previewCargando = ref(false)
const aplicando = ref(false)
const aprobando = ref(false)
const guardando = reactive<Record<number, boolean>>({})

/** Coacciona un decimal del backend (string) a número; `null` si no es válido. */
function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Normaliza filas (preview o BD) para que las celdas editables tengan valores. */
function normalizar(rows: (CalculoArticulo | ExpedienteArticulo)[], desdeDb: boolean): CalculoArticulo[] {
  return (rows || []).map((a) => ({
    idArticulo: a.idArticulo,
    articulo: a.articulo,
    unidad: a.unidad ?? null,
    cantidad: Number(a.cantidad) || 0,
    idRegla: a.idRegla ?? null,
    detalles: a.detalles ?? null,
    fuente: a.fuente ?? (desdeDb ? 'motor' : undefined),
    aprobado: a.aprobado ?? true,
    observaciones: a.observaciones ?? '',
    pesoUnitarioKg: a.pesoUnitarioKg ?? null,
    pesoTotalKg: a.pesoTotalKg ?? null,
    volumenUnitarioM3: a.volumenUnitarioM3 ?? null,
    volumenTotalM3: a.volumenTotalM3 ?? null
  }))
}

/** Peso total de una fila: el del backend o derivado (cantidad × unitario). */
function pesoDe(fila: CalculoArticulo | CalculoDetalle): number | null {
  const directo = toNum(fila.pesoTotalKg)
  if (directo !== null) return directo
  const unitario = toNum(fila.pesoUnitarioKg)
  const q = toNum(fila.cantidad)
  return unitario !== null && q !== null ? unitario * q : null
}

/** Volumen total de una fila: usa el del backend o lo deriva (cantidad × unitario). */
function volumenDe(fila: CalculoArticulo | CalculoDetalle): number | null {
  const directo = toNum(fila.volumenTotalM3)
  if (directo !== null) return directo
  const u = toNum(fila.volumenUnitarioM3)
  const q = toNum(fila.cantidad)
  return u !== null && q !== null ? u * q : null
}

function num(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  const n = Number(v)
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('es-BO', { maximumFractionDigits: 3 })
}

function mensajeError(e: any, fallback = 'No se pudo ejecutar el cálculo.'): string {
  const detail = e?.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map((d: any) => d.msg || d.message || JSON.stringify(d)).join(' · ')
  }
  if (typeof detail === 'string') return detail
  return e?.message || fallback
}

/** Primer nivel de la cadena que aún no está aprobado; su turno manda. */
function resolverTurno(): boolean {
  for (const n of cadena) {
    /* El paso 4 (Evaluación) no se muestra en esta vista: se omite para que
       el turno pase directo al paso 2 (Determinación). */
    if (n === 'evaluacion') continue
    if (estados[n] !== 'aprobado') return n === 'determinacion'
  }
  return false
}

async function cargarTodo() {
  cargando.value = true
  error.value = ''
  calculados.value = []
  diasAsistencia.value = null
  previewActivo.value = false
  try {
    const [det, aprob] = await Promise.all([
      ayudaHumanitariaService.obtener(props.idSolicitud).catch(() => null),
      ayudaHumanitariaService.obtenerAprobacion(props.idSolicitud).catch(() => null)
    ])
    if (det) {
      articulos.value = normalizar(det.articulos ?? [], true)
      persistido.value = !!det.tieneMotor && (det.articulos?.length ?? 0) > 0
    }
    if (aprob) {
      cadena = aprob.cadena?.length ? aprob.cadena.slice() : NIVELES.slice()
      estados = Object.fromEntries(
        cadena.map((n) => [n, aprob.niveles[n]?.estado ?? 'pendiente'])
      ) as Record<NivelAprobacionAyuda, string>
      esTurnoDeterminacion.value = resolverTurno()
    } else {
      cadena = NIVELES.slice()
      estados = {} as Record<NivelAprobacionAyuda, string>
      esTurnoDeterminacion.value = false
    }
  } finally {
    cargando.value = false
  }
}

async function calcular() {
  previewCargando.value = true
  error.value = ''
  try {
    const r: CalculoPreview = await ayudaHumanitariaService.previewMotor(props.idSolicitud)
    calculados.value = r.calculados || []
    articulos.value = normalizar(r.articulos || [], false)
    diasAsistencia.value = r.diasAsistencia ?? null
    persistido.value = false
    previewActivo.value = true
    forzar.value = false
    if (calculados.value.length) verDetalle.value = true
  } catch (e: any) {
    error.value = mensajeError(e)
  } finally {
    previewCargando.value = false
  }
}

async function aplicar() {
  aplicando.value = true
  error.value = ''
  try {
    const r: CalculoPreview = await ayudaHumanitariaService.ejecutarMotor(props.idSolicitud, forzar.value)
    if (r.calculados?.length) calculados.value = r.calculados
    articulos.value = normalizar(r.articulos || [], true)
    diasAsistencia.value = r.diasAsistencia ?? null
    persistido.value = true
    previewActivo.value = false
    emit('aprobado')
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudo aplicar el cálculo.')
  } finally {
    aplicando.value = false
  }
}

/** Persiste un ajuste manual (cantidad, aprobado u observaciones) de una fila. */
async function guardarFila(i: number) {
  const a = articulos.value[i]
  if (!a) return
  if (!persistido.value) {
    error.value = 'Aplica el cálculo antes de ajustar manualmente los artículos.'
    return
  }
  guardando[a.idArticulo] = true
  error.value = ''
  try {
    const actualizado = await ayudaHumanitariaService.actualizarArticulo(
      props.idSolicitud,
      a.idArticulo,
      {
        cantidad: Number(a.cantidad) || 0,
        aprobado: a.aprobado !== false,
        observaciones: a.observaciones || null
      }
    )
    if (actualizado) {
      articulos.value[i] = { ...a, ...normalizar([actualizado], true)[0], idArticulo: a.idArticulo }
    }
  } catch (e: any) {
    if (e?.response?.status === 404) {
      error.value = 'El artículo aún no está persistido. Pulsa «Aplicar cálculo».'
    } else {
      error.value = mensajeError(e, 'No se pudo guardar el ajuste.')
    }
  } finally {
    guardando[a.idArticulo] = false
  }
}

function toggleAprobado(i: number) {
  const a = articulos.value[i]
  if (!a) return
  a.aprobado = a.aprobado === false
  guardarFila(i)
}

async function aprobarDeterminacion() {
  aprobando.value = true
  error.value = ''
  try {
    await ayudaHumanitariaService.aprobarNivel(props.idSolicitud, 'determinacion', { aprobado: true })
    emit('aprobado')
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudo aprobar la determinación.')
  } finally {
    aprobando.value = false
  }
}

const chipTexto = computed(() => {
  if (!persistido.value && !previewActivo.value) return 'Sin calcular'
  if (!persistido.value) return 'Vista previa'
  const manual = articulos.value.filter((a) => a.fuente === 'manual').length
  return manual ? `${articulos.value.length} · ${manual} manual` : `${articulos.value.length} artículos`
})

const chipClase = computed(() => {
  if (!persistido.value && !previewActivo.value) return ''
  if (!persistido.value) return 'mid'
  return 'ok'
})

/* Totales de peso/volumen de los artículos a entregar. */
const totalPeso = computed(() => articulos.value.reduce((s, a) => s + (pesoDe(a) ?? 0), 0))
const totalVolumen = computed(() => articulos.value.reduce((s, a) => s + (volumenDe(a) ?? 0), 0))
const hayPeso = computed(() => articulos.value.some((a) => pesoDe(a) !== null))
const hayVolumen = computed(() => articulos.value.some((a) => volumenDe(a) !== null))
const hayPesoCalc = computed(() => calculados.value.some((c) => pesoDe(c) !== null))
const hayVolumenCalc = computed(() => calculados.value.some((c) => volumenDe(c) !== null))

onMounted(cargarTodo)
watch(() => props.idSolicitud, cargarTodo)
</script>

<style scoped>
.det-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 16px 20px;
}
.det-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.det-title { margin: 0; font-size: 16px; font-weight: 800; color: var(--gray-800); }
.det-sub { margin: 3px 0 0; font-size: 12.5px; color: var(--gray-500); max-width: 640px; }
.det-chip {
  flex-shrink: 0;
  font-size: 11.5px;
  font-weight: 800;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--gray-100);
  color: var(--gray-600);
  white-space: nowrap;
}
.det-chip.mid { background: var(--warning-light); color: var(--warning); }
.det-chip.ok { background: var(--success-light); color: var(--success); }

.det-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--gray-500);
  padding: 14px 0 6px;
}
.det-error {
  margin: 12px 0 0;
  padding: 8px 12px;
  border-radius: var(--radius-md);
  background: var(--danger-light);
  color: var(--danger);
  font-size: 12.5px;
  font-weight: 600;
}

.det-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 14px 0 4px;
  flex-wrap: wrap;
}
.det-btn { font-size: 12.5px; font-weight: 700; }
.det-hint { font-size: 11.5px; color: var(--warning); font-weight: 600; }
.det-meta { font-size: 11.5px; color: var(--gray-500); white-space: nowrap; }
.det-meta strong { color: var(--gray-800); }

.det-tabla { margin-top: 14px; }
.det-tabla-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}
.det-tabla-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-800); }
.det-badge {
  font-size: 11px;
  font-weight: 800;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--primary-100);
  color: var(--primary-light);
}
.det-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  color: var(--gray-600);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  padding: 4px 0;
}
.det-toggle svg { transition: transform 0.15s; }

.det-scroll {
  overflow-x: auto;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
}
.det-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}
.det-table th {
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--gray-500);
  background: var(--gray-50);
  padding: 8px 10px;
  white-space: nowrap;
  border-bottom: 1px solid var(--gray-200);
}
.det-table td {
  padding: 7px 10px;
  border-bottom: 1px solid var(--gray-100);
  color: var(--gray-700);
  vertical-align: middle;
}
.det-table tr:last-child td { border-bottom: none; }
.det-table .num { text-align: right; font-variant-numeric: tabular-nums; }
.det-table .mid { text-align: center; }
.det-strong { font-weight: 700; color: var(--gray-900); }
.det-kit { display: block; font-weight: 600; color: var(--gray-800); }
.det-criterio { font-size: 10px; color: var(--gray-400); text-transform: uppercase; letter-spacing: 0.03em; }
.det-unidad { color: var(--gray-500); font-size: 11.5px; }
.det-fuente {
  margin-left: 6px;
  font-size: 9.5px;
  font-weight: 800;
  text-transform: uppercase;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--warning-light);
  color: var(--warning);
}

.det-input {
  width: 96px;
  padding: 5px 8px;
  border: 1.5px solid var(--gray-200);
  border-radius: 7px;
  font-size: 12.5px;
  color: var(--gray-800);
  background: var(--white);
}
.det-input:focus {
  outline: none;
  border-color: var(--primary-light);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}
.det-input--txt { width: 100%; min-width: 160px; }
.det-vacio {
  font-size: 12.5px;
  color: var(--gray-500);
  padding: 12px 14px;
  border: 1px dashed var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--gray-50);
}

.det-acciones {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px dashed var(--gray-200);
  flex-wrap: wrap;
}
.det-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--gray-600);
  cursor: pointer;
}
.det-spacer { flex: 1 1 auto; }
</style>
