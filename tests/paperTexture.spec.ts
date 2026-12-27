import { describe, expect, it } from 'vitest'
import { paperTextureUrl } from '@/api'

describe('纸张纹理地址', () => {
  it('按页面尺寸生成稳定的后端纹理地址', () => {
    expect(paperTextureUrl(800, 1100)).toBe('/api/paper-texture?w=800&h=1100&v=1')
    expect(paperTextureUrl(800.4, 1099.6)).toBe('/api/paper-texture?w=800&h=1100&v=1')
  })
})
