<template>
  <div class="mx-auto max-w-6xl px-4 py-4 sm:py-8">
    <div class="mb-5 sm:mb-8">
      <PageHeader icon="grip" title="管理仪表盘" description="欢迎回来，这里是协议签署系统的管理中心" />
    </div>

    <div v-if="statsLoading" class="mb-9 py-8 text-center text-muted-foreground">正在加载统计数据...</div>
    <div v-else-if="stats" class="mb-5 grid grid-cols-3 gap-3 sm:mb-9 sm:grid-cols-3 sm:gap-5">
        <Card class="group flex flex-col items-center gap-2 rounded-xl p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg sm:gap-3 sm:rounded-2xl sm:p-6">
          <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all duration-200 group-hover:bg-primary/20 sm:h-12 sm:w-12 sm:rounded-xl">
            <Icon name="file-text" :size="18" />
          </div>
          <div class="text-center">
            <div class="text-xl leading-tight font-bold text-foreground tabular-nums sm:text-3xl">{{ stats.template_count }}</div>
            <div class="mt-0.5 text-[10px] tracking-wider text-muted-foreground uppercase sm:text-[13px]">模板总数</div>
          </div>
        </Card>
        <Card class="group flex flex-col items-center gap-2 rounded-xl p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg sm:gap-3 sm:rounded-2xl sm:p-6">
          <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all duration-200 group-hover:bg-primary/20 sm:h-12 sm:w-12 sm:rounded-xl">
            <Icon name="list" :size="18" />
          </div>
          <div class="text-center">
            <div class="text-xl leading-tight font-bold text-foreground tabular-nums sm:text-3xl">{{ stats.record_count }}</div>
            <div class="mt-0.5 text-[10px] tracking-wider text-muted-foreground uppercase sm:text-[13px]">签署记录</div>
          </div>
        </Card>
        <Card class="group flex flex-col items-center gap-2 rounded-xl p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg sm:gap-3 sm:rounded-2xl sm:p-6">
          <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all duration-200 group-hover:bg-primary/20 sm:h-12 sm:w-12 sm:rounded-xl">
            <Icon name="type" :size="18" />
          </div>
          <div class="text-center">
            <div class="text-xl leading-tight font-bold text-foreground tabular-nums sm:text-3xl">{{ stats.fonts_count }}</div>
            <div class="mt-0.5 text-[10px] tracking-wider text-muted-foreground uppercase sm:text-[13px]">字体数量</div>
          </div>
        </Card>
      </div>
    <div v-else class="mb-9 py-8 text-center text-muted-foreground">无法加载统计数据</div>

    <div class="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
      <router-link to="/admin/templates">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-xl p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl sm:rounded-2xl sm:p-6">
          <div class="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all duration-200 group-hover:bg-primary/20 sm:mb-1.5 sm:h-12 sm:w-12">
            <Icon name="file-text" :size="20" />
          </div>
          <div class="text-base font-bold text-foreground sm:text-lg">模板管理</div>
          <div class="text-xs leading-relaxed text-muted-foreground sm:text-sm">查看和管理所有协议模板，新建、编辑、删除</div>
          <span class="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 sm:top-4">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <router-link to="/admin/fonts">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-xl p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl sm:rounded-2xl sm:p-6">
          <div class="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all duration-200 group-hover:bg-primary/20 sm:mb-1.5 sm:h-12 sm:w-12">
            <Icon name="type" :size="20" />
          </div>
          <div class="text-base font-bold text-foreground sm:text-lg">字体管理器</div>
          <div class="text-xs leading-relaxed text-muted-foreground sm:text-sm">上传、预览、管理手写字体，丰富签署风格</div>
          <span class="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 sm:top-4">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <router-link to="/admin/records">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-xl p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl sm:rounded-2xl sm:p-6">
          <div class="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all duration-200 group-hover:bg-primary/20 sm:mb-1.5 sm:h-12 sm:w-12">
            <Icon name="list" :size="20" />
          </div>
          <div class="text-base font-bold text-foreground sm:text-lg">签署记录</div>
          <div class="text-xs leading-relaxed text-muted-foreground sm:text-sm">查看所有签署历史，下载签署图片</div>
          <span class="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 sm:top-4">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <router-link to="/admin/settings">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-xl p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl sm:rounded-2xl sm:p-6">
          <div class="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all duration-200 group-hover:bg-primary/20 sm:mb-1.5 sm:h-12 sm:w-12">
            <Icon name="hand" :size="20" />
          </div>
          <div class="text-base font-bold text-foreground sm:text-lg">手写设置</div>
          <div class="text-xs leading-relaxed text-muted-foreground sm:text-sm">调整签署图片的手写效果参数</div>
          <span class="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 sm:top-4">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <Card class="group relative flex h-full cursor-pointer flex-col items-start gap-2 rounded-xl p-4 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl sm:rounded-2xl sm:p-6"
            @click="triggerImport">
        <div class="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all duration-200 group-hover:bg-primary/20 sm:mb-1.5 sm:h-12 sm:w-12">
          <Icon name="download" :size="20" />
        </div>
        <div class="text-base font-bold text-foreground sm:text-lg">导入模板</div>
        <div class="text-xs leading-relaxed text-muted-foreground sm:text-sm">从 ZIP 包导入协议模板（含背景图）</div>
        <span class="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 sm:top-4">
          <Icon name="arrow-right" :size="14" />
        </span>
      </Card>
    </div>
    <input ref="importFileInput" type="file" accept=".zip" class="hidden" @change="onImportChange" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import type { AdminStats } from '@/types'
import Icon from '@/components/Icon.vue'
import PageHeader from '@/components/PageHeader.vue'
import { Card } from '@/components/ui/card'
import { showToast } from '@/composables/useToast'

const stats = ref<AdminStats | null>(null)
const statsLoading = ref(true)
const importFileInput = ref<HTMLInputElement | null>(null)

async function loadStats() {
  statsLoading.value = true
  try {
    stats.value = await api.getStats()
  } catch (err) {
    stats.value = null
    console.error(err)
  } finally {
    statsLoading.value = false
  }
}

function triggerImport() {
  importFileInput.value?.click()
}

async function onImportChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const data = await api.importTemplate(file)
    showToast(`模板"${data.name}"导入成功！`, 'success')
    loadStats()
  } catch (err) {
    showToast('导入失败: ' + (err as Error).message, 'error')
  }
  input.value = ''
}

onMounted(loadStats)
</script>