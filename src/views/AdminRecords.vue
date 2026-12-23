<template>
  <InkPage title="签署记录" description="查看所有签署历史，预览或下载签署图片">
    <template #actions>
      <div class="flex flex-wrap items-center gap-2.5">
        <div class="flex items-center gap-2">
          <span class="text-[13px] text-muted-foreground">排序：</span>
          <Select v-model="sortBy" @update:model-value="onSortChange">
            <SelectTrigger class="h-[38px] w-[140px]" aria-label="排序方式">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="time_desc">时间倒序</SelectItem>
              <SelectItem value="time_asc">时间正序</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="ink-view-switch" role="group" aria-label="视图切换">
          <InkTooltip text="缩略图视图">
            <button
              type="button"
              class="ink-view-btn"
              :class="{ active: viewMode === 'thumb' }"
              :aria-pressed="viewMode === 'thumb'"
              aria-label="缩略图视图"
              @click="setViewMode('thumb')"
            >
              <Icon name="grid" :size="15" />
              <span class="max-sm:hidden">缩略图</span>
            </button>
          </InkTooltip>
          <InkTooltip text="文件夹列表视图">
            <button
              type="button"
              class="ink-view-btn"
              :class="{ active: viewMode === 'list' }"
              :aria-pressed="viewMode === 'list'"
              aria-label="文件夹列表视图"
              @click="setViewMode('list')"
            >
              <Icon name="folder" :size="15" />
              <span class="max-sm:hidden">文件夹列表</span>
            </button>
          </InkTooltip>
        </div>
      </div>
    </template>

    <div v-if="recordsLoading" class="ink-loading" role="status">
      <InkSpinner />
      <span>正在加载签署记录...</span>
    </div>

    <InkEmptyState
      v-else-if="recordsError"
      icon="alert"
      tone="danger"
      title="加载失败"
      :description="recordsErrorMessage"
    >
      <Button variant="outline" size="sm" class="rounded-full" @click="loadRecords">重试</Button>
    </InkEmptyState>

    <InkEmptyState
      v-else-if="!records.length"
      icon="file-text"
      title="暂无签署记录"
      description="当用户签署协议后，记录将显示在这里。"
    />

    <div v-else class="ink-card ink-record-wrap">
      <div v-if="viewMode === 'thumb'" class="ink-rec-thumb-grid">
        <article v-for="record in records" :key="record.id" class="ink-rec-thumb-card">
          <button
            type="button"
            class="ink-rec-thumb-media"
            :aria-label="`预览 ${record.template_name || '未命名模板'} 的签署图片`"
            @click="previewRecordImages(record)"
          >
            <img
              v-if="coverUrl(record) && !isThumbBroken(record.id)"
              :src="coverUrl(record)"
              :alt="`${record.template_name || '未命名模板'} 签署图片`"
              loading="lazy"
              @error="markThumbBroken(record.id)"
            />
            <span v-else class="ink-rec-thumb-fallback">
              <InkMiniDoc />
              <span>暂无预览图</span>
            </span>
            <span v-if="recordPageCount(record) > 1" class="ink-rec-page-badge">
              <Icon name="layers" :size="12" />
              {{ recordPageCount(record) }} 页
            </span>
            <span class="ink-rec-thumb-eye" aria-hidden="true">
              <Icon name="eye" :size="15" />
            </span>
          </button>
          <div class="ink-rec-thumb-body">
            <div class="ink-rec-thumb-head">
              <div class="min-w-0">
                <h3 class="ink-rec-thumb-title" :title="record.template_name || '未命名模板'">
                  {{ record.template_name || '未命名模板' }}
                </h3>
                <span class="ink-rec-thumb-id">记录 #{{ record.id }}</span>
              </div>
              <InkTooltip text="查看填写内容详情">
                <Button
                  variant="ghost"
                  size="xs"
                  class="shrink-0 rounded-lg"
                  aria-label="查看填写内容详情"
                  @click="showFields(record)"
                >
                  <Icon name="file-text" :size="14" />
                  详情
                </Button>
              </InkTooltip>
            </div>
            <div class="ink-rec-thumb-meta">
              <span class="tabular-nums">{{ formatDate(record.created_at) }}</span>
              <span class="ink-ip">{{ record.ip || '-' }}</span>
            </div>
            <div class="ink-rec-thumb-actions">
              <InkTooltip text="预览签署图片">
                <button
                  type="button"
                  class="ink-row-btn"
                  aria-label="预览签署图片"
                  @click="previewRecordImages(record)"
                >
                  <Icon name="eye" :size="15" />
                </button>
              </InkTooltip>
              <InkTooltip :text="recordPageCount(record) > 1 ? '下载全部页面（ZIP）' : '下载签署图片'">
                <button
                  type="button"
                  class="ink-row-btn"
                  :disabled="downloadingId === record.id"
                  :aria-label="recordPageCount(record) > 1 ? '下载全部页面 ZIP' : '下载签署图片'"
                  @click="downloadRecord(record)"
                >
                  <InkSpinner v-if="downloadingId === record.id" size="sm" />
                  <Icon v-else name="download" :size="15" />
                </button>
              </InkTooltip>
              <InkTooltip text="返工">
                <button type="button" class="ink-row-btn" aria-label="返工" @click="rework(record)">
                  <Icon name="pencil" :size="15" />
                </button>
              </InkTooltip>
              <InkTooltip text="删除签署记录">
                <button
                  type="button"
                  class="ink-row-btn danger"
                  aria-label="删除签署记录"
                  @click="remove(record.id)"
                >
                  <Icon name="trash" :size="15" />
                </button>
              </InkTooltip>
            </div>
          </div>
        </article>
      </div>

      <div v-else class="ink-file-list" role="list" aria-label="签署记录文件列表">
        <article v-for="record in records" :key="record.id" class="ink-file-row" role="listitem">
          <button
            type="button"
            class="ink-file-thumb"
            :aria-label="`预览 ${record.template_name || '未命名模板'} 的签署图片`"
            @click="previewRecordImages(record)"
          >
            <img
              v-if="coverUrl(record) && !isThumbBroken(record.id)"
              :src="coverUrl(record)"
              :alt="`${record.template_name || '未命名模板'} 签署图片`"
              loading="lazy"
              @error="markThumbBroken(record.id)"
            />
            <InkMiniDoc v-else />
            <span v-if="recordPageCount(record) > 1" class="ink-file-page-badge">{{ recordPageCount(record) }}</span>
          </button>
          <div class="ink-file-info">
            <div class="ink-file-title-line">
              <span class="ink-file-title" :title="record.template_name || '未命名模板'">
                {{ record.template_name || '未命名模板' }}
              </span>
              <span class="ink-file-id">记录 #{{ record.id }}</span>
              <span v-if="recordPageCount(record) > 1" class="ink-rec-multi-pill">{{ recordPageCount(record) }} 页</span>
            </div>
            <InkTooltip text="查看填写内容详情">
              <button
                type="button"
                class="ink-file-detail"
                aria-label="查看填写内容详情"
                @click="showFields(record)"
              >
                <Icon name="file-text" :size="13" />
                查看填写内容
              </button>
            </InkTooltip>
          </div>
          <div class="ink-file-meta">
            <span class="tabular-nums">{{ formatDate(record.created_at) }}</span>
            <span class="ink-ip">{{ record.ip || '-' }}</span>
          </div>
          <div class="ink-file-actions ink-row-actions">
            <InkTooltip text="预览签署图片">
              <button
                type="button"
                class="ink-row-btn"
                aria-label="预览签署图片"
                @click="previewRecordImages(record)"
              >
                <Icon name="eye" :size="15" />
              </button>
            </InkTooltip>
            <InkTooltip :text="recordPageCount(record) > 1 ? '下载全部页面（ZIP）' : '下载签署图片'">
              <button
                type="button"
                class="ink-row-btn"
                :disabled="downloadingId === record.id"
                :aria-label="recordPageCount(record) > 1 ? '下载全部页面 ZIP' : '下载签署图片'"
                @click="downloadRecord(record)"
              >
                <InkSpinner v-if="downloadingId === record.id" size="sm" />
                <Icon v-else name="download" :size="15" />
              </button>
            </InkTooltip>
            <InkTooltip text="返工">
              <button type="button" class="ink-row-btn" aria-label="返工" @click="rework(record)">
                <Icon name="pencil" :size="15" />
              </button>
            </InkTooltip>
            <InkTooltip text="删除签署记录">
              <button
                type="button"
                class="ink-row-btn danger"
                aria-label="删除签署记录"
                @click="remove(record.id)"
              >
                <Icon name="trash" :size="15" />
              </button>
            </InkTooltip>
          </div>
        </article>
      </div>

      <div class="ink-record-foot">
        <span>共 {{ total }} 条签署记录</span>
        <span>按{{ sortBy === 'time_desc' ? '时间倒序' : '时间正序' }}排列</span>
      </div>
    </div>

    <InkPagination
      v-if="!recordsLoading && !recordsError && total > 0"
      :page="page"
      :page-size="pageSize"
      :total="total"
      item-label="条记录"
      @update:page="onPageChange"
    />

    <Dialog v-model:open="fieldsModalOpen">
      <DialogContent class="sm:max-w-md" :show-close-button="false">
        <div class="flex items-center justify-between">
          <h3 class="flex items-center gap-2 text-base font-semibold text-foreground">
            <Icon name="file-text" :size="16" /> 填写内容详情
          </h3>
          <div class="flex items-center gap-2">
            <InkTooltip v-if="fieldEntries.length" text="复制全部填写内容">
              <Button variant="outline" size="sm" class="gap-1.5" aria-label="复制全部填写内容" @click="copyFields">
                <Icon name="copy" :size="14" /> 复制
              </Button>
            </InkTooltip>
          </div>
        </div>
        <div
          v-if="fieldEntries.length"
          class="max-h-[60vh] overflow-y-auto rounded-lg border border-border/60 bg-muted/20 px-5 py-3"
        >
          <div
            v-for="(entry, idx) in fieldEntries"
            :key="entry[0]"
            class="flex items-baseline gap-0 text-[13px] leading-9"
            :class="idx < fieldEntries.length - 1 ? 'border-b border-dotted border-border/40' : ''"
          >
            <span class="shrink-0 text-muted-foreground">{{ entry[2] }}</span>
            <span class="mx-2 flex-1 translate-y-[-3px] border-b border-dotted border-border/30"></span>
            <template v-if="entry[3] === 'checkbox'">
              <span class="inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border shadow-xs transition-shadow"
                    :class="entry[4] ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card'">
                <svg
                  v-if="entry[4]"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="size-3"
                >
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </span>
            </template>
            <template v-else>
              <span class="shrink-0 font-medium text-foreground">{{ entry[1] || '—' }}</span>
            </template>
          </div>
        </div>
        <p v-else class="py-8 text-center text-sm text-muted-foreground">暂无填写内容</p>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="previewImageOpen">
      <DialogContent class="ink-record-preview-dialog sm:max-w-4xl p-0 gap-0 overflow-hidden" :show-close-button="false">
        <div class="ink-record-preview">
          <div class="ink-record-preview-head">
            <div class="min-w-0">
              <h3 class="ink-record-preview-title">
                {{ previewRecord?.template_name || '未命名模板' }}
              </h3>
              <p class="ink-record-preview-sub">
                记录 #{{ previewRecord?.id }} · 第 {{ previewPageIndex + 1 }} / {{ previewImageUrls.length }} 页
              </p>
            </div>
            <div class="ink-record-preview-actions">
              <Button
                v-if="previewRecord"
                variant="outline"
                size="sm"
                class="gap-1.5"
                :disabled="downloadingId === previewRecord.id"
                @click="downloadRecord(previewRecord)"
              >
                <InkSpinner v-if="downloadingId === previewRecord.id" size="sm" />
                <Icon v-else name="download" :size="14" />
                {{ previewImageUrls.length > 1 ? '下载全部（ZIP）' : '下载图片' }}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="关闭预览"
                @click="previewImageOpen = false"
              >
                <Icon name="x" :size="16" />
              </Button>
            </div>
          </div>

          <div class="ink-record-preview-stage">
            <button
              v-if="previewImageUrls.length > 1"
              type="button"
              class="ink-record-preview-arrow"
              :disabled="previewPageIndex <= 0"
              aria-label="上一页"
              @click="previewPageIndex -= 1"
            >
              <Icon name="chevron-left" :size="18" />
            </button>
            <img
              v-if="previewImageUrl"
              :src="previewImageUrl"
              :alt="`签署图片 第 ${previewPageIndex + 1} 页`"
              class="ink-record-preview-img"
            />
            <div v-else class="ink-record-preview-empty">
              <InkMiniDoc />
              <span>暂无预览图</span>
            </div>
            <button
              v-if="previewImageUrls.length > 1"
              type="button"
              class="ink-record-preview-arrow"
              :disabled="previewPageIndex >= previewImageUrls.length - 1"
              aria-label="下一页"
              @click="previewPageIndex += 1"
            >
              <Icon name="chevron-right" :size="18" />
            </button>
          </div>

          <div
            v-if="previewImageUrls.length > 1"
            class="ink-record-preview-strip"
            role="tablist"
            aria-label="预览页面切换"
          >
            <button
              v-for="(url, idx) in previewImageUrls"
              :key="`${url}-${idx}`"
              type="button"
              role="tab"
              class="ink-record-preview-thumb"
              :class="{ active: previewPageIndex === idx }"
              :aria-selected="previewPageIndex === idx"
              :aria-label="`查看第 ${idx + 1} 页`"
              @click="previewPageIndex = idx"
            >
              <img :src="url" :alt="`第 ${idx + 1} 页缩略图`" loading="lazy" />
              <span>第 {{ idx + 1 }} 页</span>
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </InkPage>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import type { SigningRecord } from '@/types'
import Icon from '@/components/Icon.vue'
import InkPage from '@/components/ink/InkPage.vue'
import InkEmptyState from '@/components/ink/InkEmptyState.vue'
import InkMiniDoc from '@/components/ink/InkMiniDoc.vue'
import InkPagination from '@/components/ink/InkPagination.vue'
import InkSpinner from '@/components/ink/InkSpinner.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import { PAGE_SIZE_RECORDS, totalPages } from '@/components/ink/pagination'
import {
  RECORDS_VIEW_STORAGE_KEY,
  resolveRecordsView,
  type RecordsViewMode,
} from '@/components/ink/recordsView'
import { showToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatDate } from '@/utils/date'
import { buildRecordDownloadName } from '@/utils/download'
import {
  downloadRecordImages,
  recordImageUrls,
  recordPageCount,
  triggerBlobDownload,
} from '@/utils/recordDownloads'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const records = ref<SigningRecord[]>([])
const recordsLoading = ref(true)
const recordsError = ref(false)
const recordsErrorMessage = ref('')
const templateControlsCache = ref(new Map<number, { id: string; label: string; type: string; x: number; y: number }[]>())
const fieldsModalOpen = ref(false)
const fieldEntries = ref<[string, string, string, string, boolean][]>([])
const previewRecord = ref<SigningRecord | null>(null)
const previewImageUrls = ref<string[]>([])
const previewPageIndex = ref(0)
const previewImageOpen = ref(false)
const previewImageUrl = computed(() => previewImageUrls.value[previewPageIndex.value] || null)
const downloadingId = ref<number | null>(null)
const sortBy = ref('time_desc')
const page = ref(1)
const pageSize = PAGE_SIZE_RECORDS
const total = ref(0)
const brokenThumbIds = ref<number[]>([])
let loadSeq = 0
const { confirm } = useConfirm()
const router = useRouter()

