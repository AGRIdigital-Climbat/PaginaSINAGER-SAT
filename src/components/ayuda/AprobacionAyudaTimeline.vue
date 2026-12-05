<template>
  <section class="aah-card">
    <div class="aah-bar">
      <div class="aah-bar-titulos">
        <h2 class="aah-title">Flujo de aprobación de la solicitud</h2>
        <p class="aah-sub">
          Motor secuencial de 7 niveles: cada paso debe aprobarse en orden; el nivel
          anterior puede devolverse con observación para corrección.
        </p>
      </div>
      <span class="aah-chip" :class="chipClase">{{ chipTexto }}</span>
    </div>

    <div v-if="cargando && !hayDatos" class="aah-loading">
      <div class="loading-spinner" style="width:14px;height:14px;border-width:2px"></div>
      <span>Cargando flujo de aprobación…</span>
    </div>

    <div v-else-if="!hayDatos" class="aah-vacio">
      Esta solicitud todavía no tiene motor de aprobación iniciado.
    </div>

    <template v-else>
      <!-- ═══════ LINEUP DE 7 NIVELES ═══════ -->
      <ol class="aah-lineup">
        <li
          v-for="(paso, i) in pasos"
          :key="paso.key"
          class="aah-step"
          :class="stepClass(paso.key)"
          :style="{ '--step-accent': colorPasoAyuda(paso.key) } as any"
        >
          <span
            v-if="i > 0"
            class="aah-connector"
            :class="connectorClass(pasos[i - 1].key)"
            :style="{ '--connector-accent': colorPasoAyuda(pasos[i - 1].key) } as any"
            aria-hidden="true"
          ></span>

          <span class="aah-node" :title="estadoLabel(paso.key)">
            <svg v-if="estadoNivel(paso.key) === 'aprobado'" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <svg v-else-if="estadoDe(paso.key) === 'correccion'" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span v-else-if="estadoDe(paso.key) === 'turno'" class="aah-pulse"></span>
            <span v-else class="aah-dot"></span>
          </span>

          <span class="aah-nombre">{{ paso.label }}</span>
          <span class="aah-estado">{{ estadoLabel(paso.key) }}</span>
          <span v-if="quien(paso.key)" class="aah-quien" :class="estadoDe(paso.key) === 'correccion' ? 'is-obs' : 'is-ok'">
            {{ quien(paso.key) }}
          </span>
        </li>
      </ol>

      <!-- ═══════ MOTIVO DE OBSERVACIÓN ═══════ -->
      <div v-if="motivoObservado" class="aah-motivo">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px">
          <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span><b>Observación:</b> {{ motivoObservado }}</span>
      </div>

      <!-- ═══════ MOTOR SIN INICIAR (Regla 0) ═══════ -->
      <div v-if="hayDatos && !motorIniciado" class="aah-actions">
        <span class="aah-actions-label">Flujo de aprobación sin iniciar.</span>
        <button
          v-if="puedeIniciar"
          type="button"
          class="btn btn-success aah-btn"
          :disabled="enviando"
          @click="iniciar"
        >
          <span v-if="enviando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          Iniciar flujo de aprobación
        </button>
        <span v-else class="aah-actions-nota">{{ notaNoIniciado }}</span>
      </div>

      <!-- ═══════ ACCIONES ═══════ -->
      <div v-else-if="pasoActivo && !flujoCompleto" class="aah-actions">
        <span class="aah-actions-label">
          Turno de <b>{{ labelDe(pasoActivo) }}</b>:
        </span>
        <template v-if="puedeGestionar">
          <button
            type="button"
            class="btn btn-success aah-btn"
            :disabled="enviando"
            @click="pedirConfirmacion(pasoActivo, true)"
          >
            <span v-if="enviando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
            Aprobar
          </button>
          <button
            type="button"
            class="btn btn-danger aah-btn"
            :disabled="enviando"
            @click="pedirConfirmacion(pasoActivo, false)"
          >
            Devolver
          </button>
          <span v-if="accionExterna" class="aah-actions-nota">
            Este paso tambi&eacute;n se gestiona en su panel espec&iacute;fico m&aacute;s abajo.
          </span>
        </template>
        <span v-else class="aah-actions-nota">
          Solo el rol responsable ({{ rolesResponsables }}) puede aprobar o devolver este paso.
        </span>
      </div>

      <div v-else-if="flujoCompleto" class="aah-completo">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
        Flujo de aprobación completado.
      </div>

      <p v-if="error" class="aah-error">{{ error }}</p>
    </template>

    <!-- ═══════ MODAL DE CONFIRMACIÓN ═══════ -->
    <div v-if="confirmacion" class="modal-overlay aah-modal-overlay" @click.self="cerrarConfirmacion">
      <div class="confirm-modal aah-modal">
        <div class="confirm-icon" :class="confirmacion.aprobado ? 'ok' : 'bad'">
          <svg v-if="confirmacion.aprobado" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
        </div>
        <h3 class="confirm-title">
          {{ confirmacion.aprobado ? '¿Aprobar' : '¿Devolver' }} {{ labelDe(confirmacion.paso) }}?
        </h3>
        <p class="confirm-text">
          Solicitud <strong>#{{ idSolicitud }}</strong>.
          <template v-if="confirmacion.aprobado">El nivel se marcará como aprobado.</template>
          <template v-else>Se devolverá al nivel anterior para corrección.</template>
        </p>

        <div v-if="!confirmacion.aprobado" class="aah-confirm-field">
          <label class="aah-confirm-label" for="aah-observacion">Motivo de la devolución <span class="req">*</span></label>
          <textarea
            id="aah-observacion"
            v-model="observacionInput"
            class="form-input aah-textarea"
            rows="3"
            placeholder="Describe qué debe corregir (mínimo 10 caracteres)…"
            :disabled="enviando"
          ></textarea>
          <p v-if="observacionError" class="aah-obs-error">{{ observacionError }}</p>
        </div>

        <div class="confirm-actions">
          <button type="button" class="btn btn-secondary" :disabled="enviando" @click="cerrarConfirmacion">Cancelar</button>
          <button
            type="button"
            class="btn"
            :class="confirmacion.aprobado ? 'btn-success' : 'btn-danger'"
            :disabled="enviando"
            @click="confirmar"
          >
            <span v-if="enviando" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            {{ enviando ? '…' : (confirmacion.aprobado ? 'Aprobar' : 'Devolver') }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ayudaHumanitariaService, NIVELES_AYUDA } from '../../api/ayudaHumanitaria'
