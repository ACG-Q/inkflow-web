import { describe, it, expect, beforeAll, vi } from 'vitest'
import { api } from '@/api'

beforeAll(() => {
  ;(globalThis as any).window = { location: { pathname: '/' } }
  ;(globalThis as any).localStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  }
})

const goBackendTemplate = {
  id: 1,
  name: '测试互斥模板',
  bg_image: '',
  width: 600,
  height: 800,
  controls: [
    { id: 'checkbox_a', type: 'checkbox', label: 'A', x: 0, y: 0, width: 100, height: 30, font_size: 14, font_family: '', required: false, preview_text: '', check_size: 0 },
    { id: 'checkbox_b', type: 'checkbox', label: 'B', x: 0, y: 40, width: 100, height: 30, font_size: 14, font_family: '', required: false, preview_text: '', check_size: 0 },
    { id: 'checkbox_z', type: 'checkbox', label: 'Z', x: 0, y: 80, width: 100, height: 30, font_size: 14, font_family: '', required: false, preview_text: '', check_size: 0 },
  ],
  // Go 后端实际格式：规则字段在 config 嵌套对象中
  rules: [
    {
      id: 'r1',
      type: 'mutual_exclusion',
      name: '互斥',
      target: '',
      config: {
        targets: ['checkbox_a', 'checkbox_b'],
        default_target: 'checkbox_a',
      },
    },
  ],
}

