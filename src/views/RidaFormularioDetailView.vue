<template>
  <div class="rida-page">
    <!-- ═══════ CABECERA DEL REGISTRO (3er nivel; "Volver" vive en el header) ═══════ -->
    <RidaSkeleton v-if="store.loading && !formulario" :filas="1" height="148px" />
    <section v-else class="rida-hero">
      <div class="hero-top">
        <div class="hero-texto">
          <span class="hero-eyebrow">Empadronamiento RIDA</span>
          <h1 class="hero-title">{{ formulario?.localidadNombre || 'Localidad' }}</h1>
          <p class="hero-sub" v-if="formulario">
            <span v-if="formulario.codigoEdan" class="hero-chip">EDAN {{ formulario.codigoEdan }}</span>
            <span class="hero-chip hero-chip-gray">Formulario #{{ id }}</span>
          </p>
        </div>

        <div class="hero-derecha" v-if="formulario">
          <RidaEstadoBadge
            tipo="formulario"
            :estado="formulario.estadoCodigo"
            :nombre="formulario.estadoNombre"
          />
          <button type="button" class="btn btn-primary" @click="nuevaFamilia">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Nueva familia
          </button>
        </div>
      </div>

      <div class="hero-bottom" v-if="formulario">
        <dl class="hero-meta">
          <div class="hero-meta-item">
            <dt>Ubicación</dt>
            <dd>{{ ubicacion || '—' }}</dd>
          </div>
          <div class="hero-meta-item">
            <dt>Creado</dt>
            <dd>{{ fecha(formulario.fechaCreacion) }}</dd>
          </div>
        </dl>

        <div class="hero-busqueda" v-if="familias.length">
          <RidaBuscadorPersonas v-model="busqueda" @select="onPersonaEncontrada" />
          <span class="result-count">{{ familiasVisibles.length }} de {{ familias.length }}</span>
        </div>
      </div>
    </section>

    <div v-if="store.mensaje" class="rida-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="rida-alert">{{ store.error }}</div>

    <!-- ═══════ RESUMEN ═══════ -->
    <div class="rida-kpis">
      <RidaKpiCard compact label="Familias" :value="nFamilias" tone="rida" :icon="ICON_FAMILIA" />
      <RidaKpiCard compact label="Integrantes" :value="nIntegrantes" tone="info" :icon="ICON_PERSONAS" />
      <RidaKpiCard compact label="Jefes/as de hogar" :value="totalJefes" tone="success" :icon="ICON_JEFE" />
      <RidaKpiCard compact label="Con discapacidad" :value="totalDiscapacidad" tone="warning" :icon="ICON_DISCAPACIDAD" />
      <RidaKpiCard compact label="Gestantes / lactantes" :value="totalGestantesLactantes" tone="purple" :icon="ICON_GESTANTE" />
      <RidaKpiCard compact label="Necesidades" :value="nNecesidades" tone="info" :icon="ICON_NECESIDAD" />
    </div>

    <!-- ═══════ FAMILIAS ═══════ -->
    <div class="rida-seccion" v-if="formulario && familias.length">
      <div class="rida-seccion-texto">
        <h2>Familias registradas</h2>
        <p>Cada familia incluye a sus integrantes y las necesidades detectadas en el empadronamiento.</p>
      </div>
    </div>

    <RidaSkeleton v-if="store.loading && !familias.length" :filas="3" height="120px" />

    <div v-else-if="!familias.length" class="rida-empty-vacio">
      <div class="rida-empty-icon">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
      </div>
      <h3>Sin familias registradas</h3>
      <p>Comienza registrando la primera familia que será empadronada en esta localidad.</p>
      <button type="button" class="btn btn-habilitar" @click="nuevaFamilia">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Registrar primera familia
      </button>
    </div>

    <div v-else-if="!familiasVisibles.length" class="rida-empty-vacio">
      <div class="rida-empty-icon">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      </div>
      <h3>Sin coincidencias</h3>
      <p>No se encontraron integrantes con el documento “{{ busqueda }}”.</p>
      <button type="button" class="btn btn-ghost" @click="busqueda = ''">Limpiar búsqueda</button>
    </div>

    <div v-else class="rida-familias">
      <RidaFamiliaCard
        v-for="f in familiasVisibles"
        :key="f.idFamilia"
        :familia="f"
        :necesidades="necesidadesPorFamilia[f.idFamilia] || 0"
        @gestionar="gestionarFamilia"
        @eliminar="confirmarEliminar"
        @necesidad="registrarNecesidad"
      />
    </div>

    <!-- ═══════ SOLICITUDES DE AYUDA ═══════ -->
    <div class="rida-seccion" v-if="formulario">
      <div class="rida-seccion-texto">
        <h2>Solicitudes de ayuda</h2>
        <p>Expedientes de ayuda humanitaria creados sobre esta localidad.</p>
      </div>
      <div class="sol-acciones">
        <button
          v-if="puedeCrearSolicitud"
          type="button"
          class="btn btn-solicitudes"
          @click="nuevaSolicitudAbierta = true"
        >
          Nueva solicitud
        </button>
        <button type="button" class="btn btn-ghost" @click="abrirListadoSolicitudes">
          Ver todas
        </button>
      </div>
    </div>

    <div v-if="solFormCargando" class="rida-vacio-inline">Cargando solicitudes…</div>

    <div v-else-if="solFormulario.length" class="sol-lista">
      <article v-for="sol in solFormulario" :key="sol.idSolicitud" class="sol-row">
        <div class="sol-row-main">
          <strong class="sol-row-titulo">Solicitud #{{ sol.idSolicitud }}</strong>
          <span class="sol-row-sub">{{ sol.nombreModalidad || '—' }}</span>
        </div>
        <span class="sol-badge" :class="`sol-badge--${tonoEtapa(sol.etapa)}`">{{ etiquetaEtapa(sol.etapa) }}</span>
        <span class="sol-row-fecha">{{ fecha(sol.fechaInicio) }}</span>
        <button type="button" class="btn btn-sm btn-primary" @click="abrirSolicitud(sol.idSolicitud)">Abrir</button>
      </article>
    </div>

    <div v-else class="rida-vacio-inline">
      Esta localidad todavía no tiene solicitudes de ayuda.
    </div>

    <ConfirmDialog />

    <NuevaSolicitudModal
      :visible="nuevaSolicitudAbierta"
      :id-formulario="id"
      :subtitulo="formulario?.localidadNombre || `Formulario #${id}`"
      @close="nuevaSolicitudAbierta = false"
      @created="irASolicitud"
    />

    <RidaFamiliaModal
      :visible="modalAbierto"
      :id-formulario="modalIdFormulario"
      :id-familia="modalIdFamilia"
      @close="cerrarModal"
    />

    <RidaNecesidadModal
      :visible="necesidadModalAbierta"
      :familia="familiaNecesidad"
      @close="cerrarNecesidadModal"
      @saved="cargarNecesidades"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRidaStore } from '../stores/rida'
