<template>
  <div id="toast" v-show="toastVisible" :style="{ background: toastBg }">{{ toastMessage }}</div>

  <div class="top-bar">
    <h2>{{ templateName }}</h2>
    <div class="top-bar-actions">
      <button class="cancel-btn" @click="router.push('/')">取消</button>
      <button class="btn-generate" :disabled="generating || !templateReady" @click="generateAndDownload">✨ 生成并下载最终件</button>
    </div>
  </div>

  <div class="main-layout">
    <div class="form-side">
      <template v-for="ctrl in controls" :key="ctrl.id">
        <div class="form-group" :id="`group_${ctrl.id}`" :style="{ display: getGroupDisplay(ctrl.id) }"
             :class="{ disabled: isDisabled(ctrl.id) }">
          <template v-if="ctrl.type === 'textbox'">
            <label>{{ ctrl.label }}<span v-if="ctrl.required" style="color:var(--color-danger); margin-left:4px;">*</span></label>
            <input type="text" :id="`input_${ctrl.id}`" placeholder="请输入内容" autocomplete="off"
                   :disabled="isDisabled(ctrl.id)"
                   :value="values[ctrl.id] ?? ''"
                   @input="onInput(ctrl)" />
            <div class="field-error" v-if="errors[ctrl.id]">{{ errors[ctrl.id] }}</div>
          </template>
          <template v-else>
            <label class="checkbox-label">
              <input type="checkbox" :id="`input_${ctrl.id}`" :disabled="isDisabled(ctrl.id)"
                     :checked="!!values[ctrl.id]" @change="onInput(ctrl)" />
              <span>{{ ctrl.label }}<span v-if="ctrl.required" style="color:var(--color-danger); margin-left:4px;">*</span></span>
            </label>
            <div class="field-error" v-if="errors[ctrl.id]">{{ errors[ctrl.id] }}</div>
          </template>
        </div>
      </template>
    </div>
    <div class="preview-side">
      <div class="canvas-container">
        <canvas ref="previewCanvas"></canvas>
      </div>
    </div>
  </div>

  <div class="loading-overlay" v-show="generating">
    <div class="spinner"></div>
    <div>正在生成签署文件，请稍候...</div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import {
  mergeRulesToControls,
  applyAllRules,
  applyInitialDefaults,
  validateField,
  type RuleEngineContext,
  type ControlView,
  type Rule as EngineRule,
} from '@/engine/ruleEngine'
import {
  generateTextLayerDataURL,
  renderPreview as renderPreviewLayer,
  type RenderControl,
} from '@/engine/canvasRenderer'
import { useToast } from '@/composables/useToast'
import type { Template, Control as TemplateControl, Rule as TemplateRule } from '@/types'
import '../styles/sign_front.css'

const route = useRoute()
const router = useRouter()
const templateId = String(route.query.template_id || '')

const templateName = ref('📄 载入协议中...')
const templateTitle = ref('')

// 本地扩展类型：RenderControl + label/required/validation（供模板/引擎使用）
interface FormControl extends RenderControl {
  label: string
  required?: boolean
  validation?: ControlView['validation']
}

const controls = ref<FormControl[]>([])
const rules = ref<EngineRule[]>([])
const values = reactive<Record<string, any>>({})
const errors = reactive<Record<string, string>>({})
const hidden = ref<Set<string>>(new Set())
const disabled = ref<Set<string>>(new Set())
const previewCanvas = ref<HTMLCanvasElement | null>(null)
const generating = ref(false)
const templateReady = ref(false)
const bgImg = new Image()
const loadedFontStyleIds: string[] = []
const { toastMessage, toastVisible, toastBg, showToast } = useToast()

// RuleEngineContext 实现（桥接 Vue 状态）
const ctx: RuleEngineContext = {
  getValue: (id) => values[id],
  setValue: (id, v, skipEvent = false) => {
    const c = controls.value.find(x => x.id === id)
    if (c && c.type === 'checkbox') v = v === true || v === 'true'
    values[id] = v === undefined || v === null ? '' : v
  },
  getControl: (id) => controls.value.find(c => c.id === id),
  getControlInput: (id) => {
    const c = controls.value.find(c => c.id === id)
    return c ? { type: c.type === 'checkbox' ? 'checkbox' : 'text' } : null
  },
  getGroupDisplay: (id) => (hidden.value.has(id) ? 'none' : 'block'),
  setGroupDisplay: (id, d) => d === 'none' ? hidden.value.add(id) : hidden.value.delete(id),
  setDisabled: (id, dis) => dis ? disabled.value.add(id) : disabled.value.delete(id),
}

function isDisabled(id: string) { return disabled.value.has(id) }
function getGroupDisplay(id: string) { return ctx.getGroupDisplay(id) }

async function loadFontsForPreview() {
  try {
    const fonts = await api.listFonts()
    for (const f of fonts) {
      const styleId = `font-${f.id}`
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style')
        style.id = styleId
        style.textContent = `
          @font-face {
            font-family: '${f.display_name}';
            src: url('/static/fonts/${f.file}');
            font-display: swap;
          }
        `
        document.head.appendChild(style)
        loadedFontStyleIds.push(styleId)
      }
      await document.fonts.load(`1em '${f.display_name}'`)
    }
  } catch (err) {
    console.warn('加载字体失败，预览可能使用默认字体', err)
  }
}

