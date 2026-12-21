<script setup lang="ts">
import { ref } from 'vue'
import Icon from '@/components/Icon.vue'

withDefaults(defineProps<{
  title?: string
  description?: string
  icon?: string
}>(), {
  title: '拖拽字体文件到此处',
  description: '或点击本区域选择文件 · 支持 .ttf / .otf / .woff / .woff2 · 可多选',
  icon: 'upload',
})

const emit = defineEmits<{
  (e: 'select'): void
  (e: 'drop', files: File[]): void
}>()

const dragOver = ref(false)
let dragDepth = 0

function onDragEnter() {
  dragDepth += 1
  dragOver.value = true
}

function onDragLeave() {
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0) dragOver.value = false
}

function onDrop(event: DragEvent) {
  dragDepth = 0
  dragOver.value = false
  const files = Array.from(event.dataTransfer?.files ?? [])
  if (files.length) emit('drop', files)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    emit('select')
  }
}
</script>

<template>
  <div
    class="ink-upload-zone"
    :class="{ 'drag-over': dragOver }"
    role="button"
    tabindex="0"
    :aria-label="title"
    @click="emit('select')"
    @keydown="onKeydown"
    @dragenter.prevent="onDragEnter"
    @dragover.prevent="dragOver = true"
    @dragleave.prevent="onDragLeave"
    @drop.prevent="onDrop"
  >
    <span class="ink-upload-icon">
      <Icon :name="icon" :size="22" />
    </span>
    <b>{{ title }}</b>
    <span>{{ description }}</span>
    <slot />
  </div>
</template>
