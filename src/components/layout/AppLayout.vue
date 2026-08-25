<template>
  <div class="app-layout">
    <aside class="sidebar" :class="{ collapsed: sidebarCollapsed, 'mobile-open': mobileOpen }">
      <div class="sidebar-header">
        <div class="logo-area">
          <div class="logo-icon">
            <img src="/images/logo_sinager.png" alt="SINAGER-SAT" class="sidebar-logo-img" />
          </div>
        </div>
        <div v-if="sidebarCollapsed" class="collapsed-logo">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4M12 16h.01"/></svg>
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
                 :class="{ active: isActive(item.to, section.title) }"
                :title="item.label"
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

        <a v-if="!sidebarCollapsed" href="/" class="back-home-link" title="Pagina principal">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          Pagina principal
        </a>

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
         <div class="topbar-title">Eventos Adversos</div>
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
          <transition name="fade">
            <component :is="Component" :key="$route.fullPath" />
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
import { useEdanStore } from '../../stores/edan'
import { useCatalogosStore } from '../../stores/catalogos'
import AppFooter from './AppFooter.vue'

const auth = useAuthStore()
const reportes = useReportesStore()
const edan = useEdanStore()
const catalogos = useCatalogosStore()
const route = useRoute()
const router = useRouter()

const sidebarCollapsed = ref(false)
const mobileOpen = ref(false)
const syncFeedback = ref<{ type: 'success' | 'error'; message: string } | null>(null)
const openSections = ref<Record<string, boolean>>({
  'EDAN Localidad': true,
  'EDAN Municipal': true,
  RIDA: true,
  Administración: true
})

function toggleSection(title: string) {
  if (sidebarCollapsed.value) return
  openSections.value[title] = !openSections.value[title]
}

const isAdmin = computed(() => auth.idRol === 1 || auth.idRol === 2)

async function handleSync() {
  syncFeedback.value = null
  try {
    await reportes.syncAll()

    const tasks: Promise<any>[] = [
      catalogos.fetchCatalogs(),
      catalogos.fetchDepartamentos()
    ]

    if (auth.idRol === 6 || isAdmin.value) {
      tasks.push(edan.syncEvaluaciones())
    }
    if (isAdmin.value) {
      tasks.push(reportes.loadAllReportes())
    }
    await Promise.all(tasks)
    const parts = [`${reportes.totalReportes} Eventos Adversos`, `${edan.totalEvaluaciones} EDAN`]
    if (isAdmin.value) parts.push(`${reportes.totalAllReportes} total sistema`)
    syncFeedback.value = {
      type: 'success',
      message: `Sincronizacion completada. ${parts.join(', ')}.`
    }
  } catch (e: any) {
    const msg = e.response?.data?.detail || e.message || 'Error al sincronizar datos'
    syncFeedback.value = {
      type: 'error',
      message: typeof msg === 'string' ? msg : 'Error al sincronizar datos'
    }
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
      title: 'EDAN Localidad',
      visible: canRea,
      items: [
        {
          to: '/app/reportes/nuevo',
          label: 'Nuevo Reporte',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
        },
        {
          to: '/app/reportes',
          label: 'Historial',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
          badge: reportes.totalReportes > 0 ? String(reportes.totalReportes) : undefined
        },
        {
          to: '/app',
          label: 'Indicadores',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
        },
        {
          to: '/app/mapa',
          label: 'Mapa',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>'
        }
      ]
    },
    {
      title: 'EDAN Municipal',
      visible: canEdan,
      items: [
        {
          to: '/app/edan/nuevo',
          label: 'Nuevo EDAN',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
        },
        {
          to: '/app/edan',
          label: 'Historial',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>'
        },
        {
          to: '/app/edan/indicadores',
          label: 'Indicadores',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
        },
        ...(rol === 6 ? [{
          to: '/app/edan/localidades',
          label: 'Localidades',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>'
        },
        {
          to: '/app/edan/consolidar',
          label: 'Consolidar',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>'
        }] : [])
      ]
    },
    {
      title: 'RIDA',
      visible: canRida,
      items: [
        {
          to: '/app/rida/nuevo',
          label: 'Nuevo Registro',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
        },
        {
          to: '/app/rida',
          label: 'Historial',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>'
        },
        {
          to: '/app',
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
          to: '/app/admin/usuarios',
          label: 'Usuarios',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>'
        },
        {
          to: '/app/perfil',
          label: 'Mi Perfil',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
        }
      ]
    }
  ]
})

function isActive(path: string, sectionTitle: string) {
  if (path === '/') return route.path === '/'

  // /app is the EDAN Localidad dashboard and must not match nested routes.
  if (path === '/app') return sectionTitle === 'EDAN Localidad' && route.path === '/app'

  // The RIDA indicators link currently points to the main dashboard,
  // which belongs exclusively to EDAN Localidad.
  if (sectionTitle === 'RIDA' && path === '/app') return false

  if (route.path === path) return true

  // Detail and preview routes belong to their history tab, but sibling
  // tabs such as "nuevo", "indicadores" and "consolidar" must remain exclusive.
  return route.path.startsWith(`${path}/`)
    && !route.path.endsWith('/nuevo')
    && !route.path.endsWith('/indicadores')
    && !route.path.endsWith('/consolidar')
    && !route.path.endsWith('/localidades')
}

function handleLogout() {
  auth.logout()
  router.push('/login')
}

watch(() => route.path, () => {
  mobileOpen.value = false
})

onMounted(() => {
  catalogos.fetchCatalogs()
  reportes.loadReportes()
  edan.loadEvaluaciones()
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

.sidebar.collapsed .sidebar-header {
  padding: 16px 8px;
  justify-content: center;
}

.sidebar.collapsed .logo-area {
  display: none;
}

.sidebar.collapsed .sidebar-toggle {
  margin: 0 auto;
}

.sidebar.collapsed .sidebar-nav {
  padding: 8px 4px;
  align-items: center;
}

.sidebar.collapsed .nav-section {
  width: 100%;
}

.sidebar.collapsed .nav-section-header {
  justify-content: center;
  padding: 8px 4px;
}

.sidebar.collapsed .section-title {
  display: none;
}

.sidebar.collapsed .section-chevron {
  display: none;
}

.sidebar.collapsed .nav-section-items {
  padding-left: 0;
  align-items: center;
}

.sidebar.collapsed .nav-item {
  justify-content: center;
  padding: 10px 0;
  width: 48px;
  height: 48px;
}

.sidebar.collapsed .nav-icon {
  width: 22px;
  height: 22px;
}

.sidebar.collapsed .sidebar-footer {
  padding: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.sidebar.collapsed .sync-btn-icon {
  width: 44px;
  height: 44px;
  margin: 0 auto 8px;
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

.collapsed-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary);
  padding: 4px 0;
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

.back-home-link {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  font-size: 12px;
  color: var(--gray-500);
  text-decoration: none;
  border-radius: var(--radius);
  transition: all 0.15s;
}

.back-home-link:hover {
  background: var(--gray-50);
  color: #3B82F6;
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
