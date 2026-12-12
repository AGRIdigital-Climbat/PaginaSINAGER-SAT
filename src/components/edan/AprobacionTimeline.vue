<template>
  <div class="aprob-card">
    <div class="aprob-bar">
      <span class="aprob-title">Flujo de aprobación</span>
      <span class="aprob-progress" :class="progresoClase">{{ globalChip }}</span>
    </div>

    <div v-if="cargando && !hayDatos" class="aprob-loading">
      <div class="loading-spinner" style="width:12px;height:12px;border-width:2px"></div>
      <span>Cargando…</span>
    </div>

    <div v-else class="aprob-row" role="list">
      <template v-for="(paso, i) in pasos" :key="paso.key">
        <div v-if="i > 0" class="aprob-line" :class="connectorClass(pasos[i - 1].key)" aria-hidden="true"></div>

        <div class="aprob-cell" :class="[stepClass(paso.key), { 'is-turno': pasoActivo === paso.key && !flujoCompleto }]" role="listitem">
          <div class="aprob-node" :title="estadoLabel(paso.key)">
            <svg v-if="estadoNivel(paso.key) === 'aprobado'" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <svg v-else-if="estadoNivel(paso.key) === 'observado'" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span v-else-if="esTurno(paso.key)" class="aprob-pulse"></span>
            <span v-else class="aprob-dot"></span>
          </div>
          <div class="aprob-txt">
            <span class="aprob-name">{{ paso.label }}</span>
            <span class="aprob-state" :title="motivoDe(paso.key) || estadoLabel(paso.key)">{{ estadoLabel(paso.key) }}</span>
            <span v-if="quien(paso.key)" class="aprob-who" :class="estadoNivel(paso.key) === 'observado' ? 'is-obs' : 'is-ok'">
              <svg v-if="estadoNivel(paso.key) === 'aprobado'" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
              <svg v-else width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
              {{ quien(paso.key) }}
            </span>
          </div>

          <!-- Turno pegado al nodo activo (Opción A): las acciones aparecen
               BAJO el nodo al que pertenecen, no en una fila suelta a la
               izquierda. Solo el nodo `pasoActivo` lleva este bloque. -->
          <div v-if="pasoActivo === paso.key && !flujoCompleto" class="aprob-cell-turno">
            <template v-if="accionVisible">
              <span class="aprob-turno-label">{{ labelDe(paso.key) }}:</span>
              <div class="aprob-turno-btns">
                <button
                  type="button"
                  class="btn btn-success aprob-btn"
                  :disabled="enviando"
                  @click="pedirConfirmacion(paso.key, true)"
                >
                  <span v-if="enviando && confirmacion?.aprobado" class="loading-spinner" style="width:10px;height:10px;border-width:2px"></span>
                  Aprobar
                </button>
                <button
                  v-if="paso.key !== 'ugr'"
                  type="button"
                  class="btn btn-danger aprob-btn"
                  :disabled="enviando"
                  @click="pedirConfirmacion(paso.key, false)"
                >
                  Devolver
                </button>
              </div>
            </template>
            <span v-else class="aprob-turno-readonly">
              <template v-if="esCorreccion">Te toca corregir — Espera: {{ nombresRoles(paso.key) }}</template>
              <template v-else>Espera: {{ nombresRoles(paso.key) }}</template>
            </span>
          </div>
        </div>
      </template>
    </div>

    <div v-if="motivoObservado" class="aprob-motivo" :title="motivoObservado">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px">
        <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span>{{ motivoObservado }}</span>
    </div>

    <!-- El bloque de turno ya se renderiza DENTRO del nodo activo (.aprob-cell-turno),
         pegado bajo su rótulo, en lugar de una fila suelta a la izquierda. -->

    <p v-if="error" class="aprob-error">{{ error }}</p>

    <div v-if="confirmacion" class="modal-overlay aprob-modal-overlay" @click.self="cerrarConfirmacion">
      <div class="confirm-modal aprob-modal">
        <div class="confirm-icon" :class="confirmacion.aprobado ? 'ok' : 'bad'">
          <svg v-if="confirmacion.aprobado" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
        </div>
        <h3 class="confirm-title">
          {{ confirmacion.aprobado ? '¿Aprobar' : '¿Devolver' }} {{ labelDe(confirmacion.paso) }}?
        </h3>
        <p class="confirm-text">
          EDAN <strong>#{{ idEdan }}</strong>.
          <template v-if="confirmacion.aprobado">Se marcará como aprobado y quedarán invalidados los niveles siguientes.</template>
          <template v-else>Se devolverá al nivel anterior para corrección.</template>
        </p>

        <div v-if="!confirmacion.aprobado" class="confirm-field">
          <label class="confirm-label" for="aprob-observacion">Motivo de la devolución <span class="req">*</span></label>
          <textarea
            id="aprob-observacion"
            v-model="observacionInput"
            class="form-input confirm-textarea"
            rows="3"
            placeholder="Describe qué debe corregir…"
            :disabled="enviando"
          ></textarea>
          <p v-if="observacionError" class="confirm-obs-error">{{ observacionError }}</p>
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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  edanV2Service,
  nivelAprobVacio,
  type AprobacionesEdan,
  type EstadoNivel,
  type PasoAprobacion
} from '../../api/edanV2'
import { catalogosService } from '../../api/catalogos'
import { useAuthStore } from '../../stores/auth'
import type { Rol } from '../../types'

