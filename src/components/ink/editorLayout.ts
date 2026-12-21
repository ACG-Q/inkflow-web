export const EDITOR_MIN_ZOOM = 0.1
export const EDITOR_MAX_ZOOM = 3
export const DESKTOP_FIT_GUTTER = 200
export const COMPACT_FIT_GUTTER = 24
export const COMPACT_LAYOUT_MAX_WIDTH = 920

export function fitGutterForWidth(containerWidth: number): number {
  return containerWidth <= COMPACT_LAYOUT_MAX_WIDTH ? COMPACT_FIT_GUTTER : DESKTOP_FIT_GUTTER
}

export function calcFitZoom(containerWidth: number, contentWidth: number): number {
  if (!Number.isFinite(containerWidth) || !Number.isFinite(contentWidth) || contentWidth <= 0) {
    return 1
  }
  const available = Math.max(0, containerWidth - fitGutterForWidth(containerWidth))
  return Math.min(EDITOR_MAX_ZOOM, Math.max(EDITOR_MIN_ZOOM, available / contentWidth))
}
