<template>
  <div class="sign-root flex h-dvh flex-col overflow-hidden bg-[#eef2f6]">
    <div class="z-[var(--z-dropdown)] flex shrink-0 items-center justify-between border-b border-border bg-card px-6 py-3 shadow-[0_1px_4px_rgba(30,41,59,0.04)]">
      <div class="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" title="返回上一页" aria-label="返回上一页" @click="router.back()"><Icon name="arrow-left" /></Button>
        <div class="flex min-w-0 items-baseline gap-2.5">
          <h2 class="text-base font-bold whitespace-nowrap text-foreground">{{ templateName }}</h2>
          <Badge variant="secondary" class="whitespace-nowrap">签署模式</Badge>
        </div>
      </div>
      <div class="flex items-center gap-2">
        <Button variant="outline" size="sm" class="gap-1.5 sm:hidden" @click="showMobilePreview = true">
          <Icon name="eye" :size="14" /> 预览
        </Button>
        <div class="hidden items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 sm:flex">
          <Button variant="ghost" size="icon" class="h-11 w-11 text-muted-foreground hover:text-foreground" title="缩小" aria-label="缩小" @click="zoomOut"><Icon name="minus" :size="12" /></Button>
          <span class="min-w-[40px] text-center text-[11px] font-medium text-muted-foreground">{{ Math.round(zoomLevel * 100) }}%</span>
          <Button variant="ghost" size="icon" class="h-11 w-11 text-muted-foreground hover:text-foreground" title="放大" aria-label="放大" @click="zoomIn"><Icon name="plus" :size="12" /></Button>
          <div class="mx-0.5 h-3.5 w-px bg-border"></div>
          <Button variant="ghost" size="icon" class="h-11 w-11 text-muted-foreground hover:text-foreground" title="适应宽度" aria-label="适应宽度" @click="fitToWidth">
            <Icon name="maximize" :size="10" />
            <span>适应</span>
          </Button>
        </div>
        <div class="flex items-center" :disabled="generating || !templateReady">
          <Button
            size="sm"
            class="rounded-r-none border-r-0 gap-1.5"
            :disabled="generating || !templateReady"
            @click="saveFields">
            <Icon v-if="!generating" name="save" :size="14" />
            <div v-else class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground"></div>
            <span>{{ generating ? '处理中...' : '保存' }}</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button
                size="sm"
                class="rounded-l-none px-2"
                :disabled="generating || !templateReady">
                <Icon name="chevron-down" :size="12" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-44">
              <DropdownMenuItem @click="saveFields" :disabled="generating">
                <Icon name="save" :size="14" />
                <span>保存</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem @click="generateAndDownload" :disabled="generating">
                <Icon name="download" :size="14" />
                <span>保存并下载</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>

    <div class="flex flex-1 flex-col overflow-hidden lg:flex-row">
      <aside class="flex w-full flex-col overflow-y-auto border-b border-border bg-card p-5 sm:p-6 lg:max-h-none lg:w-[400px] lg:border-b-0 lg:border-r lg:p-6">
        <div class="mb-4 flex items-center gap-2 rounded-[10px] border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-primary">
          <Icon name="info" :size="14" />
          <span>填写表单后可保存或生成签署文件</span>
        </div>

        <div class="mb-3">
          <Button variant="outline" size="sm" class="w-full gap-1.5" @click="pasteFields">
            <Icon name="file-text" :size="14" /> 粘贴表单数据
          </Button>
        </div>

        <div class="flex flex-col gap-3">
          <template v-for="ctrl in controls" :key="ctrl.id">
            <div
              :id="`group_${ctrl.id}`"
              :style="{ display: getGroupDisplay(ctrl.id) }"
              class="rounded-[10px] border border-border bg-background p-4 transition-colors"
              :class="[
                isDisabled(ctrl.id) ? 'pointer-events-none opacity-50' : '',
                errors[ctrl.id] ? 'border-destructive/40' : '',
              ]">
              <template v-if="ctrl.type === 'textbox'">
                <Label :for="`input_${ctrl.id}`" class="mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  {{ ctrl.label }}
                  <span v-if="ctrl.required" class="text-xs text-destructive">*</span>
                </Label>
                <Input
                  :id="`input_${ctrl.id}`"
                  type="text"
                  placeholder="请输入内容"
                  autocomplete="off"
                  :disabled="isDisabled(ctrl.id)"
                  :model-value="values[ctrl.id] ?? ''"
                  :class="errors[ctrl.id] ? 'border-destructive focus-visible:ring-destructive/20' : ''"
                  @update:model-value="onInput(ctrl, $event as string)" />
                <p v-if="errors[ctrl.id]" class="mt-1.5 text-xs text-destructive">{{ errors[ctrl.id] }}</p>
              </template>

              <template v-else>
                <div class="flex items-center gap-2.5 py-1">
                  <Checkbox
                    :id="`input_${ctrl.id}`"
                    :model-value="!!values[ctrl.id]"
                    :disabled="isDisabled(ctrl.id)"
                    @update:model-value="onCheck(ctrl, $event)">
                    <span class="block h-2.5 w-2.5 rounded-sm bg-current"></span>
                  </Checkbox>
                  <Label :for="`input_${ctrl.id}`" class="cursor-pointer font-medium">
                    {{ ctrl.label }}
                    <span v-if="ctrl.required" class="ml-0.5 text-xs text-destructive">*</span>
                  </Label>
                </div>
                <p v-if="errors[ctrl.id]" class="mt-1 ml-7 text-xs text-destructive">{{ errors[ctrl.id] }}</p>
              </template>
            </div>
          </template>

          <div v-if="controls.length === 0 && templateReady" class="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-border py-12 text-center">
            <Icon name="file-text" :size="24" class="mb-2 text-muted-foreground/50" />
            <p class="text-sm text-muted-foreground">该模板暂无表单项</p>
          </div>
        </div>
      </aside>

      <main class="relative hidden flex-1 overflow-hidden bg-zinc-900 sm:flex">
        <div ref="scrollContainer" class="flex flex-1 overflow-auto p-6 lg:p-10">
          <div
            class="relative z-10 mx-auto my-auto shrink-0 overflow-hidden rounded-lg shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5)]"
            :style="{ width: displayWidth + 'px', height: displayHeight + 'px' }">
            <canvas ref="bgCanvas" class="block h-full w-full rounded-lg"></canvas>
            <canvas ref="previewCanvas" class="absolute inset-0 block h-full w-full rounded-lg"></canvas>
          </div>
        </div>
      </main>
    </div>

    <Teleport to="body">
      <Transition name="fade">
        <div v-if="generating" class="fixed inset-0 z-[var(--z-modal)] flex flex-col items-center justify-center gap-5 bg-black/70 backdrop-blur-sm" role="status" aria-live="assertive" aria-label="正在生成签署文件">
          <div class="relative">
            <div class="h-14 w-14 animate-spin rounded-full border-[3px] border-white/10 border-t-primary"></div>
            <div class="absolute inset-0 flex items-center justify-center">
              <Icon name="file-check" :size="20" class="text-white/80" />
            </div>
          </div>
          <div class="text-center">
            <p class="text-sm font-medium text-white">正在生成签署文件</p>
            <p class="mt-1 text-xs text-white/60">请稍候，正在处理您的文档...</p>
          </div>
        </div>
      </Transition>
    </Teleport>

    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showMobilePreview" class="fixed inset-0 z-[var(--z-overlay)] flex flex-col bg-zinc-900 sm:hidden" role="dialog" aria-modal="true" aria-label="签署预览" @keydown.escape="showMobilePreview = false">
          <div class="flex shrink-0 items-center justify-between border-b border-border/10 px-4 py-3">
            <span class="text-sm font-medium text-white">签署预览</span>
            <Button variant="ghost" size="icon" class="h-11 w-11 text-white" aria-label="关闭预览" @click="showMobilePreview = false">
              <Icon name="x" :size="16" />
            </Button>
          </div>
          <div ref="mobileScrollContainer" class="flex flex-1 overflow-auto p-4">
            <div
              class="relative z-10 mx-auto my-auto shrink-0 overflow-hidden rounded-lg shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5)]"
              :style="{ width: displayWidth + 'px', height: displayHeight + 'px' }">
              <canvas ref="mobileBgCanvas" class="block h-full w-full rounded-lg"></canvas>
              <canvas ref="mobilePreviewCanvas" class="absolute inset-0 block h-full w-full rounded-lg"></canvas>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, reactive, ref, computed, watch } from 'vue'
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
  renderBgCache,
  drawTextOnContext,
  drawCheckOnContext,
  type RenderControl,
} from '@/engine/canvasRenderer'
import { escapeCSSString } from '@/utils/css'
import { showToast } from '@/composables/useToast'
import type { Control as TemplateControl, Rule as TemplateRule } from '@/types'
import Icon from '@/components/Icon.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'

