import { describe, expect, it } from 'vitest'
import {
  hasInAppHistory,
  isTopLevelRoute,
  resolveBackFallback,
  shouldShowBackButton,
} from '../src/components/ink/backNavigation'

describe('ink back navigation', () => {
  it('detects in-app back history from router state', () => {
    expect(hasInAppHistory({ back: '/admin/templates' })).toBe(true)
    expect(hasInAppHistory({ back: '/sign?template_id=2' })).toBe(true)
    expect(hasInAppHistory({ back: '/' })).toBe(true)
  })

  it('rejects empty, external, protocol-relative and malformed back state', () => {
    expect(hasInAppHistory(undefined)).toBe(false)
    expect(hasInAppHistory(null)).toBe(false)
    expect(hasInAppHistory('string-state')).toBe(false)
    expect(hasInAppHistory({})).toBe(false)
    expect(hasInAppHistory({ back: null })).toBe(false)
    expect(hasInAppHistory({ back: 42 })).toBe(false)
    expect(hasInAppHistory({ back: 'https://evil.example/steal' })).toBe(false)
    expect(hasInAppHistory({ back: '//evil.example/steal' })).toBe(false)
    expect(hasInAppHistory({ back: 'admin/templates' })).toBe(false)
  })

  it('falls back from dashboard to the public home page', () => {
    expect(resolveBackFallback('/admin')).toBe('/')
    expect(resolveBackFallback('/admin/')).toBe('/')
  })

  it('falls back from admin sub pages to the dashboard', () => {
    expect(resolveBackFallback('/admin/templates')).toBe('/admin')
    expect(resolveBackFallback('/admin/records?page=2')).toBe('/admin')
    expect(resolveBackFallback('/admin/fonts')).toBe('/admin')
    expect(resolveBackFallback('/admin/settings')).toBe('/admin')
  })

  it('falls back from the editor to template management', () => {
    expect(resolveBackFallback('/admin/editor')).toBe('/admin/templates')
    expect(resolveBackFallback('/admin/editor?template_id=2')).toBe('/admin/templates')
  })

  it('falls back from public pages to the home page', () => {
    expect(resolveBackFallback('/')).toBe('/')
    expect(resolveBackFallback('/sign?template_id=2')).toBe('/')
    expect(resolveBackFallback('')).toBe('/')
  })

  it('identifies top-level entry routes', () => {
    expect(isTopLevelRoute('/')).toBe(true)
    expect(isTopLevelRoute('/admin')).toBe(true)
    expect(isTopLevelRoute('/admin/')).toBe(true)
    expect(isTopLevelRoute('/admin/login')).toBe(true)
    expect(isTopLevelRoute('/admin/login?redirect=/admin')).toBe(true)
    expect(isTopLevelRoute('/admin/templates')).toBe(false)
    expect(isTopLevelRoute('/admin/editor')).toBe(false)
    expect(isTopLevelRoute('/sign?template_id=2')).toBe(false)
  })

  it('hides the back button on top-level pages without in-app history', () => {
    const noHistory = { back: null }
    const withHistory = { back: '/admin' }
    expect(shouldShowBackButton('/', noHistory)).toBe(false)
    expect(shouldShowBackButton('/admin', null)).toBe(false)
    expect(shouldShowBackButton('/admin/login', noHistory)).toBe(false)
    expect(shouldShowBackButton('/', withHistory)).toBe(true)
    expect(shouldShowBackButton('/admin', withHistory)).toBe(true)
    expect(shouldShowBackButton('/admin/login', withHistory)).toBe(true)
  })

  it('always shows the back button on sub pages even without history', () => {
    expect(shouldShowBackButton('/admin/templates', null)).toBe(true)
    expect(shouldShowBackButton('/admin/records', null)).toBe(true)
    expect(shouldShowBackButton('/admin/fonts', null)).toBe(true)
    expect(shouldShowBackButton('/admin/settings', null)).toBe(true)
    expect(shouldShowBackButton('/admin/editor', null)).toBe(true)
    expect(shouldShowBackButton('/sign?template_id=2', null)).toBe(true)
  })
})
