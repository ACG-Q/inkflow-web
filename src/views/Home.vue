<template>
  <div id="toast" v-show="toastVisible" :style="{ background: toastBg }">{{ toastMessage }}</div>

  <div class="container">
    <div class="header">
      <h1>协议签署模板</h1>
      <div style="display: flex; gap: 1rem;">
        <router-link to="/admin" class="btn-new" style="background: #6c757d;">⚙️ 管理后台</router-link>
        <router-link to="/admin/editor" class="btn-new">+ 创建新模板</router-link>
      </div>
    </div>

    <div class="template-grid">
      <div v-if="loading" class="loading-placeholder">正在加载模板库...</div>
      <div v-else-if="!templates.length && !loadError" class="empty-state">
        <div>📭</div>
        <h2>暂无任何模板</h2>
        <p>点击右上角"创建新模板"来开启您的第一个协议。</p>
      </div>
      <div v-else v-for="t in templates" :key="t.id" class="card" :id="`card-${t.id}`">
        <div class="card-preview">
          <img v-if="t.bg_image_url" :src="t.bg_image_url" alt="bg" loading="lazy" />
          <span v-else style="color:#94a3b8;">📄 协议背景</span>
        </div>
        <div class="card-body">
          <h3>{{ t.name || '未命名模板' }}</h3>
          <p>🕒 更新于: {{ formatDate(t.created_at) }}</p>
          <div class="actions">
            <router-link :to="`/sign?template_id=${t.id}`" class="btn btn-sign">🚀 前往签署</router-link>
            <router-link :to="`/admin/editor?id=${t.id}`" class="btn btn-edit">⚙️ 配置</router-link>
            <button @click="deleteTemplate(t)" class="btn btn-delete">🗑️ 删除此模板</button>
          </div>
        </div>
      </div>
      <p v-if="loadError" style="color: var(--danger); text-align: center; grid-column: 1/-1;">⚠️ 后端连接失败，请确认服务是否运行。</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import type { Template } from '@/types'
import { useToast } from '@/composables/useToast'
import '../styles/index.css'

const templates = ref<Template[]>([])
const loading = ref(true)
const loadError = ref(false)
const { toastMessage, toastVisible, showToast } = useToast()
const toastBg = ref('rgba(30, 41, 59, 0.95)')

function notify(msg: string, isError = false) {
  toastBg.value = isError ? 'rgba(211, 47, 47, 0.95)' : 'rgba(30, 41, 59, 0.95)'
  showToast(msg)
}

function formatDate(iso?: string) {
  return new Date(iso || Date.now()).toLocaleDateString('zh-CN')
}

async function fetchTemplates() {
  loading.value = true
  loadError.value = false
  try {
    const data = await api.listTemplates()
    templates.value = data || []
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

async function deleteTemplate(t: Template) {
  if (!confirm(`⚠️ 警告\n\n您确定要删除模板《${t.name}》吗？\n删除后所有配置及关联的签署链接都将失效。`)) return
  try {
    const result = await api.deleteTemplate(t.id)
    if (result.success) {
      showToast('模板已永久删除')
      const card = document.getElementById(`card-${t.id}`)
      if (card) {
        card.style.opacity = '0'
        card.style.transform = 'scale(0.9)'
        window.setTimeout(fetchTemplates, 300)
      } else {
        fetchTemplates()
      }
    } else {
      notify('删除失败: ' + ((result as { error?: string }).error || '未知错误'), true)
    }
  } catch {
    notify('请求失败，请检查网络', true)
  }
}

onMounted(fetchTemplates)
</script>