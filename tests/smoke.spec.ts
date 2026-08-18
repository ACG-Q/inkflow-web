import { describe, expect, it } from 'vitest'
import { routes } from '../src/router/routes'

const expectedPaths = ['/', '/sign', '/admin/login', '/admin', '/admin/editor', '/admin/fonts', '/admin/records']

describe('router routes', () => {
  it('defines 7 routes with the expected paths', () => {
    expect(routes).toHaveLength(7)
    expect(routes.map((route) => route.path)).toEqual(expectedPaths)
  })
})
