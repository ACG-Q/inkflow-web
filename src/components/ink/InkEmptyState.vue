<script setup lang="ts">
import Icon from '@/components/Icon.vue'

withDefaults(defineProps<{
  icon: string
  title: string
  description?: string
  tone?: 'primary' | 'danger'
}>(), {
  description: '',
  tone: 'primary',
})
</script>

<template>
  <div class="ink-empty">
    <span class="ink-empty-icon" :class="{ 'ink-empty-icon--danger': tone === 'danger' }">
      <Icon :name="icon" :size="28" />
    </span>
    <h3>{{ title }}</h3>
    <p v-if="description">{{ description }}</p>
    <div v-if="$slots.default" class="mt-2">
      <slot />
    </div>
  </div>
</template>
