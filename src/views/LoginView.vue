<template>
  <div class="login-page">
    <div class="login-bg">
      <div class="bg-pattern"></div>
    </div>
    <div class="login-container">
      <div class="login-card">
          <div class="login-header">
            <div class="login-logo">
              <img :src="logoSinager" alt="SINAGER-SAT" class="login-logo-img" />
            </div>
            <div class="login-institution">Estado Plurinacional de Bolivia</div>
            <h1>SINAGER-SAT</h1>
            <p class="login-subtitle">Sistema de Reporte de Eventos Adversos</p>
          <!--<p class="login-org">SINAGER-SAT | BAT. INGENIEROS N40</p>-->
        </div>

        <form @submit.prevent="handleLogin" class="login-form">
          <div v-if="auth.error" class="alert alert-error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            {{ auth.error }}
          </div>

          <div class="input-group">
            <label class="required">Carnet de Identidad</label>
            <input
              v-model="form.usuario"
              type="text"
              class="input"
              :class="{ error: errors.usuario }"
              placeholder="Ingrese su carnet"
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
              <button type="button" class="toggle-password" @click="showPassword = !showPassword">
                <svg v-if="!showPassword" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
              </button>
            </div>
            <span v-if="errors.contrasena" class="error-text">{{ errors.contrasena }}</span>
          </div>

          <button type="submit" class="btn btn-primary btn-lg login-btn" :disabled="auth.isLoading">
            <span v-if="auth.isLoading" class="loading-spinner"></span>
            <span v-else>Iniciar Sesion</span>
          </button>
        </form>

        <div class="login-footer">
          <p>No tiene cuenta? <router-link to="/registro">Registrese aqui</router-link></p>
          <router-link to="/" class="back-home-link">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Volver a la pagina principal
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import logoSinager from '/images/logo_sinager.png'

const auth = useAuthStore()
const router = useRouter()

const form = reactive({ usuario: '', contrasena: '' })
const errors = reactive({ usuario: '', contrasena: '' })
const showPassword = ref(false)

function validate(): boolean {
  errors.usuario = ''
  errors.contrasena = ''
  let valid = true
  if (!form.usuario.trim()) {
    errors.usuario = 'El carnet es obligatorio'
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
  if (ok) router.push('/app')
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--primary-dark) 0%, var(--primary) 40%, var(--primary) 100%);
  position: relative;
  overflow: hidden;
}

.login-bg {
  position: absolute;
  inset: 0;
  opacity: 0.08;
}

.bg-pattern {
  width: 100%;
  height: 100%;
  background-image: radial-gradient(circle at 25% 25%, white 1px, transparent 1px),
                     radial-gradient(circle at 75% 75%, white 1px, transparent 1px);
  background-size: 60px 60px;
}

.login-container {
  width: 100%;
  max-width: 420px;
  padding: 20px;
  position: relative;
  z-index: 1;
}

.login-card {
  background: var(--white);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  padding: 40px 36px;
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-header h1 {
  font-size: 22px;
  font-weight: 800;
  color: var(--primary);
  letter-spacing: -0.02em;
  line-height: 1.2;
  margin-top: 4px;
}

.login-institution {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--primary-light);
  font-weight: 700;
  margin-bottom: 2px;
}

.login-subtitle {
  font-size: 13px;
  color: var(--gray-500);
  margin-top: 4px;
  font-weight: 500;
}

.login-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
}

.login-logo-img {
  width: 200px;
  height: auto;
  object-fit: contain;
}

.login-header h1 {
  font-size: 32px;
  font-weight: 800;
  color: var(--primary);
  letter-spacing: -0.04em;
  line-height: 1;
}

.login-subtitle {
  font-size: 14px;
  color: var(--gray-500);
  margin-top: 6px;
}

.login-org {
  font-size: 11px;
  font-weight: 600;
  color: var(--primary-light);
  margin-top: 4px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.password-field {
  position: relative;
}

.password-field .input {
  padding-right: 44px;
}

.toggle-password {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: none;
  cursor: pointer;
  color: var(--gray-400);
  padding: 4px;
}

.toggle-password:hover {
  color: var(--gray-600);
}

.login-btn {
  width: 100%;
  margin-top: 8px;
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
  margin-top: 24px;
  font-size: 14px;
  color: var(--gray-500);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.back-home-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--primary-light);
  text-decoration: none;
  transition: color 0.15s;
}

.back-home-link:hover { color: var(--primary); }

.login-footer a {
  font-weight: 600;
  color: var(--primary-light);
}

.login-footer a:hover {
  color: var(--primary);
}

@media (max-width: 480px) {
  .login-card { padding: 32px 24px; }
}
</style>
