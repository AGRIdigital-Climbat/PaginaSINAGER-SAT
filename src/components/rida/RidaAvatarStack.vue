<template>
  <div class="ravatars">
    <span
      v-for="(p, i) in visibles"
      :key="i"
      class="ravatar"
      :class="{ jefe: p.esJefe, fem: p.sexo === 'F' }"
      :title="`${p.nombre || ''} ${p.apellido || ''}`.trim()"
    >
      {{ iniciales(p.nombre, p.apellido) }}
    </span>
    <span v-if="restantes > 0" class="ravatar mas">+{{ restantes }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { iniciales } from '../../utils/rida'

interface Persona {
  nombre?: string | null
  apellido?: string | null
  sexo?: string | null
  esJefe?: boolean | null
}

const props = withDefaults(
  defineProps<{ integrantes: Persona[]; max?: number }>(),
  { max: 5 }
)

const visibles = computed(() => props.integrantes.slice(0, props.max))
const restantes = computed(() => Math.max(0, props.integrantes.length - props.max))
</script>

<style scoped>
.ravatars {
  display: inline-flex;
  align-items: center;
}
.ravatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--gray-200);
  color: var(--gray-600);
  font-size: 11px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--white);
  margin-left: -8px;
}
.ravatar:first-child {
  margin-left: 0;
}
.ravatar.fem {
  background: var(--purple-light);
  color: var(--purple);
}
.ravatar.jefe {
  background: var(--rida-accent);
  color: var(--white);
  box-shadow: 0 0 0 2px var(--rida-light);
}
.ravatar.mas {
  background: var(--gray-100);
  color: var(--gray-500);
}
</style>
