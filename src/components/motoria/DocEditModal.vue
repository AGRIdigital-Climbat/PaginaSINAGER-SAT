<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { useModals } from '../../composables/useModals'
import { useTipos } from '../../composables/useTipos'
import AppIcon from './AppIcon.vue'

const { state, closeDocEdit } = useModals()
const { activos, loadTipos } = useTipos()

const form = reactive({ titulo: '', tipo_id: '', fecha_publicacion: '' })
const guardando = ref(false)
const mensaje = ref<any>(null)

watch(() => state.docEdit.doc, (doc) => {
  if (doc) {
    form.titulo = doc.titulo || ''
    form.tipo_id = doc.tipo_id ? String(doc.tipo_id) : ''
    form.fecha_publicacion = doc.fecha_publicacion || ''
    mensaje.value = null; loadTipos()
  }
})

async function guardar() {
  if (!form.titulo.trim()) { mensaje.value = { tipo: 'error', texto: 'El título no puede estar vacío' }; return }
  guardando.value = true; mensaje.value = null
  try {
    const r = await motoriaApi.editarDocumento(state.docEdit.doc.id, {
      titulo: form.titulo.trim(), tipo_id: parseInt(form.tipo_id), fecha_publicacion: form.fecha_publicacion || null
    })
    const d = await r.json()
    if (r.ok) { mensaje.value = { tipo: 'success', texto: d.mensaje }; setTimeout(() => closeDocEdit(), 700) }
    else { mensaje.value = { tipo: 'error', texto: d.detail || 'Error al actualizar' } }
  } catch { mensaje.value = { tipo: 'error', texto: 'Error de conexión' } }
  finally { guardando.value = false }
}
</script>

<template>
  <Transition name="modal">
    <div v-if="state.docEdit.show" class="mi-modal-overlay" @click.self="closeDocEdit">
      <div class="mi-modal mi-modal--sm">
        <div class="mi-modal-head">
          <h3>Editar documento</h3>
          <button class="mi-modal-close" @click="closeDocEdit"><AppIcon name="x" :size="18" /></button>
        </div>
        <div class="mi-modal-body">
          <div class="mi-field">
            <span class="mi-field-label">Título</span>
            <input v-model="form.titulo" class="mi-field-input" />
          </div>
          <div class="mi-field">
            <span class="mi-field-label">Tipo de norma</span>
            <select v-model="form.tipo_id" class="mi-field-input">
              <option value="">Seleccione...</option>
              <option v-for="t in activos" :key="t.id" :value="String(t.id)">{{ t.prioridad }} . {{ t.nombre }}</option>
            </select>
          </div>
          <div class="mi-field">
            <span class="mi-field-label">Fecha de publicación</span>
            <input v-model="form.fecha_publicacion" type="date" class="mi-field-input" />
          </div>
          <div v-if="mensaje" class="mi-alert" :class="mensaje.tipo === 'success' ? 'mi-alert--success' : 'mi-alert--error'" style="margin-top:6px">{{ mensaje.texto }}</div>
        </div>
        <div class="mi-modal-foot">
          <button class="mi-btn mi-btn-ghost" @click="closeDocEdit">Cancelar</button>
          <button class="mi-btn mi-btn-primary" :disabled="guardando" @click="guardar">
            <span v-if="guardando" class="mi-spin mi-spin--white"></span>
            Guardar cambios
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
