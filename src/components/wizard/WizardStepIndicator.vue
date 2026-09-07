<template>
  <div class="ws-indicator">
    <div class="ws-track">
      <template v-for="(t, i) in titulos" :key="i">
        <div
          v-if="i > 0"
          class="ws-connector"
          :class="{ done: completada && !!completada[i - 1] }"
        ></div>
        <button
          type="button"
          class="ws-circle"
          :class="{
            current: i === currentIndex,
            done: completada && !!completada[i]
          }"
          :title="`${i + 1}. ${t}`"
          :aria-label="`Paso ${i + 1}: ${t}`"
          @click="emit('select', i)"
        >
          <span v-if="iconos && iconos[i]" class="ws-icon" v-html="iconos[i]"></span>
          <span v-else class="ws-num">{{ i + 1 }}</span>
        </button>
      </template>
    </div>
    <div class="ws-heading">
      <span class="ws-step-x">Paso {{ currentIndex + 1 }} de {{ total }}</span>
      <span class="ws-title">{{ titulos[currentIndex] || '' }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    titulos: string[]
    currentIndex: number
    total: number
    completada?: boolean[]
    iconos?: string[]
  }>(),
  { completada: () => [], iconos: () => [] }
)
const emit = defineEmits<{ select: [index: number] }>()
</script>

<style scoped>
.ws-indicator {
  padding: 12px 16px;
  background: var(--white);
  border-bottom: 1px solid var(--gray-100);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
  border-radius: var(--radius-md) var(--radius-md) 0 0;
}
.ws-track {
  display: flex;
  align-items: center;
  overflow-x: auto;
  padding-bottom: 4px;
}
.ws-circle {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--gray-200);
  color: var(--gray-500);
  cursor: pointer;
  transition: all 0.15s;
  padding: 0;
}
.ws-circle:hover {
  transform: scale(1.08);
}
.ws-circle.current {
  border: 2px solid var(--warning);
  background: var(--gray-200);
  color: var(--gray-600);
}
.ws-circle.done {
  background: var(--success);
  color: #fff;
}
.ws-num {
  font-size: 12px;
  font-weight: 800;
}
.ws-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
}
.ws-icon :deep(svg) {
  width: 16px;
  height: 16px;
}
.ws-connector {
  flex-shrink: 0;
  width: 18px;
  height: 3px;
  margin: 0 4px;
  border-radius: 2px;
  background: var(--gray-200);
}
.ws-connector.done {
  background: var(--success);
}
.ws-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}
.ws-step-x {
  font-size: 12px;
  font-weight: 600;
  color: var(--primary);
  white-space: nowrap;
}
.ws-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--gray-800);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
