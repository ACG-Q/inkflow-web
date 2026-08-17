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
}

export interface Rule {
  id: string
  type: string
  name?: string
  target?: string
  targets?: string[]
  groups?: string[][]
  source?: string
  condition?: string
  value?: any
  action?: string
  direction?: string
  transform?: string
  operation?: string
  operand?: number
  format?: string
  defaultValue?: any
  validationType?: string
  minLength?: number
  maxLength?: number
  pattern?: string
}

export interface Template {
  id: number
  name: string
  created_at?: string
  bg_image_url: string
  width: number
  height: number
  controls: Control[]
  rules: Rule[]
}

export interface SigningRecord {
  id: number
  template_id: number
  template_name: string
  fields: Record<string, any>
  image_url: string
  ip: string
  created_at: string
}

export interface FontItem {
  id: string
  display_name: string
  file: string
  created_at?: string
}

export interface AdminStats {
  template_count: number
  record_count: number
  fonts_count: number
}