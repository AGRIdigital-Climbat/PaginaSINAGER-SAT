<template>
  <div class="br-page">
    <!-- ═══════ ENCABEZADO ═══════ -->
    <div class="page-head">
      <div>
        <span class="br-eyebrow">RIDA · Mi bandeja</span>
        <h1 class="page-title">{{ perfil?.titulo || 'Mi bandeja' }}</h1>
        <p class="page-subtitle">{{ perfil?.descripcion }}</p>
      </div>
      <div class="page-head-actions">
        <span v-if="perfil" class="br-rol-chip">{{ perfil.nombre }}</span>
        <button type="button" class="btn btn-ghost" :disabled="cargando" @click="cargar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
          Actualizar
        </button>
      </div>
    </div>

    <!-- ═══════ ALCANCE ═══════ -->
    <div class="br-scope">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
      <span>{{ alcanceTexto }}</span>
      <span v-if="!completo && !bloqueo" class="br-scope-nota">
        Vista parcial: se muestran {{ filas.length }} de {{ totalAlcance }}.
      </span>
    </div>

    <!-- ═══════ AVISOS ═══════ -->
    <div v-if="store.mensaje" class="sol-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="sol-alert">{{ store.error }}</div>
    <div v-if="bloqueo" class="sol-alert">{{ bloqueo }}</div>

    <!-- ═══════ GUÍA DE RESPONSABILIDADES ═══════ -->
    <div v-if="perfil && !bloqueo" class="br-guia">
      <h2>¿Qué te toca hacer?</h2>
      <ul>
        <li v-for="(r, i) in perfil.responsabilidades" :key="i">{{ r }}</li>
      </ul>
    </div>

    <!-- ═══════ KPIs ═══════ -->
    <div v-if="perfil && !bloqueo" class="br-kpis">
      <RidaKpiCard
        v-for="k in kpis"
        :key="k.label"
        :label="k.label"
        :value="k.value"
        :tone="k.tone"
        :icon="k.icon"
        compact
      />
    </div>

    <!-- ═══════ SECCIONES ═══════ -->
    <template v-if="!bloqueo">
      <div v-if="cargando && !filas.length" class="sol-vacio-inline">Cargando solicitudes…</div>

      <div v-else-if="!secciones.length" class="sol-vacio">
        <strong>No hay nada pendiente para tu rol</strong>
        <p>Cuando existan solicitudes que requieran tu acción aparecerán en esta bandeja.</p>
      </div>

      <template v-else>
        <section v-for="sec in secciones" :key="sec.key" class="br-seccion">
        <header class="br-seccion-head">
          <div>
            <h2>{{ sec.titulo }}</h2>
            <p>{{ sec.desc }}</p>
          </div>
          <span class="br-count">{{ sec.filas.length }}</span>
        </header>

        <div v-if="!sec.filas.length" class="br-seccion-vacia">Sin registros por ahora.</div>

        <div v-else class="sol-tabla-wrap">
          <table class="sol-tabla">
            <thead>
              <tr>
                <th>Solicitud</th>
                <th>Modalidad</th>
                <th>Municipio</th>
                <th>Etapa</th>
                <th>Inicio</th>
                <th class="sol-th-accion">Acción</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in listaSec(sec)" :key="s.idSolicitud" :class="{ 'sol-tr-turno': aMiTurno(s) }">
                <td>
                  <strong class="sol-codigo">#{{ s.idSolicitud }}</strong>
                  <span v-if="s.observaciones" class="sol-obs">{{ recorte(s.observaciones) }}</span>
                </td>
                <td>{{ s.nombreModalidad || '—' }}</td>
                <td>
                  {{ s.nombreMunicipio || '—' }}
                  <span class="sol-sub">{{ s.nombreDepartamento || '' }}</span>
                </td>
                <td>
                  <span class="sol-badge" :class="`sol-badge--${tonoEtapa(s.etapa)}`">{{ etiquetaEtapa(s.etapa) }}</span>
                  <span v-if="aMiTurno(s)" class="sol-badge sol-badge--turno">Tu turno</span>
                </td>
                <td class="sol-fecha">{{ fecha(s.fechaInicio) }}</td>
                <td class="sol-td-accion">
                  <div class="sol-acciones">
                    <template v-if="aMiTurno(s)">
                      <button type="button" class="btn btn-sm btn-success" :disabled="store.transicionando" title="Aprueba tu nivel de la cadena" @click="aprobar(s)">
                        Aprobar
                      </button>
                      <button
                        v-if="puedeDevolver(s)"
                        type="button"
                        class="btn btn-sm btn-ghost"
                        :disabled="store.transicionando"
                        title="Devuelve el expediente al nivel anterior con un motivo"
                        @click="pedirDevolver(s)"
                      >
                        Devolver
                      </button>
                    </template>
                    <button
                      v-for="a in accionesDe(s)"
                      :key="a.key"
                      type="button"
                      class="btn btn-sm"
                      :class="claseBoton(a.variante)"
                      :disabled="store.transicionando"
                      :title="a.ayuda"
                      @click="ejecutarAccion(s, a)"
                    >
                      {{ a.label }}
                    </button>
                    <button type="button" class="btn btn-sm btn-primary" @click="abrir(s)">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                      Abrir
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-if="sec.filas.length > MAX_FILAS" class="br-mas">
            Mostrando las primeras {{ MAX_FILAS }} de {{ sec.filas.length }}. Abre el listado para ver todas.
          </div>
        </div>
        </section>
      </template>
    </template>

    <!-- ═══════ MODAL: MOTIVO (observar / rechazar / devolver) ═══════ -->
    <Transition name="sol-fade">
      <div v-if="pendiente" class="br-modal-overlay" @click.self="cerrarPendiente">
        <div class="br-modal">
          <div class="br-modal-head">
            <h3>{{ tituloPendiente }}</h3>
            <button class="br-modal-close" title="Cerrar" @click="cerrarPendiente">✕</button>
          </div>
          <div class="br-modal-body">
            <p class="br-modal-note">{{ notaPendiente }}</p>
            <template v-if="pendiente.tipo === 'visacion' || pendiente.accion?.requiereObservaciones">
              <label class="br-field-label" for="br-obs">Motivo <b>*</b></label>
              <textarea
                id="br-obs"
                v-model.trim="obs"
                rows="3"
                class="input br-textarea"
                placeholder="Describe el motivo (qué debe corregirse)"
              ></textarea>
              <span class="br-help" :class="{ 'br-help--error': obs.length > 0 && !obsValido }">
                {{ obs.length }}/{{ OBS_MIN }} caracteres mínimo
              </span>
            </template>
            <template v-if="archivoRequerido">
              <label class="br-field-label" for="br-archivo">Informe de validación (PDF) <b>*</b></label>
              <input
                id="br-archivo"
                type="file"
                accept="application/pdf"
                class="input"
                @change="archivo = ($event.target as HTMLInputElement).files?.[0] ?? null"
              />
            </template>
          </div>
          <div class="br-modal-foot">
            <button type="button" class="btn btn-ghost" :disabled="store.transicionando" @click="cerrarPendiente">Cancelar</button>
            <button type="button" class="btn btn-danger" :disabled="!puedeConfirmarPendiente || store.transicionando" @click="confirmarPendiente">
              {{ store.transicionando ? 'Procesando…' : 'Confirmar' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useSolicitudesStore } from '../../stores/solicitudes'
import { ayudaHumanitariaService } from '../../api/ayudaHumanitaria'
import RidaKpiCard from '../rida/RidaKpiCard.vue'
import {
  accionesDisponibles,
  esMiTurno,
  esModalidadAyudaHumanitaria,
  estadoNiveles,
  etiquetaEtapa,
  fecha,
  tonoEtapa
} from '../../utils/solicitudes'
import type { AccionDef, EstadoNivel } from '../../utils/solicitudes'
import type { NivelAprobacionSolicitud, Solicitud } from '../../types/solicitud'
import { perfilBandeja, type CapacidadRida } from '../../utils/bandejasRida'

const props = withDefaults(defineProps<{ rol?: number }>(), { rol: 0 })

const router = useRouter()
const auth = useAuthStore()
const store = useSolicitudesStore()

const rolEfectivo = computed(() => (props.rol > 0 ? props.rol : Number(auth.idRol ?? 0)))
const perfil = computed(() => perfilBandeja(rolEfectivo.value))

const filas = ref<Solicitud[]>([])
const totalAlcance = ref(0)
const completo = ref(false)
const cargando = ref(false)
const bloqueo = ref('')

const MAX_FILAS = 25
const OBS_MIN = 10

type Pendiente =
  | { tipo: 'transicion'; s: Solicitud; accion: AccionDef }
  | { tipo: 'visacion'; s: Solicitud; nivel: NivelAprobacionSolicitud }
const pendiente = ref<Pendiente | null>(null)
const obs = ref('')
const archivo = ref<File | null>(null)
const obsValido = computed(() => obs.value.trim().length >= OBS_MIN)
const archivoRequerido = computed(() => {
  const p = pendiente.value
  return p?.tipo === 'transicion' && !!p.accion.requiereArchivo &&
    !esModalidadAyudaHumanitaria(p.s.idModalidad)
})
const puedeConfirmarPendiente = computed(
  () => (!pendiente.value || obsValido.value) && (!archivoRequerido.value || !!archivo.value)
)

/* ═══ Carga ═══ */
async function cargarFilas() {
  const r = await store.listarFilas({ todos: true, limit: 500 })
  filas.value = r.rows
  totalAlcance.value = r.total
  completo.value = r.completo
  bloqueo.value = r.bloqueo
}

async function cargar() {
  store.limpiarAvisos()
  cargando.value = true
  await Promise.all([store.cargarCatalogos(), store.cargarCadenas()])
  await cargarFilas()
  cargando.value = false
}

/* ═══ Alcance ═══ */
const alcanceTexto = computed(() => {
  const rol = rolEfectivo.value
  if ([6, 7, 8].includes(rol)) {
    return auth.municipioNombre ? `Alcance: municipio de ${auth.municipioNombre}` : 'Alcance: tu municipio'
  }
  if ([5, 9].includes(rol)) {
    return auth.departamentoNombre ? `Alcance: departamento de ${auth.departamentoNombre}` : 'Alcance: tu departamento'
  }
  return 'Alcance: nacional (todas las solicitudes)'
})

/* ═══ Estado por fila ═══ */
function cadena(s: Solicitud) {
  return store.cadenaDe(s.idModalidad)
}
function aMiTurno(s: Solicitud): boolean {
  if (esModalidadAyudaHumanitaria(s.idModalidad)) {
    return String(s.etapa).toUpperCase() === 'EN_APROBACION' && [3, 9].includes(rolEfectivo.value)
  }
  return esMiTurno(s, rolEfectivo.value, cadena(s))
}
function accionesDe(s: Solicitud): AccionDef[] {
  return accionesDisponibles(s.etapa, rolEfectivo.value)
}
function nivelesDe(s: Solicitud): EstadoNivel[] {
  return estadoNiveles(s, rolEfectivo.value, undefined, cadena(s))
}
function puedeDevolver(s: Solicitud): boolean {
  if (esModalidadAyudaHumanitaria(s.idModalidad)) {
    return String(s.etapa).toUpperCase() === 'EN_APROBACION' && [3, 9].includes(rolEfectivo.value)
  }
  return nivelesDe(s).some((n) => n.esSuNivel && n.puedeDevolver)
}
/** Nivel propio que espera aprobación (roles con más de un nivel: 9 y 15). */
function nivelDe(s: Solicitud): NivelAprobacionSolicitud | null {
  return nivelesDe(s).find((n) => n.esSuNivel && n.puedeActuar)?.key ?? null
}

/** Nivel propio que puede devolver en este momento. */
function nivelDevolver(s: Solicitud): NivelAprobacionSolicitud | null {
  return nivelesDe(s).find((n) => n.esSuNivel && n.puedeDevolver)?.key ?? null
}

/* ═══ Secciones por capacidad ═══ */
interface SeccionSpec {
  key: string
  titulo: string
  desc: string
  /** `null` = reclama lo que quede tras las secciones anteriores. */
  etapas: string[] | null
  soloTurno?: boolean
  seguimiento?: boolean
  tone: 'gray' | 'purple' | 'warning' | 'info' | 'success'
  icon: string
}

const ICONO_TOTAL =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>'
const ICONO_RELOJ =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
const ICONO_CHECK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
const ICONO_OJO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>'

const GESTION: SeccionSpec[] = [
  { key: 'g-enviada', titulo: 'Enviadas', desc: 'Ya salieron a validación departamental; sólo seguimiento.', etapas: ['ENVIADA'], tone: 'info', icon: ICONO_OJO },
  { key: 'g-resto', titulo: 'En trámite institucional', desc: 'Siguen su curso en la cadena de 7 niveles.', etapas: null, seguimiento: true, tone: 'info', icon: ICONO_OJO }
]

const REVISION: SeccionSpec[] = [
  { key: 'r-enviada', titulo: 'Enviadas por validar', desc: 'Adjunta el informe PDF y valida (o inicia el flujo AH).', etapas: ['ENVIADA'], tone: 'warning', icon: ICONO_RELOJ },
  { key: 'r-aprobacion', titulo: 'En aprobación', desc: 'Cadena de 7 niveles: aprueba o devuelve tu visación.', etapas: ['EN_APROBACION'], tone: 'warning', icon: ICONO_RELOJ },
  { key: 'r-resto', titulo: 'Aprobadas y cierre', desc: 'Sigue el resultado de las visaciones.', etapas: null, seguimiento: true, tone: 'info', icon: ICONO_OJO }
]

const VISACION: SeccionSpec[] = [
  { key: 'v-turno', titulo: 'A mi turno', desc: 'Solicitudes en aprobación que esperan tu visación.', etapas: null, soloTurno: true, tone: 'purple', icon: ICONO_CHECK }
]

const CONSULTA: SeccionSpec[] = [
  { key: 'c-todas', titulo: 'Solicitudes en mi alcance', desc: 'Todas las solicitudes visibles para tu rol.', etapas: null, tone: 'gray', icon: ICONO_OJO }
]

const secciones = computed<Array<SeccionSpec & { filas: Solicitud[] }>>(() => {
  const p = perfil.value
  if (!p) return []
  const caps = new Set<CapacidadRida>(p.capacidades)
  const specs: SeccionSpec[] = []
  if (caps.has('visacion')) specs.push(...VISACION)
  if (caps.has('gestion')) specs.push(...GESTION)
  if (caps.has('revision')) specs.push(...REVISION)
  if (caps.has('consulta')) specs.push(...CONSULTA)

  const reclamadas = new Set<number>()
  const out: Array<SeccionSpec & { filas: Solicitud[] }> = []
  for (const sp of specs) {
    const lista = filas.value.filter((s) => {
      if (reclamadas.has(s.idSolicitud)) return false
      if (sp.soloTurno) return aMiTurno(s)
      if (sp.etapas === null) return true
      return sp.etapas.includes(String(s.etapa).toUpperCase())
    })
    lista.forEach((s) => reclamadas.add(s.idSolicitud))
    if (sp.seguimiento && !lista.length) continue
    out.push({ ...sp, filas: lista })
  }
  return out
})

const kpis = computed(() => {
  const arr: { label: string; value: number; tone: 'gray' | 'purple' | 'warning' | 'info' | 'success'; icon: string }[] = [
    { label: 'En mi alcance', value: totalAlcance.value, tone: 'gray', icon: ICONO_TOTAL }
  ]
  for (const sec of secciones.value) {
    if (sec.seguimiento) continue
    arr.push({ label: sec.titulo, value: sec.filas.length, tone: sec.tone, icon: sec.icon })
  }
  return arr.slice(0, 5)
})

function listaSec(sec: { filas: Solicitud[] }): Solicitud[] {
  return sec.filas.slice(0, MAX_FILAS)
}

/* ═══ Acciones ═══ */
async function correr(fn: () => Promise<unknown>) {
  await fn()
  await cargarFilas()
}

function ejecutarAccion(s: Solicitud, a: AccionDef) {
  const ayuda = esModalidadAyudaHumanitaria(s.idModalidad)
  if (a.key === 'validar' && ayuda) {
    void correr(() => store.iniciarAprobacionAyuda(s.idSolicitud))
    return
  }
  if (a.requiereObservaciones || (a.requiereArchivo && !ayuda)) {
    obs.value = ''
    archivo.value = null
    pendiente.value = { tipo: 'transicion', s, accion: a }
    return
  }
  void correr(() => store.transicionar(s.idSolicitud, a.key))
}

/** Nivel AH que espera decisión: el primero no aprobado de la cadena. */
async function nivelAyudaPendiente(s: Solicitud): Promise<string | null> {
  const maquina = await ayudaHumanitariaService.obtenerAprobacion(s.idSolicitud)
  return maquina.cadena.find((n) => maquina.niveles[n]?.estado !== 'aprobado') ?? null
}

async function aprobar(s: Solicitud) {
  if (esModalidadAyudaHumanitaria(s.idModalidad)) {
    const nivel = await nivelAyudaPendiente(s)
    if (!nivel) return
    await correr(() => store.aprobarNivelAyuda(s.idSolicitud, nivel, { aprobado: true }))
    return
  }
  const nivel = nivelDe(s)
  if (!nivel) return
  await correr(() => store.aprobarNivel(s.idSolicitud, nivel, { aprobado: true }))
}

async function pedirDevolver(s: Solicitud) {
  if (esModalidadAyudaHumanitaria(s.idModalidad)) {
    const nivel = await nivelAyudaPendiente(s)
    if (!nivel) return
    obs.value = ''
    pendiente.value = { tipo: 'visacion', s, nivel: nivel as NivelAprobacionSolicitud }
    return
  }
  const nivel = nivelDevolver(s)
  if (!nivel) return
  obs.value = ''
  pendiente.value = { tipo: 'visacion', s, nivel }
}

const tituloPendiente = computed(() => {
  const p = pendiente.value
  if (!p) return ''
  return p.tipo === 'transicion'
    ? `${p.accion.label} · Solicitud #${p.s.idSolicitud}`
    : `Devolver nivel · Solicitud #${p.s.idSolicitud}`
})

const notaPendiente = computed(() => {
  const p = pendiente.value
  if (!p) return ''
  return p.tipo === 'transicion'
    ? p.accion.ayuda
    : 'Tu nivel devuelve el expediente al nivel anterior como observado para su corrección.'
})

function cerrarPendiente() {
  if (store.transicionando) return
  pendiente.value = null
  archivo.value = null
}

async function confirmarPendiente() {
  const p = pendiente.value
  if (!p || !puedeConfirmarPendiente.value) return
  const motivo = obs.value.trim()
  const ayuda = esModalidadAyudaHumanitaria(p.s.idModalidad)
  if (p.tipo === 'transicion') {
    await correr(() => store.transicionar(p.s.idSolicitud, p.accion.key, motivo, archivo.value))
  } else if (ayuda) {
    await correr(() => store.aprobarNivelAyuda(p.s.idSolicitud, p.nivel, { aprobado: false, observacion: motivo }))
  } else {
    await correr(() => store.aprobarNivel(p.s.idSolicitud, p.nivel, { aprobado: false, observacion: motivo }))
  }
  pendiente.value = null
  archivo.value = null
}

function abrir(s: Solicitud) {
  router.push({ name: 'solicitud-detalle', params: { id: String(s.idSolicitud) } })
}

function claseBoton(v: AccionDef['variante']): string {
  return v === 'primary'
    ? 'btn-primary'
    : v === 'danger'
      ? 'btn-danger'
      : v === 'success'
        ? 'btn-success'
        : 'btn-secondary'
}

function recorte(t: string | null | undefined): string {
  const v = String(t ?? '').trim()
  return v.length > 60 ? `${v.slice(0, 60)}…` : v
}

onMounted(cargar)
</script>

<style scoped>
.br-page { display: flex; flex-direction: column; gap: 14px; }
.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.page-head-actions { display: flex; align-items: center; gap: 10px; }
.br-eyebrow { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: var(--rida); }
.page-title { font-size: 22px; font-weight: 800; color: var(--gray-800); margin: 2px 0 2px; }
.page-subtitle { font-size: 12.5px; color: var(--gray-500); margin: 0; max-width: 620px; }
.br-rol-chip {
  padding: 5px 12px;
  border-radius: 999px;
  background: var(--rida-light);
  color: var(--rida);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.br-scope {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  font-size: 12.5px;
  color: var(--gray-600);
}
.br-scope-nota { margin-left: auto; font-size: 11.5px; color: var(--warning); font-weight: 600; }

.sol-toast { border: 1px solid transparent; border-radius: var(--radius-md); padding: 10px 14px; font-size: 13px; }
.sol-toast.ok { background: #F0FDF4; border-color: #BBF7D0; color: #15803D; }
.sol-toast.error { background: #FEF2F2; border-color: #FECACA; color: #B91C1C; }
.sol-alert { background: #FEF2F2; border: 1px solid #FECACA; color: #B91C1C; border-radius: var(--radius-md); padding: 10px 14px; font-size: 13px; }

.br-guia {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-left: 3px solid var(--rida);
  border-radius: var(--radius-md);
  padding: 14px 18px;
}
.br-guia h2 { font-size: 13px; font-weight: 800; color: var(--gray-700); margin: 0 0 6px; text-transform: uppercase; letter-spacing: 0.4px; }
.br-guia ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 3px; }
.br-guia li { font-size: 12.5px; color: var(--gray-600); }

.br-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }

.br-seccion { background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); overflow: hidden; }
.br-seccion-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 14px 18px; }
.br-seccion-head h2 { font-size: 15px; font-weight: 800; color: var(--gray-800); margin: 0; }
.br-seccion-head p { font-size: 12.5px; color: var(--gray-500); margin: 2px 0 0; }
.br-count { flex-shrink: 0; min-width: 26px; height: 26px; padding: 0 8px; display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); font-size: 12px; font-weight: 800; }
.br-seccion-vacia { padding: 18px; font-size: 12.5px; color: var(--gray-400); border-top: 1px solid var(--gray-200); }
.br-mas { padding: 10px 18px; font-size: 11.5px; color: var(--gray-500); border-top: 1px solid var(--gray-200); }

