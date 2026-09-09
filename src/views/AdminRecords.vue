<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <div class="mb-8 flex items-center justify-between gap-4">
      <PageHeader icon="list" title="签署记录" description="查看所有签署历史，预览或下载签署图片" />
      <div class="flex items-center gap-2">
        <span class="text-sm text-muted-foreground">排序：</span>
        <Select v-model="sortBy" @update:model-value="loadRecords">
          <SelectTrigger class="w-[140px] h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="time_desc">时间倒序</SelectItem>
            <SelectItem value="time_asc">时间正序</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>

    <div v-if="recordsLoading" class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="i in 6" :key="i" class="rounded-2xl border bg-card p-5 animate-pulse">
        <div class="aspect-[16/10] rounded-lg bg-muted mb-3"></div>
        <div class="h-5 bg-muted rounded w-2/3 mb-2"></div>
        <div class="h-3 bg-muted rounded w-1/3"></div>
      </div>
    </div>

    <div v-else-if="recordsError" class="flex flex-col items-center gap-4 rounded-xl border bg-card py-16 text-center shadow-sm">
      <div class="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <Icon name="alert" :size="32" />
      </div>
      <div>
        <h3 class="text-lg font-semibold text-foreground">加载失败</h3>
        <p class="mt-1 text-sm text-muted-foreground">{{ recordsErrorMessage }}</p>
      </div>
      <Button variant="outline" size="sm" @click="loadRecords">重试</Button>
    </div>

    <div v-else-if="!records.length" class="flex flex-col items-center gap-4 rounded-xl border bg-card py-16 text-center shadow-sm">
      <div class="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon name="file-text" :size="32" />
      </div>
      <div>
        <h3 class="text-lg font-semibold text-foreground">暂无签署记录</h3>
        <p class="mt-1 text-sm text-muted-foreground">当用户签署协议后，记录将显示在这里。</p>
      </div>
    </div>

    <div v-else>
      <!-- 桌面端表格 -->
      <div class="hidden sm:block overflow-x-auto rounded-xl border bg-card shadow-sm">
        <Table class="min-w-[640px]">
          <TableHeader>
            <TableRow>
              <TableHead class="w-40">模板名称</TableHead>
              <TableHead>填写内容</TableHead>
              <TableHead>签署时间</TableHead>
              <TableHead class="hidden md:table-cell">IP地址</TableHead>
              <TableHead class="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="record in records" :key="record.id">
              <TableCell><Badge variant="secondary" class="text-xs">{{ record.template_name }}</Badge></TableCell>
              <TableCell>
                <Button variant="ghost" size="sm" @click="showFields(record)">
                  <Icon name="file-text" :size="14" /> <span class="hidden sm:inline">查看详情</span>
                </Button>
              </TableCell>
              <TableCell class="text-muted-foreground text-sm">{{ formatDate(record.created_at) }}</TableCell>
              <TableCell class="hidden md:table-cell">
                <code class="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">{{ record.ip || '-' }}</code>
              </TableCell>
              <TableCell>
                <div class="flex items-center justify-end gap-0.5">
                  <Button variant="ghost" size="icon" class="h-11 w-11" @click="previewImage(record.image_url)" title="预览" aria-label="预览签署图片">
                    <Icon name="eye" :size="14" />
                  </Button>
                  <Button variant="ghost" size="icon" class="h-11 w-11" as-child title="下载图片" aria-label="下载签署图片">
                    <a :href="record.image_url" download><Icon name="download" :size="14" /></a>
                  </Button>
                  <Button variant="ghost" size="icon" class="h-11 w-11" @click="rework(record)" title="返工" aria-label="返工">
                    <Icon name="pencil" :size="14" />
                  </Button>
                  <Button variant="ghost" size="icon" class="h-11 w-11 text-destructive hover:text-destructive"
                          @click="remove(record.id)" title="删除" aria-label="删除签署记录">
                    <Icon name="trash" :size="14" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <!-- 移动端卡片 -->
      <div class="sm:hidden flex flex-col gap-3">
        <div v-for="record in records" :key="record.id" class="rounded-xl border bg-card p-4 shadow-sm">
          <div class="mb-3 flex items-center justify-between">
            <Badge variant="secondary" class="text-xs">{{ record.template_name }}</Badge>
            <span class="text-xs text-muted-foreground">{{ formatDate(record.created_at) }}</span>
          </div>
          <div class="flex items-center gap-1">
            <Button variant="ghost" size="sm" class="flex-1 justify-start" @click="showFields(record)">
              <Icon name="file-text" :size="14" /> 查看详情
            </Button>
            <Button variant="ghost" size="icon" class="h-11 w-11" @click="previewImage(record.image_url)" title="预览" aria-label="预览签署图片">
              <Icon name="eye" :size="14" />
            </Button>
            <Button variant="ghost" size="icon" class="h-11 w-11" as-child title="下载图片" aria-label="下载签署图片">
              <a :href="record.image_url" download><Icon name="download" :size="14" /></a>
            </Button>
            <Button variant="ghost" size="icon" class="h-11 w-11" @click="rework(record)" title="返工" aria-label="返工">
              <Icon name="pencil" :size="14" />
            </Button>
            <Button variant="ghost" size="icon" class="h-11 w-11 text-destructive hover:text-destructive"
                    @click="remove(record.id)" title="删除" aria-label="删除签署记录">
              <Icon name="trash" :size="14" />
            </Button>
          </div>
        </div>
      </div>
    </div>

    <Dialog v-model:open="fieldsModalOpen">
      <DialogContent class="sm:max-w-md" :show-close-button="false">
        <div class="flex items-center justify-between">
          <h3 class="flex items-center gap-2 text-base font-semibold text-foreground">
            <Icon name="file-text" :size="16" /> 填写内容详情
          </h3>
          <div class="flex items-center gap-2">
            <Button v-if="fieldEntries.length" variant="outline" size="sm" class="gap-1.5" @click="copyFields">
              <Icon name="copy" :size="14" /> 复制
            </Button>
          </div>
        </div>
        <div v-if="fieldEntries.length"
             class="overflow-y-auto max-h-[60vh] rounded-lg border border-border/60 bg-muted/20 px-5 py-3">
          <div v-for="(entry, idx) in fieldEntries" :key="entry[0]"
               class="flex items-baseline gap-0 text-[13px] leading-9"
               :class="idx < fieldEntries.length - 1 ? 'border-b border-dotted border-border/40' : ''">
            <span class="shrink-0 text-muted-foreground">{{ entry[2] }}</span>
            <span class="flex-1 mx-2 border-b border-dotted border-border/30 translate-y-[-3px]"></span>
            <template v-if="entry[3] === 'checkbox'">
              <span class="shrink-0 flex items-center gap-1.5">
                <span class="inline-flex size-4 items-center justify-center rounded-[4px] border shadow-xs transition-shadow"
                      :class="entry[4]
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input bg-card'">
                  <svg v-if="entry[4]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
                       fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
                       class="size-3">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </span>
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
      <DialogContent class="sm:max-w-2xl" :show-close-button="false">
        <img v-if="previewImageUrl" :src="previewImageUrl" alt="签署图片" loading="lazy" class="max-h-[70vh] w-full rounded-lg object-contain" />
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import type { SigningRecord } from '@/types'
import Icon from '@/components/Icon.vue'
import PageHeader from '@/components/PageHeader.vue'
import { showToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatDate } from '@/utils/date'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const records = ref<SigningRecord[]>([])
const recordsLoading = ref(true)
const recordsError = ref(false)
const recordsErrorMessage = ref('')
const templateControlsCache = ref(new Map<number, { id: string; label: string; type: string; x: number; y: number }[]>())
const fieldsModalOpen = ref(false)
const fieldEntries = ref<[string, string, string, string, boolean][]>([])
const previewImageUrl = ref<string | null>(null)
const previewImageOpen = ref(false)
const sortBy = ref('time_desc')
const { confirm } = useConfirm()
const router = useRouter()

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

function previewImage(url: string) {
  previewImageUrl.value = url
  previewImageOpen.value = true
}

async function remove(recordId: number) {
  if (!await confirm('确定要删除这条签署记录吗？删除后无法恢复。', '删除记录', 'danger')) return
  try {
    await api.deleteRecord(recordId)
    showToast('删除成功', 'success')
    loadRecords()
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
  recordsLoading.value = true
  recordsError.value = false
  try {
    records.value = await api.listRecords(1, 100, sortBy.value)
  } catch (err) {
    recordsError.value = true
    recordsErrorMessage.value = (err as Error).message
    showToast('加载记录失败：' + (err as Error).message, 'error')
  } finally {
    recordsLoading.value = false
  }
}

onMounted(loadRecords)

onBeforeUnmount(() => {
  templateControlsCache.value.clear()
})
</script>