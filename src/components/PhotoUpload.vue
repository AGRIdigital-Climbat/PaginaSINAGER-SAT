<template>
  <div class="photo-upload" style="margin-top:12px">
    <label class="photo-label">{{ label }}</label>
    <div v-if="!tieneCoordenadas" class="photo-disabled">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <span>Capture coordenadas GPS primero para poder adjuntar foto</span>
    </div>
    <div v-else class="photo-area" @click="triggerInput" @dragover.prevent @drop.prevent="onDrop">
      <input ref="fileInput" type="file" accept="image/*" class="hidden-input" @change="onFileSelect" />
      <div v-if="!foto" class="photo-placeholder">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
        <p>Haga clic o arrastre una imagen</p>
        <span>JPG, PNG (max 5MB)</span>
      </div>
      <div v-else class="photo-preview">
        <img :src="foto" alt="Preview" />
        <button type="button" class="remove-btn" @click.stop="removePhoto">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  tieneCoordenadas: boolean
  foto: string | null
  label?: string
}>()

const emit = defineEmits<{ 'update:foto': [value: string | null] }>()
const fileInput = ref<HTMLInputElement | null>(null)

function triggerInput() { fileInput.value?.click() }

function onFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.[0]) processFile(input.files[0])
}

function onDrop(e: DragEvent) {
  const file = e.dataTransfer?.files?.[0]
  if (file && file.type.startsWith('image/')) processFile(file)
}

function processFile(file: File) {
  if (file.size > 5 * 1024 * 1024) {
    alert('La imagen no debe superar 5MB')
    return
  }
  emit('update:foto', URL.createObjectURL(file))
}

function removePhoto() {
  emit('update:foto', null)
  if (fileInput.value) fileInput.value.value = ''
}
</script>

<style scoped>
.photo-upload { display: flex; flex-direction: column; gap: 6px; }
.photo-label { font-size: 11px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: 0.04em; }
.photo-disabled { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: var(--gray-50); border: 1px dashed var(--gray-300); border-radius: var(--radius); font-size: 12px; color: var(--gray-400); }
.photo-area { border: 2px dashed var(--gray-200); border-radius: var(--radius-md); cursor: pointer; transition: var(--transition); overflow: hidden; }
.photo-area:hover { border-color: var(--primary-light); background: var(--primary-50); }
.hidden-input { display: none; }
.photo-placeholder { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 32px; text-align: center; }
.photo-placeholder p { font-size: 13px; color: var(--gray-500); font-weight: 500; }
.photo-placeholder span { font-size: 11px; color: var(--gray-400); }
.photo-preview { position: relative; max-height: 200px; }
.photo-preview img { width: 100%; height: 200px; object-fit: cover; display: block; }
.remove-btn { position: absolute; top: 8px; right: 8px; width: 28px; height: 28px; border-radius: 50%; background: rgba(0,0,0,0.6); border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.remove-btn:hover { background: var(--danger); }
</style>