const route = useRoute()
const router = useRouter()
const templateId = String(route.query.template_id || '')
const recordId = String(route.query.record_id || '')

const templateName = ref('载入协议中...')
const templateTitle = ref('')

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
const bgCanvas = ref<HTMLCanvasElement | null>(null)
const previewCanvas = ref<HTMLCanvasElement | null>(null)
const scrollContainer = ref<HTMLDivElement | null>(null)
const mobileBgCanvas = ref<HTMLCanvasElement | null>(null)
const mobilePreviewCanvas = ref<HTMLCanvasElement | null>(null)
const mobileScrollContainer = ref<HTMLDivElement | null>(null)
const showMobilePreview = ref(false)
const generating = ref(false)
const templateReady = ref(false)
const zoomLevel = ref(1)
const canvasWidth = ref(800)
const canvasHeight = ref(1000)
const displayWidth = computed(() => Math.round(canvasWidth.value * zoomLevel.value))
const displayHeight = computed(() => Math.round(canvasHeight.value * zoomLevel.value))
const bgImg = new Image()
const loadedFontStyleIds: string[] = []

const ctx: RuleEngineContext = {
  getValue: (id) => values[id],
  setValue: (id, v) => {
    const ctrl = controls.value.find(x => x.id === id)
    if (ctrl && ctrl.type === 'checkbox') v = v === true || v === 'true'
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

watch(showMobilePreview, (v) => {
  if (v && mobileBgCanvas.value && mobilePreviewCanvas.value) {
    const mobBg = mobileBgCanvas.value
    const mobFg = mobilePreviewCanvas.value
    mobBg.width = canvasWidth.value
    mobBg.height = canvasHeight.value
    mobFg.width = canvasWidth.value
    mobFg.height = canvasHeight.value
    const mobBgCtx = mobBg.getContext('2d')
    if (mobBgCtx) renderBgCache(mobBgCtx, mobBg.width, mobBg.height, bgImg)
    const mobFgCtx = mobFg.getContext('2d')
    if (mobFgCtx) {
      mobFgCtx.clearRect(0, 0, mobFg.width, mobFg.height)
      controls.value.forEach(ctrl => {
        if (ctx.getGroupDisplay(ctrl.id) === 'none') return
        const value = values[ctrl.id]
        if (ctrl.type === 'textbox' && value && String(value).trim() !== '') {
          drawTextOnContext(mobFgCtx, String(value).trim(), ctrl)
        } else if (ctrl.type === 'checkbox' && value === true) {
          drawCheckOnContext(mobFgCtx, ctrl)
        }
      })
    }
  }
})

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
            font-family: '${escapeCSSString(f.display_name)}';
            src: url('/static/fonts/${f.file}');
            font-display: swap;
          }
        `
        document.head.appendChild(style)
        loadedFontStyleIds.push(styleId)
      }
      await document.fonts.load(`1em '${escapeCSSString(f.display_name)}'`)
    }
  } catch (err) {
    console.warn('加载字体失败，预览可能使用默认字体', err)
  }
}

async function init() {
  if (!templateId) {
    showToast('错误：未检测到模板ID，请返回重试', 'error')
    router.push('/')
    return
  }
  await loadFontsForPreview()
  try {
    const tmpl = await api.getTemplate(parseInt(templateId))
    templateName.value = tmpl.name || '未命名协议'
    templateTitle.value = tmpl.name

    const canvas = previewCanvas.value!
    const bg = bgCanvas.value!
    canvasWidth.value = tmpl.width || 800
    canvasHeight.value = tmpl.height || 1000
    canvas.width = canvasWidth.value
    canvas.height = canvasHeight.value
    bg.width = canvas.width
    bg.height = canvas.height

    rules.value = (tmpl.rules || []).map((r: TemplateRule) => ({
      id: r.id,
      type: r.type,
      name: r.name,
      target: r.target,
      config: {
        targets: r.targets,
        default_target: r.defaultTarget,
        target: r.target,
        source: r.source,
        condition: r.condition,
        value: r.value,
        action: r.action,
        direction: r.direction,
        transform: r.transform,
        format: r.format,
        default_value: r.defaultValue,
        validationType: r.validationType,
        minLength: r.minLength,
        maxLength: r.maxLength,
        pattern: r.pattern,
      },
    })) as EngineRule[]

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

    mergeRulesToControls(controls.value, rules.value)

    bgImg.crossOrigin = 'anonymous'
    bgImg.src = tmpl.bg_image_url

    bgImg.onload = onBgLoaded
    bgImg.onerror = () => {
      console.warn('背景图加载失败，使用空白背景')
      onBgLoaded()
    }
  } catch (err) {
    showToast('模板加载失败，请检查后端连接: ' + (err as Error).message, 'error')
    router.push('/')
  }
}

function onBgLoaded() {
  if (!bgCanvas.value || !previewCanvas.value) return
  const bg = bgCanvas.value
  const fg = previewCanvas.value
  bg.width = fg.width
  bg.height = fg.height
  const bgCtx = bg.getContext('2d')
  if (bgCtx) renderBgCache(bgCtx, bg.width, bg.height, bgImg)
  buildForm()
  applyInitialDefaults(ctx, rules.value)
  controls.value.forEach(c => {
    applyAllRules(ctx, rules.value, c.id)
    errors[c.id] = validateField(c, values[c.id]).join('；')
  })
  templateReady.value = true
  renderPreview()
  fitToWidth()
}

async function buildForm() {
  let saved: Record<string, any> = {}

  if (recordId) {
    try {
      const record = await api.getRecord(recordId)
      saved = record.fields || {}
    } catch {
      console.warn('加载签署记录失败，使用默认值')
    }
  }

  controls.value.forEach(c => {
    if (c.id in saved) {
      values[c.id] = saved[c.id]
    } else if (!(c.id in values)) {
      values[c.id] = c.type === 'checkbox' ? false : ''
    }
    errors[c.id] = ''
  })
}

let _rafId = 0
function scheduleRender() {
  if (_rafId) return
  _rafId = requestAnimationFrame(() => {
    _rafId = 0
    renderPreview()
  })
}

function onInput(ctrl: FormControl, value: string) {
  values[ctrl.id] = value
  const errs = validateField(ctrl, value)
  errors[ctrl.id] = errs.join('；')
  applyAllRules(ctx, rules.value, ctrl.id)
  scheduleRender()
}

function onCheck(ctrl: FormControl, checked: boolean | 'indeterminate') {
  values[ctrl.id] = checked === true
  const errs = validateField(ctrl, values[ctrl.id])
  errors[ctrl.id] = errs.join('；')
  applyAllRules(ctx, rules.value, ctrl.id)
  scheduleRender()
}

async function pasteFields() {
  try {
    const text = await navigator.clipboard.readText()
    if (!text) {
      showToast('剪贴板为空', 'error')
      return
    }
    let filled = 0
    const lines = text.split('\n')
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue
      const colonIdx = trimmed.indexOf(':')
      if (colonIdx === -1) continue
      const label = trimmed.slice(0, colonIdx).trim()
      const val = trimmed.slice(colonIdx + 1).trim()
      const ctrl = controls.value.find(c => c.label === label || c.id === label)
      if (ctrl) {
        if (ctrl.type === 'checkbox') {
          const checked = val === 'true' || val === '勾选' || val === '1'
          values[ctrl.id] = checked
        } else {
          values[ctrl.id] = val
        }
        filled++
      }
    }
    if (filled > 0) {
      showToast(`已填充 ${filled} 个字段`, 'success')
      controls.value.forEach(c => {
        const errs = validateField(c, values[c.id])
        errors[c.id] = errs.join('；')
      })
      applyAllRules(ctx, rules.value, '')
      scheduleRender()
    } else {
      showToast('未匹配到任何字段，请检查格式', 'error')
    }
  } catch {
    showToast('无法读取剪贴板', 'error')
  }
}

function renderPreview() {
  const canvas = previewCanvas.value
  if (!canvas) return
  const ctx2d = canvas.getContext('2d')
  if (!ctx2d) return
  ctx2d.clearRect(0, 0, canvas.width, canvas.height)
  controls.value.forEach(ctrl => {
    if (ctx.getGroupDisplay(ctrl.id) === 'none') return
    const value = values[ctrl.id]
    if (ctrl.type === 'textbox' && value && String(value).trim() !== '') {
      drawTextOnContext(ctx2d, String(value).trim(), ctrl)
    } else if (ctrl.type === 'checkbox' && value === true) {
      drawCheckOnContext(ctx2d, ctrl)
    }
  })
}

function calcFitScale() {
  const container = scrollContainer.value
  if (!container) return 1
  const pad = 48
  const availW = container.clientWidth - pad * 2
  const availH = container.clientHeight - pad * 2
  const scaleW = availW / canvasWidth.value
  const scaleH = availH / canvasHeight.value
  return Math.min(scaleW, scaleH, 1)
}

function fitToWidth() {
  zoomLevel.value = calcFitScale()
}

function zoomIn() {
  zoomLevel.value = Math.min(zoomLevel.value + 0.1, 3)
}

function zoomOut() {
  zoomLevel.value = Math.max(zoomLevel.value - 0.1, 0.2)
}

function validateAll(): { ok: boolean; missingRequired: boolean; validationErrors: string[] } {
  let missingRequired = false
  const validationErrors: string[] = []

  for (const ctrl of controls.value) {
    const value = values[ctrl.id]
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

  return { ok: !missingRequired && validationErrors.length === 0, missingRequired, validationErrors }
}

function validateAndCollectFields(): { fields: Record<string, any>; textLayerDataURL: string } | null {
  const { ok, missingRequired, validationErrors } = validateAll()
  if (!ok) {
    if (missingRequired) {
      showToast('请填写所有必填项后再提交！', 'error')
    } else {
      showToast('存在格式错误：\n' + validationErrors.join('\n'), 'error')
    }
    return null
  }

  const textLayerDataURL = generateTextLayerDataURL({
    width: previewCanvas.value!.width,
    height: previewCanvas.value!.height,
    controls: controls.value,
    getValue: (id) => values[id],
    isVisible: (id) => ctx.getGroupDisplay(id) !== 'none',
  })

  const fields: Record<string, any> = {}
  for (const ctrl of controls.value) {
    fields[ctrl.id] = values[ctrl.id]
  }

  return { fields, textLayerDataURL }
}

async function saveFields() {
  const data = validateAndCollectFields()
  if (!data) return

  if (generating.value) return
  generating.value = true
  try {
    await api.signTemplate(parseInt(templateId), { fields: data.fields, text_layer_data_url: data.textLayerDataURL })
    showToast('表单已保存', 'success')
  } catch (err) {
    showToast('保存失败: ' + (err as Error).message, 'error')
  } finally {
    generating.value = false
  }
}

async function generateAndDownload() {
  if (generating.value) return
  generating.value = true
  try {
    const data = validateAndCollectFields()
    if (!data) return

    const res = await api.signTemplate(parseInt(templateId), {
      fields: data.fields,
      text_layer_data_url: data.textLayerDataURL,
    })
    const link = document.createElement('a')
    link.href = res.image_url!
    link.download = `Signed_${templateTitle.value || 'protocol'}_${Date.now()}.png`
    link.click()
    showToast('签署图片已生成并下载', 'success')
  } catch (err) {
    showToast((err as Error).message, 'error')
  } finally {
    generating.value = false
  }
}

onMounted(() => {
  init()
})
onBeforeUnmount(() => {
  if (_rafId) cancelAnimationFrame(_rafId)
  bgImg.onload = null
  bgImg.onerror = null
  bgImg.src = ''
  loadedFontStyleIds.forEach(id => {
    document.getElementById(id)?.remove()
  })
})
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .fade-enter-active,
  .fade-leave-active {
    transition: none;
  }
}
</style>
