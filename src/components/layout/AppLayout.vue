<template>
  <div class="app-layout">
    <Transition name="toast-fade">
      <div v-if="welcomeMsg" class="welcome-toast">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <span class="welcome-toast-text">{{ welcomeMsg }}</span>
        <button type="button" class="welcome-toast-close" @click="dismissWelcome">âœ•</button>
      </div>
    </Transition>
    <aside class="sidebar" :class="{ collapsed: sidebarCollapsed, 'mobile-open': mobileOpen }">
      <div class="sidebar-header">
        <div class="logo-area">
          <span class="logo-text">SINAGER-SAT</span>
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
          <div v-if="section.visible" class="nav-section" :style="{ '--group-color': section.color || '#64748B' }">
            <button
              class="btn-sidebar"
              @click="toggleSection(section.title)"
              :class="{ expanded: openSections[section.title] }"
            >
              <span class="section-title">
                <span class="section-title-text">{{ section.title }}</span>
              </span>
              <svg v-if="!sidebarCollapsed" class="section-chevron" :class="{ open: openSections[section.title] }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>
            <div v-show="openSections[section.title] || sidebarCollapsed" class="nav-section-items">
              <router-link
                v-for="item in section.items.filter(i => i.visible !== false)"
                :key="item.to"
                :to="item.disabled ? '' : item.to"
                class="nav-item"
                 :class="{
                   active: isActive(item),
                   'nav-item-disabled': item.disabled
                 }"
                :title="item.disabled ? item.disabledReason : item.label"
                @click="mobileOpen = false; if (item.disabled) $event.preventDefault()"
              >
                <span class="nav-icon" v-html="item.icon"></span>
                <span class="nav-label" v-if="!sidebarCollapsed">{{ item.label }}</span>
                <span
                  v-if="!sidebarCollapsed && item.to === rutaBandeja(auth.idRol) && bandejaConteo > 0"
                  class="nav-badge is-new"
                  :title="`${bandejaConteo} novedad(es) en tu bandeja`"
                >{{ bandejaConteo }}</span>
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
            <button v-if="showBack" class="btn-topbar" @click="goBack" aria-label="Volver">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="19" y1="12" x2="5" y2="12"/>
                <polyline points="12 19 5 12 12 5"/>
              </svg>
            </button>
          </Transition>
          <button v-if="!showBack" class="btn-topbar" @click="mobileOpen = !mobileOpen" aria-label="Abrir menú">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="topbar-title">{{ mobileTitle }}</div>
        <div class="topbar-actions">
          <router-link to="/" class="btn-topbar" title="Página principal" aria-label="Página principal">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          </router-link>
          <button class="btn-topbar btn-topbar--danger" @click="handleLogout" title="Cerrar sesión" aria-label="Cerrar sesión">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
          <button
            class="topbar-avatar-chip"
            @click.stop="profileMenuOpen = !profileMenuOpen"
            :title="auth.nombre || 'Mi cuenta'"
            aria-label="Menú de cuenta"
          >
            <span class="topbar-avatar">{{ userInitials }}</span>
            <span class="avatar-dot online"></span>
          </button>
          <Transition name="menu-fade">
            <div v-if="profileMenuOpen" class="profile-menu" @click.stop>
              <button class="profile-menu-item" @click="handleSync" :disabled="reportes.isSyncing">
                <svg class="sync-icon" :class="{ spinning: reportes.isSyncing }" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <polyline points="23 4 23 10 17 10"/>
                  <polyline points="1 20 1 14 7 14"/>
                  <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
                </svg>
                <span>{{ reportes.isSyncing ? 'Sincronizandoâ€¦' : 'Sincronizar' }}</span>
              </button>
              <router-link to="/sinagersat/perfil" class="profile-menu-item" @click="profileMenuOpen = false">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
                <span>Mi perfil</span>
              </router-link>
            </div>
          </Transition>
        </div>
      </header>

      <div class="menu-overlay" v-if="profileMenuOpen" @click="profileMenuOpen = false"></div>

      <Transition name="toast-fade">
        <div v-if="syncFeedback" class="sync-toast" :class="`sync-toast--${syncFeedback.type}`" role="status">
          <svg v-if="syncFeedback.type === 'success'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{{ syncFeedback.message }}</span>
        </div>
      </Transition>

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
                <span v-if="i > 0" class="crumb-sep">â€º</span>
                <router-link v-if="c.to" :to="c.to" class="crumb-item crumb-link">{{ c.label }}</router-link>
                <span v-else class="crumb-item">{{ c.label }}</span>
              </template>
            </span>
            <span v-if="pageTitle" class="content-header-name">{{ pageTitle }}</span>
          </div>
        </div>
        <div class="content-header-actions">
          <router-link to="/" class="btn btn-ghost btn-sm" title="Volver a la página principal">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
            <span>Inicio</span>
          </router-link>
          <router-link to="/sinagersat/perfil" class="user-chip" title="Mi Perfil">
            <div class="user-avatar">{{ userInitials }}</div>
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
        <router-view v-slot="{ Component, route }">
          <transition name="fade">
            <component :is="Component" :key="route.fullPath" />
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
import { useAuthStore } from '../../stores/auth'
import { useReportesStore } from '../../stores/reportes'
import { useEdanStore } from '../../stores/edan'
import { useCatalogosStore } from '../../stores/catalogos'
import { useRidaStore } from '../../stores/rida'
import { PREFIJO_BANDEJA, perfilBandeja, rutaBandeja } from '../../utils/bandejasRida'
import { puedeAccederRida } from '../../utils/roles'
import { useBandejaConteo } from '../../composables/useBandejaConteo'

