<template>
  <Teleport to="body">
    <Transition name="sm-fade">
      <div v-if="visible" class="sm-overlay" @click.self="cerrar">
        <div class="sm-modal">
          <div class="sm-head">
            <div>
              <h2 class="sm-title">Nueva solicitud de ayuda</h2>
              <p class="sm-sub">
                <template v-if="subtitulo">{{ subtitulo }}</template>
                <template v-else>Solicitud de ayuda humanitaria sobre un RIDA</template>
              </p>
            </div>
            <button type="button" class="sm-close" title="Cerrar" @click="cerrar">✕</button>
          </div>

          <div class="sm-body">
            <p v-if="store.error" class="sm-alert">{{ store.error }}</p>

            <div class="sm-field">
              <label class="required" for="sm-formulario">RIDA / localidad</label>
              <select
                id="sm-formulario"
                v-model="form.idFormulario"
                class="input"
                :disabled="formularioFijo || !formularios.length"
                @change="onFormularioChange"
              >
                <option value="">Seleccionar localidad</option>
                <option v-for="f in formularios" :key="f.idFormulario" :value="f.idFormulario">
                  {{ f.localidad || 'Localidad' }}
                  <template v-if="f.municipioNombre"> — {{ f.municipioNombre }}</template>
                  <template v-if="f.idFormulario === idFormulario"> (esta localidad)</template>
                </option>
              </select>
              <p v-if="!formularios.length" class="sm-help sm-help--warn">
                No hay localidades disponibles para crear la solicitud.
              </p>
            </div>

            <div class="sm-field">
              <label class="required" for="sm-modalidad">Modalidad de la solicitud</label>
              <select id="sm-modalidad" v-model.number="form.idModalidad" class="input" @change="cargarRequisitos">
                <option :value="0">Seleccionar modalidad</option>
                <option v-for="m in store.modalidadesActivas" :key="m.idModalidad" :value="m.idModalidad">
                  {{ m.nombre }}
                </option>
              </select>
              <p v-if="modalidad?.descripcion" class="sm-help">{{ modalidad.descripcion }}</p>
              <p v-if="!store.modalidadesActivas.length" class="sm-help sm-help--warn">
                El catálogo de modalidades aún no está disponible.
              </p>
            </div>

            <div v-if="requisitos.length" class="sm-req">
              <p class="sm-req-titulo">
                Requisitos de la modalidad
                <span class="sm-req-count">{{ requisitos.length }}</span>
              </p>
              <ul class="sm-req-lista">
                <li v-for="r in requisitos" :key="r.idRequisito">
                  <span class="sm-req-ord">{{ r.orden }}</span>
                  {{ r.nombrePaso }}
                  <span v-if="r.esDocumento !== false" class="sm-tag sm-tag--doc">documento</span>
                  <span v-else-if="r.esHitoAprobacion" class="sm-tag sm-tag--aprob">aprobación</span>
                </li>
              </ul>
            </div>

            <div class="sm-field">
              <label for="sm-obs">Observaciones</label>
              <textarea
                id="sm-obs"
                v-model.trim="form.observaciones"
                rows="3"
                class="input"
                placeholder="Ej. Se solicita ayuda para 12 familias afectadas por el desbordamiento del río..."
              ></textarea>
              <p class="sm-help">Podrás ampliarlo mientras la solicitud esté en Borrador.</p>
            </div>
          </div>

          <div class="sm-foot">
            <span class="sm-foot-hint">La solicitud nace en <b>Borrador</b></span>
            <div class="sm-foot-actions">
              <button type="button" class="btn btn-ghost" :disabled="store.cargando" @click="cerrar">Cancelar</button>
              <button
                type="button"
                class="btn btn-primary"
                :disabled="!puedeCrear || store.cargando"
                @click="crear"
              >
                {{ store.cargando ? 'Creando…' : 'Crear solicitud' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSolicitudesStore } from '../../stores/solicitudes'
import { solicitudesService } from '../../api/solicitudes'
import type { SolicitudRequisito } from '../../types/solicitud'
import type { LocalidadEvento } from '../../types/rida'

const props = withDefaults(
  defineProps<{
    visible: boolean
    /** Localidades (formularios) del RIDA; se elige una para crear. */
    formularios?: LocalidadEvento[]
    /** Si viene fijada, no se puede cambiar (uso desde el detalle del formulario). */
    idFormulario?: number | null
    subtitulo?: string | null
  }>(),
  { formularios: () => [], idFormulario: null, subtitulo: null }
)

const emit = defineEmits<{ close: []; created: [id: number] }>()

const store = useSolicitudesStore()

const formularioFijo = computed(() => props.idFormulario != null && props.idFormulario > 0)
const formularios = computed(() =>
  props.formularios.filter((f): f is LocalidadEvento & { idFormulario: number } => f.idFormulario != null)
)

const form = ref<{ idFormulario: number | ''; idModalidad: number; observaciones: string }>({
  idFormulario: '',
  idModalidad: 0,
  observaciones: ''
})

const requisitos = ref<SolicitudRequisito[]>([])
const modalidad = computed(() => store.modalidadesActivas.find((x) => x.idModalidad === form.value.idModalidad))

const puedeCrear = computed(
  () => formularioFijo.value || (form.value.idFormulario !== '' && form.value.idModalidad > 0)
)

async function cargarRequisitos() {
  requisitos.value = []
  if (!form.value.idModalidad) return
  try {
    requisitos.value = await solicitudesService.requisitos(form.value.idModalidad)
  } catch {
    requisitos.value = []
  }
}

function onFormularioChange() {
  requisitos.value = []
}

function reset() {
  form.value = {
    idFormulario: formularioFijo.value ? (props.idFormulario as number) : '',
    idModalidad: 0,
    observaciones: ''
  }
  requisitos.value = []
}

function cerrar() {
  emit('close')
}

async function crear() {
  if (!puedeCrear.value) return
  const idFormulario = formularioFijo.value ? (props.idFormulario as number) : Number(form.value.idFormulario)
  const idEventoRida = formularios.value.find((f) => f.idFormulario === idFormulario)?.idEventoRida ?? null
  if (!idEventoRida) return
  const nueva = await store.crear({
    idEventoRida,
    idModalidad: form.value.idModalidad,
    observaciones: form.value.observaciones || null
  })
  if (nueva) {
    emit('created', nueva.idSolicitud)
    emit('close')
  }
}

watch(
  () => props.visible,
  (v) => {
    if (!v) return
    reset()
    store.limpiarAvisos()
    store.cargarCatalogos()
  },
  { immediate: true }
)
</script>

<style scoped>
.sm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1150;
  padding: 24px;
  overflow-y: auto;
}
.sm-modal {
  background: var(--white);
  border-radius: var(--radius-lg);
  width: min(620px, 100%);
  max-height: calc(100vh - 48px);
  margin: auto;
  box-shadow: var(--shadow-xl);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.sm-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding: 18px 22px;
  border-bottom: 1px solid var(--gray-100);
  background: linear-gradient(135deg, var(--rida) 0%, var(--rida-dark) 100%);
}
.sm-close {
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.15);
  color: var(--white);
  border: none;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
}
.sm-close:hover { background: rgba(255, 255, 255, 0.3); }
.sm-title { font-size: 17px; font-weight: 800; color: var(--white); margin: 0; }
.sm-sub { font-size: 12.5px; color: var(--rida-light); margin: 3px 0 0; opacity: 0.9; }
.sm-body { padding: 20px 22px; overflow-y: auto; flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 16px; }
.sm-alert {
  padding: 10px 14px;
  border-radius: var(--radius);
  background: var(--danger-light);
  color: var(--danger-dark);
  font-size: 13px;
}
.sm-field { display: flex; flex-direction: column; gap: 5px; }
.sm-field label {
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gray-500);
}
.sm-field label.required::after { content: ' *'; color: var(--danger); }
.sm-help { font-size: 11.5px; color: var(--gray-500); margin: 2px 0 0; }
.sm-help--warn { color: var(--warning); font-weight: 600; }
.sm-req {
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--rida-light);
  padding: 12px 14px;
}
.sm-req-titulo {
  margin: 0 0 8px;
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gray-600);
  display: flex;
  align-items: center;
  gap: 8px;
}
.sm-req-count {
  background: var(--rida);
  color: var(--white);
  border-radius: 999px;
  padding: 1px 7px;
  font-size: 11px;
}
.sm-req-lista {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 190px;
  overflow-y: auto;
}
.sm-req-lista li {
  font-size: 12.5px;
  color: var(--gray-700);
  display: flex;
  align-items: center;
  gap: 7px;
}
.sm-req-ord {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--white);
  border: 1px solid var(--gray-200);
  color: var(--gray-500);
  font-size: 10.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.sm-tag {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  padding: 2px 6px;
  border-radius: 4px;
}
.sm-tag--doc { background: #DBEAFE; color: #1D4ED8; }
.sm-tag--aprob { background: #FEF3C7; color: #92400E; }
.sm-foot {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 22px;
  background: var(--gray-50);
  border-top: 1px solid var(--gray-100);
}
.sm-foot-hint { font-size: 12px; color: var(--gray-500); }
.sm-foot-actions { display: flex; align-items: center; gap: 8px; }
.sm-fade-enter-active, .sm-fade-leave-active { transition: opacity 0.18s ease; }
.sm-fade-enter-from, .sm-fade-leave-to { opacity: 0; }
</style>