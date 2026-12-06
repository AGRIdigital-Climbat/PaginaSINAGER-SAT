<template>
  <div class="aprob-card">
    <div class="aprob-bar">
      <div>
        <h2 class="aprob-title">Flujo de aprobación · {{ nombreMotorLabel }}</h2>
        <p class="aprob-sub">
          Motor secuencial de {{ niveles.length || 7 }} niveles: cada paso debe aprobarse en orden;
          el nivel anterior puede devolverse con observación para corrección.
        </p>
      </div>
      <span class="aprob-progress" :class="progresoClase">{{ globalChip }}</span>
    </div>

    <div v-if="loading && !niveles.length" class="aprob-loading">
      <span>Cargando…</span>
    </div>

    <div v-else-if="!niveles.length" class="aprob-loading">
      <span>El motor no tiene cadena iniciada.</span>
    </div>

    <ol v-else class="aprob-row" role="list">
      <li
        v-for="(n, i) in niveles"
        :key="n.nivel"
        class="aprob-cell"
        :class="stepClass(n)"
        :style="{ '--step-accent': colorNivel(n.nivel, i) } as any"
        role="listitem"
      >
        <span
          v-if="i > 0"
          class="aprob-line"
          :class="connectorClass(niveles[i - 1])"
          :style="{ '--line-accent': colorNivel(niveles[i - 1].nivel, i - 1) } as any"
          aria-hidden="true"
        ></span>

        <div class="aprob-node" :title="estadoLabel(n)">
          <svg v-if="n.estado === 'aprobado'" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <svg v-else-if="n.estado === 'observado'" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <span v-else-if="esTurno(n)" class="aprob-pulse"></span>
          <span v-else class="aprob-dot"></span>
        </div>
        <div class="aprob-txt">
          <span class="aprob-name">{{ labelNivel(n.nivel) }}</span>
          <span class="aprob-state" :title="n.observacion || estadoLabel(n)">{{ estadoLabel(n) }}</span>
          <span v-if="quien(n)" class="aprob-who" :class="n.estado === 'observado' ? 'is-obs' : 'is-ok'">
            <svg v-if="n.estado === 'aprobado'" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
            <svg v-else width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
            {{ quien(n) }}
          </span>
        </div>
      </li>
    </ol>

    <div v-if="motivoObservado" class="aprob-motivo" :title="motivoObservado">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px">
        <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{{ motivoObservado }}</span>
    </div>

    <div v-if="pasoAccionable" class="aprob-actions">
      <span class="aprob-actions-label">Turno de <b>{{ labelNivel(pasoAccionable.nivel) }}</b>:</span>
      <button
        v-if="pasoAccionable.puedeAprobar"
        type="button"
        class="btn btn-success aprob-btn"
        @click="pedirConfirmacion(pasoAccionable, true)"
      >
        Aprobar
      </button>
      <button
        v-if="pasoAccionable.puedeDevolver"
        type="button"
        class="btn btn-danger aprob-btn"
        @click="pedirConfirmacion(pasoAccionable, false)"
      >
        Devolver
      </button>
    </div>
    <div v-else-if="pasoActivo && !flujoCompleto" class="aprob-actions">
      <span class="aprob-actions-label">Turno de <b>{{ labelNivel(pasoActivo.nivel) }}</b>:</span>
      <span class="aprob-actions-nota">
        Solo el rol responsable puede aprobar o devolver este paso.
        <template v-if="seguimiento?.diasEnEstado != null"> ({{ seguimiento.diasEnEstado }} día(s) en estado)</template>
      </span>
    </div>
    <div v-else-if="flujoCompleto" class="aprob-completo">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
      Flujo de aprobación completado.
    </div>

    <!-- Modal de confirmación (patrón EDAN) -->
    <div v-if="confirmacion" class="modal-overlay aprob-modal-overlay" @click.self="cerrarConfirmacion">
      <div class="confirm-modal aprob-modal">
        <div class="confirm-icon" :class="confirmacion.aprobado ? 'ok' : 'bad'">
          <svg v-if="confirmacion.aprobado" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
        </div>
        <h3 class="confirm-title">
          {{ confirmacion.aprobado ? '¿Aprobar' : '¿Devolver' }} {{ labelNivel(confirmacion.nivel) }}?
        </h3>
        <p class="confirm-text">
          Solicitud <strong>#{{ seguimiento?.idSolicitud }}</strong>.
          <template v-if="confirmacion.aprobado">Avanza el expediente al siguiente nivel de la cadena.</template>
          <template v-else>Se devolverá al nivel anterior para corrección.</template>
        </p>

        <div v-if="!confirmacion.aprobado" class="confirm-field">
          <label class="confirm-label" for="proc-observacion">Motivo de la devolución <span class="req">*</span></label>
          <textarea
            id="proc-observacion"
            v-model="observacionInput"
            class="form-input confirm-textarea"
            rows="3"
            placeholder="Describe qué debe corregir (mínimo 10 caracteres)…"
          ></textarea>
          <p v-if="observacionError" class="confirm-obs-error">{{ observacionError }}</p>
        </div>

        <div class="confirm-actions">
          <button type="button" class="btn btn-secondary" @click="cerrarConfirmacion">Cancelar</button>
          <button
            type="button"
            class="btn"
            :class="confirmacion.aprobado ? 'btn-success' : 'btn-danger'"
            @click="confirmar"
          >
            {{ confirmacion.aprobado ? 'Aprobar' : 'Devolver' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ProcesoSeguimiento, ProcesoNivel } from '../../api/procesos'

const props = defineProps<{
  seguimiento: ProcesoSeguimiento | null
  loading?: boolean
}>()

const emit = defineEmits<{
  (e: 'aprobar', nivel: string, observacion: string | null): void
}>()

const niveles = computed<ProcesoNivel[]>(() => props.seguimiento?.niveles ?? [])

const nombreMotorLabel = computed(() => {
  const m = props.seguimiento?.motor
  if (m === 'AYUDA_HUMANITARIA') return 'Ayuda Humanitaria'
  if (m === 'RESPUESTA_INMEDIATA') return 'Respuesta Inmediata'
  if (m === 'REHABILITACION_INSUMOS') return 'Rehabilitación e Insumos'
  return m || 'RIDA'
})

const NOMBRES: Record<string, string> = {
  evaluacion: 'Evaluación', determinacion: 'Determinación', autorizacion: 'Autorización',
  almacen: 'Almacén', despacho: 'Despacho', entrega: 'Entrega', cierre: 'Cierre',
  validacion: 'Validación', viceministro: 'Viceministro', dgpr: 'DGPR', revision: 'Revisión',
  suministro: 'Suministro', descargo: 'Descargo', conformacion: 'Conformación',
  requerimiento: 'Requerimiento', factibilidad: 'Factibilidad',
  ugr: 'UGR', alcalde: 'Alcalde', dgr: 'DGR', videcid: 'VIDECI Dep.', direccion: 'VIDECI Reg.'
}
function labelNivel(n: string) { return NOMBRES[n] ?? n }

/* Un color por nivel, igual que el stepper de ayuda humanitaria. */
const COLORES_NIVEL: Record<string, string> = {
  evaluacion: '#2563EB', validacion: '#2563EB',
  determinacion: '#0F766E', conformacion: '#7C3AED', requerimiento: '#0F766E',
  autorizacion: '#D97706', factibilidad: '#0891B2',
  almacen: '#4F46E5', suministro: '#4F46E5',
  despacho: '#0EA5E9', entrega: '#16A34A',
  cierre: '#DC2626', descargo: '#DC2626',
  viceministro: '#7C3AED', dgpr: '#0F766E', revision: '#0891B2',
  ugr: '#4F46E5', alcalde: '#D97706', dgr: '#16A34A',
  videcid: '#2563EB', direccion: '#7C3AED'
}
const FALLBACK_COLORES = ['#2563EB', '#0F766E', '#D97706', '#7C3AED', '#0891B2', '#4F46E5', '#16A34A', '#DC2626']

function colorNivel(nivel: string, i: number): string {
  return COLORES_NIVEL[String(nivel || '').toLowerCase()] ?? FALLBACK_COLORES[i % FALLBACK_COLORES.length]
}

const flujoCompleto = computed(() => {
  const g = (props.seguimiento?.estadoGlobal || '').toUpperCase()
  return g === 'CERRADA'
})

const pasoActivo = computed<ProcesoNivel | null>(() => {
  if (flujoCompleto.value) return null
  const nivelActual = props.seguimiento?.nivelActual
  if (nivelActual) return niveles.value.find((n) => n.nivel === nivelActual) || null
  return niveles.value.find((n) => n.estado !== 'aprobado') || null
})

const esCorreccion = computed(() => (props.seguimiento?.estadoGlobal || '').toUpperCase() === 'OBSERVADA')

const pasoAccionable = computed<ProcesoNivel | null>(() => {
  const p = pasoActivo.value
  if (!p) return null
  return p.puedeAprobar || p.puedeDevolver ? p : null
})

function esTurno(n: ProcesoNivel): boolean {
  return pasoActivo.value?.nivel === n.nivel
}

function estadoDe(n: ProcesoNivel): 'aprobado' | 'correccion' | 'turno' | 'bloqueado' {
  if (n.estado === 'aprobado') return 'aprobado'
  if (n.estado === 'observado') return 'correccion'
  if (esTurno(n)) return esCorreccion.value ? 'correccion' : 'turno'
  return 'bloqueado'
}

function estadoLabel(n: ProcesoNivel): string {
  const e = estadoDe(n)
  switch (e) {
    case 'aprobado': return 'Aprobado'
    case 'correccion': return n.estado === 'observado' ? 'Observado' : 'Corregir'
    case 'turno': return 'En espera'
    default: {
      if (n.estado === 'espera_correccion') return 'Espera corrección'
      if (n.estado === 'observado') return 'Observado'
      return 'Pendiente'
    }
  }
}

function stepClass(n: ProcesoNivel): Record<string, boolean> {
  const e = estadoDe(n)
  return {
    'is-aprobado': e === 'aprobado',
    'is-activo': e === 'turno',
    'is-correccion': e === 'correccion',
    'is-bloqueado': e === 'bloqueado'
  }
}

function connectorClass(prev: ProcesoNivel): string {
  const e = estadoDe(prev)
  if (e === 'aprobado') return 'is-done'
  if (e === 'turno' || e === 'correccion') return 'is-current'
  return ''
}

function quien(n: ProcesoNivel): string {
  if (n.estado !== 'aprobado' && n.estado !== 'observado') return ''
  const f = fmtFecha(n.fecha)
  if (n.por == null) return f
  return f ? `#${n.por} · ${f}` : `#${n.por}`
}

function fmtFecha(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${dd}/${mm} ${hh}:${mi}`
}

const motivoObservado = computed(() => {
  const obs = niveles.value.find((n) => n.estado === 'observado' && n.observacion)
  return obs?.observacion || null
})

const aprobadosCount = computed(() => niveles.value.filter((n) => n.estado === 'aprobado').length)

const globalChip = computed(() => {
  const g = (props.seguimiento?.estadoGlobal || '').toUpperCase()
  if (!g) return 'Sin motor'
  if (g === 'CERRADA' || g === 'APROBADO') return 'Completado'
  if (g === 'RECHAZADA') return 'Rechazada'
  if (g === 'OBSERVADA') {
    const obs = niveles.value.find((n) => n.estado === 'observado')
    return obs ? `Observado: ${labelNivel(obs.nivel)}` : 'Observada'
  }
  return `${aprobadosCount.value}/${niveles.value.length || '—'}`
})

const progresoClase = computed(() => {
  const g = (props.seguimiento?.estadoGlobal || '').toUpperCase()
  if (g === 'CERRADA' || g === 'APROBADO') return 'ok'
  if (g === 'RECHAZADA' || g === 'OBSERVADA') return 'bad'
  if (aprobadosCount.value > 0) return 'mid'
  return ''
})

/* ── Confirmación con modal (patrón EDAN) ── */
const OBS_MIN = 10
const confirmacion = ref<{ nivel: string; aprobado: boolean } | null>(null)
const observacionInput = ref('')
const observacionError = ref('')

function pedirConfirmacion(n: ProcesoNivel, aprobado: boolean) {
  confirmacion.value = { nivel: n.nivel, aprobado }
  observacionInput.value = ''
  observacionError.value = ''
}

function cerrarConfirmacion() {
  confirmacion.value = null
  observacionInput.value = ''
  observacionError.value = ''
}

function confirmar() {
  if (!confirmacion.value) return
  const { nivel, aprobado } = confirmacion.value
  if (!aprobado) {
    const motivo = observacionInput.value.trim()
    if (motivo.length < OBS_MIN) {
      observacionError.value = `El motivo es obligatorio (${OBS_MIN} caracteres mínimo).`
      return
    }
    emit('aprobar', nivel, motivo)
  } else {
    emit('aprobar', nivel, null)
  }
  cerrarConfirmacion()
}
</script>

<style scoped>
.aprob-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 16px 18px;
  margin-bottom: 14px;
}

.aprob-bar { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.aprob-title { font-size: 15px; font-weight: 800; color: var(--gray-800); margin: 0; }
.aprob-sub { font-size: 12px; color: var(--gray-500); margin: 3px 0 0; max-width: 620px; }
.aprob-progress { flex-shrink: 0; font-size: 11.5px; font-weight: 800; padding: 4px 12px; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); white-space: nowrap; }
.aprob-progress.mid { background: var(--warning-light); color: var(--warning); }
.aprob-progress.bad { background: var(--danger-light); color: var(--danger); }
.aprob-progress.ok { background: var(--success-light); color: var(--success); }

.aprob-loading { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--gray-500); padding: 8px 0; }

/* ═══════ Lineup de niveles (mismo diseño que ayuda humanitaria) ═══════ */
.aprob-row { list-style: none; display: flex; align-items: flex-start; margin: 0; padding: 4px 0 0; }

.aprob-cell { position: relative; flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px; }
.aprob-cell.is-bloqueado { opacity: 0.5; }

.aprob-line { position: absolute; top: 13px; right: 50%; left: -50%; height: 2px; background: var(--gray-200); z-index: 0; }
.aprob-line.is-done { background: var(--line-accent, var(--success)); }
.aprob-line.is-current { background: linear-gradient(90deg, var(--line-accent, var(--success)), var(--gray-200)); }

.aprob-node {
  position: relative; z-index: 1;
  width: 28px; height: 28px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: #fff; color: var(--step-accent, var(--gray-400));
  border: 2px solid var(--step-accent, var(--gray-200)); flex-shrink: 0;
}
.aprob-cell.is-aprobado .aprob-node { background: var(--step-accent, var(--success)); border-color: var(--step-accent, var(--success)); color: #fff; }
.aprob-cell.is-activo .aprob-node { background: #fff; border-color: var(--step-accent, var(--warning)); color: var(--step-accent, var(--warning)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--step-accent) 18%, transparent); }
.aprob-cell.is-correccion .aprob-node { background: var(--danger-light); border-color: var(--danger); color: var(--danger); box-shadow: 0 0 0 3px rgba(220, 53, 69, 0.12); }

.aprob-dot { width: 6px; height: 6px; border-radius: 50%; background: color-mix(in srgb, var(--step-accent) 45%, #fff); }
.aprob-pulse { width: 9px; height: 9px; border-radius: 50%; background: var(--step-accent, var(--warning)); animation: aprobPulse 1.4s ease-in-out infinite; }
@keyframes aprobPulse { 0%, 100% { transform: scale(0.85); opacity: 0.7; } 50% { transform: scale(1.15); opacity: 1; } }

.aprob-txt { display: flex; flex-direction: column; align-items: center; gap: 0; min-width: 0; margin-top: 6px; }
.aprob-name { font-size: 11.5px; font-weight: 700; color: var(--gray-800); line-height: 1.2; }
.aprob-state { font-size: 10px; font-weight: 600; color: var(--gray-400); line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.aprob-cell.is-aprobado .aprob-state { color: var(--step-accent, var(--success)); }
.aprob-cell.is-activo .aprob-state { color: var(--step-accent, var(--warning)); }
.aprob-cell.is-correccion .aprob-state { color: var(--danger); }
.aprob-who { display: flex; align-items: center; justify-content: center; gap: 4px; font-size: 9.5px; font-weight: 500; color: var(--gray-400); line-height: 1.2; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.aprob-who.is-ok { color: var(--step-accent, var(--success)); }
.aprob-who.is-obs { color: var(--danger); }

/* ═══════ Motivo + acciones ═══════ */
.aprob-motivo { display: flex; align-items: flex-start; gap: 8px; margin-top: 14px; padding: 9px 12px; border-radius: 8px; background: var(--danger-light); color: var(--danger); font-size: 12px; line-height: 1.4; }
.aprob-motivo span { overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }

.aprob-actions { display: flex; align-items: center; gap: 8px; margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--gray-200); flex-wrap: wrap; }
.aprob-actions-label { font-size: 12.5px; color: var(--gray-600); margin-right: 2px; }
.aprob-actions-nota { font-size: 11.5px; color: var(--warning); font-weight: 600; margin-left: 2px; }
.aprob-btn { font-size: 12px; font-weight: 700; padding: 6px 16px; border-radius: 8px; }

.aprob-completo { display: flex; align-items: center; gap: 8px; margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--gray-200); font-size: 12.5px; font-weight: 700; color: var(--success); }

.aprob-modal-overlay { z-index: 1100; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; padding: 20px; }
.aprob-modal { max-width: 360px; width: 100%; background: var(--white); border-radius: var(--radius-lg, 14px); box-shadow: var(--shadow-lg, 0 20px 40px rgba(0, 0, 0, 0.2)); padding: 20px; text-align: center; }
.confirm-icon { width: 44px; height: 44px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 10px; }
.confirm-icon.ok { background: var(--success-light); color: var(--success); }
.confirm-icon.bad { background: var(--danger-light); color: var(--danger); }
.confirm-title { font-size: 16px; font-weight: 800; color: var(--gray-900); margin: 0 0 6px; }
.confirm-text { font-size: 13px; color: var(--gray-600); line-height: 1.45; margin: 0; }
.confirm-field { margin-top: 12px; text-align: left; }
.confirm-label { display: block; font-size: 12px; font-weight: 700; color: var(--gray-700); margin-bottom: 4px; }
.confirm-label .req { color: var(--danger); }
.confirm-textarea { width: 100%; resize: vertical; min-height: 64px; font-size: 13px; padding: 8px 10px; border: 1px solid var(--gray-200); border-radius: var(--radius, 8px); }
.confirm-obs-error { font-size: 11px; font-weight: 600; color: var(--danger); margin: 4px 0 0; }
.confirm-actions { display: flex; gap: 8px; justify-content: center; margin-top: 14px; }
.confirm-actions .btn { min-width: 100px; justify-content: center; }

.btn { border: none; border-radius: 7px; cursor: pointer; font-weight: 700; padding: 6px 14px; font-size: 12px; }
.btn-success { background: var(--success, #15803D); color: #fff; }
.btn-danger { background: var(--danger, #B91C1C); color: #fff; }
.btn-secondary { background: var(--gray-100); color: var(--gray-700); }

@media (max-width: 720px) {
  .aprob-row { flex-wrap: wrap; gap: 14px 0; }
  .aprob-line { display: none; }
  .aprob-cell { flex: 0 0 33.33%; }
  .aprob-actions { flex-wrap: wrap; }
}
</style>