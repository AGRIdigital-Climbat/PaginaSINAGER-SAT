<template>
  <article class="rfcard">
    <header class="rfcard-head">
      <span class="rfcard-num">#{{ familia.idFamilia }}</span>
      <div class="rfcard-head-main">
        <span class="rfcard-label">Jefe/a de hogar</span>
        <span class="rfcard-jefe">{{ jefeNombre || 'Sin jefe asignado' }}</span>
        <span v-if="familia.idFamiliaOff" class="rfcard-off" :title="`ID offline: ${familia.idFamiliaOff}`">
          {{ cortoUuid(familia.idFamiliaOff) }}
        </span>
      </div>
      <button
        type="button"
        class="rfcard-del"
        :disabled="integrantes.length > 0"
        :title="integrantes.length > 0 ? 'Primero debe eliminar todos los integrantes de esta familia' : 'Eliminar familia'"
        @click="emit('eliminar', familia)"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
      </button>
    </header>

    <div class="rfcard-miembros">
      <template v-if="integrantes.length">
        <span class="rfcard-count">
          {{ integrantes.length }} integrante{{ integrantes.length === 1 ? '' : 's' }}
        </span>
      </template>
      <span v-else class="rfcard-sin">Sin integrantes registrados</span>
      <span v-if="necesidades" class="rfcard-nec-badge">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.42 4.58a5.4 5.4 0 00-7.65 0L12 5.35l-.77-.77a5.4 5.4 0 10-7.65 7.65l.77.77L12 21l7.65-7.65.77-.77a5.4 5.4 0 000-7.65z"/></svg>
        {{ necesidades }} necesidad{{ necesidades === 1 ? '' : 'es' }}
      </span>
    </div>

    <RidaVulnerabilidadChips :integrantes="integrantes" />

    <p v-if="familia.observacion" class="rfcard-obs">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
      {{ familia.observacion }}
    </p>

    <footer class="rfcard-footer">
      <button type="button" class="btn btn-sm rfcard-btn rfcard-btn-integrantes" @click="emit('gestionar', familia)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
        Integrantes
      </button>
      <button type="button" class="btn btn-sm rfcard-btn rfcard-necesidad" @click="emit('necesidad', familia)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.42 4.58a5.4 5.4 0 00-7.65 0L12 5.35l-.77-.77a5.4 5.4 0 10-7.65 7.65l.77.77L12 21l7.65-7.65.77-.77a5.4 5.4 0 000-7.65z"/></svg>
        Necesidad
      </button>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Familia } from '../../types/rida'
import RidaVulnerabilidadChips from './RidaVulnerabilidadChips.vue'

const props = withDefaults(defineProps<{ familia: Familia; necesidades?: number }>(), {
  necesidades: 0
})
const emit = defineEmits<{
  gestionar: [familia: Familia]
  eliminar: [familia: Familia]
  necesidad: [familia: Familia]
}>()

const integrantes = computed(() => props.familia.integrantes || [])

const jefeNombre = computed(() => {
  const j = integrantes.value.find((i) => i.esJefe)
  return j ? `${j.nombre || ''} ${j.apellido || ''}`.trim() : ''
})

/** UUID abreviado en la tarjeta; el valor completo va en el title. */
function cortoUuid(uuid: string): string {
  return uuid.length > 13 ? `${uuid.slice(0, 8)}…` : uuid
}
</script>

<style scoped>
.rfcard {
  position: relative;
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: 14px 16px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: var(--transition);
}
.rfcard::before {
  content: '';
  position: absolute;
  left: 0;
  top: 14px;
  bottom: 14px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--rida-light);
}
.rfcard:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--rida-accent);
}

.rfcard-head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.rfcard-num {
  flex-shrink: 0;
  min-width: 38px;
  height: 30px;
  padding: 0 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--rida-light);
  color: var(--rida-dark);
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.01em;
}
.rfcard-head-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.2;
}
.rfcard-label {
  font-size: 9.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--gray-400);
}
.rfcard-jefe {
  font-size: 14px;
  font-weight: 700;
  color: var(--gray-800);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rfcard-off {
  align-self: flex-start;
  font-family: monospace;
  font-size: 10.5px;
  color: var(--rida-dark);
  background: var(--rida-light);
  border: 1px solid #BAE6FD;
  border-radius: 5px;
  padding: 1px 5px;
  cursor: help;
}
.rfcard-btn {
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  border-radius: 10px;
  padding-left: 10px;
  padding-right: 10px;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease,
    box-shadow 0.18s ease, transform 0.18s ease;
}
.rfcard-btn:active:not(:disabled) {
  transform: translateY(1px);
}
.rfcard-btn:focus-visible {
  outline: 2px solid var(--rida-accent);
  outline-offset: 2px;
}
.rfcard-btn-integrantes {
  background: var(--rida);
  border: 1.5px solid var(--rida);
  color: var(--white);
}
.rfcard-btn-integrantes:hover:not(:disabled) {
  background: var(--rida-dark);
  border-color: var(--rida-dark);
  color: var(--white);
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(12, 74, 110, 0.28);
}
.rfcard-necesidad {
  background: var(--accent);
  border: 1.5px solid var(--accent);
  color: var(--gray-900);
}
.rfcard-necesidad:hover:not(:disabled) {
  background: var(--warning);
  border-color: var(--warning);
  color: var(--white);
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(217, 119, 6, 0.28);
}
.rfcard-del {
  margin-left: auto;
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  border-radius: 8px;
  background: var(--danger-light);
  color: var(--danger);
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease,
    box-shadow 0.18s ease, transform 0.18s ease;
}
.rfcard-del:hover {
  color: var(--white);
  background: var(--danger);
  border-color: var(--danger);
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(220, 38, 38, 0.28);
}
.rfcard-del:active { transform: translateY(1px); }
.rfcard-del:disabled {
  opacity: 0.35;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.rfcard-miembros {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.rfcard-count {
  font-size: 12.5px;
  color: var(--gray-500);
  font-weight: 600;
}
.rfcard-sin {
  font-size: 12.5px;
  color: var(--warning);
  font-weight: 600;
}
.rfcard-nec-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--warning);
  background: var(--warning-light);
  padding: 3px 9px;
  border-radius: 999px;
}

.rfcard-obs {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12.5px;
  color: var(--gray-500);
  font-style: italic;
  margin: 0;
}
.rfcard-obs svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.rfcard-footer {
  display: flex;
  gap: 8px;
  margin-top: 2px;
  padding-top: 10px;
  border-top: 1px solid var(--gray-100);
}
</style>
