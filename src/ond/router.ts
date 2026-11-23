import type { RouteRecordRaw } from 'vue-router'

/* ═══════════════════════════════════════════════════════════════════
   Módulo OND — 100 % PÚBLICO: sin beforeEnter de sesión. Todos sus
   endpoints (grupo «OND > Reportes» de la API v2) son GET sin token.
   ═══════════════════════════════════════════════════════════════════ */
export const ondRoute: RouteRecordRaw = {
  path: '/ond',
  component: () => import('./components/OndLayout.vue'),
  children: [
    { path: '', name: 'ond-dashboard', component: () => import('./views/OndDashboardView.vue') },
    { path: ':pathMatch(.*)*', redirect: '/ond' }
  ]
}

export default [ondRoute]