import { solicitudesService } from '../../api/solicitudes'
import { useAuthStore } from '../../stores/auth'
import { colorPasoAyuda, puedeGestionarNivelAyuda, rolesNivelAyudaLabel } from '../../utils/ayudaHumanitaria'
import { puedeGestionarSolicitudes } from '../../utils/solicitudes'
import type {
  AprobacionAyuda,
  AprobacionNivelAyuda,
  EstadoNivelAyuda,
  NivelAprobacionAyuda
} from '../../types/ayudaHumanitaria'

const props = defineProps<{
  idSolicitud: number
  /** Niveles cuyas acciones se gestionan en otro panel (p. ej. determinación). */
  accionesExternas?: NivelAprobacionAyuda[]
}>()

const emit = defineEmits<{ (e: 'actualizado'): void }>()

const auth = useAuthStore()

interface PasoDef {
  key: NivelAprobacionAyuda
  label: string
}

const pasos: PasoDef[] = [
  { key: 'evaluacion', label: 'Evaluación' },
  { key: 'determinacion', label: 'Determinación' },
  { key: 'autorizacion', label: 'Autorización' },
  { key: 'almacen', label: 'Almacén' },
  { key: 'despacho', label: 'Despacho' },
  { key: 'entrega', label: 'Entrega' },
  { key: 'cierre', label: 'Cierre' }
]

const orden: NivelAprobacionAyuda[] = pasos.map((p) => p.key)

const NIVEL_LABEL: Record<string, string> = {
  EN_APROBACION: 'En aprobación',
  APROBADA: 'Aprobada',
  AUTORIZADA: 'Autorizada',
  EN_PREPARACION: 'En preparación',
  PREPARADA: 'Preparada',
  DESPACHADA: 'Despachada',
  ENTREGADA: 'Entregada',
  CERRADA: 'Cerrada',
  OBSERVADA: 'Observada',
  RECHAZADA: 'Rechazada'
}

