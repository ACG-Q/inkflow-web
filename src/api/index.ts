import type {
  AdminStats,
  ApiResponse,
  Control,
  FontBatchReport,
  FontItem,
  GoControl,
  GoFont,
  GoRecord,
  GoRule,
  GoStats,
  GoTemplate,
  GoTemplateListItem,
  PageData,
  Rule,
  SigningRecord,
  Template,
} from '@/types'

const BASE = '/api'
const TOKEN_KEY = 'inkflow_token'

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export function hasValidToken(): boolean {
  const token = getAuthToken()
  if (!token) return false
  try {
    const payload = JSON.parse(atob(token.split('.')[1])) as { exp?: number }
    return !payload.exp || payload.exp * 1000 > Date.now()
  } catch {
    return false
  }
}

function redirectToLogin(): void {
  clearAuthToken()
  const path = window.location.pathname
  if (path.startsWith('/admin') && !path.startsWith('/admin/login')) {
    window.location.href = '/admin/login'
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers)
  const token = getAuthToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options?.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`${BASE}${url}`, { ...options, headers })
  const body = (await res.json().catch(() => ({}))) as ApiResponse<T>

  if (res.status === 401) {
    redirectToLogin()
    throw new Error(body.message || '登录已过期，请重新登录')
  }
  if (!res.ok || body.code !== 0) {
    throw new Error(body.message || `请求失败: ${res.status}`)
  }
  return body.data
}

