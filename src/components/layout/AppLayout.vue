<template>
  <div class="app-layout">
    <aside class="sidebar" :class="{ collapsed: sidebarCollapsed, 'mobile-open': mobileOpen }">
      <div class="sidebar-header">
        <div class="logo-area">
          <div class="logo-icon">
            <img src="/images/logo_sinager.png" alt="SINAGER-SAT" class="sidebar-logo-img" />
          </div>
        </div>
        <button class="sidebar-toggle desktop-only" @click="sidebarCollapsed = !sidebarCollapsed">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path v-if="sidebarCollapsed" d="M9 18l6-6-6-6"/>
            <path v-else d="M15 18l-6-6 6-6"/>
          </svg>
        </button>
      </div>

      <nav class="sidebar-nav">
        <template v-for="section in menuSections" :key="section.title">
          <div v-if="section.visible" class="nav-section">
            <button
              class="nav-section-header"
              @click="toggleSection(section.title)"
              :class="{ expanded: openSections[section.title] }"
            >
              <span class="section-title">{{ section.title }}</span>
              <svg v-if="!sidebarCollapsed" class="section-chevron" :class="{ open: openSections[section.title] }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>
            <div v-show="openSections[section.title] || sidebarCollapsed" class="nav-section-items">
              <router-link
                v-for="item in section.items"
                :key="item.to"
                :to="item.to"
                class="nav-item"
                :class="{ active: isActive(item.to) }"
                @click="mobileOpen = false"
              >
                <span class="nav-icon" v-html="item.icon"></span>
                <span class="nav-label" v-if="!sidebarCollapsed">{{ item.label }}</span>
                <span class="nav-badge" v-if="item.badge && !sidebarCollapsed">{{ item.badge }}</span>
              </router-link>
            </div>
          </div>
        </template>
      </nav>

      <div class="sidebar-footer">
        <div v-if="!sidebarCollapsed" class="sync-section">
          <button class="sync-btn" :class="{ syncing: reportes.isSyncing }" @click="handleSync" :disabled="reportes.isSyncing">
            <svg class="sync-icon" :class="{ spinning: reportes.isSyncing }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <polyline points="23 4 23 10 17 10"/>
              <polyline points="1 20 1 14 7 14"/>
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
            </svg>
            <span>{{ reportes.isSyncing ? 'Sincronizando...' : 'Sincronizar Datos' }}</span>
          </button>
          <div v-if="reportes.lastSyncTime" class="sync-time">
            Ultima sync: {{ reportes.lastSyncTime }}
          </div>
          <transition name="fade">
            <div v-if="syncFeedback" class="sync-feedback" :class="syncFeedback.type">
              {{ syncFeedback.message }}
            </div>
          </transition>
        </div>

        <button v-else class="sync-btn-icon" @click="handleSync" :disabled="reportes.isSyncing" title="Sincronizar datos">
          <svg class="sync-icon" :class="{ spinning: reportes.isSyncing }" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <polyline points="23 4 23 10 17 10"/>
            <polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
        </button>

        <div class="user-card" v-if="!sidebarCollapsed">
          <div class="user-avatar">{{ userInitials }}</div>
          <div class="user-info">
            <span class="user-name">{{ auth.nombre }}</span>
            <span class="user-role">{{ auth.rol || 'Operador' }}</span>
          </div>
          <button class="btn-ghost btn-icon" @click="handleLogout" title="Cerrar sesion">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </div>
    </aside>

    <div class="main-area">
      <header class="topbar mobile-only">
        <button class="btn-ghost btn-icon" @click="mobileOpen = !mobileOpen">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <line x1="3" y1="6" x2="21" y2="6"/>
            <line x1="3" y1="12" x2="21" y2="12"/>
            <line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <div class="topbar-title">REA</div>
        <div class="topbar-actions">
          <button class="btn-ghost btn-icon" @click="handleSync" :disabled="reportes.isSyncing" title="Sincronizar">
            <svg class="sync-icon" :class="{ spinning: reportes.isSyncing }" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <polyline points="23 4 23 10 17 10"/>
              <polyline points="1 20 1 14 7 14"/>
              <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
            </svg>
          </button>
          <span class="connection-dot online"></span>
        </div>
      </header>

      <main class="content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>

      <AppFooter />
    </div>

    <div class="mobile-overlay" v-if="mobileOpen" @click="mobileOpen = false"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useReportesStore } from '../../stores/reportes'
