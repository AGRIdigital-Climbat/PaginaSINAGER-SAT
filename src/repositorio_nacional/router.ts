import type { RouteRecordRaw } from 'vue-router'
import { useRepoAuthStore } from './stores/auth'
import { useAuthStore } from '../stores/auth'
import { useSinbAuthStore } from '../sinb/stores/auth'

function requiereSesionRepo(to: any, _from: any, next: any) {
  const auth = useRepoAuthStore()
  auth.asegurarCargado()
  if (auth.sesionHuerfana()) auth.logout()
  if (!auth.isAuthenticated) {
    next({ path: '/repositorio_nacional/login', query: { redirect: to.fullPath } })
    return
  }
  // Exclusividad: dentro del repositorio se cierran EDAN y SIN-B
  const edan = useAuthStore()
  if (edan.isAuthenticated) edan.logout()
  const sinb = useSinbAuthStore()
  sinb.asegurarCargado()
  if (sinb.isAuthenticated) sinb.logout()
  next()
}

function soloInvitado(_to: any, _from: any, next: any) {
  const auth = useRepoAuthStore()
  auth.asegurarCargado()
  if (auth.isAuthenticated) {
    next('/repositorio_nacional')
  } else {
    next()
  }
}

export const repoLoginRoute: RouteRecordRaw = {
  path: '/repositorio_nacional/login',
  component: () => import('./views/LoginView.vue'),
  beforeEnter: soloInvitado
}

export const repoAppRoute: RouteRecordRaw = {
  path: '/repositorio_nacional',
  component: () => import('./components/layout/RepoLayout.vue'),
  beforeEnter: requiereSesionRepo,
  children: [
    { path: '', name: 'repositorio-galeria', component: () => import('./views/GaleriaView.vue') },
    { path: ':pathMatch(.*)*', redirect: '/repositorio_nacional' }
  ]
}

export default [repoLoginRoute, repoAppRoute]
