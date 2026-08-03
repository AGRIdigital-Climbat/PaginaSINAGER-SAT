<template>
  <div class="rida-placeholder">
    <div class="placeholder-card">
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.2">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="12" y1="18" x2="12" y2="12"/>
        <line x1="9" y1="15" x2="15" y2="15"/>
      </svg>
      <h2>Registro de Intervencion (RIDA)</h2>
      <p>Modulo en desarrollo. La estructura del formulario RIDA aun no ha sido definida.</p>
      <div class="placeholder-meta">
        <span class="badge badge-warning">Proximamente</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rida-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
}
.placeholder-card {
  text-align: center;
  background: var(--white);
  border-radius: var(--radius-md);
  padding: 60px 40px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--gray-100);
  max-width: 500px;
}
.placeholder-card h2 {
  font-size: 20px;
  font-weight: 700;
  color: var(--gray-800);
  margin: 20px 0 10px;
}
.placeholder-card p {
  font-size: 14px;
  color: var(--gray-500);
  line-height: 1.6;
}
.placeholder-meta {
  margin-top: 24px;
}
</style>
