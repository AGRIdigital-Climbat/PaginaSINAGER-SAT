import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useSinbAuthStore } from '../sinb/stores/auth'
import { useRepoAuthStore } from '../repositorio_nacional/stores/auth'
import sinbRouteList from '../sinb/router'
import repoRouteList from '../repositorio_nacional/router'
import ondRouteList from '../ond/router'
import { rutaBandeja } from '../utils/bandejasRida'
import { ROLES_RIDA } from '../utils/roles'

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

        /* ── RIDA ── */
        /* ── OND ── */
        {
          path: 'ond/importar',
          name: 'ond-importar',
          component: () => import('../ond/views/OndImportarView.vue'),
          meta: { soloRoles: [1, 2] }
        },

        {
          path: 'rida',
          name: 'rida',
          redirect: '/sinagersat/rida/eventos',
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          path: 'rida/nuevo',
          name: 'rida-nuevo',
          redirect: '/sinagersat/rida/eventos',
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          // Ruta legacy: el query ?nuevo=1 se descarta aquí y ya no dispara ninguna acción.
          path: 'rida/historial',
          name: 'rida-historial',
          redirect: { path: '/sinagersat/rida/eventos' },
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          path: 'rida/eventos',
          name: 'rida-eventos',
          component: () => import('../views/RidaEventosView.vue'),
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          path: 'rida/personas',
          name: 'rida-personas',
          component: () => import('../views/RidaPersonasView.vue'),
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          path: 'rida/evento/:id',
          name: 'rida-evento-detalle',
          component: () => import('../views/RidaEventoDetailView.vue'),
          props: true,
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          // Detalle de "Ayuda humanitaria": mismo detalle del RIDA, pero sin botones
          // de acción y con el cuerpo principal en blanco.
          path: 'rida/evento/:id/ayuda-humanitaria',
          name: 'rida-evento-ayuda-humanitaria',
          component: () => import('../views/RidaEventoDetailView.vue'),
          props: true,
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          path: 'rida/formulario/:id',
          name: 'rida-formulario-detalle',
          component: () => import('../views/RidaFormularioDetailView.vue'),
          props: true,
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          // Resumen municipal: la misma información del RIDA a nivel municipio,
          // agrupada por tipo de evento (se llega desde el detalle de un RIDA).
          path: 'rida/municipio/:id',
          name: 'rida-municipio-resumen',
          component: () => import('../views/RidaMunicipioResumenView.vue'),
          props: true,
          meta: { soloRoles: [...ROLES_RIDA] }
        },

        /* ── Ayuda humanitaria (Work Queue VIDECI) ── */
        {
          path: 'ayuda-humanitaria',
          name: 'ayuda-humanitaria',
          component: () => import('../views/AyudaHumanitariaListView.vue')
        },
        {
          path: 'ayuda-humanitaria/kits',
          name: 'ayuda-humanitaria-kits',
          component: () => import('../views/KitsAyudaView.vue'),
          meta: { soloRoles: [1, 2, 6] }
        },

        /* ── Bandejas RIDA: una vista dedicada por rol numérico ──
           `rida/bandeja` redirige a la bandeja del rol del usuario; cada
           bandeja concreta queda protegida con `soloRoles`. */
        {
          path: 'rida/bandeja',
          name: 'rida-bandeja',
          redirect: () => rutaBandeja(useAuthStore().idRol),
          meta: { soloRoles: [...ROLES_RIDA] }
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

        /* Solicitudes */
        {
          path: 'solicitudes',
          name: 'solicitudes',
          component: () => import('../views/SolicitudesView.vue'),
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          path: 'solicitud/:id',
          name: 'solicitud-detalle',
          component: () => import('../views/SolicitudDetalleView.vue'),
          props: true,
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          path: 'solicitudes/consolidado',
          name: 'solicitudes-consolidado',
          component: () => import('../views/SolicitudesConsolidadoView.vue'),
          meta: { soloRoles: [...ROLES_RIDA] }
        },

        /* Procesos / Rehabilitacion / Respuesta inmediata / UMEE */
        {
          path: 'proceso/:id',
          name: 'proceso-detalle',
          component: () => import('../views/ProcesoDetalleView.vue'),
          props: true,
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          path: 'rehabilitacion',
          name: 'rehabilitacion',
          component: () => import('../views/RehabilitacionListView.vue'),
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          path: 'rehabilitacion/:id',
          name: 'rehabilitacion-detalle',
          component: () => import('../views/RehabilitacionView.vue'),
          props: true,
          meta: { soloRoles: [1, 2, 3, 6, 7] }
        },
        {
          path: 'respuesta-inmediata',
          name: 'respuesta-inmediata',
          component: () => import('../views/RespuestaInmediataView.vue')
        },
        {
          path: 'umee',
          name: 'umee-list',
          component: () => import('../views/UmeeListView.vue'),
          meta: { soloRoles: [...ROLES_RIDA] }
        },
        {
          path: 'umee/expediente/:id',
          name: 'umee-expediente',
          component: () => import('../views/UmeeExpedienteDetailView.vue'),
          props: true,
          meta: { soloRoles: [...ROLES_RIDA] }
        },

        /* Reportes */
        {
          path: 'reportes',
          name: 'reportes',
          component: () => import('../views/ReportesHistorialView.vue')
        },
        {
          path: 'reporte/nuevo',
          name: 'reporte-nuevo',
          component: () => import('../views/ReporteFormView.vue')
        },
        {
          path: 'reporte/:id',
          name: 'reporte-detalle',
          component: () => import('../views/ReporteDetailView.vue'),
          props: true
        },
        {
          path: 'reporte/preview/:id',
          name: 'reporte-preview',
          component: () => import('../views/ReportePreviewView.vue'),
          props: true
        },

        /* Admin / catalogos / usuarios */
        {
          path: 'admin/catalogos',
          name: 'admin-catalogos',
          component: () => import('../views/CatalogosAdminView.vue')
        },
        {
          path: 'ajustes/catalogos',
          name: 'ajustes-catalogos',
          component: () => import('../views/CatalogosAdminView.vue')
        },
        {
          path: 'admin/usuarios',
          name: 'admin-usuarios',
          component: () => import('../views/UsuariosAdminView.vue')
        },
        {
          /* Ruta real del item «Usuarios» del sidebar (y del aterrizaje
             de administradores en utils/roles.ts). Antes no existía y el
             catch-all la devolvía a «/»: el enlace no dejaba entrar. */
          path: 'ajustes/usuarios',
          name: 'ajustes-usuarios',
          component: () => import('../views/UsuariosAdminView.vue')
        },
        {
          path: 'admin/db',
          name: 'admin-db',
          component: () => import('../views/AdminDbView.vue')
        },
        /* ── Motor IA ── */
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

        /* Perfil */
        {
          path: 'perfil',
          name: 'perfil',
          component: () => import('../views/PerfilView.vue')
        },

        /* Mapa calor etc */
        {
          path: 'mapa-calor',
          name: 'mapa-calor',
          component: () => import('../views/MapaCalorView.vue')
        },
        {
          path: 'consolidado',
          name: 'consolidado',
          component: () => import('../views/ConsolidadoView.vue')
        },
        {
          path: 'censo',
          name: 'censo',
          component: () => import('../views/CensoPoblacionView.vue')
        },
        {
          path: 'almacenes',
          name: 'almacenes',
          component: () => import('../views/AlmacenesView.vue'),
          meta: { soloRoles: [1, 6] }
        },
        {
          path: 'almacenes/reportes',
          name: 'almacenes-reportes',
          component: () => import('../views/AlmacenesReportesView.vue'),
          meta: { soloRoles: [1, 6] }
        },
        {
          path: 'almacenes/:idAlmacen',
          name: 'almacenes-workspace',
          component: () => import('../views/AlmacenesWorkspaceView.vue'),
          meta: { soloRoles: [1, 6] }
        }
      ]
    },

    /* SIN-B, repositorio, OND */
    ...sinbRouteList,
    ...repoRouteList,
    ...ondRouteList,

    /* 404 */
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      redirect: '/'
    }
  ]
})

/* Guard de autenticacion */
router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()
  const sinbAuth = useSinbAuthStore()
  const repoAuth = useRepoAuthStore()

  const requiresAuth = to.matched.some(r => r.meta?.requiresAuth)
  const requiresGuest = to.matched.some(r => r.meta?.requiresGuest)
  const soloRoles = to.matched.find(r => r.meta?.soloRoles)?.meta?.soloRoles as number[] | undefined

  if (requiresGuest && auth.isAuthenticated) {
    next('/sinagersat')
    return
  }
  if (requiresAuth && !auth.isAuthenticated && !sinbAuth.isAuthenticated && !repoAuth.isAuthenticated) {
    next('/login')
    return
  }
  if (soloRoles && auth.idRol != null && !soloRoles.includes(auth.idRol)) {
    next('/sinagersat')
    return
  }
  next()
})

export default router
