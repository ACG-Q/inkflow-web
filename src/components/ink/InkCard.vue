<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { computed } from 'vue'
import { cn } from '@/lib/utils'

const props = withDefaults(defineProps<{
  padding?: 'none' | 'sm' | 'md' | 'lg'
  class?: HTMLAttributes['class']
}>(), {
  padding: 'md',
})

const paddingClass = computed(() => `ink-card--${props.padding}`)
</script>

<template>
  <section class="ink-card" :class="cn(paddingClass, props.class)">
    <slot />
  </section>
</template>
