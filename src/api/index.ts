import type { AdminStats, FontItem, SigningRecord, Template } from '@/types'

const BASE = '/api'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, options)
  if (!res.ok) {
    let msg = `请求失败: ${res.status}`
    const body = await res.json().catch(() => null)
    msg = body?.error || body?.errors?.join?.('\n') || msg
    throw new Error(msg)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

const jsonHeaders = { 'Content-Type': 'application/json' }

export const api = {
  listTemplates: () => request<Template[]>('/templates'),
  createTemplate: (name: string) => request<{ id: number }>('/templates', {
    method: 'POST', headers: jsonHeaders, body: JSON.stringify({ name }),
  }),
  getTemplate: (id: number | string) => request<Template>(`/templates/${encodeURIComponent(id)}`),
  updateTemplate: (id: number | string, data: Partial<Template>) =>
    request<{ id: number; status: string }>(`/templates/${encodeURIComponent(id)}`, {
      method: 'PUT', headers: jsonHeaders, body: JSON.stringify(data),
    }),
  deleteTemplate: (id: number | string) =>
    request<{ success: boolean }>(`/templates/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  uploadTemplateFile: (id: number | string, file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<{ bg_image_url: string; width: number; height: number; all_pages?: string[] }>(
      `/templates/${encodeURIComponent(id)}/upload`, { method: 'POST', body: fd },
    )
  },
  exportTemplateUrl: (id: number | string) => `${BASE}/templates/${encodeURIComponent(id)}/export`,
  importTemplate: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<{ id: number; name: string }>('/templates/import', { method: 'POST', body: fd })
  },
  signTemplate: (id: number | string, data: { fields: Record<string, any>; text_layer_data_url: string }) =>
    request<{ image_url: string }>(`/templates/${encodeURIComponent(id)}/sign`, {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify(data),
    }),
  listRecords: () => request<SigningRecord[]>('/records'),
  deleteRecord: (id: number | string) =>
    request<{ success: boolean }>(`/records/${id}`, { method: 'DELETE' }),
  listFonts: () => request<FontItem[]>('/fonts'),
  uploadFont: (file: File, displayName: string) => {
    const fd = new FormData()
    fd.append('font', file)
    if (displayName) fd.append('display_name', displayName)
    return request<{ success: boolean; id?: string; display_name?: string }>('/fonts', {
      method: 'POST', body: fd,
    })
  },
  updateFont: (id: string, displayName: string) =>
    request<{ success: boolean }>(`/fonts/${encodeURIComponent(id)}`, {
      method: 'PUT', headers: jsonHeaders, body: JSON.stringify({ display_name: displayName }),
    }),
  deleteFont: (id: string) =>
    request<{ success: boolean }>(`/fonts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getStats: () => request<AdminStats>('/admin/stats'),
}