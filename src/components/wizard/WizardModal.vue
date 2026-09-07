<template>
  <Teleport to="body">
    <Transition name="wm-fade">
      <div v-if="visible" class="wm-overlay" @click.self="handleClose">
        <div class="wm-card" role="dialog" :aria-label="titulo">
          <div class="wm-header">
            <div class="wm-header-title">
              <span v-if="icono" class="wm-header-icon">{{ icono }}</span>
              <strong>{{ titulo }}</strong>
            </div>
            <button type="button" class="btn-close" aria-label="Cerrar" @click="handleClose">×</button>
          </div>
          <div class="wm-body">
            <slot />
          </div>
          <div v-if="!hideFooter" class="wm-footer">
            <button type="button" class="btn btn-outline" @click="handleClose">{{ cancelLabel }}</button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="submitDisabled"
              @click="$emit('submit')"
            >{{ submitLabel }}</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    visible: boolean
    titulo: string
    icono?: string
    submitLabel?: string
    cancelLabel?: string
    hideFooter?: boolean
    closeOnEsc?: boolean
    submitDisabled?: boolean
  }>(),
  {
    icono: '',
    submitLabel: 'Agregar',
    cancelLabel: 'Cancelar',
    hideFooter: false,
    closeOnEsc: true,
    submitDisabled: false
  }
)

const emit = defineEmits<{
  close: []
  submit: []
}>()

function handleClose() {
  emit('close')
}

function onKeydown(e: KeyboardEvent) {
  if (props.closeOnEsc && e.key === 'Escape' && props.visible) {
    handleClose()
  }
}

watch(
  () => props.visible,
  (v) => {
    if (v) {
      document.body.classList.add('wm-open')
    } else {
      document.body.classList.remove('wm-open')
    }
  }
)

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.classList.remove('wm-open')
})
</script>

<style scoped>
.wm-overlay {
  position: fixed;
  inset: 0;
  z-index: 1060;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(2px);
}
.wm-card {
  width: 100%;
  max-width: var(--wm-max-width, 520px);
  max-height: calc(100vh - 40px);
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.wm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--gray-200);
}
.wm-header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  color: var(--secondary);
}
.wm-header-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: var(--primary-50);
  color: var(--primary);
}
.wm-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}
.wm-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--gray-200);
  background: var(--gray-50);
}
body.wm-open { overflow: hidden; }

.wm-fade-enter-active,
.wm-fade-leave-active {
  transition: opacity 0.2s ease;
}
.wm-fade-enter-active .wm-card,
.wm-fade-leave-active .wm-card {
  transition: transform 0.2s ease;
}
.wm-fade-enter-from,
.wm-fade-leave-to {
  opacity: 0;
}
.wm-fade-enter-from .wm-card,
.wm-fade-leave-to .wm-card {
  transform: translateY(12px) scale(0.98);
}
</style>