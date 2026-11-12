<template>
  <section class="aah-card">
    <div class="aah-bar">
      <div class="aah-bar-titulos">
        <h2 class="aah-title">Flujo de aprobación de la solicitud</h2>
        <p class="aah-sub">
          Motor secuencial de {{ pasos.length }} niveles: cada paso debe aprobarse en
          orden; el nivel anterior puede devolverse con observación para corrección.
        </p>
      </div>
      <span class="aah-chip" :class="chipClase">{{ chipTexto }}</span>
    </div>

    <!-- ═══════ ACCIONES DE LA ETAPA ═══════ -->
    <div v-if="accionesEtapa.length" class="aah-etapa">
      <span class="aah-etapa-label">Etapa actual: <b>{{ etapaLabel }}</b></span>
      <div class="aah-etapa-botones">
        <button
          v-for="a in accionesEtapa"
          :key="a.key"
          type="button"
          class="btn"
          :class="claseBoton(a.variante)"
          :disabled="ocupado"
          :title="a.ayuda"
          @click="pedirAccion(a)"
        >
          {{ a.label }}
        </button>
      </div>
    </div>

    <div v-if="cargando && !hayDatos" class="aah-loading">
      <div class="loading-spinner" style="width:14px;height:14px;border-width:2px"></div>
      <span>Cargando flujo de aprobación…</span>
    </div>

    <div v-else-if="!hayDatos" class="aah-vacio">
      No se pudo cargar el flujo de aprobación de la solicitud.
    </div>

    <template v-else>
      <!-- ═══════ LINEUP DE NIVELES ═══════ -->
      <ol class="aah-lineup">
        <li
          v-for="paso in pasos"
          :key="paso.key"
          class="aah-step"
          :class="stepClass(paso)"
        >
          <span
            v-if="paso.indice > 0"
            class="aah-connector"
            :class="connectorClass(pasos[paso.indice - 1])"
            aria-hidden="true"
          ></span>

          <span class="aah-node" :title="estadoLabel(paso)">
            <svg v-if="estadoDe(paso) === 'aprobado'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
            <svg v-else-if="estadoDe(paso) === 'correccion'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4" /><path d="M20 20v-7a4 4 0 0 0-4-4H4" /></svg>
            <span v-else-if="estadoDe(paso) === 'turno'" class="aah-pulse"></span>
            <span v-else class="aah-dot"></span>
          </span>

          <span class="aah-step-num">Nivel {{ paso.indice + 1 }}</span>
          <span class="aah-nombre">{{ paso.label }}</span>
          <span class="aah-estado">{{ estadoLabel(paso) }}</span>
          <span v-if="quien(paso)" class="aah-quien" :class="estadoDe(paso) === 'correccion' ? 'is-obs' : 'is-ok'">
            {{ quien(paso) }}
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

      <!-- ═══════ ACCIONES ═══════ -->
      <div v-if="pasoActivo && !flujoCompleto" class="aah-actions">
        <span class="aah-actions-label">
          Turno de <b>{{ pasoActivo.label }}</b>:
        </span>
        <button
          v-if="pasoActivo.puedeActuar"
          type="button"
          class="btn btn-success aah-btn"
          :disabled="enviando"
          @click="pedirConfirmacion(pasoActivo, true)"
        >
          <span v-if="enviando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          Aprobar
        </button>
        <button
          v-if="pasoActivo.puedeDevolver"
          type="button"
          class="btn btn-danger aah-btn"
          :disabled="enviando"
          @click="pedirConfirmacion(pasoActivo, false)"
        >
          Devolver
        </button>
      </div>

      <div v-else-if="!flujoCompleto && nivelPendiente" class="aah-actions">
        <span class="aah-actions-label">En espera de <b>{{ nivelPendiente.label }}</b>.</span>
        <span v-if="rolesPendiente" class="aah-actions-nota">Rol responsable: {{ rolesPendiente }}.</span>
        <span v-if="!visacionHabilitada" class="aah-actions-nota">
          La visación se habilita en «En aprobación» (etapa actual: {{ etapaLabel }}).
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
          <label class="aah-confirm-label" for="ast-observacion">Motivo de la devolución <span class="req">*</span></label>
          <textarea
            id="ast-observacion"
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

    <!-- ═══════ MODAL DE ACCIÓN DE ETAPA ═══════ -->
    <div v-if="accionPendiente" class="modal-overlay aah-modal-overlay" @click.self="cerrarAccionEtapa">
      <div class="confirm-modal aah-modal">
        <h3 class="confirm-title">{{ accionPendiente.label }}</h3>
        <p class="confirm-text">{{ accionPendiente.ayuda }}</p>

        <div v-if="accionPendiente.requiereObservaciones" class="aah-confirm-field">
          <label class="aah-confirm-label" for="ast-accion-obs">Motivo <span class="req">*</span></label>
          <textarea
            id="ast-accion-obs"
            v-model="accionObs"
            class="form-input aah-textarea"
            rows="3"
            placeholder="Describe el motivo (mínimo 10 caracteres)…"
            :disabled="ocupado"
          ></textarea>
          <p v-if="accionError" class="aah-obs-error">{{ accionError }}</p>
        </div>
        <div v-if="accionPendiente.requiereArchivo" class="aah-confirm-field">
          <label class="aah-confirm-label" for="ast-accion-archivo">
            Informe de validación (PDF) <span class="req">*</span>
          </label>
          <input
            id="ast-accion-archivo"
            type="file"
            accept="application/pdf"
            class="form-input"
            :disabled="ocupado"
            @change="archivoEtapa = ($event.target as HTMLInputElement).files?.[0] ?? null"
          />
          <p v-if="accionError" class="aah-obs-error">{{ accionError }}</p>
        </div>

        <div class="confirm-actions">
          <button type="button" class="btn btn-secondary" :disabled="ocupado" @click="cerrarAccionEtapa">Cancelar</button>
          <button
            type="button"
            class="btn"
            :class="accionPendiente.variante === 'danger' ? 'btn-danger' : 'btn-primary'"
            :disabled="ocupado || (accionPendiente.requiereObservaciones && accionObs.trim().length < OBS_MIN) || (accionPendiente.requiereArchivo && !archivoEtapa)"
            @click="ejecutarAccionEtapa"
          >
            <span v-if="ocupado" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            {{ ocupado ? '…' : accionPendiente.label }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { solicitudesService } from '../../api/solicitudes'
import { useAuthStore } from '../../stores/auth'
import {
  accionesDisponibles,
  estadoNiveles,
  etiquetaEtapa,
  etiquetaNivel,
  nomRolesDeNivel,
  rolesDeNivel,
  type AccionDef,
  type EstadoNivel
} from '../../utils/solicitudes'
import { ROLES } from '../../utils/roles'
import { useSolicitudesStore } from '../../stores/solicitudes'
import type {
  AprobacionSolicitud,
  NivelAprobacionSolicitud,
  Solicitud
} from '../../types/solicitud'

const props = defineProps<{
  idSolicitud: number
}>()

const auth = useAuthStore()
const store = useSolicitudesStore()

/** Detalle de la solicitud: aporta la `etapa` autoritativa (igual que el detalle de solicitud). */
const solicitud = ref<Solicitud | null>(null)
const aprob = ref<AprobacionSolicitud | null>(null)
const cargando = ref(true)
const enviando = ref(false)
const error = ref('')
const confirmacion = ref<{ paso: NivelAprobacionSolicitud; aprobado: boolean } | null>(null)
const observacionInput = ref('')
const observacionError = ref('')

const hayDatos = computed(() => !!aprob.value)

/** Etapa actual: la de la solicitud; si no llega, la de la máquina de aprobación. */
const etapaActual = computed(() =>
  String(solicitud.value?.etapa ?? aprob.value?.etapa ?? '').toUpperCase()
)
const etapaLabel = computed(() => etiquetaEtapa(etapaActual.value))
/** La cadena de visaciones sólo se resuelve en `EN_APROBACION`. */
const visacionHabilitada = computed(() => etapaActual.value === 'EN_APROBACION')

/**
 * Estado de cada nivel de la cadena activa. La máquina del backend
 * (`obtenerAprobacion`) es auto-suficiente: trae cadena, `etapa` y, por nivel,
 * los permisos ya calculados con el token (`puedeAprobar`/`puedeDevolver`).
 * La etapa autoritativa viene del detalle de la solicitud (igual que en el
 * detalle de solicitud); sin ella, se degrada a la de la máquina.
 */
const pasos = computed<EstadoNivel[]>(() =>
  estadoNiveles(
    solicitud.value,
    auth.idRol,
    etapaActual.value,
    store.cadenaDe(solicitud.value?.idModalidad),
    aprob.value
  )
)

type TipoPaso = 'aprobado' | 'turno' | 'correccion' | 'espera' | 'bloqueado'

const aprobadosCount = computed(() => pasos.value.filter((n) => n.aprobado).length)
const flujoCompleto = computed(
  () => hayDatos.value && pasos.value.length > 0 && pasos.value.every((n) => n.aprobado)
)
const observadoNivel = computed<EstadoNivel | null>(
  () => pasos.value.find((n) => n.estado === 'observado') ?? null
)

/** Nivel que el token puede resolver ahora (aprobar o devolver). */
const pasoActivo = computed<EstadoNivel | null>(
  () => pasos.value.find((n) => n.puedeActuar || n.puedeDevolver) ?? null
)

/** Primer nivel no aprobado: informa de quién es el turno cuando no es el propio. */
const nivelPendiente = computed<EstadoNivel | null>(
  () => pasos.value.find((n) => !n.aprobado) ?? null
)

const rolesPendiente = computed(() => {
  const n = nivelPendiente.value
  if (!n) return ''
  const fila = aprob.value?.aprobaciones?.[n.key]
  const nom = fila?.nomRoles?.length ? fila.nomRoles : nomRolesDeNivel(n.key)
  if (nom.length) return nom.join(', ')
  const roles = fila?.roles?.length ? fila.roles : rolesDeNivel(n.key)
  return roles.length ? roles.map((r) => ROLES[r] || `Rol ${r}`).join(', ') : ''
})

const motivoObservado = computed(() => observadoNivel.value?.observacion || null)

/* ── Acciones de etapa (enviar, revisar, validar, iniciar-aprobaciones, …) ──
 * Mismas que el detalle de solicitud: la etapa es el ciclo de vida del
 * expediente y sólo quien tiene el rol (gestión 6/7/8 o revisión 3/9) puede
 * moverlo. La visación (§arriba) sólo aparece en EN_APROBACION. */
const OBS_MIN = 10
const accionPendiente = ref<AccionDef | null>(null)
const accionObs = ref('')
const archivoEtapa = ref<File | null>(null)
const accionError = ref('')

const accionesEtapa = computed(() => accionesDisponibles(etapaActual.value, auth.idRol))
const ocupado = computed(() => enviando.value || store.transicionando)

function claseBoton(v: AccionDef['variante']): string {
  return v === 'primary'
    ? 'btn-primary'
    : v === 'danger'
      ? 'btn-danger'
      : v === 'success'
        ? 'btn-success'
        : 'btn-ghost'
}

function pedirAccion(a: AccionDef) {
  if (!a.requiereObservaciones && !a.requiereArchivo) {
    void ejecutarTransicion(a, null)
    return
  }
  accionPendiente.value = a
  accionObs.value = ''
  archivoEtapa.value = null
  accionError.value = ''
}

function cerrarAccionEtapa() {
  if (ocupado.value) return
  accionPendiente.value = null
  accionObs.value = ''
  archivoEtapa.value = null
  accionError.value = ''
}

async function ejecutarTransicion(a: AccionDef, obs: string | null) {
  accionError.value = ''
  const ok = await store.transicionar(props.idSolicitud, a.key as any, obs, archivoEtapa.value)
  if (ok) {
    accionPendiente.value = null
    accionObs.value = ''
    archivoEtapa.value = null
  } else {
    accionError.value = store.error || 'No se pudo ejecutar la acción.'
  }
  await cargar()
}

function ejecutarAccionEtapa() {
  const a = accionPendiente.value
  if (!a) return
  if (a.requiereObservaciones && accionObs.value.trim().length < OBS_MIN) return
  if (a.requiereArchivo && !archivoEtapa.value) return
  return ejecutarTransicion(a, a.requiereObservaciones ? accionObs.value.trim() : null)
}

function estadoDe(paso: EstadoNivel): TipoPaso {
  if (paso.aprobado) return 'aprobado'
  if (paso.estado === 'observado') return 'correccion'
  if (pasoActivo.value?.key === paso.key) return 'turno'
  if (paso.estado === 'espera_correccion') return 'espera'
  return 'bloqueado'
}

function estadoLabel(paso: EstadoNivel): string {
  switch (estadoDe(paso)) {
    case 'aprobado': return 'Aprobado'
    case 'correccion': return 'Observado'
    case 'turno': return 'En espera'
    case 'espera': return 'Espera corrección'
    default: return 'Pendiente'
  }
}

function stepClass(paso: EstadoNivel): Record<string, boolean> {
  const e = estadoDe(paso)
  return {
    'is-aprobado': e === 'aprobado',
    'is-turno': e === 'turno',
    'is-correccion': e === 'correccion',
    'is-bloqueado': e === 'bloqueado'
  }
}

function connectorClass(prev: EstadoNivel): string {
  const e = estadoDe(prev)
  if (e === 'aprobado') return 'is-done'
  if (e === 'turno' || e === 'correccion') return 'is-current'
  return ''
}

function labelDe(key: string): string {
  return etiquetaNivel(key)
}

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

function quien(paso: EstadoNivel): string {
  const n = aprob.value?.aprobaciones?.[paso.key]
  if (!n || n.estado === 'pendiente' || n.estado === 'espera_correccion') return ''
  const f = fmtFecha(n.fecha)
  const u = n.por != null ? `Usuario #${n.por}` : ''
  if (u && f) return `${u} · ${f}`
  return u || f || ''
}

const chipTexto = computed(() => {
  if (!hayDatos.value) return 'Sin datos'
  if (flujoCompleto.value) return 'Aprobado'
  return `${aprobadosCount.value}/${pasos.value.length}`
})

const chipClase = computed(() => {
  if (!hayDatos.value) return ''
  if (flujoCompleto.value) return 'ok'
  if (observadoNivel.value) return 'bad'
  return aprobadosCount.value > 0 ? 'mid' : ''
})

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    await store.cargarCadenas()
    const [detalle, maquina] = await Promise.all([
      solicitudesService.obtener(props.idSolicitud).catch(() => null),
      solicitudesService.obtenerAprobacion(props.idSolicitud)
    ])
    solicitud.value = detalle
    aprob.value = maquina
  } catch (e: any) {
    aprob.value = null
    error.value = e?.response?.data?.detail || e?.message || 'No se pudo cargar el flujo de aprobación.'
  } finally {
    cargando.value = false
  }
}

