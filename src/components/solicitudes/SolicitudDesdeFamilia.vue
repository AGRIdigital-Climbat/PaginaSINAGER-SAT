<template>
  <div class="sa-panel">
    <!-- ═══════ ENCABEZADO ═══════ -->
    <div class="sa-head">
      <div class="sa-head-txt">
        <span class="sa-paso">3</span>
        <div>
          <h3 class="sa-titulo">Solicitud de ayuda humanitaria</h3>
          <p class="sa-sub">
            Crea la solicitud de esta localidad y adjunta la carta firmada por la comunidad.
          </p>
        </div>
      </div>
      <span v-if="solicitudes.length" class="sa-count">{{ solicitudes.length }}</span>
    </div>

    <p v-if="error" class="sa-alert">{{ error }}</p>
    <p v-if="aviso" class="sa-ok"><b>{{ aviso }}</b></p>

    <!-- ═══════ LISTA DE SOLICITUDES DE LA LOCALIDAD ═══════ -->
    <div v-if="cargando" class="sa-vacio">Cargando solicitudes de la localidad…</div>

    <div v-else-if="!solicitudes.length" class="sa-vacio">
      Esta localidad todavía no tiene solicitudes de ayuda.
    </div>

    <ul v-else class="sa-lista">
      <li v-for="sol in solicitudes" :key="sol.idSolicitud" class="sa-item">
        <div class="sa-item-info">
          <p class="sa-item-nombre">
            {{ sol.nombreModalidad || 'Modalidad sin definir' }}
            <span class="sa-badge" :class="`sa-badge--${tonoEtapa(sol.etapa)}`">{{ etiquetaEtapa(sol.etapa) }}</span>
          </p>
          <p class="sa-item-meta">
            {{ codigoSolicitud(sol.idSolicitud, sol.fechaInicio) }} · {{ fecha(sol.fechaInicio) }}
          </p>
        </div>

        <div class="sa-item-acciones">
          <!-- La carta solo se adjunta en borrador: es el requisito editable. -->
          <button
            v-if="puedeCargar(sol)"
            type="button"
            class="btn btn-sm btn-primary"
            @click="abrirCarta(sol)"
          >
            {{ tieneCarta(sol) ? 'Reemplazar carta' : 'Cargar carta' }}
          </button>
          <button type="button" class="btn btn-sm btn-ghost" @click="abrirDetalle(sol)">Ver solicitud</button>
        </div>
      </li>
    </ul>

    <div class="sa-foot">
      <button
        type="button"
        class="btn sa-btn-crear"
        :disabled="creando"
        @click="crearAbierta = true"
      >
        {{ solicitudes.length ? '+ Nueva solicitud' : 'Crear solicitud de ayuda' }}
      </button>
      <span class="sa-foot-hint">La solicitud nace en <b>Borrador</b>.</span>
    </div>

    <!-- ═══════ MODAL CREAR SOLICITUD ═══════ -->
    <NuevaSolicitudModal
      :visible="crearAbierta"
      :id-formulario="idFormulario"
      subtitulo="Ayuda humanitaria para esta localidad"
      @close="crearAbierta = false"
      @created="onCreada"
    />

    <!-- ═══════ MODAL CARGAR CARTA ═══════ -->
    <SubirRequisitoModal
      :visible="cartaAbierta"
      :id-solicitud="cartaSolicitud?.idSolicitud ?? 0"
      :requisito="cartaRequisito"
      :piso-requisito="!!cartaRequisito?.completado"
      @close="cerrarCarta"
      @saved="onCartaGuardada"
    />
  </div>
</template>

<script setup lang="ts">
/* Punto de entrada de la ayuda humanitaria desde el registro de familias.
 *
 * La carta de solicitud es el único requisito documental que se carga desde
 * SINAGER-SAT; el resto de los soportes llega desde el EDAN (ver
 * `esRequisitoNotaSolicitud`). Por eso este panel busca ese requisito concreto
 * en el checklist de la solicitud y no muestra la lista completa.
 */
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSolicitudesStore } from '../../stores/solicitudes'
import { useAuthStore } from '../../stores/auth'
import { solicitudesService } from '../../api/solicitudes'
import NuevaSolicitudModal from './NuevaSolicitudModal.vue'
import SubirRequisitoModal from './SubirRequisitoModal.vue'
import {
  codigoSolicitud,
  esRequisitoNotaSolicitud,
  etiquetaEtapa,
  fecha,
  puedeGestionarSolicitudes,
  tonoEtapa
} from '../../utils/solicitudes'
import type { Solicitud, SolicitudRequisitoEstado } from '../../types/solicitud'

const props = defineProps<{ idFormulario: number | null }>()

const router = useRouter()
const store = useSolicitudesStore()
const auth = useAuthStore()

const solicitudes = ref<Solicitud[]>([])
const cargando = ref(false)
const creando = ref(false)
const error = ref('')
const aviso = ref('')

const crearAbierta = ref(false)
const cartaAbierta = ref(false)
const cartaSolicitud = ref<Solicitud | null>(null)
const cartaRequisito = ref<SolicitudRequisitoEstado | null>(null)

const puedeCrear = computed(() => props.idFormulario != null && puedeGestionarSolicitudes(auth.idRol))

