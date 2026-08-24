<template>
  <div class="rida-placeholder rida-theme">
    <div class="placeholder-card">
      <div class="placeholder-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/>
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
          <path d="M9 14l2 2 4-4"/>
        </svg>
      </div>
      <h2>Registro de Intervencion (RIDA)</h2>
      <p>Modulo en desarrollo. La estructura del formulario RIDA aun no ha sido definida.</p>
      <div class="placeholder-meta">
        <span class="badge badge-rida">Proximamente</span>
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
.placeholder-icon {
  width: 80px;
  height: 80px;
  border-radius: 20px;
  background: var(--primary-50);
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
}
.placeholder-card h2 {
  font-size: 20px;
  font-weight: 700;
  color: var(--gray-800);
  margin: 0 0 10px;
}
.placeholder-card p {
  font-size: 14px;
  color: var(--gray-500);
  line-height: 1.6;
}
.placeholder-meta {
  margin-top: 24px;
}
.badge-rida {
  background: var(--primary-50);
  color: var(--primary);
  font-weight: 700;
}

.rida-theme {
  --primary: #0284C7;
  --primary-light: #2980B9;
  --primary-dark: #0C4A6E;
  --primary-50: #F0F9FF;
  --primary-100: #E0F2FE;
  --primary-200: #BAE6FD;
}
</style>