function readStoredView(): string | null {
  try {
    return localStorage.getItem(RECORDS_VIEW_STORAGE_KEY)
  } catch (err) {
    console.warn('读取签署记录视图偏好失败', err)
    return null
  }
}

const viewMode = ref<RecordsViewMode>(resolveRecordsView(readStoredView(), window.innerWidth))

watch(viewMode, (mode) => {
  try {
    localStorage.setItem(RECORDS_VIEW_STORAGE_KEY, mode)
  } catch (err) {
    console.warn('保存签署记录视图偏好失败', err)
  }
})

function setViewMode(mode: RecordsViewMode) {
  viewMode.value = mode
}

function isThumbBroken(id: number) {
  return brokenThumbIds.value.includes(id)
}

function markThumbBroken(id: number) {
  if (!brokenThumbIds.value.includes(id)) {
    brokenThumbIds.value = [...brokenThumbIds.value, id]
  }
}

async function fetchTemplateControls(templateId: number) {
  if (templateControlsCache.value.has(templateId)) return templateControlsCache.value.get(templateId)!
  try {
    const template = await api.getTemplate(templateId)
    const controls = (template.controls || []).map(c => ({ id: c.id, label: c.label || c.id, type: c.type, x: c.x, y: c.y }))
    templateControlsCache.value.set(templateId, controls)
    return controls
  } catch (err) {
    console.error('加载模板控件失败', err)
    return []
  }
}

