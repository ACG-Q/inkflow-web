import { applyAllRules, type Rule, type RuleEngineContext } from '@/engine/ruleEngine'

export interface PasteControl {
  id: string
  label?: string
  type: string
}

export interface PasteMatch<T extends PasteControl = PasteControl> {
  control: T
  value: string | boolean
}

export interface ParseFormTextResult<T extends PasteControl = PasteControl> {
  matches: PasteMatch<T>[]
  unmatched: string[]
}

export interface PasteFormTextResult {
  filled: number
}

const CHECKED_VALUES = new Set(['true', '1', 'yes', 'y', 'on', 'checked', '勾选', '是', '√', '✓'])

function isCheckedValue(raw: string): boolean {
  return CHECKED_VALUES.has(raw.trim().toLowerCase())
}

function findSeparatorIndex(line: string): number {
  const halfWidth = line.indexOf(':')
  const fullWidth = line.indexOf('：')
  if (halfWidth === -1) return fullWidth
  if (fullWidth === -1) return halfWidth
  return Math.min(halfWidth, fullWidth)
}

export function parseFormText<T extends PasteControl>(
  text: string,
  controls: T[],
): ParseFormTextResult<T> {
  const matches: PasteMatch<T>[] = []
  const unmatched: string[] = []
  const unmatchedSet = new Set<string>()

  for (const line of text.split(/\r\n|\n|\r/)) {
    const trimmed = line.trim()
    if (!trimmed) continue

    const separatorIndex = findSeparatorIndex(trimmed)
    if (separatorIndex <= 0) continue

    const label = trimmed.slice(0, separatorIndex).trim()
    const rawValue = trimmed.slice(separatorIndex + 1).trim()
    if (!label) continue

    const matchedControls = controls.filter(
      (ctrl) => ctrl.id === label || ctrl.label?.trim() === label,
    )
    if (matchedControls.length === 0) {
      if (!unmatchedSet.has(label)) {
        unmatchedSet.add(label)
        unmatched.push(label)
      }
      continue
    }

    for (const control of matchedControls) {
      matches.push({
        control,
        value: control.type === 'checkbox' ? isCheckedValue(rawValue) : rawValue,
      })
    }
  }

  return { matches, unmatched }
}

export function pasteFormText<T extends PasteControl>(
  text: string,
  controls: T[],
  ctx: RuleEngineContext,
  rules: Rule[],
): PasteFormTextResult {
  const { matches } = parseFormText(text, controls)
  if (matches.length === 0) return { filled: 0 }

  const touchedIds = new Set<string>()
  for (const match of matches) {
    ctx.setValue(match.control.id, match.value)
    touchedIds.add(match.control.id)
  }

  for (const control of controls) {
    if (touchedIds.has(control.id)) {
      applyAllRules(ctx, rules, control.id)
    }
  }

  return { filled: matches.length }
}
