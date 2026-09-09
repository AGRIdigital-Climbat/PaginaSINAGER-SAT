<template>
  <Teleport to="body">
    <div v-if="visible" class="pdf-modal-overlay">
      <div class="pdf-modal">
        <div class="pdf-modal-header">
          <div class="pdf-modal-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
            <span>Vista previa del EDAN</span>
            <span class="pdf-modal-sub">{{ nombreArchivo }}</span>
          </div>
          <div class="pdf-modal-actions">
            <button type="button" class="btn-close" @click="cerrar">&times;</button>
          </div>
        </div>
        <div class="pdf-modal-body">
          <iframe v-if="visible" :srcdoc="html" class="pdf-frame" title="Vista previa del EDAN"></iframe>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  visible: boolean
  html: string
  nombreArchivo: string
}>()

const emit = defineEmits<{ (e: 'cerrar'): void }>()

function cerrar() {
  emit('cerrar')
}
</script>

<style scoped>
.pdf-modal-overlay {
  position: fixed; inset: 0; background: rgba(9, 13, 20, 0.72); z-index: 300;
  display: flex; align-items: center; justify-content: center; padding: 18px;
}
.pdf-modal {
  background: #fff; border-radius: 12px; width: min(880px, 96vw); height: min(640px, 92vh);
  display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 18px 60px rgba(0,0,0,0.35);
}
.pdf-modal-header {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 12px 16px; border-bottom: 1px solid #e6e2dc;
}
.pdf-modal-title { display: flex; align-items: center; gap: 8px; color: #23313F; font-weight: 700; font-size: 14px; }
.pdf-modal-title svg { color: #F0552D; }
.pdf-modal-sub { color: #8a7a68; font-weight: 500; font-size: 12px; }
.pdf-modal-actions { display: flex; align-items: center; gap: 8px; }
.pdf-modal-body { flex: 1; overflow: hidden; background: #3a434f; position: relative; }
.pdf-frame { width: 100%; height: 100%; border: 0; background: #fff; }
.pdf-loading { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center;
  justify-content: center; color: #fff; }
.spinner { width: 28px; height: 28px; border: 3px solid rgba(255,255,255,0.3); border-top-color: #F0552D;
  border-radius: 50%; margin-bottom: 12px; animation: pdfspin 0.8s linear infinite; }
@keyframes pdfspin { to { transform: rotate(360deg); } }
.btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid transparent; border-radius: 8px;
  font: inherit; font-size: 13px; font-weight: 600; padding: 8px 14px; cursor: pointer; transition: 0.15s; }
.btn-sm { padding: 6px 10px; font-size: 12px; }
.btn-ghost { background: #fff; border-color: #ddd6cc; color: #4a4238; }
.btn-ghost:hover { border-color: #c7beb0; background: #fbfaf7; }
.btn-primary { background: #F0552D; color: #fff; }
.btn-primary:hover { background: #d94a26; }
.btn-ghost:disabled, .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-close { border: 0; background: #f2efe9; color: #4a4238; width: 30px; height: 30px; border-radius: 8px;
  font-size: 20px; line-height: 1; cursor: pointer; }
.btn-close:hover { background: #e7e1d6; }
</style>