import { useAuthStore } from '../stores/auth'
import { ridaNecesidadesService } from '../api/ridaNecesidades'
import { solicitudesService } from '../api/solicitudes'
import RidaKpiCard from '../components/rida/RidaKpiCard.vue'
import RidaFamiliaCard from '../components/rida/RidaFamiliaCard.vue'
import RidaFamiliaModal from '../components/rida/RidaFamiliaModal.vue'
import RidaNecesidadModal from '../components/rida/RidaNecesidadModal.vue'
import RidaSkeleton from '../components/rida/RidaSkeleton.vue'
import RidaEstadoBadge from '../components/rida/RidaEstadoBadge.vue'
import RidaBuscadorPersonas from '../components/rida/RidaBuscadorPersonas.vue'
import NuevaSolicitudModal from '../components/solicitudes/NuevaSolicitudModal.vue'
import ConfirmDialog from '../components/motoria/ConfirmDialog.vue'
import { useConfirm } from '../composables/useConfirm'
import { etiquetaEtapa, puedeGestionarSolicitudes, tonoEtapa } from '../utils/solicitudes'
import type { Solicitud } from '../types/solicitud'
import type { Familia, PersonaBusqueda } from '../types/rida'

const ICON_FAMILIA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
const ICON_PERSONAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/></svg>'
const ICON_JEFE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 7.4H22l-6 4.5 2.3 7.1-6.3-4.6L6.3 21 8.6 14 2.6 9.4h7.6z"/></svg>'
const ICON_DISCAPACIDAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="4" r="2"/><path d="M9 8h6M12 8v6h5M12 14l-3 7"/></svg>'
const ICON_GESTANTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="2"/><path d="M10 22v-6H8l1-6h6a4 4 0 014 4v2h-3"/></svg>'
const ICON_NECESIDAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.6 13.4L12 22l-9-9V3h10l7.6 7.6a2 2 0 010 2.8z"/><circle cx="7.5" cy="7.5" r="1.3"/></svg>'

