<template>
  <InkPage title="模板管理" description="配置协议底图、表单控件与规则，保存后即可发起签署">
    <template #actions>
      <InkTooltip text="导入模板 ZIP 文件">
        <Button variant="outline" @click="triggerImport">
          <Icon name="download" :size="16" />
          导入模板
        </Button>
      </InkTooltip>
      <InkTooltip text="新建空白协议模板">
        <Button as-child>
          <RouterLink to="/admin/editor">
            <Icon name="plus" :size="16" />
            新建模板
          </RouterLink>
        </Button>
      </InkTooltip>
    </template>

    <input
      ref="importFileInput"
      type="file"
      accept=".zip"
      class="hidden"
      aria-label="选择要导入的模板 ZIP 文件"
      @change="onImportChange"
    />

    <div class="ink-toolbar">
      <InkSearchInput v-model="keyword" placeholder="搜索模板名称" aria-label="搜索模板名称" />
      <InkBadge tone="paper">共 {{ total }} 份模板</InkBadge>
    </div>

    <div v-if="loading" class="ink-tpl-grid" aria-busy="true" aria-label="模板加载中">
      <div v-for="i in 6" :key="i" class="ink-card animate-pulse overflow-hidden">
        <div class="aspect-[16/10] bg-muted"></div>
        <div class="space-y-2 p-4">
          <div class="h-4 w-2/3 rounded bg-muted"></div>
          <div class="h-3 w-1/3 rounded bg-muted"></div>
        </div>
      </div>
    </div>

    <InkEmptyState
      v-else-if="loadError"
      icon="alert"
      tone="danger"
      title="加载失败"
      description="无法获取模板列表，请检查网络或后端服务。"
    >
      <InkTooltip text="重新加载模板列表">
        <Button variant="outline" size="sm" class="rounded-full" @click="fetchTemplates">重试</Button>
      </InkTooltip>
    </InkEmptyState>

    <InkEmptyState
      v-else-if="!templates.length && keyword.trim()"
      icon="search"
      title="没有匹配的模板"
      description="换一个关键词试试。"
    />

    <InkEmptyState
      v-else-if="!templates.length"
      icon="file-text"
      title="暂无模板"
      description="点击「新建模板」来创建您的第一份协议模板。"
    >
      <InkTooltip text="新建您的第一份模板">
        <Button size="sm" class="rounded-full px-5" as-child>
          <RouterLink to="/admin/editor">
            <Icon name="plus" :size="15" />
            新建模板
          </RouterLink>
        </Button>
      </InkTooltip>
    </InkEmptyState>

    <template v-else>
    <div class="ink-tpl-grid">
      <InkTemplateCard
        v-for="t in templates"
        :id="`tpl-card-${t.id}`"
        :key="t.id"
        :name="t.name || '未命名模板'"
        :image-url="t.bg_image_url"
        :meta="`创建于 ${formatDate(t.created_at)} · ${t.pageCount || 1} 页`"
        :tag="(t.pageCount || 1) > 1 ? `${t.pageCount} 页模板` : '协议模板'"
        deletable
        @delete="deleteTemplate(t)"
      >
        <InkTooltip text="编辑模板与控件">
          <Button size="sm" class="rounded-full" as-child>
            <RouterLink :to="`/admin/editor?id=${t.id}`">
              <Icon name="pencil" :size="14" />
              编辑
            </RouterLink>
          </Button>
        </InkTooltip>
        <InkTooltip text="导出模板 ZIP">
          <Button
            size="sm"
            variant="outline"
            class="rounded-full"
            :disabled="exporting === t.id"
            @click.stop="exportTemplateItem(t)"
          >
            <InkSpinner v-if="exporting === t.id" size="sm" />
            <Icon v-else name="download" :size="14" />
            导出
          </Button>
        </InkTooltip>
      </InkTemplateCard>
    </div>
    <InkPagination
      v-if="!loading && !loadError && total > 0"
      :page="page"
      :page-size="pageSize"
      :total="total"
      item-label="份模板"
      @update:page="onPageChange"
    />
    </template>
  </InkPage>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/api'
import type { Template } from '@/types'
import Icon from '@/components/Icon.vue'
import InkPage from '@/components/ink/InkPage.vue'
import InkBadge from '@/components/ink/InkBadge.vue'
import InkEmptyState from '@/components/ink/InkEmptyState.vue'
import InkPagination from '@/components/ink/InkPagination.vue'
import InkSearchInput from '@/components/ink/InkSearchInput.vue'
import InkSpinner from '@/components/ink/InkSpinner.vue'
import InkTemplateCard from '@/components/ink/InkTemplateCard.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import { PAGE_SIZE_TEMPLATES, totalPages } from '@/components/ink/pagination'
import { Button } from '@/components/ui/button'
import { showToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'

const templates = ref<Template[]>([])
const keyword = ref('')
const page = ref(1)
const pageSize = PAGE_SIZE_TEMPLATES
const total = ref(0)
const loading = ref(true)
const loadError = ref(false)
const exporting = ref<number | string | null>(null)
const importFileInput = ref<HTMLInputElement | null>(null)
const { confirm } = useConfirm()
let searchTimer: ReturnType<typeof setTimeout> | null = null
let loadSeq = 0

function formatDate(iso?: string) {
  return new Date(iso || Date.now()).toLocaleDateString('zh-CN')
}

async function fetchTemplates() {
  const seq = ++loadSeq
  loading.value = true
  loadError.value = false
  try {
    const data = await api.listTemplates(page.value, pageSize, keyword.value)
    if (seq !== loadSeq) return
    const maxPage = totalPages(data.total, pageSize)
    if (page.value > maxPage) {
      page.value = maxPage
      await fetchTemplates()
      return
    }
    templates.value = data.items
    total.value = data.total
  } catch {
    if (seq !== loadSeq) return
    loadError.value = true
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

function onPageChange(next: number) {
  page.value = next
  fetchTemplates()
}

watch(keyword, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    fetchTemplates()
  }, 300)
})

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})

async function deleteTemplate(t: Template) {
  if (!await confirm(`确定要删除模板《${t.name}》吗？删除后所有配置及关联的签署链接都将失效。`, '删除模板', 'danger')) return
  try {
    await api.deleteTemplate(t.id)
    showToast('模板已永久删除', 'success')
    const card = document.getElementById(`tpl-card-${t.id}`)
    const refresh = () => {
      if (templates.value.length === 1 && page.value > 1) page.value -= 1
      fetchTemplates()
    }
    if (card) {
      card.style.opacity = '0'
      card.style.transform = 'scale(0.9)'
      window.setTimeout(refresh, 300)
    } else {
      refresh()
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
