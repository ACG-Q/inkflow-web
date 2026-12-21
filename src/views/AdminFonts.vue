<template>
  <InkPage
    title="字体管理"
    :description="batchLimitHint ? `上传并管理签署页面可用的手写字体，${batchLimitHint}` : '上传并管理签署页面可用的手写字体'"
  >
    <template #actions>
      <InkTooltip text="调整墨迹与签名参数">
        <Button variant="outline" as-child>
          <RouterLink to="/admin/settings">
            <Icon name="sliders" :size="15" />
            手写设置
          </RouterLink>
        </Button>
      </InkTooltip>
    </template>

    <InkUploadZone @select="fileInput?.click()" @drop="addFiles">
      <div v-if="selectedFiles.length" class="mt-3 flex flex-wrap justify-center gap-2">
        <span
          v-for="(f, i) in selectedFiles"
          :key="f.name + f.size"
          class="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
        >
          <Icon name="file-text" :size="13" />
          {{ f.name }}
          <InkTooltip :text="`移除 ${f.name}`">
            <button
              type="button"
              class="rounded-full p-0.5 text-secondary-foreground/70 hover:bg-primary/10 hover:text-primary"
              :aria-label="`移除 ${f.name}`"
              @click.stop="removeSelected(i)"
            >
              <Icon name="x" :size="12" />
            </button>
          </InkTooltip>
        </span>
      </div>
    </InkUploadZone>

    <div class="ink-upload-actions">
      <div class="flex flex-wrap items-center gap-2.5">
        <input
          id="fontFileInput"
          ref="fileInput"
          type="file"
          multiple
          accept=".ttf,.otf,.woff,.woff2"
          class="hidden"
          aria-label="选择字体文件"
          @change="onFileChange"
        />
        <InkTooltip text="选择本地字体文件">
          <Button type="button" variant="outline" size="sm" @click="fileInput?.click()">
            <Icon name="folder" :size="15" />
            选择文件
          </Button>
        </InkTooltip>
        <span class="text-[13px] text-muted-foreground">已选 {{ selectedFiles.length }} 个文件</span>
      </div>
      <InkTooltip :text="selectedFiles.length ? `上传已选的 ${selectedFiles.length} 个字体` : '请先选择字体文件'">
        <Button type="button" size="sm" :disabled="!selectedFiles.length || uploading" @click="upload">
          <InkSpinner v-if="uploading" size="sm" light />
          <Icon v-else name="upload" :size="15" />
          {{ uploading ? '上传中...' : selectedFiles.length ? `上传 ${selectedFiles.length} 个字体` : '上传字体' }}
        </Button>
      </InkTooltip>
    </div>

    <div class="ink-section-title">
      <h2>已上传字体</h2>
      <InkBadge tone="green">{{ total }}</InkBadge>
    </div>

    <div v-if="fontsLoading" class="ink-loading" role="status">
      <InkSpinner />
      <span>加载字体列表中...</span>
    </div>

    <InkEmptyState
      v-else-if="fontsError"
      icon="alert"
      tone="danger"
      title="加载失败"
      description="无法获取字体列表，请检查网络或后端服务。"
    >
      <InkTooltip text="重新加载字体列表">
        <Button variant="outline" size="sm" class="rounded-full" @click="loadFonts">重试</Button>
      </InkTooltip>
    </InkEmptyState>

    <InkEmptyState
      v-else-if="!fonts.length"
      icon="type"
      title="暂无字体"
      description="上传第一个字体文件后，签署页面即可使用它。"
    />

    <div v-else class="ink-font-grid">
      <article v-for="font in fonts" :key="font.id" class="ink-card ink-font-card">
        <div
          class="ink-font-preview"
          :style="{ fontFamily: `'${escapeCSSString(font.display_name)}', monospace` }"
          aria-hidden="true"
        >
          春风得意马蹄疾
        </div>
        <div class="ink-font-sample">让签署如墨水流淌 · Aa Bb 123</div>
        <div class="ink-font-meta">
          <div class="min-w-0">
            <template v-if="editingId === font.id">
              <Input
                v-model="editingName"
                class="h-8"
                aria-label="编辑字体名称"
                @keyup.enter="saveRename(font)"
                @blur="saveRename(font)"
              />
            </template>
            <template v-else>
              <b class="truncate" :title="font.display_name">{{ font.display_name }}</b>
              <span class="block truncate" :title="font.file">{{ font.file }}</span>
            </template>
          </div>
          <div class="ink-row-actions shrink-0">
            <InkTooltip v-if="editingId === font.id" text="保存名称">
              <button
                type="button"
                class="ink-row-btn"
                aria-label="保存名称"
                @click="saveRename(font)"
              >
                <Icon name="check" :size="15" />
              </button>
            </InkTooltip>
            <template v-else>
              <InkTooltip text="重命名">
                <button type="button" class="ink-row-btn" aria-label="重命名字体" @click="startRename(font)">
                  <Icon name="pencil" :size="15" />
                </button>
              </InkTooltip>
              <InkTooltip text="删除字体">
                <button
                  type="button"
                  class="ink-row-btn danger"
                  aria-label="删除字体"
                  @click="remove(font)"
                >
                  <Icon name="trash" :size="15" />
                </button>
              </InkTooltip>
            </template>
          </div>
        </div>
      </article>
    </div>

    <InkPagination
      v-if="!fontsLoading && !fontsError && total > 0"
      :page="page"
      :page-size="pageSize"
      :total="total"
      item-label="个字体"
      @update:page="onPageChange"
    />

    <Dialog v-model:open="reportOpen">
      <DialogContent class="sm:max-w-lg">
        <template v-if="report">
          <DialogHeader>
            <DialogTitle>导入结果</DialogTitle>
          </DialogHeader>
          <div class="flex flex-wrap gap-2">
            <InkBadge tone="green"><Icon name="check" :size="13" /> 成功 {{ report.uploaded.length }}</InkBadge>
            <InkBadge tone="paper"><Icon name="info" :size="13" /> 重复 {{ report.duplicates.length }}</InkBadge>
            <InkBadge tone="seal"><Icon name="alert" :size="13" /> 失败 {{ report.failed.length }}</InkBadge>
          </div>
          <div class="max-h-72 space-y-4 overflow-y-auto">
            <div v-if="report.uploaded.length">
              <h4 class="mb-2 text-sm font-semibold text-foreground">成功</h4>
              <ul class="space-y-1.5">
                <li v-for="item in report.uploaded" :key="item.id" class="flex items-center gap-2 text-sm">
                  <Icon name="check" :size="14" class="text-primary" />
                  <span class="min-w-0 truncate text-foreground">{{ item.display_name || item.original_filename }}</span>
                </li>
              </ul>
            </div>
            <div v-if="report.duplicates.length">
              <h4 class="mb-2 text-sm font-semibold text-foreground">重复（未导入）</h4>
              <ul class="space-y-1.5">
                <li v-for="item in report.duplicates" :key="item.original_filename" class="flex items-center gap-2 text-sm">
                  <Icon name="info" :size="14" class="text-muted-foreground" />
                  <span class="min-w-0 truncate text-foreground">{{ item.original_filename }}</span>
                </li>
              </ul>
            </div>
            <div v-if="report.failed.length">
              <h4 class="mb-2 text-sm font-semibold text-foreground">失败</h4>
              <ul class="space-y-1.5">
                <li v-for="item in report.failed" :key="item.original_filename" class="flex items-center gap-2 text-sm">
                  <Icon name="alert" :size="14" class="text-destructive" />
                  <span class="min-w-0 truncate text-foreground">{{ item.original_filename }}</span>
                  <span class="ml-auto flex-shrink-0 text-xs text-muted-foreground">{{ item.reason }}</span>
                </li>
              </ul>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" @click="closeReport">完成</Button>
          </DialogFooter>
        </template>
      </DialogContent>
    </Dialog>
  </InkPage>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/api'
