export interface InkNavItem {
  to: string
  label: string
  icon: string
  match: (path: string) => boolean
}

export interface InkSiteLink {
  href: string
  label: string
}

export const ADMIN_NAV_ITEMS: InkNavItem[] = [
  { to: '/admin', label: '仪表盘', icon: 'grip', match: (path) => path === '/admin' || path === '/admin/' },
  { to: '/admin/templates', label: '模板管理', icon: 'file-text', match: (path) => path.startsWith('/admin/templates') },
  { to: '/admin/records', label: '签署记录', icon: 'list', match: (path) => path.startsWith('/admin/records') },
  { to: '/admin/fonts', label: '字体管理', icon: 'type', match: (path) => path.startsWith('/admin/fonts') },
  { to: '/admin/settings', label: '手写设置', icon: 'hand', match: (path) => path.startsWith('/admin/settings') },
]

export const PUBLIC_NAV_LINKS: InkSiteLink[] = [
  { href: '#library', label: '模板库' },
  { href: '#features', label: '手写能力' },
  { href: '/admin', label: '管理后台' },
]

export function resolveAdminCrumb(path: string): string {
  const item = ADMIN_NAV_ITEMS.find((entry) => entry.match(path))
  return item?.label ?? '管理后台'
}

export function initialsOf(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '管'
  return Array.from(trimmed)[0].toUpperCase()
}
