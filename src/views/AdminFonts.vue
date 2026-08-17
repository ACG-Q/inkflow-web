<template>
  <div class="container">
    <div class="header">
      <h1>🔤 字体管理器</h1>
      <router-link to="/admin" class="back-link">← 管理仪表盘</router-link>
    </div>

    <div class="upload-card">
      <div id="dropZone" class="upload-area" :class="{ 'drag-over': dragOver }" @click="fileInput?.click()"
           @dragenter.prevent="dragOver = true" @dragover.prevent="dragOver = true"
           @dragleave.prevent="dragOver = false" @drop.prevent="onDrop">
        <div class="upload-area-icon">📁</div>
        <div class="upload-area-text">
          将字体文件拖拽到此区域，或点击下方按钮选择文件<br />
          <strong>支持格式：.ttf / .otf / .woff / .woff2</strong>
        </div>
      </div>

      <div class="upload-form">
        <div class="file-input-wrapper">
          <label>或者手动选择字体文件</label>
          <input ref="fileInput" type="file" accept=".ttf,.otf,.woff,.woff2" @change="onFileChange" />
        </div>
        <div class="name-input-wrapper">
          <label>显示名称（可选）</label>
          <input v-model="displayName" type="text" placeholder="如：我的可爱字体" />
        </div>
        <button class="btn btn-primary" @click="upload">上传字体</button>
      </div>
    </div>

    <div id="fontListContainer">
      <div v-if="fontsLoading" class="loading">加载字体列表中...</div>
      <div v-else-if="!fonts.length && !fontsError" class="empty-state">暂无字体，请上传一个字体文件开始使用。</div>
      <div v-else class="font-grid">
        <div v-for="font in fonts" :key="font.id" class="font-card">
          <div class="font-preview" :style="{ fontFamily: `'${font.display_name}', monospace` }">预览文字：AaBbCc 123</div>
          <div class="font-info">
            <div class="font-name">
              <input v-if="editingId === font.id" v-model="editingName" class="edit-name-input" style="flex:1"
                     @keyup.enter="saveRename(font)" @blur="saveRename(font)" />
              <template v-else>
                <span class="name-display">{{ font.display_name }}</span>
                <button class="edit-name-btn" style="background: transparent;" @click="startRename(font)">✏️</button>
              </template>
            </div>
            <div class="font-file">{{ font.file }}</div>
            <button class="delete-btn" @click="remove(font)">删除字体</button>
          </div>
        </div>
      </div>
      <div v-if="fontsError" class="empty-state">加载字体失败，请检查网络或后端。</div>
    </div>

    <div id="toast" class="toast" v-show="toastVisible" :style="{ background: toastBg, opacity: 1 }">{{ toastMessage }}</div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { api } from '@/api'
import type { FontItem } from '@/types'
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
const { toastMessage, toastVisible, toastBg, showToast } = useToast()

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
  if (!file) { showToast('请先选择字体文件', true); return }
  const ext = getFontExt(file)
  if (!ALLOWED_FONT_EXTS.includes(ext)) {
    showToast('不支持的字体格式，仅支持 .ttf/.otf/.woff/.woff2', true)
    return
  }
  await doUpload(file, displayName.value.trim())
}

async function doUpload(file: File, name: string) {
  try {
    const data = await api.uploadFont(file, name)
    showToast(`字体"${data.display_name}"上传成功`, false, 'rgba(0,0,0,0.8)')
    displayName.value = ''
    if (fileInput.value) fileInput.value.value = ''
    loadFonts()
  } catch (err) {
    showToast((err as Error).message || '上传请求失败', true)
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
    showToast('不支持的字体格式，仅支持 .ttf/.otf/.woff/.woff2', true)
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
    showToast('名称已更新', false, 'rgba(0,0,0,0.8)')
  } catch (err) {
    showToast((err as Error).message || '请求失败', true)
  }
  loadFonts()
}

async function remove(font: FontItem) {
  if (!confirm('确定要删除该字体吗？')) return
  try {
    await api.deleteFont(font.id)
    showToast('字体已删除', false, 'rgba(0,0,0,0.8)')
  } catch (err) {
    showToast((err as Error).message || '删除请求失败', true)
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