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
