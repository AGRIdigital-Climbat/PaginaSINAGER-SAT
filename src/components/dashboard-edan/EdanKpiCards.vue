<template>
  <div class="kpi-grid">
    <button
      class="kpi-card"
      v-for="kpi in kpis"
      :key="kpi.label"
      type="button"
      @click="kpi.onClick"
      :title="`Ir a ${kpi.label}`"
    >
      <div class="kpi-icon" :style="{ background: kpi.bgColor, color: kpi.color }">
        <component :is="kpi.icon" />
      </div>
      <div class="kpi-content">
        <span class="kpi-value">{{ formatNumber(kpi.value) }}</span>
        <span class="kpi-label">{{ kpi.label }}</span>
      </div>
      <svg class="kpi-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18l6-6-6-6"/></svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, h } from 'vue'
import { useDashboardEdanStore } from '../../stores/dashboardEdan'

const store = useDashboardEdanStore()

const IconEdan = () => h('svg', { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }, [
  h('path', { d: 'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2' })
])
const IconPeople = () => h('svg', { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }, [
  h('path', { d: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' }),
  h('circle', { cx: 9, cy: 7, r: 4 }),
  h('path', { d: 'M23 21v-2a4 4 0 0 0-3-3.87' }),
  h('path', { d: 'M16 3.13a4 4 0 0 1 0 7.75' })
])
const IconFamily = () => h('svg', { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }, [
  h('path', { d: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2' }),
  h('circle', { cx: 12, cy: 7, r: 4 })
])
const IconAlert = () => h('svg', { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }, [
  h('path', { d: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' }),
  h('line', { x1: 12, y1: 9, x2: 12, y2: 13 }),
  h('line', { x1: 12, y1: 17, x2: 12.01, y2: 17 })
])
const IconCamera = () => h('svg', { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }, [
  h('path', { d: 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z' }),
  h('circle', { cx: 12, cy: 13, r: 4 })
])
const IconDoc = () => h('svg', { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }, [
  h('path', { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' }),
  h('polyline', { points: '14 2 14 8 20 8' }),
  h('line', { x1: 16, y1: 13, x2: 8, y2: 13 }),
  h('line', { x1: 16, y1: 17, x2: 8, y2: 17 })
])

const kpis = computed(() => {
  const t = store.totalesDashboard
  return [
    { id: 'evaluaciones' as const, label: 'Evaluaciones reportadas', value: t.evaluaciones, icon: IconEdan, color: '#1A365D', bgColor: '#EFF6FF', onClick: () => store.abrirKpi('evaluaciones') },
    { id: 'items' as const, label: 'Ítems de daño', value: t.items, icon: IconDoc, color: '#0F766E', bgColor: '#F0FDFA', onClick: () => store.abrirKpi('items') },
    { id: 'poblacion' as const, label: 'Población Afectada', value: t.poblacion, icon: IconPeople, color: '#B45309', bgColor: '#FFFBEB', onClick: () => store.abrirKpi('poblacion') },
    { id: 'familiasAfectadas' as const, label: 'Familias Afectadas', value: t.familiasAfectadas, icon: IconFamily, color: '#7C3AED', bgColor: '#F5F3FF', onClick: () => store.abrirKpi('familiasAfectadas') },
    { id: 'familiasDamnificadas' as const, label: 'Familias Damnificadas', value: t.familiasDamnificadas, icon: IconAlert, color: '#DC2626', bgColor: '#FEF2F2', onClick: () => store.abrirKpi('familiasDamnificadas') },
    { id: 'fotos' as const, label: 'Fotos Evidencia', value: store.fotosTotales, icon: IconCamera, color: '#0369A1', bgColor: '#F0F9FF', onClick: () => store.abrirKpi('fotos') }
  ]
})

function formatNumber(n: number): string {
  return n.toLocaleString('es-BO')
}
</script>

<style scoped>
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}
.kpi-card {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 18px 18px;
  display: flex;
  align-items: center;
  gap: 16px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
  text-align: left;
  width: 100%;
  position: relative;
}
.kpi-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--primary-light, #93c5fd);
}
.kpi-card:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
.kpi-icon {
  width: 46px;
  height: 46px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.kpi-content {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.kpi-value {
  font-size: 22px;
  font-weight: 700;
  color: var(--gray-900);
  line-height: 1.2;
}
.kpi-label {
  font-size: 12px;
  color: var(--gray-500);
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kpi-arrow {
  color: var(--gray-300);
  margin-left: auto;
  flex-shrink: 0;
  transition: transform 0.2s, color 0.2s;
}
.kpi-card:hover .kpi-arrow {
  transform: translateX(3px);
  color: var(--primary);
}
@media (max-width: 1024px) {
  .kpi-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 640px) {
  .kpi-grid { grid-template-columns: 1fr; }
}
</style>