import type { FontBatchReport, FontItem } from '@/types'
import Icon from '@/components/Icon.vue'
import InkPage from '@/components/ink/InkPage.vue'
import InkBadge from '@/components/ink/InkBadge.vue'
import InkEmptyState from '@/components/ink/InkEmptyState.vue'
import InkPagination from '@/components/ink/InkPagination.vue'
import InkSpinner from '@/components/ink/InkSpinner.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import InkUploadZone from '@/components/ink/InkUploadZone.vue'
import { showToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { escapeCSSString } from '@/utils/css'
import { PAGE_SIZE_FONTS, totalPages } from '@/components/ink/pagination'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

const ALLOWED_FONT_EXTS = ['ttf', 'otf', 'woff', 'woff2']

function getFontExt(file: File) {
  return file.name.split('.').pop()?.toLowerCase() || ''
}

const fonts = ref<FontItem[]>([])
const fontsLoading = ref(true)
const fontsError = ref(false)
const page = ref(1)
const pageSize = PAGE_SIZE_FONTS
const total = ref(0)
let loadSeq = 0
const fileInput = ref<HTMLInputElement | null>(null)
const editingId = ref<string | null>(null)
const editingName = ref('')
const selectedFiles = ref<File[]>([])
const uploading = ref(false)
const batchLimit = ref<number | null>(null)
const report = ref<FontBatchReport | null>(null)
const { confirm } = useConfirm()

const batchLimitHint = computed(() => {
  if (batchLimit.value === null) return ''
  return batchLimit.value === 0 ? '无单次导入数量上限' : `单次最多导入 ${batchLimit.value} 个文件`
})

const reportOpen = computed({
  get: () => report.value !== null,
  set: (v: boolean) => {
    if (!v) closeReport()
  },
})

function injectFontFace(font: FontItem) {
  const styleId = `font-${font.id}`
  if (document.getElementById(styleId)) return
  const style = document.createElement('style')
  style.id = styleId
  style.textContent = `
    @font-face {
      font-family: '${escapeCSSString(font.display_name)}';
      src: url('/static/fonts/${font.file}');
      font-display: swap;
    }
  `
  document.head.appendChild(style)
}

async function loadFonts() {
  const seq = ++loadSeq
  fontsLoading.value = true
  fontsError.value = false
  try {
    const data = await api.listFonts(page.value, pageSize)
    if (seq !== loadSeq) return
    const maxPage = totalPages(data.total, pageSize)
    if (page.value > maxPage) {
      page.value = maxPage
      await loadFonts()
      return
    }
    fonts.value = data.items
    total.value = data.total
    fonts.value.forEach(injectFontFace)
  } catch (err) {
    if (seq !== loadSeq) return
    fontsError.value = true
    console.error(err)
  } finally {
    if (seq === loadSeq) fontsLoading.value = false
  }
}

function onPageChange(next: number) {
  page.value = next
  loadFonts()
}

async function loadBatchLimit() {
  try {
    batchLimit.value = await api.getFontBatchLimit()
  } catch (err) {
    console.error(err)
  }
}

function addFiles(incoming: File[]) {
  let invalid = 0
  for (const file of incoming) {
    if (!ALLOWED_FONT_EXTS.includes(getFontExt(file))) {
      invalid++
      continue
    }
    const exists = selectedFiles.value.some(f => f.name === file.name && f.size === file.size)
    if (!exists) selectedFiles.value.push(file)
  }
  if (invalid > 0) showToast(`${invalid} 个文件格式不支持，仅支持 .ttf/.otf/.woff/.woff2`, 'error')
}

function onFileChange() {
  const list = fileInput.value?.files
  if (list) addFiles(Array.from(list))
  if (fileInput.value) fileInput.value.value = ''
}

function removeSelected(index: number) {
  selectedFiles.value.splice(index, 1)
}

async function upload() {
  if (!selectedFiles.value.length) { showToast('请先选择字体文件', 'error'); return }
  if (batchLimit.value !== null && batchLimit.value > 0 && selectedFiles.value.length > batchLimit.value) {
    showToast(`单次批量导入最多 ${batchLimit.value} 个文件，请减少后重试`, 'error')
    return
  }
  uploading.value = true
  try {
    const result = await api.uploadFonts(selectedFiles.value)
    report.value = result
    const batchTotal = result.uploaded.length + result.duplicates.length + result.failed.length
    if (result.uploaded.length === batchTotal) {
      showToast(`成功导入 ${result.uploaded.length} 个字体`, 'success')
    } else {
      showToast(`导入完成：成功 ${result.uploaded.length}，重复 ${result.duplicates.length}，失败 ${result.failed.length}`, 'info')
    }
    selectedFiles.value = []
    page.value = 1
    loadFonts()
  } catch (err) {
    showToast((err as Error).message || '上传请求失败', 'error')
  } finally {
    uploading.value = false
  }
}

function closeReport() {
  report.value = null
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && report.value) closeReport()
}

