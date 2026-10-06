import type { RouteRecordRaw } from 'vue-router'
import { useSinbAuthStore } from './stores/auth'
import { rutaInicio } from './utils/roles'

/* ═══════════════════════════════════════════════════════════════════
   Router del módulo SIN-B — se registra en src/router/index.ts con:
       router.addRoute(sinbRoutes as any)
   Guard propio: sin `sinb_token` → /sinb/login (no usa meta de EDAN).
   ═══════════════════════════════════════════════════════════════════ */

function requiereSesionSinb(to: any, _from: any, next: any) {
  const auth = useSinbAuthStore()
  auth.asegurarCargado()
  if (!auth.isAuthenticated) {
    next({ path: '/sinb/login', query: { redirect: to.fullPath } })
  } else {
    next()
  }
}

function soloInvitado(_to: any, _from: any, next: any) {
  const auth = useSinbAuthStore()
  auth.asegurarCargado()
  if (auth.isAuthenticated) {
    next(rutaInicio())
  } else {
    next()
  }
}

export const sinbRoutes: RouteRecordRaw = {
  path: '/sinb/login',
  component: () => import('./views/LoginView.vue'),
  beforeEnter: soloInvitado
}

export const sinbAppRoutes: RouteRecordRaw = {
  path: '/sinb',
  component: () => import('./components/layout/SinbLayout.vue'),
  beforeEnter: requiereSesionSinb,
  children: [
    { path: '', redirect: '/sinb/panel' },

    /* ── 1. Inicio ── */
    { path: 'panel', name: 'sinb-panel', component: () => import('./views/PanelView.vue') },
    { path: 'registrar', name: 'sinb-registrar', component: () => import('./views/RegistroView.vue') },

    /* ── 2. Pronóstico ── */
    { path: 'pronostico', name: 'sinb-pronostico', component: () => import('./views/pronostico/ResumenView.vue') },
    { path: 'pronostico/estacionales', name: 'sinb-estacionales', component: () => import('./views/pronostico/EstacionalesView.vue') },
    { path: 'pronostico/estacionales/:id', name: 'sinb-estacional-detalle', component: () => import('./views/pronostico/EstacionalFormView.vue'), props: true },
    { path: 'pronostico/temporales', name: 'sinb-temporales', component: () => import('./views/pronostico/TemporalesView.vue') },
    { path: 'pronostico/temporales/:id', name: 'sinb-temporal-detalle', component: () => import('./views/pronostico/TemporalesFormView.vue'), props: true },
    { path: 'pronostico/avisos', name: 'sinb-avisos', component: () => import('./views/pronostico/AvisosView.vue') },
    { path: 'pronostico/avisos/:id', name: 'sinb-aviso-detalle', component: () => import('./views/pronostico/AvisoFormView.vue'), props: true },
    { path: 'pronostico/digitales', name: 'sinb-digitales', component: () => import('./views/pronostico/DigitalesView.vue') },

    /* ── 4. Validación de pronóstico ── */
    { path: 'validacion', name: 'sinb-validacion', component: () => import('./views/validacion/PendientesView.vue') },
    { path: 'validacion/observadores', name: 'sinb-validacion-observadores', component: () => import('./views/validacion/ObservadoresView.vue') },

    /* ── 5. Catálogos bioculturales ── */
    { path: 'catalogos', name: 'sinb-catalogos', component: () => import('./views/catalogos/CadenaView.vue') },
    { path: 'catalogos/otros', name: 'sinb-catalogos-otros', component: () => import('./views/catalogos/OtrosView.vue') },

    /* ── 6. Mapa ── */
    { path: 'mapa', name: 'sinb-mapa', component: () => import('./views/MapaView.vue') },

    /* ── 7. Satélite NDVI ── */
    { path: 'ndvi', name: 'sinb-ndvi', component: () => import('./views/ndvi/NdviView.vue') },

    /* ── 8. Recomendaciones ── */
    { path: 'recomendaciones', name: 'sinb-recomendaciones', component: () => import('./views/recomendaciones/RecomendacionesView.vue') },
    { path: 'recomendaciones/nueva', name: 'sinb-recomendacion-nueva', component: () => import('./views/recomendaciones/RecomendacionFormView.vue') },
    { path: 'recomendaciones/:id/editar', name: 'sinb-recomendacion-editar', component: () => import('./views/recomendaciones/RecomendacionFormView.vue'), props: true },
    { path: 'recomendaciones/:id', name: 'sinb-recomendacion-detalle', component: () => import('./views/recomendaciones/RecomendacionDetalleView.vue'), props: true },

    /* ── 9. Bioindicadores (evidencias) ── */
    { path: 'bioindicadores/galeria', name: 'sinb-galeria', component: () => import('./views/bioindicadores/GaleriaView.vue') },
    { path: 'bioindicadores/mapa', name: 'sinb-bioindicadores-mapa', component: () => import('./views/bioindicadores/MapaBioindicadoresView.vue') },
    { path: 'bioindicadores/indicador/:id', name: 'sinb-indicador-ficha', component: () => import('./views/bioindicadores/FichaIndicadorView.vue'), props: true },

    /* ── 10. Configuración ── */
    { path: 'perfil', name: 'sinb-perfil', component: () => import('./views/PerfilView.vue') },

    { path: ':pathMatch(.*)*', redirect: '/sinb/panel' }
  ]
}

export default [sinbRoutes, sinbAppRoutes]
