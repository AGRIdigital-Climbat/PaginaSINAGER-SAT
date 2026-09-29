<script setup lang="ts">
import { motoriaIcons } from '../../icons/motoria'

const props = defineProps<{
  name: string
  size?: number | string
}>()
</script>

<template>
  <svg
    :width="props.size || 18"
    :height="props.size || 18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="app-icon"
    aria-hidden="true"
    v-html="motoriaIcons[props.name] || ''"
  ></svg>
</template>