function nivelVacio(nivel: NivelAprobacionAyuda): AprobacionNivelAyuda {
  return { nivel, estado: 'pendiente', observacion: null, por: null, fecha: null }
}

const aprob = ref<AprobacionAyuda>({
  idSolicitud: null,
  idModalidad: null,
  cadena: NIVELES_AYUDA.slice(),
  estadoGlobal: null,
  niveles: NIVELES_AYUDA.reduce(
    (acc, n) => ({ ...acc, [n]: nivelVacio(n) }),
    {} as Record<NivelAprobacionAyuda, AprobacionNivelAyuda>
  )
} as AprobacionAyuda)

const cargando = ref(true)
const enviando = ref(false)
const error = ref('')
const confirmacion = ref<{ paso: NivelAprobacionAyuda; aprobado: boolean } | null>(null)
const observacionInput = ref('')
const observacionError = ref('')

const hayDatos = computed(() => aprob.value.idSolicitud != null || !!aprob.value.estadoGlobal)

function estadoNivel(key: NivelAprobacionAyuda): EstadoNivelAyuda {
  return aprob.value.niveles[key]?.estado ?? 'pendiente'
}

/** Etapas posteriores al arranque del motor (Regla 0). */
const ETAPAS_CON_MOTOR = new Set([
  'EN_APROBACION',
  'APROBADA',
  'AUTORIZADA',
  'EN_PREPARACION',
  'PREPARADA',
  'DESPACHADA',
  'ENTREGADA',
  'CERRADA',
  'OBSERVADA',
  'RECHAZADA'
])

/**
 * El motor está iniciado cuando el backend ya lo arrancó (`estado_global`
 * presente), algún nivel tiene estado real, o la etapa es posterior al arranque.
 * Antes de `POST /{id}/iniciar` la máquina vuelve vacía y **no** se debe aprobar.
 */
const motorIniciado = computed(() => {
  if (!hayDatos.value) return false
  if (aprob.value.estadoGlobal) return true
  if (orden.some((k) => estadoNivel(k) !== 'pendiente')) return true
  return ETAPAS_CON_MOTOR.has(String(aprob.value.etapa ?? '').toUpperCase())
})

const primerNivel = computed<NivelAprobacionAyuda>(() => aprob.value.cadena[0] ?? orden[0])

/** Puede arrancar el motor el rol municipal que envía (6/7/8) o el del primer nivel.
 *  Prerrequisito real: ENVIADA + checklist de instancia 1 (backend valida). */
const puedeIniciar = computed(
  () =>
    hayDatos.value &&
    !motorIniciado.value &&
    String(aprob.value.etapa ?? '').toUpperCase() === 'ENVIADA' &&
    (puedeGestionarSolicitudes(auth.idRol) || puedeGestionarNivelAyuda(auth.idRol, primerNivel.value))
)

const notaNoIniciado = computed(() => {
  const etapa = String(aprob.value.etapa ?? '').toUpperCase()
  if (etapa && etapa !== 'ENVIADA') {
    return `El flujo de aprobación se inicia cuando la solicitud está en ENVIADA (etapa actual: ${etapa}).`
  }
  return `Solo el municipio (6/7/8) o el rol responsable (${rolesNivelAyudaLabel(primerNivel.value)}) puede iniciar el flujo.`
})

type TipoPaso = 'aprobado' | 'turno' | 'correccion' | 'espera' | 'bloqueado'

const observadoKey = computed<NivelAprobacionAyuda | null>(
  () => orden.find((k) => estadoNivel(k) === 'observado') ?? null
)
const flujoCompleto = computed(
  () => hayDatos.value && orden.every((k) => estadoNivel(k) === 'aprobado')
)
const esCorreccion = computed(() => observadoKey.value != null)

const pasoActivo = computed<NivelAprobacionAyuda | null>(() => {
  if (!hayDatos.value || !motorIniciado.value || flujoCompleto.value) return null
  if (observadoKey.value) return observadoKey.value
  return orden.find((k) => estadoNivel(k) === 'pendiente') ?? null
})

