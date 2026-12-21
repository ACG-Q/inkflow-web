export type RecordsViewMode = 'thumb' | 'list'

export const RECORDS_VIEW_STORAGE_KEY = 'inkflow_records_view'
export const NARROW_VIEW_MAX_WIDTH = 640

export function defaultRecordsView(viewportWidth: number): RecordsViewMode {
  return Number.isFinite(viewportWidth) && viewportWidth <= NARROW_VIEW_MAX_WIDTH ? 'thumb' : 'list'
}

export function normalizeRecordsView(value: unknown): RecordsViewMode | null {
  return value === 'thumb' || value === 'list' ? value : null
}

export function resolveRecordsView(saved: unknown, viewportWidth: number): RecordsViewMode {
  return normalizeRecordsView(saved) ?? defaultRecordsView(viewportWidth)
}
