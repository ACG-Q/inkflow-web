<template>
  <div class="container">
    <Toast />

    <header class="page-header">
      <div class="page-title">
        <span class="title-icon"><Icon name="file-text" :size="20" /></span>
        <div>
          <h1>字体管理器</h1>
          <p>上传并管理签署页面可用的手写字体</p>
        </div>
      </div>
      <router-link to="/admin" class="back-link"><Icon name="arrow-left" :size="15" /> 管理仪表盘</router-link>
    </header>

    <section class="upload-card">
      <div class="upload-area" :class="{ 'drag-over': dragOver }" @click="fileInput?.click()"
           @dragenter.prevent="dragOver = true" @dragover.prevent="dragOver = true"
           @dragleave.prevent="dragOver = false" @drop.prevent="onDrop">
        <span class="upload-icon"><Icon name="upload" :size="26" /></span>
        <div class="upload-title">拖拽字体文件到此处</div>
        <div class="upload-sub">或点击本区域选择文件 · 支持 .ttf / .otf / .woff / .woff2</div>
        <div v-if="selectedFileName" class="upload-selected"><Icon name="file-text" :size="14" /> {{ selectedFileName }}</div>
      </div>

      <div class="upload-form">
        <div class="field">
          <label for="fontFileInput">字体文件</label>
          <button type="button" class="file-pick-btn" @click="fileInput?.click()"><Icon name="folder" :size="15" /> 选择文件</button>
          <input id="fontFileInput" ref="fileInput" type="file" accept=".ttf,.otf,.woff,.woff2" class="visually-hidden"
                 @change="onFileChange" />
        </div>
        <div class="field field-grow">
          <label for="fontDisplayName">显示名称（可选）</label>
          <input id="fontDisplayName" v-model="displayName" type="text" placeholder="如：我的可爱字体" />
        </div>
        <button class="upload-btn" :disabled="!selectedFileName" @click="upload"><Icon name="upload" :size="16" /> 上传字体</button>
      </div>
    </section>

    <section class="font-section">
      <div class="section-head">
        <h2>已上传字体</h2>
        <span class="count-badge">{{ fonts.length }}</span>
      </div>

      <div v-if="fontsLoading" class="loading"><span class="spinner" aria-hidden="true"></span> 加载字体列表中...</div>

      <div v-else-if="!fonts.length && !fontsError" class="empty-state">
        <span class="empty-icon"><Icon name="file-text" :size="30" /></span>
        <h3>暂无字体</h3>
        <p>上传第一个字体文件后，签署页面即可使用它。</p>
      </div>

      <div v-else-if="fontsError" class="empty-state">
        <span class="empty-icon error"><Icon name="alert" :size="30" /></span>
        <h3>加载失败</h3>
        <p>无法获取字体列表，请检查网络或后端服务。</p>
        <button type="button" class="retry-btn" @click="loadFonts">重试</button>
      </div>

      <div v-else class="font-grid">
        <div v-for="font in fonts" :key="font.id" class="font-card">
          <div class="font-preview" :style="{ fontFamily: `'${font.display_name}', monospace` }">Aa Bb 123</div>
          <div class="font-info">
            <div class="font-name-row">
              <input v-if="editingId === font.id" v-model="editingName" class="edit-name-input"
                     @keyup.enter="saveRename(font)" @blur="saveRename(font)" />
              <span v-else class="name-display" :title="font.display_name">{{ font.display_name }}</span>
            </div>
            <div class="font-file">{{ font.file }}</div>
            <div class="font-actions">
              <button v-if="editingId === font.id" type="button" class="icon-btn confirm" title="保存名称"
                      @click="saveRename(font)"><Icon name="check" :size="15" /></button>
              <template v-else>
                <button type="button" class="icon-btn" title="重命名" @click="startRename(font)"><Icon name="pencil" :size="15" /></button>
                <button type="button" class="icon-btn danger" title="删除字体" @click="remove(font)"><Icon name="trash" :size="15" /></button>
              </template>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api } from '@/api'
import type { FontItem } from '@/types'
import Icon from '@/components/Icon.vue'
import Toast from '@/components/Toast.vue'
import { useToast } from '@/composables/useToast'
import '../styles/admin_fonts.css'

const ALLOWED_FONT_EXTS = ['ttf', 'otf', 'woff', 'woff2']

function getFontExt(file: File) {
  return file.name.split('.').pop()?.toLowerCase() || ''
}

function defaultNameFromFile(file: File) {
  return file.name.replace(/\.[^/.]+$/, '')
}

const fonts = ref<FontItem[]>([])
const fontsLoading = ref(true)
const fontsError = ref(false)
const displayName = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const dragOver = ref(false)
const editingId = ref<string | null>(null)
const editingName = ref('')
const { showToast } = useToast()

const selectedFileName = computed(() => fileInput.value?.files?.[0]?.name || '')

function injectFontFace(font: FontItem) {
  const styleId = `font-${font.id}`
  if (document.getElementById(styleId)) return
  const style = document.createElement('style')
  style.id = styleId
  style.textContent = `
    @font-face {
      font-family: '${font.display_name}';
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

async function upload() {
  const file = fileInput.value?.files?.[0]
  if (!file) { showToast('请先选择字体文件', 'error'); return }
  const ext = getFontExt(file)
  if (!ALLOWED_FONT_EXTS.includes(ext)) {
    showToast('不支持的字体格式，仅支持 .ttf/.otf/.woff/.woff2', 'error')
    return
  }
  await doUpload(file, displayName.value.trim())
}

async function doUpload(file: File, name: string) {
  try {
    const data = await api.uploadFont(file, name)
    showToast(`字体"${data.display_name}"上传成功`, 'success')
    displayName.value = ''
    if (fileInput.value) fileInput.value.value = ''
    loadFonts()
  } catch (err) {
    showToast((err as Error).message || '上传请求失败', 'error')
  }
}

function onFileChange() {
  const file = fileInput.value?.files?.[0]
  if (file && !displayName.value.trim()) {
    displayName.value = defaultNameFromFile(file)
  }
}

async function onDrop(e: DragEvent) {
  dragOver.value = false
  const file = e.dataTransfer?.files?.[0]
  if (!file) return
  const ext = getFontExt(file)
  if (!ALLOWED_FONT_EXTS.includes(ext)) {
    showToast('不支持的字体格式，仅支持 .ttf/.otf/.woff/.woff2', 'error')
    return
  }
  let name = displayName.value.trim()
  if (!name) name = defaultNameFromFile(file)
  displayName.value = name
  await doUpload(file, name)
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
  if (!confirm('确定要删除该字体吗？')) return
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
  loadFonts()
})

onBeforeUnmount(() => {
  document.removeEventListener('dragover', preventDocumentDefaults)
  document.removeEventListener('drop', preventDocumentDefaults)
})
</script>