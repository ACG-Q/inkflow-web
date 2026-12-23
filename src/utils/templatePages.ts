import type { Control, Template, TemplatePage } from '@/types'

export interface ResolvedTemplatePage {
  id: number
  index: number
  name: string
  bgImageUrl: string
  width: number
  height: number
}

export function normalizeTemplatePages(template: Partial<Template>): ResolvedTemplatePage[] {
  const pages = Array.isArray(template.pages) ? template.pages : []
  const valid = pages
    .filter((p): p is TemplatePage => !!p)
    .slice()
    .sort((a, b) => (a.page_index ?? 0) - (b.page_index ?? 0))
  if (valid.length > 0) {
    return valid.map((p, index) => ({
      id: Number(p.id ?? 0),
      index,
      name: p.name || `第 ${index + 1} 页`,
      bgImageUrl: p.bg_image_url || '',
      width: p.width || template.width || 800,
      height: p.height || template.height || 1000,
    }))
  }
  return [{
    id: 0,
    index: 0,
    name: '第 1 页',
    bgImageUrl: template.bg_image_url || '',
    width: template.width || 800,
    height: template.height || 1000,
  }]
}

export function controlsForPage(
  controls: Control[],
  pages: ResolvedTemplatePage[],
  pageIndex: number,
): Control[] {
  const page = pages[pageIndex]
  if (!page) return []
  const firstPageId = pages[0]?.id ?? 0
  return controls.filter((ctrl) => {
    if (ctrl.pageId == null || ctrl.pageId === 0) {
      return pages.length === 1 || page.id === firstPageId
    }
    return ctrl.pageId === page.id
  })
}

export function pageIndexForControl(control: Control, pages: ResolvedTemplatePage[]): number {
  if (control.pageId == null || control.pageId === 0 || pages.length <= 1) return 0
  const found = pages.findIndex(p => p.id === control.pageId)
  return found >= 0 ? found : 0
}

export function buildPageKey(page: ResolvedTemplatePage | undefined, index: number): string {
  return page && page.id > 0 ? String(page.id) : String(index)
}
