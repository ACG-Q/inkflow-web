<template>
  <div class="flex items-center gap-3">
    <div class="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[11px] bg-primary/10 text-primary">
      <Icon :name="icon" :size="20" />
    </div>
    <div>
      <h1 class="mb-0.5 text-2xl font-bold text-foreground">{{ title }}</h1>
      <p class="text-sm text-muted-foreground">{{ description }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import Icon from '@/components/Icon.vue'

defineProps<{
  icon: string
  title: string
  description: string
}>()
</script>