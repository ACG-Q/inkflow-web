<template>
  <div class="dashboard-container">
    <div class="dashboard-header">
      <h1>📊 管理仪表盘</h1>
      <p>欢迎回来，这里是协议签署系统的管理中心</p>
    </div>

    <div class="stats-grid">
      <div v-if="statsLoading" class="loading">加载统计数据...</div>
      <template v-else-if="stats">
        <div class="stat-card">
          <div class="stat-number">{{ stats.template_count }}</div>
          <div class="stat-label">模板总数</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">{{ stats.record_count }}</div>
          <div class="stat-label">签署记录</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">{{ stats.fonts_count }}</div>
          <div class="stat-label">字体数量</div>
        </div>
      </template>
      <div v-else class="stat-card">无法加载统计数据</div>
    </div>

    <div class="action-grid">
      <router-link to="/admin/editor" class="action-card">
        <div class="action-icon">✍️</div>
        <div class="action-title">模板编辑器</div>
        <div class="action-desc">创建或编辑协议模板，添加控件、设置关联规则</div>
      </router-link>
      <router-link to="/admin/fonts" class="action-card">
        <div class="action-icon">🔤</div>
        <div class="action-title">字体管理器</div>
        <div class="action-desc">上传、预览、管理手写字体，丰富签署风格</div>
      </router-link>
      <router-link to="/admin/records" class="action-card">
        <div class="action-icon">📋</div>
        <div class="action-title">签署记录</div>
        <div class="action-desc">查看所有签署历史，下载签署图片</div>
      </router-link>
      <router-link to="/admin/settings" class="action-card">
        <div class="action-icon">✒️</div>
        <div class="action-title">手写设置</div>
        <div class="action-desc">调整签署图片的手写效果参数</div>
      </router-link>
      <div class="action-card clickable" @click="triggerImport">
        <div class="action-icon">📥</div>
        <div class="action-title">导入模板</div>
        <div class="action-desc">从 ZIP 包导入协议模板（含背景图）</div>
      </div>
    </div>
    <input ref="importFileInput" type="file" accept=".zip" style="display:none" @change="onImportChange" />

    <div>
      <router-link to="/" class="back-link">← 返回首页</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import type { AdminStats } from '@/types'
import '../styles/admin_dashboard.css'

const stats = ref<AdminStats | null>(null)
const statsLoading = ref(true)
const importFileInput = ref<HTMLInputElement | null>(null)

async function loadStats() {
  statsLoading.value = true
  try {
    stats.value = await api.getStats()
  } catch (err) {
    stats.value = null
    console.error(err)
  } finally {
    statsLoading.value = false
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
    alert(`模板"${data.name}"导入成功！`)
    loadStats()
  } catch (err) {
    alert('导入请求失败: ' + (err as Error).message)
  }
  input.value = ''
}

onMounted(loadStats)
</script>