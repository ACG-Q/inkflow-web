<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <PageHeader icon="grip" title="管理仪表盘" description="欢迎回来，这里是协议签署系统的管理中心" />

    <div v-if="statsLoading" class="mb-9 py-8 text-center text-muted-foreground">正在加载统计数据...</div>
    <div v-else-if="stats" class="mb-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card class="flex items-center gap-4 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg">
          <div class="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors hover:bg-primary/15">
            <Icon name="file-text" :size="20" />
          </div>
          <div>
            <div class="text-3xl leading-tight font-bold text-foreground tabular-nums">{{ stats.template_count }}</div>
            <div class="mt-0.5 text-[13px] tracking-wider text-muted-foreground uppercase">模板总数</div>
          </div>
        </Card>
        <Card class="flex items-center gap-4 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-500/60 hover:shadow-lg">
          <div class="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 transition-colors hover:bg-blue-500/15 dark:bg-blue-500/15 dark:text-blue-400">
            <Icon name="list" :size="20" />
          </div>
          <div>
            <div class="text-3xl leading-tight font-bold text-foreground tabular-nums">{{ stats.record_count }}</div>
            <div class="mt-0.5 text-[13px] tracking-wider text-muted-foreground uppercase">签署记录</div>
          </div>
        </Card>
        <Card class="flex items-center gap-4 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-lg">
          <div class="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 transition-colors hover:bg-amber-500/15 dark:bg-amber-500/15 dark:text-amber-400">
            <Icon name="type" :size="20" />
          </div>
          <div>
            <div class="text-3xl leading-tight font-bold text-foreground tabular-nums">{{ stats.fonts_count }}</div>
            <div class="mt-0.5 text-[13px] tracking-wider text-muted-foreground uppercase">字体数量</div>
          </div>
        </Card>
      </div>
    <div v-else class="mb-9 py-8 text-center text-muted-foreground">无法加载统计数据</div>

    <div class="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
      <router-link to="/admin/editor">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl">
          <div class="mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-all group-hover:bg-gradient-to-br group-hover:from-primary group-hover:to-chart-2 group-hover:text-white">
            <Icon name="pencil" :size="22" />
          </div>
          <div class="text-lg leading-6 font-bold text-foreground">模板编辑器</div>
          <div class="text-sm leading-relaxed text-muted-foreground">创建或编辑协议模板，添加控件、设置关联规则</div>
          <span class="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <router-link to="/admin/fonts">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-amber-500/60 hover:shadow-xl">
          <div class="mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 transition-all group-hover:bg-gradient-to-br group-hover:from-amber-600 group-hover:to-amber-500 group-hover:text-white dark:bg-amber-500/15 dark:text-amber-400">
            <Icon name="type" :size="22" />
          </div>
          <div class="text-lg leading-6 font-bold text-foreground">字体管理器</div>
          <div class="text-sm leading-relaxed text-muted-foreground">上传、预览、管理手写字体，丰富签署风格</div>
          <span class="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <router-link to="/admin/records">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-500/60 hover:shadow-xl">
          <div class="mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 transition-all group-hover:bg-gradient-to-br group-hover:from-blue-600 group-hover:to-blue-500 group-hover:text-white dark:bg-blue-500/15 dark:text-blue-400">
            <Icon name="list" :size="22" />
          </div>
          <div class="text-lg leading-6 font-bold text-foreground">签署记录</div>
          <div class="text-sm leading-relaxed text-muted-foreground">查看所有签署历史，下载签署图片</div>
          <span class="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <router-link to="/admin/settings">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-violet-500/60 hover:shadow-xl">
          <div class="mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600 transition-all group-hover:bg-gradient-to-br group-hover:from-violet-600 group-hover:to-violet-500 group-hover:text-white dark:bg-violet-500/15 dark:text-violet-400">
            <Icon name="hand" :size="22" />
          </div>
          <div class="text-lg leading-6 font-bold text-foreground">手写设置</div>
          <div class="text-sm leading-relaxed text-muted-foreground">调整签署图片的手写效果参数</div>
          <span class="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <Card class="group relative flex h-full cursor-pointer flex-col items-start gap-2 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-rose-500/60 hover:shadow-xl"
            @click="triggerImport">
        <div class="mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 transition-all group-hover:bg-gradient-to-br group-hover:from-rose-600 group-hover:to-rose-500 group-hover:text-white dark:bg-rose-500/15 dark:text-rose-400">
          <Icon name="download" :size="22" />
        </div>
        <div class="text-lg leading-6 font-bold text-foreground">导入模板</div>
        <div class="text-sm leading-relaxed text-muted-foreground">从 ZIP 包导入协议模板（含背景图）</div>
        <span class="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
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
    alert(`模板"${data.name}"导入成功！`)
    loadStats()
  } catch (err) {
    alert('导入请求失败: ' + (err as Error).message)
  }
  input.value = ''
}

onMounted(loadStats)
</script>