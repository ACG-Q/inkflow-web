<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import Icon from '@/components/Icon.vue'

const props = withDefaults(defineProps<{
  to?: string | null
  size?: 'sm' | 'md' | 'lg'
  onDark?: boolean
  subtitle?: string
}>(), {
  to: '/',
  size: 'md',
  onDark: false,
})

const iconSize = computed(() => {
  if (props.size === 'sm') return 14
  if (props.size === 'lg') return 22
  return 19
})
</script>

<template>
  <component
    :is="to ? RouterLink : 'span'"
    :to="to || undefined"
    class="ink-brand"
    :class="[
      size !== 'md' ? `ink-brand--${size}` : '',
      onDark ? 'ink-brand--dark' : '',
    ]"
  >
    <span class="ink-brand-mark">
      <Icon name="file-text" :size="iconSize" />
    </span>
    <span class="ink-brand-text">墨流<em>Inkflow</em></span>
    <span v-if="subtitle" class="sr-only">{{ subtitle }}</span>
  </component>
</template>
