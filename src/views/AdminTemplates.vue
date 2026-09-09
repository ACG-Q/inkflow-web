<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <div class="mb-8 flex items-center justify-between gap-4">
      <PageHeader icon="file-text" title="模板管理" description="查看和管理所有协议模板" />
      <div class="flex items-center gap-2">
        <Button variant="outline" size="sm" class="rounded-full shadow-sm" @click="triggerImport">
          <Icon name="download" :size="16" /> 导入模板
        </Button>
        <Button size="sm" class="rounded-full shadow-sm" as-child>
          <router-link to="/admin/editor"><Icon name="plus" :size="16" /> 新建模板</router-link>
        </Button>
      </div>
    </div>
    <input ref="importFileInput" type="file" accept=".zip" class="hidden" aria-label="选择要导入的模板 ZIP 文件" @change="onImportChange" />

    <div v-if="loading" class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="i in 6" :key="i" class="rounded-2xl border bg-card p-5 animate-pulse">
        <div class="aspect-[16/10] rounded-lg bg-muted mb-3"></div>
        <div class="h-5 bg-muted rounded w-2/3 mb-2"></div>
        <div class="h-3 bg-muted rounded w-1/3"></div>
      </div>
    </div>

    <div v-else-if="!templates.length && !loadError"
         class="flex flex-col items-center gap-3 rounded-xl border bg-card py-16 text-center shadow-sm">
      <div class="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon name="file-text" :size="28" />
      </div>
      <h3 class="text-lg font-semibold text-foreground">暂无模板</h3>
      <p class="text-sm text-muted-foreground">点击「新建模板」来创建您的第一份协议模板。</p>
      <Button class="rounded-full px-7" as-child>
        <router-link to="/admin/editor"><Icon name="plus" :size="16" /> 新建模板</router-link>
      </Button>
    </div>

    <div v-else-if="loadError"
         class="flex flex-col items-center gap-3 rounded-xl border bg-card py-16 text-center shadow-sm">
      <div class="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <Icon name="alert" :size="28" />
      </div>
      <h3 class="text-lg font-semibold text-foreground">加载失败</h3>
      <p class="text-sm text-muted-foreground">无法获取模板列表，请检查网络或后端服务。</p>
      <Button variant="outline" size="sm" @click="fetchTemplates">重试</Button>
    </div>

    <div v-else class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <Card v-for="t in templates" :key="t.id"
            class="group relative flex flex-col gap-0 overflow-hidden rounded-xl bg-card p-0 shadow-sm ring-1 ring-foreground/10 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:ring-primary/30"
            :id="`tpl-card-${t.id}`">
        <Button variant="ghost" size="icon" :aria-label="`删除模板 ${t.name || '未命名模板'}`"
                class="absolute top-3 right-3 z-[var(--z-dropdown)] h-11 w-11 bg-card/85 text-muted-foreground opacity-0 backdrop-blur transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                @click="deleteTemplate(t)">
          <Icon name="trash" :size="14" />
        </Button>
        <div class="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-muted to-border">
          <img v-if="t.bg_image_url" :src="t.bg_image_url" alt="bg" loading="lazy" width="320" height="200"
               class="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]" />
          <div v-else class="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/15 via-card to-muted text-muted-foreground">
            <Icon name="file-text" :size="32" />
            <span class="max-w-4/5 truncate text-[13px] font-semibold tracking-wide">{{ t.name || '未命名模板' }}</span>
          </div>
          <div class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/30 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
        </div>
        <div class="flex flex-1 flex-col gap-1.5 px-5 py-4">
          <h3 class="truncate text-[16px] font-bold leading-tight text-foreground">{{ t.name || '未命名模板' }}</h3>
          <p class="text-xs text-muted-foreground">
            创建于 {{ formatDate(t.created_at) }}
          </p>
          <div class="mt-auto flex gap-2 pt-2">
            <Button size="sm" class="flex-1 rounded-full shadow-sm transition-transform active:scale-[0.98]" as-child>
              <router-link :to="`/admin/editor?id=${t.id}`"><Icon name="pencil" :size="14" /> 编辑</router-link>
            </Button>
            <Button size="sm" variant="outline" class="rounded-full shadow-sm transition-transform active:scale-[0.98]"
                    :disabled="exporting === t.id" @click.stop="exportTemplateItem(t)">
              <Icon name="download" :size="14" :class="{ 'animate-spin': exporting === t.id }" /> 导出
            </Button>
          </div>
        </div>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import type { Template } from '@/types'
import Icon from '@/components/Icon.vue'
import PageHeader from '@/components/PageHeader.vue'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { showToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'

const templates = ref<Template[]>([])
const loading = ref(true)
const loadError = ref(false)
const exporting = ref<number | string | null>(null)
const importFileInput = ref<HTMLInputElement | null>(null)
const { confirm } = useConfirm()

function formatDate(iso?: string) {
  return new Date(iso || Date.now()).toLocaleDateString('zh-CN')
}

async function fetchTemplates() {
  loading.value = true
  loadError.value = false
  try {
    const data = await api.listTemplates()
    templates.value = data || []
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

async function deleteTemplate(t: Template) {
  if (!await confirm(`确定要删除模板《${t.name}》吗？删除后所有配置及关联的签署链接都将失效。`, '删除模板', 'danger')) return
  try {
    await api.deleteTemplate(t.id)
    showToast('模板已永久删除', 'success')
    const card = document.getElementById(`tpl-card-${t.id}`)
    if (card) {
      card.style.opacity = '0'
      card.style.transform = 'scale(0.9)'
      window.setTimeout(fetchTemplates, 300)
    } else {
      fetchTemplates()
    }
  } catch (err) {
    showToast((err as Error).message || '请求失败，请检查网络', 'error')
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
    fetchTemplates()
  } catch (err) {
    showToast('导入失败: ' + (err as Error).message, 'error')
  }
  input.value = ''
}

async function exportTemplateItem(t: Template) {
  exporting.value = t.id
  try {
    const { blob, filename } = await api.exportTemplate(t.id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.download = filename
    a.href = url
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast('导出成功', 'success')
  } catch (err) {
    showToast('导出失败: ' + (err as Error).message, 'error')
  } finally {
    exporting.value = null
  }
}

onMounted(fetchTemplates)
</script>
