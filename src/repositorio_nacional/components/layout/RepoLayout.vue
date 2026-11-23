<template>
  <div class="repo-shell repo-app">
    <header class="repo-topbar">
      <div class="repo-topbar-left">
        <router-link to="/" class="repo-brand" title="Portada">
          <span class="repo-brand-mark">RN</span>
          <span class="repo-brand-text">
            <span class="repo-brand-title">Repositorio Nacional</span>
            <span class="repo-brand-sub">SINAGER-SAT</span>
          </span>
        </router-link>
      </div>
      <div class="repo-topbar-right">
        <router-link to="/" class="btn btn-ghost btn-sm">Inicio</router-link>
        <div class="repo-user" v-if="auth.isAuthenticated">
          <div class="repo-avatar">{{ auth.userInitials }}</div>
          <div class="repo-user-info">
            <span class="repo-user-name">{{ auth.nombre }}</span>
            <span class="repo-user-role">{{ auth.rol || 'Usuario' }}</span>
          </div>
        </div>
        <button class="btn btn-ghost btn-sm" @click="handleLogout" title="Cerrar sesión">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          <span>Salir</span>
        </button>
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
.repo-shell { min-height: 100vh; background: var(--repo-bg, #F0FDFA); display: flex; flex-direction: column; }
.repo-topbar {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 10px 20px; background: #fff; border-bottom: 1px solid var(--gray-100);
  position: sticky; top: 0; z-index: 50;
}
.repo-topbar-left, .repo-topbar-right { display: flex; align-items: center; gap: 10px; }
.repo-brand { display: flex; align-items: center; gap: 10px; text-decoration: none; color: inherit; }
.repo-brand-mark {
  width: 36px; height: 36px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, var(--repo, #16A085), var(--repo-accent, #0D9488)); color: #fff; font-weight: 800; font-size: 13px;
}
.repo-brand-text { display: flex; flex-direction: column; line-height: 1.15; }
.repo-brand-title { font-size: 15px; font-weight: 800; color: var(--repo-dark, #134E4A); }
.repo-brand-sub { font-size: 10px; color: var(--gray-500); font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
.repo-user { display: flex; align-items: center; gap: 8px; padding: 4px 8px; border-radius: 10px; }
.repo-avatar {
  width: 32px; height: 32px; border-radius: 50%; background: var(--repo-accent, #0D9488); color: #fff;
  display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700;
}
.repo-user-info { display: flex; flex-direction: column; line-height: 1.15; }
.repo-user-name { font-size: 12.5px; font-weight: 700; color: var(--gray-800); }
.repo-user-role { font-size: 10.5px; color: var(--gray-500); }
.repo-content { flex: 1; padding: 24px; max-width: 1400px; width: 100%; margin: 0 auto; box-sizing: border-box; }
@media (max-width: 768px) {
  .repo-content { padding: 14px; }
  .repo-user-info { display: none; }
  .repo-brand-sub { display: none; }
}
</style>
