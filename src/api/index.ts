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
  GoTemplatePage,
  PageData,
  PageResult,
  Rule,
  SigningRecord,
  Template,
  TemplatePage,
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

export function tokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1])) as { exp?: number }
    return !!payload.exp && payload.exp * 1000 < Date.now()
  } catch {
    return true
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

export function paperTextureUrl(width: number, height: number): string {
  return `${BASE}/paper-texture?w=${Math.round(width)}&h=${Math.round(height)}&v=1`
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
    fontSize: c.font_size ?? undefined,
    fontFamily: c.font_family ?? undefined,
    defaultText: c.preview_text ?? undefined,
    pageId: c.page_id ?? undefined,
    required: c.required,
    checkSize: c.check_size ?? undefined,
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
    font_size: c.fontSize ?? 0,
    font_family: c.fontFamily ?? '',
    required: !!c.required,
    preview_text: c.defaultText || '',
    check_size: c.checkSize ?? 0,
    page_id: c.pageId ?? 0,
  }
}

function fromGoTemplatePage(p: GoTemplatePage): TemplatePage {
  return {
    id: p.id,
    page_index: p.page_index,
    name: p.name,
    bg_image_url: bgToUrl(p.bg_image),
    width: p.width,
    height: p.height,
  }
}

function toGoTemplatePage(p: TemplatePage): GoTemplatePage {
  return {
    id: p.id,
    page_index: p.page_index,
    name: p.name,
    bg_image: stripStatic(p.bg_image_url || ''),
    width: p.width,
    height: p.height,
  }
}

function fromGoRule(g: GoRule): Rule {
  const cfg = (g.config ?? {}) as Record<string, any>
  const r: Rule = {
    id: g.id,
    type: g.type,
    name: g.name || cfg.name,
    target: g.target || cfg.target || '',
    config: cfg,
  }
  if (g.config == null && g.type === 'mutual_exclusion') {
    console.warn(`[规则引擎] 规则 ${g.id} 的 config 为 null，互斥数据丢失，请在管理端重新保存模板`)
  }
  switch (g.type) {
    case 'validation':
      r.validationType = cfg.validationType || g.validationType || 'text'
      if (cfg.minLength != null) r.minLength = cfg.minLength
      else if (g.minLength != null) r.minLength = g.minLength
      if (cfg.maxLength != null) r.maxLength = cfg.maxLength
      else if (g.maxLength != null) r.maxLength = g.maxLength
      if (cfg.pattern) r.pattern = cfg.pattern
      else if (g.pattern) r.pattern = g.pattern
      break
    case 'default_value':
      r.defaultValue = cfg.defaultValue ?? cfg.default_value ?? g.defaultValue
      break
    case 'mutual_exclusion':
      r.targets = cfg.targets || g.targets
      const dt = cfg.defaultTarget || cfg.default_target || g.defaultTarget || g.default_target
      if (dt) r.defaultTarget = dt
      break
    case 'trigger':
      r.source = cfg.source || g.source || ''
      r.condition = cfg.condition || g.condition || 'checked'
      if (cfg.value !== undefined) r.value = cfg.value
      else if (g.value !== undefined) r.value = g.value
      r.action = cfg.action || g.action || 'show'
      break
    case 'value_sync':
      r.source = cfg.source || g.source || ''
      r.direction = cfg.direction || g.direction || 'one_way'
      if (cfg.transform) r.transform = cfg.transform
      else if (g.transform) r.transform = g.transform
      break
    case 'auto_fill':
      r.source = cfg.source || g.source || ''
      if (cfg.format) r.format = cfg.format
      else if (g.format) r.format = g.format
      break
  }
  return r
}

function toGoRule(r: Rule): GoRule {
  const cfg: Record<string, any> = {}
  switch (r.type) {
    case 'validation':
      cfg.validationType = r.validationType || 'text'
      if (r.minLength != null) cfg.minLength = r.minLength
      if (r.maxLength != null) cfg.maxLength = r.maxLength
      if (r.pattern) cfg.pattern = r.pattern
      break
    case 'default_value':
      cfg.defaultValue = r.defaultValue
      break
    case 'mutual_exclusion':
      cfg.targets = r.targets || []
      if (r.defaultTarget) cfg.defaultTarget = r.defaultTarget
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
    case 'auto_fill':
      cfg.source = r.source || ''
      if (r.format) cfg.format = r.format
      break
  }
  return {
    id: r.id,
    type: r.type,
    name: r.name || '',
    target: r.target || '',
    config: cfg,
  }
}

