<script setup lang="ts">
import { computed } from 'vue'
import { useCountUp } from '../../composables/useCountUp'

/* Número con animación count-up (reutiliza composables/useCountUp.ts). */
const props = defineProps<{ valor: number | null | undefined }>()
/* MD §7: un KPI nulo debe verse como guion; el cero se conserva como 0. */
const valorNormal = computed<number | null>(() => {
  const v = props.valor as any
  if (v === null || v === undefined || v === '' || v === '-' || v === '—') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
})
const src = computed(() => valorNormal.value ?? 0)
const display = useCountUp(src)
const txt = computed(() => valorNormal.value === null ? '-' : display.value.toLocaleString('es-BO'))
</script>

<template><span>{{ txt }}</span></template>
