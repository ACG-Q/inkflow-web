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
            <Input v-model.number="form.ink_opacity_min" type="number" min="0" max="1" step="0.01"
                   aria-label="墨迹透明度下限"
                   :class="{ 'border-destructive': fieldErrors.ink_opacity_min }"
                   @blur="validateField('ink_opacity_min', form.ink_opacity_min)" />
            <p v-if="fieldErrors.ink_opacity_min" class="text-xs text-destructive">{{ fieldErrors.ink_opacity_min }}</p>
          </div>
          <div class="space-y-1.5">
            <Label>墨迹透明度上限（0–1）</Label>
            <Input v-model.number="form.ink_opacity_max" type="number" min="0" max="1" step="0.01"
                   aria-label="墨迹透明度上限"
                   :class="{ 'border-destructive': fieldErrors.ink_opacity_max }"
                   @blur="validateField('ink_opacity_max', form.ink_opacity_max)" />
            <p v-if="fieldErrors.ink_opacity_max" class="text-xs text-destructive">{{ fieldErrors.ink_opacity_max }}</p>
          </div>
          <div class="space-y-1.5">
            <Label>字间距</Label>
            <Input v-model.number="form.char_spacing" type="number" min="0" step="0.1"
                   aria-label="字间距"
                   :class="{ 'border-destructive': fieldErrors.char_spacing }"
                   @blur="validateField('char_spacing', form.char_spacing)" />
            <p v-if="fieldErrors.char_spacing" class="text-xs text-destructive">{{ fieldErrors.char_spacing }}</p>
          </div>
          <div class="space-y-1.5">
            <Label>字符抖动</Label>
            <Input v-model.number="form.char_jitter" type="number" min="0" step="0.1"
                   aria-label="字符抖动"
                   :class="{ 'border-destructive': fieldErrors.char_jitter }"
                   @blur="validateField('char_jitter', form.char_jitter)" />
            <p v-if="fieldErrors.char_jitter" class="text-xs text-destructive">{{ fieldErrors.char_jitter }}</p>
          </div>
          <div class="space-y-1.5">
            <Label>字符旋转</Label>
            <Input v-model.number="form.char_rotation" type="number" min="0" step="0.1"
                   aria-label="字符旋转"
                   :class="{ 'border-destructive': fieldErrors.char_rotation }"
                   @blur="validateField('char_rotation', form.char_rotation)" />
            <p v-if="fieldErrors.char_rotation" class="text-xs text-destructive">{{ fieldErrors.char_rotation }}</p>
          </div>
          <div class="space-y-1.5">
            <Label>基线漂移</Label>
            <Input v-model.number="form.baseline_drift" type="number" min="0" step="0.1"
                   aria-label="基线漂移"
                   :class="{ 'border-destructive': fieldErrors.baseline_drift }"
                   @blur="validateField('baseline_drift', form.baseline_drift)" />
            <p v-if="fieldErrors.baseline_drift" class="text-xs text-destructive">{{ fieldErrors.baseline_drift }}</p>
          </div>
          <div class="space-y-1.5">
            <Label>全局倾斜</Label>
            <Input v-model.number="form.global_tilt" type="number" step="0.1"
                   aria-label="全局倾斜"
                   :class="{ 'border-destructive': fieldErrors.global_tilt }"
                   @blur="validateField('global_tilt', form.global_tilt)" />
            <p v-if="fieldErrors.global_tilt" class="text-xs text-destructive">{{ fieldErrors.global_tilt }}</p>
          </div>
          <div class="space-y-1.5">
            <Label>阴影模糊</Label>
            <Input v-model.number="form.shadow_blur" type="number" min="0" step="0.1"
                   aria-label="阴影模糊"
                   :class="{ 'border-destructive': fieldErrors.shadow_blur }"
                   @blur="validateField('shadow_blur', form.shadow_blur)" />
            <p v-if="fieldErrors.shadow_blur" class="text-xs text-destructive">{{ fieldErrors.shadow_blur }}</p>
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
            <Input v-model.number="form.paper_opacity" type="number" min="0" max="1" step="0.01"
                   aria-label="纸张不透明度"
                   :class="{ 'border-destructive': fieldErrors.paper_opacity }"
                   @blur="validateField('paper_opacity', form.paper_opacity)" />
            <p v-if="fieldErrors.paper_opacity" class="text-xs text-destructive">{{ fieldErrors.paper_opacity }}</p>
          </div>
          <div class="space-y-1.5">
            <Label>纤维数量</Label>
            <Input v-model.number="form.fiber_count" type="number" min="0" step="1"
                   aria-label="纤维数量"
                   :class="{ 'border-destructive': fieldErrors.fiber_count }"
                   @blur="validateField('fiber_count', form.fiber_count)" />
            <p v-if="fieldErrors.fiber_count" class="text-xs text-destructive">{{ fieldErrors.fiber_count }}</p>
          </div>
          <div class="space-y-1.5">
            <Label>纸点数</Label>
            <Input v-model.number="form.dot_count" type="number" min="0" step="1"
                   aria-label="纸点数"
                   :class="{ 'border-destructive': fieldErrors.dot_count }"
                   @blur="validateField('dot_count', form.dot_count)" />
            <p v-if="fieldErrors.dot_count" class="text-xs text-destructive">{{ fieldErrors.dot_count }}</p>
          </div>
          <div class="flex items-end pb-1">
            <Label class="gap-2"><Checkbox v-model:checked="form.ink_spots_enabled" /> 墨渍效果</Label>
          </div>
          <div class="space-y-1.5">
            <Label>墨渍出现概率（0–1）</Label>
            <Input v-model.number="form.ink_spots_chance" type="number" min="0" max="1" step="0.01"
                   aria-label="墨渍出现概率"
                   :class="{ 'border-destructive': fieldErrors.ink_spots_chance }"
                   @blur="validateField('ink_spots_chance', form.ink_spots_chance)" />
            <p v-if="fieldErrors.ink_spots_chance" class="text-xs text-destructive">{{ fieldErrors.ink_spots_chance }}</p>
          </div>
          <div class="space-y-1.5">
            <Label>墨渍最多数量</Label>
            <Input v-model.number="form.ink_spots_max" type="number" min="0" step="1"
                   aria-label="墨渍最多数量"
                   :class="{ 'border-destructive': fieldErrors.ink_spots_max }"
                   @blur="validateField('ink_spots_max', form.ink_spots_max)" />
            <p v-if="fieldErrors.ink_spots_max" class="text-xs text-destructive">{{ fieldErrors.ink_spots_max }}</p>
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
            <Input v-model.number="batchLimit" type="number" min="0" step="1"
                   aria-label="批量导入数量上限"
                   :class="{ 'border-destructive': fieldErrors.batchLimit }"
                   @blur="validateField('batchLimit', batchLimit)" />
            <p v-if="fieldErrors.batchLimit" class="text-xs text-destructive">{{ fieldErrors.batchLimit }}</p>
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
import PageHeader from '@/components/PageHeader.vue'
import { showToast } from '@/composables/useToast'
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

