import { describe, expect, it } from 'vitest'
import {
  NARROW_VIEW_MAX_WIDTH,
  RECORDS_VIEW_STORAGE_KEY,
  defaultRecordsView,
  normalizeRecordsView,
  resolveRecordsView,
} from '../src/components/ink/recordsView'

describe('records view mode', () => {
  it('defaults to thumbnail view on narrow screens and list view on desktop', () => {
    expect(defaultRecordsView(NARROW_VIEW_MAX_WIDTH)).toBe('thumb')
    expect(defaultRecordsView(390)).toBe('thumb')
    expect(defaultRecordsView(NARROW_VIEW_MAX_WIDTH + 1)).toBe('list')
    expect(defaultRecordsView(1440)).toBe('list')
    expect(defaultRecordsView(Number.NaN)).toBe('list')
  })

  it('normalizes only known view values', () => {
    expect(normalizeRecordsView('thumb')).toBe('thumb')
    expect(normalizeRecordsView('list')).toBe('list')
    expect(normalizeRecordsView('grid')).toBeNull()
    expect(normalizeRecordsView(null)).toBeNull()
    expect(normalizeRecordsView(undefined)).toBeNull()
  })

  it('prefers a saved view preference over the viewport default', () => {
    expect(resolveRecordsView('thumb', 1440)).toBe('thumb')
    expect(resolveRecordsView('list', 390)).toBe('list')
  })

  it('falls back to the viewport default when nothing valid was saved', () => {
    expect(resolveRecordsView(null, 390)).toBe('thumb')
    expect(resolveRecordsView('broken', 1440)).toBe('list')
  })

  it('uses a stable storage key', () => {
    expect(RECORDS_VIEW_STORAGE_KEY).toBe('inkflow_records_view')
  })
})
