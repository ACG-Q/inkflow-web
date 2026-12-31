<template>
  <div class="ink-work-root">
    <header class="ink-work-bar">
      <div class="ink-work-bar-left">
        <InkBackButton fallback="/" />
        <span class="ink-work-title">{{ templateName }}</span>
        <InkBadge tone="green" class="ink-work-mode-badge">签署模式</InkBadge>
        <InkBadge v-if="pages.length > 1" tone="outline" aria-label="模板总页数">
          共 {{ pages.length }} 页
        </InkBadge>
      </div>
      <div class="ink-work-bar-right">
        <div class="ink-zoom-group">
          <InkTooltip text="缩小">
            <Button variant="ghost" size="icon-sm" aria-label="缩小" @click="zoomOut">
              <Icon name="minus" :size="13" />
            </Button>
          </InkTooltip>
          <span class="ink-zoom-val">{{ Math.round(zoomLevel * 100) }}%</span>
          <InkTooltip text="放大">
            <Button variant="ghost" size="icon-sm" aria-label="放大" @click="zoomIn">
              <Icon name="plus" :size="13" />
            </Button>
          </InkTooltip>
          <span class="mx-1 h-4 w-px bg-border" aria-hidden="true"></span>
          <InkTooltip text="适应宽度">
            <Button variant="ghost" size="icon-sm" aria-label="适应宽度" @click="fitToWidth">
              <Icon name="maximize" :size="13" />
            </Button>
          </InkTooltip>
        </div>
        <Button
          variant="outline"
          size="sm"
          class="gap-1.5"
          aria-label="保存"
          :disabled="generating || !templateReady"
          @click="saveFields"
        >
          <InkTooltip text="保存表单并生成签署图片（不自动下载）">
            <span class="inline-flex items-center gap-1.5">
              <InkSpinner v-if="generating" size="sm" />
              <Icon v-else name="save" :size="14" />
              <span>保存</span>
            </span>
          </InkTooltip>
        </Button>
        <Button
          size="sm"
          :disabled="generating || !templateReady"
          aria-label="保存并下载签署文件"
          @click="generateAndDownload"
        >
          <InkTooltip :text="pages.length > 1 ? '保存并打包下载全部页面图片' : '保存并生成签署图片下载'">
            <span class="inline-flex items-center gap-1.5">
              <Icon name="download" :size="14" />
              <span class="hide-sm">保存并下载</span>
              <span class="ink-sm-only">签署</span>
            </span>
          </InkTooltip>
        </Button>
      </div>
    </header>

    <div class="ink-work-body">
      <aside class="ink-sign-panel">
        <div class="ink-info-strip">
          <Icon name="info" :size="14" class="shrink-0" />
          <span>{{ pages.length > 1 ? `请逐页检查并填写表单，点击「保存并下载」生成全部 ${pages.length} 页签署图片` : '填写表单后点击「保存并下载」生成签署图片' }}</span>
        </div>

        <div v-if="lastGenerated" class="ink-sign-result" role="status">
          <div class="ink-sign-result-main">
            <Icon name="file-check" :size="16" class="shrink-0 text-primary" />
            <div class="min-w-0">
              <strong class="ink-sign-result-title">
                签署文件已生成{{ lastGenerated.recordId ? ` · 记录 #${lastGenerated.recordId}` : '' }}
              </strong>
              <span class="ink-sign-result-sub">共 {{ lastGenerated.urls.length }} 页，可随时再次下载</span>
            </div>
          </div>
          <Button variant="outline" size="sm" @click="downloadLastResult">
            <Icon name="download" :size="14" />
            再次下载
          </Button>
        </div>

        <div class="ink-sign-actions-row">
          <InkTooltip text="从剪贴板粘贴表单数据">
            <Button variant="outline" size="sm" class="w-full" :disabled="!templateReady" @click="pasteFields">
              <Icon name="file-text" :size="14" />
              粘贴表单数据
            </Button>
          </InkTooltip>
        </div>

        <p class="ink-form-section-label">表单信息</p>
        <div class="ink-sign-fields">
          <section
            v-for="(page, pIdx) in pages"
            :key="buildPageKey(page, pIdx)"
            class="ink-sign-page-group"
            :class="{ active: activePageIndex === pIdx }"
          >
            <button
              type="button"
              class="ink-sign-page-head"
              :aria-current="activePageIndex === pIdx ? 'page' : undefined"
              @click="switchPage(pIdx)"
            >
              <span class="ink-sign-page-head-index">第 {{ pIdx + 1 }} 页</span>
              <span class="ink-sign-page-head-name">{{ page.name }}</span>
              <span class="ink-sign-page-head-status">
                {{ pageStats(pIdx).filled }}/{{ pageStats(pIdx).total }} 项
              </span>
            </button>

            <div v-if="activePageIndex === pIdx || pages.length === 1" class="ink-sign-page-body">
              <template v-for="ctrl in controlsByPage[pIdx] || []" :key="ctrl.id">
                <div
                  :id="`group_${ctrl.id}`"
                  :style="{ display: getGroupDisplay(ctrl.id) }"
                  class="ink-sign-field"
                  :class="isDisabled(ctrl.id) ? 'pointer-events-none opacity-50' : ''"
                >
                  <template v-if="ctrl.type === 'textbox'">
                    <Label :for="`input_${ctrl.id}`" class="ink-field-label">
                      {{ ctrl.label }}<span v-if="ctrl.required" class="req" aria-hidden="true">*</span>
                    </Label>
                    <Input
                      :id="`input_${ctrl.id}`"
                      type="text"
                      placeholder="请输入内容"
                      autocomplete="off"
                      :disabled="isDisabled(ctrl.id)"
                      :model-value="values[ctrl.id] ?? ''"
                      :aria-invalid="!!errors[ctrl.id]"
                      :class="errors[ctrl.id] ? 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20' : ''"
                      @focus="switchPage(pIdx)"
                      @update:model-value="onInput(ctrl, $event as string)"
                    />
                    <p v-if="errors[ctrl.id]" class="ink-field-error" role="alert">{{ errors[ctrl.id] }}</p>
                  </template>

                  <template v-else>
                    <div class="flex items-start gap-2.5 py-1">
                      <Checkbox
                        :id="`input_${ctrl.id}`"
                        :model-value="!!values[ctrl.id]"
                        :disabled="isDisabled(ctrl.id)"
                        class="mt-0.5"
                        @update:model-value="onCheck(ctrl, $event)"
                      />
                      <Label :for="`input_${ctrl.id}`" class="cursor-pointer text-[13px] leading-relaxed font-medium text-[var(--ink-ink-2)]">
                        {{ ctrl.label }}<span v-if="ctrl.required" class="req" aria-hidden="true">*</span>
                      </Label>
                    </div>
                    <p v-if="errors[ctrl.id]" class="ink-field-error" role="alert">{{ errors[ctrl.id] }}</p>
                  </template>
                </div>
              </template>

              <button
                v-if="(controlsByPage[pIdx] || []).length === 0"
                type="button"
                class="ink-sign-page-empty"
                @click="switchPage(pIdx)"
              >
                此页暂无填写项，点击查看页面
              </button>
            </div>
          </section>

          <div
            v-if="controls.length === 0 && templateReady"
            class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center"
          >
            <Icon name="file-text" :size="24" class="mb-2 text-muted-foreground/60" />
            <p class="m-0 text-sm text-muted-foreground">该模板暂无表单项</p>
          </div>
        </div>

        <p class="ink-sign-tip">
          带 <span class="ink-req">*</span> 为必填项。「保存」会保存表单并生成签署图片，「保存并下载」会生成全部页面签署图片并自动下载。
        </p>
      </aside>

      <main class="ink-canvas-area">
        <div class="ink-canvas-context">
          <div class="ink-canvas-context-main">
            <span class="ink-canvas-context-index">第 {{ activePageIndex + 1 }} / {{ pages.length }} 页</span>
            <span class="ink-canvas-context-name">{{ activePage?.name || '第 1 页' }}</span>
          </div>
          <div v-if="pages.length > 1" class="ink-canvas-context-nav">
            <button
              type="button"
              class="ink-canvas-nav-btn"
              :disabled="activePageIndex <= 0"
              aria-label="上一页"
              @click="switchPage(activePageIndex - 1)"
            >
              <Icon name="chevron-left" :size="15" />
            </button>
            <button
              type="button"
              class="ink-canvas-nav-btn"
              :disabled="activePageIndex >= pages.length - 1"
              aria-label="下一页"
              @click="switchPage(activePageIndex + 1)"
            >
              <Icon name="chevron-right" :size="15" />
            </button>
          </div>
        </div>
        <div
          ref="scrollContainer"
          class="ink-canvas-scroll"
          :class="{ 'is-dragging': panning }"
          @pointerdown="onPanStart"
          @pointermove="onPanMove"
          @pointerup="onPanEnd"
          @pointercancel="onPanEnd"
          @dragstart.prevent
        >
          <div
            class="ink-canvas-paper"
            :style="{ width: displayWidth + 'px', height: displayHeight + 'px' }"
          >
            <canvas ref="bgCanvas" class="block h-full w-full rounded-lg"></canvas>
            <canvas ref="previewCanvas" class="absolute inset-0 block h-full w-full rounded-lg"></canvas>
          </div>
        </div>
        <div class="ink-canvas-hint">
          <Icon name="info" :size="13" />
          滚轮缩放 · 拖拽平移画布
        </div>
        <div v-if="pages.length > 1" class="ink-canvas-pager" role="navigation" aria-label="画布页码切换">
          <button
            type="button"
            class="ink-canvas-pager-arrow"
            :disabled="activePageIndex <= 0"
            aria-label="上一页"
            @click="switchPage(activePageIndex - 1)"
          >
            <Icon name="chevron-left" :size="15" />
          </button>
          <button
            v-for="(page, pIdx) in pages"
            :key="buildPageKey(page, pIdx)"
            type="button"
            class="ink-canvas-pager-dot"
            :class="{ active: activePageIndex === pIdx }"
            :aria-label="`第 ${pIdx + 1} 页 ${page.name}`"
            :aria-current="activePageIndex === pIdx ? 'page' : undefined"
            @click="switchPage(pIdx)"
          >
            {{ pIdx + 1 }}
          </button>
          <button
            type="button"
            class="ink-canvas-pager-arrow"
            :disabled="activePageIndex >= pages.length - 1"
            aria-label="下一页"
            @click="switchPage(activePageIndex + 1)"
          >
            <Icon name="chevron-right" :size="15" />
          </button>
        </div>
      </main>
    </div>

    <Dialog v-model:open="manualPasteOpen">
      <DialogContent class="sm:max-w-lg">
        <div class="space-y-1.5">
          <h3 class="text-base font-semibold text-foreground">粘贴表单数据</h3>
          <p class="text-sm text-muted-foreground">
            浏览器无法直接读取剪贴板时，可在下方手动粘贴。每行一个字段，格式为「字段名: 内容」。
          </p>
        </div>
        <textarea
          v-model="manualPasteText"
          rows="8"
          class="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          placeholder="姓名: 张三&#10;手机号: 13800138000"
          aria-label="表单数据内容"
        ></textarea>
        <div class="flex justify-end gap-2">
          <Button variant="outline" size="sm" @click="manualPasteOpen = false">取消</Button>
          <Button size="sm" @click="confirmManualPaste">填充表单</Button>
        </div>
      </DialogContent>
    </Dialog>

    <Teleport to="body">
      <Transition name="fade">
        <div
          v-if="generating"
          class="fixed inset-0 z-[var(--z-modal)] flex flex-col items-center justify-center gap-5 bg-black/70 backdrop-blur-sm"
          role="status"
          aria-live="assertive"
          aria-label="正在生成签署文件"
        >
          <div class="relative">
            <div class="h-14 w-14 animate-spin rounded-full border-[3px] border-white/10 border-t-primary"></div>
            <div class="absolute inset-0 flex items-center justify-center">
              <Icon name="file-check" :size="20" class="text-white/80" />
            </div>
          </div>
          <div class="text-center">
            <p class="text-sm font-medium text-white">{{ generatingMode === 'save' ? '正在保存表单' : '正在生成签署文件' }}</p>
            <p class="mt-1 text-xs text-white/60">{{ generatingMode === 'save' ? '请稍候，正在保存填写内容...' : '请稍候，正在处理您的文档...' }}</p>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, paperTextureUrl } from '@/api'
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
import { buildRecordDownloadName } from '@/utils/download'
import { pasteFormText } from '@/utils/formPaste'
import {
  buildPageKey,
  controlsForPage,
  normalizeTemplatePages,
  pageIndexForControl,
  type ResolvedTemplatePage,
} from '@/utils/templatePages'
import { buildImagesBundle, triggerBlobDownload } from '@/utils/recordDownloads'
import { buildSignPayload } from '@/utils/signPayload'
import { showToast } from '@/composables/useToast'
import type { Control as TemplateControl, Rule as TemplateRule } from '@/types'
import Icon from '@/components/Icon.vue'
import InkBadge from '@/components/ink/InkBadge.vue'
import InkBackButton from '@/components/ink/InkBackButton.vue'
import InkSpinner from '@/components/ink/InkSpinner.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent } from '@/components/ui/dialog'

