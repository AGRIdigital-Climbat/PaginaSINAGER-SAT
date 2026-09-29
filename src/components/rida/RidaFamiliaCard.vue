<template>
  <div class="rfcard">
    <div class="rfcard-head">
      <div class="rfcard-title">
        <span class="rfcard-badge">Familia #{{ familia.idFamilia }}</span>
        <span v-if="jefeNombre" class="rfcard-jefe">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 7.4H22l-6 4.5 2.3 7.1-6.3-4.6L6.3 21 8.6 14 2.6 9.4h7.6z"/></svg>
          {{ jefeNombre }}
        </span>
        <span v-if="necesidades" class="rfcard-nec-badge">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.42 4.58a5.4 5.4 0 00-7.65 0L12 5.35l-.77-.77a5.4 5.4 0 10-7.65 7.65l.77.77L12 21l7.65-7.65.77-.77a5.4 5.4 0 000-7.65z"/></svg>
          {{ necesidades }} necesidad{{ necesidades === 1 ? '' : 'es' }}
        </span>
      </div>
    </div>

    <div class="rfcard-meta">
      <RidaAvatarStack :integrantes="familia.integrantes || []" />
      <span class="rfcard-count">{{ (familia.integrantes || []).length }} integrante{{ (familia.integrantes || []).length === 1 ? '' : 's' }}</span>
    </div>

    <RidaVulnerabilidadChips :integrantes="familia.integrantes || []" />

    <p v-if="familia.observacion" class="rfcard-obs">{{ familia.observacion }}</p>

    <div class="rfcard-footer">
      <button type="button" class="btn btn-ghost btn-sm rfcard-btn" @click="emit('gestionar', familia)">Registrar integrantes</button>
      <button type="button" class="btn btn-sm rfcard-necesidad rfcard-btn" @click="emit('necesidad', familia)">Registrar necesidad</button>
      <button type="button" class="btn btn-ghost btn-sm rfcard-del rfcard-btn-icon" title="Eliminar familia" @click="emit('eliminar', familia)">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Familia } from '../../types/rida'
import RidaAvatarStack from './RidaAvatarStack.vue'
import RidaVulnerabilidadChips from './RidaVulnerabilidadChips.vue'

const props = withDefaults(defineProps<{ familia: Familia; necesidades?: number }>(), {
  necesidades: 0
})
const emit = defineEmits<{
  gestionar: [familia: Familia]
  eliminar: [familia: Familia]
  necesidad: [familia: Familia]
}>()

const jefeNombre = computed(() => {
  const j = (props.familia.integrantes || []).find((i) => i.esJefe)
  return j ? `${j.nombre || ''} ${j.apellido || ''}`.trim() : ''
})
</script>

<style scoped>
.rfcard {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: var(--transition);
}
.rfcard:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--rida-accent);
}
.rfcard-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}
.rfcard-title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.rfcard-badge {
  font-size: 14px;
  font-weight: 800;
  color: var(--rida-dark);
}
.rfcard-jefe {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 700;
  color: var(--rida-accent);
  background: var(--rida-light);
  padding: 3px 10px;
  border-radius: 20px;
}
.rfcard-nec-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 700;
  color: var(--warning);
  background: var(--warning-light);
  padding: 3px 10px;
  border-radius: 20px;
}
.rfcard-actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.rfcard-footer {
  display: flex;
  gap: 8px;
  margin-top: 4px;
  padding-top: 12px;
  border-top: 1px solid var(--gray-100);
}
.rfcard-btn {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  padding-left: 8px;
  padding-right: 8px;
}
.rfcard-btn-icon {
  flex: 0 0 38px;
  width: 38px;
  padding: 0;
  color: var(--gray-500);
}
.rfcard-btn-icon:hover:not(:disabled) {
  color: var(--danger);
  border-color: var(--danger);
}
.rfcard-del:hover:not(:disabled) {
  color: var(--danger);
  border-color: var(--danger);
}
.rfcard-meta {
  display: flex;
  align-items: center;
  gap: 12px;
}
.rfcard-count {
  font-size: 13px;
  color: var(--gray-500);
  font-weight: 600;
}
.rfcard-obs {
  font-size: 13px;
  color: var(--gray-500);
  font-style: italic;
  border-left: 3px solid var(--rida-light);
  padding-left: 10px;
}
.rfcard-necesidad {
  background: var(--warning-light);
  color: var(--warning);
  border: 1.5px solid var(--accent);
  font-weight: 700;
}
.rfcard-necesidad:hover:not(:disabled) {
  background: var(--accent);
  color: var(--gray-900);
  border-color: var(--accent);
}
</style>