const auth = useAuthStore()
const { conteo: bandejaConteo, actualizar: actualizarConteoBandeja } = useBandejaConteo(() => auth.idRol)

watch(() => auth.idRol, (nuevo) => {
  if (nuevo) void actualizarConteoBandeja()
}, { immediate: true })
const reportes = useReportesStore()
const edan = useEdanStore()
const rida = useRidaStore()
const catalogos = useCatalogosStore()
const route = useRoute()
const router = useRouter()

const sidebarCollapsed = ref(false)
const mobileOpen = ref(false)
const profileMenuOpen = ref(false)
const syncFeedback = ref<{ type: 'success' | 'error'; message: string } | null>(null)
const welcomeMsg = ref<string | null>(null)
let welcomeTimer: ReturnType<typeof setTimeout> | null = null
const openSections = ref<Record<string, boolean>>({
  'EDAN Localidad': true,
  'EDAN Municipal': true,
  RIDA: true,
  OND: true,
  'Plataforma de aprendizaje': true,
  'Configuración': true
})

function toggleSection(title: string) {
  if (sidebarCollapsed.value) return
  openSections.value[title] = !openSections.value[title]
}

const isAdmin = computed(() => auth.idRol === 1 || auth.idRol === 2 || auth.idRol === 3 || auth.idRol === 4 || auth.idRol === 9 || auth.idRol === 18)

const showBack = computed(() => !ROOT_ROUTES.has(route.path))

function goBack() {
  router.back()
}

const ROOT_ROUTES = new Set([
  '/sinagersat/edanlocal/nuevo',
  '/sinagersat/edanlocal/historial',
  '/sinagersat/edanlocal/mapa',
  '/sinagersat/edanlocal/graficos',
  '/sinagersat/edanlocal/galeria',
  '/sinagersat/edanmunicipal/consolidar',
  '/sinagersat/edanmunicipal/consolidado',
  '/sinagersat/edanmunicipal/firma',
  '/sinagersat/ond/importar',
  '/sinagersat/edanmunicipal/documentos',
  '/sinagersat/rida/eventos',
  '/sinagersat/rida/personas',
  '/sinagersat/motor-ia/biblioteca',
  '/sinagersat/motor-ia/tipos',
  '/sinagersat/motor-ia/llm',
  '/sinagersat/motor-ia/proveedores',
  '/sinagersat/motor-ia/uso',
  '/sinagersat/ajustes/usuarios',
  '/sinagersat/ajustes/catalogos',
  '/sinagersat/censo',
  '/sinagersat/almacenes',
  '/sinagersat/ayuda-humanitaria',
  '/sinagersat/ayuda-humanitaria/kits',
  '/sinagersat/umee',
  '/sinagersat/rehabilitacion',
  '/sinagersat/reportes',
  '/sinagersat/solicitudes',
  '/sinagersat/perfil'
])