const props = defineProps<{
  idEdan: number
  edanIdDepartamento?: number | null
  edanIdMunicipio?: number | null
}>()

type AlcancePaso = 'municipio' | 'departamento' | 'nacional'
type TipoPaso = 'turno' | 'correccion' | 'aprobado' | 'bloqueado'

interface PasoDef {
  key: PasoAprobacion
  label: string
  alcance: AlcancePaso
}

/* Cadena actual de la API v2: ugr → videci → alcalde → dgr. */
const pasos: PasoDef[] = [
  { key: 'ugr', label: 'UGR', alcance: 'municipio' },
  { key: 'videci', label: 'VIDECI', alcance: 'nacional' },
  { key: 'alcalde', label: 'Alcalde', alcance: 'municipio' },
  { key: 'dgr', label: 'DGR', alcance: 'departamento' }
]

const orden: PasoAprobacion[] = ['ugr', 'videci', 'alcalde', 'dgr']

/* Fallback por si el catálogo de roles no carga. VIDECI = Superadmin(1)/Admin(2),
 * ya no VIDECI Departamental(9) (antes con alcance departamental). */
const FALLBACK_ROLES: Record<PasoAprobacion, number[]> = {
  ugr: [4, 6],
  videci: [1, 2],
  alcalde: [8],
  dgr: [5]
}

const auth = useAuthStore()
const aprob = ref<AprobacionesEdan>({
  idEdan: null,
  estadoGlobal: '',
  aprobaciones: {
    ugr: nivelAprobVacio(),
    videci: nivelAprobVacio(),
    alcalde: nivelAprobVacio(),
    dgr: nivelAprobVacio()
  }
})
const roles = ref<Rol[]>([])
const cargando = ref(true)
const enviando = ref(false)
const error = ref('')
const confirmacion = ref<{ paso: PasoAprobacion; aprobado: boolean } | null>(null)
const observacionInput = ref('')
const observacionError = ref('')

const hayDatos = computed(() => aprob.value.idEdan != null || !!aprob.value.estadoGlobal)

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

function matchRoles(paso: PasoAprobacion): number[] {
  if (!roles.value.length) return FALLBACK_ROLES[paso]
  const hits = roles.value
    .filter((r) => {
      const n = norm(String(r.nombre || ''))
      if (paso === 'ugr') return n === 'ugr' || n.startsWith('ugr ')
      // VIDECI ahora lo ejercen Superadmin/Admin (antes VIDECI Departamental).
      if (paso === 'videci') return n === 'superadmin' || n === 'superadministrador' || n === 'admin' || n === 'administrador'
      if (paso === 'alcalde') return n.includes('alcalde')
      return n.includes('dgr') || n.includes('gobernaci')
    })
    .map((r) => r.id_rol)
  return hits.length ? [...new Set(hits)] : FALLBACK_ROLES[paso]
}

/**
 * Roles del nivel: primero los que embebe la API en `rol_aprobador` (fuente
 * autorizada: el servidor ya no restringe por rol, solo informa cuál corresponde);
 * si el nivel no trae roles, se resuelve contra el catálogo con fallback fijo.
 */
function rolesDelPaso(paso: PasoAprobacion): number[] {
  const api = aprob.value.aprobaciones[paso]?.rolAprobador ?? []
  const ids = [...new Set(api.map((r) => Number(r.idRol)).filter((n) => n > 0))]
  return ids.length ? ids : matchRoles(paso)
}

const rolesPorPaso = computed<Record<PasoAprobacion, number[]>>(() => ({
  ugr: rolesDelPaso('ugr'),
  videci: rolesDelPaso('videci'),
  alcalde: rolesDelPaso('alcalde'),
  dgr: rolesDelPaso('dgr')
}))

