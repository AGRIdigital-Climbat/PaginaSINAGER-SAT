import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useSinbAuthStore } from '../sinb/stores/auth'
import { useRepoAuthStore } from '../repositorio_nacional/stores/auth'
import sinbRouteList from '../sinb/router'
import repoRouteList from '../repositorio_nacional/router'
import ondRouteList from '../ond/router'
import { rutaBandeja } from '../utils/bandejasRida'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      /* Página principal: landing con los dos accesos (SINAGER-SAT / SIN-B). */
      path: '/',
      name: 'landing',
      component: () => import('../views/LandingView.vue')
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
    /* ═══════ APLICACIÓN AUTHENTICADA ═══════ */
    /* DEMO (sin autenticacion) — venia de origin/union-completa (5c41df1),
       pero el componente src/views/DemoFlujoAprobacionesView.vue NUNCA fue
       commiteado en ninguna rama (falta en el repo). Desactivada para que
       vue-tsc/vite build no rompan; reactivar cuando aparezca el archivo. */
    // {
    //   path: '/demo/flujo',
    //   name: 'demo-flujo',
    //   component: () => import('../views/DemoFlujoAprobacionesView.vue')
    // },

    {
      path: '/sinagersat',
      component: () => import('../components/layout/AppLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: '/sinagersat/edanlocal/graficos'
        },

        /* ── EDAN Localidad ── */
        {
          path: 'edanlocal',
          name: 'edanlocal',
          redirect: '/sinagersat/edanlocal/graficos'
        },
        {
          path: 'edanlocal/nuevo',
          name: 'edanlocal-nuevo',
          component: () => import('../views/ReporteFormView.vue'),
          meta: { excluirRoles: [2, 3, 4, 9] }
        },
        {
          path: 'edanlocal/historial',
          name: 'edanlocal-historial',
          component: () => import('../views/ReportesHistorialView.vue')
        },
        {
          path: 'edanlocal/mapa',
          name: 'edanlocal-mapa',
          component: () => import('../views/MapaView.vue')
        },
        {
          path: 'edanlocal/graficos',
          name: 'edanlocal-graficos',
          component: () => import('../views/DashboardEdanView.vue')
        },
        {
          path: 'edanlocal/galeria',
          name: 'edanlocal-galeria',
          component: () => import('../views/EdanGaleriaView.vue')
        },
        {
          path: 'edanlocal/preview',
          name: 'edanlocal-preview',
          component: () => import('../views/ReportePreviewView.vue'),
          props: true
        },
        {
          path: 'edanlocal/:id',
          name: 'edanlocal-detalle',
          component: () => import('../views/ReporteDetailView.vue'),
          props: true
        },

        /* ── EDAN Municipal ── */
        {
          path: 'edanmunicipal',
          name: 'edanmunicipal',
          redirect: '/sinagersat/edanmunicipal/consolidar'
        },
        {
          path: 'edanmunicipal/consolidar',
          name: 'edanmunicipal-consolidar',
          component: () => import('../views/EdanHistorialView.vue')
        },
        {
          path: 'edanmunicipal/consolidado',
          name: 'edanmunicipal-consolidado',
          component: () => import('../views/EdanConsolidadoView.vue')
        },
        {
          path: 'edanmunicipal/consolidado/preview',
          name: 'edanmunicipal-consolidado-preview',
          component: () => import('../views/EdanConsolidadoPreviewView.vue')
        },
        {
          path: 'edanmunicipal/consolidado/:id',
          name: 'edanmunicipal-consolidado-detalle',
          component: () => import('../views/EdanConsolidadoDetailView.vue'),
          props: true
        },
        {
          path: 'edanmunicipal/nuevo',
          name: 'edanmunicipal-nuevo',
          component: () => import('../views/EdanFormView.vue')
        },
        {
          path: 'edanmunicipal/preview',
          name: 'edanmunicipal-preview',
          component: () => import('../views/EdanPreviewView.vue')
        },
        {
          path: 'edanmunicipal/:id',
          name: 'edanmunicipal-detalle',
          component: () => import('../views/EdanDetailView.vue'),
          props: true
        },
        {
          path: 'edanmunicipal/firma',
          name: 'edanmunicipal-firma',
          component: () => import('../views/FirmaDigitalView.vue')
        },
        {
          path: 'edanmunicipal/documentos',
          name: 'edanmunicipal-documentos',
          component: () => import('../views/DocumentosView.vue')
        },
        {
          path: 'edanmunicipal/mapa-calor',
          name: 'edanmunicipal-mapa-calor',
          component: () => import('../views/MapaCalorView.vue')
        },

        /* ── RIDA ── */
        {
          path: 'rida',
          name: 'rida',
          redirect: '/sinagersat/rida/eventos'
        },
        {
          path: 'rida/nuevo',
          name: 'rida-nuevo',
          redirect: '/sinagersat/rida/eventos'
        },
        {
          // Ruta legacy: el query ?nuevo=1 se descarta aquí y ya no dispara ninguna acción.
          path: 'rida/historial',
          name: 'rida-historial',
          redirect: { path: '/sinagersat/rida/eventos' }
        },
        {
          path: 'rida/eventos',
          name: 'rida-eventos',
          component: () => import('../views/RidaEventosView.vue')
        },
        {
          path: 'rida/personas',
          name: 'rida-personas',
          component: () => import('../views/RidaPersonasView.vue')
        },
        {
          path: 'rida/evento/:id',
          name: 'rida-evento-detalle',
          component: () => import('../views/RidaEventoDetailView.vue'),
          props: true
        },
        {
          // Detalle de "Ayuda humanitaria": mismo detalle del RIDA, pero sin botones
          // de acción y con el cuerpo principal en blanco.
          path: 'rida/evento/:id/ayuda-humanitaria',
          name: 'rida-evento-ayuda-humanitaria',
          component: () => import('../views/RidaEventoDetailView.vue'),
          props: true
        },
        {
          path: 'rida/formulario/:id',
          name: 'rida-formulario-detalle',
          component: () => import('../views/RidaFormularioDetailView.vue'),
          props: true
        },
        {
          // Resumen municipal: la misma información del RIDA a nivel municipio,
          // agrupada por tipo de evento (se llega desde el detalle de un RIDA).
          path: 'rida/municipio/:id',
          name: 'rida-municipio-resumen',
          component: () => import('../views/RidaMunicipioResumenView.vue'),
          props: true
        },

        /* ── Ayuda humanitaria (Work Queue VIDECI) ── */
        {
          path: 'ayuda-humanitaria',
          name: 'ayuda-humanitaria',
          component: () => import('../views/AyudaHumanitariaListView.vue')
        },

        /* ── Bandejas RIDA: una vista dedicada por rol numérico ──
           `rida/bandeja` redirige a la bandeja del rol del usuario; cada
           bandeja concreta queda protegida con `soloRoles`. */
        {
          path: 'rida/bandeja',
          name: 'rida-bandeja',
          redirect: () => rutaBandeja(useAuthStore().idRol)
        },
        {
          path: 'rida/bandeja/admin',
          name: 'rida-bandeja-1',
          component: () => import('../views/bandejas/RidaBandejaAdminView.vue'),
          meta: { soloRoles: [1] }
        },
        {
          path: 'rida/bandeja/supervisor',
          name: 'rida-bandeja-2',
          component: () => import('../views/bandejas/RidaBandejaSupervisorView.vue'),
          meta: { soloRoles: [2] }
        },
        {
          path: 'rida/bandeja/videci-regional',
          name: 'rida-bandeja-3',
          component: () => import('../views/bandejas/RidaBandejaVideciRegionalView.vue'),
          meta: { soloRoles: [3] }
        },
        {
          path: 'rida/bandeja/ugr-sectores',
          name: 'rida-bandeja-4',
          component: () => import('../views/bandejas/RidaBandejaUgrSectoresView.vue'),
          meta: { soloRoles: [4] }
        },
        {
          path: 'rida/bandeja/dgr',
          name: 'rida-bandeja-5',
          component: () => import('../views/bandejas/RidaBandejaDgrView.vue'),
          meta: { soloRoles: [5] }
        },
        {
          path: 'rida/bandeja/ugr-municipio',
          name: 'rida-bandeja-6',
          component: () => import('../views/bandejas/RidaBandejaUgrMunicipioView.vue'),
          meta: { soloRoles: [6] }
        },
        {
          path: 'rida/bandeja/responsable-local',
          name: 'rida-bandeja-7',
          component: () => import('../views/bandejas/RidaBandejaResponsableLocalView.vue'),
          meta: { soloRoles: [7] }
        },
        {
          path: 'rida/bandeja/alcalde',
          name: 'rida-bandeja-8',
          component: () => import('../views/bandejas/RidaBandejaAlcaldeView.vue'),
          meta: { soloRoles: [8] }
        },
        {
          path: 'rida/bandeja/videci-departamental',
          name: 'rida-bandeja-9',
          component: () => import('../views/bandejas/RidaBandejaVideciDepartamentalView.vue'),
          meta: { soloRoles: [9] }
        },

        {
          path: 'umee/expediente/:id',
          name: 'umee-expediente-detalle',
          component: () => import('../views/UmeeExpedienteDetailView.vue'),
          props: true
        },

        {
          path: 'solicitudes',
          name: 'solicitudes',
          component: () => import('../views/SolicitudesView.vue')
        },
        {
          path: 'umee',
          name: 'umee',
          component: () => import('../views/UmeeListView.vue')
        },
        {
          path: 'solicitudes/consolidado',
          name: 'solicitudes-consolidado',
          component: () => import('../views/SolicitudesConsolidadoView.vue')
        },
        {
          path: 'solicitud/:id',
          name: 'solicitud-detalle',
          component: () => import('../views/SolicitudDetalleView.vue'),
          props: true
        },

        /* ── Motor IA (Admin) ── */
        {
          path: 'motor-ia',
          name: 'motor-ia-admin',
          redirect: '/sinagersat/motor-ia/biblioteca'
        },
        {
          path: 'motor-ia/:tab',
          name: 'motor-ia-tab',
          component: () => import('../views/MotorIaAdminView.vue'),
          props: true
        },

        /* ── Ajustes / Administración ── */
        {
          path: 'ajustes',
          name: 'ajustes',
          redirect: '/sinagersat/ajustes/usuarios'
        },
        {
          path: 'ajustes/usuarios',
          name: 'ajustes-usuarios',
          component: () => import('../views/UsuariosAdminView.vue')
        },
        {
          path: 'ajustes/catalogos',
          name: 'ajustes-catalogos',
          component: () => import('../views/CatalogosAdminView.vue')
        },
        {
          path: 'censo',
          name: 'censo',
          component: () => import('../views/CensoPoblacionView.vue')
        },

        /* ── Perfil ── */
        {
          path: 'perfil',
          name: 'perfil',
          component: () => import('../views/PerfilView.vue')
        }
      ]
    },

    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
})

