<template>
  <div class="login-page">
    <div class="login-bg">
      <div class="bg-pattern"></div>
    </div>

    <router-link to="/" class="back-btn" aria-label="Volver">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
      <span>Volver</span>
    </router-link>

    <div class="login-layout">
      <!-- Panel izquierdo: branding (solo web) -->
      <div class="login-branding">
        <div class="branding-content">
          <img :src="logoSinager" alt="SIN-B" class="branding-logo" />
          <h2>Sistema de Informacion<br/>Biocultural — SIN-B</h2>
          <p>Evidencias de bioindicadores, pronosticos y recomendaciones para la Bolivia plurinacional.</p>
          <div class="branding-features">
            <div class="feature-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span>Cadena biocultural de 5 niveles</span>
            </div>
            <div class="feature-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span>Avisos y pronosticos con validacion</span>
            </div>
            <div class="feature-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span>Indicadores naturales con galeria de fotos</span>
            </div>
            <div class="feature-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span>Mapas de pronostico y catalogos bioculturales</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Panel derecho: formulario -->
      <div class="login-form-panel">
        <div class="login-card">
          <div class="login-header">
            <div class="login-institution">Estado Plurinacional de Bolivia</div>
            <h1>Iniciar Sesion</h1>
            <p class="login-subtitle">Acceso al modulo SIN-B — ingrese sus credenciales</p>
          </div>

          <form @submit.prevent="handleLogin" class="login-form">
            <div v-if="auth.error" class="alert alert-error">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              {{ auth.error }}
            </div>

            <div class="input-group">
              <label class="required">Usuario</label>
              <input
                v-model="form.usuario"
                type="text"
                class="input"
                :class="{ error: errors.usuario }"
                placeholder="Ingrese su usuario"
                autocomplete="username"
              />
              <span v-if="errors.usuario" class="error-text">{{ errors.usuario }}</span>
            </div>

            <div class="input-group">
              <label class="required">Contrasena</label>
              <div class="password-field">
                <input
                  v-model="form.contrasena"
                  :type="showPassword ? 'text' : 'password'"
                  class="input"
                  :class="{ error: errors.contrasena }"
                  placeholder="Ingrese su contrasena"
                  autocomplete="current-password"
                />
                <button type="button" class="btn-toggle-pw" @click="showPassword = !showPassword">
                  <svg v-if="!showPassword" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                </button>
              </div>
              <span v-if="errors.contrasena" class="error-text">{{ errors.contrasena }}</span>
            </div>

            <button type="submit" class="btn btn-primary btn-lg btn-block" :disabled="auth.isLoading">
              <span v-if="auth.isLoading" class="loading-spinner"></span>
              <span v-else>Iniciar Sesion</span>
            </button>
          </form>

          <div class="login-footer">
            <p>
              Prefiere EDAN-RIDA? <router-link to="/login">Inicie sesion aqui</router-link><br />
              <router-link to="/">Volver a la portada</router-link>
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSinbAuthStore } from '../stores/auth'
import { rutaInicio } from '../utils/roles'
import logoSinager from '/images/logo_sinager.png'
/* Variables --sinb* (paleta SIN-B) + fondos casi blancos (decisión 25). */
import '../styles/sinb.css'

const auth = useSinbAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ usuario: '', contrasena: '' })
const errors = reactive({ usuario: '', contrasena: '' })
const showPassword = ref(false)

onMounted(() => {
  auth.asegurarCargado()
  if (auth.isAuthenticated) {
    router.replace(getRedirectTarget())
  }
})

function getRedirectTarget(): string {
  const q = route.query.redirect
  if (typeof q === 'string' && q.startsWith('/sinb') && !q.startsWith('//')) return q
  return rutaInicio()
}

function validate(): boolean {
  errors.usuario = ''
  errors.contrasena = ''
  let valid = true
  if (!form.usuario.trim()) {
    errors.usuario = 'El usuario es obligatorio'
    valid = false
  }
  if (!form.contrasena) {
    errors.contrasena = 'La contrasena es obligatoria'
    valid = false
  }
  return valid
}

