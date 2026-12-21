<template>
  <InkPage title="手写设置" description="配置签署图片的手写效果参数，保存后对新的签署立即生效" narrow>
    <div v-if="loading" class="ink-loading" role="status">
      <InkSpinner />
      <span>加载设置...</span>
    </div>

    <form v-else class="ink-settings-grid" @submit.prevent="save">
      <div class="flex flex-col gap-[18px]">
        <section class="ink-card ink-form-card">
          <h2>基础参数</h2>
          <p class="ink-hint">选择书写字体，并控制墨迹浓淡与字迹自然度</p>
          <div class="ink-field-grid">
            <InkFormField label="字体" for-id="settings-font" class="ink-field--wide">
              <Select v-model="form.font_family">
                <SelectTrigger id="settings-font" class="w-full">
                  <SelectValue placeholder="选择字体" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sans-serif">sans-serif（系统默认）</SelectItem>
                  <SelectItem v-for="f in fonts" :key="f.id" :value="f.file">{{ f.display_name }}</SelectItem>
                </SelectContent>
              </Select>
            </InkFormField>
            <InkFormField label="墨迹透明度下限（0–1）" for-id="settings-opacity-min" :error="fieldErrors.ink_opacity_min">
              <Input
                id="settings-opacity-min"
                v-model.number="form.ink_opacity_min"
                type="number"
                min="0"
                max="1"
                step="0.01"
                aria-label="墨迹透明度下限"
                :aria-invalid="!!fieldErrors.ink_opacity_min"
                :class="{ 'border-destructive': fieldErrors.ink_opacity_min }"
                @blur="validateField('ink_opacity_min', form.ink_opacity_min)"
              />
            </InkFormField>
            <InkFormField label="墨迹透明度上限（0–1）" for-id="settings-opacity-max" :error="fieldErrors.ink_opacity_max">
              <Input
                id="settings-opacity-max"
                v-model.number="form.ink_opacity_max"
                type="number"
                min="0"
                max="1"
                step="0.01"
                aria-label="墨迹透明度上限"
                :aria-invalid="!!fieldErrors.ink_opacity_max"
                :class="{ 'border-destructive': fieldErrors.ink_opacity_max }"
                @blur="validateField('ink_opacity_max', form.ink_opacity_max)"
              />
            </InkFormField>
            <InkFormField label="字间距" for-id="settings-char-spacing" :error="fieldErrors.char_spacing">
              <Input
                id="settings-char-spacing"
                v-model.number="form.char_spacing"
                type="number"
                min="0"
                step="0.1"
                aria-label="字间距"
                :aria-invalid="!!fieldErrors.char_spacing"
                :class="{ 'border-destructive': fieldErrors.char_spacing }"
                @blur="validateField('char_spacing', form.char_spacing)"
              />
            </InkFormField>
            <InkFormField label="字符抖动" for-id="settings-char-jitter" :error="fieldErrors.char_jitter">
              <Input
                id="settings-char-jitter"
                v-model.number="form.char_jitter"
                type="number"
                min="0"
                step="0.1"
                aria-label="字符抖动"
                :aria-invalid="!!fieldErrors.char_jitter"
                :class="{ 'border-destructive': fieldErrors.char_jitter }"
                @blur="validateField('char_jitter', form.char_jitter)"
              />
            </InkFormField>
            <InkFormField label="字符旋转" for-id="settings-char-rotation" :error="fieldErrors.char_rotation">
              <Input
                id="settings-char-rotation"
                v-model.number="form.char_rotation"
                type="number"
                min="0"
                step="0.1"
                aria-label="字符旋转"
                :aria-invalid="!!fieldErrors.char_rotation"
                :class="{ 'border-destructive': fieldErrors.char_rotation }"
                @blur="validateField('char_rotation', form.char_rotation)"
              />
            </InkFormField>
            <InkFormField label="基线漂移" for-id="settings-baseline-drift" :error="fieldErrors.baseline_drift">
              <Input
                id="settings-baseline-drift"
                v-model.number="form.baseline_drift"
                type="number"
                min="0"
                step="0.1"
                aria-label="基线漂移"
                :aria-invalid="!!fieldErrors.baseline_drift"
                :class="{ 'border-destructive': fieldErrors.baseline_drift }"
                @blur="validateField('baseline_drift', form.baseline_drift)"
              />
            </InkFormField>
            <InkFormField label="全局倾斜" for-id="settings-global-tilt" :error="fieldErrors.global_tilt">
              <Input
                id="settings-global-tilt"
                v-model.number="form.global_tilt"
                type="number"
                step="0.1"
                aria-label="全局倾斜"
                :aria-invalid="!!fieldErrors.global_tilt"
                :class="{ 'border-destructive': fieldErrors.global_tilt }"
                @blur="validateField('global_tilt', form.global_tilt)"
              />
            </InkFormField>
            <InkFormField label="阴影模糊" for-id="settings-shadow-blur" :error="fieldErrors.shadow_blur">
              <Input
                id="settings-shadow-blur"
                v-model.number="form.shadow_blur"
                type="number"
                min="0"
                step="0.1"
                aria-label="阴影模糊"
                :aria-invalid="!!fieldErrors.shadow_blur"
                :class="{ 'border-destructive': fieldErrors.shadow_blur }"
                @blur="validateField('shadow_blur', form.shadow_blur)"
              />
            </InkFormField>
          </div>
        </section>

        <section class="ink-card ink-form-card">
          <h2>纸张与墨渍</h2>
          <p class="ink-hint">控制纸张纹理、纤维、墨点与勾选框的手写质感</p>
          <div class="ink-field-grid">
            <div class="ink-field justify-end pb-1">
              <Label class="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[var(--ink-ink-2)]">
                <Checkbox v-model:checked="form.paper_enabled" />
                纸张纹理
              </Label>
            </div>
            <InkFormField label="纸张不透明度（0–1）" for-id="settings-paper-opacity" :error="fieldErrors.paper_opacity">
              <Input
                id="settings-paper-opacity"
                v-model.number="form.paper_opacity"
                type="number"
                min="0"
                max="1"
                step="0.01"
                aria-label="纸张不透明度"
                :aria-invalid="!!fieldErrors.paper_opacity"
                :class="{ 'border-destructive': fieldErrors.paper_opacity }"
                @blur="validateField('paper_opacity', form.paper_opacity)"
              />
            </InkFormField>
            <InkFormField label="纤维数量" for-id="settings-fiber-count" :error="fieldErrors.fiber_count">
              <Input
                id="settings-fiber-count"
                v-model.number="form.fiber_count"
                type="number"
                min="0"
                step="1"
                aria-label="纤维数量"
                :aria-invalid="!!fieldErrors.fiber_count"
                :class="{ 'border-destructive': fieldErrors.fiber_count }"
                @blur="validateField('fiber_count', form.fiber_count)"
              />
            </InkFormField>
            <InkFormField label="纸点数" for-id="settings-dot-count" :error="fieldErrors.dot_count">
              <Input
                id="settings-dot-count"
                v-model.number="form.dot_count"
                type="number"
                min="0"
                step="1"
                aria-label="纸点数"
                :aria-invalid="!!fieldErrors.dot_count"
                :class="{ 'border-destructive': fieldErrors.dot_count }"
                @blur="validateField('dot_count', form.dot_count)"
              />
            </InkFormField>
            <div class="ink-field justify-end pb-1">
              <Label class="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[var(--ink-ink-2)]">
                <Checkbox v-model:checked="form.ink_spots_enabled" />
                墨渍效果
              </Label>
            </div>
            <InkFormField label="墨渍出现概率（0–1）" for-id="settings-ink-chance" :error="fieldErrors.ink_spots_chance">
              <Input
                id="settings-ink-chance"
                v-model.number="form.ink_spots_chance"
                type="number"
                min="0"
                max="1"
                step="0.01"
                aria-label="墨渍出现概率"
                :aria-invalid="!!fieldErrors.ink_spots_chance"
                :class="{ 'border-destructive': fieldErrors.ink_spots_chance }"
                @blur="validateField('ink_spots_chance', form.ink_spots_chance)"
              />
            </InkFormField>
            <InkFormField label="墨渍最多数量" for-id="settings-ink-max" :error="fieldErrors.ink_spots_max">
              <Input
                id="settings-ink-max"
                v-model.number="form.ink_spots_max"
                type="number"
                min="0"
                step="1"
                aria-label="墨渍最多数量"
                :aria-invalid="!!fieldErrors.ink_spots_max"
                :class="{ 'border-destructive': fieldErrors.ink_spots_max }"
                @blur="validateField('ink_spots_max', form.ink_spots_max)"
              />
            </InkFormField>
            <div class="ink-field justify-end pb-1">
              <Label class="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[var(--ink-ink-2)]">
                <Checkbox v-model:checked="form.checkbox_enabled" />
                勾选框效果
              </Label>
            </div>
          </div>
        </section>

        <section class="ink-card ink-form-card">
          <h2>字体导入</h2>
          <p class="ink-hint">限制单次批量导入的文件数量</p>
          <div class="ink-field-grid">
            <InkFormField
              label="批量导入数量上限"
              for-id="settings-batch-limit"
              hint="单次批量导入的字体文件数量上限，0 表示无限制（默认 10）。"
              :error="fieldErrors.batchLimit"
            >
              <Input
                id="settings-batch-limit"
                v-model.number="batchLimit"
                type="number"
                min="0"
                step="1"
                aria-label="批量导入数量上限"
                :aria-invalid="!!fieldErrors.batchLimit"
                :class="{ 'border-destructive': fieldErrors.batchLimit }"
                @blur="validateField('batchLimit', batchLimit)"
              />
            </InkFormField>
          </div>
        </section>

        <div class="ink-form-foot">
          <InkTooltip text="保存并应用手写效果参数">
            <Button type="submit" :disabled="saving">
              <InkSpinner v-if="saving" size="sm" light />
              <Icon v-else name="save" :size="16" />
              {{ saving ? '保存中...' : '保存设置' }}
            </Button>
          </InkTooltip>
        </div>
      </div>

      <aside class="ink-card ink-preview-panel">
        <div class="ink-panel-head">
          <h2>效果预览</h2>
          <InkBadge tone="green" dot>实时</InkBadge>
        </div>
        <div class="ink-preview-paper" aria-hidden="true">
          <div class="muted-line !mb-3 !h-1.5 !w-[52%] !bg-[#ccc8ba]"></div>
          <div class="muted-line"></div>
          <div class="muted-line !w-[86%]"></div>
          <div class="line"></div>
          <div class="script">张三</div>
          <div class="muted-line !mt-3.5 !w-[40%]"></div>
        </div>
        <p class="ink-preview-note">预览文字与最终签署图片效果一致。调整参数后点击「保存设置」即可对新签署生效。</p>
      </aside>
    </form>
  </InkPage>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { api } from '@/api'
import type { FontItem } from '@/types'
import Icon from '@/components/Icon.vue'
import InkPage from '@/components/ink/InkPage.vue'
import InkBadge from '@/components/ink/InkBadge.vue'
import InkFormField from '@/components/ink/InkFormField.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import InkSpinner from '@/components/ink/InkSpinner.vue'
import { showToast } from '@/composables/useToast'
import { Button } from '@/components/ui/button'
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
      api.listAllFonts(),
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
