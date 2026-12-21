<script setup lang="ts">
withDefaults(defineProps<{
  label?: string
  size?: 'sm' | 'md'
  light?: boolean
}>(), {
  label: '',
  size: 'md',
  light: false,
})
</script>

<template>
  <span
    class="ink-spinner"
    :class="[
      size === 'sm' ? 'ink-spinner--sm' : '',
      light ? 'ink-spinner--light' : '',
    ]"
    role="status"
    :aria-label="label || '加载中'"
  >
    <span class="sr-only">{{ label || '加载中' }}</span>
  </span>
</template>