/** Ruta jerárquica en el header para rutas de 2º y 3º nivel (RIDA). Los niveles con `to` son navegables. */
type Crumb = { label: string; to?: string }

const pageCrumbs = computed<Crumb[]>(() => {
  const path = route.path
  /* El flujo de una solicitud de ayuda humanitaria vive dentro de
     `/rida/evento/:id/ayuda-humanitaria`: las migas deben partir de la
     solicitud, no de RIDA habilitados. */
  if (route.name === 'rida-evento-ayuda-humanitaria') {
    const q = route.query.solicitud
    const idSolicitud = Array.isArray(q) ? q[0] : q
    return [
      { label: 'Ayuda humanitaria', to: '/sinagersat/ayuda-humanitaria' },
      { label: idSolicitud ? `Solicitud #${idSolicitud}` : `RIDA #${route.params.id}` }
    ]
  }
  const inicio: Crumb = { label: 'RIDA', to: '/sinagersat/rida' }
  if (path.match(/\/sinagersat\/rida\/formulario\//)) {
    const f = rida.formularioActivo
    const crumbs: Crumb[] = [inicio]
    if (f?.idEventoRida) crumbs.push({ label: `RIDA #${f.idEventoRida}`, to: `/sinagersat/rida/evento/${f.idEventoRida}` })
    crumbs.push({ label: f?.localidadNombre || `Formulario #${route.params.id}` })
    return crumbs
  }
  if (path.match(/\/sinagersat\/rida\/evento\//)) {
    return [inicio, { label: `RIDA #${route.params.id}` }]
  }
  if (path.endsWith('/sinagersat/almacenes/reportes')) {
    return [{ label: 'Almacenes', to: '/sinagersat/almacenes' }, { label: 'Reportes' }]
  }
  if (path.match(/\/sinagersat\/almacenes\/[^/]+$/)) {
    return [{ label: 'Almacenes', to: '/sinagersat/almacenes' }, { label: `Almacén #${route.params.idAlmacen}` }]
  }
  if (route.name === 'umee-expediente' || path.match(/\/sinagersat\/umee\/expediente\//)) {
    return [
      { label: 'Respuesta inmediata', to: '/sinagersat/umee' },
      { label: `Solicitud #${route.params.id}` }
    ]
  }
  if (route.name === 'rehabilitacion-detalle' || path.match(/\/sinagersat\/rehabilitacion\/[^/]+$/)) {
    return [
      { label: 'Rehabilitaci\u00f3n e insumos', to: '/sinagersat/rehabilitacion' },
      { label: `Solicitud #${route.params.id}` }
    ]
  }
  return []
})

/** Título para el topbar móvil: si la vista no define título, usa el último nivel de la miga. */
const mobileTitle = computed(() => {
  if (pageTitle.value) return pageTitle.value
  const lastCrumb = pageCrumbs.value[pageCrumbs.value.length - 1]
  return lastCrumb?.label || 'SINAGER-SAT'
})

const pageTitle = computed(() => {
  const path = route.path
  if (path.includes('/edanlocal/nuevo')) return 'Nuevo registro EDAN'
  if (path.includes('/edanlocal/preview')) return 'Vista previa Reporte'
  if (path.endsWith('/edanlocal/historial')) return 'EDAN Local'
  if (path.endsWith('/edanlocal/mapa')) return 'Mapa'
  if (path.endsWith('/edanlocal/graficos')) return 'Reportes EDAN local'
  if (path.endsWith('/edanlocal/galeria')) return 'Galería'
  if (path.match(/\/sinagersat\/edanlocal\/[^/]+$/)) return 'Detalle Reporte'
  if (path.includes('/edanmunicipal/consolidado/preview')) return 'Vista previa consolidado'
  if (path.match(/\/sinagersat\/edanmunicipal\/consolidado\/[^/]+$/)) return 'Detalle consolidado'
  if (path.endsWith('/edanmunicipal/consolidado')) return 'EDAN municipal'
  if (path.endsWith('/edanmunicipal/consolidar')) return 'Consolidar EDAN'
  if (path.endsWith('/edanmunicipal/nuevo')) return 'Nuevo EDAN'
  if (path.includes('/edanmunicipal/preview')) return 'Vista previa EDAN'
  if (path.endsWith('/edanmunicipal/firma')) return 'Validar firma digital'
  if (path.endsWith('/ond/importar')) return 'Importar OND'
  if (path.endsWith('/edanmunicipal/documentos')) return 'Documentos'
  if (path.match(/\/sinagersat\/edanmunicipal\/[^/]+$/)) return 'Detalle EDAN'
  if (path.match(/\/sinagersat\/rida\/formulario\//)) return ''
  if (path.match(/\/sinagersat\/rida\/evento\//)) return ''
  if (path.match(/\/sinagersat\/umee\/expediente\//)) return ''
  if (path.match(/\/sinagersat\/rehabilitacion\/[^/]+$/)) return ''
  if (path.endsWith('/sinagersat/almacenes/reportes')) return ''
  if (path.match(/\/sinagersat\/almacenes\/[^/]+$/)) return ''
  if (path === '/sinagersat/ayuda-humanitaria') return 'Ayuda humanitaria'
  if (path === '/sinagersat/ayuda-humanitaria/kits') return 'Kits de ayuda'
  if (path === '/sinagersat/umee') return 'Respuesta inmediata'
  if (path === '/sinagersat/rehabilitacion') return 'Rehabilitación e insumos'
  if (path === '/sinagersat/almacenes') return 'Almacenes municipales'
  if (path.endsWith('/rida/personas')) return 'Buscar Personas RIDA'
  if (path.endsWith('/rida/eventos') || path.endsWith('/rida/historial')) return 'RIDA'
  if (path.endsWith('/motor-ia/biblioteca')) return 'Biblioteca'
  if (path.endsWith('/motor-ia/tipos')) return 'Tipos de norma'
  if (path.endsWith('/motor-ia/llm')) return 'Modo IA'
  if (path.endsWith('/motor-ia/proveedores')) return 'Proveedores de IA'
  if (path.endsWith('/motor-ia/uso')) return 'Métricas de uso'
  if (path.endsWith('/ajustes/usuarios')) return 'Administración de Usuarios'
  if (path.endsWith('/ajustes/catalogos')) return 'Catálogos del sistema'
  if (path.endsWith('/censo')) return 'Datos Censo 2024'
  if (path.endsWith('/perfil')) return 'Mi Perfil'
  if (path.endsWith('/reportes')) return 'Historial de reportes'
  if (path.match(/\/sinagersat\/reporte\/nuevo/)) return 'Nuevo reporte'
  if (path.match(/\/sinagersat\/reporte\/preview/)) return 'Vista previa reporte'
  if (path.match(/\/sinagersat\/reporte\/[^/]+$/)) return 'Detalle reporte'
  if (path.match(/\/sinagersat\/solicitudes\/consolidado/)) return 'Consolidado de solicitudes'
  if (path.endsWith('/solicitudes')) return 'Solicitudes'
  if (path.match(/\/sinagersat\/solicitud\//)) return 'Detalle de solicitud'
  if (path.match(/\/sinagersat\/proceso\//)) return 'Detalle de proceso'
  if (path.match(/\/sinagersat\/rida\/bandeja/)) return 'Bandeja de tareas'
  if (path === '/sinagersat' || path === '/sinagersat/') return 'Inicio'
  return ''
})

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

interface MenuItem {
  to: string
  label: string
  icon: string
  visible?: boolean
  disabled?: boolean
  disabledReason?: string
  /** Prefijos extra para mantener el item marcado en sus vistas hijas. */
  match?: string[]
}

const menuSections = computed(() => {
  const rol = auth.idRol
  // v2.92: rol 7 (técnico) también crea/edita localidades EDAN; se incluye en acceso al módulo.
  const canRea = rol === 1 || rol === 2 || rol === 3 || rol === 4 || rol === 6 || rol === 7 || rol === 9 || rol === 18
  const canEdan = true
  const canRida = rol === 1 || rol === 2 || rol === 6 || rol === 8 || rol === 9 || rol === 18
  // Solicitudes de ayuda: el rol 2 entra como supervisor de solo lectura y el
  // 5 (DGR Gobernación) visará su nivel en la cadena de aprobación.
  const canSolicitudes = rol === 1 || rol === 2 || rol === 3 || rol === 5 || rol === 6 || rol === 8 || rol === 9 || rol === 18
  // El bloque RIDA (eventos + modalidades + motores) es visible solo para roles participantes. Rol 7 queda fuera.
  const canBloqueRida = puedeAccederRida(rol)

  const sections: { title: string; visible: boolean; color: string; items: MenuItem[] }[] = [
    {
      title: 'EDAN Localidad',
      visible: canRea,
      color: '#0F766E',
      items: [
        {
          to: '/sinagersat/edanlocal/nuevo',
          label: 'Registrar',
          // Todos pueden ver/practicar; guardar borrador/enviar solo roles 1,6,7 (funcionales).
          visible: true,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>'
        },
        {
          to: '/sinagersat/edanlocal/historial',
          label: 'EDAN Local',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>'
        },
        {
          to: '/sinagersat/edanlocal/mapa',
          label: 'Mapa',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>'
        },
        {
          to: '/sinagersat/edanlocal/graficos',
          label: 'Reportes EDAN local',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="20" x2="6" y2="14"/><line x1="12" y1="20" x2="12" y2="6"/><line x1="18" y1="20" x2="18" y2="10"/><path d="M4 20h16"/></svg>'
        },
        {
          to: '/sinagersat/edanlocal/galeria',
          label: 'Galería',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>'
        }
      ]
    },
    {
      title: 'EDAN Municipal',
      visible: canEdan,
      color: '#2563EB',
      items: [
        {
          to: '/sinagersat/edanmunicipal/consolidar',
          label: 'Revisar y consolidar',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>'
        },
        {
          to: '/sinagersat/edanmunicipal/consolidado',
          label: 'EDAN municipal',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></svg>'
        },
        {
          to: '/sinagersat/edanmunicipal/documentos',
          label: 'Documentos',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="M9 15l3 3 3-3"/></svg>'
        },
        ...(rol !== 7 ? [{
          to: '/sinagersat/edanmunicipal/firma',
          label: 'Validar firma digital',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>'
        }] : [])
      ]
    },
    {
      title: 'OND',
      visible: rol === 1 || rol === 2,
      color: '#D97706',
      items: [
        {
          to: '/sinagersat/ond/importar',
          label: 'Importar OND',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/><path d="m8 10 4 4 4-4"/></svg>'
        }
      ]
    },
    {
      title: 'RIDA',
      visible: canBloqueRida,
      color: '#C81E45',
      items: [
        {
          /* Bandeja de trabajo del rol: cada rol ve sólo lo que le toca hacer. */
          to: rutaBandeja(rol),
          match: [PREFIJO_BANDEJA],
          label: 'Bandeja de tareas',
          visible: perfilBandeja(rol) != null,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>'
        },
        {
          to: '/sinagersat/rida/eventos',
          match: ['/sinagersat/rida/eventos', '/sinagersat/rida/evento', '/sinagersat/rida/formulario'],
          label: 'RIDA',
          visible: canRida,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
        },
        {
          /* Work Queue VIDECI: listado maestro de expedientes de ayuda humanitaria. */
          to: '/sinagersat/ayuda-humanitaria',
          match: ['/sinagersat/ayuda-humanitaria'],
          label: 'Ayuda humanitaria',
          visible: canSolicitudes,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/></svg>'
        },
        {
          to: '/sinagersat/umee',
          match: ['/sinagersat/umee'],
          label: 'Respuesta inmediata',
          visible: canSolicitudes,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>'
        },
        {
          to: '/sinagersat/rehabilitacion',
          match: ['/sinagersat/rehabilitacion'],
          label: 'Rehabilitación e insumos',
          visible: canSolicitudes,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>'
        },
        {
          to: '/sinagersat/almacenes',
          match: ['/sinagersat/almacenes'],
          label: 'Almacenes',
          visible: rol === 1 || rol === 2 || rol === 6,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1-5h16l1 5"/><path d="M3 9v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9"/><path d="M9 22V12h6v10"/><path d="M3 9h18"/></svg>'
        },
        {
          to: '/sinagersat/ayuda-humanitaria/kits',
          match: ['/sinagersat/ayuda-humanitaria/kits'],
          label: 'Kits de ayuda',
          visible: rol === 1 || rol === 2 || rol === 6,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 9.4 7.55 4.24"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" y1="22" x2="12" y2="12"/></svg>'
        },
        {
          to: '/sinagersat/rida/personas',
          match: ['/sinagersat/rida/personas'],
          label: 'Buscar Personas',
          visible: canRida,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><circle cx="17" cy="17" r="3"/><path d="m21 21-1.9-1.9"/></svg>'
        }
      ]
    },
    {
      title: 'Plataforma de aprendizaje',
      visible: true,
      color: '#7C3AED',
      items: [
        {
          to: '/sinagersat/motor-ia/biblioteca',
          label: 'Biblioteca',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/></svg>'
        },
        {
          to: '/sinagersat/motor-ia/tipos',
          label: 'Tipos de norma',
          visible: rol === 1 || rol === 2 || rol === 18,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/></svg>'
        },
        {
          to: '/sinagersat/motor-ia/llm',
          label: 'Modo IA',
          visible: rol === 1 || rol === 2 || rol === 18,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>'
        },
        {
          to: '/sinagersat/motor-ia/proveedores',
          label: 'Proveedores de IA',
          visible: rol === 1 || rol === 2 || rol === 18,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h2"/><path d="M6 13h12"/><path d="M22 15V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v9"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/></svg>'
        },
        {
          to: '/sinagersat/motor-ia/uso',
          label: 'Métricas de uso',
          visible: rol === 1 || rol === 2 || rol === 18,
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>'
        }
      ]
    },
    {
      title: 'Configuración',
      color: '#64748B',
      visible: true,
      items: [
        {
          to: '/sinagersat/ajustes/usuarios',
          label: 'Usuarios',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>'
        },
        {
          to: '/sinagersat/ajustes/catalogos',
          label: 'Catálogos',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>'
        },
        {
          to: '/sinagersat/censo',
          label: 'Datos Censo 2024',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>'
        },
        {
          to: '/sinagersat/perfil',
          label: 'Mi Perfil',
          icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>'
        }
      ]
    }
  ]
  return sections
})

/**
 * `item.to` puede traer query string, que `route.path` nunca contiene, por eso
 * se compara contra `route.fullPath` en ese caso. `item.match` son prefijos
 * extra para que un item siga marcado al estar en sus vistas hijas
 * (evento -> localidad -> formulario), sin encender dos items a la vez.
 */
function isActive(item: { to: string; match?: string[] }) {
  if (item.to.includes('?')) return route.fullPath === item.to
  /* El detalle de la solicitud de ayuda humanitaria vive dentro de
     `/rida/evento/:id/ayuda-humanitaria`: el sidebar debe señalar la solicitud
     (Ayuda humanitaria), no RIDA habilitados. */
  if (route.name === 'rida-evento-ayuda-humanitaria') {
    if (item.to === '/sinagersat/ayuda-humanitaria') return true
    if (item.to === '/sinagersat/rida/eventos') return false
  }
  if (item.to === '/sinagersat/ayuda-humanitaria' && route.path.startsWith('/sinagersat/ayuda-humanitaria/kits')) return false
  const bases = item.match?.length ? item.match : [item.to.split('?')[0]]
  return bases.some((base) => route.path === base || route.path.startsWith(`${base}/`))
}

function handleLogout() {
  auth.logout()
  router.replace('/')
}

watch(() => route.path, () => {
  mobileOpen.value = false
  profileMenuOpen.value = false
})

/* Al terminar la sincronización se cierra el menú y sale el toast de feedback. */
watch(syncFeedback, (v) => { if (v) profileMenuOpen.value = false })

function dismissWelcome() {
  welcomeMsg.value = null
  if (welcomeTimer) { clearTimeout(welcomeTimer); welcomeTimer = null }
}

onMounted(() => {
  const msg = auth.consumeWelcomeToast()
  if (msg) {
    welcomeMsg.value = msg
    welcomeTimer = setTimeout(dismissWelcome, 6000)
  }
  catalogos.fetchCatalogs()
  reportes.loadReportes()
  edan.loadEvaluaciones()
})
</script>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
}

.welcome-toast {
  position: fixed;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2000;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(520px, calc(100vw - 32px));
  padding: 12px 16px;
  border-radius: 12px;
  background: rgba(6, 78, 59, 0.95);
  color: #ecfdf5;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  font-size: 14px;
  font-weight: 600;
}

.welcome-toast svg { flex-shrink: 0; }

.welcome-toast-text { line-height: 1.35; }

.welcome-toast-close {
  margin-left: auto;
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  padding: 2px 4px;
  font-size: 13px;
  opacity: 0.7;
  line-height: 1;
}

.welcome-toast-close:hover { opacity: 1; }

.toast-fade-enter-active, .toast-fade-leave-active { transition: all 0.3s ease; }
.toast-fade-enter-from, .toast-fade-leave-to { opacity: 0; transform: translate(-50%, -12px); }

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

.sidebar.collapsed .sidebar-nav {
  padding: 8px 4px;
  align-items: center;
}

.sidebar.collapsed .nav-section {
  width: 100%;
}

.sidebar.collapsed .section-title {
  display: none;
}

.sidebar.collapsed .section-chevron {
  display: none;
}

.sidebar.collapsed .nav-section-items {
  padding-left: 0;
  margin-left: 0;
  border-left: none;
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

.logo-text {
  font-size: 16px;
  font-weight: 800;
  color: var(--primary);
  letter-spacing: -0.03em;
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
  margin-left: 10px;
  padding-left: 10px;
  border-left: 2px solid color-mix(in srgb, var(--group-color, #64748B) 18%, transparent);
}

.section-title {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.section-title-text { min-width: 0; }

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
  background: color-mix(in srgb, var(--group-color, #64748B) 6%, white);
  color: var(--gray-800);
}

.nav-item.active {
  background: color-mix(in srgb, var(--group-color, #64748B) 10%, white);
  color: var(--group-color, var(--primary));
}

.nav-item-disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.nav-item-disabled:hover {
  background: transparent;
  color: var(--gray-500);
}

.nav-item.active .nav-icon {
  color: var(--group-color, var(--primary));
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

.nav-badge.is-new {
  background: #dc2626;
  color: #fff;
  box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.45);
  animation: bandejaPulse 1.8s ease-out infinite;
}

@keyframes bandejaPulse {
  0% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.45); }
  70% { box-shadow: 0 0 0 7px rgba(220, 38, 38, 0); }
  100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0); }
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

.content-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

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
.btn-back span {
  font-size: 13px;
  font-weight: 600;
}
.btn-back:hover {
  background: var(--gray-50);
  color: var(--primary);
  border-color: var(--primary-200);
}

.content-header-title {
  display: flex;
  flex-direction: column;
  gap: 2px;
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
.content-header-crumb .crumb-sep { color: var(--gray-300); flex-shrink: 0; }
.content-header-crumb .crumb-item {
  overflow: hidden;
  text-overflow: ellipsis;
}
.content-header-crumb .crumb-item:last-child {
  font-weight: 700;
  color: var(--gray-900);
}
/* La miga solo es clickeable: hereda el color/tipografía original del crumb. */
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

.content-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-topbar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: none;
  background: var(--gray-50);
  color: var(--gray-600);
  cursor: pointer;
  transition: var(--transition);
  flex-shrink: 0;
  text-decoration: none;
}
.btn-topbar:hover {
  background: var(--gray-100);
  color: var(--primary);
}
.btn-topbar--danger {
  color: var(--danger, #dc2626);
}
.btn-topbar--danger:hover {
  background: #fef2f2;
  color: var(--danger, #dc2626);
}

.back-fade-enter-active,
.back-fade-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.back-fade-enter-from {
  opacity: 0;
  transform: translateX(-6px);
}
.back-fade-leave-to {
  opacity: 0;
  transform: translateX(-6px);
}

.user-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border-radius: var(--radius);
  text-decoration: none;
  transition: background 0.2s ease;
}

.user-chip:hover {
  background: var(--gray-50);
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
  overscroll-behavior: contain;
  padding: 32px;
}

@media print {
  .app-layout {
    height: auto;
    overflow: visible;
  }
  .main-area,
  .content {
    overflow: visible;
  }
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
  .content {
    padding: 16px;
  }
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

.topbar-left {
  display: flex;
  align-items: center;
}

.topbar-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--gray-900);
}

.topbar-actions {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
}

.topbar-avatar-chip {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: none;
  background: transparent;
  cursor: pointer;
  padding: 0;
  border-radius: 10px;
  transition: var(--transition);
}
.topbar-avatar-chip:hover { background: var(--gray-50); }

.topbar-avatar {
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
}

.avatar-dot {
  position: absolute;
  right: 1px;
  bottom: 1px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid var(--white);
}
.avatar-dot.online {
  background: var(--success);
}

.profile-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  min-width: 210px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: 12px;
  box-shadow: var(--shadow-lg, 0 10px 25px rgba(0,0,0,0.12));
  padding: 6px;
  z-index: 300;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.profile-menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border: none;
  background: transparent;
  border-radius: 8px;
  color: var(--gray-700);
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition: var(--transition);
}
.profile-menu-item:hover:not(:disabled) {
  background: var(--gray-50);
  color: var(--primary);
}
.profile-menu-item:disabled { opacity: 0.6; cursor: wait; }
.profile-menu-item.danger { color: var(--danger, #dc2626); }
.profile-menu-item.danger:hover { background: #fef2f2; color: var(--danger, #dc2626); }

.menu-overlay {
  position: fixed;
  inset: 0;
  z-index: 250;
}

.menu-fade-enter-active, .menu-fade-leave-active { transition: opacity 0.15s ease, transform 0.15s ease; }
.menu-fade-enter-from, .menu-fade-leave-to { opacity: 0; transform: translateY(-4px); }

.sync-toast {
  position: fixed;
  top: 68px;
  right: 16px;
  z-index: 1500;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100vw - 32px);
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 8px 24px rgba(0,0,0,0.15);
}
.sync-toast--success { background: #ecfdf5; color: #065f46; }
.sync-toast--error { background: #fef2f2; color: #991b1b; }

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
</style>
