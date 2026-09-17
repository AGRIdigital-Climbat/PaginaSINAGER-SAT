<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { useModals } from '../../composables/useModals'
import { useTipos } from '../../composables/useTipos'
import AppIcon from './AppIcon.vue'

const { state, closeTipoModal } = useModals()
const { loadTipos } = useTipos()

const form = reactive({ nombre: '', prioridad: 20, activo: true })
const guardando = ref(false)
const mensaje = ref<any>(null)

watch(() => [state.tipo.show, state.tipo.tipo], ([show, tipo]) => {
  if (show) {
    if (tipo) { form.nombre = tipo.nombre; form.prioridad = tipo.prioridad; form.activo = tipo.activo !== false }
    else { form.nombre = ''; form.prioridad = 20; form.activo = true }
    mensaje.value = null
  }
})

async function guardar() {
  if (!form.nombre.trim()) { mensaje.value = { tipo: 'error', texto: 'El nombre no puede estar vacío' }; return }
  guardando.value = true; mensaje.value = null
  try {
    let r: Response
    if (state.tipo.tipo) {
      r = await motoriaApi.editarTipo(state.tipo.tipo.id, { nombre: form.nombre.trim(), prioridad: form.prioridad, activo: form.activo })
    } else {
      r = await motoriaApi.crearTipo({ nombre: form.nombre.trim(), prioridad: form.prioridad })
    }
    const d = await r.json()
    if (r.ok) { mensaje.value = { tipo: 'success', texto: d.mensaje }; await loadTipos(); setTimeout(() => closeTipoModal(), 700) }
    else { mensaje.value = { tipo: 'error', texto: d.detail || 'Error al guardar' } }
  } catch { mensaje.value = { tipo: 'error', texto: 'Error de conexión' } }
  finally { guardando.value = false }
}
</script>

<template>
  <Transition name="modal">
    <div v-if="state.tipo.show" class="mi-modal-overlay" @click.self="closeTipoModal">
      <div class="mi-modal mi-modal--sm">
        <div class="mi-modal-head">
          <h3>{{ state.tipo.tipo ? 'Editar tipo de norma' : 'Nuevo tipo de norma' }}</h3>
          <button class="mi-modal-close" @click="closeTipoModal"><AppIcon name="x" :size="18" /></button>
        </div>
        <div class="mi-modal-body">
          <div class="mi-field">
            <span class="mi-field-label">Nombre</span>
            <input v-model="form.nombre" class="mi-field-input" placeholder="Ej: Ley Municipal" />
          </div>
          <div class="mi-field">
            <span class="mi-field-label">Prioridad (1 = mayor jerarquía)</span>
            <input v-model.number="form.prioridad" type="number" min="1" class="mi-field-input" />
          </div>
          <label class="mi-field-check" style="margin-bottom:16px">
            <input v-model="form.activo" type="checkbox" />
            Tipo activo (visible en el chat y en subir documentos)
          </label>
          <div v-if="mensaje" class="mi-alert" :class="mensaje.tipo === 'success' ? 'mi-alert--success' : 'mi-alert--error'">{{ mensaje.texto }}</div>
        </div>
        <div class="mi-modal-foot">
          <button class="mi-btn mi-btn-ghost" @click="closeTipoModal">Cancelar</button>
          <button class="mi-btn mi-btn-primary" :disabled="guardando" @click="guardar">
            <span v-if="guardando" class="mi-spin mi-spin--white"></span>
            Guardar
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-enter-active, .modal-leave-active { transition: opacity 0.2s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
</style>
