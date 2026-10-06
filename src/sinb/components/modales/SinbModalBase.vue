<template>
  <Teleport to="body">
    <Transition name="sm-fade">
      <div v-if="visible" class="sm-overlay" @click.self="cerrar">
        <div class="sm-modal" role="dialog" :aria-label="titulo">
          <div class="sm-head" :style="{ background: `linear-gradient(135deg, ${color} 0%, ${colorOsc} 100%)` }">
            <div class="sm-head-text">
              <h2 class="sm-title">{{ titulo }}</h2>
              <p class="sm-sub" v-if="subtitulo">{{ subtitulo }}</p>
            </div>
            <button type="button" class="sm-close" aria-label="Cerrar" @click="cerrar">✕</button>
          </div>

          <div class="sm-body" ref="cuerpo">
            <div v-if="error" class="sm-alert" role="alert">{{ error }}</div>
            <slot />
          </div>

          <div class="sm-foot">
            <div class="sm-foot-estado">
              <p class="sm-error" v-if="error">⚠ {{ error }}</p>
              <p class="sm-falta" v-else-if="faltantes.length">Para guardar le falta: <strong>{{ faltantes.join(' · ') }}</strong></p>
              <p class="sm-falta sm-ok" v-else>✓ Listo para guardar</p>
            </div>
            <div class="sm-acciones">
              <button type="button" class="sm-btn sm-btn-ghost" :disabled="guardando" @click="cerrar">Cancelar</button>
              <button type="button" class="sm-btn sm-btn-pri" :disabled="guardando || faltantes.length > 0"
                :style="{ background: color, borderColor: color }"
                :title="faltantes.length ? 'Complete: ' + faltantes.join(', ') : ''"
                @click="$emit('submit')">
                {{ guardando ? 'Guardando…' : submitLabel }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

/* ═══ Shell de modal SIN-B — réplica del diseño del modal RIDA
   (src/components/rida/RidaFamiliaModal.vue): overlay oscuro, header en
   gradiente con el color de la salida, body con scroll y footer fijo.
   Los 3 modales de registro (aviso / corto plazo / largo plazo) comparten
   este diseño; sólo cambian campos, mensajes y color. ═══ */

const props = withDefaults(
  defineProps<{
    visible: boolean
    titulo: string
    subtitulo?: string
    color?: string
    colorOsc?: string
    faltantes?: string[]
    guardando?: boolean
    submitLabel?: string
    error?: string
    closeOnEsc?: boolean
  }>(),
  {
    subtitulo: '',
    color: '#EA580C',
    colorOsc: '#9A3412',
    faltantes: () => [],
    guardando: false,
    submitLabel: 'Guardar',
    error: '',
    closeOnEsc: true
  }
)

const emit = defineEmits<{ close: []; submit: [] }>()

function cerrar() {
  if (props.guardando) return
  emit('close')
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.closeOnEsc && props.visible) cerrar()
}

/** Al aparecer un error se sube el body a la primera fila: el mensaje
    siempre queda visible aunque el usuario estuviera en el bloque 5. */
const cuerpo = ref<HTMLElement | null>(null)
watch(
  () => props.error,
  async (e) => {
    if (e && cuerpo.value) {
      await nextTick()
      cuerpo.value.scrollTop = 0
    }
  }
)

watch(
  () => props.visible,
  (v) => { document.body.style.overflow = v ? 'hidden' : '' },
  { immediate: true }
)

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
})
</script>

