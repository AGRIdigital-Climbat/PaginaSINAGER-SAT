<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  show: boolean
  doc?: any
  url?: string
}>()

const emit = defineEmits<{ close: [] }>()

const blobUrl = ref('')
const cargando = ref(false)
const error = ref('')

watch(() => [props.show, props.url], async ([show, url]) => {
  if (!show || !url) {
    if (blobUrl.value) { URL.revokeObjectURL(blobUrl.value); blobUrl.value = '' }
    return
  }
  cargando.value = true
  error.value = ''
  try {
    const r = await fetch(url as string)
    if (!r.ok) throw new Error(`Error ${r.status}`)
    const b = await r.blob()
    if (blobUrl.value) URL.revokeObjectURL(blobUrl.value)
    blobUrl.value = URL.createObjectURL(b)
  } catch (e: any) {
    error.value = 'No se pudo cargar el PDF: ' + (e?.message || '')
  } finally { cargando.value = false }
})

onBeforeUnmount(() => {
  if (blobUrl.value) URL.revokeObjectURL(blobUrl.value)
})

function close() { emit('close') }
</script>

<template>
  <Transition name="modal">
    <div v-if="show" class="mi-modal-overlay" @click.self="close">
      <div class="mi-modal mi-modal--lg mi-modal--pdf">
        <div class="mi-modal-head">
          <h3 style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60%">
            {{ doc ? doc.titulo : 'Vista previa del documento' }}
          </h3>
          <div style="display:flex;align-items:center;gap:10px">
            <a v-if="url" class="mi-btn mi-btn-ghost mi-btn-sm" :href="url" download target="_blank" rel="noopener">
              <AppIcon name="download" :size="14" />
              Descargar
            </a>
            <button class="mi-modal-close" @click="close">
              <AppIcon name="x" :size="18" />
            </button>
          </div>
        </div>
        <div class="mi-modal-body mi-pdf-body">
          <div v-if="cargando" class="pdf-state">
            <div class="mi-spin" style="width:28px;height:28px"></div>
            Cargando PDF...
          </div>
          <div v-else-if="error" class="mi-empty">{{ error }}</div>
          <iframe v-else-if="blobUrl" :src="blobUrl" class="pdf-iframe" title="Vista previa del documento"></iframe>
          <div v-else class="mi-empty">No se pudo cargar el documento.</div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-enter-active, .modal-leave-active { transition: opacity 0.2s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }

.mi-modal--pdf {
  width: min(1200px, calc(100vw - 40px));
  height: 95vh;
  max-height: 95vh;
}
.mi-pdf-body {
  flex: 1;
  min-height: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}
.pdf-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--gray-400);
}
.pdf-iframe {
  flex: 1;
  width: 100%;
  border: 0;
  border-radius: 0 0 12px 12px;
  background: var(--gray-100);
}
</style>