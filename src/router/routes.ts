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
    component: () => import('@/components/AdminLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'dashboard', component: () => import('@/views/AdminDashboard.vue') },
      { path: 'templates', name: 'templates', component: () => import('@/views/AdminTemplates.vue') },
      { path: 'fonts', name: 'fonts', component: () => import('@/views/AdminFonts.vue') },
      { path: 'records', name: 'records', component: () => import('@/views/AdminRecords.vue') },
      { path: 'settings', name: 'settings', component: () => import('@/views/AdminSettings.vue') },
    ],
  },
  {
    path: '/admin/editor',
    name: 'editor',
    component: () => import('@/views/AdminEditor.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]