const stripStatic = (url: string) => url.replace(/^\/static\//, '')
const bgToUrl = (bg: string) => (bg ? `/static/${stripStatic(bg)}` : '')

function fromGoControl(c: GoControl): Control {
  return {
    id: c.id,
    label: c.label,
    type: c.type,
    x: c.x,
    y: c.y,
    width: c.width,
    height: c.height,
    fontSize: c.font_size || undefined,
    fontFamily: c.font_family || undefined,
    defaultText: c.preview_text || undefined,
  }
}

function toGoControl(c: Control): GoControl {
  return {
    id: c.id,
    label: c.label,
    type: c.type,
    x: c.x,
    y: c.y,
    width: c.width,
    height: c.height,
    font_size: c.fontSize || 0,
    font_family: c.fontFamily || '',
    required: false,
    preview_text: c.defaultText || '',
    check_size: 0,
  }
}

function fromGoRule(g: GoRule): Rule {
  const r: Rule = { id: g.id, type: g.type, name: g.name, target: g.target }
  const c = g.config || {}
  switch (g.type) {
    case 'validation':
      r.validationType = c.validation_type || 'text'
      if (c.min_length != null) r.minLength = c.min_length
      if (c.max_length != null) r.maxLength = c.max_length
      if (c.pattern) r.pattern = c.pattern
      break
    case 'default_value':
      r.defaultValue = c.default_value
      break
    case 'mutual_exclusion':
      r.targets = c.targets
      break
    case 'group_exclusion':
      r.groups = c.groups
      break
    case 'trigger':
      r.source = c.source
      r.condition = c.condition
      if (c.value !== undefined) r.value = c.value
      r.action = c.action
      break
    case 'value_sync':
      r.source = c.source
      r.direction = c.direction
      if (c.transform) r.transform = c.transform
      break
    case 'arithmetic':
      r.source = c.source
      r.operation = c.operation
      if (c.operand !== undefined) r.operand = c.operand
      break
    case 'auto_fill':
      r.source = c.source
      if (c.format) r.format = c.format
      break
  }
  return r
}

function toGoRule(r: Rule): GoRule {
  const cfg: Record<string, any> = {}
  switch (r.type) {
    case 'validation':
      cfg.validation_type = r.validationType || 'text'
      if (r.minLength != null) cfg.min_length = r.minLength
      if (r.maxLength != null) cfg.max_length = r.maxLength
      if (r.pattern) cfg.pattern = r.pattern
      break
    case 'default_value':
      cfg.default_value = r.defaultValue
      break
    case 'mutual_exclusion':
      cfg.targets = r.targets || []
      break
    case 'group_exclusion':
      cfg.groups = r.groups || []
      break
    case 'trigger':
      cfg.source = r.source || ''
      cfg.condition = r.condition || 'checked'
      if (r.value !== undefined && r.value !== null) cfg.value = r.value
      cfg.action = r.action || 'show'
      break
    case 'value_sync':
      cfg.source = r.source || ''
      cfg.direction = r.direction || 'one_way'
      if (r.transform) cfg.transform = r.transform
      break
    case 'arithmetic':
      cfg.source = r.source || ''
      cfg.operation = r.operation || 'add'
      if (r.operand != null) cfg.operand = r.operand
      break
    case 'auto_fill':
      cfg.source = r.source || ''
      if (r.format) cfg.format = r.format
      break
  }
  return { id: r.id, type: r.type, name: r.name || '', target: r.target || '', config: cfg }
}

function fromGoTemplate(t: GoTemplate): Template {
  return {
    id: t.id,
    name: t.name,
    created_at: t.created_at,
    bg_image_url: bgToUrl(t.bg_image),
    width: t.width,
    height: t.height,
    controls: (t.controls || []).map(fromGoControl),
    rules: (t.rules || []).map(fromGoRule),
  }
}

function fromGoRecord(r: GoRecord): SigningRecord {
  let fields: Record<string, any> = {}
  try {
    fields = r.fields_data ? JSON.parse(r.fields_data) : {}
  } catch (err) {
    console.warn('记录字段解析失败', r.id, err)
  }
  return {
    id: r.id,
    template_id: r.template_id,
    template_name: r.template_name,
    fields,
    image_url: r.image_url,
    ip: r.ip,
    created_at: r.created_at,
  }
}

function fromGoFont(f: GoFont): FontItem {
  return {
    id: String(f.id),
    display_name: f.display_name,
    file: f.filename,
    created_at: f.created_at,
  }
}

const jsonBody = (data: unknown) => JSON.stringify(data)

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string }>('/auth/login', {
      method: 'POST',
      body: jsonBody({ username, password }),
    }),
  setToken: (t: string | null) => {
    if (t) localStorage.setItem(TOKEN_KEY, t)
    else localStorage.removeItem(TOKEN_KEY)
  },
  me: () => request<{ username: string }>('/auth/me'),

  listTemplates: () =>
    request<PageData<GoTemplateListItem>>('/templates?page=1&page_size=100').then(
      d => d.items.map((it: GoTemplateListItem): Template => ({
        id: it.id,
        name: it.name,
        created_at: it.created_at,
        bg_image_url: '',
        width: 0,
        height: 0,
        controls: [],
        rules: [],
      })),
    ),
  createTemplate: (name: string) =>
    request<{ id: number }>('/templates', { method: 'POST', body: jsonBody({ name }) }),
  getTemplate: (id: number | string) =>
    request<GoTemplate>(`/templates/${encodeURIComponent(id)}`).then(fromGoTemplate),
  updateTemplate: (id: number | string, data: Partial<Template>) => {
    const go: Record<string, unknown> = {}
    if (data.name !== undefined) go.name = data.name
    if (data.width !== undefined) go.width = data.width
    if (data.height !== undefined) go.height = data.height
    if (data.bg_image_url !== undefined) go.bg_image = stripStatic(data.bg_image_url)
    if (data.controls !== undefined) go.controls = data.controls.map(toGoControl)
    if (data.rules !== undefined) go.rules = data.rules.map(toGoRule)
    return request<null>(`/templates/${encodeURIComponent(id)}`, { method: 'PUT', body: jsonBody(go) })
  },
  deleteTemplate: (id: number | string) =>
    request<null>(`/templates/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  uploadTemplateFile: (id: number | string, file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<{ bg_image: string; all_pages?: string[] }>(
      `/templates/${encodeURIComponent(id)}/upload`, { method: 'POST', body: fd },
    ).then(d => ({
      bg_image_url: bgToUrl(d.bg_image),
      width: 0,
      height: 0,
      all_pages: d.all_pages,
    }))
  },
  exportTemplate: async (id: number | string): Promise<{ blob: Blob; filename: string }> => {
    const headers = new Headers()
    const token = getAuthToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    const res = await fetch(`${BASE}/templates/${encodeURIComponent(id)}/export`, { headers })
    if (res.status === 401) {
      redirectToLogin()
      throw new Error('登录已过期，请重新登录')
    }
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as ApiResponse<unknown>
      throw new Error(body.message || `导出失败: ${res.status}`)
    }
    const blob = await res.blob()
    const disposition = res.headers.get('Content-Disposition') || ''
    const match = disposition.match(/filename="?([^";]+)/)
    return { blob, filename: match ? match[1] : `template_${id}.zip` }
  },
  importTemplate: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<{ id: number; name: string }>('/templates/import', { method: 'POST', body: fd })
  },
  signTemplate: (id: number | string, data: { fields: Record<string, any>; text_layer_data_url: string }) =>
    request<{ image_url: string }>(`/templates/${encodeURIComponent(id)}/sign`, {
      method: 'POST',
      body: jsonBody({
        fields_data: data.fields,
        effect_preset: 'light',
        text_layer_data: data.text_layer_data_url,
      }),
    }),
  listRecords: () =>
    request<PageData<GoRecord>>('/records?page=1&page_size=100').then(
      d => d.items.map(fromGoRecord),
    ),
  deleteRecord: (id: number | string) =>
    request<null>(`/records/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listFonts: () => request<GoFont[]>('/fonts').then(list => list.map(fromGoFont)),
  uploadFont: (file: File, displayName: string) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<{ id: number }>('/fonts', { method: 'POST', body: fd }).then(d => ({
      id: String(d.id),
      display_name: displayName || '字体',
    }))
  },
  uploadFonts: (files: File[]) => {
    const fd = new FormData()
    files.forEach(f => fd.append('files', f))
    return request<FontBatchReport>('/fonts/batch', { method: 'POST', body: fd })
  },
  updateFont: (id: number | string, displayName: string) =>
    request<null>(`/fonts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: jsonBody({ display_name: displayName }),
    }),
  deleteFont: (id: number | string) =>
    request<null>(`/fonts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getStats: () => request<GoStats>('/admin/stats').then(
    (s): AdminStats => ({
      template_count: s.template_count,
      record_count: s.record_count,
      fonts_count: s.font_count,
    }),
  ),
  getHandwritingSettings: () => request<Record<string, any>>('/settings/handwriting'),
  updateHandwritingSettings: (data: Record<string, any>) =>
    request<null>('/settings/handwriting', { method: 'PUT', body: jsonBody(data) }),
  getFontBatchLimit: () =>
    request<{ limit: number }>('/settings/font_batch_limit').then(d => d.limit),
  updateFontBatchLimit: (limit: number) =>
    request<null>('/settings/font_batch_limit', { method: 'PUT', body: jsonBody({ limit }) }),
}
