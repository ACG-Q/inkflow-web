<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <div class="mb-8">
      <PageHeader icon="list" title="签署记录" description="查看所有签署历史，预览或下载签署图片" />
    </div>

    <div v-if="recordsLoading" class="py-16 text-center text-muted-foreground">正在加载签署记录...</div>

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

    <div v-else class="overflow-hidden rounded-xl border bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead class="w-48">模板名称</TableHead>
            <TableHead>填写内容</TableHead>
            <TableHead>签署时间</TableHead>
            <TableHead>IP地址</TableHead>
            <TableHead class="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="record in records" :key="record.id">
            <TableCell><Badge variant="secondary">{{ record.template_name }}</Badge></TableCell>
            <TableCell>
              <Button variant="ghost" size="sm" @click="showFields(record)">
                <Icon name="file-text" :size="14" /> 查看详情
              </Button>
            </TableCell>
            <TableCell class="text-muted-foreground">{{ formatDate(record.created_at) }}</TableCell>
            <TableCell>
              <code class="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">{{ record.ip || '-' }}</code>
            </TableCell>
            <TableCell>
              <div class="flex items-center justify-end gap-1">
                <Button variant="ghost" size="sm" @click="previewImage(record.image_url)">
                  <Icon name="eye" :size="14" /> 预览
                </Button>
                <Button variant="ghost" size="sm" as-child>
                  <a :href="record.image_url" download>
                    <Icon name="download" :size="14" /> 下载图片
                  </a>
                </Button>
                <Button variant="ghost" size="sm" class="text-destructive hover:text-destructive"
                        @click="remove(record.id)">
                  <Icon name="trash" :size="14" /> 删除
                </Button>
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <Dialog v-model:open="fieldsModalOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2"><Icon name="file-text" :size="16" /> 填写内容详情</DialogTitle>
        </DialogHeader>
        <div>
          <Table v-if="fieldEntries.length">
            <TableBody>
              <TableRow v-for="entry in fieldEntries" :key="entry[0]">
                <TableCell class="w-1/2 font-medium">{{ entry[2] }}</TableCell>
                <TableCell class="text-muted-foreground">{{ entry[1] }}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <p v-else class="text-sm text-muted-foreground">暂无填写内容</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="previewOpen">
      <DialogContent class="w-auto min-w-0 max-w-[90vw]">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2"><Icon name="eye" :size="16" /> 签署图片预览</DialogTitle>
        </DialogHeader>
        <img :src="previewImageUrl ?? undefined" alt="签署图片" class="mx-auto max-h-[70vh] max-w-full rounded-lg" />
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api } from '@/api'
import type { SigningRecord } from '@/types'
import Icon from '@/components/Icon.vue'
import PageHeader from '@/components/PageHeader.vue'
import { useToast } from '@/composables/useToast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
const templateControlsCache = new Map<number, { id: string; label: string }[]>()
const fieldsModalOpen = ref(false)
const fieldEntries = ref<[string, string, string][]>([])
const previewImageUrl = ref<string | null>(null)
const { showToast } = useToast()

const previewOpen = computed({
  get: () => previewImageUrl.value !== null,
  set: (v: boolean) => {
    if (!v) previewImageUrl.value = null
  },
})

async function fetchTemplateControls(templateId: number) {
  if (templateControlsCache.has(templateId)) return templateControlsCache.get(templateId)!
  try {
    const template = await api.getTemplate(templateId)
    const controls = (template.controls || []).map(c => ({ id: c.id, label: c.label || c.id }))
    templateControlsCache.set(templateId, controls)
    return controls
  } catch (err) {
    console.error('加载模板控件失败', err)
    return []
  }
}

function controlDisplayName(ctrlId: string, controlsList: { id: string; label: string }[]) {
  const ctrl = controlsList.find(c => c.id === ctrlId)
  if (ctrl && ctrl.label && ctrl.label !== ctrl.id) return `${ctrl.label} (${ctrl.id})`
  return ctrlId
}

function displayVal(val: unknown) {
  if (typeof val === 'boolean') return val ? '✓ 是' : '✗ 否'
  if (val === undefined || val === null) return ''
  return String(val)
}

async function showFields(record: SigningRecord) {
  const controls = await fetchTemplateControls(record.template_id)
  fieldEntries.value = Object.entries(record.fields || {}).map(([k, v]) => [k, controlDisplayName(k, controls), displayVal(v)])
  fieldsModalOpen.value = true
}

function previewImage(url: string) {
  previewImageUrl.value = url
}

async function remove(recordId: number) {
  if (!confirm('确定要删除这条签署记录吗？删除后无法恢复。')) return
  try {
    await api.deleteRecord(recordId)
    showToast('删除成功', 'success')
    loadRecords()
  } catch (err) {
    showToast('删除失败：' + (err as Error).message, 'error')
  }
}

function formatDate(iso: string) {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('zh-CN')
}

async function loadRecords() {
  recordsLoading.value = true
  recordsError.value = false
  try {
    records.value = await api.listRecords()
  } catch (err) {
    recordsError.value = true
    recordsErrorMessage.value = (err as Error).message
    showToast('加载记录失败：' + (err as Error).message, 'error')
  } finally {
    recordsLoading.value = false
  }
}

onMounted(loadRecords)
</script>