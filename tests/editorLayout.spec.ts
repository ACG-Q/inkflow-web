import { describe, expect, it } from 'vitest'
import {
  COMPACT_FIT_GUTTER,
  DESKTOP_FIT_GUTTER,
  EDITOR_MAX_ZOOM,
  EDITOR_MIN_ZOOM,
  calcFitZoom,
  fitGutterForWidth,
} from '../src/components/ink/editorLayout'

describe('editor layout', () => {
  it('uses a compact gutter on narrow viewports so the preview fills the screen', () => {
    expect(fitGutterForWidth(390)).toBe(COMPACT_FIT_GUTTER)

    const zoom = calcFitZoom(390, 1654)
    expect(zoom).toBeCloseTo((390 - COMPACT_FIT_GUTTER) / 1654, 5)
    expect(zoom * 1654).toBeCloseTo(390 - COMPACT_FIT_GUTTER, 4)
  })

  it('uses the desktop gutter on wide viewports', () => {
    expect(fitGutterForWidth(921)).toBe(DESKTOP_FIT_GUTTER)

    const zoom = calcFitZoom(1176, 1654)
    expect(zoom).toBeCloseTo((1176 - DESKTOP_FIT_GUTTER) / 1654, 5)
    expect(zoom * 1654).toBeCloseTo(1176 - DESKTOP_FIT_GUTTER, 4)
  })

  it('switches gutter at the editor overlay breakpoint', () => {
    expect(fitGutterForWidth(920)).toBe(COMPACT_FIT_GUTTER)
    expect(fitGutterForWidth(921)).toBe(DESKTOP_FIT_GUTTER)
  })

  it('clamps zoom to the supported range', () => {
    expect(calcFitZoom(1176, 10)).toBe(EDITOR_MAX_ZOOM)
    expect(calcFitZoom(390, 100000)).toBe(EDITOR_MIN_ZOOM)
  })

  it('falls back to 100% for invalid content width', () => {
    expect(calcFitZoom(390, 0)).toBe(1)
    expect(calcFitZoom(390, -100)).toBe(1)
    expect(calcFitZoom(390, Number.NaN)).toBe(1)
  })
})
