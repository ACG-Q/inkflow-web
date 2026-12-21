<script setup lang="ts">
import { ref, watch } from 'vue'
import Icon from '@/components/Icon.vue'
import InkBadge from './InkBadge.vue'
import InkPaperPreview from './InkPaperPreview.vue'
import InkTooltip from './InkTooltip.vue'

const props = withDefaults(defineProps<{
  name: string
  meta?: string
  imageUrl?: string
  tag?: string
  deletable?: boolean
  publicCard?: boolean
}>(), {
  meta: '',
  imageUrl: '',
  tag: '协议模板',
  deletable: false,
  publicCard: false,
})

defineEmits<{
  (e: 'delete'): void
}>()

const imageFailed = ref(false)

watch(() => props.imageUrl, () => {
  imageFailed.value = false
})
</script>

<template>
  <article class="ink-card ink-tpl-card" :class="{ 'ink-public-card': publicCard }">
    <div class="ink-tpl-cover" :class="{ 'ink-paper-preview': !imageUrl || imageFailed }">
      <InkPaperPreview v-if="!imageUrl || imageFailed" :title="name" />
      <template v-else>
        <div class="ink-tpl-cover-doc">
          <img
            :src="imageUrl"
            :alt="`${name} 模板底图`"
            loading="lazy"
            width="320"
            height="200"
            @error="imageFailed = true"
          />
        </div>
        <span class="ink-seal-bg" aria-hidden="true"></span>
        <span class="ink-tpl-watermark" aria-hidden="true">墨流</span>
      </template>
      <InkBadge class="ink-tpl-tag">{{ tag }}</InkBadge>
      <InkTooltip v-if="deletable" text="删除模板">
        <button
          type="button"
          class="ink-tpl-del"
          :aria-label="`删除模板 ${name}`"
          @click="$emit('delete')"
        >
          <Icon name="trash" :size="15" />
        </button>
      </InkTooltip>
    </div>
    <div class="ink-tpl-body">
      <h3 class="ink-tpl-name" :title="name">{{ name }}</h3>
      <p v-if="meta" class="ink-tpl-meta">
        <Icon name="info" :size="13" /> {{ meta }}
      </p>
      <div class="ink-tpl-actions">
        <slot />
      </div>
    </div>
  </article>
</template>
