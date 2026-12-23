export type ControlType = 'textbox' | 'checkbox'

export interface Control {
  id: string
  label: string
  type: ControlType
  x: number
  y: number
  width: number
  height: number
  fontSize?: number
  fontFamily?: string
  defaultText?: string
  pageId?: number
  required?: boolean
  checkSize?: number
}

export interface TemplatePage {
  id: number
  page_index: number
  name: string
  bg_image_url: string
  width: number
  height: number
}

export interface Rule {
  id: string
  type: string
  name?: string
  target?: string
  targets?: string[]
  defaultTarget?: string
  source?: string
  condition?: string
  value?: any
  action?: string
  direction?: string
  transform?: string
  format?: string
  defaultValue?: any
  validationType?: string
  minLength?: number
  maxLength?: number
  pattern?: string
  config?: Record<string, any>
}

export interface Template {
  id: number
  name: string
  created_at?: string
  bg_image_url: string
  width: number
  height: number
  pages?: TemplatePage[]
  pageCount?: number
  controls: Control[]
  rules: Rule[]
}

export interface SigningRecord {
  id: number
  template_id: number
  template_name: string
  fields: Record<string, any>
  image_url: string
  image_urls?: string[]
  ip: string
  created_at: string
}

export interface FontItem {
  id: string
  display_name: string
  file: string
  created_at?: string
}

export interface FontBatchItem {
  id?: number
  filename?: string
  display_name?: string
  original_filename: string
  reason?: string
}

export interface FontBatchReport {
  uploaded: FontBatchItem[]
  duplicates: FontBatchItem[]
  failed: FontBatchItem[]
}

export interface AdminStats {
  template_count: number
  record_count: number
  fonts_count: number
}

export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

export interface PageData<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface PageResult<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface GoControl {
  id: string
  label: string
  type: ControlType
  x: number
  y: number
  width: number
  height: number
  font_size: number
  font_family: string
  required: boolean
  preview_text: string
  check_size: number
  page_id?: number
}

export interface GoTemplatePage {
  id: number
  page_index: number
  name: string
  bg_image: string
  width: number
  height: number
}

export interface GoRule {
  id: string
  type: string
  name?: string
  target?: string
  targets?: string[]
  defaultTarget?: string
  default_target?: string
  source?: string
  condition?: string
  value?: any
  action?: string
  direction?: string
  transform?: string
  format?: string
  defaultValue?: any
  validationType?: string
  minLength?: number
  maxLength?: number
  pattern?: string
  config?: Record<string, any>
}

export interface GoTemplateListItem {
  id: number
  name: string
  bg_image?: string
  page_count?: number
  created_at: string
}

export interface GoTemplate {
  id: number
  name: string
  bg_image: string
  width: number
  height: number
  created_at: string
  pages?: GoTemplatePage[]
  controls: GoControl[]
  rules: GoRule[]
}

export interface GoFont {
  id: number
  filename: string
  display_name: string
  original_filename: string
  created_at: string
}

export interface GoRecord {
  id: number
  template_id: number
  template_name: string
  fields_data: string
  image_url: string
  image_urls?: string[]
  ip: string
  created_at: string
}

export interface GoStats {
  template_count: number
  record_count: number
  font_count: number
}