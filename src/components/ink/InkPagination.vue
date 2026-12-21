<script setup lang="ts">
import { computed } from 'vue'
import Icon from '@/components/Icon.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import { buildPageItems, clampPage, totalPages } from './pagination'

const props = withDefaults(defineProps<{
  page: number
  pageSize: number
  total: number
  itemLabel?: string
}>(), {
  itemLabel: '条',
})

const emit = defineEmits<{
  (e: 'update:page', page: number): void
}>()

const pages = computed(() => totalPages(props.total, props.pageSize))
const current = computed(() => clampPage(props.page, pages.value))
const items = computed(() => buildPageItems(current.value, pages.value))

function go(page: number) {
  const next = clampPage(page, pages.value)
  if (next !== current.value) emit('update:page', next)
}
</script>

<template>
  <nav class="ink-pagination" aria-label="分页导航">
    <span class="ink-pagination-info">
      第 {{ current }} / {{ pages }} 页 · 共 {{ total }} {{ itemLabel }}
    </span>
    <div class="ink-pagination-controls">
      <InkTooltip text="上一页">
        <button
          type="button"
          class="ink-page-btn ink-page-arrow"
          :disabled="current <= 1"
          aria-label="上一页"
          @click="go(current - 1)"
        >
          <Icon name="arrow-left" :size="14" />
        </button>
      </InkTooltip>
      <template v-for="(item, idx) in items" :key="`${item}-${idx}`">
        <span v-if="item === 'ellipsis'" class="ink-page-ellipsis" aria-hidden="true">…</span>
        <InkTooltip v-else :text="`前往第 ${item} 页`">
          <button
            type="button"
            class="ink-page-btn"
            :class="{ active: item === current }"
            :aria-current="item === current ? 'page' : undefined"
            :aria-label="`第 ${item} 页`"
            @click="go(item)"
          >
            {{ item }}
          </button>
        </InkTooltip>
      </template>
      <InkTooltip text="下一页">
        <button
          type="button"
          class="ink-page-btn ink-page-arrow"
          :disabled="current >= pages"
          aria-label="下一页"
          @click="go(current + 1)"
        >
          <Icon name="arrow-right" :size="14" />
        </button>
      </InkTooltip>
    </div>
  </nav>
</template>
