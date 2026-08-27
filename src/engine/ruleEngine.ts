export interface ControlView {
  id: string
  label: string
  type: 'textbox' | 'checkbox'
  required?: boolean
  validation?: { type: string; minLength?: number; maxLength?: number; pattern?: string }
}

export interface Rule {
  id: string
  type: string
  name?: string
  target: string
  config: Record<string, any>
}

export interface RuleEngineContext {
  getValue(ctrlId: string): any
  setValue(ctrlId: string, value: any, skipEvent?: boolean): void
  getControl(ctrlId: string): ControlView | undefined
  getControlInput(ctrlId: string): { type: string } | null
  getGroupDisplay(ctrlId: string): 'block' | 'none'
  setGroupDisplay(ctrlId: string, display: 'block' | 'none'): void
  setDisabled(ctrlId: string, disabled: boolean): void
}

export function mergeRulesToControls(controls: ControlView[], rulesList: Rule[]): void {
  controls.forEach(ctrl => {
    ctrl.required = false
    ctrl.validation = undefined
  })

  rulesList.forEach(rule => {
    if (rule.type === 'required') {
      const target = controls.find(c => c.id === rule.target)
      if (target) target.required = true
    } else if (rule.type === 'validation') {
      const target = controls.find(c => c.id === rule.target)
      if (target && target.type === 'textbox') {
        target.validation = {
          type: rule.config.validationType || 'text',
          minLength: rule.config.minLength,
          maxLength: rule.config.maxLength,
          pattern: rule.config.pattern
        }
      }
    }
  })
}

export function validateField(ctrl: ControlView, value: any): string[] {
  const errors: string[] = []
  const label = ctrl.label || ctrl.id

  if (ctrl.required && (value === undefined || value === null || value === '' || (ctrl.type === 'checkbox' && !value))) {
    errors.push(`【${label}】为必填项`)
    return errors
  }
  if (value === undefined || value === null || value === '') return errors

  if (ctrl.type === 'textbox' && ctrl.validation) {
    const validation = ctrl.validation
    const type = validation.type
    const strVal = String(value).trim()

    if (validation.minLength && strVal.length < validation.minLength) {
      errors.push(`【${label}】长度不能小于 ${validation.minLength} 个字符`)
    }
    if (validation.maxLength && strVal.length > validation.maxLength) {
      errors.push(`【${label}】长度不能大于 ${validation.maxLength} 个字符`)
    }

    if (type === 'number') {
      if (!/^\d+$/.test(strVal)) errors.push(`【${label}】必须为数字`)
    } else if (type === 'phone') {
      if (!/^1[3-9]\d{9}$/.test(strVal)) errors.push(`【${label}】手机号格式不正确`)
    } else if (type === 'idcard') {
      if (!/^[1-9]\d{5}(18|19|20)?\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/.test(strVal)) {
        errors.push(`【${label}】身份证号格式不正确`)
      }
    } else if (type === 'regex' && validation.pattern) {
      try {
        const regex = new RegExp(validation.pattern)
        if (!regex.test(strVal)) errors.push(`【${label}】格式不正确`)
      } catch (e) {
        console.warn(`正则表达式无效: ${validation.pattern}`)
      }
    }
  }
  return errors
}

export function applyTransform(value: any, transform: string): any {
  if (!transform) return value
  const num = parseFloat(value)
  if (isNaN(num)) return value
  try {
    if (transform.startsWith('add(')) {
      const addVal = parseFloat(transform.match(/add\(([^)]+)\)/)?.[1] || '0')
      return num + addVal
    } else if (transform.startsWith('multiply(')) {
      const mulVal = parseFloat(transform.match(/multiply\(([^)]+)\)/)?.[1] || '1')
      return num * mulVal
    }
  } catch (e) {
    console.warn('变换解析失败', e)
  }
  return value
}

