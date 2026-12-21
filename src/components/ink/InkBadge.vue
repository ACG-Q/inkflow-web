<script setup lang="ts">
withDefaults(defineProps<{
  tone?: 'green' | 'paper' | 'seal' | 'outline'
  dot?: boolean
}>(), {
  tone: 'green',
  dot: false,
})
</script>

<template>
  <span class="ink-badge" :class="`ink-badge--${tone}`">
    <span v-if="dot" class="ink-dot" aria-hidden="true"></span>
    <slot />
  </span>
</template>