const route = useRoute()
const router = useRouter()
const store = useRidaStore()
const auth = useAuthStore()
const { confirmar } = useConfirm()

const id = computed(() => Number(route.params.id))

/* ═══════ Solicitudes de ayuda del formulario ═══════ */
const solFormulario = ref<Solicitud[]>([])
const solFormCargando = ref(false)
const nuevaSolicitudAbierta = ref(false)
const puedeCrearSolicitud = computed(() => puedeGestionarSolicitudes(auth.idRol))

async function cargarSolicitudesFormulario() {
  if (!id.value) return
  solFormCargando.value = true
  try {
    const { rows } = await solicitudesService.listar({ idFormulario: id.value, limit: 20 })
    solFormulario.value = rows
  } catch {
    solFormulario.value = []
  } finally {
    solFormCargando.value = false
  }
}

function abrirSolicitud(idSolicitud: number) {
  router.push({ name: 'solicitud-detalle', params: { id: String(idSolicitud) } })
}

function abrirListadoSolicitudes() {
  router.push({ name: 'solicitudes' })
}

function irASolicitud(idSolicitud: number) {
  cargarSolicitudesFormulario()
  abrirSolicitud(idSolicitud)
}
const formulario = computed(() => store.formularioActivo)
const familias = computed(() => store.familias)
const todosIntegrantes = computed(() => familias.value.flatMap((f) => f.integrantes || []))
const totalIntegrantes = computed(() => todosIntegrantes.value.length)
const totalJefes = computed(() => todosIntegrantes.value.filter((i) => i.esJefe).length)
const totalDiscapacidad = computed(() => todosIntegrantes.value.filter((i) => i.idDiscapacidad != null).length)
const totalGestantesLactantes = computed(
  () => todosIntegrantes.value.filter((i) => i.gestanteSemanas != null || i.lactanteMeses != null).length
)

/** Contadores del servidor con respaldo en los datos ya cargados. */
const nFamilias = computed(() => formulario.value?.nFamilias ?? familias.value.length)
const nIntegrantes = computed(() => formulario.value?.nIntegrantes ?? totalIntegrantes.value)
const nNecesidades = computed(() => formulario.value?.nNecesidades ?? totalNecesidades.value)
const totalNecesidades = computed(() =>
  Object.values(necesidadesPorFamilia.value).reduce((a, b) => a + b, 0)
)

const ubicacion = computed(() =>
  [formulario.value?.municipioNombre, formulario.value?.departamentoNombre].filter(Boolean).join(' · ')
)

const busqueda = ref('')

/** Filtra por número de documento de los integrantes de cada familia. */
const familiasVisibles = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return familias.value
  return familias.value.filter((f) =>
    (f.integrantes || []).some((i) => (i.numeroDocumento || '').toLowerCase().includes(q))
  )
})

