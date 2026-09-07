<template>
  <div class="wsh-row">
    <span v-if="icono" class="wsh-icon" v-html="icono" />
    <div class="wsh-titulo">{{ titulo }}</div>
    <span v-if="itemCount > 0" class="wsh-count">{{ itemCount }}</span>
    <button type="button" class="btn btn-primary wsh-btn" @click="$emit('agregar')">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
      {{ botonAgregar }}
    </button>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    titulo: string
    icono?: string
    botonAgregar?: string
    itemCount?: number
  }>(),
  { icono: '', botonAgregar: 'Agregar', itemCount: 0 }
)

defineEmits<{ agregar: [] }>()
</script>

<style scoped>
.wsh-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
}
.wsh-icon {
  flex-shrink: 0;
  display: inline-flex;
  color: var(--primary);
}
.wsh-icon :deep(svg) {
  width: 20px;
  height: 20px;
}
.wsh-titulo {
  flex: 1;
  font-size: 15px;
  font-weight: 700;
  color: var(--gray-800);
}
.wsh-count {
  flex-shrink: 0;
  padding: 2px 8px;
  border-radius: 20px;
  background: var(--primary-50);
  color: var(--primary);
  font-size: 12px;
  font-weight: 700;
}
.wsh-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 8px;
}
</style>