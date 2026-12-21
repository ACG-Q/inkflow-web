<script setup lang="ts">
import Icon from '@/components/Icon.vue'

withDefaults(defineProps<{
  modelValue: string
  placeholder?: string
  ariaLabel?: string
}>(), {
  placeholder: '搜索',
  ariaLabel: '搜索',
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <label class="ink-search">
    <Icon name="search" :size="15" />
    <input
      type="search"
      :value="modelValue"
      :placeholder="placeholder"
      :aria-label="ariaLabel"
      @input="onInput"
    />
  </label>
</template>
