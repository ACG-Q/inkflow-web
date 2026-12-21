import { describe, expect, it } from 'vitest'
import {
  ADMIN_NAV_ITEMS,
  PUBLIC_NAV_LINKS,
  initialsOf,
  resolveAdminCrumb,
} from '../src/components/ink/navigation'

describe('ink navigation', () => {
  it('resolves admin breadcrumb labels by route path', () => {
    expect(resolveAdminCrumb('/admin')).toBe('仪表盘')
    expect(resolveAdminCrumb('/admin/templates')).toBe('模板管理')
    expect(resolveAdminCrumb('/admin/records')).toBe('签署记录')
    expect(resolveAdminCrumb('/admin/fonts')).toBe('字体管理')
    expect(resolveAdminCrumb('/admin/settings')).toBe('手写设置')
    expect(resolveAdminCrumb('/unknown')).toBe('管理后台')
  })

  it('matches exactly one admin nav item per known path', () => {
    for (const path of ['/admin', '/admin/templates', '/admin/records', '/admin/fonts', '/admin/settings']) {
      const matches = ADMIN_NAV_ITEMS.filter((item) => item.match(path))
      expect(matches).toHaveLength(1)
    }
  })

  it('does not mark dashboard active for sub pages', () => {
    const dashboard = ADMIN_NAV_ITEMS[0]
    expect(dashboard.match('/admin/')).toBe(true)
    expect(dashboard.match('/admin/templates')).toBe(false)
  })

  it('computes avatar initials from username', () => {
    expect(initialsOf('admin')).toBe('A')
    expect(initialsOf('张三')).toBe('张')
    expect(initialsOf('')).toBe('管')
    expect(initialsOf('   ')).toBe('管')
  })

  it('exposes public site links', () => {
    expect(PUBLIC_NAV_LINKS.map((link) => link.href)).toEqual(['#library', '#features', '/admin'])
  })
})
