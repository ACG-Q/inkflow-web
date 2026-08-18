<template>
  <div class="settings-container">
    <div class="settings-header">
      <h1>✒️ 手写设置</h1>
      <p>配置签署图片的手写效果参数，保存后对新签署立即生效</p>
    </div>

    <div v-if="loading" class="loading">加载设置...</div>

    <form v-else class="settings-form" @submit.prevent="save">
      <section class="settings-section">
        <h2>基础参数</h2>
        <div class="settings-row">
          <label>字体 <select v-model="form.font_family">
            <option value="sans-serif">sans-serif（系统默认）</option>
            <option v-for="f in fonts" :key="f.id" :value="f.file">{{ f.display_name }}</option>
          </select></label>
          <label>墨迹透明度下限（0–1）
            <input v-model.number="form.ink_opacity_min" type="number" min="0" max="1" step="0.01" />
          </label>
          <label>墨迹透明度上限（0–1）
            <input v-model.number="form.ink_opacity_max" type="number" min="0" max="1" step="0.01" />
          </label>
        </div>
        <div class="settings-row">
          <label>字间距
            <input v-model.number="form.char_spacing" type="number" min="0" step="0.1" />
          </label>
          <label>字符抖动
            <input v-model.number="form.char_jitter" type="number" min="0" step="0.1" />
          </label>
          <label>字符旋转
            <input v-model.number="form.char_rotation" type="number" min="0" step="0.1" />
          </label>
        </div>
        <div class="settings-row">
          <label>基线漂移
            <input v-model.number="form.baseline_drift" type="number" min="0" step="0.1" />
          </label>
          <label>全局倾斜
            <input v-model.number="form.global_tilt" type="number" step="0.1" />
          </label>
          <label>阴影模糊
            <input v-model.number="form.shadow_blur" type="number" min="0" step="0.1" />
          </label>
        </div>
      </section>

      <section class="settings-section">
        <h2>纸张与墨渍</h2>
        <div class="settings-row">
          <label>纸张纹理 <input v-model="form.paper_enabled" type="checkbox" /></label>
          <label>纸张不透明度（0–1）
            <input v-model.number="form.paper_opacity" type="number" min="0" max="1" step="0.01" />
          </label>
          <label>纤维数量
            <input v-model.number="form.fiber_count" type="number" min="0" step="1" />
          </label>
          <label>纸点数
            <input v-model.number="form.dot_count" type="number" min="0" step="1" />
          </label>
        </div>
        <div class="settings-row">
          <label>墨渍效果 <input v-model="form.ink_spots_enabled" type="checkbox" /></label>
          <label>墨渍出现概率（0–1）
            <input v-model.number="form.ink_spots_chance" type="number" min="0" max="1" step="0.01" />
          </label>
          <label>墨渍最多数量
            <input v-model.number="form.ink_spots_max" type="number" min="0" step="1" />
          </label>
        </div>
        <div class="settings-row">
          <label>勾选框效果 <input v-model="form.checkbox_enabled" type="checkbox" /></label>
        </div>
      </section>

      <div class="settings-actions">
        <button type="submit" class="save-btn" :disabled="saving">{{ saving ? '保存中...' : '保存设置' }}</button>
        <router-link to="/admin" class="back-btn">返回仪表盘</router-link>
      </div>
    </form>

    <div v-if="toastVisible" class="toast" :style="{ background: toastBg }">{{ toastMessage }}</div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { api } from '@/api'
import type { FontItem } from '@/types'
import '../styles/admin_settings.css'

interface HandwritingForm {
  font_family: string
  paper_enabled: boolean
  paper_opacity: number
  fiber_count: number
  dot_count: number
  global_tilt: number
  baseline_drift: number
  char_jitter: number
  char_rotation: number
  ink_opacity_min: number
  ink_opacity_max: number
  char_spacing: number
  ink_spots_enabled: boolean
  ink_spots_chance: number
  ink_spots_max: number
  shadow_blur: number
  checkbox_enabled: boolean
}

const form = reactive<HandwritingForm>({
  font_family: 'sans-serif',
  paper_enabled: true,
  paper_opacity: 0.12,
  fiber_count: 200,
  dot_count: 800,
  global_tilt: 1,
  baseline_drift: 0.8,
  char_jitter: 2,
  char_rotation: 1.5,
  ink_opacity_min: 0.85,
  ink_opacity_max: 1,
  char_spacing: 1.5,
  ink_spots_enabled: true,
  ink_spots_chance: 0.15,
  ink_spots_max: 2,
  shadow_blur: 0.8,
  checkbox_enabled: true,
})

const fonts = ref<FontItem[]>([])
const loading = ref(true)
const saving = ref(false)
const toastVisible = ref(false)
const toastMessage = ref('')
const toastBg = ref('#2d6a4f')

function showToast(msg: string, isError = false) {
  toastMessage.value = msg
  toastBg.value = isError ? '#c0392b' : '#2d6a4f'
  toastVisible.value = true
  window.setTimeout(() => (toastVisible.value = false), 2500)
}

function fillForm(data: Record<string, any>) {
  form.font_family = data.font_family ?? form.font_family
  form.paper_enabled = data.paper_enabled ?? form.paper_enabled
  form.paper_opacity = data.paper_opacity ?? form.paper_opacity
  form.fiber_count = data.fiber_count ?? form.fiber_count
  form.dot_count = data.dot_count ?? form.dot_count
  form.global_tilt = data.global_tilt ?? form.global_tilt
  form.baseline_drift = data.baseline_drift ?? form.baseline_drift
  form.char_jitter = data.char_jitter ?? form.char_jitter
  form.char_rotation = data.char_rotation ?? form.char_rotation
  form.ink_opacity_min = data.ink_opacity_min ?? form.ink_opacity_min
  form.ink_opacity_max = data.ink_opacity_max ?? form.ink_opacity_max
  form.char_spacing = data.char_spacing ?? form.char_spacing
  form.ink_spots_enabled = data.ink_spots_enabled ?? form.ink_spots_enabled
  form.ink_spots_chance = data.ink_spots_chance ?? form.ink_spots_chance
  form.ink_spots_max = data.ink_spots_max ?? form.ink_spots_max
  form.shadow_blur = data.shadow_blur ?? form.shadow_blur
  form.checkbox_enabled = data.checkbox_enabled ?? form.checkbox_enabled
}

async function load() {
  loading.value = true
  try {
    const [settings, fontList] = await Promise.all([
      api.getHandwritingSettings(),
      api.listFonts(),
    ])
    fillForm(settings)
    fonts.value = fontList
  } catch (err) {
    console.error(err)
    showToast('加载失败: ' + (err as Error).message, true)
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  try {
    await api.updateHandwritingSettings({ ...form })
    showToast('设置已保存')
  } catch (err) {
    showToast('保存失败: ' + (err as Error).message, true)
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>