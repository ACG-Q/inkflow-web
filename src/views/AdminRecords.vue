<template>
  <div>
    <div id="toast" class="toast-message" v-show="toastVisible" :style="{ background: toastBg }">{{ toastMessage }}</div>

    <div class="records-container">
      <div class="page-header">
        <h1>📋 签署记录</h1>
        <router-link to="/" class="back-link">← 返回模板列表</router-link>
      </div>

      <div>
        <div v-if="recordsLoading" class="loading">正在加载签署记录...</div>
        <div v-else-if="!records.length && !recordsError" class="empty-state">
          <div>📭</div>
          <h3>暂无签署记录</h3>
          <p>当用户签署协议后，记录将显示在这里。</p>
        </div>
        <div v-else-if="recordsError" class="empty-state">
          <div>⚠️</div>
          <h3>加载失败</h3>
          <p>{{ recordsErrorMessage }}</p>
          <button style="margin-top:1rem; padding:0.5rem 1rem;" @click="loadRecords">重试</button>
        </div>
        <div v-else class="record-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>模板名称</th><th>填写内容</th><th>签署时间</th><th>IP地址</th><th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in records" :key="record.id">
                <td data-label="模板名称"><span class="badge">{{ record.template_name }}</span></td>
                <td data-label="填写内容"><button class="btn-icon btn-view" @click="showFields(record)">📄 查看详情</button></td>
                <td data-label="签署时间">{{ formatDate(record.created_at) }}</td>
                <td data-label="IP地址"><code>{{ record.ip || '-' }}</code></td>
                <td data-label="操作">
                  <button class="btn-icon btn-preview" @click="previewImage(record.image_url)">🖼️ 预览</button>
                  <a :href="record.image_url" download class="btn-icon btn-download">📥 下载图片</a>
                  <button class="btn-icon btn-delete" @click="remove(record.id)">🗑️ 删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 填写内容详情模态框 -->
    <div v-if="fieldsModalOpen" class="modal" @click.self="fieldsModalOpen = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3>📝 填写内容详情</h3>
          <span class="modal-close" @click="fieldsModalOpen = false">&times;</span>
        </div>
        <div class="modal-body">
          <table v-if="fieldEntries.length" class="fields-table">
            <tr v-for="[ctrlId, val] in fieldEntries" :key="ctrlId">
              <td>{{ controlDisplayName(ctrlId) }}</td>
              <td>{{ displayVal(val) }}</td>
            </tr>
          </table>
          <p v-else>暂无填写内容</p>
        </div>
      </div>
    </div>

    <!-- 图片预览模态框 -->
    <div v-if="previewImageUrl !== null" id="imagePreviewModal" class="modal" @click.self="closePreview">
      <div class="modal-content" style="max-width: 90vw; width: auto;">
        <div class="modal-header">
          <h3>🖼️ 签署图片预览</h3>
          <span class="modal-close" @click="closePreview">&times;</span>
        </div>
        <div class="modal-body" style="text-align: center;">
          <img :src="previewImageUrl" alt="签署图片" style="max-width: 100%; max-height: 70vh; border-radius: 8px;" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import type { SigningRecord } from '@/types'
import { useToast } from '@/composables/useToast'
import '../styles/admin_records.css'

const records = ref<SigningRecord[]>([])
const recordsLoading = ref(true)
const recordsError = ref(false)
const recordsErrorMessage = ref('')
const templateControlsCache = new Map<number, { id: string; label: string }[]>()
const fieldsModalOpen = ref(false)
const fieldEntries = ref<[string, any][]>([])
const activeRecordTemplateId = ref<number | null>(null)
const previewImageUrl = ref<string | null>(null)
const { toastMessage, toastVisible, toastBg, showToast } = useToast()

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

function controlDisplayName(ctrlId: string) {
  const controls = templateControlsCache.get(activeRecordTemplateId.value ?? -1) || []
  const ctrl = controls.find(c => c.id === ctrlId)
  if (ctrl && ctrl.label && ctrl.label !== ctrl.id) return `${ctrl.label} (${ctrl.id})`
  return ctrlId
}

function displayVal(val: any) {
  if (typeof val === 'boolean') return val ? '✓ 是' : '✗ 否'
  if (val === undefined || val === null) return ''
  return String(val)
}

async function showFields(record: SigningRecord) {
  activeRecordTemplateId.value = record.template_id
  await fetchTemplateControls(record.template_id)
  fieldEntries.value = Object.entries(record.fields || {})
  fieldsModalOpen.value = true
}

function previewImage(url: string) {
  previewImageUrl.value = url
}

function closePreview() {
  previewImageUrl.value = null
}

async function remove(recordId: number) {
  if (!confirm('确定要删除这条签署记录吗？删除后无法恢复。')) return
  try {
    await api.deleteRecord(recordId)
    showToast('删除成功')
    loadRecords()
  } catch (err) {
    showToast('删除失败：' + (err as Error).message, true)
  }
}

function formatDate(iso: string) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('zh-CN')
  } catch {
    return iso
  }
}

async function loadRecords() {
  recordsLoading.value = true
  recordsError.value = false
  try {
    records.value = await api.listRecords()
  } catch (err) {
    recordsError.value = true
    recordsErrorMessage.value = (err as Error).message
    showToast('加载记录失败：' + (err as Error).message, true)
  } finally {
    recordsLoading.value = false
  }
}

onMounted(loadRecords)
</script>

<style scoped>
.modal {
  display: block;
}
</style>