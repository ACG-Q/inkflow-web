<script setup lang="ts">
import { useConfirm } from '@/composables/useConfirm'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import Icon from '@/components/Icon.vue'

const { state, handleConfirm, handleCancel } = useConfirm()

const variantConfig = {
  danger: { icon: 'trash-2', color: 'text-destructive', btnClass: 'bg-destructive text-destructive-foreground hover:bg-destructive/90' },
  warning: { icon: 'alert-triangle', color: 'text-amber-500', btnClass: 'bg-amber-500 text-white hover:bg-amber-600' },
  info: { icon: 'info', color: 'text-primary', btnClass: 'bg-primary text-primary-foreground hover:bg-primary/90' },
}
</script>

<template>
  <Dialog :open="state.open" @update:open="(v: boolean) => { if (!v) handleCancel() }">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <div class="flex items-center gap-3">
          <div :class="['flex h-10 w-10 shrink-0 items-center justify-center rounded-full', variantConfig[state.variant].color, 'bg-muted']">
            <Icon :name="variantConfig[state.variant].icon" :size="18" />
          </div>
          <div>
            <DialogTitle>{{ state.title }}</DialogTitle>
            <DialogDescription class="mt-1">{{ state.message }}</DialogDescription>
          </div>
        </div>
      </DialogHeader>
      <DialogFooter class="gap-2 sm:gap-0">
        <Button variant="outline" @click="handleCancel">取消</Button>
        <Button :class="variantConfig[state.variant].btnClass" @click="handleConfirm">确定</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
