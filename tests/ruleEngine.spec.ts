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

  it('validateField: 长度与数字校验', () => {
    const ctrl: any = { id: 'b', label: '密码', type: 'textbox' }
    ctrl.validation = { type: 'text', minLength: 6, maxLength: 12 }
    expect(validateField(ctrl, '123')).toContain('【密码】长度不能小于 6 个字符')
    expect(validateField(ctrl, '1234567890123')).toContain('【密码】长度不能大于 12 个字符')
    expect(validateField(ctrl, '123456')).toEqual([])

    ctrl.validation = { type: 'number' }
    expect(validateField(ctrl, 'abc')).toContain('【密码】必须为数字')
    expect(validateField(ctrl, '0')).toEqual([])
  })

  it('validateField: 非法正则不抛出', () => {
    const ctrl: any = { id: 'c', label: '编码', type: 'textbox', validation: { type: 'regex', pattern: '[' } }
    expect(validateField(ctrl, 'abc')).toEqual([])
  })

  it('validateField: checkbox 必填未勾选报错', () => {
    const ctrl: any = { id: 'd', label: '同意', type: 'checkbox', required: true }
    expect(validateField(ctrl, false)).toContain('【同意】为必填项')
    expect(validateField(ctrl, true)).toEqual([])
  })

  it('mergeRulesToControls: 无 default_values_map 副作用', () => {
    const controls: any[] = [
      { id: 'a', label: 'A', type: 'textbox', required: true, validation: { type: 'phone' } },
    ]
    mergeRulesToControls(controls, [])
    expect(controls[0].required).toBe(false)
    expect(controls[0].validation).toBeUndefined()
  })

  it('applyAllRules: arithmetic 空值/非法 operand 跳过', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'arithmetic', target: 'b', config: { source: 'a', operation: 'mul', operand: 'x' } },
    ]
    const { ctx, values } = makeContext([{ id: 'a', type: 'textbox' }, { id: 'b', type: 'textbox' }], { a: '5' })
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBeUndefined()

    rules[0].config.operand = 2
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe(10)
  })

  it('applyAllRules: trigger valueEqual 未命中不改写', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'trigger', target: 'b', config: { source: 'a', condition: 'valueEqual', value: 'yes', action: 'show' } },
    ]
    const { ctx, hidden, values } = makeContext(
      [{ id: 'a', type: 'textbox' }, { id: 'b', type: 'textbox' }],
      { a: 'no' },
    )
    applyAllRules(ctx, rules, 'a')
    expect(hidden.has('b')).toBe(true)
    expect(values.b).toBe('')

    values.a = 'yes'
    applyAllRules(ctx, rules, 'a')
    expect(hidden.has('b')).toBe(false)
  })

  it('applyAllRules: 分组互斥清空其他组', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'group_exclusion', target: '', config: { groups: [['a', 'b'], ['c', 'd']] } },
    ]
    const { ctx, values } = makeContext(
      [
        { id: 'a', type: 'checkbox' },
        { id: 'b', type: 'checkbox' },
        { id: 'c', type: 'checkbox' },
        { id: 'd', type: 'checkbox' },
      ],
      { a: true, b: false, c: true, d: true },
    )
    applyAllRules(ctx, rules, 'a')
    expect(values.a).toBe(true)
    expect(values.c).toBe(false)
    expect(values.d).toBe(false)
  })

  it('applyAllRules: 文本框互斥清空文本', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'mutual_exclusion', target: '', config: { targets: ['a', 'b'] } },
    ]
    const { ctx, values } = makeContext(
      [{ id: 'a', type: 'textbox' }, { id: 'b', type: 'textbox' }],
      { a: '甲', b: '乙' },
    )
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe('')
  })

  it('applyAllRules: value_sync 单向 + 变换', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'value_sync', target: 'b', config: { direction: 'one_way', source: 'a', transform: 'add(1)' } },
    ]
    const { ctx, values } = makeContext([{ id: 'a', type: 'textbox' }, { id: 'b', type: 'textbox' }], { a: '9' })
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe(10)
  })

  it('applyAllRules: value_sync checkbox→checkbox 双向同步', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'value_sync', target: 'b', config: { direction: 'two_way', source: 'a' } },
    ]
    const controls = [{ id: 'a', type: 'checkbox' }, { id: 'b', type: 'checkbox' }]

    const { ctx, values } = makeContext(controls, { a: false, b: false })
    values.a = true
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe(true)

    values.a = false
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe(false)
  })

  it('applyAllRules: value_sync checkbox→checkbox 反向同步', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'value_sync', target: 'b', config: { direction: 'two_way', source: 'a' } },
    ]
    const controls = [{ id: 'a', type: 'checkbox' }, { id: 'b', type: 'checkbox' }]

    const { ctx, values } = makeContext(controls, { a: false, b: false })
    values.b = true
    applyAllRules(ctx, rules, 'b')
    expect(values.a).toBe(true)

    values.b = false
    applyAllRules(ctx, rules, 'b')
    expect(values.a).toBe(false)
  })

  it('applyAllRules: value_sync textbox→checkbox 空值同步为 false', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'value_sync', target: 'b', config: { direction: 'one_way', source: 'a' } },
    ]
    const controls = [{ id: 'a', type: 'textbox' }, { id: 'b', type: 'checkbox' }]

    const { ctx, values } = makeContext(controls, { a: '', b: true })
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe(false)
  })

  it('applyAllRules: value_sync checkbox→textbox false 清空文本', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'value_sync', target: 'b', config: { direction: 'one_way', source: 'a' } },
    ]
    const controls = [{ id: 'a', type: 'checkbox' }, { id: 'b', type: 'textbox' }]

    const { ctx, values } = makeContext(controls, { a: false, b: 'hello' })
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe(false)
  })

  it('applyAllRules: trigger disable/enable 动作', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'trigger', target: 'b', config: { source: 'a', condition: 'checked', action: 'disable' } },
    ]
    const { ctx, values, disabled } = makeContext(
      [{ id: 'a', type: 'checkbox' }, { id: 'b', type: 'textbox' }],
      { a: true },
    )
    applyAllRules(ctx, rules, 'a')
    expect(disabled.has('b')).toBe(true)
    values.a = false
    applyAllRules(ctx, rules, 'a')
    expect(disabled.has('b')).toBe(false)
  })

  it('applyAllRules: 无关控件变化不清除互斥组', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'mutual_exclusion', target: '', config: { targets: ['a', 'b'] } },
    ]
    const { ctx, values } = makeContext(
      [{ id: 'a', type: 'checkbox' }, { id: 'b', type: 'checkbox' }, { id: 'z', type: 'checkbox' }],
      { a: true, b: false, z: false },
    )
    values.z = true
    applyAllRules(ctx, rules, 'z')
    expect(values.a).toBe(true)
    expect(values.b).toBe(false)
  })

  it('applyInitialDefaults: 互斥默认选中项', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'mutual_exclusion', target: '', config: { targets: ['a', 'b'], default_target: 'b' } },
    ]
    const { ctx, values } = makeContext(
      [{ id: 'a', type: 'checkbox' }, { id: 'b', type: 'checkbox' }],
      { a: false, b: false },
    )
    applyInitialDefaults(ctx, rules)
    expect(values.b).toBe(true)
    expect(values.a).toBe(false)
  })

  it('applyInitialDefaults: 互斥默认选中项若已选则不覆盖', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'mutual_exclusion', target: '', config: { targets: ['a', 'b'], default_target: 'b' } },
    ]
    const { ctx, values } = makeContext(
      [{ id: 'a', type: 'checkbox' }, { id: 'b', type: 'checkbox' }],
      { a: true, b: false },
    )
    applyInitialDefaults(ctx, rules)
    expect(values.a).toBe(true)
    expect(values.b).toBe(false)
  })
})