async function init() {
  if (!templateId) {
    showToast('错误：未检测到模板ID，请返回重试', true)
    router.push('/')
    return
  }
  await loadFontsForPreview()
  try {
    const tmpl = await api.getTemplate(parseInt(templateId))
    templateName.value = `签署：${tmpl.name}`
    templateTitle.value = tmpl.name

    const canvas = previewCanvas.value!
    canvas.width = tmpl.width || 800
    canvas.height = tmpl.height || 1000

    // 转换后端 Rule 类型到引擎 Rule 类型
    rules.value = (tmpl.rules || []).map((r: TemplateRule) => ({
      id: r.id,
      type: r.type,
      name: r.name,
      target: r.target,
      config: {
        targets: r.targets,
        groups: r.groups,
        source: r.source,
        condition: r.condition,
        value: r.value,
        action: r.action,
        direction: r.direction,
        transform: r.transform,
        operation: r.operation,
        operand: r.operand,
        format: r.format,
        default_value: r.defaultValue,
        validationType: r.validationType,
        minLength: r.minLength,
        maxLength: r.maxLength,
        pattern: r.pattern,
      },
    })) as EngineRule[]

    // 转换后端 Control 到 FormControl（含 label/required）
    controls.value = (tmpl.controls || []).map((c: TemplateControl) => ({
      id: c.id,
      type: c.type,
      x: c.x,
      y: c.y,
      width: c.width,
      height: c.height,
      fontSize: c.fontSize,
      fontFamily: c.fontFamily,
      label: c.label,
      required: false,
    })) as FormControl[]

    // mergeRulesToControls 会就地修改 controls（增加 required/validation）
    mergeRulesToControls(controls.value, rules.value)

    bgImg.crossOrigin = 'anonymous'
    bgImg.src = tmpl.bg_image_url

    bgImg.onload = onBgLoaded
    bgImg.onerror = () => {
      console.warn('背景图加载失败，使用空白背景')
      onBgLoaded()
    }
  } catch (err) {
    showToast('模板加载失败，请检查后端连接: ' + (err as Error).message, true)
    router.push('/')
  }
}

function onBgLoaded() {
  if (!previewCanvas.value) return
  buildForm()
  applyInitialDefaults(ctx, rules.value)
  controls.value.forEach(c => {
    applyAllRules(ctx, rules.value, c.id)
    errors[c.id] = validateField(c, values[c.id]).join('；')
  })
  templateReady.value = true
  renderPreview()
}

function buildForm() {
  controls.value.forEach(c => {
    if (!(c.id in values)) values[c.id] = c.type === 'checkbox' ? false : ''
    errors[c.id] = ''
  })
}

function onInput(ctrl: FormControl) {
  const input = document.getElementById(`input_${ctrl.id}`) as HTMLInputElement | null
  if (!input) return
  const value = ctrl.type === 'checkbox' ? input.checked : input.value
  values[ctrl.id] = value
  const errs = validateField(ctrl, value)
  errors[ctrl.id] = errs.join('；')
  applyAllRules(ctx, rules.value, ctrl.id)
  renderPreview()
}

function renderPreview() {
  const canvas = previewCanvas.value
  if (!canvas) return
  const ctx2d = canvas.getContext('2d')
  if (!ctx2d) return
  renderPreviewLayer({
    ctx: ctx2d,
    width: canvas.width,
    height: canvas.height,
    bgImg,
    controls: controls.value,
    getValue: (id: string) => values[id],
    isVisible: (id: string) => ctx.getGroupDisplay(id) !== 'none',
  })
}

async function generateAndDownload() {
  if (generating.value) return
  generating.value = true
  try {
    const fields: Record<string, any> = {}
    let missingRequired = false
    let validationErrors: string[] = []

    for (const ctrl of controls.value) {
      const value = values[ctrl.id]
      fields[ctrl.id] = value
      const isVisible = ctx.getGroupDisplay(ctrl.id) !== 'none'
      if (isVisible && ctrl.required) {
        const isEmpty =
          value === undefined ||
          value === null ||
          value === '' ||
          (ctrl.type === 'checkbox' && value !== true)
        if (isEmpty) missingRequired = true
      }
      if (ctrl.type === 'textbox' && value && String(value).trim() !== '') {
        const errs = validateField(ctrl, value)
        if (errs.length) validationErrors.push(...errs)
      }
    }

    if (missingRequired) {
      showToast('请填写所有必填项后再提交！', true)
      return
    }
    if (validationErrors.length > 0) {
      showToast('存在格式错误：\n' + validationErrors.join('\n'), true)
      return
    }

    let textLayerDataURL: string
    try {
      textLayerDataURL = generateTextLayerDataURL({
        width: previewCanvas.value!.width,
        height: previewCanvas.value!.height,
        controls: controls.value,
        getValue: (id) => values[id],
        isVisible: (id) => ctx.getGroupDisplay(id) !== 'none',
      })
    } catch (err) {
      showToast('生成文本图层失败: ' + (err as Error).message, true)
      return
    }

    const res = await api.signTemplate(parseInt(templateId), {
      fields,
      text_layer_data_url: textLayerDataURL,
    })
    const link = document.createElement('a')
    link.href = res.image_url
    link.download = `Signed_${templateTitle.value || 'protocol'}_${Date.now()}.png`
    link.click()
    showToast('签署图片已生成并下载')
  } catch (err) {
    showToast((err as Error).message, true)
  } finally {
    generating.value = false
  }
}

onMounted(init)
onBeforeUnmount(() => {
  bgImg.onload = null
  bgImg.onerror = null
  bgImg.src = ''
  loadedFontStyleIds.forEach(id => {
    document.getElementById(id)?.remove()
  })
})
</script>