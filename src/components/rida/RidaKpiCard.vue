<template>
  <div class="rkpi" :class="[`rkpi-${tone}`, { 'rkpi-compact': compact }]">
    <span v-if="icon" class="rkpi-icon" v-html="icon"></span>
    <div class="rkpi-body">
      <span class="rkpi-value">{{ display }}</span>
      <span class="rkpi-label">{{ label }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useCountUp } from '../../composables/useCountUp'

const props = withDefaults(
  defineProps<{
    label: string
    value: number
    icon?: string
    tone?: 'rida' | 'purple' | 'warning' | 'info' | 'success' | 'gray'
    compact?: boolean
  }>(),
  { icon: '', tone: 'rida', compact: false }
)

const display = useCountUp(computed(() => props.value))
</script>

<style scoped>
.rkpi {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  transition: var(--transition);
}
.rkpi:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}
.rkpi-icon {
  width: 40px;
  height: 40px;
  border-radius: var(--radius);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.rkpi-icon :deep(svg) {
  width: 20px;
  height: 20px;
}
.rkpi-body {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}
.rkpi-value {
  font-size: 26px;
  font-weight: 800;
  color: var(--gray-800);
}
.rkpi-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-500);
  text-transform: uppercase;
  letter-spacing: 0.02em;
  margin-top: 2px;
}
.rkpi-rida .rkpi-icon { background: var(--rida-light); color: var(--rida); }
.rkpi-purple .rkpi-icon { background: var(--purple-light); color: var(--purple); }
.rkpi-warning .rkpi-icon { background: var(--warning-light); color: var(--warning); }
.rkpi-info .rkpi-icon { background: var(--info-light); color: var(--info); }
.rkpi-success .rkpi-icon { background: var(--success-light); color: var(--success); }
.rkpi-gray .rkpi-icon { background: var(--gray-100); color: var(--gray-600); }

.rkpi-compact {
  gap: 10px;
  padding: 10px 12px;
}
.rkpi-compact .rkpi-icon {
  width: 30px;
  height: 30px;
  border-radius: 8px;
}
.rkpi-compact .rkpi-icon :deep(svg) {
  width: 15px;
  height: 15px;
}
.rkpi-compact .rkpi-value {
  font-size: 19px;
}
.rkpi-compact .rkpi-label {
  font-size: 10px;
  letter-spacing: 0.04em;
}
.rkpi-compact:hover {
  transform: none;
}
</style>