function rolPerteneceAlPaso(paso: PasoAprobacion): boolean {
  const idRol = auth.idRol
  if (idRol == null) return false
  return rolesPorPaso.value[paso].includes(idRol)
}

function geoCoincide(paso: PasoAprobacion): boolean {
  const def = pasos.find((p) => p.key === paso)
  if (!def) return false
  // VIDECI es de alcance nacional (Superadmin/Admin): sin verificación de territorio.
  if (def.alcance === 'nacional') return true
  if (def.alcance === 'municipio') {
    const userMun = auth.idMunicipio
    const edanMun = props.edanIdMunicipio
    if (userMun == null || edanMun == null) return false
    return Number(userMun) === Number(edanMun)
  }
  const userDep = auth.idDepartamento
  const edanDep = props.edanIdDepartamento
  if (userDep == null || edanDep == null) return false
  return Number(userDep) === Number(edanDep)
}

function puedeActuar(paso: PasoAprobacion): boolean {
  if (!esTurno(paso) && !(esCorreccion.value && pasoActivo.value === paso)) return false
  return rolPerteneceAlPaso(paso) && geoCoincide(paso)
}

function nombresRoles(paso: PasoAprobacion): string {
  if (paso === 'ugr') return 'UGR'
  const ids = rolesPorPaso.value[paso]
  const nombres = ids
    .map((id) => roles.value.find((r) => r.id_rol === id)?.nombre)
    .filter(Boolean) as string[]
  return nombres.length ? nombres.join(' / ') : ids.map((id) => `rol ${id}`).join(' / ')
}

/* ── estado_global: pendiente_{nivel} | observado_{nivel} | aprobado ── */

const globalNivel = computed<PasoAprobacion | null>(() => {
  const g = aprob.value.estadoGlobal
  if (!g || g === 'aprobado') return null
  const parts = g.split('_')
  const nivel = parts[parts.length - 1]
  return (orden as string[]).includes(nivel) ? (nivel as PasoAprobacion) : null
})

const flujoCompleto = computed(() => aprob.value.estadoGlobal === 'aprobado' && hayDatos.value)

const esCorreccion = computed(
  () => aprob.value.estadoGlobal.startsWith('observado') && globalNivel.value != null
)

const pasoActivo = computed<PasoAprobacion | null>(() => {
  if (flujoCompleto.value) return null
  return globalNivel.value
})

function esTurno(paso: PasoAprobacion): boolean {
  return pasoActivo.value === paso && !esCorreccion.value
}

const accionVisible = computed(
  () => pasoActivo.value != null && puedeActuar(pasoActivo.value)
)

function estadoNivel(key: PasoAprobacion): EstadoNivel {
  return aprob.value.aprobaciones[key]?.estado ?? 'pendiente'
}

function estadoDe(key: PasoAprobacion): TipoPaso {
  if (estadoNivel(key) === 'aprobado') return 'aprobado'
  if (estadoNivel(key) === 'observado') return 'correccion'
  if (pasoActivo.value === key) return esCorreccion.value ? 'correccion' : 'turno'
  return 'bloqueado'
}

function estadoLabel(key: PasoAprobacion): string {
  const e = estadoDe(key)
  switch (e) {
    case 'aprobado': return 'Aprobado'
    case 'correccion': return estadoNivel(key) === 'observado' ? 'Observado' : 'Corregir'
    case 'turno': return 'En espera'
    default: {
      const n = estadoNivel(key)
      if (n === 'espera_correccion') return 'Espera corrección'
      if (n === 'observado') return 'Observado'
      if (e === 'bloqueado' && aprob.value.estadoGlobal) return 'Pendiente'
      return 'Pendiente'
    }
  }
}

function stepClass(key: PasoAprobacion): Record<string, boolean> {
  const e = estadoDe(key)
  return {
    'is-aprobado': e === 'aprobado',
    'is-activo': e === 'turno',
    'is-correccion': e === 'correccion',
    'is-bloqueado': e === 'bloqueado'
  }
}

function connectorClass(prev: PasoAprobacion): string {
  const e = estadoDe(prev)
  if (e === 'aprobado') return 'is-done'
  if (e === 'turno' || e === 'correccion') return 'is-current'
  return ''
}

function labelDe(key: PasoAprobacion): string {
  return pasos.find((p) => p.key === key)?.label || key
}

