import type { Control, Rule, Template, TemplatePage } from '@/types'
import { normalizeTemplatePages, pageIndexForControl } from '@/utils/templatePages'

export interface EditorPageData extends TemplatePage {
  controls: Control[]
}

export function buildEditorPages(template: Template): EditorPageData[] {
  const resolved = normalizeTemplatePages(template)
  const pages: EditorPageData[] = resolved.map((page) => ({
    id: page.id,
    page_index: page.index,
    name: page.name,
    bg_image_url: page.bgImageUrl,
    width: page.width,
    height: page.height,
    controls: [],
  }))

  for (const ctrl of template.controls || []) {
    const index = pageIndexForControl(ctrl, resolved)
    const target = pages[index]
    if (!target) continue
    target.controls.push({
      ...ctrl,
      pageId: target.id || ctrl.pageId || 0,
    })
  }

  return pages
}

export function nextTempPageId(pages: Pick<EditorPageData, 'id'>[]): number {
  const minId = pages.reduce((min, page) => Math.min(min, page.id), 0)
  return minId <= 0 ? minId - 1 : -1
}

export function mergeUploadedPages(
  existing: EditorPageData[],
  uploaded: TemplatePage[],
  append: boolean,
): { pages: EditorPageData[]; activeIndex: number } {
  const normalized = uploaded.map((page, index) => ({
    id: page.id,
    page_index: index,
    name: page.name || `第 ${index + 1} 页`,
    bg_image_url: page.bg_image_url,
    width: page.width || 800,
    height: page.height || 1000,
  }))

  if (append) {
    const existingById = new Map(existing.map(page => [page.id, page]))
    let firstNewIndex = -1
    const pages: EditorPageData[] = normalized.map((page, index) => {
      const previous = existingById.get(page.id)
      if (!previous && firstNewIndex === -1) firstNewIndex = index
      return {
        ...page,
        controls: previous
          ? previous.controls.map(ctrl => ({ ...ctrl, pageId: page.id }))
          : [],
      }
    })
    return {
      pages: pages.length ? pages : existing,
      activeIndex: firstNewIndex >= 0 ? firstNewIndex : 0,
    }
  }

  const carriedControls = existing.flatMap(page => page.controls)
  const pages: EditorPageData[] = normalized.map((page, index) => ({
    ...page,
    controls: index === 0
      ? carriedControls.map(ctrl => ({ ...ctrl, pageId: page.id }))
      : [],
  }))
  return { pages, activeIndex: 0 }
}

export function buildTemplateSavePayload(
  name: string,
  pages: EditorPageData[],
  rules: Rule[],
  extra: Partial<Template> = {},
): Partial<Template> {
  const cleanPages: TemplatePage[] = pages.map((page, index) => ({
    id: page.id,
    page_index: index,
    name: page.name || `第 ${index + 1} 页`,
    bg_image_url: page.bg_image_url,
    width: page.width || 800,
    height: page.height || 1000,
  }))
  const controls: Control[] = pages.flatMap((page, index) => page.controls.map(ctrl => ({
    ...ctrl,
    pageId: cleanPages[index].id,
  })))
  const first = cleanPages[0]
  return {
    ...extra,
    name,
    bg_image_url: first?.bg_image_url || '',
    width: first?.width || 800,
    height: first?.height || 1000,
    pages: cleanPages,
    controls,
    rules,
  }
}
