function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function sanitizeFilenamePart(input: string, fallback = 'file'): string {
  const cleaned = input
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
  return cleaned || fallback
}

export function buildRecordDownloadName(
  templateName: string,
  createdAt: string | number | Date,
  recordId?: number,
): string {
  const base = sanitizeFilenamePart(templateName || '签署文件', '签署文件')
  const raw = typeof createdAt === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(createdAt)
    ? createdAt.replace(' ', 'T')
    : createdAt
  const date = raw instanceof Date ? raw : new Date(raw)

  let stamp = ''
  if (!Number.isNaN(date.getTime())) {
    stamp = `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}_${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`
  }

  const idSuffix = recordId !== undefined && recordId !== null ? `_${recordId}` : ''
  return `${base}${stamp ? `_${stamp}` : ''}${idSuffix}.png`
}
