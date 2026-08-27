import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'
import { getAuthToken, clearAuthToken, tokenExpired } from '@/api'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    hideNav?: boolean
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