function pedirConfirmacion(paso: EstadoNivel | null, aprobado: boolean) {
  if (!paso) return
  confirmacion.value = { paso: paso.key, aprobado }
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
    aprob.value = await solicitudesService.aprobarNivel(props.idSolicitud, paso, {
      aprobado,
      observacion: motivo
    })
    solicitud.value =
      (await solicitudesService.obtener(props.idSolicitud).catch(() => null)) ?? solicitud.value
    confirmacion.value = null
    observacionInput.value = ''
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    if (Array.isArray(detail)) {
      error.value = detail.map((d: any) => d.msg || JSON.stringify(d)).join(' · ')
    } else {
      error.value = typeof detail === 'string' ? detail : e?.message || 'No se pudo registrar la visación.'
    }
  } finally {
    enviando.value = false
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

/* ═══════ Acciones de la etapa ═══════ */
.aah-etapa {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  background: var(--gray-50, #F9FAFB);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  margin-bottom: 12px;
}
.aah-etapa-label { font-size: 12.5px; color: var(--gray-600, #4B5563); }
.aah-etapa-botones { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.aah-etapa-botones .btn { padding: 6px 12px; font-size: 12.5px; }

/* ═══════ Lineup de niveles ═══════ */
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
.aah-connector.is-done { background: var(--success); }
.aah-connector.is-current { background: linear-gradient(90deg, var(--success), var(--gray-200)); }

.aah-node {
  position: relative;
  z-index: 1;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--gray-100);
  color: var(--gray-400);
  border: 2px solid var(--gray-200);
  flex-shrink: 0;
}
.aah-step.is-aprobado .aah-node {
  background: var(--success);
  border-color: var(--success);
  color: #fff;
}
.aah-step.is-turno .aah-node {
  background: var(--warning-light);
  border-color: var(--warning);
  color: var(--warning);
  box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.16);
}
.aah-step.is-correccion .aah-node {
  background: var(--danger-light);
  border-color: var(--danger);
  color: var(--danger);
  box-shadow: 0 0 0 3px rgba(220, 53, 69, 0.12);
}

.aah-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--gray-300); }
.aah-pulse {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--warning);
  animation: aahPulse 1.4s ease-in-out infinite;
}
@keyframes aahPulse {
  0%, 100% { transform: scale(0.85); opacity: 0.7; }
  50% { transform: scale(1.15); opacity: 1; }
}

.aah-step-num {
  font-size: 9.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gray-400);
  margin-top: 6px;
}
.aah-nombre {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--gray-800);
  line-height: 1.2;
}
.aah-estado {
  font-size: 10px;
  font-weight: 600;
  color: var(--gray-400);
  line-height: 1.2;
}
.aah-step.is-aprobado .aah-estado { color: var(--success); }
.aah-step.is-turno .aah-estado { color: var(--warning); }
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
.aah-quien.is-ok { color: var(--success); }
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