async function handleLogin() {
  if (!validate()) return
  const ok = await auth.login(form.usuario.trim(), form.contrasena)
  if (ok) {
    router.replace(getRedirectTarget())
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  /* Fondo verde identitario SIN-B, tono oscuro (mismo estilo de gradiente que el azul de SINAGER-SAT). */
  background: linear-gradient(135deg, #052E16 0%, #14532D 55%, #166534 100%);
  position: relative;
  overflow: hidden;
  padding: 20px;
}

.login-bg {
  position: absolute;
  inset: 0;
  opacity: 0.35;
}

.bg-pattern {
  width: 100%;
  height: 100%;
  background-image:
    radial-gradient(circle at 20% 30%, rgba(255,255,255,0.3) 0%, transparent 50%),
    radial-gradient(circle at 80% 70%, rgba(255,255,255,0.15) 0%, transparent 50%);
}

.back-btn {
  position: fixed;
  top: 24px;
  left: 24px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: rgba(255,255,255,0.8);
  text-decoration: none;
  font-size: 13px;
  font-weight: 500;
  padding: 8px 14px;
  border-radius: var(--radius);
  background: rgba(255,255,255,0.1);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,0.15);
  transition: all 0.2s;
  z-index: 10;
}

.back-btn:hover {
  background: rgba(255,255,255,0.18);
  color: white;
}

.login-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  width: 100%;
  max-width: 960px;
  min-height: 520px;
  background: var(--white);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  overflow: hidden;
  position: relative;
  z-index: 1;
}

.login-branding {
  background: linear-gradient(160deg, var(--sinb-dark) 0%, var(--sinb-accent) 100%);
  padding: 48px 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.login-branding::before {
  content: '';
  position: absolute;
  top: -40%;
  right: -20%;
  width: 300px;
  height: 300px;
  border-radius: 50%;
  background: rgba(255,255,255,0.05);
}

.login-branding::after {
  content: '';
  position: absolute;
  bottom: -30%;
  left: -15%;
  width: 250px;
  height: 250px;
  border-radius: 50%;
  background: rgba(255,255,255,0.04);
}

.branding-content {
  position: relative;
  z-index: 1;
  text-align: center;
  color: white;
}

.branding-logo {
  width: 140px;
  height: auto;
  margin-bottom: 28px;
}

.branding-content h2 {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.3;
  margin-bottom: 12px;
  letter-spacing: -0.01em;
}

.branding-content p {
  font-size: 13px;
  opacity: 0.75;
  line-height: 1.5;
  margin-bottom: 32px;
}

.branding-features {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  opacity: 0.85;
}

.feature-item svg {
  flex-shrink: 0;
  opacity: 0.7;
}

.login-form-panel {
  padding: 40px 36px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-card {
  width: 100%;
  max-width: 360px;
}

.login-header {
  text-align: center;
  margin-bottom: 28px;
}

.login-institution {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--sinb-accent);
  font-weight: 700;
  margin-bottom: 2px;
}

.login-header h1 {
  font-size: 22px;
  font-weight: 800;
  color: var(--gray-900);
  letter-spacing: -0.02em;
  line-height: 1.2;
  margin-top: 6px;
}

.login-subtitle {
  font-size: 13px;
  color: var(--gray-500);
  margin-top: 4px;
  font-weight: 400;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.password-field {
  position: relative;
}

.password-field .input {
  padding-right: 44px;
}

.alert {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 500;
}

.alert-error {
  background: var(--danger-light);
  color: var(--danger);
  border: 1px solid var(--danger);
}

.login-footer {
  text-align: center;
  margin-top: 20px;
  font-size: 13px;
  color: var(--gray-500);
}

.login-footer a {
  font-weight: 600;
  color: var(--sinb-accent);
}

.login-footer a:hover {
  color: var(--sinb-dark);
}

@media (max-width: 768px) {
  .login-layout {
    grid-template-columns: 1fr;
    max-width: 420px;
    min-height: auto;
  }

  .login-branding {
    display: none;
  }

  .login-form-panel {
    padding: 32px 28px;
  }

  .back-btn {
    top: 16px;
    left: 16px;
  }
}

@media (max-width: 480px) {
  .login-form-panel {
    padding: 28px 20px;
  }
}
</style>