function displayVal(val: unknown) {
  if (val === undefined || val === null) return ''
  return String(val)
}

async function showFields(record: SigningRecord) {
  const controls = await fetchTemplateControls(record.template_id)
  const fields = record.fields || {}
  const sorted = [...controls]
    .filter(c => c.id in fields)
    .sort((a, b) => {
      if (a.y !== b.y) return a.y - b.y
      return a.x - b.x
    })
  fieldEntries.value = sorted.map(c => {
    const raw = fields[c.id]
    const isCheckbox = c.type === 'checkbox'
    const checked = isCheckbox && (raw === true || raw === 'true')
    return [c.id, displayVal(raw), c.label || c.id, c.type, checked]
  })
  fieldsModalOpen.value = true
}

function downloadName(record: SigningRecord) {
  return buildRecordDownloadName(record.template_name, record.created_at, record.id)
}

function coverUrl(record: SigningRecord) {
  return recordImageUrls(record)[0] || ''
}

function previewRecordImages(record: SigningRecord) {
  previewRecord.value = record
  previewImageUrls.value = recordImageUrls(record)
  previewPageIndex.value = 0
  previewImageOpen.value = true
}

async function downloadRecord(record: SigningRecord) {
  if (downloadingId.value === record.id) return
  downloadingId.value = record.id
  try {
    const bundle = await downloadRecordImages(record, downloadName(record))
    triggerBlobDownload(bundle.blob, bundle.filename)
    showToast(bundle.multi ? `已打包下载 ${recordPageCount(record)} 页签署图片` : '签署图片已下载', 'success')
  } catch (err) {
    showToast('下载失败：' + (err as Error).message, 'error')
  } finally {
    downloadingId.value = null
  }
}

