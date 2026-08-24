<template>
  <footer class="app-footer">
    <div class="footer-content">
      <div class="footer-logos">
        <div class="logo-item">
          <img src="/images/sinager-sat.svg" alt="SINAGER-SAT" />
        </div>
        <div class="logo-item">
          <img src="/images/batallon-ingenieros.svg" alt="Batallon de Ingenieros N40" />
        </div>
        <div class="logo-item">
          <img src="/images/fab.svg" alt="Fuerza Aerea Boliviana" />
        </div>
      </div>
      <div class="footer-divider"></div>
      <div class="footer-info">
       <p>SINAGER-SAT | Eventos Adversos - EDAN - RIDA</p>
       <p>Sistema Integrado de Gestion de Eventos Adversos</p>
       <!-- <p>BAT. INGENIEROS N40 - Fuerza Aerea Boliviana</p>-->
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
</script>

<style scoped>
.app-footer {
  background: #7F1D1D;
  border-top: 1px solid #6b1a1a;
  padding: 20px 32px;
  flex-shrink: 0;
}

.footer-content {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  gap: 24px;
}

.footer-logos {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}

.logo-item {
  display: flex;
  align-items: center;
}

.logo-item img {
  height: 40px;
  width: auto;
  object-fit: contain;
}

.footer-divider {
  width: 1px;
  height: 36px;
  background: rgba(254, 226, 226, 0.25);
  flex-shrink: 0;
}

.footer-info {
  flex: 1;
}

.footer-info p {
  font-size: 12px;
  color: #FEE2E2;
  line-height: 1.5;
}

.footer-info p:first-child {
  font-weight: 600;
  color: #ffffff;
}

@media (max-width: 768px) {
  .app-footer {
    padding: 16px;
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
