<script setup lang="ts">
import { RouterLink } from 'vue-router'
import Icon from '@/components/Icon.vue'

defineProps<{
  to: string
  icon: string
  title: string
  description: string
}>()
</script>

<template>
  <RouterLink :to="to" class="ink-quick">
    <Icon :name="icon" :size="18" />
    <b>{{ title }}</b>
    <span>{{ description }}</span>
  </RouterLink>
</template>
