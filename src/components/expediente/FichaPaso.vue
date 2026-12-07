<template>
  <div class="fp" :style="accent ? ({ '--fp-accent': accent } as any) : undefined">
    <p v-if="rol" class="fp-rol"><strong>Responsable:</strong> {{ rol }}</p>
    <div v-if="items.length" class="fp-bloque">
      <p class="fp-label">Qué se hace en este paso</p>
      <ul class="fp-lista">
        <li v-for="(it, i) in items" :key="i">{{ it }}</li>
      </ul>
    </div>
    <p v-if="gate" class="fp-linea"><strong>Gate:</strong> {{ gate }}</p>
    <p v-if="resultado" class="fp-linea"><strong>Resultado esperado:</strong> {{ resultado }}</p>
  </div>
</template>

<script setup lang="ts">
/**
 * Ficha operativa de un paso del "Flujo de gestión".
 *
 * Sustituye a los avisos genéricos del tipo "este paso se habilitará cuando…"
 * o "la aprobación se realiza en el motor de aprobación…": en su lugar muestra
 * el contenido propio del paso (responsable, acciones, gate y resultado), con
 * los datos que ya están definidos en el manual del expediente. Es informativa:
 * no habilita ni bloquea ninguna acción.
 */
import { computed } from 'vue'

const props = defineProps<{
  rol?: string
  items?: readonly string[] | string[] | null
  gate?: string
  resultado?: string
  accent?: string
}>()

const items = computed(() => (props.items || []).filter((x) => String(x || '').trim().length > 0))
</script>

<style scoped>
.fp {
  margin: 0 0 .7rem;
  padding: .6rem .8rem;
  border: 1px solid var(--gray-200, #E5E7EB);
  border-left: 3px solid var(--fp-accent, var(--step-accent, #6B7280));
  border-radius: 10px;
  background: #FFFFFF;
}
.fp-rol, .fp-linea { margin: 0 0 .3rem; font-size: .76rem; color: var(--gray-700, #374151); }
.fp-label { margin: 0 0 .2rem; font-size: .68rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: var(--gray-500, #6B7280); }
.fp-bloque { margin: 0 0 .4rem; }
.fp-lista { margin: 0; padding-left: 1.05rem; font-size: .76rem; color: var(--gray-700, #374151); }
.fp-lista li { margin: 0 0 .15rem; }
.fp-lista li:last-child { margin-bottom: 0; }
</style>
