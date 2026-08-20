<template>
  <div class="mx-auto max-w-4xl px-4 py-8">
    <div class="mb-8">
      <PageHeader icon="hand" title="手写设置" description="配置签署图片的手写效果参数，保存后对新签署立即生效" />
    </div>

    <div v-if="loading" class="py-16 text-center text-muted-foreground">加载设置...</div>

    <form v-else class="space-y-6" @submit.prevent="save">
      <Card class="p-6">
        <h2 class="mb-5 text-sm font-bold tracking-wider text-muted-foreground uppercase">基础参数</h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div class="space-y-1.5">
            <Label>字体</Label>
            <Select v-model="form.font_family">
              <SelectTrigger class="w-full"><SelectValue placeholder="选择字体" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="sans-serif">sans-serif（系统默认）</SelectItem>
                <SelectItem v-for="f in fonts" :key="f.id" :value="f.file">{{ f.display_name }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="space-y-1.5">
            <Label>墨迹透明度下限（0–1）</Label>
            <Input v-model.number="form.ink_opacity_min" type="number" min="0" max="1" step="0.01" />
          </div>
          <div class="space-y-1.5">
            <Label>墨迹透明度上限（0–1）</Label>
            <Input v-model.number="form.ink_opacity_max" type="number" min="0" max="1" step="0.01" />
          </div>
          <div class="space-y-1.5">
            <Label>字间距</Label>
            <Input v-model.number="form.char_spacing" type="number" min="0" step="0.1" />
          </div>
          <div class="space-y-1.5">
            <Label>字符抖动</Label>
            <Input v-model.number="form.char_jitter" type="number" min="0" step="0.1" />
          </div>
          <div class="space-y-1.5">
            <Label>字符旋转</Label>
            <Input v-model.number="form.char_rotation" type="number" min="0" step="0.1" />
          </div>
          <div class="space-y-1.5">
            <Label>基线漂移</Label>
            <Input v-model.number="form.baseline_drift" type="number" min="0" step="0.1" />
          </div>
          <div class="space-y-1.5">
            <Label>全局倾斜</Label>
            <Input v-model.number="form.global_tilt" type="number" step="0.1" />
          </div>
          <div class="space-y-1.5">
            <Label>阴影模糊</Label>
            <Input v-model.number="form.shadow_blur" type="number" min="0" step="0.1" />
          </div>
        </div>
      </Card>

      <Card class="p-6">
        <h2 class="mb-5 text-sm font-bold tracking-wider text-muted-foreground uppercase">纸张与墨渍</h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div class="flex items-end pb-1">
            <Label class="gap-2"><Checkbox v-model:checked="form.paper_enabled" /> 纸张纹理</Label>
          </div>
          <div class="space-y-1.5">
            <Label>纸张不透明度（0–1）</Label>
            <Input v-model.number="form.paper_opacity" type="number" min="0" max="1" step="0.01" />
          </div>
          <div class="space-y-1.5">
            <Label>纤维数量</Label>
            <Input v-model.number="form.fiber_count" type="number" min="0" step="1" />
          </div>
          <div class="space-y-1.5">
            <Label>纸点数</Label>
            <Input v-model.number="form.dot_count" type="number" min="0" step="1" />
          </div>
          <div class="flex items-end pb-1">
            <Label class="gap-2"><Checkbox v-model:checked="form.ink_spots_enabled" /> 墨渍效果</Label>
          </div>
          <div class="space-y-1.5">
            <Label>墨渍出现概率（0–1）</Label>
            <Input v-model.number="form.ink_spots_chance" type="number" min="0" max="1" step="0.01" />
          </div>
          <div class="space-y-1.5">
            <Label>墨渍最多数量</Label>
            <Input v-model.number="form.ink_spots_max" type="number" min="0" step="1" />
          </div>
          <div class="flex items-end pb-1">
            <Label class="gap-2"><Checkbox v-model:checked="form.checkbox_enabled" /> 勾选框效果</Label>
          </div>
        </div>
      </Card>

      <Card class="p-6">
        <h2 class="mb-5 text-sm font-bold tracking-wider text-muted-foreground uppercase">字体导入</h2>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div class="space-y-1.5">
            <Label>批量导入数量上限</Label>
            <Input v-model.number="batchLimit" type="number" min="0" step="1" />
            <p class="text-xs text-muted-foreground">单次批量导入的字体文件数量上限，0 表示无限制（默认 10）。</p>
          </div>
        </div>
      </Card>

      <div class="flex justify-end">
        <Button type="submit" :disabled="saving">{{ saving ? '保存中...' : '保存设置' }}</Button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { api } from '@/api'
import type { FontItem } from '@/types'
import Icon from '@/components/Icon.vue'
import PageHeader from '@/components/PageHeader.vue'
import { useToast } from '@/composables/useToast'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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
const batchLimit = ref(10)
const loading = ref(true)
const saving = ref(false)
const { showToast } = useToast()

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
    const [settings, fontList, limit] = await Promise.all([
      api.getHandwritingSettings(),
      api.listFonts(),
      api.getFontBatchLimit(),
    ])
    fillForm(settings)
    fonts.value = fontList
    batchLimit.value = limit
  } catch (err) {
    console.error(err)
    showToast('加载失败: ' + (err as Error).message, 'error')
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  try {
    await Promise.all([
      api.updateHandwritingSettings({ ...form }),
      api.updateFontBatchLimit(batchLimit.value),
    ])
    showToast('设置已保存', 'success')
  } catch (err) {
    showToast('保存失败: ' + (err as Error).message, 'error')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>