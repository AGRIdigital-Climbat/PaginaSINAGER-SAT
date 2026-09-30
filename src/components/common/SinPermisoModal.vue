<script setup lang="ts">
import { usePermiso } from '../../composables/usePermiso'

const { state, cerrar } = usePermiso()
</script>

<template>
  <Transition name="fade">
    <div v-if="state.show" class="modal-overlay" @click.self="cerrar">
      <div class="modal-card sin-permiso-card">
        <div class="sp-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
        </div>
        <h3 class="modal-title sp-title">{{ state.titulo }}</h3>
        <p class="modal-mensaje sp-mensaje">{{ state.mensaje }}</p>
        <div class="modal-actions sp-actions">
          <button type="button" class="btn btn-primary" @click="cerrar">Entendido</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.modal-overlay {
  position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5);
  display: flex; align-items: center; justify-content: center;
  z-index: 1300; padding: 16px;
}
.modal-card {
  width: 100%; max-width: 400px;
  background: var(--white); border-radius: var(--radius-lg);
  padding: 24px; box-shadow: var(--shadow-xl);
}
.modal-title { font-size: 16px; font-weight: 800; color: var(--gray-800); margin-bottom: 8px; }
.modal-mensaje { font-size: 13px; color: var(--gray-500); line-height: 1.5; margin-bottom: 20px; white-space: pre-line; }
.modal-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; }
.modal-actions .btn { padding: 8px 14px; font-size: 13px; }

.sin-permiso-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 28px 28px 22px;
}
.sp-icon {
  width: 56px; height: 56px;
  border-radius: 50%;
  background: rgba(220, 38, 38, 0.1);
  color: var(--danger);
  display: flex; align-items: center; justify-content: center;
  margin-bottom: 14px;
}
.sp-title { font-size: 17px; margin-bottom: 6px; }
.sp-mensaje { font-size: 13px; line-height: 1.6; margin-bottom: 20px; }
.sp-actions { justify-content: center; }
.sp-actions .btn { min-width: 110px; padding: 9px 18px; }
</style>