describe('api 规则格式（对接 Go 后端嵌套 config）', () => {
  it('getTemplate 能从 config 嵌套中正确解析互斥规则', async () => {
    globalThis.fetch = vi.fn(async (input: any) => {
      const url = typeof input === 'string' ? input : input.url
      if (url.includes('/api/templates/1'))
        return new Response(JSON.stringify({ code: 0, data: goBackendTemplate, message: '' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      if (url.includes('/api/fonts'))
        return new Response(JSON.stringify({ code: 0, data: [], message: '' }), { status: 200 })
      return new Response(JSON.stringify({ code: 0, data: null, message: '' }), { status: 200 })
    }) as any

    const tmpl = await api.getTemplate(1)
    const rule = tmpl.rules.find((r) => r.type === 'mutual_exclusion')
    expect(rule).toBeTruthy()
    expect(rule!.targets).toEqual(['checkbox_a', 'checkbox_b'])
    expect(rule!.defaultTarget).toBe('checkbox_a')
    expect(rule!.config).toEqual({
      targets: ['checkbox_a', 'checkbox_b'],
      default_target: 'checkbox_a',
    })
  })

  it('listTemplates 返回分页结果并将后端 bg_image 映射为模板封面地址', async () => {
    let requestedUrl = ''
    globalThis.fetch = vi.fn(async (input: any) => {
      requestedUrl = typeof input === 'string' ? input : input.url
      return new Response(JSON.stringify({
        code: 0,
        message: '',
        data: {
          items: [
            { id: 7, name: '有封面', bg_image: 'bg_images/7/bg.png', created_at: '2026-01-01T00:00:00Z' },
            { id: 8, name: '无封面', bg_image: '', created_at: '2026-01-02T00:00:00Z' },
          ],
          total: 21,
          page: 2,
          page_size: 9,
        },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }) as any

    const result = await api.listTemplates(2, 9, '租赁')
    expect(result.items[0].bg_image_url).toBe('/static/bg_images/7/bg.png')
    expect(result.items[1].bg_image_url).toBe('')
    expect(result.total).toBe(21)
    expect(result.page).toBe(2)
    expect(result.pageSize).toBe(9)
    expect(decodeURIComponent(requestedUrl)).toContain('page=2')
    expect(decodeURIComponent(requestedUrl)).toContain('page_size=9')
    expect(decodeURIComponent(requestedUrl)).toContain('keyword=租赁')
  })

  it('listRecords 与 listFonts 返回统一分页结果', async () => {
    globalThis.fetch = vi.fn(async (input: any) => {
      const url = typeof input === 'string' ? input : input.url
      if (url.includes('/api/records')) {
        return new Response(JSON.stringify({
          code: 0,
          message: '',
          data: {
            items: [
              {
                id: 3,
                template_id: 1,
                template_name: '租赁合同',
                fields_data: '{"name":"张三"}',
                image_url: '/static/output/a.png',
                ip: '127.0.0.1',
                created_at: '2026-01-01T00:00:00Z',
              },
            ],
            total: 13,
            page: 2,
            page_size: 12,
          },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(JSON.stringify({
        code: 0,
        message: '',
        data: {
          items: [
            { id: 5, filename: 'font.ttf', display_name: '手写体', original_filename: 'font.ttf', file_hash: '', created_at: '2026-01-01T00:00:00Z' },
          ],
          total: 10,
          page: 2,
          page_size: 9,
        },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }) as any

    const records = await api.listRecords(2, 12, 'time_asc')
    expect(records.items[0].template_name).toBe('租赁合同')
    expect(records.items[0].id).toBe(3)
    expect(records.total).toBe(13)
    expect(records.page).toBe(2)
    expect(records.pageSize).toBe(12)

    const fonts = await api.listFonts(2, 9)
    expect(fonts.items[0].display_name).toBe('手写体')
    expect(fonts.total).toBe(10)
    expect(fonts.page).toBe(2)
    expect(fonts.pageSize).toBe(9)
  })

  it('listAllFonts 会逐页拉取全部字体', async () => {
    const requestedPages: number[] = []
    globalThis.fetch = vi.fn(async (input: any) => {
      const url = new URL(typeof input === 'string' ? input : input.url, 'http://localhost')
      const page = Number(url.searchParams.get('page'))
      requestedPages.push(page)
      const items = page === 1
        ? [
            { id: 1, filename: 'a.ttf', display_name: 'A', original_filename: 'a.ttf', file_hash: '', created_at: '2026-01-01T00:00:00Z' },
            { id: 2, filename: 'b.ttf', display_name: 'B', original_filename: 'b.ttf', file_hash: '', created_at: '2026-01-01T00:00:00Z' },
          ]
        : [
            { id: 3, filename: 'c.ttf', display_name: 'C', original_filename: 'c.ttf', file_hash: '', created_at: '2026-01-02T00:00:00Z' },
          ]
      return new Response(JSON.stringify({
        code: 0,
        message: '',
        data: { items, total: 150, page, page_size: 100 },
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }) as any

    const fonts = await api.listAllFonts()
    expect(fonts.map(f => f.display_name)).toEqual(['A', 'B', 'C'])
    expect(requestedPages).toEqual([1, 2])
  })

  it('updateTemplate 将规则序列化为 config 嵌套格式（匹配 Go 后端存储）', async () => {
    let captured: any = null
    globalThis.fetch = vi.fn(async (input: any, init?: any) => {
      const url = typeof input === 'string' ? input : input.url
      if (url.includes('/api/templates/1') && init?.method === 'PUT') {
        captured = JSON.parse(init.body)
        return new Response(JSON.stringify({ code: 0, data: null, message: '' }), { status: 200 })
      }
      return new Response(JSON.stringify({ code: 0, data: null, message: '' }), { status: 200 })
    }) as any

    await api.updateTemplate(1, {
      rules: [
        {
          id: 'r1',
          type: 'mutual_exclusion',
          name: '互斥',
          targets: ['checkbox_a', 'checkbox_b'],
          defaultTarget: 'checkbox_b',
        } as any,
      ],
    })

    const sentRule = captured.rules[0]
    expect(sentRule.config.targets).toEqual(['checkbox_a', 'checkbox_b'])
    expect(sentRule.config.defaultTarget).toBe('checkbox_b')
    expect(sentRule.targets).toBeUndefined()
    expect(sentRule.defaultTarget).toBeUndefined()
  })
})
