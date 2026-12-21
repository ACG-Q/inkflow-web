export type PageItem = number | 'ellipsis'

export const PAGE_SIZE_TEMPLATES = 9
export const PAGE_SIZE_RECORDS = 12
export const PAGE_SIZE_FONTS = 9

export function totalPages(total: number, pageSize: number): number {
  if (!Number.isFinite(total) || !Number.isFinite(pageSize) || total <= 0 || pageSize <= 0) {
    return 1
  }
  return Math.max(1, Math.ceil(total / pageSize))
}

export function clampPage(page: number, pages: number): number {
  const max = Math.max(1, Math.trunc(pages))
  if (!Number.isFinite(page)) return 1
  const whole = Math.trunc(page)
  if (whole < 1) return 1
  if (whole > max) return max
  return whole
}

export function buildPageItems(current: number, pages: number): PageItem[] {
  const max = Math.max(1, Math.trunc(pages))
  const active = clampPage(current, max)
  if (max <= 7) {
    return Array.from({ length: max }, (_, index) => index + 1)
  }
  const items: PageItem[] = [1]
  const start = Math.max(2, active - 1)
  const end = Math.min(max - 1, active + 1)
  if (start > 2) items.push('ellipsis')
  for (let page = start; page <= end; page++) items.push(page)
  if (end < max - 1) items.push('ellipsis')
  items.push(max)
  return items
}
