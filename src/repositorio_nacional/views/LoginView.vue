<template>
  <div class="login-page repo-login">
    <div class="login-bg"><div class="bg-pattern"></div></div>

    <router-link to="/" class="back-btn" aria-label="Volver">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
      <span>Volver</span>
    </router-link>

    <div class="login-layout">
      <div class="login-branding">
        <div class="branding-content">
          <div class="branding-icon">RN</div>
          <h2>Repositorio Nacional<br/>de Documentos</h2>
          <p>Respaldo digital municipal y consulta nacional de documentos EDAN, RIDA y precedentes.</p>
          <div class="branding-features">
            <div class="feature-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span>Suba respaldos municipales (EDAN PRECEDENTE)</span>
            </div>
            <div class="feature-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span>Consulte documentos EDAN, RIDA y precedentes</span>
            </div>
            <div class="feature-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span>Galería con vista previa y filtros por rol y territorio</span>
            </div>
          </div>
        </div>
      </div>

      <div class="login-form-panel">
        <div class="login-card">
          <div class="login-header">
            <div class="login-institution">Estado Plurinacional de Bolivia</div>
            <h1>Iniciar Sesión</h1>
            <p class="login-subtitle">Acceso al Repositorio Nacional — ingrese sus credenciales</p>
          </div>

          <form @submit.prevent="handleLogin" class="login-form">
            <div v-if="auth.error" class="alert alert-error">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              {{ auth.error }}
            </div>

            <div class="input-group">
              <label class="required">Usuario</label>
              <input v-model="form.usuario" type="text" class="input" :class="{ error: errors.usuario }" placeholder="Ingrese su usuario" autocomplete="username" />
              <span v-if="errors.usuario" class="error-text">{{ errors.usuario }}</span>
            </div>

            <div class="input-group">
              <label class="required">Contraseña</label>
              <div class="password-field">
                <input v-model="form.contrasena" :type="showPassword ? 'text' : 'password'" class="input" :class="{ error: errors.contrasena }" placeholder="Ingrese su contraseña" autocomplete="current-password" />
                <button type="button" class="btn-toggle-pw" @click="showPassword = !showPassword">
                  <svg v-if="!showPassword" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                </button>
              </div>
              <span v-if="errors.contrasena" class="error-text">{{ errors.contrasena }}</span>
            </div>

            <button type="submit" class="btn btn-repo btn-lg btn-block" :disabled="auth.isLoading">
              <span v-if="auth.isLoading" class="loading-spinner"></span>
              <span v-else>Iniciar Sesión</span>
            </button>
          </form>

          <div class="login-footer">
            <p>
              ¿Prefiere EDAN-RIDA? <router-link to="/login">Ingrese aquí</router-link><br />
              ¿Prefiere SIN-B? <router-link to="/sinb/login">Ingrese aquí</router-link><br />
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
import { useRepoAuthStore } from '../stores/auth'
import '../styles/repositorio.css'

const auth = useRepoAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ usuario: '', contrasena: '' })
const errors = reactive({ usuario: '', contrasena: '' })
const showPassword = ref(false)

onMounted(() => {
  auth.asegurarCargado()
  if (auth.isAuthenticated) router.replace(getRedirectTarget())
})

function getRedirectTarget(): string {
  const q = route.query.redirect
  if (typeof q === 'string' && q.startsWith('/repositorio_nacional') && !q.startsWith('//')) return q
  return '/repositorio_nacional'
}

function validate(): boolean {
  errors.usuario = ''
  errors.contrasena = ''
  let valid = true
  if (!form.usuario.trim()) { errors.usuario = 'El usuario es obligatorio'; valid = false }
  if (!form.contrasena) { errors.contrasena = 'La contraseña es obligatoria'; valid = false }
  return valid
}

async function handleLogin() {
  if (!validate()) return
  const ok = await auth.login(form.usuario.trim(), form.contrasena)
  if (ok) router.replace(getRedirectTarget())
}
</script>