async function remove(recordId: number) {
  if (!await confirm('确定要删除这条签署记录吗？删除后无法恢复。', '删除记录', 'danger')) return
  try {
    await api.deleteRecord(recordId)
    showToast('删除成功', 'success')
    if (records.value.length === 1 && page.value > 1) {
      page.value -= 1
    }
    await loadRecords()
  } catch (err) {
    showToast('删除失败：' + (err as Error).message, 'error')
  }
}

function rework(record: SigningRecord) {
  router.push({ name: 'sign', query: { template_id: String(record.template_id), record_id: String(record.id) } })
}

function copyFields() {
  const text = fieldEntries.value
    .map(([key, val, label]) => `${label}: ${val || ''}`)
    .join('\n')
  navigator.clipboard.writeText(text).then(() => {
    showToast('已复制到剪贴板', 'success')
  }).catch(() => {
    showToast('复制失败', 'error')
  })
}

async function loadRecords() {
  const seq = ++loadSeq
  recordsLoading.value = true
  recordsError.value = false
  try {
    const data = await api.listRecords(page.value, pageSize, sortBy.value)
    if (seq !== loadSeq) return
    const maxPage = totalPages(data.total, pageSize)
    if (page.value > maxPage) {
      page.value = maxPage
      await loadRecords()
      return
    }
    records.value = data.items
    total.value = data.total
    brokenThumbIds.value = []
  } catch (err) {
    if (seq !== loadSeq) return
    recordsError.value = true
    recordsErrorMessage.value = (err as Error).message
    showToast('加载记录失败：' + (err as Error).message, 'error')
  } finally {
    if (seq === loadSeq) recordsLoading.value = false
  }
}

function onSortChange() {
  page.value = 1
  loadRecords()
}

function onPageChange(next: number) {
  page.value = next
  loadRecords()
}

onMounted(loadRecords)

onBeforeUnmount(() => {
  templateControlsCache.value.clear()
})
</script>