<style scoped>
.sm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1100;
  padding: 24px;
  overflow-y: auto;
}
.sm-modal {
  background: var(--white, #fff);
  border-radius: var(--radius-lg, 16px);
  width: min(960px, 100%);
  height: min(760px, calc(100vh - 48px));
  margin: auto;
  box-shadow: var(--shadow-xl, 0 25px 50px -12px rgba(15, 23, 42, 0.35));
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 48px);
  overflow: hidden;
}
.sm-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 18px 24px;
  flex-shrink: 0;
}
.sm-head-text { min-width: 0; }
.sm-title { margin: 0; font-size: 18px; font-weight: 800; color: #fff; }
.sm-sub { margin: 3px 0 0; font-size: 13px; color: rgba(255, 255, 255, 0.9); }
.sm-close {
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: none;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  font-size: 15px;
  cursor: pointer;
  transition: background 0.15s;
}
.sm-close:hover { background: rgba(255, 255, 255, 0.3); }
.sm-body { padding: 20px 24px 24px; overflow-y: auto; flex: 1; min-height: 0; }
.sm-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  padding: 14px 24px;
  border-top: 1px solid var(--gray-100, #F3F4F6);
  background: var(--white, #fff);
  flex-shrink: 0;
}
.sm-foot-estado { flex: 1; min-width: 0; }
.sm-error { margin: 0; font-size: 13px; font-weight: 700; color: #B91C1C; }
.sm-falta { margin: 0; font-size: 13px; color: var(--gray-500, #6B7280); }
.sm-falta strong { color: var(--gray-800, #1F2937); }
.sm-ok { color: #15803D; font-weight: 700; }
.sm-acciones { display: flex; align-items: center; gap: 10px; margin-left: auto; }
.sm-btn {
  padding: 10px 20px;
  border-radius: 11px;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  border: 1.5px solid transparent;
  transition: background 0.15s, transform 0.1s;
}
.sm-btn-ghost { background: #fff; border-color: var(--gray-300, #D1D5DB); color: var(--gray-600, #4B5563); }
.sm-btn-ghost:hover:not(:disabled) { border-color: var(--gray-400, #9CA3AF); color: var(--gray-900, #111827); }
.sm-btn-pri { color: #fff; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.18); }
.sm-btn-pri:hover:not(:disabled) { filter: brightness(0.9); transform: translateY(-1px); }
.sm-btn:disabled { opacity: 0.5; cursor: not-allowed; box-shadow: none; }
.sm-alert {
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--danger-light, #FEF2F2);
  border: 1px solid var(--danger, #EF4444);
  color: var(--danger-dark, #B91C1C);
  font-size: 13px;
  margin-bottom: 14px;
}
.sm-fade-enter-active, .sm-fade-leave-active { transition: opacity 0.18s ease; }
.sm-fade-enter-from, .sm-fade-leave-to { opacity: 0; }

@media (max-width: 720px) {
  .sm-overlay { padding: 0; }
  .sm-modal { width: 100%; height: 100%; max-height: 100%; border-radius: 0; }
}
</style>

<!-- Estilos compartidos de campos (globales con prefijo sm- para que apliquen
     al contenido de los 3 modales hijos) -->
<style>
.sm-bloque { display: flex; gap: 14px; margin-bottom: 20px; animation: smIn 0.2s ease; }
.sm-bloque-num {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
}
.sm-bloque-body { flex: 1; min-width: 0; }
.sm-bloque-title { margin: 0; font-size: 16px; font-weight: 800; color: var(--gray-800, #1F2937); }
.sm-bloque-sub { margin: 2px 0 12px; font-size: 13px; color: var(--gray-500, #6B7280); line-height: 1.5; }
.sm-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.sm-grid-1 { grid-template-columns: 1fr; }
.sm-hint { margin: 6px 0 0; font-size: 12.5px; color: var(--gray-400, #9CA3AF); line-height: 1.5; }
.sm-req { color: #DC2626; font-weight: 700; }
.sm-regla {
  margin: 0 0 16px;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 13px;
  line-height: 1.55;
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.sm-opciones { border: 1px solid var(--gray-200, #E5E7EB); border-radius: 12px; padding: 10px 14px; margin-top: 14px; }
.sm-opciones > summary { cursor: pointer; font-size: 13px; font-weight: 700; color: var(--gray-600, #4B5563); }
.sm-opciones[open] > summary { margin-bottom: 12px; }
.sm-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.sm-chip {
  background: #fff;
  border: 1.5px solid var(--gray-200, #E5E7EB);
  color: var(--gray-700, #374151);
  padding: 7px 13px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}
.sm-chip:hover { background: var(--gray-50, #F9FAFB); }
.sm-chip.on { color: #fff; }
.sm-vacio { margin: 4px 0 0; font-size: 13px; color: var(--gray-400, #9CA3AF); }
.sm-vacio a { color: inherit; font-weight: 700; }
@keyframes smIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

@media (max-width: 720px) { .sm-grid { grid-template-columns: 1fr; } }
</style>