<style scoped>
.login-page {
  min-height: 100vh; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #042F2E 0%, #134E4A 55%, #0F766E 100%);
  position: relative; overflow: hidden; padding: 20px;
}
.login-bg { position: absolute; inset: 0; opacity: 0.35; }
.bg-pattern { width: 100%; height: 100%; background-image: radial-gradient(circle at 20% 30%, rgba(255,255,255,0.3) 0%, transparent 50%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.15) 0%, transparent 50%); }
.back-btn {
  position: fixed; top: 24px; left: 24px; display: inline-flex; align-items: center; gap: 6px;
  color: rgba(255,255,255,0.85); text-decoration: none; font-size: 13px; font-weight: 500;
  padding: 8px 14px; border-radius: 10px; background: rgba(255,255,255,0.1); backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,0.15); z-index: 10;
}
.back-btn:hover { background: rgba(255,255,255,0.18); color: #fff; }
.login-layout {
  display: grid; grid-template-columns: 1fr 1fr; width: 100%; max-width: 960px; min-height: 520px;
  background: var(--white, #fff); border-radius: 16px; box-shadow: 0 20px 50px rgba(0,0,0,0.25); overflow: hidden; position: relative; z-index: 1;
}
.login-branding {
  background: linear-gradient(160deg, #134E4A 0%, #0D9488 100%); padding: 48px 40px; display: flex; align-items: center; justify-content: center; color: #fff;
}
.branding-content { text-align: center; }
.branding-icon {
  width: 88px; height: 88px; margin: 0 auto 20px; border-radius: 20px; background: rgba(255,255,255,0.15);
  display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 800; letter-spacing: 1px;
}
.branding-content h2 { font-size: 22px; font-weight: 700; line-height: 1.3; margin-bottom: 12px; }
.branding-content p { font-size: 13px; opacity: 0.85; line-height: 1.5; margin-bottom: 28px; }
.branding-features { display: flex; flex-direction: column; gap: 12px; text-align: left; }
.feature-item { display: flex; align-items: center; gap: 10px; font-size: 13px; opacity: 0.9; }
.feature-item svg { flex-shrink: 0; opacity: 0.8; }
.login-form-panel { padding: 40px 36px; display: flex; align-items: center; justify-content: center; }
.login-card { width: 100%; max-width: 360px; }
.login-header { text-align: center; margin-bottom: 28px; }
.login-institution { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #0D9488; font-weight: 700; margin-bottom: 2px; }
.login-header h1 { font-size: 22px; font-weight: 800; color: var(--gray-900, #111827); margin-top: 6px; }
.login-subtitle { font-size: 13px; color: var(--gray-500, #6b7280); margin-top: 4px; }
.login-form { display: flex; flex-direction: column; gap: 18px; }
.password-field { position: relative; }
.password-field .input { padding-right: 44px; }
.btn-toggle-pw { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); border: none; background: transparent; color: var(--gray-400); cursor: pointer; padding: 4px; }
.alert { display: flex; align-items: center; gap: 8px; padding: 12px 14px; border-radius: 10px; font-size: 13px; font-weight: 500; }
.alert-error { background: #FEF2F2; color: #B91C1C; border: 1px solid #FECACA; }
.btn-repo { background: #0D9488; border: 1px solid #0D9488; color: #fff; font-weight: 700; }
.btn-repo:hover:not(:disabled) { background: #134E4A; border-color: #134E4A; }
.btn-block { width: 100%; justify-content: center; }
.login-footer { text-align: center; margin-top: 20px; font-size: 13px; color: var(--gray-500, #6b7280); }
.login-footer a { font-weight: 600; color: #0D9488; }
.login-footer a:hover { color: #134E4A; }
@media (max-width: 768px) {
  .login-layout { grid-template-columns: 1fr; max-width: 420px; min-height: auto; }
  .login-branding { display: none; }
  .login-form-panel { padding: 32px 28px; }
  .back-btn { top: 16px; left: 16px; }
}
</style>
