<template>
  <Teleport to="body">
    <Transition name="sm-fade">
      <div v-if="visible" class="sm-overlay" @click.self="cerrar">
        <div class="sm-modal">
          <div class="sm-head">
            <div>
              <h2 class="sm-title">Cargar requisito</h2>
              <p class="sm-sub">{{ requisito?.nombrePaso }}</p>
            </div>
            <button type="button" class="sm-close" title="Cerrar" @click="cerrar">✕</button>
          </div>

          <div class="sm-body">
            <p v-if="error" class="sm-alert">{{ error }}</p>

            <div class="sm-field">
              <label class="required" for="sr-file">Archivo (PDF)</label>
              <input id="sr-file" ref="fileInput" type="file" class="input" accept=".pdf,application/pdf" @change="onFile" />
              <p v-if="archivo" class="sm-file">{{ archivo.name }} · {{ tamano(archivo.size) }}</p>
              <p class="sm-help">Solo PDF, hasta 50 MB.</p>
            </div>

            <div class="sm-grid">
              <div class="sm-field">
                <label class="required" for="sr-nombre">Nombre del documento</label>
                <input id="sr-nombre" v-model.trim="form.nombre" type="text" class="input" placeholder="Ej. Informe técnico" />
              </div>
              <div class="sm-field">
                <label class="required" for="sr-fecha">Fecha</label>
                <input id="sr-fecha" v-model="form.fecha" type="date" class="input" />
              </div>
            </div>

            <div class="sm-field">
              <label for="sr-obs">Observaciones</label>
              <textarea
                id="sr-obs"
                v-model.trim="form.observaciones"
                rows="2"
                class="input"
                placeholder="Detalle del documento cargado..."
              ></textarea>
            </div>

            <p v-if="pisoRequisito" class="sm-alert sm-alert--warn">
              Este requisito ya tiene un documento válido. Al subir uno nuevo, el anterior queda como histórico.
            </p>
          </div>

          <div class="sm-foot">
            <div class="sm-foot-actions">
              <button type="button" class="btn btn-ghost" :disabled="store.subiendo" @click="cerrar">Cancelar</button>
              <button type="button" class="btn btn-primary" :disabled="!puedeSubir || store.subiendo" @click="subir">
                {{ store.subiendo ? 'Subiendo…' : 'Subir' }}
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
import { mensajeError } from '../../utils/solicitudes'
import type { SolicitudRequisitoEstado } from '../../types/solicitud'

const props = defineProps<{
  visible: boolean
  idSolicitud: number
  requisito: SolicitudRequisitoEstado | null
  /** Indica que ya existe un documento válido para este requisito. */
  pisoRequisito?: boolean
}>()

const emit = defineEmits<{ close: []; saved: [] }>()

const store = useSolicitudesStore()

const archivo = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const error = ref('')
const MAX_BYTES = 50 * 1024 * 1024

const form = ref({ nombre: '', fecha: new Date().toISOString().slice(0, 10), observaciones: '' })

const puedeSubir = computed(() => !!archivo.value && !!form.value.nombre && !!form.value.fecha)

function tamano(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0] ?? null
  error.value = ''
  if (f) {
    if (!/\.pdf$/i.test(f.name)) {
      error.value = 'Solo se permiten archivos PDF.'
      archivo.value = null
      input.value = ''
      return
    }
    if (f.size > MAX_BYTES) {
      error.value = 'El archivo supera el máximo de 50 MB.'
      archivo.value = null
      input.value = ''
      return
    }
    if (!form.value.nombre) form.value.nombre = f.name.replace(/\.pdf$/i, '')
  }
  archivo.value = f
}

function reset() {
  archivo.value = null
  error.value = ''
  form.value = { nombre: '', fecha: new Date().toISOString().slice(0, 10), observaciones: '' }
  if (fileInput.value) fileInput.value.value = ''
}

function cerrar() {
  emit('close')
}

async function subir() {
  if (!puedeSubir.value || !archivo.value || !props.requisito) return
  const ok = await store.subirDocumento(props.idSolicitud, {
    file: archivo.value,
    idRequisito: props.requisito.idRequisito,
    fechaDocumento: form.value.fecha,
    nombreDocumento: form.value.nombre,
    observaciones: form.value.observaciones || null
  })
  if (ok) {
    reset()
    emit('saved')
    emit('close')
  } else {
    error.value = store.error || mensajeError(new Error('Error'))
  }
}

watch(
  () => props.visible,
  (v) => {
    if (v) reset()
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
  z-index: 1160;
  padding: 24px;
  overflow-y: auto;
}
.sm-modal {
  background: var(--white);
  border-radius: var(--radius-lg);
  width: min(560px, 100%);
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
  padding: 16px 20px;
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
.sm-title { font-size: 16px; font-weight: 800; color: var(--white); margin: 0; }
.sm-sub { font-size: 12.5px; color: var(--rida-light); margin: 3px 0 0; }
.sm-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }
.sm-alert {
  padding: 10px 14px;
  border-radius: var(--radius);
  background: var(--danger-light);
  color: var(--danger-dark);
  font-size: 12.5px;
  margin: 0;
}
.sm-alert--warn { background: var(--warning-light); color: var(--warning-dark); }
.sm-field { display: flex; flex-direction: column; gap: 5px; }
.sm-field label {
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gray-500);
}
.sm-field label.required::after { content: ' *'; color: var(--danger); }
.sm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.sm-file { font-size: 12px; font-weight: 600; color: var(--rida-dark); margin: 0; }
.sm-help { font-size: 11.5px; color: var(--gray-500); margin: 0; }
.sm-foot {
  display: flex;
  justify-content: flex-end;
  padding: 12px 20px;
  background: var(--gray-50);
  border-top: 1px solid var(--gray-100);
}
.sm-foot-actions { display: flex; align-items: center; gap: 8px; }
.sm-fade-enter-active, .sm-fade-leave-active { transition: opacity 0.18s ease; }
.sm-fade-enter-from, .sm-fade-leave-to { opacity: 0; }
@media (max-width: 480px) {
  .sm-grid { grid-template-columns: 1fr; }
}
</style>