import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: () => import('@/views/Home.vue') },
  { path: '/sign', name: 'sign', component: () => import('@/views/SignFront.vue') },
  { path: '/admin', name: 'dashboard', component: () => import('@/views/AdminDashboard.vue') },
  { path: '/admin/editor', name: 'editor', component: () => import('@/views/AdminEditor.vue') },
  { path: '/admin/fonts', name: 'fonts', component: () => import('@/views/AdminFonts.vue') },
  { path: '/admin/records', name: 'records', component: () => import('@/views/AdminRecords.vue') },
]
