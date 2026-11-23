<template>
  <div class="repo-shell repo-app">
    <header class="repo-topbar">
      <div class="repo-topbar-inner">
        <div class="repo-topbar-left">
          <router-link to="/" class="repo-brand" title="Portada">
            <img src="/images/LOGO_VIDECI-2026.png" alt="Viceministerio de Defensa Civil" class="repo-logo" />
            <span class="repo-brand-text">
              <span class="repo-brand-inst">Viceministerio de Defensa Civil</span>
              <span class="repo-brand-title">Repositorio Nacional</span>
            </span>
            <span class="repo-brand-badge">RN</span>
          </router-link>
        </div>
        <div class="repo-topbar-right">
          <router-link to="/" class="repo-topbar-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Inicio
          </router-link>
          <div class="repo-user" v-if="auth.isAuthenticated">
            <div class="repo-avatar">{{ auth.userInitials }}</div>
            <div class="repo-user-info">
              <span class="repo-user-name">{{ auth.nombre }}</span>
              <span class="repo-user-role">{{ auth.rol || 'Usuario' }}</span>
            </div>
          </div>
          <button class="repo-topbar-btn" @click="handleLogout" title="Cerrar sesión">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            <span>Salir</span>
          </button>
        </div>
      </div>
    </header>
    <main class="repo-content">
      <router-view v-slot="{ Component, route: r }">
        <component :is="Component" :key="r.fullPath" />
      </router-view>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useRepoAuthStore } from '../../stores/auth'
import '../../styles/repositorio.css'

const auth = useRepoAuthStore()
const router = useRouter()

function handleLogout() {
  auth.logout()
  router.replace('/')
}

onMounted(() => {
  auth.asegurarCargado()
  if (!auth.isAuthenticated) {
    router.replace('/repositorio_nacional/login')
    return
  }
  auth.cargarPermisos().catch(() => {})
})
</script>

<style scoped>
/* Mismo patrón visual que las demás pantallas (AppLayout / OndLayout):
   fondo gris institucional --bg y barra superior azul marino --primary.
   El teal del repositorio se conserva solo como acento (insignia RN y
   avatar), sin cambiar el fondo ni el header. */
.repo-shell { min-height: 100vh; background: var(--bg, #F1F5F9); display: flex; flex-direction: column; font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; }

.repo-topbar {
  position: sticky; top: 0; z-index: 50;
  background: var(--primary, #1A365D); box-shadow: 0 2px 10px rgba(0, 0, 0, .2);
}
.repo-topbar-inner {
  max-width: 1400px; margin: 0 auto; padding: 0 20px; height: 60px;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
}
.repo-topbar-left, .repo-topbar-right { display: flex; align-items: center; gap: 10px; }

.repo-brand { display: flex; align-items: center; gap: 10px; text-decoration: none; }
.repo-logo { width: 38px; height: 38px; object-fit: contain; background: #fff; border-radius: 9px; padding: 4px; }
.repo-brand-text { display: flex; flex-direction: column; line-height: 1.2; }
.repo-brand-inst { font-size: 9px; text-transform: uppercase; letter-spacing: .07em; color: #93c5fd; font-weight: 700; }
.repo-brand-title { font-size: 16px; font-weight: 800; color: #fff; }
.repo-brand-badge {
  margin-left: 4px; padding: 3px 8px; border-radius: 7px; font-size: 10.5px; font-weight: 800; letter-spacing: .04em;
  background: linear-gradient(135deg, var(--repo, #16A085), var(--repo-accent, #0D9488)); color: #fff;
}

.repo-topbar-btn {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12.5px; font-weight: 600; color: #fff; text-decoration: none;
  border: 1px solid rgba(255, 255, 255, .45); background: transparent;
  padding: 6px 12px; border-radius: 8px; cursor: pointer; transition: background .15s;
}
.repo-topbar-btn:hover { background: rgba(255, 255, 255, .15); border-color: #fff; }

.repo-user { display: flex; align-items: center; gap: 8px; padding: 4px 10px 4px 4px; border-radius: 999px; background: rgba(255, 255, 255, .12); border: 1px solid rgba(255, 255, 255, .22); }
.repo-avatar {
  width: 32px; height: 32px; border-radius: 50%; background: var(--repo-accent, #0D9488); color: #fff;
  display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700;
}
.repo-user-info { display: flex; flex-direction: column; line-height: 1.15; }
.repo-user-name { font-size: 12.5px; font-weight: 700; color: #fff; }
.repo-user-role { font-size: 10.5px; color: #bfdbfe; }

.repo-content { flex: 1; padding: 24px; max-width: 1400px; width: 100%; margin: 0 auto; box-sizing: border-box; }
@media (max-width: 768px) {
  .repo-content { padding: 14px; }
  .repo-user-info { display: none; }
  .repo-brand-inst { display: none; }
  .repo-brand-badge { display: none; }
  .repo-topbar-btn span { display: none; }
}
</style>
