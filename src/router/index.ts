import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'
import { getAuthToken, clearAuthToken } from '@/api'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    hideNav?: boolean
  }
}

function tokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1])) as { exp?: number }
    return !!payload.exp && payload.exp * 1000 < Date.now()
  } catch {
    return true
  }
}

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  const token = getAuthToken()
  if (to.meta?.requiresAuth) {
    if (!token || tokenExpired(token)) {
      clearAuthToken()
      next({ name: 'login', query: { redirect: to.fullPath } })
      return
    }
  }
  if (to.name === 'login' && token && !tokenExpired(token)) {
    next({ name: 'dashboard' })
    return
  }
  next()
})

export default router
