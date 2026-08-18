import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: () => import('@/views/Home.vue') },
  { path: '/sign', name: 'sign', component: () => import('@/views/SignFront.vue') },
  {
    path: '/admin/login',
    name: 'login',
    component: () => import('@/views/AdminLogin.vue'),
    meta: { hideNav: true },
  },
  {
    path: '/admin',
    name: 'dashboard',
    component: () => import('@/views/AdminDashboard.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/editor',
    name: 'editor',
    component: () => import('@/views/AdminEditor.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/fonts',
    name: 'fonts',
    component: () => import('@/views/AdminFonts.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/records',
    name: 'records',
    component: () => import('@/views/AdminRecords.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/settings',
    name: 'settings',
    component: () => import('@/views/AdminSettings.vue'),
    meta: { requiresAuth: true },
  },
]