import AppFooter from './AppFooter.vue'

const auth = useAuthStore()
const reportes = useReportesStore()
const route = useRoute()
const router = useRouter()

const sidebarCollapsed = ref(false)
const mobileOpen = ref(false)
const syncFeedback = ref<{ type: 'success' | 'error'; message: string } | null>(null)
const openSections = ref<Record<string, boolean>>({
  REA: true,
  EDAN: true,
  RIDA: true,
  Administración: true
})

function toggleSection(title: string) {
  if (sidebarCollapsed.value) return
  openSections.value[title] = !openSections.value[title]
}

async function handleSync() {
  syncFeedback.value = null
  const result = await reportes.syncAll()
  syncFeedback.value = {
    type: result.success ? 'success' : 'error',
    message: result.mensaje
  }
  setTimeout(() => { syncFeedback.value = null }, 5000)
}

const userInitials = computed(() => {
  const n = auth.nombre || ''
  const parts = n.split(' ').filter(Boolean)
  return (parts[0]?.[0] || '') + (parts[1]?.[0] || '') || 'U'
})

const menuSections = computed(() => {
  const rol = auth.idRol
  const canRea = rol === 1 || rol === 2 || rol === 6 || rol === 7
  const canEdan = rol === 1 || rol === 2 || rol === 6
  const canRida = rol === 1 || rol === 2
  const canAdmin = rol === 1 || rol === 2 || rol === 6

  return [
    {
      title: 'REA',
      visible: canRea,
      items: [
        {
          to: '/reportes/nuevo',
          label: 'Nuevo Reporte',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
        },
        {
          to: '/reportes',
          label: 'Historial',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
          badge: reportes.totalReportes > 0 ? String(reportes.totalReportes) : undefined
        },
        {
          to: '/mapa',
          label: 'Mapa',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>'
        },
        {
          to: '/',
          label: 'Indicadores',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
        }
      ]
    },
    {
      title: 'EDAN',
      visible: canEdan,
      items: [
        {
          to: '/edan/nuevo',
          label: 'Nuevo EDAN',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
        },
        {
          to: '/edan',
          label: 'Historial',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>'
        },
        {
          to: '/mapa',
          label: 'Mapa',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>'
        },
        {
          to: '/',
          label: 'Indicadores',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
        }
      ]
    },
    {
      title: 'RIDA',
      visible: canRida,
      items: [
        {
          to: '/rida/nuevo',
          label: 'Nuevo Registro',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
        },
        {
          to: '/rida',
          label: 'Historial',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>'
        },
        {
          to: '/mapa',
          label: 'Mapa',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>'
        },
        {
          to: '/',
          label: 'Indicadores',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
        }
      ]
    },
    {
      title: 'Administración',
      visible: canAdmin,
      items: [
        {
          to: '/admin/usuarios',
          label: 'Usuarios',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>'
        },
        {
          to: '/perfil',
          label: 'Mi Perfil',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
        }
      ]
    }
  ]
})

function isActive(path: string) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

function handleLogout() {
  auth.logout()
  router.push('/login')
}

watch(() => route.path, () => {
  mobileOpen.value = false
})

onMounted(() => {
  reportes.loadReportes()
})
</script>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.sidebar {
  width: 260px;
  background: var(--white);
  border-right: 1px solid var(--gray-100);
  display: flex;
  flex-direction: column;
  transition: width 0.3s ease;
  z-index: 100;
  flex-shrink: 0;
}

.sidebar.collapsed {
  width: 72px;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 16px;
  border-bottom: 1px solid var(--gray-100);
}

.logo-area {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  flex-shrink: 0;
  width: 130px;
}

.sidebar-logo-img {
  width: 100%;
  height: auto;
}

.logo-text {
  display: flex;
  flex-direction: column;
}

