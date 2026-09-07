import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'landing',
      component: () => import('../views/LandingView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/registro',
      name: 'registro',
      component: () => import('../views/RegisterView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/registro-ugr',
      name: 'registro-ugr',
      component: () => import('../views/RegistroUgrView.vue')
    },
    {
      path: '/motor-ia',
      name: 'motor-ia',
      component: () => import('../views/MotorIaView.vue')
    },

    {
      path: '',
      component: () => import('../components/layout/AppLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: '/reportes'
        },
        {
          path: 'reportes',
          name: 'reportes',
          component: () => import('../views/ReportesHistorialView.vue')
        },
        {
          path: 'reportes/nuevo',
          name: 'reporte-nuevo',
          component: () => import('../views/ReporteFormView.vue')
        },
        {
          path: 'reportes/preview',
          name: 'reporte-preview',
          component: () => import('../views/ReportePreviewView.vue'),
          props: true
        },
        {
          path: 'reportes/:id',
          name: 'reporte-detalle',
          component: () => import('../views/ReporteDetailView.vue'),
          props: true
        },
        {
          path: 'perfil',
          name: 'perfil',
          component: () => import('../views/PerfilView.vue')
        },
        {
          path: 'mapa',
          name: 'mapa',
          component: () => import('../views/MapaView.vue')
        },
        {
          path: 'edan/indicadores',
          name: 'edan-indicadores',
          component: () => import('../views/DashboardEdanView.vue')
        },
        {
          path: 'edan/indicadores/galeria',
          name: 'edan-galeria',
          component: () => import('../views/EdanGaleriaView.vue')
        },
        {
          path: 'edan/consolidar',
          redirect: '/edan'
        },
        {
          path: 'edan/consolidado',
          name: 'edan-consolidado',
          component: () => import('../views/EdanConsolidadoView.vue')
        },
        {
          path: 'edan/consolidado/preview',
          name: 'edan-consolidado-preview',
          component: () => import('../views/EdanConsolidadoPreviewView.vue')
        },
        {
          path: 'edan/consolidado/:id',
          name: 'edan-consolidado-detalle',
          component: () => import('../views/EdanConsolidadoDetailView.vue'),
          props: true
        },
        {
          path: 'edan/localidades',
          name: 'firma-digital',
          component: () => import('../views/FirmaDigitalView.vue')
        },
        {
          path: 'edan',
          name: 'edan',
          component: () => import('../views/EdanHistorialView.vue')
        },
        {
          path: 'edan/nuevo',
          name: 'edan-nuevo',
          component: () => import('../views/EdanFormView.vue')
        },
        {
          path: 'edan/:id',
          name: 'edan-detalle',
          component: () => import('../views/EdanDetailView.vue'),
          props: true
        },
        {
          path: 'edan/preview',
          name: 'edan-preview',
          component: () => import('../views/EdanPreviewView.vue')
        },
        {
          path: 'rida',
          name: 'rida',
          component: () => import('../views/RidaPlaceholderView.vue')
        },
        {
          path: 'rida/nuevo',
          name: 'rida-nuevo',
          component: () => import('../views/RidaPlaceholderView.vue')
        },
        {
          path: 'admin/usuarios',
          name: 'admin-usuarios',
          component: () => import('../views/UsuariosAdminView.vue'),
          meta: { requiresAdmin: true }
        }
      ]
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
})

router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    next({ name: 'login' })
  } else if (to.meta.requiresAdmin && !(auth.idRol === 1 || auth.idRol === 2 || auth.idRol === 6)) {
    next({ name: 'reportes' })
  } else if (to.meta.requiresGuest && auth.isAuthenticated) {
    next({ name: 'reportes' })
  } else {
    next()
  }
})

router.onError((error, to) => {
  console.error('[Router Error]', error.message, 'Route:', to.path)
  if (error.message.includes('Failed to fetch dynamically imported module') ||
      error.message.includes('Importing a module script failed') ||
      error.message.includes('TypeError: Failed to fetch')) {
    console.warn('[Auto-reload] Recovering from chunk load error...')
    window.location.reload()
  }
})

export default router