.sol-tabla-wrap { overflow-x: auto; border-top: 1px solid var(--gray-200); }
.sol-tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
.sol-tabla thead th { text-align: left; padding: 11px 14px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; color: var(--gray-500); border-bottom: 1px solid var(--gray-200); white-space: nowrap; }
.sol-tabla tbody td { padding: 11px 14px; border-bottom: 1px solid var(--gray-200); color: var(--gray-700); vertical-align: middle; }
.sol-tabla tbody tr:last-child td { border-bottom: none; }
.sol-tabla tbody tr:hover { background: var(--rida-light); }
.sol-codigo { color: var(--gray-800); white-space: nowrap; }
.sol-obs { display: block; font-size: 11.5px; color: var(--gray-500); margin-top: 2px; }
.sol-sub { display: block; font-size: 11.5px; color: var(--gray-400); }
.sol-fecha { color: var(--gray-500); white-space: nowrap; }
.sol-th-accion, .sol-td-accion { text-align: right; }
.sol-td-accion { white-space: nowrap; }
.sol-acciones { display: inline-flex; gap: 6px; align-items: center; justify-content: flex-end; }

.sol-badge { display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.02em; white-space: nowrap; }
.sol-badge--neutral { background: var(--gray-100); color: var(--gray-600); }
.sol-badge--info { background: #DBEAFE; color: #1D4ED8; }
.sol-badge--warning { background: #FEF3C7; color: #92400E; }
.sol-badge--success { background: #DCFCE7; color: #15803D; }
.sol-badge--danger { background: #FEE2E2; color: #B91C1C; }
.sol-badge--turno { background: var(--purple-light); color: var(--purple); margin-left: 6px; }
.sol-tr-turno td { background: #FAF5FF; }
.sol-tr-turno:hover td { background: var(--purple-light); }

.sol-vacio, .sol-vacio-inline { background: var(--white); border: 1px solid var(--gray-200); border-radius: 10px; text-align: center; }
.sol-vacio { padding: 28px 20px; }
.sol-vacio strong { display: block; font-size: 14px; color: var(--gray-700); margin-bottom: 4px; }
.sol-vacio p { font-size: 13px; color: var(--gray-500); margin: 0; }
.sol-vacio-inline { padding: 22px; font-size: 13px; color: var(--gray-500); }

/* Modal de motivo */
.br-modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); display: flex; align-items: center; justify-content: center; z-index: 1200; padding: 20px; }
.br-modal { width: 100%; max-width: 460px; background: var(--white); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg, 0 20px 40px rgba(0,0,0,0.2)); overflow: hidden; }
.br-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 18px; border-bottom: 1px solid var(--gray-200); }
.br-modal-head h3 { font-size: 15px; font-weight: 800; color: var(--gray-800); margin: 0; }
.br-modal-close { border: none; background: transparent; font-size: 16px; color: var(--gray-400); cursor: pointer; line-height: 1; }
.br-modal-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; }
.br-modal-note { margin: 0 0 4px; font-size: 12.5px; color: var(--gray-500); line-height: 1.5; }
.br-field-label { font-size: 12px; font-weight: 700; color: var(--gray-600); }
.br-field-label b { color: var(--danger); }
.br-textarea { width: 100%; padding: 9px 12px; font-size: 13px; font-family: inherit; border: 1px solid var(--gray-200); border-radius: var(--radius-md); resize: vertical; color: var(--gray-800); }
.br-textarea:focus { border-color: var(--primary); outline: none; box-shadow: 0 0 0 3px var(--primary-100); }
.br-help { font-size: 11.5px; color: var(--gray-400); }
.br-help--error { color: #B91C1C; font-weight: 600; }
.br-modal-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 14px 18px; border-top: 1px solid var(--gray-200); }

.sol-fade-enter-active, .sol-fade-leave-active { transition: opacity 0.15s ease; }
.sol-fade-enter-from, .sol-fade-leave-to { opacity: 0; }

@media (max-width: 768px) {
  .br-scope-nota { margin-left: 0; }
}
</style>