/** `true` cuando el paso activo lo resuelve otro panel (acciones externas). */
const accionExterna = computed(
  () => !!pasoActivo.value && (props.accionesExternas ?? []).includes(pasoActivo.value)
)

/** Solo el rol responsable del nivel activo puede aprobar o devolver. */
const puedeGestionar = computed(() =>
  puedeGestionarNivelAyuda(auth.idRol, pasoActivo.value)
)
const rolesResponsables = computed(() => rolesNivelAyudaLabel(pasoActivo.value))

function estadoDe(key: NivelAprobacionAyuda): TipoPaso {
  const e = estadoNivel(key)
  if (e === 'aprobado') return 'aprobado'
  if (e === 'observado') return 'correccion'
  if (pasoActivo.value === key) return esCorreccion.value ? 'correccion' : 'turno'
  if (e === 'espera_correccion') return 'espera'
  return 'bloqueado'
}

function estadoLabel(key: NivelAprobacionAyuda): string {
  switch (estadoDe(key)) {
    case 'aprobado': return 'Aprobado'
    case 'correccion': return estadoNivel(key) === 'observado' ? 'Observado' : 'Corregir'
    case 'turno': return 'En espera'
    case 'espera': return 'Espera corrección'
    default: return 'Pendiente'
  }
}

function stepClass(key: NivelAprobacionAyuda): Record<string, boolean> {
  const e = estadoDe(key)
  return {
    'is-aprobado': e === 'aprobado',
    'is-turno': e === 'turno',
    'is-correccion': e === 'correccion',
    'is-bloqueado': e === 'bloqueado'
  }
}

function connectorClass(prev: NivelAprobacionAyuda): string {
  const e = estadoDe(prev)
  if (e === 'aprobado') return 'is-done'
  if (e === 'turno' || e === 'correccion') return 'is-current'
  return ''
}

function labelDe(key: NivelAprobacionAyuda): string {
  return pasos.find((p) => p.key === key)?.label || key
}

const aprobadosCount = computed(
  () => orden.filter((k) => estadoNivel(k) === 'aprobado').length
)

function fmtFecha(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${dd}/${mm} ${hh}:${mi}`
}

function quien(key: NivelAprobacionAyuda): string {
  const n = aprob.value.niveles[key]
  if (!n || n.estado === 'pendiente' || n.estado === 'espera_correccion') return ''
  const f = fmtFecha(n.fecha)
  const u = n.por != null ? `Usuario #${n.por}` : ''
  if (u && f) return `${u} · ${f}`
  return u || f || ''
}

const motivoObservado = computed(() => {
  const k = observadoKey.value
  return k ? aprob.value.niveles[k]?.observacion || null : null
})

const chipTexto = computed(() => {
  if (!hayDatos.value) return 'Sin motor'
  if (!motorIniciado.value) return 'Sin iniciar'
  if (flujoCompleto.value) return 'Completado'
  const g = aprob.value.estadoGlobal
  if (g && g !== 'EN_APROBACION') return NIVEL_LABEL[g] || g.replace(/_/g, ' ')
  return `${aprobadosCount.value}/${orden.length}`
})

const chipClase = computed(() => {
  if (!hayDatos.value || !motorIniciado.value) return ''
  if (flujoCompleto.value) return 'ok'
  if (esCorreccion.value) return 'bad'
  return aprobadosCount.value > 0 ? 'mid' : ''
})

/** Arranca el motor (Regla 0) con el envío idempotente de la solicitud. */
async function iniciar() {
  enviando.value = true
  error.value = ''
  try {
    await solicitudesService.transicion(props.idSolicitud, 'enviar')
    aprob.value = await ayudaHumanitariaService.obtenerAprobacion(props.idSolicitud)
    emit('actualizado')
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    if (Array.isArray(detail)) {
      error.value = detail.map((d: any) => d.msg || JSON.stringify(d)).join(' · ')
    } else {
      error.value = typeof detail === 'string' ? detail : e?.message || 'No se pudo iniciar el flujo de aprobación.'
    }
  } finally {
    enviando.value = false
  }
}

function pedirConfirmacion(paso: NivelAprobacionAyuda | null, aprobado: boolean) {
  if (!paso) return
  confirmacion.value = { paso, aprobado }
  observacionInput.value = ''
  observacionError.value = ''
}

