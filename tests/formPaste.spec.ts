import { describe, expect, it } from 'vitest'
import type { ControlView, Rule, RuleEngineContext } from '../src/engine/ruleEngine'
import { parseFormText, pasteFormText } from '../src/utils/formPaste'

const controls: ControlView[] = [
  { id: 'name', label: '姓名', type: 'textbox' },
  { id: 'remark', label: '备注', type: 'textbox' },
  { id: 'agree', label: '同意条款', type: 'checkbox' },
  { id: 'other', label: '其他', type: 'checkbox' },
]

function createContext(initial: Record<string, any> = {}) {
  const values: Record<string, any> = { ...initial }
  const hidden = new Set<string>()
  const disabled = new Set<string>()
  const ctx: RuleEngineContext = {
    getValue: (id) => values[id],
    setValue: (id, value) => {
      const ctrl = controls.find((c) => c.id === id)
      if (ctrl?.type === 'checkbox') value = value === true || value === 'true'
      values[id] = value === undefined || value === null ? '' : value
    },
    getControl: (id) => controls.find((c) => c.id === id),
    getControlInput: (id) => {
      const c = controls.find((x) => x.id === id)
      return c ? { type: c.type === 'checkbox' ? 'checkbox' : 'text' } : null
    },
    getGroupDisplay: (id) => (hidden.has(id) ? 'none' : 'block'),
    setGroupDisplay: (id, display) => {
      if (display === 'none') hidden.add(id)
      else hidden.delete(id)
    },
    setDisabled: (id, value) => {
      if (value) disabled.add(id)
      else disabled.delete(id)
    },
  }
  return { ctx, values, hidden, disabled }
}

describe('parseFormText', () => {
  it('支持半角与全角冒号，并保留值中的冒号', () => {
    const parsed = parseFormText('姓名: 张三\n备注：时间: 明天 10:00\r\n', controls)
    expect(parsed.matches.map((m) => [m.control.id, m.value])).toEqual([
      ['name', '张三'],
      ['remark', '时间: 明天 10:00'],
    ])
  })

  it('按控件 ID 匹配并识别常见勾选值', () => {
    const parsed = parseFormText('agree：勾选\nother: false', controls)
    expect(parsed.matches.map((m) => [m.control.id, m.value])).toEqual([
      ['agree', true],
      ['other', false],
    ])
  })

  it('忽略空行与无分隔符的行，并统计未匹配字段', () => {
    const parsed = parseFormText('\n未知字段: 值\n普通文本\n姓名: 李四', controls)
    expect(parsed.matches.map((m) => m.control.id)).toEqual(['name'])
    expect(parsed.unmatched).toEqual(['未知字段'])
  })
})

describe('pasteFormText', () => {
  it('粘贴后按每个字段触发规则，使条件字段显隐生效', () => {
    const { ctx, values, hidden } = createContext()
    hidden.add('remark')
    const rules: Rule[] = [
      {
        id: 'r1',
        type: 'trigger',
        target: 'remark',
        config: { source: 'name', condition: 'notEmpty', action: 'show' },
      },
    ]

    const result = pasteFormText('姓名：张三', controls, ctx, rules)

    expect(result.filled).toBe(1)
    expect(values.name).toBe('张三')
    expect(ctx.getGroupDisplay('remark')).toBe('block')
  })

  it('粘贴冲突选项后按互斥规则清理其他选项', () => {
    const { ctx, values } = createContext({ agree: true })
    const rules: Rule[] = [
      {
        id: 'r2',
        type: 'mutual_exclusion',
        target: '',
        config: { targets: ['agree', 'other'] },
      },
    ]

    pasteFormText('其他: 是', controls, ctx, rules)

    expect(values.other).toBe(true)
    expect(values.agree).toBe(false)
  })

  it('没有可匹配字段时返回 0 且不修改已有值', () => {
    const { ctx, values } = createContext({ name: '原值' })
    const result = pasteFormText('不存在: 新值', controls, ctx, [])
    expect(result.filled).toBe(0)
    expect(values.name).toBe('原值')
  })
})