const route = useRoute()
const router = useRouter()
const templateId = String(route.query.template_id || '')
const recordId = String(route.query.record_id || '')
const parsedRecordId = Number(recordId)
const currentRecordId = ref<number | undefined>(
  Number.isFinite(parsedRecordId) && parsedRecordId > 0 ? parsedRecordId : undefined,
)

function rememberRecord(recordID?: number) {
  if (recordID && recordID > 0) currentRecordId.value = recordID
}

const templateName = ref('载入协议中...')
const templateTitle = ref('')

interface FormControl extends RenderControl {
  label: string
  required?: boolean
  pageId?: number
  validation?: ControlView['validation']
}

const controls = ref<FormControl[]>([])
const pages = ref<ResolvedTemplatePage[]>([])
const activePageIndex = ref(0)
const rules = ref<EngineRule[]>([])
const values = reactive<Record<string, any>>({})
const errors = reactive<Record<string, string>>({})
const hidden = ref<Set<string>>(new Set())
const disabled = ref<Set<string>>(new Set())
const bgCanvas = ref<HTMLCanvasElement | null>(null)
const previewCanvas = ref<HTMLCanvasElement | null>(null)
const scrollContainer = ref<HTMLDivElement | null>(null)
const generating = ref(false)
const generatingMode = ref<'save' | 'download'>('download')
const templateReady = ref(false)
const lastGenerated = ref<{ urls: string[]; recordId?: number } | null>(null)
const manualPasteOpen = ref(false)
const manualPasteText = ref('')
const zoomLevel = ref(1)
const panning = ref(false)
let panState: { pointerId: number; x: number; y: number; left: number; top: number } | null = null
const canvasWidth = ref(800)
const canvasHeight = ref(1000)
const displayWidth = computed(() => Math.round(canvasWidth.value * zoomLevel.value))
const displayHeight = computed(() => Math.round(canvasHeight.value * zoomLevel.value))
const activePage = computed(() => pages.value[activePageIndex.value] || pages.value[0])
const controlsByPage = computed(() =>
  pages.value.map((_, idx) => controlsForPage(controls.value, pages.value, idx)),
)
const loadedFontStyleIds: string[] = []
let currentBgImg: HTMLImageElement | null = null
let bgLoadToken = 0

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

