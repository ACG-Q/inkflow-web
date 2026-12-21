/**
 * Shared navigation helpers for returning to the previous page safely.
 */

export interface RouterHistoryState {
  back?: unknown
}

/**
 * Returns true when Vue Router recorded an in-app back target for this entry.
 * External URLs, protocol-relative paths and empty states are rejected so the
 * back button never leaves the site.
 */
export function hasInAppHistory(state: unknown): boolean {
  if (!state || typeof state !== 'object') return false
  const back = (state as RouterHistoryState).back
  if (typeof back !== 'string') return false
  return back.startsWith('/') && !back.startsWith('//')
}

/**
 * Resolves a safe fallback route for pages opened without in-app history.
 */
export function resolveBackFallback(path: string): string {
  const normalized = path.split(/[?#]/)[0] || '/'
  if (normalized === '/admin/editor' || normalized.startsWith('/admin/editor/')) {
    return '/admin/templates'
  }
  if (normalized === '/admin' || normalized === '/admin/') {
    return '/'
  }
  if (normalized.startsWith('/admin/')) {
    return '/admin'
  }
  return '/'
}

const TOP_LEVEL_ROUTES = new Set(['/', '/admin', '/admin/', '/admin/login', '/admin/login/'])

/**
 * Top-level entry pages (home, dashboard, login) only show a back button when
 * the user arrived from another in-app page. Detail and sub pages always keep
 * a back button backed by a safe fallback.
 */
export function isTopLevelRoute(path: string): boolean {
  const normalized = path.split(/[?#]/)[0] || '/'
  return TOP_LEVEL_ROUTES.has(normalized)
}

export function shouldShowBackButton(path: string, state: unknown): boolean {
  return !isTopLevelRoute(path) || hasInAppHistory(state)
}
