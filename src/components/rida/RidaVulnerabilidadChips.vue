<template>
  <div v-if="chips.length" class="rvuln">
    <span v-for="c in chips" :key="c.key" class="rvuln-chip" :class="c.tone">
      <span class="rvuln-icon" v-html="c.icon"></span>
      {{ c.label }}: <b>{{ c.value }}</b>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { resumenVulnerabilidades } from '../../utils/rida'

interface Persona {
  esJefe?: boolean | null
  gestanteSemanas?: number | null
  lactanteMeses?: number | null
  idDiscapacidad?: number | null
  fechaNacimiento?: string | null
}

const props = defineProps<{ integrantes: Persona[] }>()

const ICONS = {
  jefe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 7.4H22l-6 4.5 2.3 7.1-6.3-4.6L6.3 21 8.6 14 2.6 9.4h7.6z"/></svg>',
  gestante: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="2"/><path d="M10 22v-6H8l1-6h6a4 4 0 014 4v2h-3"/></svg>',
  lactante: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="3"/><path d="M6 21v-4a4 4 0 014-4h4a4 4 0 014 4v4"/></svg>',
  discapacidad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="4" r="2"/><path d="M9 8h6M12 8v6h5M12 14l-3 7"/></svg>',
  menores: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="3"/><path d="M5 21a7 7 0 0114 0"/></svg>',
  mayores: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="3"/><path d="M5 21v-2a5 5 0 015-5h4a5 5 0 015 5v2"/></svg>'
}

const chips = computed(() => {
  const r = resumenVulnerabilidades(props.integrantes)
  const out: Array<{ key: string; label: string; value: number; tone: string; icon: string }> = []
  if (r.jefes) out.push({ key: 'jefes', label: 'Jefe/a', value: r.jefes, tone: 'tone-rida', icon: ICONS.jefe })
  if (r.gestantes) out.push({ key: 'gestantes', label: 'Gestantes', value: r.gestantes, tone: 'tone-purple', icon: ICONS.gestante })
  if (r.lactantes) out.push({ key: 'lactantes', label: 'Lactantes', value: r.lactantes, tone: 'tone-purple', icon: ICONS.lactante })
  if (r.discapacidad) out.push({ key: 'discapacidad', label: 'Discapacidad', value: r.discapacidad, tone: 'tone-warning', icon: ICONS.discapacidad })
  if (r.menores) out.push({ key: 'menores', label: 'Menores', value: r.menores, tone: 'tone-info', icon: ICONS.menores })
  if (r.adultosMayores) out.push({ key: 'mayores', label: 'Adultos mayores', value: r.adultosMayores, tone: 'tone-gray', icon: ICONS.mayores })
  return out
})
</script>

<style scoped>
.rvuln {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.rvuln-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}
.rvuln-chip b {
  font-weight: 800;
}
.rvuln-icon {
  display: inline-flex;
  line-height: 0;
}
.rvuln-icon :deep(svg) {
  width: 13px;
  height: 13px;
}
.tone-rida { background: var(--rida-light); color: var(--rida-dark); }
.tone-purple { background: var(--purple-light); color: var(--purple); }
.tone-warning { background: var(--warning-light); color: var(--warning); }
.tone-info { background: var(--info-light); color: var(--info); }
.tone-gray { background: var(--gray-100); color: var(--gray-600); }
</style>
