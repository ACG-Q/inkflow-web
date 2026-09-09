<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <div class="mb-8">
      <PageHeader icon="file-text" title="字体管理器" description="上传并管理签署页面可用的手写字体" />
    </div>

    <Card class="p-6">
      <div
        class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors hover:border-primary/60 sm:p-10"
        :class="{ 'border-primary bg-primary/5': dragOver }"
        @click="fileInput?.click()"
        @dragenter.prevent="dragOver = true"
        @dragover.prevent="dragOver = true"
        @dragleave.prevent="dragOver = false"
        @drop.prevent="onDrop"
      >
        <div class="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon name="upload" :size="24" />
        </div>
        <div class="text-base font-semibold text-foreground">拖拽字体文件到此处</div>
        <div class="text-sm text-muted-foreground">或点击本区域选择文件 · 支持 .ttf / .otf / .woff / .woff2 · 可多选</div>
        <div v-if="selectedFiles.length" class="mt-3 flex flex-wrap justify-center gap-2">
          <span v-for="(f, i) in selectedFiles" :key="f.name + f.size"
                class="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <Icon name="file-text" :size="13" /> {{ f.name }}
            <button type="button" class="text-primary/70 hover:text-primary" :aria-label="`移除 ${f.name}`"
                    @click.stop="removeSelected(i)">
              <Icon name="x" :size="12" />
            </button>
          </span>
        </div>
        <p v-if="batchLimitHint" class="text-xs text-muted-foreground">{{ batchLimitHint }}</p>
      </div>

      <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <input id="fontFileInput" ref="fileInput" type="file" multiple accept=".ttf,.otf,.woff,.woff2"
                 class="hidden" aria-label="选择字体文件" @change="onFileChange" />
          <Button type="button" variant="outline" @click="fileInput?.click()">
            <Icon name="folder" :size="15" /> 选择文件
          </Button>
          <span class="text-sm text-muted-foreground">已选 {{ selectedFiles.length }} 个文件</span>
        </div>
        <Button type="button" :disabled="!selectedFiles.length || uploading" @click="upload">
          <Icon name="upload" :size="16" />
          {{ uploading ? '上传中...' : selectedFiles.length ? `上传 ${selectedFiles.length} 个字体` : '上传字体' }}
        </Button>
      </div>
    </Card>

    <section class="mt-10">
      <div class="mb-4 flex items-center gap-2">
        <h2 class="text-lg font-semibold text-foreground">已上传字体</h2>
        <Badge variant="secondary">{{ fonts.length }}</Badge>
      </div>

      <div v-if="fontsLoading" class="flex items-center justify-center gap-2 py-16 text-muted-foreground">
        <span class="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden="true" />
        加载字体列表中...
      </div>

      <div v-else-if="!fonts.length && !fontsError"
           class="flex flex-col items-center gap-3 rounded-xl border bg-card py-16 text-center shadow-sm">
        <div class="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon name="file-text" :size="28" />
        </div>
        <h3 class="text-lg font-semibold text-foreground">暂无字体</h3>
        <p class="text-sm text-muted-foreground">上传第一个字体文件后，签署页面即可使用它。</p>
      </div>

      <div v-else-if="fontsError"
           class="flex flex-col items-center gap-3 rounded-xl border bg-card py-16 text-center shadow-sm">
        <div class="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <Icon name="alert" :size="28" />
        </div>
        <h3 class="text-lg font-semibold text-foreground">加载失败</h3>
        <p class="text-sm text-muted-foreground">无法获取字体列表，请检查网络或后端服务。</p>
        <Button variant="outline" size="sm" @click="loadFonts">重试</Button>
      </div>

      <div v-else class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <Card v-for="font in fonts" :key="font.id" class="p-4 transition-shadow hover:shadow-md">
          <div class="flex h-24 items-center justify-center rounded-lg bg-muted text-xl text-foreground"
               :style="{ fontFamily: `'${escapeCSSString(font.display_name)}', monospace` }">Aa Bb 123</div>
          <div class="mt-3 flex items-center justify-between gap-2">
            <Input v-if="editingId === font.id" v-model="editingName" class="h-8"
                   aria-label="编辑字体名称"
                   @keyup.enter="saveRename(font)" @blur="saveRename(font)" />
            <span v-else class="min-w-0 truncate text-sm font-semibold text-foreground" :title="font.display_name">
              {{ font.display_name }}
            </span>
            <div class="flex flex-shrink-0 items-center gap-1">
              <Button v-if="editingId === font.id" type="button" variant="ghost" size="sm" title="保存名称"
                      @click="saveRename(font)" class="h-11 w-11 px-0" aria-label="保存名称">
                <Icon name="check" :size="15" />
              </Button>
              <template v-else>
                <Button type="button" variant="ghost" size="sm" title="重命名"
                        @click="startRename(font)" class="h-11 w-11 px-0" aria-label="重命名字体">
                  <Icon name="pencil" :size="15" />
                </Button>
                <Button type="button" variant="ghost" size="sm" title="删除字体" class="h-11 w-11 px-0 text-destructive hover:text-destructive"
                        @click="remove(font)" aria-label="删除字体">
                  <Icon name="trash" :size="15" />
                </Button>
              </template>
            </div>
          </div>
        </Card>
      </div>
    </section>

    <Dialog v-model:open="reportOpen">
      <DialogContent class="sm:max-w-lg">
        <template v-if="report">
        <DialogHeader>
          <DialogTitle>导入结果</DialogTitle>
        </DialogHeader>
        <div class="flex flex-wrap gap-2">
          <Badge class="bg-primary/10 text-primary hover:bg-primary/10">
            <Icon name="check" :size="14" /> 成功 {{ report.uploaded.length }}
          </Badge>
          <Badge variant="secondary"><Icon name="info" :size="14" /> 重复 {{ report.duplicates.length }}</Badge>
          <Badge class="bg-destructive/10 text-destructive hover:bg-destructive/10">
            <Icon name="alert" :size="14" /> 失败 {{ report.failed.length }}
          </Badge>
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
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api } from '@/api'
import type { FontBatchReport, FontItem } from '@/types'
import Icon from '@/components/Icon.vue'
import PageHeader from '@/components/PageHeader.vue'
import { showToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { escapeCSSString } from '@/utils/css'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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
const fileInput = ref<HTMLInputElement | null>(null)
const dragOver = ref(false)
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
  fontsLoading.value = true
  fontsError.value = false
  try {
    fonts.value = await api.listFonts()
    fonts.value.forEach(injectFontFace)
  } catch (err) {
    fontsError.value = true
    console.error(err)
  } finally {
    fontsLoading.value = false
  }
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

function onDrop(e: DragEvent) {
  dragOver.value = false
  const list = e.dataTransfer?.files
  if (list) addFiles(Array.from(list))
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
    const total = result.uploaded.length + result.duplicates.length + result.failed.length
    if (result.uploaded.length === total) {
      showToast(`成功导入 ${result.uploaded.length} 个字体`, 'success')
    } else {
      showToast(`导入完成：成功 ${result.uploaded.length}，重复 ${result.duplicates.length}，失败 ${result.failed.length}`, 'info')
    }
    selectedFiles.value = []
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