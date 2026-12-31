import type { SigningRecord } from '@/types'

export interface ZipEntryInput {
  name: string
  data: Uint8Array
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    }
    table[i] = c >>> 0
  }
  return table
})()

function crc32(data: Uint8Array): number {
  let crc = 0xFFFFFFFF
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8)
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

function writeU16(view: DataView, offset: number, value: number) {
  view.setUint16(offset, value, true)
}

function writeU32(view: DataView, offset: number, value: number) {
  view.setUint32(offset, value >>> 0, true)
}

/** Create an uncompressed ZIP archive containing the given UTF-8 named files. */
export function createZipBytes(entries: ZipEntryInput[]): Uint8Array {
  const encoder = new TextEncoder()
  const prepared = entries.map((entry) => {
    const nameBytes = encoder.encode(entry.name)
    return { nameBytes, data: entry.data, crc: crc32(entry.data) }
  })
  let localSize = 0
  let centralSize = 0
  for (const item of prepared) {
    localSize += 30 + item.nameBytes.length + item.data.length
    centralSize += 46 + item.nameBytes.length
  }
  const total = localSize + centralSize + 22
  const out = new Uint8Array(total)
  const view = new DataView(out.buffer)
  let offset = 0
  const localOffsets: number[] = []

  for (const item of prepared) {
    localOffsets.push(offset)
    writeU32(view, offset, 0x04034b50)
    writeU16(view, offset + 4, 20)
    writeU16(view, offset + 6, 0x0800)
    writeU16(view, offset + 8, 0)
    writeU16(view, offset + 10, 0)
    writeU16(view, offset + 12, 0)
    writeU32(view, offset + 14, item.crc)
    writeU32(view, offset + 18, item.data.length)
    writeU32(view, offset + 22, item.data.length)
    writeU16(view, offset + 26, item.nameBytes.length)
    writeU16(view, offset + 28, 0)
    out.set(item.nameBytes, offset + 30)
    out.set(item.data, offset + 30 + item.nameBytes.length)
    offset += 30 + item.nameBytes.length + item.data.length
  }

  const centralStart = offset
  prepared.forEach((item, index) => {
    writeU32(view, offset, 0x02014b50)
    writeU16(view, offset + 4, 20)
    writeU16(view, offset + 6, 20)
    writeU16(view, offset + 8, 0x0800)
    writeU16(view, offset + 10, 0)
    writeU16(view, offset + 12, 0)
    writeU16(view, offset + 14, 0)
    writeU32(view, offset + 16, item.crc)
    writeU32(view, offset + 20, item.data.length)
    writeU32(view, offset + 24, item.data.length)
    writeU16(view, offset + 28, item.nameBytes.length)
    writeU16(view, offset + 30, 0)
    writeU16(view, offset + 32, 0)
    writeU16(view, offset + 34, 0)
    writeU16(view, offset + 36, 0)
    writeU32(view, offset + 38, 0)
    writeU32(view, offset + 42, localOffsets[index])
    out.set(item.nameBytes, offset + 46)
    offset += 46 + item.nameBytes.length
  })

  writeU32(view, offset, 0x06054b50)
  writeU16(view, offset + 4, 0)
  writeU16(view, offset + 6, 0)
  writeU16(view, offset + 8, prepared.length)
  writeU16(view, offset + 10, prepared.length)
  writeU32(view, offset + 12, centralSize)
  writeU32(view, offset + 16, centralStart)
  writeU16(view, offset + 20, 0)
  return out
}

export function recordImageUrls(record: Pick<SigningRecord, 'image_url' | 'image_urls'>): string[] {
  const urls = Array.isArray(record.image_urls)
    ? record.image_urls.filter(u => typeof u === 'string' && u.length > 0)
    : []
  if (urls.length > 0) return urls
  return record.image_url ? [record.image_url] : []
}

export function recordPageCount(record: Pick<SigningRecord, 'image_url' | 'image_urls'>): number {
  return Math.max(1, recordImageUrls(record).length)
}

export function zipDownloadName(pngName: string): string {
  return pngName.replace(/\.png$/i, '') + '.zip'
}

function pageZipEntryName(pngName: string, index: number): string {
  return pngName.replace(/\.png$/i, '') + `_p${index + 1}.png`
}

export interface ImageBundleResult {
  blob: Blob
  filename: string
  multi: boolean
}

export async function buildImagesBundle(
  urls: string[],
  pngName: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ImageBundleResult> {
  if (urls.length === 0) {
    throw new Error('该记录暂无签署图片，请返回签署页重新保存生成')
  }
  if (urls.length === 1) {
    const res = await fetchImpl(urls[0])
    if (!res.ok) throw new Error('下载图片失败')
    return { blob: await res.blob(), filename: pngName, multi: false }
  }
  const responses = await Promise.all(urls.map(async (url, i) => {
    const res = await fetchImpl(url)
    if (!res.ok) throw new Error(`下载第 ${i + 1} 页失败`)
    return res
  }))
  const buffers = await Promise.all(responses.map(res => res.arrayBuffer()))
  const entries: ZipEntryInput[] = buffers.map((buffer, i) => ({
    name: pageZipEntryName(pngName, i),
    data: new Uint8Array(buffer),
  }))
  const bytes = createZipBytes(entries)
  return {
    blob: new Blob([bytes.buffer as ArrayBuffer], { type: 'application/zip' }),
    filename: zipDownloadName(pngName),
    multi: true,
  }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const href = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}

export async function downloadRecordImages(
  record: SigningRecord,
  pngName: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ImageBundleResult> {
  return buildImagesBundle(recordImageUrls(record), pngName, fetchImpl)
}
