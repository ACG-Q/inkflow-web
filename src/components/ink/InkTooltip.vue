<script setup lang="ts">
import type { TooltipContentProps } from 'reka-ui'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

withDefaults(
  defineProps<{
    text: string
    side?: TooltipContentProps['side']
    delayDuration?: number
  }>(),
  {
    side: 'top',
    delayDuration: 350,
  },
)
</script>

<template>
  <Tooltip :delay-duration="delayDuration">
    <TooltipTrigger as-child>
      <slot />
    </TooltipTrigger>
    <TooltipContent :side="side">
      {{ text }}
    </TooltipContent>
  </Tooltip>
</template>
