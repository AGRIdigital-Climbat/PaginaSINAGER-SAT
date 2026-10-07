<template>
  <div class="app-layout sinb-app">
    <aside class="sidebar" :class="{ collapsed: sidebarCollapsed, 'mobile-open': mobileOpen }">
      <div class="sidebar-header">
        <div class="logo-area">
          <span class="logo-text">SIN-B</span>
        </div>
        <button class="btn btn-ghost btn-sm desktop-only" @click="sidebarCollapsed = !sidebarCollapsed">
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
              class="btn-sidebar"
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
                v-for="item in section.items.filter(i => i.visible !== false)"
                :key="item.to"
                :to="item.to"
                class="nav-item"
                :class="{ active: isActive(item) }"
                :title="item.label"
                @click="mobileOpen = false"
              >
                <span class="nav-icon" v-html="item.icon"></span>
                <span class="nav-label" v-if="!sidebarCollapsed">{{ item.label }}</span>
              </router-link>
            </div>
          </div>
        </template>
      </nav>
    </aside>

    <div class="main-area">
      <header class="topbar mobile-only">
        <div class="topbar-left">
          <Transition name="back-fade">
            <button v-if="showBack" class="btn-back-mobile" @click="goBack">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"/>
                <polyline points="12 19 5 12 12 5"/>
              </svg>
              <span>Volver</span>
            </button>
          </Transition>
          <button class="btn-ghost btn-icon" @click="mobileOpen = !mobileOpen">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="topbar-title">{{ mobileTitle }}</div>
        <div class="topbar-actions">
          <router-link to="/" class="btn-ghost btn-icon" title="Inicio">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          </router-link>
          <span class="connection-dot online"></span>
        </div>
      </header>

      <header class="content-header desktop-only">
        <div class="content-header-left">
          <Transition name="back-fade">
            <button v-if="showBack" class="btn-back" @click="goBack">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"/>
                <polyline points="12 19 5 12 12 5"/>
              </svg>
              <span>Volver</span>
            </button>
          </Transition>
          <div class="content-header-title">
            <span v-if="pageCrumbs.length" class="content-header-crumb">
              <template v-for="(c, i) in pageCrumbs" :key="i">
                <span v-if="i > 0" class="crumb-sep">›</span>
                <router-link v-if="c.to" :to="c.to" class="crumb-item crumb-link">{{ c.label }}</router-link>
                <span v-else class="crumb-item">{{ c.label }}</span>
              </template>
            </span>
            <span v-if="pageCrumbs.length && pageTitle" class="crumb-sep">›</span>
            <span v-if="pageTitle" class="content-header-name">{{ pageTitle }}</span>
          </div>
        </div>
        <div class="content-header-actions">
          <router-link to="/" class="btn btn-ghost btn-sm" title="Inicio SIN-B">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
            <span>Inicio</span>
          </router-link>
          <router-link to="/sinb/perfil" class="user-chip" title="Mi Perfil">
            <div class="user-avatar">{{ auth.userInitials }}</div>
            <div class="user-info">
              <span class="user-name">{{ auth.nombre }}</span>
              <span class="user-role">{{ auth.rol || 'Operador' }}</span>
            </div>
          </router-link>
          <button class="btn btn-ghost btn-sm" @click="handleLogout" title="Cerrar sesion">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            <span>Salir</span>
          </button>
        </div>
      </header>

      <main class="content">
        <router-view v-slot="{ Component, route: r }">
          <transition name="fade">
            <component :is="Component" :key="r.fullPath" />
          </transition>
        </router-view>
      </main>
    </div>

    <div class="mobile-overlay" v-if="mobileOpen" @click="mobileOpen = false"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSinbAuthStore } from '../../stores/auth'
import { seccionesVisibles, puedeEscribir, type SeccionSinb } from '../../utils/roles'
import '../../styles/sinb.css'

const auth = useSinbAuthStore()
const route = useRoute()
const router = useRouter()

