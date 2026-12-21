<script setup lang="ts">
withDefaults(defineProps<{
  label: string
  forId?: string
  required?: boolean
  error?: string
  hint?: string
}>(), {
  forId: undefined,
  required: false,
  error: '',
  hint: '',
})
</script>

<template>
  <div class="ink-field">
    <label class="ink-field-label" :for="forId">
      <slot name="label">{{ label }}</slot>
      <span v-if="required" class="req" aria-hidden="true">*</span>
    </label>
    <slot />
    <p v-if="error" class="ink-field-error" role="alert">{{ error }}</p>
    <p v-else-if="hint" class="ink-field-hint">{{ hint }}</p>
  </div>
</template>
