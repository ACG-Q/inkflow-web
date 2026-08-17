import { describe, it, expect } from 'vitest'
import {
  applyAllRules,
  applyInitialDefaults,
  mergeRulesToControls,
  validateField,
  applyTransform,
  getAutoFillValue,
  type Rule,
  type RuleEngineContext,
} from '@/engine/ruleEngine'

function makeContext(controls: any[], inputs: Record<string, any> = {}) {
  const values: Record<string, any> = { ...inputs }
  const hidden = new Set<string>()
  const disabled = new Set<string>()
  const ctx: RuleEngineContext = {
    getValue: (id) => values[id],
    setValue: (id, v) => { values[id] = v },
    getControl: (id) => controls.find(c => c.id === id),
    getControlInput: (id) => {
      const c = controls.find(c => c.id === id)
      return c ? { type: c.type === 'checkbox' ? 'checkbox' : 'text' } : null
    },
    getGroupDisplay: (id) => (hidden.has(id) ? 'none' : 'block'),
    setGroupDisplay: (id, d) => { d === 'none' ? hidden.add(id) : hidden.delete(id) },
    setDisabled: (id, dis) => { dis ? disabled.add(id) : disabled.delete(id) },
  }
  return { ctx, values, hidden, disabled }
}

describe('ruleEngine 等价性（对照 sign_front.js）', () => {
  it('validateField: 必填与校验', () => {
    const ctrl: any = { id: 'a', label: '姓名', type: 'textbox', required: true }
    expect(validateField(ctrl, '')).toEqual(['【姓名】为必填项'])
    ctrl.validation = { type: 'phone' }
    expect(validateField(ctrl, '123')).toContain('【姓名】手机号格式不正确')
    expect(validateField(ctrl, '13800138000')).toEqual([])
  })

  it('applyInitialDefaults: default_value 仅在空时生效', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'default_value', target: 'a', config: { default_value: '张三' } },
    ]
    const { ctx, values } = makeContext([{ id: 'a', type: 'textbox' }], { a: '' })
    applyInitialDefaults(ctx, rules)
    expect(values.a).toBe('张三')
  })

  it('applyAllRules: 算术规则', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'arithmetic', target: 'b', config: { source: 'a', operation: 'mul', operand: 2 } },
    ]
    const { ctx, values } = makeContext([{ id: 'a', type: 'textbox' }, { id: 'b', type: 'textbox' }], { a: '5' })
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe(10)
  })

  it('applyAllRules: 互斥规则清空其他选中', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'mutual_exclusion', target: '', config: { targets: ['a', 'b'] } },
    ]
    const { ctx, values } = makeContext(
      [{ id: 'a', type: 'checkbox' }, { id: 'b', type: 'checkbox' }],
      { a: true, b: true },
    )
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe(false)
    expect(values.a).toBe(true)
  })

  it('applyTransform / getAutoFillValue', () => {
    expect(applyTransform('10', 'add(5)')).toBe(15)
    expect(applyTransform('4', 'multiply(0.5)')).toBe(2)
    expect(getAutoFillValue('system.year', '')).toMatch(/^\d{4}$/)
  })
})