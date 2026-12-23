<template>
  <TooltipProvider>
    <router-view />
    <Toaster position="top-center" :offset="70" />
    <ConfirmDialog />
  </TooltipProvider>
</template>

<script setup lang="ts">
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
</script>
