import { onBeforeUnmount, watch } from 'vue'
import type { Ref } from 'vue'

export function useHideOnScroll(
  scrollEl: Ref<HTMLElement | null>,
  hideEl: Ref<HTMLElement | null>,
  threshold = 8,
) {
  let lastScrollTop = 0
  let naturalHeight = 0
  let hidden = false

  function applyHidden(next: boolean) {
    const el = hideEl.value
    if (!el || next === hidden) return
    hidden = next
    el.style.height = next ? '0px' : `${naturalHeight}px`
  }

  function onScroll() {
    const el = scrollEl.value
    if (!el) return
    const currentTop = el.scrollTop
    if (Math.abs(currentTop - lastScrollTop) < threshold) return
    applyHidden(currentTop > lastScrollTop && currentTop > 0)
    lastScrollTop = currentTop
  }

  watch(hideEl, (el) => {
    if (!el) return
    naturalHeight = el.offsetHeight
    el.style.height = `${naturalHeight}px`
  })

  watch(scrollEl, (el) => {
    el?.addEventListener('scroll', onScroll, { passive: true })
  })

  onBeforeUnmount(() => {
    scrollEl.value?.removeEventListener('scroll', onScroll)
  })
}