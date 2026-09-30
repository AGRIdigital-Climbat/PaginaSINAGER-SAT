<template>
  <div class="rseg" role="radiogroup">
    <button
      v-for="o in options"
      :key="String(o.value)"
      type="button"
      class="rseg-btn"
      :class="{ active: modelValue === o.value }"
      role="radio"
      :aria-checked="modelValue === o.value"
      @click="emit('update:modelValue', o.value)"
    >
      <span v-if="o.icon" class="rseg-icon" v-html="o.icon"></span>
      <span>{{ o.label }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: string | null
  options: Array<{ value: string; label: string; icon?: string }>
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<style scoped>
.rseg {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 4px;
  background: var(--gray-100);
  border-radius: var(--radius);
  border: 1px solid var(--gray-200);
}
.rseg-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--gray-500);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: var(--transition);
}
.rseg-btn:hover {
  color: var(--rida);
}
.rseg-btn.active {
  background: var(--white);
  color: var(--rida-accent);
  box-shadow: var(--shadow-sm);
}
.rseg-icon {
  display: inline-flex;
  line-height: 0;
}
.rseg-icon :deep(svg) {
  width: 15px;
  height: 15px;
}
</style>
