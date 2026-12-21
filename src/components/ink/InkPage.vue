<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  description?: string
  narrow?: boolean
}>(), {
  narrow: false,
})
</script>

<template>
  <div class="ink-page" :class="{ 'ink-page--narrow': narrow }">
    <header class="ink-page-head">
      <div>
        <slot name="eyebrow" />
        <h1>{{ title }}</h1>
        <p v-if="description">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="ink-head-actions">
        <slot name="actions" />
      </div>
    </header>
    <slot />
  </div>
</template>
