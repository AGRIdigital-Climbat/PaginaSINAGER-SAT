<template>
  <div class="rsk">
    <div v-for="i in filas" :key="i" class="rsk-row" :style="{ height }">
      <span class="rsk-bar rsk-bar--wide"></span>
      <span class="rsk-bar"></span>
      <span class="rsk-bar rsk-bar--short"></span>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ filas?: number; height?: string }>(), {
  filas: 4,
  height: '56px'
})
</script>

<style scoped>
.rsk {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.rsk-row {
  display: flex;
  align-items: center;
  gap: 14px;
  background: var(--gray-50);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-md);
  padding: 0 16px;
}
.rsk-bar {
  height: 12px;
  border-radius: 6px;
  background: linear-gradient(90deg, var(--gray-100), var(--gray-200), var(--gray-100));
  background-size: 200% 100%;
  animation: rskShimmer 1.3s infinite;
  flex: 1;
}
.rsk-bar--wide { flex: 2; }
.rsk-bar--short { flex: 0.6; }
@keyframes rskShimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
</style>