const sidebarCollapsed = ref(false)
const mobileOpen = ref(false)
const openSections = ref<Record<string, boolean>>({
  Pronóstico: true,
  'Red de observadores': true,
  'Catálogos bioculturales': true,
  'Indicadores naturales': true,
  'Configuración': true
})

function toggleSection(title: string) {
  if (sidebarCollapsed.value) return
  openSections.value[title] = !openSections.value[title]
}

const showBack = computed(() => !ROOT_ROUTES.has(route.path))

function goBack() {
  router.back()
}

/** Rutas raíz de cada sección (sin botón "Volver"). */
const ROOT_ROUTES = new Set([
  '/sinb/registrar',
  '/sinb/pronostico',
  '/sinb/pronostico/estacionales',
  '/sinb/pronostico/temporales',
  '/sinb/pronostico/avisos',
  '/sinb/pronostico/digitales',
  '/sinb/validacion/observadores',
  '/sinb/catalogos',
  '/sinb/catalogos/otros',
  '/sinb/bioindicadores/indicadores',
  '/sinb/bioindicadores/galeria',
  '/sinb/perfil'
])

type Crumb = { label: string; to?: string }

const pageCrumbs = computed<Crumb[]>(() => {
  const p = route.path
  if (p.match(/^\/sinb\/pronostico\/estacionales\/[^/]+$/)) return [{ label: 'Pronóstico de largo plazo', to: '/sinb/pronostico/estacionales' }]
  if (p.match(/^\/sinb\/pronostico\/temporales\/[^/]+$/)) return [{ label: 'Pronóstico de corto plazo', to: '/sinb/pronostico/temporales' }]
  if (p.match(/^\/sinb\/pronostico\/avisos\/[^/]+$/)) return [{ label: 'Avisos', to: '/sinb/pronostico/avisos' }]
      if (p.match(/^\/sinb\/bioindicadores\/indicador\/[^/]+$/)) return [{ label: 'Indicadores', to: '/sinb/bioindicadores/indicadores' }]
  return []
})