/* Módulo independiente SIN-B (TAREAS_SINB §3): quitar esta línea desinstala el módulo. */
sinbRouteList.forEach((r) => router.addRoute(r))

/* Módulo independiente Repositorio Nacional: quitar esta línea lo desinstala. */
repoRouteList.forEach((r) => router.addRoute(r))

/* Módulo OND (Observatorio Nacional de Desastres): dashboard PÚBLICO de
   reportes (grupo `OND > Reportes` de la API v2). Quitar esta línea lo desinstala. */
ondRouteList.forEach((r) => router.addRoute(r))

router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()

  /* Auto-limpieza: sesión huérfana (storage borrada) o vencida. */
  if (auth.isAuthenticated && (auth.cacheEliminado() || auth.estaExpirada())) {
    auth.logout()
  }

  /* EXCLUSIVIDAD (3 vías): entrar a EDAN-RIDA cierra SIN-B y Repositorio Nacional. */
  if (to.meta.requiresAuth && auth.isAuthenticated) {
    const sinb = useSinbAuthStore()
    sinb.asegurarCargado()
    if (sinb.isAuthenticated) sinb.logout()

    const repo = useRepoAuthStore()
    repo.asegurarCargado()
    if (repo.isAuthenticated) repo.logout()
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    next({ name: 'login', query: { redirect: to.fullPath } })
  } else if (Array.isArray(to.meta.excluirRoles) && to.meta.excluirRoles.includes(auth.idRol)) {
    next({ name: 'edanlocal-graficos' })
  } else if (Array.isArray(to.meta.soloRoles) && !to.meta.soloRoles.includes(auth.idRol)) {
    /* Bandejas por rol: cada rol sólo entra a la suya. */
    next({ path: rutaBandeja(auth.idRol) })
  } else if (to.path === '/sinagersat/motor-ia/tipos' && auth.idRol !== 1) {
    next('/sinagersat/motor-ia/biblioteca')
  } else if (to.path === '/sinagersat/motor-ia/llm' && auth.idRol !== 1) {
    next('/sinagersat/motor-ia/biblioteca')
  } else if (to.path === '/sinagersat/motor-ia/proveedores' && auth.idRol !== 1) {
    next('/sinagersat/motor-ia/biblioteca')
  } else if (to.path === '/sinagersat/motor-ia/uso' && auth.idRol !== 1) {
    next('/sinagersat/motor-ia/biblioteca')
  } else if (to.meta.requiresGuest && auth.isAuthenticated) {
    next('/')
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