/** Selección desde el motor de búsqueda: abre la familia si pertenece a este formulario. */
function onPersonaEncontrada(p: PersonaBusqueda) {
  const nombre = [p.nombre, p.apellido].filter(Boolean).join(' ').trim() || 'La persona'
  const familia = p.idFamilia ? familias.value.find((f) => f.idFamilia === p.idFamilia) : undefined
  if (familia) {
    gestionarFamilia(familia)
    store.notificar(`${nombre} → Familia #${familia.idFamilia}`, 'ok')
    return
  }
  if (p.idFamilia) {
    store.notificar(
      `${nombre} ya está empadronada en la Familia #${p.idFamilia} (${p.localidadNombre || 'otra localidad'}).`,
      'error'
    )
    return
  }
  store.notificar(`${nombre} no tiene familia registrada.`, 'error')
}

function fecha(f: string | null | undefined): string {
  if (!f) return '—'
  const d = new Date(f)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-BO')
}

const modalAbierto = ref(false)
const modalIdFormulario = ref<number | null>(null)
const modalIdFamilia = ref<number | null>(null)

const necesidadModalAbierta = ref(false)
const familiaNecesidad = ref<Familia | null>(null)
const necesidadesPorFamilia = ref<Record<number, number>>({})

async function recargar() {
  await store.abrirFormulario(id.value)
}

function nuevaFamilia() {
  modalIdFormulario.value = id.value
  modalIdFamilia.value = null
  modalAbierto.value = true
}

function gestionarFamilia(f: Familia) {
  modalIdFormulario.value = null
  modalIdFamilia.value = f.idFamilia
  modalAbierto.value = true
}

function registrarNecesidad(f: Familia) {
  familiaNecesidad.value = f
  necesidadModalAbierta.value = true
}

function cerrarNecesidadModal() {
  necesidadModalAbierta.value = false
  familiaNecesidad.value = null
}

async function cargarNecesidades() {
  if (!id.value) return
  try {
    const lista = await ridaNecesidadesService.listarPorFormulario(id.value)
    const conteo: Record<number, number> = {}
    for (const n of lista) {
      const idFam = Number(n.idFamilia)
      if (Number.isFinite(idFam)) conteo[idFam] = (conteo[idFam] || 0) + 1
    }
    necesidadesPorFamilia.value = conteo
  } catch {
    necesidadesPorFamilia.value = {}
  }
}

async function cerrarModal() {
  modalAbierto.value = false
  modalIdFamilia.value = null
  modalIdFormulario.value = null
  store.cerrarFamilia()
  await recargar()
  await cargarNecesidades()
}

async function confirmarEliminar(f: Familia) {
  const ok = await confirmar({
    titulo: 'Eliminar familia',
    mensaje: `¿Eliminar la familia #${f.idFamilia} y todos sus integrantes?`,
    confirmText: 'Eliminar'
  })
  if (!ok) return
  await store.eliminarFamilia(f.idFamilia)
  await recargar()
}

onMounted(async () => {
  await store.cargarCatalogos()
  await recargar()
  await cargarNecesidades()
  await cargarSolicitudesFormulario()
})
</script>

<style scoped>
.rida-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* ═══════ Cabecera ═══════ */
.rida-hero {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 20px 22px;
}
.hero-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px 28px;
  flex-wrap: wrap;
}
.hero-eyebrow {
  display: block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  color: var(--rida);
}
.hero-title {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--gray-800);
  margin: 4px 0 0;
}
.hero-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--gray-500);
  margin-top: 6px;
}
.hero-chip {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--rida-light);
  color: var(--rida-dark);
  border: 1px solid #BAE6FD;
  font-size: 12px;
  font-weight: 700;
  font-family: monospace;
}
.hero-chip-gray {
  background: var(--gray-100);
  color: var(--gray-600);
  border-color: var(--gray-200);
}
.hero-derecha {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  flex-wrap: wrap;
}
.hero-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  flex-wrap: wrap;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--gray-100);
}
.hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 32px;
  margin: 0;
}
.hero-busqueda {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.hero-meta-item {
  padding-left: 14px;
  border-left: 2px solid var(--gray-200);
}
.hero-meta-item dt {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--gray-400);
}
.hero-meta-item dd {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-700);
  margin: 2px 0 0;
  white-space: nowrap;
}

