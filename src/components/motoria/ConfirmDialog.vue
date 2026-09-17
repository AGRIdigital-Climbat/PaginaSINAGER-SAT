<script setup lang="ts">
import { useConfirm } from '../../composables/useConfirm'
import AppIcon from './AppIcon.vue'

const { state, confirmarOk, cancelar } = useConfirm()
</script>

<template>
  <Transition name="fade">
    <div v-if="state.show" class="mi-modal-overlay" @click.self="cancelar">
      <div class="mi-modal mi-modal--sm">
        <div class="mi-confirm-head">
          <div class="mi-confirm-icon" :class="state.danger ? 'mi-confirm-icon--danger' : 'mi-confirm-icon--info'">
            <AppIcon :name="state.danger ? 'trash' : 'info'" :size="18" />
          </div>
          <h3>{{ state.titulo }}</h3>
        </div>
        <div class="mi-confirm-body">
          {{ state.mensaje }}
        </div>
        <div class="mi-modal-foot">
          <button class="mi-btn mi-btn-ghost" @click="cancelar" :disabled="state.cargando">Cancelar</button>
          <button class="mi-btn" :class="state.danger ? 'mi-btn-danger' : 'mi-btn-primary'" @click="confirmarOk" :disabled="state.cargando">
            <span v-if="state.cargando" class="mi-spin mi-spin--white"></span>
            {{ state.confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity .2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
