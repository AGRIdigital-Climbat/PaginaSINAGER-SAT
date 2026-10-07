<template>
  <Teleport to="body">
    <Transition name="cf-fade">
      <div v-if="visible" class="cf-overlay" @click.self="cancelar">
        <div class="cf-modal" role="alertdialog" :aria-label="titulo">
          <div class="cf-icono" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
              <line x1="10" y1="11" x2="10" y2="17"/>
              <line x1="14" y1="11" x2="14" y2="17"/>
            </svg>
          </div>

          <h2 class="cf-titulo">{{ titulo }}</h2>
          <p class="cf-nombre" v-if="nombre">&ldquo;{{ nombre }}&rdquo;</p>

          <p class="cf-texto" v-html="texto"></p>
          <p class="cf-alerta" v-html="alerta"></p>

          <div class="cf-acciones">
            <button type="button" class="cf-btn cf-btn-ghost" :disabled="cargando" @click="cancelar">Cancelar</button>
            <button type="button" class="cf-btn cf-btn-del" :disabled="cargando" @click="$emit('confirmar')">
              {{ cargando ? 'Eliminando…' : 'Sí, eliminar' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'

/* ═══ Modal de confirmación para eliminaciones en los catálogos SIN-B.
   Sustituye a window.confirm: mismo lenguaje visual (overlay oscuro,
   tarjeta centrada, Esc para cancelar) y avisa de que la eliminación
   es lógica (estado → ELIMINADO) pero irreversible desde la pantalla
   porque el PUT de los catálogos no expone `estado`. ═══ */

const props = withDefaults(
  defineProps<{
    visible: boolean
    etiqueta?: string
    nombre?: string
    cargando?: boolean
    /** Texto de la primera advertencia (HTML de la app; por defecto, el de catálogos). */
    texto?: string
    /** Texto de la alerta naranja (HTML de la app; por defecto, el de catálogos). */
    alerta?: string
  }>(),
  {
    etiqueta: 'registro',
    nombre: '',
    cargando: false,
    texto:
      'El registro dejará de estar disponible para nuevas capturas y pronósticos. ' +
      'El sistema lo marca como <strong>Eliminado</strong>: no se borra físicamente y ' +
      'el historial que lo referencie se conserva.',
    alerta:
      '⚠ Esta acción <strong>no se puede deshacer desde la pantalla</strong>: ' +
      'la API no permite reactivar un registro ya eliminado.'
  }
)

const emit = defineEmits<{ cancelar: []; confirmar: [] }>()

const titulo = computed(() => `¿Eliminar ${props.etiqueta.toLowerCase()}?`)

function cancelar() {
  if (props.cargando) return
  emit('cancelar')
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.visible) cancelar()
}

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
.cf-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1300;
  padding: 24px;
}
.cf-modal {
  background: #fff;
  border-radius: 18px;
  width: min(440px, 100%);
  padding: 28px 28px 24px;
  text-align: center;
  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.35);
}
.cf-icono {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  margin: 0 auto 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--danger-light, #FEF2F2);
  border: 1.5px solid #FECACA;
  color: #DC2626;
}
.cf-titulo { margin: 0; font-size: 17px; font-weight: 800; color: var(--gray-900, #111827); }
.cf-nombre {
  margin: 8px 0 0;
  font-size: 14.5px;
  font-weight: 700;
  color: #B91C1C;
  word-break: break-word;
}
.cf-texto { margin: 12px 0 0; font-size: 13.5px; line-height: 1.55; color: var(--gray-600, #4B5563); text-align: left; }
.cf-alerta {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #FFF7ED;
  border: 1px solid #FED7AA;
  color: #9A3412;
  font-size: 12.5px;
  line-height: 1.5;
  text-align: left;
}
.cf-acciones { display: flex; justify-content: center; gap: 10px; margin-top: 22px; }
.cf-btn {
  padding: 10px 20px;
  border-radius: 11px;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  border: 1.5px solid transparent;
  transition: background 0.15s, filter 0.15s, transform 0.1s;
}
.cf-btn-ghost { background: #fff; border-color: var(--gray-300, #D1D5DB); color: var(--gray-600, #4B5563); }
.cf-btn-ghost:hover:not(:disabled) { border-color: var(--gray-400, #9CA3AF); color: var(--gray-900, #111827); }
.cf-btn-del { background: #DC2626; color: #fff; box-shadow: 0 2px 6px rgba(220, 38, 38, 0.3); }
.cf-btn-del:hover:not(:disabled) { background: #B91C1C; transform: translateY(-1px); }
.cf-btn:disabled { opacity: 0.55; cursor: not-allowed; box-shadow: none; }
.cf-fade-enter-active, .cf-fade-leave-active { transition: opacity 0.18s ease; }
.cf-fade-enter-from, .cf-fade-leave-to { opacity: 0; }

@media (max-width: 480px) {
  .cf-modal { padding: 22px 18px 18px; }
  .cf-acciones { flex-direction: column-reverse; }
  .cf-btn { width: 100%; }
}
</style>
