<template>
  <div class="sol-page">
    <!-- ═══════ CABECERA ═══════ -->
    <div class="sol-hero">
      <div class="hero-top">
        <div>
          <button type="button" class="hero-back" @click="volver">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="15 18 9 12 15 6"/></svg>
            Solicitudes de ayuda
          </button>
          <h1 class="hero-title">
            {{ codigo }}
            <span class="sol-badge" :class="`sol-badge--${tonoEtapa(etapa)}`">{{ etiquetaEtapa(etapa) }}</span>
          </h1>
          <p class="hero-sub">
            {{ s?.nombreModalidad || 'Modalidad no definida' }}
            <span v-if="s?.nombreMunicipio"> · {{ s.nombreMunicipio }}</span>
            <span v-if="s?.nombreDepartamento"> · {{ s.nombreDepartamento }}</span>
          </p>
        </div>

        <dl class="hero-meta">
          <div class="hero-meta-item">
            <dt>Familias</dt>
            <dd>{{ familiasConNecesidad || '—' }}</dd>
          </div>
          <div class="hero-meta-item">
            <dt>Localidades</dt>
            <dd>{{ idsFormulario.length || '—' }}</dd>
          </div>
          <div class="hero-meta-item">
            <dt>Inicio</dt>
            <dd>{{ fecha(s?.fechaInicio) }}</dd>
          </div>
          <div v-if="s?.fechaCierre" class="hero-meta-item">
            <dt>Cierre</dt>
            <dd>{{ fecha(s.fechaCierre) }}</dd>
          </div>
        </dl>
      </div>
      <ProcesoSolicitud :etapa="etapa" />
    </div>

    <div v-if="store.mensaje" class="sol-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="sol-alert">{{ store.error }}</div>

    <!-- ===== RESUMEN DEL EXPEDIENTE ===== -->
    <section class="sol-resumen">
      <div class="sol-res-kpi">
        <span class="sol-kpi-label">Familias</span>
        <span class="sol-kpi-valor">{{ familiasConNecesidad || '—' }}</span>
        <span class="sol-kpi-pie">con necesidad registrada</span>
      </div>
      <div class="sol-res-kpi">
        <span class="sol-kpi-label">Necesidades</span>
        <span class="sol-kpi-valor">{{ store.necesidadesFormulario.length || '—' }}</span>
        <span class="sol-kpi-pie">{{ articulosDistintos }} artículos distintos</span>
      </div>
      <div class="sol-res-kpi">
        <span class="sol-kpi-label">Unidades</span>
        <span class="sol-kpi-valor">{{ unidadesNecesidad || '—' }}</span>
      </div>
      <div class="sol-res-kpi">
        <span class="sol-kpi-label">Modalidad</span>
        <span class="sol-kpi-valor sol-kpi-valor--txt">{{ nombreModalidad || '—' }}</span>
      </div>
      <div class="sol-res-kpi">
        <span class="sol-kpi-label">Validación</span>
        <span class="sol-kpi-valor">{{ nivelesAprobados }}/{{ niveles.length }}</span>
        <div class="sol-bar"><div class="sol-bar-fill sol-bar-fill--ok" :style="{ width: `${pctAprobaciones}%` }"></div></div>
      </div>
    </section>

    <!-- ===== ACCIONES DE LA ETAPA ===== -->
    <div v-if="acciones.length || puedeEliminar" class="sol-acciones">
      <button
        v-for="a in acciones"
        :key="a.key"
        type="button"
        class="btn"
        :class="claseBoton(a.variante)"
        :disabled="store.transicionando"
        @click="pedirAccion(a)"
      >
        {{ a.label }}
      </button>
      <button
        v-if="puedeEliminar"
        type="button"
        class="btn btn-danger-outline"
        :disabled="store.cargando"
        @click="confirmarEliminar"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
        Eliminar
      </button>
      <span v-if="!acciones.length && !puedeEliminar" class="sol-acciones-sub">
        Sin acciones disponibles para tu rol en esta etapa.
      </span>
    </div>

    <!-- ===== FLUJO DE APROBACIÓN (7 niveles) ===== -->
    <section v-if="s" class="sol-flujo">
      <AprobacionAyudaTimeline v-if="esAyuda" :id-solicitud="id" />
      <AprobacionSolicitudTimeline v-else :id-solicitud="id" />
    </section>

    <!-- ===== PESTAÑAS DEL EXPEDIENTE ===== -->
    <!-- ===== ARTICULOS DEL MOTOR DE CALCULO (ayuda humanitaria) ===== -->
    <section class="sol-resumen" v-if="s?.idEventoRida">
      <div style="width:100%">
        <h2 class="sec-titulo" style="margin-bottom:8px">Articulos calculados por el motor de calculo</h2>
        <p class="sec-sub" style="margin-bottom:10px">
          Resultado del expediente de ayuda humanitaria asociado a este evento (si existe).
        </p>
        <div v-if="motorCargando" class="sol-vacio-inline">Cargando articulos del motor...</div>
        <div v-else-if="motorError" class="sol-alert">{{ motorError }}</div>
        <div v-else-if="!motorArticulos.length" class="sol-vacio-inline">
          Aun no hay articulos calculados por el motor para este evento.
          <router-link :to="`/sinagersat/rida/evento/${s.idEventoRida}/ayuda-humanitaria`" class="btn btn-ghost btn-sm" style="margin-left:8px">
            Abrir motor de calculo
          </router-link>
        </div>
        <div v-else class="det-scroll">
          <table class="det-table">
            <thead>
              <tr>
                <th>Articulo</th>
                <th>Unidad</th>
                <th class="num">Cantidad</th>
                <th>Fuente</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in motorArticulos" :key="a.idArticulo">
                <td>{{ a.articulo }}</td>
                <td class="det-unidad">{{ a.unidad || '-' }}</td>
                <td class="num det-strong">{{ Number(a.cantidad).toLocaleString('es-BO', { maximumFractionDigits: 3 }) }}</td>
                <td>
                  <span v-if="a.fuente === 'manual'" class="det-fuente">manual</span>
                  <span v-else class="det-fuente" style="background:var(--success-light);color:var(--success)">motor</span>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-if="motorIdSolicitud" style="margin-top:8px;font-size:12px;color:var(--gray-500)">
            Expediente de ayuda: #{{ motorIdSolicitud }}
            <router-link :to="`/sinagersat/rida/evento/${s.idEventoRida}/ayuda-humanitaria`" class="btn btn-ghost btn-sm" style="margin-left:8px">
              Abrir motor de calculo
            </router-link>
          </div>
        </div>
      </div>
    </section>

    <DeterminacionNecesidades :id-solicitud="motorIdSolicitud" />

    <nav class="sol-indice" aria-label="Contenido del expediente">
      <ol class="sol-indice-lista" role="tablist">
        <li v-for="sec in SECCIONES" :key="sec.n" role="presentation">
          <button
            type="button"
            role="tab"
            class="sol-indice-btn"
            :class="{ 'sol-indice-btn--activo': activa === sec.n }"
            :aria-selected="activa === sec.n"
            :aria-controls="`sec-${sec.n}`"
            @click="irA(sec.n)"
          >
            <span class="sol-indice-num">{{ sec.n }}</span>
            <span class="sol-indice-txt">{{ sec.titulo }}</span>
          </button>
        </li>
      </ol>
    </nav>

    <div v-if="store.detalleCargando && !s" class="sol-vacio-inline">Cargando solicitud…</div>

    <!-- ===== 1 · NECESIDADES ===== -->
    <div v-else class="sol-doc">
      <section v-show="activa === 1" class="sec" id="sec-1" role="tabpanel">

        <header class="sec-head">
          <span class="sec-num">1</span>
          <div class="sec-titulos">
            <h2 class="sec-titulo">Necesidades de ayuda</h2>
            <p class="sec-sub">Qué pidió cada familia. Es el punto de partida de la validación departamental.</p>
          </div>
          <span class="sol-card-tag">
            {{ store.necesidadesCargando ? 'Cargando…' : `${store.necesidadesFormulario.length} registros` }}
          </span>
        </header>
        <ValidacionNecesidades
          v-if="idsFormulario.length"
          :id-formularios="idsFormulario"
          :id-solicitud-ayuda="motorIdSolicitud"
          @cargadas="store.setNecesidadesFormulario"
        />
        <p v-else class="sol-card sol-vacio-inline">El evento de la solicitud aún no tiene localidades registradas.</p>
      </section>

      <!-- ===== 2 · FAMILIAS ===== -->
      <section v-show="activa === 2" class="sec" id="sec-2" role="tabpanel">
        <header class="sec-head">
          <span class="sec-num">2</span>
          <div class="sec-titulos">
            <h2 class="sec-titulo">Familias solicitantes</h2>
            <p class="sec-sub">Familias e integrantes registrados en el formulario EDAN.</p>
          </div>
          <span v-if="familiasConNecesidad" class="sol-card-tag">{{ familiasConNecesidad }} en la solicitud</span>
        </header>
        <SolicitudDamnificados v-if="idsFormulario.length" :id-formularios="idsFormulario" />
        <p v-else class="sol-card sol-vacio-inline">El evento de la solicitud aún no tiene localidades registradas.</p>
      </section>

      <!-- ===== 3 · DOCUMENTOS DEL EDAN ===== -->
      <section v-show="activa === 3" class="sec" id="sec-3" role="tabpanel">
        <header class="sec-head">
          <span class="sec-num">3</span>
          <div class="sec-titulos">
            <h2 class="sec-titulo">Documentos del EDAN</h2>
            <p class="sec-sub">Soportes que ya existen en el formulario del damnificado.</p>
          </div>
        </header>
        <SolicitudDocumentosEdan
          v-if="idsFormulario.length"
          :id-formularios="idsFormulario"
          :nombre-modalidad="nombreModalidad"
        />
        <p v-else class="sol-card sol-vacio-inline">El evento de la solicitud aún no tiene localidades registradas.</p>
      </section>

      <!-- ===== 4 · LOGÍSTICA DE ENTREGA ===== -->
      <section v-show="activa === 4" class="sec" id="sec-4" role="tabpanel">
        <header class="sec-head">
          <span class="sec-num">4</span>
          <div class="sec-titulos">
            <h2 class="sec-titulo">Logística de entrega</h2>
            <p class="sec-sub">Orden de atención, preparación en almacén, despacho y recepción.</p>
          </div>
          <span class="sol-card-tag">No disponible</span>
        </header>
        <div class="sol-card sol-card--vacia">
          <p class="sol-vacio-inline">
            El backend todavía no expone orden de atención, almacén, inventario, despacho ni entrega.
            Cuando existan, aquí se verá el estado de preparación, salida y recepción de la ayuda.
          </p>
        </div>
      </section>

    </div>

    <!-- ═══════ MODAL TRANSICIÓN ═══════ -->
    <Transition name="sol-fade">
      <div v-if="accionAbierta" class="mi-modal-overlay" @click.self="cerrarAccion">
        <div class="mi-modal mi-modal--sm">
          <div class="mi-modal-head">
            <h3>{{ accionAbierta.label }}</h3>
            <button class="mi-modal-close" title="Cerrar" @click="cerrarAccion">✕</button>
          </div>
          <div class="mi-modal-body">
            <p class="mi-modal-note">{{ accionAbierta.ayuda }}</p>
            <div v-if="accionAbierta.requiereObservaciones" class="mi-field">
              <label class="mi-field-label" for="sol-obs-accion">
                Observaciones <b>*</b>
              </label>
              <textarea id="sol-obs-accion" v-model.trim="observaciones" rows="3" class="input" placeholder="Detalla el motivo"></textarea>
              <span class="mi-help" :class="{ 'mi-help--error': observaciones.length > 0 && !obsValido }">
                {{ observaciones.trim().length }}/{{ OBS_MIN }} caracteres mínimo
              </span>
            </div>
            <div v-if="archivoRequerido" class="mi-field">
              <label class="mi-field-label" for="sol-archivo-accion">
                Informe de validación (PDF) <b>*</b>
              </label>
              <input
                id="sol-archivo-accion"
                type="file"
                accept="application/pdf"
                class="input"
                @change="archivoAccion = ($event.target as HTMLInputElement).files?.[0] ?? null"
              />
            </div>
            <p v-if="accionError" class="mi-error">{{ accionError }}</p>
          </div>
          <div class="mi-modal-foot">
            <button class="btn btn-ghost" :disabled="store.transicionando" @click="cerrarAccion">Cancelar</button>
            <button
              class="btn"
              :class="accionAbierta.variante === 'danger' ? 'btn-danger' : 'btn-primary'"
              :disabled="!puedeConfirmar || store.transicionando"
              @click="ejecutarAccion"
            >
              {{ store.transicionando ? 'Procesando…' : accionAbierta.label }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- ═══════ MODAL DEVOLVER NIVEL ═══════ -->
    <Transition name="sol-fade">
      <div v-if="nivelObservar" class="mi-modal-overlay" @click.self="nivelObservar = null">
        <div class="mi-modal mi-modal--sm">
          <div class="mi-modal-head">
            <h3>Devolver desde {{ etiquetaNivel(nivelObservar) }}</h3>
            <button class="mi-modal-close" title="Cerrar" @click="nivelObservar = null">✕</button>
          </div>
          <div class="mi-modal-body">
            <p class="mi-modal-note" v-if="anteriorObservar">
              El expediente vuelve al nivel anterior
              (<strong>{{ anteriorObservar.label }}</strong>) como observado para su corrección,
              y tu nivel queda en espera de esa corrección. Los demás niveles no cambian.
            </p>
            <div class="mi-field">
              <label class="mi-field-label" for="sol-obs-nivel">Motivo de devolución <b>*</b></label>
              <textarea id="sol-obs-nivel" v-model.trim="obsNivel" rows="3" class="input" placeholder="Qué debe corregirse en el nivel anterior"></textarea>
              <span class="mi-help" :class="{ 'mi-help--error': obsNivel.length > 0 && !obsNivelValido }">
                {{ obsNivel.trim().length }}/{{ OBS_MIN }} caracteres mínimo
              </span>
            </div>
          </div>
          <div class="mi-modal-foot">
            <button class="btn btn-ghost" :disabled="store.transicionando" @click="nivelObservar = null">Cancelar</button>
            <button class="btn btn-danger" :disabled="!obsNivelValido || store.transicionando" @click="observarNivel">
              {{ store.transicionando ? 'Procesando…' : 'Devolver' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <ConfirmDialog />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSolicitudesStore } from '../stores/solicitudes'
import { useAuthStore } from '../stores/auth'
import { useConfirm } from '../composables/useConfirm'
import { solicitudesService } from '../api/solicitudes'
import { ridaEventosService } from '../api/ridaEventos'
import { ayudaHumanitariaService } from '../api/ayudaHumanitaria'
import SolicitudDamnificados from '../components/solicitudes/SolicitudDamnificados.vue'
import SolicitudDocumentosEdan from '../components/solicitudes/SolicitudDocumentosEdan.vue'
import ProcesoSolicitud from '../components/solicitudes/ProcesoSolicitud.vue'
import AprobacionSolicitudTimeline from '../components/solicitudes/AprobacionSolicitudTimeline.vue'
import AprobacionAyudaTimeline from '../components/ayuda/AprobacionAyudaTimeline.vue'
import ValidacionNecesidades from '../components/solicitudes/ValidacionNecesidades.vue'
import DeterminacionNecesidades from '../components/ayuda/DeterminacionNecesidades.vue'
import ConfirmDialog from '../components/motoria/ConfirmDialog.vue'
import {
  accionesDisponibles,
  esModalidadAyudaHumanitaria,
  codigoSolicitud,
  estadoNiveles,
  etiquetaEtapa,
  etiquetaNivel,
  fecha,
  puedeGestionarSolicitudes,
  tonoEtapa
} from '../utils/solicitudes'
import type { AccionDef } from '../utils/solicitudes'
import type { AprobacionSolicitud, NivelAprobacionSolicitud } from '../types/solicitud'

const route = useRoute()
const router = useRouter()
const store = useSolicitudesStore()
const auth = useAuthStore()
const { confirmar } = useConfirm()

/** El backend exige un motivo con contenido real en las acciones de rechazo/observación. */
const OBS_MIN = 10

const id = computed(() => Number(route.params.id))
const s = computed(() => store.solicitud)
const etapa = computed(() => s.value?.etapa ?? '')

/**
 * Formularios EDAN/RIDA de los que nacen los damnificados y los documentos.
 * El backend ya no liga la solicitud a un formulario (`id_formulario`): la
 * solicitud es por municipio/evento, así que se resuelven las localidades del
 * evento y se agregan sus formularios.
 */
const idsFormulario = ref<number[]>([])

/** Art��culos persistidos por el motor de cǭlculo (ayuda humanitaria), si existen. */
const motorArticulos = ref<any[]>([])
const motorCargando = ref(false)
const motorError = ref('')
const motorIdSolicitud = ref<number | null>(null)

async function cargarFormularios() {
  const det = s.value
  idsFormulario.value = []
  if (!det) return
  if (det.idFormulario) {
    idsFormulario.value = [det.idFormulario]
    return
  }
  if (!det.idEventoRida) return
  try {
    const locs = await ridaEventosService.listarLocalidades(det.idEventoRida)
    idsFormulario.value = [
      ...new Set(locs.map((l) => l.idFormulario).filter((v): v is number => v != null))
    ]
  } catch {
    idsFormulario.value = []
  }
}

/** Expediente legible: SOL-AAAA-000000. */
const codigo = computed(() => codigoSolicitud(id.value, s.value?.fechaInicio))

/** Familias con necesidades registradas; 0 mientras la bandeja no responde. */
const familiasConNecesidad = computed(
  () => new Set(store.necesidadesFormulario.map((n) => n.idFamilia).filter((f) => f != null)).size
)

/** Artículos distintos pedidos en el expediente, para el resumen. */
const articulosDistintos = computed(
  () => new Set(store.necesidadesFormulario.map((n) => n.idArticulo)).size
)

/** Unidades de medida usadas, para el resumen. */
const unidadesNecesidad = computed(() => {
  const u = new Set<string>()
  store.necesidadesFormulario.forEach((n) => {
    const v = n.unidadDeMedida?.trim()
    if (v) u.add(v)
  })
  return u.size
})

/** Índice del expediente: el orden en que se revisa, no el de las tablas. */
const SECCIONES = [
  { n: 1, titulo: 'Necesidades' },
  { n: 2, titulo: 'Familias' },
  { n: 3, titulo: 'Documentos' },
  { n: 4, titulo: 'Logística' }
] as const

/** Pestaña activa: solo se muestra la sección elegida, las demás quedan ocultas. */
const activa = ref<number>(1)

function irA(n: number) {
  activa.value = n
}

const nombreModalidad = computed(() => {
  const idModalidad = s.value?.idModalidad
  return store.modalidades.find((m: any) => m.idModalidad === idModalidad)?.nombre ?? null
})

/** Máquina de aprobaciones del backend (`GET …/{id}/aprobacion`, §6). `null` = degradar a flags. */
const aprobacion = ref<AprobacionSolicitud | null>(null)

const niveles = computed(() =>
  estadoNiveles(s.value, auth.idRol, etapa.value, store.cadenaDe(s.value?.idModalidad), aprobacion.value)
)
const nivelesAprobados = computed(() => niveles.value.filter((n) => n.aprobado).length)
const pctAprobaciones = computed(() =>
  niveles.value.length ? Math.round((nivelesAprobados.value / niveles.value.length) * 100) : 0
)

const esAyuda = computed(() => esModalidadAyudaHumanitaria(s.value?.idModalidad))
/** En AH el arranque del flujo se gestiona en su timeline (`POST /iniciar`). */
const acciones = computed(() =>
  accionesDisponibles(etapa.value, auth.idRol).filter((a) => !(esAyuda.value && a.key === 'validar'))
)


const puedeEliminar = computed(() => store.esBorrador && puedeGestionarSolicitudes(auth.idRol))

/* ── transición ── */
const accionAbierta = ref<AccionDef | null>(null)
const observaciones = ref('')
const archivoAccion = ref<File | null>(null)
const accionError = ref('')
const obsValido = computed(() => observaciones.value.trim().length >= OBS_MIN)
const archivoRequerido = computed(
  () => !!accionAbierta.value?.requiereArchivo && !esAyuda.value
)
const puedeConfirmar = computed(
  () =>
    (!accionAbierta.value?.requiereObservaciones || obsValido.value) &&
    (!archivoRequerido.value || !!archivoAccion.value)
)

function claseBoton(v: AccionDef['variante']): string {
  return v === 'primary'
    ? 'btn-primary'
    : v === 'danger'
      ? 'btn-danger'
      : v === 'success'
        ? 'btn-success'
        : 'btn-ghost'
}

async function ejecutar(a: AccionDef, obs: string | null): Promise<boolean> {
  if (esAyuda.value && a.key === 'validar') return store.iniciarAprobacionAyuda(id.value)
  return store.transicionar(id.value, a.key as any, obs, archivoAccion.value)
}

/**
 * Acciones que no piden observaciones (enviar, revisar, validar,
 * iniciar-aprobaciones, autorizar, cerrar) transicionan al primer clic, sin
 * diálogo. Solo las que exigen motivo (observar, rechazar) abren el modal.
 */
function pedirAccion(a: AccionDef) {
  if (!a.requiereObservaciones && !(a.requiereArchivo && !esAyuda.value)) {
    void ejecutar(a, null)
    return
  }
  accionAbierta.value = a
  observaciones.value = ''
  archivoAccion.value = null
  accionError.value = ''
}

function cerrarAccion() {
  if (store.transicionando) return
  accionAbierta.value = null
  observaciones.value = ''
  archivoAccion.value = null
  accionError.value = ''
}

async function ejecutarAccion() {
  const a = accionAbierta.value
  if (!a || !puedeConfirmar.value) return
  const ok = await ejecutar(a, observaciones.value.trim() || null)
  if (ok) cerrarAccion()
  else accionError.value = store.error
}

/* ── aprobaciones ── */
const nivelObservar = ref<NivelAprobacionSolicitud | null>(null)
const obsNivel = ref('')
const obsNivelValido = computed(() => obsNivel.value.trim().length >= OBS_MIN)

/** Nivel al que vuelve la devolución en curso (el anterior en la cadena). */
const anteriorObservar = computed(() => {
  const propio = niveles.value.find((x) => x.key === nivelObservar.value)
  if (!propio || propio.indice === 0) return null
  return niveles.value[propio.indice - 1] ?? null
})

async function observarNivel() {
  if (!nivelObservar.value || !obsNivelValido.value) return
  const maquina = await store.aprobarNivel(id.value, nivelObservar.value, {
    aprobado: false,
    observacion: obsNivel.value.trim()
  })
  if (maquina) {
    aprobacion.value = maquina
    nivelObservar.value = null
  }
}

/* ── eliminar ── */
async function confirmarEliminar() {
  const ok = await confirmar({
    titulo: 'Eliminar solicitud',
    mensaje: `¿Eliminar la solicitud #${id.value}? Solo es posible en borrador y sin registros dependientes.`,
    confirmText: 'Eliminar'
  })
  if (!ok) return
  if (await store.eliminar(id.value)) router.push({ name: 'solicitudes' })
}

function volver() {
  if (window.history.length > 1) router.back()
  else router.push({ name: 'solicitudes' })
}

/** Máquina de aprobaciones en silencio: si falla, se degrada a los flags (§8). */
async function cargarAprobacion() {
  aprobacion.value = null
  try {
    aprobacion.value = await solicitudesService.obtenerAprobacion(id.value)
  } catch {
    aprobacion.value = null
  }
}

async function cargarMotorArticulos() {
  motorCargando.value = true
  motorError.value = ''
  motorArticulos.value = []
  motorIdSolicitud.value = null
  try {
    const evId = s.value?.idEventoRida
    if (!evId) return
    await store.cargarCatalogos()
    const modalidad = store.modalidades.find((m: any) =>
      /ayuda\s*humanitaria/i.test(m?.nombre || '')
    )
    if (!modalidad) return
    const lista = await solicitudesService.listar({
      idEventoRida: Number(evId),
      idModalidad: modalidad.idModalidad,
      limit: 5
    })
    const expediente = (lista?.rows || [])[0]
    if (!expediente?.idSolicitud) return
    motorIdSolicitud.value = expediente.idSolicitud
    const det = await ayudaHumanitariaService.obtener(expediente.idSolicitud)
    motorArticulos.value = Array.isArray(det?.articulos) ? det.articulos : []
  } catch (e: any) {
    motorError.value = e?.response?.data?.detail || e?.message || 'No se pudieron cargar los art��culos del motor.'
  } finally {
    motorCargando.value = false
  }
}

async function cargar() {
  store.limpiarAvisos()
  await Promise.all([store.cargarCatalogos(), store.cargarCadenas()])
  await Promise.all([store.cargarDetalle(id.value), cargarAprobacion()])
  await cargarFormularios()
  await cargarMotorArticulos()
}

watch(id, cargar)
onMounted(cargar)
</script>

<style scoped>
.sol-page { display: flex; flex-direction: column; }

/* Cabecera */
.sol-hero {
  background: linear-gradient(135deg, var(--rida) 0%, var(--rida-dark) 100%);
  border-radius: var(--radius-lg);
  padding: 18px 22px;
  margin-bottom: 16px;
  color: var(--white);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.hero-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; flex-wrap: wrap; }
.hero-back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(255, 255, 255, 0.15);
  border: none;
  color: var(--white);
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
  cursor: pointer;
  margin-bottom: 10px;
}
.hero-back:hover { background: rgba(255, 255, 255, 0.28); }
.hero-title { font-size: 20px; font-weight: 800; margin: 0; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.hero-sub { font-size: 12.5px; margin: 5px 0 0; opacity: 0.92; }
.hero-meta { display: flex; gap: 22px; margin: 0; flex-wrap: wrap; }
.hero-meta-item dt { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.75; font-weight: 700; }
.hero-meta-item dd { margin: 3px 0 0; font-size: 13px; font-weight: 600; }

/* Avisos */
.sol-toast { border: 1px solid transparent; border-radius: var(--radius-md); padding: 10px 14px; font-size: 13px; margin-bottom: 14px; }
.sol-toast.ok { background: #F0FDF4; border-color: #BBF7D0; color: #15803D; }
.sol-toast.error { background: #FEF2F2; border-color: #FECACA; color: #B91C1C; }
.sol-alert {
  background: #FEF2F2;
  border: 1px solid #FECACA;
  color: #B91C1C;
  border-radius: var(--radius-md);
  padding: 10px 14px;
  font-size: 13px;
  margin-bottom: 14px;
}

/* Acciones */
.sol-acciones { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
.sol-acciones-sub { font-size: 12px; color: var(--gray-500); }

/* KPIs */
.sol-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 18px; }
.sol-kpi {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sol-kpi-label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--gray-500); }
.sol-kpi-valor { font-size: 20px; font-weight: 800; color: var(--gray-800); }
.sol-kpi-pie { font-size: 11.5px; color: var(--gray-400); }
.sol-bar { height: 5px; background: var(--gray-100); border-radius: 999px; overflow: hidden; margin-top: 4px; }
.sol-bar-fill { height: 100%; background: var(--rida); border-radius: 999px; }
.sol-bar-fill--ok { background: #16A34A; }

/* Resumen del expediente */
.sol-resumen {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 10px;
  margin-bottom: 14px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 14px 16px;
}
.sol-res-kpi { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.sol-kpi-valor--txt { font-size: 14px; font-weight: 700; line-height: 1.35; }

/* Índice del expediente */
.sol-indice {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 8px 10px;
  margin-bottom: 6px;
}
.sol-indice-lista { list-style: none; margin: 0; padding: 0; display: flex; gap: 6px; flex-wrap: wrap; }
.sol-indice-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 999px;
  padding: 4px 11px 4px 4px;
  cursor: pointer;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-500);
  transition: background 0.15s, color 0.15s;
}
.sol-indice-btn:hover { background: var(--white); color: var(--gray-700); }
.sol-indice-btn--activo { background: var(--white); border-color: var(--rida); color: var(--rida); }
.sol-indice-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  background: var(--gray-200);
  color: var(--gray-600);
  font-size: 11px;
  font-weight: 800;
  flex-shrink: 0;
}
.sol-indice-btn--activo .sol-indice-num { background: var(--rida); color: var(--white); }

/* Secciones numeradas del expediente */
.sol-doc { display: flex; flex-direction: column; gap: 18px; }
.sec { display: flex; flex-direction: column; gap: 10px; scroll-margin-top: 72px; }
.sec-head { display: flex; align-items: flex-start; gap: 11px; }
.sec-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 999px;
  background: var(--rida);
  color: var(--white);
  font-size: 12.5px;
  font-weight: 800;
}
.sec-titulos { flex: 1; min-width: 0; }
.sec-titulo { font-size: 16px; font-weight: 700; color: var(--gray-800); margin: 2px 0 0; }
.sec-sub { font-size: 12.5px; color: var(--gray-500); margin: 3px 0 0; line-height: 1.45; }
.sec-cuerpo { display: grid; gap: 14px; }
.sec-cuerpo--dos { grid-template-columns: 1fr 1fr; align-items: start; }
.sec-nota { margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--gray-200); }
.sec-nota-titulo { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--gray-500); margin: 0 0 6px; }
.sol-card--vacia { background: var(--gray-50); border-style: dashed; box-shadow: none; }