function cerrarConfirmacion() {
  if (!enviando.value) {
    confirmacion.value = null
    observacionInput.value = ''
    observacionError.value = ''
  }
}

async function confirmar() {
  if (!confirmacion.value) return
  const { paso, aprobado } = confirmacion.value

  if (!aprobado) {
    const motivo = observacionInput.value.trim()
    if (motivo.length < 10) {
      observacionError.value = 'El motivo es obligatorio (mínimo 10 caracteres).'
      return
    }
    observacionError.value = ''
  }

  enviando.value = true
  error.value = ''
  try {
    const motivo = aprobado ? null : observacionInput.value.trim()
    aprob.value = await ayudaHumanitariaService.aprobarNivel(props.idSolicitud, paso, {
      aprobado,
      observacion: motivo
    })
    confirmacion.value = null
    observacionInput.value = ''
    emit('actualizado')
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    if (Array.isArray(detail)) {
      error.value = detail.map((d: any) => d.msg || JSON.stringify(d)).join(' · ')
    } else {
      error.value = typeof detail === 'string' ? detail : e?.message || 'No se pudo actualizar el flujo.'
    }
  } finally {
    enviando.value = false
  }
}

/**
 * El paso 4 (Evaluación Nacional) quedó fuera de esta vista, pero la cadena
 * del backend lo sigue trayendo pendiente y bloquearía el paso 2. Si el motor
 * ya está iniciado y el rol del usuario puede resolverlo, se aprueba solo para
 * que el flujo continúe en Determinación.
 */
async function omitirEvaluacion() {
  if (!motorIniciado.value) return
  const cadena = aprob.value.cadena?.length ? aprob.value.cadena : NIVELES_AYUDA
  const primer = cadena.find((n) => estadoNivel(n) !== 'aprobado')
  if (primer !== 'evaluacion') return
  if (!puedeGestionarNivelAyuda(auth.idRol, 'evaluacion')) return
  try {
    aprob.value = await ayudaHumanitariaService.aprobarNivel(props.idSolicitud, 'evaluacion', {
      aprobado: true
    })
    emit('actualizado')
  } catch {
    /* Sin permiso o la regla del backend lo rechaza: el motivo queda en el panel. */
  }
}

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    aprob.value = await ayudaHumanitariaService.obtenerAprobacion(props.idSolicitud)
    await omitirEvaluacion()
  } catch (e: any) {
    error.value = e?.response?.data?.detail || e?.message || 'No se pudo cargar el flujo de aprobación.'
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
watch(() => props.idSolicitud, cargar)
</script>

<style scoped>
.aah-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 16px 18px;
}

.aah-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.aah-title {
  font-size: 15px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
}
.aah-sub {
  font-size: 12px;
  color: var(--gray-500);
  margin: 3px 0 0;
  max-width: 620px;
}
.aah-chip {
  flex-shrink: 0;
  font-size: 11.5px;
  font-weight: 800;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--gray-100);
  color: var(--gray-600);
  white-space: nowrap;
}
.aah-chip.mid { background: var(--warning-light); color: var(--warning); }
.aah-chip.bad { background: var(--danger-light); color: var(--danger); }
.aah-chip.ok { background: var(--success-light); color: var(--success); }

.aah-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--gray-500);
  padding: 8px 0;
}
.aah-vacio {
  font-size: 13px;
  color: var(--gray-500);
  padding: 10px 0;
}

/* ═══════ Lineup de 7 niveles ═══════ */
.aah-lineup {
  list-style: none;
  display: flex;
  align-items: flex-start;
  margin: 0;
  padding: 4px 0 0;
}
.aah-step {
  position: relative;
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 2px;
}
.aah-step.is-bloqueado { opacity: 0.5; }

.aah-connector {
  position: absolute;
  top: 13px;
  right: 50%;
  left: -50%;
  height: 2px;
  background: var(--gray-200);
  z-index: 0;
}
.aah-connector.is-done { background: var(--connector-accent, var(--success)); }
.aah-connector.is-current { background: linear-gradient(90deg, var(--connector-accent, var(--success)), var(--gray-200)); }

