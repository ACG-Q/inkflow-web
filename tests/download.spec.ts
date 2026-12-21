import { describe, expect, it } from 'vitest'
import { buildRecordDownloadName, sanitizeFilenamePart } from '@/utils/download'

describe('下载文件名', () => {
  it('同模板不同秒数的签署生成不同文件名', () => {
    const a = buildRecordDownloadName('房屋租赁合同', '2026-07-14T20:23:10+08:00', 1)
    const b = buildRecordDownloadName('房屋租赁合同', '2026-07-14T20:23:11+08:00', 2)
    expect(a).not.toBe(b)
    expect(a).toMatch(/^房屋租赁合同_\d{8}_\d{6}_1\.png$/)
  })

  it('同模板同一秒内不同记录凭 record id 区分', () => {
    const date = new Date(2026, 6, 14, 20, 23, 10)
    expect(buildRecordDownloadName('协议', date, 12)).toBe('协议_20260714_202310_12.png')
    expect(buildRecordDownloadName('协议', date, 13)).toBe('协议_20260714_202310_13.png')
  })

  it('清理文件名中的非法字符并回退空名称', () => {
    expect(buildRecordDownloadName('a/b:c*?', new Date(2026, 0, 2, 3, 4, 5))).toBe('a_b_c___20260102_030405.png')
    expect(sanitizeFilenamePart('   ', 'fallback')).toBe('fallback')
  })

  it('无效时间仍保留模板名和记录编号', () => {
    expect(buildRecordDownloadName('协议', 'not-a-date', 7)).toBe('协议_7.png')
  })
})
