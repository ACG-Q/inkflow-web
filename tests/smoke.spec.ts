import { describe, expect, it } from 'vitest'
import { routes } from '../src/router/routes'

const expectedPaths = ['/', '/sign', '/admin/login', '/admin', '/admin/editor', '/admin/fonts', '/admin/records', '/admin/settings']

describe('router routes', () => {
  it('defines 8 routes with the expected paths', () => {
    expect(routes).toHaveLength(8)
    expect(routes.map((route) => route.path)).toEqual(expectedPaths)
  })
})