.aah-node {
  position: relative;
  z-index: 1;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  color: var(--step-accent, var(--gray-400));
  border: 2px solid var(--step-accent, var(--gray-200));
  flex-shrink: 0;
}
.aah-step.is-aprobado .aah-node {
  background: var(--step-accent, var(--success));
  border-color: var(--step-accent, var(--success));
  color: #fff;
}
.aah-step.is-turno .aah-node {
  background: #fff;
  border-color: var(--step-accent, var(--warning));
  color: var(--step-accent, var(--warning));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--step-accent) 18%, transparent);
}
.aah-step.is-correccion .aah-node {
  background: var(--danger-light);
  border-color: var(--danger);
  color: var(--danger);
  box-shadow: 0 0 0 3px rgba(220, 53, 69, 0.12);
}

.aah-dot { width: 6px; height: 6px; border-radius: 50%; background: color-mix(in srgb, var(--step-accent) 45%, #fff); }
.aah-pulse {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--step-accent, var(--warning));
  animation: aahPulse 1.4s ease-in-out infinite;
}
@keyframes aahPulse {
  0%, 100% { transform: scale(0.85); opacity: 0.7; }
  50% { transform: scale(1.15); opacity: 1; }
}

.aah-nombre {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--gray-800);
  line-height: 1.2;
  margin-top: 6px;
}
.aah-estado {
  font-size: 10px;
  font-weight: 600;
  color: var(--gray-400);
  line-height: 1.2;
}
.aah-step.is-aprobado .aah-estado { color: var(--step-accent, var(--success)); }
.aah-step.is-turno .aah-estado { color: var(--step-accent, var(--warning)); }
.aah-step.is-correccion .aah-estado { color: var(--danger); }
.aah-quien {
  font-size: 9.5px;
  font-weight: 500;
  color: var(--gray-400);
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.aah-quien.is-ok { color: var(--step-accent, var(--success)); }
.aah-quien.is-obs { color: var(--danger); }

/* ═══════ Motivo + acciones ═══════ */
.aah-motivo {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 14px;
  padding: 9px 12px;
  border-radius: 8px;
  background: var(--danger-light);
  color: var(--danger);
  font-size: 12px;
  line-height: 1.4;
}

.aah-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--gray-200);
  flex-wrap: wrap;
}
.aah-actions-label {
  font-size: 12.5px;
  color: var(--gray-600);
  margin-right: 2px;
}
.aah-btn {
  font-size: 12px;
  font-weight: 700;
  padding: 6px 16px;
  border-radius: 8px;
}
.aah-actions-nota {
  font-size: 11.5px;
  color: var(--warning);
  font-weight: 600;
  margin-left: 2px;
}

.aah-completo {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--gray-200);
  font-size: 12.5px;
  font-weight: 700;
  color: var(--success);
}

.aah-error {
  margin-top: 10px;
  font-size: 12px;
  color: var(--danger);
  font-weight: 600;
}

/* ═══════ Modal confirmación ═══════ */
.aah-modal-overlay { z-index: 1100; }
.aah-modal { max-width: 380px; }
.confirm-icon.ok { background: var(--success-light); color: var(--success); }
.confirm-icon.bad { background: var(--danger-light); color: var(--danger); }
.confirm-title { font-size: 16px; font-weight: 800; color: var(--gray-900); margin: 0 0 6px; }
.confirm-text { font-size: 13px; color: var(--gray-600); line-height: 1.45; margin: 0; }
.aah-confirm-field { margin-top: 12px; text-align: left; }
.aah-confirm-label {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: var(--gray-700);
  margin-bottom: 4px;
}
.aah-confirm-label .req { color: var(--danger); }
.aah-textarea { width: 100%; resize: vertical; min-height: 64px; font-size: 13px; }
.aah-obs-error { font-size: 11px; font-weight: 600; color: var(--danger); margin: 4px 0 0; }
.confirm-actions { display: flex; gap: 8px; justify-content: center; margin-top: 14px; }
.confirm-actions .btn { min-width: 100px; justify-content: center; }

@media (max-width: 720px) {
  .aah-lineup { flex-wrap: wrap; gap: 14px 0; }
  .aah-step { flex: 0 0 33.33%; }
  .aah-connector { display: none; }
}
</style>