function fromGoTemplate(t: GoTemplate): Template {
  const pages = (t.pages || []).map(fromGoTemplatePage)
  return {
    id: t.id,
    name: t.name,
    created_at: t.created_at,
    bg_image_url: bgToUrl(t.bg_image),
    width: t.width,
    height: t.height,
    pages: pages.length ? pages : undefined,
    pageCount: pages.length || 1,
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
  const imageUrls = Array.isArray(r.image_urls) && r.image_urls.length
    ? r.image_urls
    : (r.image_url ? [r.image_url] : [])
  return {
    id: r.id,
    template_id: r.template_id,
    template_name: r.template_name,
    fields,
    image_url: r.image_url,
    image_urls: imageUrls,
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

function mapPage<Go, T>(data: PageData<Go>, map: (item: Go) => T): PageResult<T> {
  return {
    items: data.items.map(map),
    total: data.total,
    page: data.page,
    pageSize: data.page_size,
  }
}

const fromGoTemplateListItem = (it: GoTemplateListItem): Template => ({
  id: it.id,
  name: it.name,
  created_at: it.created_at,
  bg_image_url: it.bg_image ? bgToUrl(it.bg_image) : '',
  width: 0,
  height: 0,
  pageCount: it.page_count && it.page_count > 0 ? it.page_count : 1,
  controls: [],
  rules: [],
})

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

  listTemplates: (page = 1, pageSize = 20, keyword = ''): Promise<PageResult<Template>> => {
    const query = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    })
    if (keyword.trim()) query.set('keyword', keyword.trim())
    return request<PageData<GoTemplateListItem>>(`/templates?${query.toString()}`).then(
      d => mapPage(d, fromGoTemplateListItem),
    )
  },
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
    if (data.pages !== undefined) go.pages = data.pages.map(toGoTemplatePage)
    if (data.controls !== undefined) go.controls = data.controls.map(toGoControl)
    if (data.rules !== undefined) go.rules = data.rules.map(toGoRule)
    return request<null>(`/templates/${encodeURIComponent(id)}`, { method: 'PUT', body: jsonBody(go) })
  },
  deleteTemplate: (id: number | string) =>
    request<null>(`/templates/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  uploadTemplateFile: (id: number | string, file: File, append = false) => {
    const fd = new FormData()
    fd.append('file', file)
    if (append) fd.append('append', '1')
    return request<{
      bg_image: string
      pages?: GoTemplatePage[]
      all_pages?: string[]
    }>(
      `/templates/${encodeURIComponent(id)}/upload`, { method: 'POST', body: fd },
    ).then((d) => {
      const pages = (d.pages || []).map(fromGoTemplatePage)
      return {
        bg_image_url: bgToUrl(d.bg_image),
        width: pages[0]?.width ?? 0,
        height: pages[0]?.height ?? 0,
        pages,
        all_pages: d.all_pages,
      }
    })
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
    const utf8Match = disposition.match(/filename\*=UTF-8''(.+)/)
    if (utf8Match) {
      return { blob, filename: decodeURIComponent(utf8Match[1]) }
    }
    const match = disposition.match(/filename="?([^";]+)/)
    return { blob, filename: match ? match[1] : `template_${id}.zip` }
  },
  importTemplate: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<{ id: number; name: string }>('/templates/import', { method: 'POST', body: fd })
  },
  signTemplate: (
    id: number | string,
    data: {
      fields: Record<string, any>
      text_layer_data_url?: string
      page_text_layers?: Record<string, string>
      record_id?: number
      save_only?: boolean
      paper_texture?: boolean
    },
  ) =>
    request<{ image_url?: string; image_urls?: string[]; record_id?: number }>(
      `/templates/${encodeURIComponent(id)}/sign`, {
        method: 'POST',
        body: jsonBody({
          fields_data: data.fields,
          text_layer_data: data.text_layer_data_url ?? '',
          page_text_layers: data.page_text_layers,
          record_id: data.record_id,
          save_only: data.save_only || undefined,
          paper_texture: data.paper_texture || undefined,
        }),
      },
    ),
  listRecords: (page = 1, pageSize = 20, sort = 'time_desc'): Promise<PageResult<SigningRecord>> => {
    const query = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
      sort,
    })
    return request<PageData<GoRecord>>(`/records?${query.toString()}`).then(
      d => mapPage(d, fromGoRecord),
    )
  },
  getRecord: (id: number | string) =>
    request<GoRecord>(`/records/${encodeURIComponent(id)}`).then(fromGoRecord),
  deleteRecord: (id: number | string) =>
    request<null>(`/records/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  listFonts: (page = 1, pageSize = 20): Promise<PageResult<FontItem>> => {
    const query = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    })
    return request<PageData<GoFont>>(`/fonts?${query.toString()}`).then(
      d => mapPage(d, fromGoFont),
    )
  },
  listAllFonts: async (): Promise<FontItem[]> => {
    const pageSize = 100
    const first = await api.listFonts(1, pageSize)
    const items = [...first.items]
    const pages = Math.ceil(first.total / pageSize)
    for (let page = 2; page <= pages; page++) {
      const next = await api.listFonts(page, pageSize)
      if (!next.items.length) break
      items.push(...next.items)
    }
    return items
  },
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