.logo-name {
  font-size: 18px;
  font-weight: 800;
  color: var(--gray-900);
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.logo-sub {
  font-size: 10px;
  font-weight: 600;
  color: var(--primary);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.sidebar-toggle {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: var(--gray-100);
  border-radius: var(--radius-sm);
  cursor: pointer;
  color: var(--gray-500);
  transition: var(--transition);
}

.sidebar-toggle:hover {
  background: var(--gray-200);
  color: var(--gray-700);
}

.sidebar-nav {
  flex: 1;
  padding: 8px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
}

.nav-section {
  display: flex;
  flex-direction: column;
}

.nav-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: var(--radius);
  transition: var(--transition);
  color: var(--gray-400);
  font-family: inherit;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.nav-section-header:hover {
  color: var(--gray-600);
  background: var(--gray-50);
}

.section-chevron {
  transition: transform 0.2s ease;
}

.section-chevron.open {
  transform: rotate(180deg);
}

.nav-section-items {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding-left: 4px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: var(--radius);
  color: var(--gray-500);
  font-size: 14px;
  font-weight: 500;
  transition: var(--transition);
  text-decoration: none;
  position: relative;
}

.nav-item:hover {
  background: var(--gray-50);
  color: var(--gray-700);
}

.nav-item.active {
  background: var(--primary-50);
  color: var(--primary);
}

.nav-item.active .nav-icon {
  color: var(--primary);
}

.nav-icon {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
}

.nav-label {
  white-space: nowrap;
}

.nav-badge {
  margin-left: auto;
  background: var(--primary);
  color: var(--white);
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 10px;
  min-width: 22px;
  text-align: center;
}

.sidebar-footer {
  padding: 12px;
  border-top: 1px solid var(--gray-100);
}

.user-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: var(--radius);
  background: var(--gray-50);
}

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--primary), var(--primary-light));
  color: var(--white);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}

.user-info {
  flex: 1;
  min-width: 0;
}

.user-name {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-800);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-role {
  display: block;
  font-size: 11px;
  color: var(--gray-400);
  text-transform: capitalize;
}

.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
}

.content {
  flex: 1;
  overflow-y: auto;
  padding: 32px;
}

@media (max-width: 1024px) {
  .desktop-only { display: none; }
  .mobile-only { display: flex; }
  .mobile-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.3);
    z-index: 90;
  }
  .sidebar {
    position: fixed;
    left: -280px;
    top: 0;
    height: 100%;
    width: 260px;
    transition: left 0.3s ease;
  }
  .sidebar.mobile-open {
    left: 0;
    box-shadow: var(--shadow-xl);
  }
  .content {
    padding: 16px;
  }
}

@media (min-width: 1025px) {
  .mobile-only { display: none; }
}

.topbar {
  display: none;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--white);
  border-bottom: 1px solid var(--gray-100);
}

.topbar-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--gray-900);
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.connection-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.connection-dot.online {
  background: var(--success);
  box-shadow: 0 0 6px rgba(22, 163, 74, 0.4);
}

.sync-section {
  padding: 4px 0 12px;
}

.sync-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 14px;
  border: 1.5px solid var(--primary-200);
  background: var(--primary-50);
  color: var(--primary);
  border-radius: var(--radius);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition);
}

.sync-btn:hover:not(:disabled) {
  background: var(--primary-100);
  border-color: var(--primary);
}

.sync-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.sync-btn.syncing {
  border-color: var(--primary-200);
  background: var(--primary-100);
}

.sync-btn-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: var(--primary-50);
  color: var(--primary);
  border-radius: var(--radius);
  cursor: pointer;
  transition: var(--transition);
  margin: 0 auto 8px;
}

.sync-btn-icon:hover:not(:disabled) {
  background: var(--primary-100);
}

.sync-btn-icon:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.sync-icon {
  flex-shrink: 0;
}

.sync-icon.spinning {
  animation: syncRotate 1s linear infinite;
}

@keyframes syncRotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.sync-time {
  font-size: 11px;
  color: var(--gray-400);
  text-align: center;
  margin-top: 6px;
}

.sync-feedback {
  font-size: 11px;
  padding: 6px 8px;
  border-radius: var(--radius-sm);
  margin-top: 6px;
  text-align: center;
  line-height: 1.4;
}

.sync-feedback.success {
  background: var(--success-light);
  color: var(--success);
}

.sync-feedback.error {
  background: var(--danger-light);
  color: var(--danger);
}
</style>
