import { describe, expect, it } from 'vitest'
import { buildSignPayload } from '@/utils/signPayload'

describe('签署保存请求参数', () => {
  it('保存时携带文本图层与纹理参数，让记录生成可下载图片', () => {
    const payload = buildSignPayload({
      fields: { name: '张三' },
      textLayerDataURL: 'data:image/png;base64,aaa',
      pageTextLayers: { '0': 'data:image/png;base64,aaa' },
      recordId: 12,
    })

    expect(payload).toEqual({
      fields: { name: '张三' },
      text_layer_data_url: 'data:image/png;base64,aaa',
      page_text_layers: { '0': 'data:image/png;base64,aaa' },
      record_id: 12,
      paper_texture: true,
    })
    expect(payload).not.toHaveProperty('save_only')
  })

  it('未指定记录时 record_id 为空', () => {
    const payload = buildSignPayload({
      fields: {},
      textLayerDataURL: '',
      pageTextLayers: {},
    })

    expect(payload.record_id).toBeUndefined()
    expect(payload.paper_texture).toBe(true)
  })
})
