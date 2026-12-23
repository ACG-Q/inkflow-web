import { describe, expect, it } from 'vitest'
import {
  buildPageKey,
  controlsForPage,
  normalizeTemplatePages,
  pageIndexForControl,
} from '@/utils/templatePages'
import type { Control } from '@/types'

const controls: Control[] = [
  { id: 'a', label: 'A', type: 'textbox', x: 0, y: 0, width: 10, height: 10, pageId: 11 },
  { id: 'b', label: 'B', type: 'checkbox', x: 0, y: 0, width: 10, height: 10, pageId: 12 },
  { id: 'c', label: 'C', type: 'textbox', x: 0, y: 0, width: 10, height: 10 },
]

describe('templatePages 工具', () => {
  it('旧单页模板归一化为第 1 页', () => {
    const pages = normalizeTemplatePages({
      bg_image_url: '/static/bg_images/1/bg.png',
      width: 600,
      height: 900,
    })
    expect(pages).toHaveLength(1)
    expect(pages[0]).toMatchObject({
      id: 0,
      index: 0,
      name: '第 1 页',
      bgImageUrl: '/static/bg_images/1/bg.png',
      width: 600,
      height: 900,
    })
  })

  it('多页模板按 page_index 排序并保留页 ID', () => {
    const pages = normalizeTemplatePages({
      width: 800,
      height: 1000,
      pages: [
        { id: 12, page_index: 1, name: '附页', bg_image_url: 'p2', width: 900, height: 1200 },
        { id: 11, page_index: 0, name: '', bg_image_url: 'p1', width: 800, height: 1000 },
      ],
    })
    expect(pages.map(p => p.id)).toEqual([11, 12])
    expect(pages[1].name).toBe('附页')
  })

  it('按页过滤控件，未分页的旧控件归属第 1 页', () => {
    const pages = normalizeTemplatePages({
      width: 800,
      height: 1000,
      pages: [
        { id: 11, page_index: 0, name: '1', bg_image_url: '', width: 800, height: 1000 },
        { id: 12, page_index: 1, name: '2', bg_image_url: '', width: 800, height: 1000 },
      ],
    })
    expect(controlsForPage(controls, pages, 0).map(c => c.id)).toEqual(['a', 'c'])
    expect(controlsForPage(controls, pages, 1).map(c => c.id)).toEqual(['b'])
    expect(pageIndexForControl(controls[1], pages)).toBe(1)
    expect(pageIndexForControl(controls[2], pages)).toBe(0)
    expect(buildPageKey(pages[1], 1)).toBe('12')
  })
})
