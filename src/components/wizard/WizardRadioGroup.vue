<template>
  <div
    class="wrg-grupo"
    :class="direction === 'row' ? 'is-row' : 'is-col'"
    role="radiogroup"
  >
    <label
      v-for="opcion in options"
      :key="String(opcion.value)"
      class="wrg-opcion"
      :class="{ active: isSelected(opcion.value), disabled: disabled }"
    >
      <input
        type="radio"
        class="wrg-input"
        :name="groupName"
        :value="opcion.value as any"
        :checked="isSelected(opcion.value)"
        :disabled="disabled"
        @change="$emit('update:modelValue', opcion.value)"
      >
      <span class="wrg-circulo" aria-hidden="true" />
      <span class="wrg-label">
        {{ opcion.label }}
        <small v-if="opcion.descripcion" class="wrg-descripcion">{{ opcion.descripcion }}</small>
      </span>
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export interface WizardRadioOption {
  label: string
  value: string | number | boolean
  descripcion?: string
}

const props = withDefaults(
  defineProps<{
    modelValue: string | number | boolean | null
    options: WizardRadioOption[]
    direction?: 'row' | 'col'
    disabled?: boolean
    name?: string
  }>(),
  { direction: 'col', disabled: false, name: '' }
)

defineEmits<{
  'update:modelValue': [value: string | number | boolean]
}>()

const groupName = computed(() => {
  if (props.name) return props.name
  const uid = Math.random().toString(36).slice(2, 8)
  return `wrg-${uid}`
})

function isSelected(value: string | number | boolean): boolean {
  return props.modelValue === value
}
</script>

<style scoped>
.wrg-grupo {
  display: flex;
  gap: 8px;
}
.wrg-grupo.is-col {
  flex-direction: column;
}
.wrg-grupo.is-row {
  flex-direction: row;
  flex-wrap: wrap;
}
.wrg-opcion {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1.5px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--white);
  cursor: pointer;
  transition: var(--transition);
  user-select: none;
}
.wrg-grupo.is-col .wrg-opcion {
  width: 100%;
}
.wrg-opcion:hover:not(.disabled) {
  border-color: var(--primary-200);
}
.wrg-opcion.active {
  border-color: var(--primary);
  background: var(--primary-50);
}
.wrg-opcion.disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.wrg-input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.wrg-circulo {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid var(--gray-400);
  background: var(--white);
  transition: var(--transition);
}
.wrg-opcion.active .wrg-circulo {
  border-color: var(--primary);
  border-width: 5px;
}
.wrg-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-700);
  display: flex;
  flex-direction: column;
}
.wrg-opcion.active .wrg-label {
  color: var(--primary);
}
.wrg-descripcion {
  font-size: 11px;
  font-weight: 400;
  color: var(--gray-500);
  margin-top: 1px;
}
</style>