function motivoDe(key: PasoAprobacion): string | null {
  const n = aprob.value.aprobaciones[key]
  if (n?.estado === 'observado' && n.observacion) return n.observacion
  if (esCorreccion.value && globalNivel.value !== key) {
    const obs = aprob.value.aprobaciones[globalNivel.value!]?.observacion
    if (obs) return obs
  }
  return null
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

function quien(key: PasoAprobacion): string {
  const n = aprob.value.aprobaciones[key]
  if (!n) return ''
  if (n.estado === 'aprobado') {
    const nom = n.usuarioAprobacion?.nombre || n.usuarioAprobacion?.usuario
    const f = fmtFecha(n.fechaAprobacion ?? n.fecha)
    if (nom && f) return `${nom} · ${f}`
    if (nom) return nom
    if (f) return f
    return ''
  }
  if (n.estado === 'observado') {
    const nom = n.usuarioDevolucion?.nombre || n.usuarioDevolucion?.usuario
    const f = fmtFecha(n.fechaDevolucion)
    if (nom && f) return `${nom} · ${f}`
    if (nom) return nom
    if (f) return f
    return ''
  }
  return ''
}

const motivoObservado = computed(() => {
  const nivel = orden.find((k) => estadoNivel(k) === 'observado')
  if (!nivel) return null
  return aprob.value.aprobaciones[nivel]?.observacion || null
})

const aprobadosCount = computed(
  () => pasos.filter((p) => estadoNivel(p.key) === 'aprobado').length
)

const globalChip = computed(() => {
  const g = aprob.value.estadoGlobal
  if (!g) return `${aprobadosCount.value}/4`
  if (g === 'aprobado') return 'Completado'
  const [tipo, nivel] = g.split('_')
  const label = nivel ? labelDe(nivel as PasoAprobacion) : ''
  if (tipo === 'observado') return `Observado: ${label}`
  if (tipo === 'pendiente') return `Espera: ${label}`
  if (tipo === 'espera_correccion') return `Corrección: ${label}`
  return `${aprobadosCount.value}/4`
})

const progresoClase = computed(() => {
  if (flujoCompleto.value) return 'ok'
  if (esCorreccion.value) return 'bad'
  if (aprobadosCount.value > 0) return 'mid'
  return ''
})

function pedirConfirmacion(paso: PasoAprobacion, aprobado: boolean) {
  if (!puedeActuar(paso)) return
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
    if (!motivo) {
      observacionError.value = 'El motivo es obligatorio para devolver.'
      return
    }
    observacionError.value = ''
  }

  enviando.value = true
  error.value = ''
  try {
    const motivo = aprobado ? null : observacionInput.value.trim()
    const res = await edanV2Service.setAprobacion(props.idEdan, paso, aprobado, motivo)
    aprob.value = res
    confirmacion.value = null
    observacionInput.value = ''
  } catch (e: any) {
    const detail = e.response?.data?.detail
    if (Array.isArray(detail)) {
      error.value = detail.map((d: any) => d.msg || JSON.stringify(d)).join(' · ')
    } else {
      error.value = typeof detail === 'string' ? detail : e.message || 'No se pudo actualizar.'
    }
  } finally {
    enviando.value = false
  }
}

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    aprob.value = await edanV2Service.getAprobaciones(props.idEdan)
  } catch (e: any) {
    error.value = e.response?.data?.detail || e.message || 'No se pudieron cargar las aprobaciones.'
  } finally {
    cargando.value = false
  }
}

onMounted(async () => {
  const results = await Promise.allSettled([cargar(), catalogosService.getRoles()])
  const r = results[1]
  if (r.status === 'fulfilled') roles.value = r.value
})
</script>

<style scoped>
.aprob-card {
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-md);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  padding: 10px 14px;
  margin-bottom: 14px;
}

.aprob-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}
.aprob-title {
  font-size: 12px;
  font-weight: 800;
  color: var(--gray-800);
  letter-spacing: 0.01em;
}
.aprob-progress {
  font-size: 11px;
  font-weight: 800;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--gray-100);
  color: var(--gray-600);
}
.aprob-progress.mid {
  background: var(--warning-light);
  color: var(--warning);
}
.aprob-progress.bad {
  background: var(--danger-light);
  color: var(--danger);
}
.aprob-progress.ok {
  background: var(--success-light);
  color: var(--success);
}

.aprob-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--gray-500);
  padding: 4px 0;
}

.aprob-row {
  display: flex;
  align-items: flex-start;
}

