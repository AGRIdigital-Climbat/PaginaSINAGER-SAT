<template>
  <div class="sol-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Solicitudes de ayuda</h1>
        <p class="page-subtitle">
          Expedientes de ayuda humanitaria creados sobre los RIDA habilitados, con su checklist
          de requisitos y bitácora de trámites.
        </p>
      </div>
      <div class="page-head-actions">
        <button type="button" class="btn btn-ghost" :disabled="store.cargando" @click="recargarTodo">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
          Actualizar
        </button>
      </div>
    </div>

    <!-- ═══════ KPIs (solo roles que visan un nivel de la cadena) ═══════ -->
    <div v-if="puedeTurno && turno" class="kpis-fila">
      <RidaKpiCard
        label="En mi alcance"
        :value="store.total"
        tone="gray"
        compact
        :icon="ICONO_ALCANCE"
      />
      <RidaKpiCard
        label="En aprobación"
        :value="turno.total"
        tone="warning"
        compact
        :icon="ICONO_RELOJ"
      />
      <RidaKpiCard
        v-if="miTurno !== null"
        label="A mi turno"
        :value="miTurno"
        tone="purple"
        compact
        :icon="ICONO_TURNO"
      />
    </div>

    <div v-if="store.mensaje" class="sol-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="sol-alert">{{ store.error }}</div>

    <!-- ═══════ FILTROS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group">
          <label>Modalidad</label>
          <select v-model="filtroModalidad" class="input" @change="recargar">
            <option :value="0">Todas</option>
            <option v-for="m in store.modalidadesActivas" :key="m.idModalidad" :value="m.idModalidad">
              {{ m.nombre }}
            </option>
          </select>
        </div>

        <div class="filtro-group">
          <label>Etapa</label>
          <select
            v-model="filtroEtapa"
            class="input"
            :disabled="soloMiTurno"
            :title="soloMiTurno ? 'Usa el filtro «A mi turno»' : undefined"
            @change="recargar"
          >
            <option value="">Todas</option>
            <option v-for="e in store.etapasActivas" :key="e.idEtapa" :value="e.codigo">
              {{ e.nombre || etiquetaEtapa(e.codigo) }}
            </option>
          </select>
        </div>

        <!-- Bandeja de visación: solo para los roles que tienen nivel propio. -->
        <button
          v-if="puedeTurno"
          type="button"
          class="turno-chip"
          :class="{ 'turno-chip--on': soloMiTurno }"
          :aria-pressed="soloMiTurno"
          @click="alternarTurno"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          A mi turno
          <span v-if="miTurno !== null" class="turno-chip-num">{{ miTurno }}</span>
        </button>

        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros">Limpiar</button>
        </div>
      </div>
    </div>

    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input
          v-model="busqueda"
          type="text"
          class="search-input"
          placeholder="Buscar en observaciones..."
          @keyup.enter="buscar"
        />
        <button v-if="busqueda" type="button" class="search-clear" @click="buscar">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <span class="result-count">{{ totalMostrado }} solicitud{{ totalMostrado === 1 ? '' : 'es' }}</span>
    </div>

    <!-- ═══════ TABLA ═══════ -->
    <div v-if="(store.cargando || cargandoTurno) && !filas.length" class="sol-vacio-inline">Cargando solicitudes…</div>

    <div v-else-if="soloMiTurno && !filas.length" class="sol-vacio">
      <strong>No hay solicitudes esperando tu aprobación</strong>
      <p>
        En tu alcance no hay expedientes en aprobación con tu nivel pendiente.
      </p>
    </div>

    <div v-else-if="!filas.length" class="sol-vacio">
      <strong>No hay solicitudes en tu alcance</strong>
      <p>
        Las solicitudes se crean desde el RIDA habilitado o desde el detalle de una localidad
        (formulario de empadronamiento).
      </p>
    </div>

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
          <tr v-for="s in filas" :key="s.idSolicitud" :class="{ 'sol-tr-turno': aMiTurno(s) }">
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
                  <button
                    type="button"
                    class="btn btn-sm btn-success"
                    :disabled="store.transicionando"
                    title="Aprueba tu nivel de la cadena de aprobación"
                    @click="aprobarDesdeLista(s)"
                  >
                    Aprobar
                  </button>
                  <button
                    v-if="puedeDevolver(s)"
                    type="button"
                    class="btn btn-sm btn-ghost"
                    :disabled="store.transicionando"
                    title="Devuelve el expediente al nivel anterior con un motivo"
                    @click="abrirDevolver(s)"
                  >
                    Devolver
                  </button>
                </template>
                <button type="button" class="btn btn-sm btn-primary" @click="abrir(s)">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                  Abrir
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ═══════ MODAL DEVOLVER DESDE LA BANDEJA ═══════ -->
    <Transition name="sol-fade">
      <div v-if="devolver" class="mi-modal-overlay" @click.self="cerrarDevolver">
        <div class="mi-modal mi-modal--sm">
          <div class="mi-modal-head">
            <h3>Devolver expediente #{{ devolver.idSolicitud }}</h3>
            <button class="mi-modal-close" title="Cerrar" @click="cerrarDevolver">✕</button>
          </div>
          <div class="mi-modal-body">
            <p v-if="devolverAnterior" class="mi-modal-note">
              Tu nivel (<strong>{{ devolverMio?.label }}</strong>) devuelve el expediente al nivel
              anterior (<strong>{{ devolverAnterior.label }}</strong>) como observado para su
              corrección, y tu nivel queda en espera de esa corrección.
            </p>
            <p v-else-if="devolverEsAyuda" class="mi-modal-note">
              La visación actual de ayuda humanitaria devuelve el expediente al nivel
              anterior como observado para su corrección.
            </p>
            <div class="mi-field">
              <label class="mi-field-label" for="sol-obs-devolver">Motivo de devolución <b>*</b></label>
              <textarea
                id="sol-obs-devolver"
                v-model.trim="obsDevolver"
                rows="3"
                class="input"
                placeholder="Qué debe corregirse en el nivel anterior"
              ></textarea>
              <span class="mi-help" :class="{ 'mi-help--error': obsDevolver.length > 0 && !obsDevolverValido }">
                {{ obsDevolver.trim().length }}/{{ OBS_MIN }} caracteres mínimo
              </span>
            </div>
          </div>
          <div class="mi-modal-foot">
            <button type="button" class="btn btn-ghost" :disabled="store.transicionando" @click="cerrarDevolver">Cancelar</button>
            <button
              type="button"
              class="btn btn-danger"
              :disabled="!obsDevolverValido || store.transicionando"
              @click="confirmarDevolver"
            >
              {{ store.transicionando ? 'Procesando…' : 'Devolver' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- ═══════ PAGINACIÓN (oculta en «A mi turno»: el lote ya es completo) ═══════ -->
    <div v-if="!soloMiTurno && filas.length && store.totalPaginas() > 1" class="paginacion">
      <button type="button" class="btn btn-ghost btn-sm" :disabled="store.skip === 0" @click="irPagina(store.paginaActual() - 1)">
        Anterior
      </button>
      <span class="result-count">Página {{ store.paginaActual() }} de {{ store.totalPaginas() }}</span>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="store.paginaActual() >= store.totalPaginas()"
        @click="irPagina(store.paginaActual() + 1)"
      >
        Siguiente
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useSolicitudesStore, type TurnoBatch } from '../stores/solicitudes'
import RidaKpiCard from '../components/rida/RidaKpiCard.vue'
import { esMiTurno, esModalidadAyudaHumanitaria, estadoNiveles, etiquetaEtapa, fecha, nivelDeRol, tonoEtapa } from '../utils/solicitudes'
import { ayudaHumanitariaService } from '../api/ayudaHumanitaria'
import type { EstadoNivel } from '../utils/solicitudes'
import type { NivelAprobacionSolicitud, Solicitud } from '../types/solicitud'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const store = useSolicitudesStore()

const busqueda = ref('')
const filtroModalidad = ref(0)
const filtroEtapa = ref('')
/** Municipality pinned from the query string when arriving from the RIDA view. */
const filtroMunicipioFijo = ref<number | null>(null)

/* ═══ Bandeja «A mi turno» ═══
 * Solo los roles con nivel propio en la cadena de visación (4, 5, 6, 8, 9)
 * tienen bandeja. El lote de EN_APROBACION se trae una vez y se reutiliza
 * para los KPIs y para el filtro, sin llamadas extra. */
const turno = ref<TurnoBatch | null>(null)
const cargandoTurno = ref(false)
const soloMiTurno = ref(false)

const puedeTurno = computed(
  () => [3, 9].includes(Number(auth.idRol)) || nivelDeRol(auth.idRol, store.cadenaDe()) !== null
)

/**
 * ¿La fila espera la decisión del rol? Pasa la cadena de la modalidad de esa
 * solicitud: una cadena que no contenga el nivel del rol deja `false` (ese rol
 * no aprueba nada aquí). Puro, apto para la plantilla y para los filtros.
 */
function aMiTurno(s: Solicitud): boolean {
  if (esModalidadAyudaHumanitaria(s.idModalidad)) {
    return String(s.etapa).toUpperCase() === 'EN_APROBACION' && [3, 9].includes(Number(auth.idRol))
  }
  return esMiTurno(s, auth.idRol, store.cadenaDe(s.idModalidad))
}

/* ═══ Aprobar / devolver desde la bandeja ═══
 * La bandeja no trae la máquina por fila: el nivel propio y los estados se
 * resuelven con la cadena configurada + los flags `aprob_*` (§8 de
 * APROBACIONES_RIDA.md). El PUT devuelve la máquina, pero aquí basta con
 * refrescar el lote para que los flags y «A mi turno» se actualicen. */
const OBS_MIN = 10
const devolver = ref<Solicitud | null>(null)
const obsDevolver = ref('')
const obsDevolverValido = computed(() => obsDevolver.value.trim().length >= OBS_MIN)

/** Estados de la fila por flags, para aplicar la regla 2 (§4) en la vista. */
function nivelesDe(s: Solicitud): EstadoNivel[] {
  return estadoNiveles(s, auth.idRol, undefined, store.cadenaDe(s.idModalidad))
}

/** Secuencia estricta (v2.60.0): devolver exige tener el turno y que el nivel anterior esté aprobado. */
function puedeDevolver(s: Solicitud): boolean {
  if (esModalidadAyudaHumanitaria(s.idModalidad)) {
    return String(s.etapa).toUpperCase() === 'EN_APROBACION' && [3, 9].includes(Number(auth.idRol))
  }
  return nivelesDe(s).some((n) => n.esSuNivel && n.puedeDevolver)
}

/** Nivel propio que espera una acción (roles con más de un nivel: 9 y 15). */
function nivelAccionable(s: Solicitud): NivelAprobacionSolicitud | null {
  return nivelesDe(s).find((n) => n.esSuNivel && n.puedeActuar)?.key ?? null
}

/** Nivel propio que puede devolver en este momento. */
function nivelDevolver(s: Solicitud): NivelAprobacionSolicitud | null {
  return nivelesDe(s).find((n) => n.esSuNivel && n.puedeDevolver)?.key ?? null
}

const devolverEsAyuda = computed(() => !!devolver.value && esModalidadAyudaHumanitaria(devolver.value.idModalidad))
const devolverNiveles = computed(() =>
  devolver.value && !devolverEsAyuda.value ? nivelesDe(devolver.value) : []
)
const devolverMio = computed(
  () =>
    devolverNiveles.value.find((n) => n.esSuNivel && (n.puedeActuar || n.puedeDevolver)) ??
    devolverNiveles.value.find((n) => n.esSuNivel) ??
    null
)
const devolverAnterior = computed(() => {
  const mio = devolverMio.value
  if (!mio || mio.indice === 0) return null
  return devolverNiveles.value[mio.indice - 1] ?? null
})

/** Nivel AH que espera decisión: el primero no aprobado de la cadena. */
async function nivelAyudaPendiente(s: Solicitud): Promise<string | null> {
  const maquina = await ayudaHumanitariaService.obtenerAprobacion(s.idSolicitud)
  return maquina.cadena.find((n) => maquina.niveles[n]?.estado !== 'aprobado') ?? null
}

async function aprobarDesdeLista(s: Solicitud) {
  if (esModalidadAyudaHumanitaria(s.idModalidad)) {
    const nivel = await nivelAyudaPendiente(s)
    if (!nivel) return
    const maquina = await store.aprobarNivelAyuda(s.idSolicitud, nivel, { aprobado: true })
    if (maquina) await refrescar()
    return
  }
  const nivel = nivelAccionable(s)
  if (!nivel) return
  const maquina = await store.aprobarNivel(s.idSolicitud, nivel, { aprobado: true })
  if (maquina) await refrescar()
}

function abrirDevolver(s: Solicitud) {
  devolver.value = s
  obsDevolver.value = ''
}

function cerrarDevolver() {
  if (store.transicionando) return
  devolver.value = null
}

async function confirmarDevolver() {
  const s = devolver.value
  if (!s || !obsDevolverValido.value) return
  if (esModalidadAyudaHumanitaria(s.idModalidad)) {
    const nivel = await nivelAyudaPendiente(s)
    if (!nivel) return
    const maquina = await store.aprobarNivelAyuda(s.idSolicitud, nivel, {
      aprobado: false,
      observacion: obsDevolver.value.trim()
    })
    if (maquina) {
      devolver.value = null
      await refrescar()
    }
    return
  }
  const nivel = nivelDevolver(s)
  if (!nivel) return
  const maquina = await store.aprobarNivel(s.idSolicitud, nivel, {
    aprobado: false,
    observacion: obsDevolver.value.trim()
  })
  if (maquina) {
    devolver.value = null
    await refrescar()
  }
}

const miTurno = computed(() => {
  const t = turno.value
  if (!t || !t.completo) return null
  return t.rows.filter((s) => aMiTurno(s)).length
})

/** Filas visibles: el lote filtrado o la página normal del store. */
const filas = computed<Solicitud[]>(() => {
  if (!soloMiTurno.value) return store.solicitudes
  return (turno.value?.rows ?? []).filter((s) => aMiTurno(s))
})

const totalMostrado = computed(() => (soloMiTurno.value ? filas.value.length : store.total))

const ICONO_ALCANCE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
const ICONO_RELOJ =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
const ICONO_TURNO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'

function recorte(texto: string | null | undefined): string {
  const t = String(texto ?? '').trim()
  if (!t) return ''
  return t.length > 60 ? `${t.slice(0, 60)}…` : t
}

/** Los filtros del query permiten llegar con contexto desde el RIDA. */
function leerQuery() {
  const q = route.query
  const mun = Number(q.municipio ?? 0)
  const mod = Number(q.modalidad ?? 0)
  filtroModalidad.value = mod > 0 ? mod : 0
  filtroEtapa.value = String(q.etapa ?? '')
  filtroMunicipioFijo.value = Number.isFinite(mun) && mun > 0 ? mun : null
}

async function cargarTurno() {
  if (!puedeTurno.value) return
  cargandoTurno.value = true
  turno.value = await store.listarParaTurno()
  cargandoTurno.value = false
}

function filtrosActuales() {
  return {
    idModalidad: filtroModalidad.value || undefined,
    etapa: filtroEtapa.value || undefined,
    idMunicipio: filtroMunicipioFijo.value ?? undefined,
    q: busqueda.value.trim() || undefined
  }
}

async function cargar() {
  store.limpiarAvisos()
  await store.cargarCatalogos()
  await store.listar(filtrosActuales())
}

/**
 * Recarga tras aprobar/devolver SIN `limpiarAvisos`: conserva el toast del PUT
 * ("Nivel aprobado." / "Nivel observado.") y refresca flags, listado y turno.
 */
async function refrescar() {
  await Promise.all([store.listar(filtrosActuales()), cargarTurno()])
}

async function recargarTodo() {
  turno.value = null
  await Promise.all([cargar(), cargarTurno()])
}

function recargar() {
  store.setPaginacion(0)
  cargar()
}

function alternarTurno() {
  soloMiTurno.value = !soloMiTurno.value
}

function buscar() {
  recargar()
}

function irPagina(pagina: number) {
  store.setPaginacion((pagina - 1) * 20)
  cargar()
}

function limpiarFiltros() {
  busqueda.value = ''
  filtroModalidad.value = 0
  filtroEtapa.value = ''
  filtroMunicipioFijo.value = null
  soloMiTurno.value = false
  recargar()
}

function abrir(s: Solicitud) {
  router.push({ name: 'solicitud-detalle', params: { id: String(s.idSolicitud) } })
}

onMounted(async () => {
  await store.cargarCadenas()
  leerQuery()
  recargarTodo()
})
</script>

<style scoped>
.sol-page { display: flex; flex-direction: column; }
.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
.page-head-actions { display: flex; gap: 8px; align-items: center; }
.page-title { font-size: 22px; font-weight: 800; color: var(--gray-800); margin: 0 0 2px; }
.page-subtitle { font-size: 12.5px; color: var(--gray-500); margin: 0; }

.sol-toast {
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  padding: 10px 14px;
  font-size: 13px;
  margin-bottom: 14px;
}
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

.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 14px 20px;
  margin-bottom: 16px;
}
.filtros-row { display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
.filtro-group { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 170px; }
.filtro-group label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--gray-500);
}
.filtro-group .input {
  padding: 8px 12px;
  font-size: 13px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  color: var(--gray-800);
}
.filtro-group .input:focus { border-color: var(--primary); outline: none; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
.filtros-actions { display: flex; align-items: flex-end; gap: 8px; padding-bottom: 2px; }

.kpis-fila {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.turno-chip {
  display: inline-flex;
  align-items: center;
  align-self: flex-end;
  gap: 6px;
  padding: 8px 14px;
  margin-bottom: 1px;
  border: 1px solid var(--gray-200);
  border-radius: 999px;
  background: var(--white);
  color: var(--gray-600);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: var(--transition);
}
.turno-chip:hover { border-color: var(--purple); color: var(--purple); }
.turno-chip--on {
  background: var(--purple);
  border-color: var(--purple);
  color: #fff;
}
.turno-chip--on:hover { color: #fff; filter: brightness(1.05); }
.turno-chip-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--gray-100);
  color: var(--gray-600);
  font-size: 11px;
  font-weight: 800;
}
.turno-chip--on .turno-chip-num { background: rgba(255, 255, 255, 0.25); color: #fff; }

.toolbar { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  max-width: 460px;
  padding: 0 12px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  transition: var(--transition);
}
.search-box:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-100); }
.search-input {
  flex: 1;
  padding: 9px 0;
  border: none;
  outline: none;
  font-size: 13px;
  font-family: inherit;
  background: transparent;
  color: var(--gray-800);
}
.search-clear { display: flex; padding: 3px; border: none; background: transparent; color: var(--gray-400); cursor: pointer; }
.result-count { font-size: 12px; font-weight: 600; color: var(--gray-400); white-space: nowrap; }

