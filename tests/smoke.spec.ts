import { describe, expect, it } from 'vitest'
import { routes } from '../src/router/routes'

const expectedPaths = ['/', '/sign', '/admin/login', '/admin', '/admin/editor', '/:pathMatch(.*)*']

describe('router routes', () => {
  it('defines top-level routes with the expected paths', () => {
    expect(routes).toHaveLength(6)
    expect(routes.map((route) => route.path)).toEqual(expectedPaths)
  })

  it('nests admin pages under the /admin layout', () => {
    const admin = routes.find((route) => route.path === '/admin')
    expect(admin).toBeDefined()
    expect(admin?.children?.map((child) => child.path)).toEqual(['', 'templates', 'fonts', 'records', 'settings'])
  })

  it('marks admin routes as requiring auth', () => {
    const admin = routes.find((route) => route.path === '/admin')
    expect(admin?.meta?.requiresAuth).toBe(true)
    const editor = routes.find((route) => route.path === '/admin/editor')
    expect(editor?.meta?.requiresAuth).toBe(true)
  })
})