.aprob-line {
  flex: 1 1 0;
  min-width: 10px;
  height: 2px;
  margin-top: 12px; /* alinea el conector con el centro del nodo (26px/2) */
  background: var(--gray-200);
  border-radius: 2px;
}
.aprob-line.is-done {
  background: var(--success);
}
.aprob-line.is-current {
  background: linear-gradient(90deg, var(--success), var(--gray-200));
}

.aprob-cell {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.aprob-cell.is-bloqueado {
  opacity: 0.45;
}

.aprob-node {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--gray-100);
  color: var(--gray-400);
  border: 2px solid var(--gray-200);
  flex-shrink: 0;
}
.aprob-cell.is-aprobado .aprob-node {
  background: var(--success);
  border-color: var(--success);
  color: #fff;
}
.aprob-cell.is-activo .aprob-node {
  background: var(--warning-light);
  border-color: var(--warning);
  color: var(--warning);
  box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.16);
}
.aprob-cell.is-correccion .aprob-node {
  background: var(--danger-light);
  border-color: var(--danger);
  color: var(--danger);
  box-shadow: 0 0 0 3px rgba(220, 53, 69, 0.12);
}

.aprob-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--gray-300);
}
.aprob-pulse {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--warning);
  animation: aprobPulse 1.4s ease-in-out infinite;
}
@keyframes aprobPulse {
  0%, 100% { transform: scale(0.85); opacity: 0.7; }
  50% { transform: scale(1.15); opacity: 1; }
}

.aprob-txt {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
}
.aprob-name {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--gray-800);
  line-height: 1.2;
}
.aprob-state {
  font-size: 10px;
  font-weight: 600;
  color: var(--gray-400);
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 84px;
}
.aprob-cell.is-aprobado .aprob-state {
  color: var(--success);
}
.aprob-cell.is-activo .aprob-state {
  color: var(--warning);
}
.aprob-cell.is-correccion .aprob-state {
  color: var(--danger);
}
.aprob-who {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 9.5px;
  font-weight: 500;
  color: var(--gray-400);
  line-height: 1.2;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 96px;
}
.aprob-who.is-ok {
  color: var(--success);
}
.aprob-who.is-obs {
  color: var(--danger);
}

.aprob-motivo {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 8px;
  padding: 6px 9px;
  border-radius: 7px;
  background: var(--danger-light);
  color: var(--danger);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.35;
}
.aprob-motivo span {
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.aprob-cell-turno {
  width: 100%;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed var(--gray-200);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.aprob-turno-label {
  font-size: 10.5px;
  font-weight: 700;
  color: var(--gray-600);
}
.aprob-turno-btns {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.aprob-turno-readonly {
  font-size: 10px;
  font-weight: 600;
  color: var(--gray-400);
  line-height: 1.3;
}
.aprob-btn {
  font-size: 11.5px;
  font-weight: 700;
  padding: 5px 12px;
  border-radius: 7px;
  line-height: 1.2;
}

.aprob-error {
  margin-top: 8px;
  font-size: 11px;
  color: var(--danger);
  font-weight: 600;
  text-align: center;
}

.aprob-modal-overlay {
  z-index: 1100;
}
.aprob-modal {
  max-width: 360px;
}
.confirm-icon.ok {
  background: var(--success-light);
  color: var(--success);
}
.confirm-icon.bad {
  background: var(--danger-light);
  color: var(--danger);
}
.confirm-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--gray-900);
  margin: 0 0 6px;
}
.confirm-text {
  font-size: 13px;
  color: var(--gray-600);
  line-height: 1.45;
  margin: 0;
}
.confirm-field {
  margin-top: 12px;
  text-align: left;
}
.confirm-label {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: var(--gray-700);
  margin-bottom: 4px;
}
.confirm-label .req {
  color: var(--danger);
}
.confirm-textarea {
  width: 100%;
  resize: vertical;
  min-height: 64px;
  font-size: 13px;
}
.confirm-obs-error {
  font-size: 11px;
  font-weight: 600;
  color: var(--danger);
  margin: 4px 0 0;
}
.confirm-actions {
  display: flex;
  gap: 8px;
  justify-content: center;
  margin-top: 14px;
}
.confirm-actions .btn {
  min-width: 100px;
  justify-content: center;
}

@media (max-width: 640px) {
  .aprob-row {
    flex-wrap: wrap;
    justify-content: center;
    gap: 6px 0;
  }
  .aprob-line {
    display: none;
  }
  .aprob-cell {
    width: 46%;
    justify-content: center;
  }
  .aprob-cell-turno {
    justify-content: center;
    text-align: center;
    align-items: center;
  }
}
</style>