.sol-tabla-wrap { background: var(--white); border: 1px solid var(--gray-200); border-radius: 10px; overflow-x: auto; }
.sol-tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
.sol-tabla thead th {
  text-align: left;
  padding: 12px 14px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--gray-500);
  border-bottom: 1px solid var(--gray-200);
  white-space: nowrap;
}
.sol-tabla tbody td { padding: 12px 14px; border-bottom: 1px solid var(--gray-200); color: var(--gray-700); vertical-align: middle; }
.sol-tabla tbody tr:last-child td { border-bottom: none; }
.sol-tabla tbody tr:hover { background: var(--rida-light); }
.sol-codigo { color: var(--gray-800); white-space: nowrap; }
.sol-obs { display: block; font-size: 11.5px; color: var(--gray-500); margin-top: 2px; }
.sol-sub { display: block; font-size: 11.5px; color: var(--gray-400); }
.sol-fecha { color: var(--gray-500); white-space: nowrap; }
.sol-th-accion, .sol-td-accion { text-align: right; }
.sol-td-accion { white-space: nowrap; }
.sol-acciones { display: inline-flex; gap: 6px; align-items: center; justify-content: flex-end; }

/* Copia de las utilidades del detalle (allí son scoped). */
.mi-modal-note { margin: 0 0 14px; font-size: 12.5px; color: var(--gray-500); line-height: 1.5; }
.mi-help { font-size: 11.5px; color: var(--gray-500); }
.mi-help--error { color: #B91C1C; font-weight: 600; }

.sol-fade-enter-active, .sol-fade-leave-active { transition: opacity 0.15s ease; }
.sol-fade-enter-from, .sol-fade-leave-to { opacity: 0; }

.sol-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.sol-badge--neutral { background: var(--gray-100); color: var(--gray-600); }
.sol-badge--info { background: #DBEAFE; color: #1D4ED8; }
.sol-badge--warning { background: #FEF3C7; color: #92400E; }
.sol-badge--success { background: #DCFCE7; color: #15803D; }
.sol-badge--danger { background: #FEE2E2; color: #B91C1C; }
.sol-badge--turno { background: var(--purple-light); color: var(--purple); margin-left: 6px; }

.sol-tr-turno td { background: #FAF5FF; }
.sol-tr-turno:hover td { background: var(--purple-light); }

.paginacion { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 18px; }

.sol-vacio {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 28px 20px;
  text-align: center;
}
.sol-vacio strong { display: block; font-size: 14px; color: var(--gray-700); margin-bottom: 4px; }
.sol-vacio p { font-size: 13px; color: var(--gray-500); margin: 0; }
.sol-vacio-inline {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 22px;
  font-size: 13px;
  color: var(--gray-500);
  text-align: center;
}

@media (max-width: 768px) {
  .filtro-group { min-width: 100%; }
  .search-box { max-width: none; }
}
</style>