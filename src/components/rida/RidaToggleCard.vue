<template>
  <div class="rtoggle" :class="{ active: modelValue, disabled }">
    <label class="rtoggle-head">
      <input
        type="checkbox"
        :checked="modelValue"
        :disabled="disabled"
        @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
      />
      <span v-if="icon" class="rtoggle-icon" v-html="icon"></span>
      <span class="rtoggle-label">{{ label }}</span>
      <span class="rtoggle-check" aria-hidden="true">
        <svg v-if="modelValue" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
      </span>
    </label>
    <div v-if="modelValue && $slots.default" class="rtoggle-body">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: boolean
    label: string
    icon?: string
    disabled?: boolean
  }>(),
  { icon: '', disabled: false }
)

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<style scoped>
.rtoggle {
  border: 1.5px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--white);
  transition: var(--transition);
  overflow: hidden;
}
.rtoggle.active {
  border-color: var(--rida-accent);
  background: var(--rida-light);
}
.rtoggle.disabled {
  opacity: 0.6;
}
.rtoggle-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  cursor: pointer;
  user-select: none;
}
.rtoggle-head input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.rtoggle-icon {
  display: inline-flex;
  color: var(--gray-500);
  line-height: 0;
}
.rtoggle.active .rtoggle-icon {
  color: var(--rida-accent);
}
.rtoggle-icon :deep(svg) {
  width: 18px;
  height: 18px;
}
.rtoggle-label {
  flex: 1;
  font-size: 14px;
  font-weight: 700;
  color: var(--gray-700);
}
.rtoggle.active .rtoggle-label {
  color: var(--rida-dark);
}
.rtoggle-check {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1.5px solid var(--gray-300);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: transparent;
  flex-shrink: 0;
  transition: var(--transition);
}
.rtoggle.active .rtoggle-check {
  background: var(--rida-accent);
  border-color: var(--rida-accent);
  color: var(--white);
}
.rtoggle-body {
  padding: 0 14px 14px;
  animation: rtoggleReveal 0.18s ease;
}
@keyframes rtoggleReveal {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