/* Rejilla */
.sol-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.sol-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 16px 18px;
}
.sol-card--full { grid-column: 1 / -1; }
.sol-card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.sol-card-title { font-size: 15px; font-weight: 700; color: var(--gray-800); margin: 0; }
.sol-card-tag { font-size: 11px; font-weight: 700; color: var(--gray-500); background: var(--gray-100); padding: 3px 8px; border-radius: 999px; }
.sol-texto { font-size: 13px; color: var(--gray-700); line-height: 1.6; margin: 0; white-space: pre-wrap; }

/* Badges de etapa */
.sol-badge { display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; }
.sol-badge--neutral { background: rgba(255, 255, 255, 0.22); color: var(--white); }
.sol-badge--info { background: #DBEAFE; color: #1D4ED8; }
.sol-badge--warning { background: #FEF3C7; color: #92400E; }
.sol-badge--success { background: #DCFCE7; color: #15803D; }
.sol-badge--danger { background: #FEE2E2; color: #B91C1C; }

/* Checklist */
.req-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.req-item {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 12px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--white);
}
.req-item--ok { border-color: #BBF7D0; background: #F7FEF9; }
.req-ord {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--gray-100);
  color: var(--gray-500);
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.req-item--ok .req-ord { background: #DCFCE7; color: #15803D; }
.req-body { flex: 1; min-width: 0; }
.req-nombre { margin: 0; font-size: 13px; font-weight: 600; color: var(--gray-800); display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.req-doc { margin: 3px 0 0; font-size: 11.5px; color: var(--gray-500); }
.req-invalido { color: var(--warning); font-weight: 600; }
.req-tag { font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 2px 6px; border-radius: 4px; }
.req-tag--ok { background: #DCFCE7; color: #15803D; }
.req-tag--pend { background: var(--gray-100); color: var(--gray-500); }
.req-tag--aprob { background: #FEF3C7; color: #92400E; }
.req-tag--nota { background: #DBEAFE; color: #1D4ED8; }
.req-tag--edan { background: #EDE9FE; color: #6D28D9; }
.req-acciones { display: flex; gap: 6px; flex-shrink: 0; }

/* Aprobaciones */
.apr-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.apr-item {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 12px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
}
.apr-item--ok { border-color: #BBF7D0; background: #F7FEF9; }
.apr-item--obs { border-color: #FECACA; background: #FEF6F6; }
.apr-item--obs .apr-dot { background: #DC2626; border-color: #DC2626; color: #fff; }
.apr-item--esp .apr-dot { border-style: dashed; }
.apr-item--esp .apr-nombre,
.apr-item--esp .apr-pie { color: var(--gray-400); }
.apr-item--turno { border-color: var(--rida); box-shadow: 0 0 0 2px var(--rida-light); }
.apr-dot {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  border-radius: 50%;
  border: 2px solid var(--gray-300);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--white);
}
.apr-item--ok .apr-dot { background: #16A34A; border-color: #16A34A; }
.apr-alcance {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 999px;
  background: #F1F5F9;
  font-size: 10px;
  font-weight: 600;
  color: var(--gray-500);
  text-transform: capitalize;
}
.apr-mio {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--rida-light);
  font-size: 10px;
  font-weight: 700;
  color: var(--rida);
}
.apr-body { flex: 1; min-width: 0; }
.apr-nombre { margin: 0; font-size: 13px; font-weight: 600; color: var(--gray-800); }
.apr-pie { margin: 2px 0 0; font-size: 11.5px; color: var(--gray-500); }
.apr-acciones { display: flex; gap: 6px; flex-shrink: 0; }

/* Bitácora */

.sol-vacio-inline {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 20px;
  font-size: 13px;
  color: var(--gray-500);
  text-align: center;
}

/* Modales */
.mi-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1150;
  padding: 20px;
}
.mi-modal {
  background: var(--white);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  width: 100%;
  max-height: calc(100vh - 40px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.mi-modal--sm { max-width: 460px; }
.mi-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--gray-100);
}
.mi-modal-head h3 { margin: 0; font-size: 16px; font-weight: 700; color: var(--gray-800); }
.mi-modal-close {
  background: var(--gray-100);
  border: none;
  color: var(--gray-500);
  width: 26px;
  height: 26px;
  border-radius: 8px;
  cursor: pointer;
}
.mi-modal-close:hover { background: var(--gray-200); }
.mi-modal-body { padding: 18px 20px; overflow-y: auto; }
.mi-modal-note { margin: 0 0 14px; font-size: 12.5px; color: var(--gray-500); line-height: 1.5; }
.mi-field { display: flex; flex-direction: column; gap: 5px; }
.mi-field-label { font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--gray-500); }
.mi-field-label b { color: var(--danger); }
.mi-help { font-size: 11.5px; color: var(--gray-500); }
.mi-help--error { color: #B91C1C; font-weight: 600; }
.mi-error { color: var(--danger); font-size: 12.5px; font-weight: 600; margin: 12px 0 0; }
.mi-modal-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 20px; background: var(--gray-50); border-top: 1px solid var(--gray-100); }
.sol-fade-enter-active, .sol-fade-leave-active { transition: opacity 0.18s ease; }
.sol-fade-enter-from, .sol-fade-leave-to { opacity: 0; }

@media (max-width: 900px) {
  .sol-grid { grid-template-columns: 1fr; }
  .sec-cuerpo--dos { grid-template-columns: 1fr; }
  .sol-indice { position: static; }
  .sol-indice-txt { display: none; }
  .sol-indice-btn { padding: 4px; }
}
</style>
