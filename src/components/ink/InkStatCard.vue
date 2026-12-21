<script setup lang="ts">
import Icon from '@/components/Icon.vue'

defineProps<{
  label: string
  value: string | number
  note?: string
  icon: string
}>()
</script>

<template>
  <div class="ink-stat">
    <div>
      <div class="ink-stat-label">{{ label }}</div>
      <div class="ink-stat-value">{{ value }}</div>
      <div v-if="note" class="ink-stat-note">{{ note }}</div>
    </div>
    <span class="ink-stat-icon">
      <Icon :name="icon" :size="20" />
    </span>
  </div>
</template>
