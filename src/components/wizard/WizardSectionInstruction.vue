<template>
  <div class="ws-instruction">
    <span class="ws-instruction-num">{{ numero }}</span>
    <div class="ws-instruction-text">
      <strong class="ws-instruction-title">{{ titulo }}</strong>
      <p class="ws-instruction-msg">{{ instruccion }}</p>
    </div>
    <span
      v-if="estadoEtiqueta"
      class="ws-badge"
      :class="completada ? 'is-done' : 'is-pending'"
    >{{ estadoEtiqueta }}</span>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    numero: string
    titulo: string
    instruccion: string
    estadoEtiqueta?: string
    completada?: boolean
  }>(),
  { estadoEtiqueta: 'Pendiente', completada: false }
)
</script>

<style scoped>
.ws-instruction {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  background: var(--primary-50);
  border: 1px solid var(--primary-100);
  border-radius: var(--radius-md);
}
.ws-instruction-num {
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--primary);
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ws-instruction-text {
  flex: 1;
  min-width: 0;
}
.ws-instruction-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--primary);
}
.ws-instruction-msg {
  font-size: 12px;
  color: var(--gray-500);
  margin-top: 2px;
  line-height: 1.45;
}
.ws-badge {
  flex-shrink: 0;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 700;
  color: #fff;
}
.ws-badge.is-done {
  background: var(--success);
}
.ws-badge.is-pending {
  background: var(--primary);
}
</style>