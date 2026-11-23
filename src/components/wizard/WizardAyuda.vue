<template>
  <Teleport to="body">
    <div v-if="visible" class="wa-overlay" role="dialog" aria-modal="true" :aria-label="titulo" @click.self="cerrar">
      <div class="wa-panel">
        <img
          class="wa-personaje"
          :src="personaje"
          :alt="titulo"
          draggable="false"
          @error="ocultarPersonaje"
        />
        <div class="wa-card">
          <button type="button" class="wa-cerrar" aria-label="Cerrar" @click="cerrar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <h3 class="wa-titulo">{{ titulo }}</h3>

          <ul class="wa-consejos">
            <li v-for="(c, i) in consejos" :key="i" class="wa-consejo">{{ c }}</li>
          </ul>

          <div class="wa-pie">
            <span class="wa-reloj">Se cierra en {{ restante }} s</span>
            <button type="button" class="wa-entendido" @click="cerrar">Entendido</button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { PERSONAJES } from '../../utils/edanAyudas'

/**
 * Guía interactiva de la sección: equivalente web de `TutorialGuide` en
 * `_mostrarAyuda` (`edan_form_wizard.dart:1448-1464`).
 *
 * Reproduce el comportamiento de la app:
 *  - personaje elegido **al azar** entre `imagen1..3.png`,
 *  - personaje al 40% del alto (`setTamanoPersonajeFactor(0.40)`), anclado a la
 *    izquierda y con el contenido hacia la derecha (`TutorialPosition.centerLeft`
 *    + `TutorialDirection.right`),
 *  - **autocierre a los 8 segundos** (`setVisibilidad(Duration(seconds: 8))`),
 *  - cierre también con click afuera o `Escape`.
 */
const props = defineProps<{
  visible: boolean
  titulo: string
  consejos: string[]
}>()

const emit = defineEmits<{ (e: 'update:visible', v: boolean): void }>()

const VIDA_MS = 8000
const personaje = ref('')
const restante = ref(8)
let timer: number | null = null
let tick: number | null = null

function elegirPersonaje() {
  personaje.value = PERSONAJES[Math.floor(Math.random() * PERSONAJES.length)]
}

function ocultarPersonaje() {
  // Sin la mascota la guía sigue siendo legible: se oculta solo la imagen.
  personaje.value = ''
}

function cerrar() {
  emit('update:visible', false)
}

function arrancar() {
  parar()
  elegirPersonaje()
  restante.value = VIDA_MS / 1000
  timer = window.setTimeout(cerrar, VIDA_MS)
  tick = window.setInterval(() => {
    restante.value = Math.max(0, restante.value - 1)
  }, 1000)
}

function parar() {
  if (timer != null) window.clearTimeout(timer)
  if (tick != null) window.clearInterval(tick)
  timer = null
  tick = null
}

watch(
  () => props.visible,
  (v) => (v ? arrancar() : parar()),
  { immediate: true }
)

function onKeydown(e: KeyboardEvent) {
  if (props.visible && e.key === 'Escape') cerrar()
}

if (typeof window !== 'undefined') window.addEventListener('keydown', onKeydown)

onUnmounted(() => {
  parar()
  if (typeof window !== 'undefined') window.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped>
.wa-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  /* La guía va centrada en la pantalla (personaje + tarjeta como bloque). */
  justify-content: center;
  padding: 24px;
}

.wa-panel {
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: 720px;
  margin: 0 auto;
}

.wa-personaje {
  /* 40% del alto de la ventana, como `setTamanoPersonajeFactor(0.40)`. */
  height: 40vh;
  max-height: 420px;
  width: auto;
  object-fit: contain;
  flex-shrink: 0;
  user-select: none;
  filter: drop-shadow(0 8px 18px rgba(15, 23, 42, 0.35));
}

.wa-card {
  position: relative;
  background: var(--white, #fff);
  border-radius: 14px;
  border: 1px solid var(--gray-200, #e2e8f0);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.28);
  padding: 18px 20px 14px;
  max-width: 420px;
  min-width: 280px;
}

.wa-cerrar {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: var(--gray-500, #64748b);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.wa-cerrar:hover { background: var(--gray-100, #f1f5f9); color: var(--gray-800, #1e293b); }

.wa-titulo {
  margin: 0 30px 10px 0;
  font-size: 15px;
  font-weight: 800;
  color: var(--primary, #2563eb);
  line-height: 1.3;
}

.wa-consejos {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 46vh;
  overflow-y: auto;
}

.wa-consejo {
  position: relative;
  padding-left: 22px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--gray-700, #334155);
}
.wa-consejo::before {
  content: '';
  position: absolute;
  left: 4px;
  top: 7px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #2563eb;
}

.wa-pie {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--gray-100, #f1f5f9);
}

.wa-reloj { font-size: 11px; color: var(--gray-500, #64748b); }

.wa-entendido {
  border: none;
  border-radius: 8px;
  background: #2563eb;
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  padding: 8px 14px;
  cursor: pointer;
}
.wa-entendido:hover { background: #1d4ed8; }

@media (max-width: 640px) {
  .wa-panel { flex-direction: column; align-items: flex-start; gap: 0; }
  .wa-personaje { height: 22vh; align-self: center; }
  .wa-card { min-width: 0; width: 100%; }
}
</style>
