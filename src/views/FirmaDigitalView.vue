<template>
  <div class="firma-digital-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Firma Digital</h1>
        <p class="page-subtitle">Firmado digital de documentos con token criptográfico o certificado digital</p>
      </div>
    </div>

    <div class="card build-card">
      <div class="build-icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
        </svg>
      </div>
      <h2 class="build-title">Integración de firma digital en construcción</h2>
      <p class="build-text">
        Esta funcionalidad estará disponible próximamente. Mientras tanto, la firma digital de documentos se encuentra
        deshabilitada.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
</script>

<style scoped>
.firma-digital-page {
  animation: fadeIn 0.25s ease;
}

.build-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 6px;
  margin: 40px auto 0;
  max-width: 560px;
  padding: 48px 32px;
}

.build-icon {
  color: var(--gray-400, #8a93a6);
  margin-bottom: 10px;
}

.build-title {
  margin: 0;
  font-size: 1.15rem;
  color: var(--gray-800, #26313d);
}

.build-text {
  margin: 0;
  font-size: 0.92rem;
  color: var(--gray-500, #6b7686);
  line-height: 1.5;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>