/** Solo se adjunta en borrador: después la carta queda congelada. */
function puedeCargar(sol: Solicitud): boolean {
  return sol.etapa?.toUpperCase() === 'BORRADOR' && puedeCrear.value
}

/** Estado de la carta por solicitud, leído del checklist. */
const checklists = ref<Record<number, SolicitudRequisitoEstado[]>>({})

function notaDe(sol: Solicitud): SolicitudRequisitoEstado | null {
  return (checklists.value[sol.idSolicitud] ?? []).find((r) => esRequisitoNotaSolicitud(r)) ?? null
}

function tieneCarta(sol: Solicitud): boolean {
  return notaDe(sol)?.completado === true
}

async function cargar() {
  if (!props.idFormulario) {
    solicitudes.value = []
    return
  }
  cargando.value = true
  error.value = ''
  try {
    const { rows } = await solicitudesService.listar({ idFormulario: props.idFormulario, limit: 20 })
    solicitudes.value = rows
    // El checklist solo se pide para las solicitudes en borrador: es el único
    // caso donde la carta se puede cargar o reemplazar.
    await Promise.all(
      rows
        .filter((s) => s.etapa?.toUpperCase() === 'BORRADOR')
        .map(async (s) => {
          try {
            checklists.value[s.idSolicitud] = await solicitudesService.checklist(s.idSolicitud)
          } catch {
            checklists.value[s.idSolicitud] = []
          }
        })
    )
  } catch (e: any) {
    error.value = store.error || 'No se pudieron cargar las solicitudes de la localidad.'
    console.error('[rida] solicitudes de la localidad', e.response?.status, e.response?.data)
  } finally {
    cargando.value = false
  }
}

async function abrirCarta(sol: Solicitud) {
  cartaSolicitud.value = sol
  cartaRequisito.value = notaDe(sol)
  if (!cartaRequisito.value) {
    aviso.value = ''
    error.value =
      'La modalidad de esta solicitud no tiene un requisito de nota de solicitud, así que no hay dónde adjuntar la carta.'
    cartaAbierta.value = false
    return
  }
  error.value = ''
  cartaAbierta.value = true
}

function cerrarCarta() {
  cartaAbierta.value = false
  cartaRequisito.value = null
  cartaSolicitud.value = null
}

async function onCartaGuardada() {
  const id = cartaSolicitud.value?.idSolicitud
  cerrarCarta()
  if (id) {
    try {
      checklists.value[id] = await solicitudesService.checklist(id)
    } catch {
      checklists.value[id] = []
    }
  }
  aviso.value = 'Carta de solicitud adjunta.'
}

function onCreada(idSolicitud: number) {
  aviso.value = `Solicitud creada. Ya puedes cargar la carta en el expediente ${codigoSolicitud(idSolicitud)}.`
  cargar()
}

function abrirDetalle(sol: Solicitud) {
  router.push({ name: 'solicitud-detalle', params: { id: String(sol.idSolicitud) } })
}

watch(() => props.idFormulario, cargar, { immediate: true })
watch(crearAbierta, (v) => { if (v) aviso.value = '' })
</script>

<style scoped>
.sa-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid var(--rida);
  border-radius: var(--radius-lg);
  background: var(--rida-light);
  padding: 14px 16px;
}

.sa-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.sa-head-txt { display: flex; gap: 11px; align-items: flex-start; }
.sa-paso {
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
.sa-titulo { font-size: 14px; font-weight: 700; color: var(--gray-800); margin: 2px 0 0; }
.sa-sub { font-size: 12px; color: var(--gray-500); margin: 3px 0 0; line-height: 1.45; }
.sa-count {
  font-size: 11px;
  font-weight: 700;
  background: var(--white);
  color: var(--rida);
  padding: 2px 9px;
  border-radius: 999px;
}

.sa-alert { font-size: 12.5px; color: #B91C1C; background: #FEE2E2; border-radius: var(--radius); padding: 9px 12px; margin: 0; }
.sa-ok { font-size: 12.5px; color: #15803D; background: #DCFCE7; border-radius: var(--radius); padding: 9px 12px; margin: 0; }
.sa-vacio { font-size: 12.5px; color: var(--gray-500); text-align: center; padding: 14px 0; }

.sa-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.sa-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  flex-wrap: wrap;
}
.sa-item-info { min-width: 0; }
.sa-item-nombre { margin: 0; font-size: 13px; font-weight: 700; color: var(--gray-800); display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.sa-item-meta { margin: 3px 0 0; font-size: 11.5px; color: var(--gray-500); }
.sa-item-acciones { display: flex; gap: 6px; flex-wrap: wrap; }

.sa-badge { font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.sa-badge--neutral { background: var(--gray-100); color: var(--gray-600); }
.sa-badge--info { background: #DBEAFE; color: #1D4ED8; }
.sa-badge--warning { background: #FEF3C7; color: #92400E; }
.sa-badge--success { background: #DCFCE7; color: #15803D; }
.sa-badge--danger { background: #FEE2E2; color: #B91C1C; }

.sa-foot { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.sa-btn-crear { background: var(--rida); color: var(--white); border: none; font-weight: 700; }
.sa-btn-crear:hover:not(:disabled) { filter: brightness(0.94); }
.sa-btn-crear:disabled { opacity: 0.55; cursor: not-allowed; }
.sa-foot-hint { font-size: 11.5px; color: var(--gray-500); }
</style>