export function getAutoFillValue(source: string, format: string): string | number {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')

  switch (source) {
    case 'system.date':
      if (format === 'YYYY-MM-DD') return `${year}-${month}-${day}`
      if (format === 'YYYY年MM月DD日') return `${year}年${month}月${day}日`
      if (format === 'MM/DD/YYYY') return `${month}/${day}/${year}`
      return `${year}-${month}-${day}`
    case 'system.time':
      if (format === 'HH:mm:ss') return `${hours}:${minutes}:${seconds}`
      return `${hours}:${minutes}:${seconds}`
    case 'system.datetime':
      if (format === 'YYYY-MM-DD HH:mm:ss') return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    case 'system.year':
      return String(year)
    case 'system.month':
      return month
    case 'system.day':
      return day
    default:
      return ''
  }
}

function isCheckedOrFilled(value: any): boolean {
  return value === true || (typeof value === 'string' && value.trim() !== '')
}

function applyMutualExclusion(ctx: RuleEngineContext, rule: Rule, changedId: string): void {
  const targets = rule.config.targets
  if (!targets || targets.length < 2) return
  if (!targets.includes(changedId)) return
  const changedValue = ctx.getValue(changedId)
  if (!isCheckedOrFilled(changedValue)) return

  for (const id of targets) {
    if (id === changedId) continue
    const currentVal = ctx.getValue(id)
    if (isCheckedOrFilled(currentVal)) {
      const ctrl = ctx.getControl(id)
      if (ctrl) {
        ctx.setValue(id, ctrl.type === 'checkbox' ? false : '')
      }
    }
  }
}

function applyGroupExclusion(ctx: RuleEngineContext, rule: Rule, changedId: string): void {
  const groups = rule.config.groups
  if (!groups || groups.length < 2) return
  let changedGroupIndex = -1
  for (let i = 0; i < groups.length; i++) {
    if (groups[i].includes(changedId)) {
      changedGroupIndex = i
      break
    }
  }
  if (changedGroupIndex === -1) return
  const changedValue = ctx.getValue(changedId)
  if (!isCheckedOrFilled(changedValue)) return

  for (let i = 0; i < groups.length; i++) {
    if (i === changedGroupIndex) continue
    for (const id of groups[i]) {
      const ctrl = ctx.getControl(id)
      if (ctrl) {
        ctx.setValue(id, ctrl.type === 'checkbox' ? false : '')
      }
    }
  }
}

function applyTriggerRule(ctx: RuleEngineContext, rule: Rule, changedId: string): void {
  if (rule.config.source !== changedId) return
  const sourceValue = ctx.getValue(rule.config.source)
  let conditionMet = false
  if (rule.config.condition === 'checked') {
    conditionMet = sourceValue === true
  } else if (rule.config.condition === 'notEmpty') {
    conditionMet = sourceValue && String(sourceValue).trim().length > 0
  } else if (rule.config.condition === 'valueEqual') {
    conditionMet = String(sourceValue) === String(rule.config.value)
  }

  const targetInput = ctx.getControlInput(rule.target)
  if (!targetInput) return

  if (conditionMet) {
    switch (rule.config.action) {
      case 'show':
        ctx.setGroupDisplay(rule.target, 'block')
        break
      case 'hide':
        ctx.setGroupDisplay(rule.target, 'none')
        ctx.setValue(rule.target, targetInput.type === 'checkbox' ? false : '')
        break
      case 'enable':
        ctx.setDisabled(rule.target, false)
        break
      case 'disable':
        ctx.setDisabled(rule.target, true)
        break
      case 'clear':
        ctx.setValue(rule.target, targetInput.type === 'checkbox' ? false : '')
        break
    }
  } else {
    if (rule.config.action === 'show') {
      ctx.setGroupDisplay(rule.target, 'none')
      ctx.setValue(rule.target, targetInput.type === 'checkbox' ? false : '')
    } else if (rule.config.action === 'hide') {
      ctx.setGroupDisplay(rule.target, 'block')
    } else if (rule.config.action === 'enable') {
      ctx.setDisabled(rule.target, true)
    } else if (rule.config.action === 'disable') {
      ctx.setDisabled(rule.target, false)
    }
  }
}