function pageStats(pageIndex: number) {
  const list = controlsByPage.value[pageIndex] || []
  let filled = 0
  for (const ctrl of list) {
    if (ctx.getGroupDisplay(ctrl.id) === 'none') continue
    const val = values[ctrl.id]
    const isFilled = ctrl.type === 'checkbox' ? val === true : val !== undefined && val !== null && String(val).trim() !== ''
    if (isFilled) filled++
  }
  return { filled, total: list.length }
}

async function loadFontsForPreview() {
  try {
    const fonts = await api.listAllFonts()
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

function loadImage(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

const textureImageCache = new Map<string, Promise<HTMLImageElement | null>>()

function loadPaperTexture(width: number, height: number): Promise<HTMLImageElement | null> {
  const key = `${width}x${height}`
  const cached = textureImageCache.get(key)
  if (cached) return cached
  const pending = loadImage(paperTextureUrl(width, height))
  textureImageCache.set(key, pending)
  return pending
}

function paintBackground(
  page: ResolvedTemplatePage,
  img: HTMLImageElement | null,
  textureImg: HTMLImageElement | null,
) {
  if (!bgCanvas.value || !previewCanvas.value) return
  const bg = bgCanvas.value
  const fg = previewCanvas.value
  bg.width = canvasWidth.value
  bg.height = canvasHeight.value
  fg.width = canvasWidth.value
  fg.height = canvasHeight.value
  const bgCtx = bg.getContext('2d')
  if (bgCtx) renderBgCache(bgCtx, bg.width, bg.height, img, textureImg)
}

async function loadPage(pageIndex: number) {
  const page = pages.value[pageIndex] || pages.value[0]
  if (!page) return
  const token = ++bgLoadToken
  const width = page.width || 800
  const height = page.height || 1000
  canvasWidth.value = width
  canvasHeight.value = height
  const [img, textureImg] = await Promise.all([
    loadImage(page.bgImageUrl),
    loadPaperTexture(width, height),
  ])
  if (token !== bgLoadToken) return
  currentBgImg = img
  if (!img && page.bgImageUrl) console.warn('背景图加载失败，使用空白背景')
  paintBackground(page, currentBgImg, textureImg)
}

async function switchPage(index: number) {
  if (index < 0 || index >= pages.value.length) return
  if (index === activePageIndex.value && templateReady.value) return
  activePageIndex.value = index
  await loadPage(index)
  renderPreview()
  if (scrollContainer.value) {
    scrollContainer.value.scrollTop = 0
    scrollContainer.value.scrollLeft = 0
  }
}

async function init() {
  if (!templateId) {
    showToast('错误：未检测到模板ID，请返回重试', 'error')
    router.push('/')
    return
  }
  try {
    const tmpl = await api.getTemplate(parseInt(templateId))
    templateName.value = tmpl.name || '未命名协议'
    templateTitle.value = tmpl.name
    pages.value = normalizeTemplatePages(tmpl)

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

    controls.value = (tmpl.controls || []).map((c: TemplateControl) => {
      const pageIdx = pageIndexForControl(c, pages.value)
      return {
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
        pageId: pages.value[pageIdx]?.id ?? c.pageId,
      }
    }) as FormControl[]

    mergeRulesToControls(controls.value, rules.value)
    await loadFontsForPreview()
    await buildForm()
    applyInitialDefaults(ctx, rules.value)
    controls.value.forEach(c => {
      applyAllRules(ctx, rules.value, c.id)
      errors[c.id] = ''
    })
    templateReady.value = true
    activePageIndex.value = 0
    await loadPage(0)
    renderPreview()
    fitToWidth()
  } catch (err) {
    showToast('模板加载失败，请检查后端连接: ' + (err as Error).message, 'error')
    router.push('/')
  }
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
  lastGenerated.value = null
  values[ctrl.id] = value
  const errs = validateField(ctrl, value)
  errors[ctrl.id] = errs.join('；')
  applyAllRules(ctx, rules.value, ctrl.id)
  scheduleRender()
}

function onCheck(ctrl: FormControl, checked: boolean | 'indeterminate') {
  lastGenerated.value = null
  values[ctrl.id] = checked === true
  const errs = validateField(ctrl, values[ctrl.id])
  errors[ctrl.id] = errs.join('；')
  applyAllRules(ctx, rules.value, ctrl.id)
  scheduleRender()
}

function applyPastedText(text: string): boolean {
  if (!text.trim()) {
    showToast('剪贴板为空', 'error')
    return false
  }
  const result = pasteFormText(text, controls.value, ctx, rules.value)
  if (result.filled === 0) {
    showToast('未匹配到任何字段，请检查格式（字段名: 内容）', 'error')
    return false
  }
  lastGenerated.value = null
  controls.value.forEach((ctrl) => {
    const errs = validateField(ctrl, values[ctrl.id])
    errors[ctrl.id] = errs.join('；')
  })
  scheduleRender()
  showToast(`已填充 ${result.filled} 个字段`, 'success')
  return true
}

async function pasteFields() {
  if (!templateReady.value) return
  try {
    if (!navigator.clipboard?.readText) {
      throw new Error('clipboard unavailable')
    }
    const text = await navigator.clipboard.readText()
    if (!text) {
      showToast('剪贴板为空', 'error')
      return
    }
    applyPastedText(text)
  } catch (err) {
    console.warn('读取剪贴板失败，改为手动粘贴', err)
    manualPasteText.value = ''
    manualPasteOpen.value = true
  }
}

function confirmManualPaste() {
  if (applyPastedText(manualPasteText.value)) {
    manualPasteOpen.value = false
    manualPasteText.value = ''
  }
}

function renderPreview() {
  const canvas = previewCanvas.value
  if (!canvas) return
  const ctx2d = canvas.getContext('2d')
  if (!ctx2d) return
  ctx2d.clearRect(0, 0, canvas.width, canvas.height)
  const pageControls = controlsForPage(controls.value, pages.value, activePageIndex.value)
  pageControls.forEach(ctrl => {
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
  zoomLevel.value = Math.max(zoomLevel.value - 0.2, 0.2)
}

function onCanvasWheel(e: WheelEvent) {
  const container = scrollContainer.value
  if (!container) return
  e.preventDefault()
  const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1
  const next = Math.min(3, Math.max(0.2, zoomLevel.value * factor))
  if (Math.abs(next - zoomLevel.value) < 0.0001) return
  const paper = container.querySelector('.ink-canvas-paper') as HTMLElement | null
  const oldRect = paper?.getBoundingClientRect()
  const relX = oldRect ? (e.clientX - oldRect.left) / oldRect.width : 0.5
  const relY = oldRect ? (e.clientY - oldRect.top) / oldRect.height : 0.5
  zoomLevel.value = next
  void nextTick(() => {
    const newRect = paper?.getBoundingClientRect()
    if (!newRect) return
    const dx = (e.clientX - newRect.left) - relX * newRect.width
    const dy = (e.clientY - newRect.top) - relY * newRect.height
    container.scrollLeft += dx
    container.scrollTop += dy
  })
}

function onPanStart(e: PointerEvent) {
  if (e.pointerType === 'touch' || e.button !== 0) return
  const container = scrollContainer.value
  if (!container) return
  panState = {
    pointerId: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    left: container.scrollLeft,
    top: container.scrollTop,
  }
  panning.value = true
  container.setPointerCapture?.(e.pointerId)
}

function onPanMove(e: PointerEvent) {
  if (!panState || e.pointerId !== panState.pointerId) return
  const container = scrollContainer.value
  if (!container) return
  container.scrollLeft = panState.left - (e.clientX - panState.x)
  container.scrollTop = panState.top - (e.clientY - panState.y)
}

function onPanEnd(e: PointerEvent) {
  if (!panState || e.pointerId !== panState.pointerId) return
  scrollContainer.value?.releasePointerCapture?.(e.pointerId)
  panning.value = false
  panState = null
}

function isControlInvalid(ctrl: FormControl): boolean {
  const value = values[ctrl.id]
  const isVisible = ctx.getGroupDisplay(ctrl.id) !== 'none'
  if (!isVisible) return false
  if (ctrl.required) {
    const isEmpty =
      value === undefined ||
      value === null ||
      value === '' ||
      (ctrl.type === 'checkbox' && value !== true)
    if (isEmpty) return true
  }
  if (ctrl.type === 'textbox' && value && String(value).trim() !== '') {
    return validateField(ctrl, value).length > 0
  }
  return false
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

function firstInvalidPageIndex(): number {
  for (let pIdx = 0; pIdx < pages.value.length; pIdx++) {
    const list = controlsForPage(controls.value, pages.value, pIdx)
    if (list.some(isControlInvalid)) return pIdx
  }
  return activePageIndex.value
}

function validateAndCollectFields(collectLayers = true): {
  fields: Record<string, any>
  textLayerDataURL: string
  pageTextLayers: Record<string, string>
} | null {
  const { ok, missingRequired, validationErrors } = validateAll()
  if (!ok) {
    for (const ctrl of controls.value) {
      const visible = ctx.getGroupDisplay(ctrl.id) !== 'none'
      errors[ctrl.id] = visible ? validateField(ctrl, values[ctrl.id]).join('；') : ''
    }
    const invalidPage = firstInvalidPageIndex()
    if (invalidPage !== activePageIndex.value) {
      void switchPage(invalidPage)
    }
    if (missingRequired) {
      showToast(`请填写所有必填项后再提交！已定位到第 ${invalidPage + 1} 页`, 'error')
    } else {
      showToast('存在格式错误：\n' + validationErrors.join('\n'), 'error')
    }
    return null
  }

  const pageTextLayers: Record<string, string> = {}
  let firstLayer = ''
  if (collectLayers) {
    pages.value.forEach((page, pIdx) => {
      const pageControls = controlsForPage(controls.value, pages.value, pIdx)
      const layer = generateTextLayerDataURL({
        width: page.width,
        height: page.height,
        controls: pageControls,
        getValue: (id) => values[id],
        isVisible: (id) => ctx.getGroupDisplay(id) !== 'none',
      })
      const key = buildPageKey(page, pIdx)
      pageTextLayers[key] = layer
      if (pIdx === 0) firstLayer = layer
    })
  }

  const fields: Record<string, any> = {}
  for (const ctrl of controls.value) {
    fields[ctrl.id] = values[ctrl.id]
  }

  return { fields, textLayerDataURL: firstLayer, pageTextLayers }
}

async function saveFields() {
  if (generating.value) return
  const data = validateAndCollectFields()
  if (!data) return

  generating.value = true
  generatingMode.value = 'save'
  try {
    const res = await api.signTemplate(
      parseInt(templateId),
      buildSignPayload({
        fields: data.fields,
        textLayerDataURL: data.textLayerDataURL,
        pageTextLayers: data.pageTextLayers,
        recordId: currentRecordId.value,
      }),
    )
    rememberRecord(res.record_id)
    lastGenerated.value = null
    showToast(
      res.record_id
        ? `表单已保存为记录 #${res.record_id}，签署图片已生成，可在后台记录中下载`
        : '表单已保存，签署图片已生成',
      'success',
    )
  } catch (err) {
    showToast('保存失败: ' + (err as Error).message, 'error')
  } finally {
    generating.value = false
  }
}

async function triggerResultDownload(urls: string[], recordId?: number, notify = true) {
  const pngName = buildRecordDownloadName(
    templateTitle.value || 'protocol',
    new Date(),
    recordId ?? currentRecordId.value,
  )
  if (urls.length > 1) {
    const bundle = await buildImagesBundle(urls, pngName)
    triggerBlobDownload(bundle.blob, bundle.filename)
    if (notify) showToast(`签署文件已生成，共 ${urls.length} 页已打包下载`, 'success')
  } else if (urls.length === 1) {
    const link = document.createElement('a')
    link.href = urls[0]
    link.download = pngName
    link.click()
    if (notify) showToast('签署图片已生成并下载', 'success')
  } else {
    showToast('未返回签署文件地址', 'error')
  }
}

async function downloadLastResult() {
  if (!lastGenerated.value) return
  try {
    await triggerResultDownload(lastGenerated.value.urls, lastGenerated.value.recordId, false)
    showToast('已重新下载签署文件', 'success')
  } catch (err) {
    showToast('下载失败: ' + (err as Error).message, 'error')
  }
}

async function generateAndDownload() {
  if (generating.value) return
  generating.value = true
  generatingMode.value = 'download'
  try {
    const data = validateAndCollectFields()
    if (!data) return

    const res = await api.signTemplate(
      parseInt(templateId),
      buildSignPayload({
        fields: data.fields,
        textLayerDataURL: data.textLayerDataURL,
        pageTextLayers: data.pageTextLayers,
        recordId: currentRecordId.value,
      }),
    )
    rememberRecord(res.record_id)
    const urls = res.image_urls?.length ? res.image_urls : (res.image_url ? [res.image_url] : [])
    if (urls.length) {
      lastGenerated.value = { urls, recordId: res.record_id ?? currentRecordId.value }
    }
    await triggerResultDownload(urls, res.record_id ?? currentRecordId.value)
  } catch (err) {
    showToast((err as Error).message, 'error')
  } finally {
    generating.value = false
  }
}

onMounted(() => {
  scrollContainer.value?.addEventListener('wheel', onCanvasWheel, { passive: false })
  init()
})
onBeforeUnmount(() => {
  scrollContainer.value?.removeEventListener('wheel', onCanvasWheel)
  if (_rafId) cancelAnimationFrame(_rafId)
  bgLoadToken++
  currentBgImg = null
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