/* ═══════ Avisos ═══════ */
.rida-toast {
  padding: 12px 16px;
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 600;
}
.rida-toast.ok { background: var(--success-light); color: var(--success-dark); }
.rida-toast.error { background: var(--danger-light); color: var(--danger-dark); }
.rida-alert {
  padding: 12px 16px;
  border-radius: var(--radius);
  background: var(--danger-light);
  color: var(--danger-dark);
  font-size: 13px;
}

/* ═══════ KPIs ═══════ */
.rida-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(138px, 1fr));
  gap: 10px;
}

/* ═══════ Acciones (mis solicitudes) ═══════ */

/* ═══════ Sección familias ═══════ */
.rida-seccion {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 14px;
  flex-wrap: wrap;
}
.rida-seccion-texto h2 {
  font-size: 17px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
}
.rida-seccion-texto p {
  font-size: 12.5px;
  color: var(--gray-500);
  margin: 4px 0 0;
  max-width: 640px;
}
/* ═══════ Búsqueda ═══════ */
.result-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-400);
  white-space: nowrap;
}

/* ═══════ Botón RIDA ═══════ */
.btn-habilitar {
  background: var(--rida);
  color: var(--white);
}
.btn-habilitar:hover:not(:disabled) {
  background: var(--rida-dark);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(41, 128, 185, 0.3);
}

/* ═══════ Familias ═══════ */
.rida-familias {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 14px;
}

/* ═══════ Vacío ═══════ */
.rida-empty-vacio {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
  padding: 48px 20px;
  background: var(--bg-card);
  border: 1px dashed var(--gray-300);
  border-radius: var(--radius-md);
}
.rida-empty-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--rida-light);
  color: var(--rida);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.rida-empty-vacio h3 {
  font-size: 16px;
  font-weight: 700;
  color: var(--gray-700);
}
.rida-empty-vacio p {
  font-size: 13px;
  color: var(--gray-500);
  max-width: 340px;
}

/* ═══════ Solicitudes de ayuda ═══════ */
.btn-solicitudes {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  background: var(--rida);
  border: 1.5px solid var(--rida);
  color: var(--white);
}
.btn-solicitudes:hover:not(:disabled) { filter: brightness(0.94); }
.sol-acciones { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.rida-vacio-inline {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 18px;
  font-size: 13px;
  color: var(--gray-500);
  text-align: center;
}
.sol-lista { display: flex; flex-direction: column; gap: 8px; margin-bottom: 8px; }
.sol-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 14px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
}
.sol-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sol-row-titulo { font-size: 13.5px; font-weight: 700; color: var(--gray-800); }
.sol-row-sub { font-size: 12px; color: var(--gray-500); }
.sol-row-fecha { font-size: 12px; color: var(--gray-400); white-space: nowrap; }
.sol-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}
.sol-badge--neutral { background: var(--gray-100); color: var(--gray-600); }
.sol-badge--info { background: #DBEAFE; color: #1D4ED8; }
.sol-badge--warning { background: #FEF3C7; color: #92400E; }
.sol-badge--success { background: #DCFCE7; color: #15803D; }
.sol-badge--danger { background: #FEE2E2; color: #B91C1C; }

@media (max-width: 768px) {
  .hero-top { flex-direction: column; align-items: flex-start; }
  .hero-derecha { justify-content: flex-start; }
  .hero-meta-item dd { white-space: normal; }
  .rida-seccion { flex-direction: column; align-items: flex-start; }
  .hero-busqueda { width: 100%; }
}
</style>
