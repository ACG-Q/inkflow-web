<template>
  <router-view />
  <Toaster position="top-center" />
  <ConfirmDialog />
</template>

<script setup lang="ts">
import { Toaster } from '@/components/ui/sonner'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
</script>