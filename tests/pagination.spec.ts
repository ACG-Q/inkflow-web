import { describe, expect, it } from 'vitest'
import {
  PAGE_SIZE_FONTS,
  PAGE_SIZE_RECORDS,
  PAGE_SIZE_TEMPLATES,
  buildPageItems,
  clampPage,
  totalPages,
} from '../src/components/ink/pagination'

describe('pagination helpers', () => {
  it('calculates the page count with a minimum of one', () => {
    expect(totalPages(0, 9)).toBe(1)
    expect(totalPages(-5, 9)).toBe(1)
    expect(totalPages(1, 9)).toBe(1)
    expect(totalPages(9, 9)).toBe(1)
    expect(totalPages(10, 9)).toBe(2)
    expect(totalPages(27, 9)).toBe(3)
  })

  it('falls back to one page for invalid page sizes', () => {
    expect(totalPages(20, 0)).toBe(1)
    expect(totalPages(20, -1)).toBe(1)
    expect(totalPages(Number.NaN, 9)).toBe(1)
  })

  it('clamps the current page into range', () => {
    expect(clampPage(0, 5)).toBe(1)
    expect(clampPage(-2, 5)).toBe(1)
    expect(clampPage(3, 5)).toBe(3)
    expect(clampPage(9, 5)).toBe(5)
    expect(clampPage(Number.NaN, 5)).toBe(1)
    expect(clampPage(2, 0)).toBe(1)
  })

  it('lists every page when there are seven or fewer pages', () => {
    expect(buildPageItems(1, 1)).toEqual([1])
    expect(buildPageItems(3, 5)).toEqual([1, 2, 3, 4, 5])
    expect(buildPageItems(7, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('uses ellipsis around the current page for long ranges', () => {
    expect(buildPageItems(1, 10)).toEqual([1, 2, 'ellipsis', 10])
    expect(buildPageItems(5, 10)).toEqual([1, 'ellipsis', 4, 5, 6, 'ellipsis', 10])
    expect(buildPageItems(10, 10)).toEqual([1, 'ellipsis', 9, 10])
  })

  it('clamps the current page before building items', () => {
    expect(buildPageItems(99, 10)).toEqual([1, 'ellipsis', 9, 10])
    expect(buildPageItems(-1, 10)).toEqual([1, 2, 'ellipsis', 10])
  })

  it('exports the list page sizes', () => {
    expect(PAGE_SIZE_TEMPLATES).toBe(9)
    expect(PAGE_SIZE_RECORDS).toBe(12)
    expect(PAGE_SIZE_FONTS).toBe(9)
  })
})