function startRename(font: FontItem) {
  editingId.value = font.id
  editingName.value = font.display_name
}

async function saveRename(font: FontItem) {
  if (editingId.value !== font.id) return
  const newName = editingName.value.trim()
  editingId.value = null
  if (!newName || newName === font.display_name) return
  try {
    await api.updateFont(font.id, newName)
    document.getElementById(`font-${font.id}`)?.remove()
    showToast('名称已更新', 'success')
  } catch (err) {
    showToast((err as Error).message || '请求失败', 'error')
  }
  loadFonts()
}

async function remove(font: FontItem) {
  if (!await confirm('确定要删除该字体吗？', '删除字体', 'danger')) return
  try {
    await api.deleteFont(font.id)
    showToast('字体已删除', 'success')
  } catch (err) {
    showToast((err as Error).message || '删除请求失败', 'error')
  }
  if (fonts.value.length === 1 && page.value > 1) {
    page.value -= 1
  }
  loadFonts()
}

function preventDocumentDefaults(e: Event) {
  e.preventDefault()
}

onMounted(() => {
  document.addEventListener('dragover', preventDocumentDefaults)
  document.addEventListener('drop', preventDocumentDefaults)
  document.addEventListener('keydown', onKeydown)
  loadFonts()
  loadBatchLimit()
})

onBeforeUnmount(() => {
  document.removeEventListener('dragover', preventDocumentDefaults)
  document.removeEventListener('drop', preventDocumentDefaults)
  document.removeEventListener('keydown', onKeydown)
})
</script>