function applyValueSyncRule(ctx: RuleEngineContext, rule: Rule, changedId: string): void {
  if (rule.config.direction === 'one_way' && rule.config.source !== changedId) return
  if (rule.config.direction === 'two_way') {
    if (rule.config.source !== changedId && rule.target !== changedId) return
  }

  if (rule.config.direction === 'two_way' && changedId === rule.target) {
    const targetValue = ctx.getValue(rule.target)
    if (targetValue === undefined || targetValue === null || targetValue === '') {
      const srcInput = ctx.getControlInput(rule.config.source)
      if (srcInput?.type === 'checkbox') {
        ctx.setValue(rule.config.source, false)
      }
      return
    }
    const srcInput = ctx.getControlInput(rule.config.source)
    let newValue = targetValue
    if (srcInput?.type === 'checkbox' && typeof newValue !== 'boolean') {
      newValue = newValue === true || newValue === 'true' || newValue === '1'
    }
    ctx.setValue(rule.config.source, newValue)
    return
  }

  const sourceValue = ctx.getValue(rule.config.source)
  const targetInput = ctx.getControlInput(rule.target)
  const isCheckboxTarget = targetInput?.type === 'checkbox'

  if (sourceValue === undefined || sourceValue === null || sourceValue === '') {
    if (isCheckboxTarget) {
      ctx.setValue(rule.target, false)
    }
    return
  }

  let newValue = sourceValue
  if (rule.config.transform) newValue = applyTransform(sourceValue, rule.config.transform)

  if (isCheckboxTarget && typeof newValue !== 'boolean') {
    newValue = newValue === true || newValue === 'true' || newValue === '1'
  }

  ctx.setValue(rule.target, newValue)
}

function applyArithmeticRule(ctx: RuleEngineContext, rule: Rule, changedId: string): void {
  if (rule.config.source !== changedId) return
  const sourceValue = parseFloat(ctx.getValue(rule.config.source))
  if (isNaN(sourceValue)) return
  const operand = Number(rule.config.operand)
  if (isNaN(operand)) return
  let result: number
  switch (rule.config.operation) {
    case 'add': result = sourceValue + operand; break
    case 'sub': result = sourceValue - operand; break
    case 'mul': result = sourceValue * operand; break
    case 'div':
      if (operand === 0) return
      result = sourceValue / operand
      break
    default: return
  }
  ctx.setValue(rule.target, result)
}

function applyAutoFillRule(ctx: RuleEngineContext, rule: Rule): void {
  const targetValue = ctx.getValue(rule.target)
  if (targetValue !== undefined && targetValue !== null && targetValue !== '') return
  const newValue = getAutoFillValue(rule.config.source, rule.config.format)
  if (newValue !== '') ctx.setValue(rule.target, newValue)
}

export function applyAllRules(ctx: RuleEngineContext, rules: Rule[], changedId: string): void {
  for (const rule of rules) {
    switch (rule.type) {
      case 'mutual_exclusion': applyMutualExclusion(ctx, rule, changedId); break
      case 'group_exclusion': applyGroupExclusion(ctx, rule, changedId); break
      case 'trigger': applyTriggerRule(ctx, rule, changedId); break
      case 'value_sync': applyValueSyncRule(ctx, rule, changedId); break
      case 'arithmetic': applyArithmeticRule(ctx, rule, changedId); break
    }
  }
}

function applyMutualExclusionDefaults(ctx: RuleEngineContext, rules: Rule[]): void {
  for (const rule of rules) {
    if (rule.type !== 'mutual_exclusion') continue
    const targets = rule.config.targets
    const defaultTarget = rule.config.default_target
    if (!targets || targets.length < 2 || !defaultTarget || !targets.includes(defaultTarget)) continue
    const anyChecked = targets.some((id: string) => isCheckedOrFilled(ctx.getValue(id)))
    if (anyChecked) continue
    const ctrl = ctx.getControl(defaultTarget)
    if (ctrl) ctx.setValue(defaultTarget, ctrl.type === 'checkbox' ? true : '')
  }
}

export function applyInitialDefaults(ctx: RuleEngineContext, rules: Rule[]): void {
  for (const rule of rules) {
    if (rule.type === 'default_value') {
      const currentVal = ctx.getValue(rule.target)
      if (currentVal === undefined || currentVal === null || currentVal === '') {
        ctx.setValue(rule.target, rule.config.default_value)
      }
    }
  }
  applyMutualExclusionDefaults(ctx, rules)
  for (const rule of rules) {
    if (rule.type === 'auto_fill') applyAutoFillRule(ctx, rule)
  }
}