interface FieldRule {
  min?: number
  max?: number
}

const fieldRules: Record<string, FieldRule> = {
  ink_opacity_min: { min: 0, max: 1 },
  ink_opacity_max: { min: 0, max: 1 },
  char_spacing: { min: 0 },
  char_jitter: { min: 0 },
  char_rotation: { min: 0 },
  baseline_drift: { min: 0 },
  shadow_blur: { min: 0 },
  paper_opacity: { min: 0, max: 1 },
  fiber_count: { min: 0 },
  dot_count: { min: 0 },
  ink_spots_chance: { min: 0, max: 1 },
  ink_spots_max: { min: 0 },
  global_tilt: {},
  batchLimit: { min: 0 },
}

const fieldErrors = ref<Record<string, string>>({})

function validateField(key: string, value: number) {
  const rule = fieldRules[key]
  if (!rule) return
  if (rule.min !== undefined && value < rule.min) {
    fieldErrors.value[key] = `最小值为 ${rule.min}`
    return
  }
  if (rule.max !== undefined && value > rule.max) {
    fieldErrors.value[key] = `最大值为 ${rule.max}`
    return
  }
  delete fieldErrors.value[key]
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
    const results = await Promise.allSettled([
      api.updateHandwritingSettings({ ...form }),
      api.updateFontBatchLimit(batchLimit.value),
    ])
    const failures = results.filter(r => r.status === 'rejected')
    if (failures.length === 0) {
      showToast('设置已保存', 'success')
    } else {
      const msg = failures.map(r => (r as PromiseRejectedResult).reason?.message || '未知错误').join('; ')
      showToast('部分保存失败: ' + msg, 'error')
    }
  } catch (err) {
    showToast('保存失败: ' + (err as Error).message, 'error')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>