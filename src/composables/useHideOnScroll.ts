import { onBeforeUnmount, watch } from 'vue'
import type { Ref } from 'vue'

export function useHideOnScroll(
  scrollEl: Ref<HTMLElement | null>,
  targetEl: Ref<HTMLElement | null>,
  threshold = 8,
  followEl?: Ref<HTMLElement | null>,
) {
  let lastScrollTop = 0

  function applyHidden(hidden: boolean) {
    const target = targetEl.value
    const follow = followEl?.value ?? null
    if (!target) return
    if (hidden) {
      target.style.transform = 'translateY(-100%)'
      if (follow) follow.style.transform = `translateY(-${target.offsetHeight}px)`
    } else {
      target.style.transform = 'translateY(0)'
      if (follow) follow.style.transform = 'translateY(0)'
    }
  }

  function onScroll() {
    const el = scrollEl.value
    if (!el) return
    const currentTop = el.scrollTop
    if (Math.abs(currentTop - lastScrollTop) < threshold) return
    applyHidden(currentTop > lastScrollTop && currentTop > 0)
    lastScrollTop = currentTop
  }

  watch(scrollEl, (el) => {
    el?.addEventListener('scroll', onScroll, { passive: true })
  })

  onBeforeUnmount(() => {
    scrollEl.value?.removeEventListener('scroll', onScroll)
  })
}