const PAGE_TITLES: [RegExp, string][] = [
  [/^\/sinb\/registrar/, '¿Qué reportar?'],
  [/^\/sinb\/pronostico\/estacionales\/[^/]+/, 'Detalle pronóstico estacional'],
  [/^\/sinb\/pronostico\/estacionales/, 'Pronóstico de largo plazo'],
  [/^\/sinb\/pronostico\/temporales\/[^/]+/, 'Detalle pronóstico de corto plazo'],
  [/^\/sinb\/pronostico\/temporales/, 'Pronóstico de corto plazo'],
  [/^\/sinb\/pronostico\/avisos\/[^/]+/, 'Detalle de aviso'],
  [/^\/sinb\/pronostico\/avisos/, 'Avisos (hasta 3 días)'],
  [/^\/sinb\/pronostico\/digitales/, 'Pronósticos digitales'],
  [/^\/sinb\/pronostico/, 'Resumen de pronóstico'],
  [/^\/sinb\/validacion\/observadores/, 'Índice de observadores'],
  [/^\/sinb\/catalogos\/otros/, 'Otros catálogos'],
  [/^\/sinb\/catalogos/, 'Catálogos'],
  [/^\/sinb\/bioindicadores\/indicadores/, 'Indicadores naturales'],
  [/^\/sinb\/bioindicadores\/indicador\//, 'Ficha de indicador natural'],
  [/^\/sinb\/bioindicadores\/galeria/, 'Galería de bioindicadores'],
  [/^\/sinb\/perfil/, 'Mi perfil']
]

const pageTitle = computed(() => {
  const hit = PAGE_TITLES.find(([re]) => re.test(route.path))
  return hit ? hit[1] : 'SIN-B'
})

const mobileTitle = computed(() => pageTitle.value)

interface MenuItem {
  to: string
  label: string
  icon: string
  visible?: boolean
  match?: string[]
}

const ico = (d: string) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`

const menuSections = computed(() => {
  const vis = new Set<SeccionSinb>(seccionesVisibles(auth.idRol))
  const escribir = puedeEscribir(auth.idRol)
  const ok = (s: SeccionSinb) => vis.has(s)

  const sections: { title: string; visible: boolean; items: MenuItem[] }[] = [
    {
      title: 'Pronóstico',
      visible: ok('pronostico'),
      items: [
        { to: '/sinb/registrar', label: 'Registrar', visible: escribir, icon: ico('<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>') },
        { to: '/sinb/pronostico/avisos', match: ['/sinb/pronostico/avisos'], label: 'Avisos (hasta 3 días)', icon: ico('<path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>') },
        { to: '/sinb/pronostico/temporales', match: ['/sinb/pronostico/temporales'], label: 'Pron. Corto plazo', icon: ico('<path d="M13 2L3 14h9l-1 8 10-12h-9l-1-8z"/>') },
        { to: '/sinb/pronostico/estacionales', match: ['/sinb/pronostico/estacionales'], label: 'Pron. Largo plazo', icon: ico('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>') },
        { to: '/sinb/pronostico/digitales', label: 'Pron. Digital', icon: ico('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>') }
      ]
    },
    {
      title: 'Red de observadores',
      visible: ok('validacion'),
      items: [
        { to: '/sinb/validacion/observadores', label: 'Índice observadores', icon: ico('<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>') }
      ]
    },
    {
      title: 'Indicadores naturales',
      visible: ok('bioindicadores'),
      items: [
        { to: '/sinb/bioindicadores/indicadores', label: 'Indicador natural', icon: ico('<path d="M11 20A7 7 0 019.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6"/>') },
        { to: '/sinb/bioindicadores/galeria', label: 'Galería', icon: ico('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>') }
      ]
    },
    {
      title: 'Configuración',
      visible: ok('configuracion'),
      items: [
        // Catálogos en dos entradas del menú (la cabecera ya no lleva botones
        // de enlace: pétición del usuario).
        { to: '/sinb/catalogos', label: 'Catálogos', visible: ok('catalogos'), icon: ico('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>') },
        { to: '/sinb/catalogos/otros', label: 'Otros catálogos', visible: ok('catalogos'), icon: ico('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>') },
        { to: '/sinb/perfil', label: 'Mi perfil', icon: ico('<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>') }
      ]
    }
  ]
  return sections
})

function isActive(item: { to: string; match?: string[] }) {
  const bases = item.match?.length ? item.match : [item.to.split('?')[0]]
  return bases.some((base) => route.path === base || route.path.startsWith(`${base}/`))
}

function handleLogout() {
  auth.logout()
  router.replace('/')
}

watch(() => route.path, () => {
  mobileOpen.value = false
})

onMounted(() => {
  auth.asegurarCargado()
  if (!auth.isAuthenticated) {
    router.replace('/sinb/login')
    return
  }
  auth.cargarPermisos().catch(() => {})
})
</script>

<style scoped>
/* Shell: MISMO CSS que AppLayout.vue (copiado para que el módulo sea independiente);
   la identidad verde la aplica sinb.css bajo `.sinb-app`. */

.app-layout {
  display: flex;
  height: 100vh;
  height: 100dvh;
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

.sidebar.collapsed { width: 72px; }
.sidebar.collapsed .sidebar-header { padding: 16px 8px; justify-content: center; }
.sidebar.collapsed .logo-area { display: none; }
.sidebar.collapsed .sidebar-nav { padding: 8px 4px; align-items: center; }
.sidebar.collapsed .nav-section { width: 100%; }
.sidebar.collapsed .section-title { display: none; }
.sidebar.collapsed .section-chevron { display: none; }
.sidebar.collapsed .nav-section-items { padding-left: 0; align-items: center; }
.sidebar.collapsed .nav-item { justify-content: center; padding: 10px 0; width: 48px; height: 48px; }
.sidebar.collapsed .nav-icon { width: 22px; height: 22px; }

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 16px;
  border-bottom: 1px solid var(--gray-100);
}

.logo-area { display: flex; align-items: center; gap: 12px; }

.logo-text {
  font-size: 16px;
  font-weight: 800;
  color: var(--sinb-accent);
  letter-spacing: -0.03em;
}

.sidebar-nav {
  flex: 1;
  padding: 8px 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
}

.nav-section { display: flex; flex-direction: column; }
.section-chevron { transition: transform 0.2s ease; }
.section-chevron.open { transform: rotate(180deg); }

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

.nav-item:hover { background: var(--gray-50); color: var(--gray-700); }
.nav-item.active { background: var(--sinb-50); color: var(--sinb-accent); font-weight: 700; }
.nav-item.active .nav-icon { color: var(--sinb-accent); }

.nav-icon {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
}

.nav-label { white-space: nowrap; }

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--sinb), var(--sinb-700));
  color: var(--white);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}

.user-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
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

.content-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 32px;
  background: var(--white);
  border-bottom: 1px solid var(--gray-100);
  flex-shrink: 0;
}

.content-header-left { display: flex; align-items: center; gap: 8px; min-width: 0; }

.btn-back {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--gray-200);
  background: var(--white);
  color: var(--gray-600);
  cursor: pointer;
  transition: var(--transition);
  flex-shrink: 0;
}
.btn-back span { font-size: 13px; font-weight: 600; }
.btn-back:hover { background: var(--gray-50); color: var(--sinb-accent); border-color: var(--sinb-200); }

.content-header-title {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.content-header-crumb {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--gray-400);
  white-space: nowrap;
  overflow: hidden;
}
.content-header-title > .crumb-sep { color: var(--gray-300); flex-shrink: 0; }
.content-header-crumb .crumb-sep { color: var(--gray-300); flex-shrink: 0; }
.content-header-crumb .crumb-item { overflow: hidden; text-overflow: ellipsis; }
.content-header-crumb .crumb-item:last-child { font-weight: 700; color: var(--gray-900); }
.content-header-crumb .crumb-link,
.content-header-crumb .crumb-link:visited,
.content-header-crumb .crumb-link:hover {
  color: inherit;
  font: inherit;
  text-decoration: none;
  cursor: pointer;
}

.content-header-name {
  font-size: 18px;
  font-weight: 700;
  color: var(--gray-900);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.content-header-actions { display: flex; align-items: center; gap: 8px; }

.btn-back-mobile {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--gray-200);
  background: var(--white);
  color: var(--gray-600);
  cursor: pointer;
  transition: var(--transition);
}
.btn-back-mobile span { font-size: 13px; font-weight: 600; }
.btn-back-mobile:hover { background: var(--gray-50); color: var(--sinb-accent); }

.back-fade-enter-active,
.back-fade-leave-active { transition: opacity 0.15s ease, transform 0.15s ease; }
.back-fade-enter-from { opacity: 0; transform: translateX(-6px); }
.back-fade-leave-to { opacity: 0; transform: translateX(-6px); }

.user-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border-radius: var(--radius);
  text-decoration: none;
  transition: background 0.2s ease;
}
.user-chip:hover { background: var(--gray-50); }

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
  overscroll-behavior: contain;
  padding: 32px;
  background: var(--sinb-bg);
}

@media print {
  .app-layout { height: auto; overflow: visible; }
  .main-area, .content { overflow: visible; }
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
    height: 100dvh;
    height: 100vh;
    width: 260px;
    transition: left 0.3s ease;
  }
  .sidebar.mobile-open {
    left: 0;
    box-shadow: var(--shadow-xl);
  }
  .content { padding: 16px; }
}

@media (min-width: 1025px) {
  .mobile-only { display: none; }
  .topbar { display: none; }
}

.topbar {
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--white);
  border-bottom: 1px solid var(--gray-100);
}

.topbar-left { display: flex; align-items: center; }

.topbar-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--gray-900);
}

.topbar-actions { display: flex; align-items: center; gap: 8px; }

.connection-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.connection-dot.online {
  background: var(--sinb);
  box-shadow: 0 0 6px rgba(46, 204, 113, 0.4);
}
</style>
