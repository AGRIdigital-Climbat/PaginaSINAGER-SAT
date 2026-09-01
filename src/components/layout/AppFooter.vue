<template>
  <footer class="app-footer">
    <div class="footer-content">
      <div class="footer-info">
       <p>SINAGER-SAT | EDAN </p>
       <p>Sistema Integrado de Gestion de Eventos Adversos</p>
      </div>
      <div class="footer-divider"></div>
      <div class="footer-logos-wrap">
        <!--<div class="logo-item">
          <img src="/images/pmapng.png" alt="Programa Mundial de Alimentos" />
        </div>-->
        <!--<div class="logo-item">
          <img src="/images/prosuco.jpg" alt="Prosuco" />
        </div>-->
        <div class="logo-item">
          <img src="/images/LOGO_VIDECI-2026.png" alt="Viceministerio de Defensa Civil" />
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
</script>

<style scoped>
.app-footer {
  background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
  border-top: 1px solid var(--primary-light);
  padding: 8px 32px;
  flex-shrink: 0;
}

.footer-content {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 24px;
}

.footer-logos-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  padding: 4px 10px;
  flex-shrink: 0;
}

.logo-item {
  display: flex;
  align-items: center;
}

.logo-item img {
  height: 28px;
  width: auto;
  object-fit: contain;
}

.footer-divider {
  width: 1px;
  height: 36px;
  background: rgba(255, 255, 255, 0.15);
  flex-shrink: 0;
}

.footer-info {
}

.footer-info p {
  font-size: 12px;
  color: var(--gray-300);
  line-height: 1.5;
}

.footer-info p:first-child {
  font-weight: 600;
  color: var(--white);
}

@media (max-width: 768px) {
  .app-footer {
    padding: 10px 16px;
  }

  .footer-content {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 16px;
  }

  .footer-logos {
    flex-wrap: wrap;
    justify-content: center;
  }

  .footer-divider {
    width: 60px;
    height: 1px;
  }

  .logo-item img {
    height: 32px;
  }
}
</style>
