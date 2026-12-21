<script setup lang="ts">
import type { TooltipProviderProps } from 'reka-ui'
import { TooltipProvider as TooltipProviderPrimitive } from 'reka-ui'

const props = withDefaults(defineProps<TooltipProviderProps>(), {
  delayDuration: 350,
})
</script>

<template>
  <TooltipProviderPrimitive v-bind="props" data-slot="tooltip-provider">
    <slot />
  </TooltipProviderPrimitive>
</template>
