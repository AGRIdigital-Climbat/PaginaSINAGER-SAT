<script setup lang="ts">
import { computed } from 'vue'
import { useCountUp } from '../../composables/useCountUp'

/* Número con animación count-up (reutiliza composables/useCountUp.ts). */
const props = defineProps<{ valor: number | null | undefined }>()
const src = computed(() => Number(props.valor ?? 0))
const display = useCountUp(src)
const txt = computed(() => display.value.toLocaleString('es-BO'))
</script>

<template><span>{{ txt }}</span></template>
