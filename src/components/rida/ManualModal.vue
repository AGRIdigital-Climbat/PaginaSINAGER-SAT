<template>
  <div v-if="modelValue" class="manual-modal-overlay" @click.self="cerrar">
    <div class="manual-modal-card" role="dialog" aria-modal="true" :aria-label="titulo">
      <button type="button" class="manual-modal-close is-float" @click="cerrar" aria-label="Cerrar manual">×</button>
      <div class="manual-modal-body">
        <ManualExpediente
          ref="libroRef"
          :pages="pages"
          :sistema="sistema"
          :perfil="perfil"
          :badge="badge"
          :portada-sub="portadaSub"
          :accent="accent"
          :anchor-id="anchorId"
          :titulo="titulo"
          :titulo-line1="tituloLine1"
          :titulo-line2="tituloLine2"
          :portada-mascota="portadaMascota"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ManualExpediente from './ManualExpediente.vue'
import type { ManualPagina } from '../../types/manual'

const props = withDefaults(defineProps<{
  modelValue: boolean
  pages: ManualPagina[]
  sistema: string
  perfil: string
  badge?: string
  portadaSub?: string
  accent?: string
  anchorId?: string
  titulo?: string
  tituloLine1?: string
  tituloLine2?: string
  /** Paso (stepKey) al que saltar al abrir el manual. */
  stepKey?: string | null
  /** Formato estándar de tapa (mascota aleatoria + doble logo). `false` = tapa clásica. */
  portadaMascota?: boolean
}>(), {
  badge: 'RIDA',
  portadaSub: 'Guía operativa',
  accent: '#C81E45',
  anchorId: 'manual-modal',
  titulo: 'Manual',
  tituloLine1: 'Manual del',
  tituloLine2: 'expediente',
  stepKey: null,
  portadaMascota: true
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const libroRef = ref<InstanceType<typeof ManualExpediente> | null>(null)

function cerrar() {
  emit('update:modelValue', false)
}

function goToStep(key: string) {
  libroRef.value?.goToStep?.(key)
}

watch(
  () => [props.modelValue, props.stepKey] as const,
  ([abierto, paso]) => {
    if (abierto && paso) nextTick(() => goToStep(paso))
  },
  { immediate: true }
)

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.modelValue) cerrar()
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))

defineExpose({ goToStep })
</script>

<style scoped>
.manual-modal-overlay{position:fixed;inset:0;z-index:1300;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;justify-content:center;padding:3vh 16px 16px;overflow-y:auto}
.manual-modal-card{position:relative;width:min(1240px,97vw);max-height:94vh;height:auto;overflow:hidden;background:#fff;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.25);display:flex;flex-direction:column}
.manual-modal-close{border:none;background:#F1F5F9;color:#334155;width:36px;height:36px;border-radius:10px;font-size:22px;line-height:1;cursor:pointer;flex:none}
.manual-modal-close:hover{background:#E2E8F0}
.manual-modal-close.is-float{position:absolute;top:6px;right:8px;z-index:5;width:30px;height:30px;font-size:18px;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,.12)}
.manual-modal-body{padding:8px 10px 10px;flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}
@media (max-width:640px){.manual-modal-card{width:100%;max-height:96vh;height:auto}.manual-modal-body{padding:8px 6px 8px}.manual-modal-close.is-float{top:8px;right:8px}}
</style>
