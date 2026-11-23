import type { RouteRecordRaw } from 'vue-router'
import { useSinbAuthStore } from './stores/auth'
import { useAuthStore } from '../stores/auth'
import { useRepoAuthStore } from '../repositorio_nacional/stores/auth'
import { rutaInicio } from './utils/roles'

/* ────────────────────────────────────────────────────────────────────────
   Router del módulo SIN-B - se registra en src/router/index.ts con:
       router.addRoute(sinbRoutes as any)
   Guard propio: sin `sinb_token`  /sinb/login (no usa meta de EDAN).
   EXCLUSIVIDAD: o se usa EDAN-RIDA o SIN-B, nunca las dos sesiones a la vez.
   ──────────────────────────────────────────────────────────────────────── */

function requiereSesionSinb(to: any, _from: any, next: any) {
  const auth = useSinbAuthStore()
  auth.asegurarCargado()
  /* Auto-limpieza: token en memoria sin storage (lo borró la otra sesión). */
  if (auth.sesionHuerfana()) auth.logout()
  if (!auth.isAuthenticated) {
    next({ path: '/sinb/login', query: { redirect: to.fullPath } })
    return
  }
  /* Dentro de SIN-B se cierran las sesiones EDAN-RIDA (rea_*) y Repositorio (repo_*). */
  const edan = useAuthStore()
  if (edan.isAuthenticated) edan.logout()
  const repo = useRepoAuthStore()
  repo.asegurarCargado()
  if (repo.isAuthenticated) repo.logout()
  next()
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
    { path: '', redirect: '/sinb/registrar' },

    /* ── Registro (selector de reporte) ── */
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

    /* ── 4. Red de observadores ── */
    { path: 'validacion/observadores', name: 'sinb-validacion-observadores', component: () => import('./views/validacion/ObservadoresView.vue') },

    /* ── 5. Catálogos bioculturales ── */
    { path: 'catalogos', name: 'sinb-catalogos', component: () => import('./views/catalogos/CadenaView.vue') },
    { path: 'catalogos/otros', name: 'sinb-catalogos-otros', component: () => import('./views/catalogos/OtrosView.vue') },

    /* ── 6. Indicadores naturales (fichas + evidencias) ── */
    { path: 'bioindicadores/indicadores', name: 'sinb-indicadores-naturales', component: () => import('./views/bioindicadores/IndicadoresNaturalesView.vue') },
    { path: 'bioindicadores/galeria', name: 'sinb-galeria', component: () => import('./views/bioindicadores/GaleriaView.vue') },
    { path: 'bioindicadores/indicador/:id', name: 'sinb-indicador-ficha', component: () => import('./views/bioindicadores/FichaIndicadorView.vue'), props: true },

    /* ── 10. Configuración ── */
    { path: 'perfil', name: 'sinb-perfil', component: () => import('./views/PerfilView.vue') },

    { path: ':pathMatch(.*)*', redirect: '/sinb/registrar' }
  ]
}

export default [sinbRoutes, sinbAppRoutes]
