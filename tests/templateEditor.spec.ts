import { describe, expect, it } from 'vitest'
import {
  buildEditorPages,
  buildTemplateSavePayload,
  mergeUploadedPages,
  nextTempPageId,
  type EditorPageData,
} from '@/utils/templateEditor'
import type { Template } from '@/types'

const baseTemplate: Template = {
  id: 1,
  name: '两页协议',
  bg_image_url: '/static/bg_images/1/pages/page_1.png',
  width: 800,
  height: 1000,
  pages: [
    { id: 11, page_index: 0, name: '首页', bg_image_url: '/static/bg_images/1/pages/page_1.png', width: 800, height: 1000 },
    { id: 12, page_index: 1, name: '附页', bg_image_url: '/static/bg_images/1/pages/page_2.png', width: 800, height: 1200 },
  ],
  controls: [
    { id: 'a', label: '姓名', type: 'textbox', x: 1, y: 2, width: 100, height: 30, pageId: 12 },
    { id: 'b', label: '同意', type: 'checkbox', x: 3, y: 4, width: 30, height: 30, pageId: 0 },
  ],
  rules: [],
}

describe('templateEditor 工具', () => {
  it('把模板控件归入对应页面，兼容旧控件默认第一页', () => {
    const pages = buildEditorPages(baseTemplate)
    expect(pages).toHaveLength(2)
    expect(pages[0].controls.map(c => c.id)).toEqual(['b'])
    expect(pages[0].controls[0].pageId).toBe(11)
    expect(pages[1].controls.map(c => c.id)).toEqual(['a'])
  })

  it('为本地新建页分配不冲突的临时负 ID', () => {
    expect(nextTempPageId([{ id: 11 }, { id: 12 }])).toBe(-1)
    expect(nextTempPageId([{ id: 0 }, { id: -1 }])).toBe(-2)
  })

  it('保存时提交 pages 与带 pageId 的全量控件，旧字段取第一页', () => {
    const pages = buildEditorPages(baseTemplate)
    const payload = buildTemplateSavePayload('新名称', pages, [])
    expect(payload.name).toBe('新名称')
    expect(payload.bg_image_url).toBe('/static/bg_images/1/pages/page_1.png')
    expect(payload.pages?.map(p => p.id)).toEqual([11, 12])
    expect(payload.controls?.find(c => c.id === 'a')?.pageId).toBe(12)
    expect(payload.controls?.find(c => c.id === 'b')?.pageId).toBe(11)
  })

  it('追加页面保留已有控件并定位到首个新页', () => {
    const existing = buildEditorPages(baseTemplate)
    const uploaded = [
      ...existing.map(({ controls: _controls, ...page }) => page),
      { id: 13, page_index: 2, name: '补充页', bg_image_url: '/p3.png', width: 800, height: 1000 },
    ]
    const merged = mergeUploadedPages(existing, uploaded, true)
    expect(merged.pages).toHaveLength(3)
    expect(merged.pages[0].controls.map(c => c.id)).toEqual(['b'])
    expect(merged.pages[1].controls.map(c => c.id)).toEqual(['a'])
    expect(merged.pages[2].controls).toEqual([])
    expect(merged.activeIndex).toBe(2)
  })

  it('替换全部页面时把原有控件收拢到新第一页', () => {
    const existing = buildEditorPages(baseTemplate)
    const uploaded = [
      { id: 21, page_index: 0, name: '新一', bg_image_url: '/n1.png', width: 900, height: 1100 },
      { id: 22, page_index: 1, name: '新二', bg_image_url: '/n2.png', width: 900, height: 1100 },
    ]
    const merged = mergeUploadedPages(existing, uploaded, false)
    expect(merged.pages.map(p => p.id)).toEqual([21, 22])
    expect(merged.pages[0].controls.map(c => c.id)).toEqual(['b', 'a'])
    expect(merged.pages[0].controls.every(c => c.pageId === 21)).toBe(true)
    expect(merged.pages[1].controls).toEqual([])
    expect(merged.activeIndex).toBe(0)
  })

  it('旧单页模板没有 pages 时合成第 1 页', () => {
    const legacy: Template = {
      id: 2,
      name: '旧模板',
      bg_image_url: '/legacy.png',
      width: 600,
      height: 900,
      controls: [{ id: 'x', label: 'X', type: 'textbox', x: 0, y: 0, width: 10, height: 10 }],
      rules: [],
    }
    const pages = buildEditorPages(legacy)
    expect(pages).toHaveLength(1)
    expect(pages[0].id).toBe(0)
    expect(pages[0].controls).toHaveLength(1)
    const payload = buildTemplateSavePayload('旧模板', pages, [])
    expect(payload.pages).toHaveLength(1)
  })
})

export type { EditorPageData }
