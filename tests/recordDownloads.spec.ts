import { describe, expect, it, vi } from 'vitest'
import {
  buildImagesBundle,
  createZipBytes,
  zipDownloadName,
  recordImageUrls,
  recordPageCount,
} from '@/utils/recordDownloads'

describe('签署记录多页下载', () => {
  it('旧记录回退 image_url 单页，新记录使用 image_urls', () => {
    expect(recordImageUrls({ image_url: '/static/output/a.png' })).toEqual(['/static/output/a.png'])
    expect(recordImageUrls({
      image_url: '/static/output/a.png',
      image_urls: ['/static/output/a.png', '/static/output/b.png'],
    })).toEqual(['/static/output/a.png', '/static/output/b.png'])
    expect(recordPageCount({ image_url: '/static/output/a.png' })).toBe(1)
    expect(recordPageCount({
      image_url: '',
      image_urls: ['/static/output/a.png', '/static/output/b.png'],
    })).toBe(2)
  })

  it('ZIP 文件名由 PNG 文件名改为 .zip', () => {
    expect(zipDownloadName('协议_20260714_202310_12.png')).toBe('协议_20260714_202310_12.zip')
  })

  it('打包为可识别的未压缩 ZIP 且包含两页文件', () => {
    const bytes = createZipBytes([
      { name: 'a_p1.png', data: new Uint8Array([1, 2, 3]) },
      { name: 'a_p2.png', data: new Uint8Array([4, 5]) },
    ])
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04])
    const text = new TextDecoder().decode(bytes)
    expect(text).toContain('a_p1.png')
    expect(text).toContain('a_p2.png')
  })

  it('单页下载保持 PNG，多页下载返回 ZIP', async () => {
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { status: 200 })) as any
    const single = await buildImagesBundle(['/static/output/a.png'], '协议_1.png', fetchMock)
    expect(single.filename).toBe('协议_1.png')
    expect(single.multi).toBe(false)

    const multi = await buildImagesBundle(
      ['/static/output/a.png', '/static/output/b.png'],
      '协议_1.png',
      fetchMock,
    )
    expect(multi.filename).toBe('协议_1.zip')
    expect(multi.multi).toBe(true)
    expect(multi.blob.type).toBe('application/zip')
    const bytes = new Uint8Array(await multi.blob.arrayBuffer())
    const text = new TextDecoder().decode(bytes)
    expect(text).toContain('协议_1_p1.png')
    expect(text).toContain('协议_1_p2.png')
  })

  it('无图片记录给出明确的重新保存提示', async () => {
    await expect(buildImagesBundle([], '协议_1.png')).rejects.toThrow('暂无签署图片')
  })

  it('多页下载并行发起所有图片请求', async () => {
    const resolvers: Array<() => void> = []
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => {
      resolvers.push(() => resolve(new Response(new Uint8Array([1, 2, 3]), { status: 200 })))
    })) as any

    const pending = buildImagesBundle(
      ['/static/output/a.png', '/static/output/b.png', '/static/output/c.png'],
      '协议_1.png',
      fetchMock,
    )
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(fetchMock).toHaveBeenCalledTimes(3)
    resolvers.forEach(resolve => resolve())
    const bundle = await pending
    expect(bundle.multi).toBe(true)
    const text = new TextDecoder().decode(new Uint8Array(await bundle.blob.arrayBuffer()))
    expect(text).toContain('协议_1_p1.png')
    expect(text).toContain('协议_1_p3.png')
  })
})
