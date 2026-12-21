<template>
  <InkTooltip v-if="visible" :text="tooltip || ariaLabel">
    <Button
      variant="ghost"
      :size="label ? 'sm' : 'icon'"
      :class="[
        'ink-back-btn',
        {
          'ink-back-btn--dark': onDark,
          'ink-back-btn--label': label,
          'ink-back-btn--mobile-only': mobileOnly,
        },
      ]"
      :aria-label="ariaLabel"
      @click="goBack"
    >
      <Icon name="arrow-left" :size="17" />
      <span v-if="label">{{ label }}</span>
    </Button>
  </InkTooltip>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Icon from '@/components/Icon.vue'
import { Button } from '@/components/ui/button'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import {
  hasInAppHistory,
  resolveBackFallback,
  shouldShowBackButton,
} from '@/components/ink/backNavigation'

const props = withDefaults(
  defineProps<{
    fallback?: string
    ariaLabel?: string
    tooltip?: string
    label?: string
    onDark?: boolean
    mobileOnly?: boolean
  }>(),
  {
    fallback: undefined,
    ariaLabel: '返回上一页',
    tooltip: undefined,
    label: undefined,
    onDark: false,
    mobileOnly: false,
  },
)

const route = useRoute()
const router = useRouter()

function historyState(): unknown {
  return typeof window === 'undefined' ? undefined : window.history.state
}

const visible = ref(shouldShowBackButton(route.path, historyState()))

watch(
  () => route.fullPath,
  () => {
    visible.value = shouldShowBackButton(route.path, historyState())
  },
)

function goBack() {
  if (typeof window !== 'undefined' && hasInAppHistory(window.history.state)) {
    router.back()
    return
  }
  const target = props.fallback ?? resolveBackFallback(route.path)
  router.replace(target).catch((error: unknown) => {
    console.warn('返回兜底路由失败', error)
  })
}
</script>
