<template>
  <Toast />

  <!-- 顶部栏 -->
  <div class="top-bar">
    <div class="top-bar-left">
      <button class="icon-btn" title="返回列表" @click="router.push('/')"><Icon name="arrow-left" /></button>
      <div class="top-bar-title-wrap">
        <h2 class="top-bar-title">协议模板配置终端</h2>
        <span class="version-badge">v3.0 规则引擎</span>
      </div>
    </div>
    <div class="top-bar-right">
      <div class="topbar-group">
        <button class="topbar-btn" :class="{ active: controlListVisible }" @click="toggleControlList">
          <Icon name="list" /><span>控件列表</span>
        </button>
        <button class="topbar-btn" :class="{ active: rulesPanelVisible }" @click="toggleRulesPanel">
          <Icon name="sliders" /><span>规则管理</span>
        </button>
      </div>
      <div class="topbar-group template-name-group">
        <label class="visually-hidden" for="templateNameInput">模板名称</label>
        <input id="templateNameInput" type="text" v-model="templateName" class="template-name-input" placeholder="未命名协议" />
      </div>
      <div class="topbar-group">
        <button class="btn-secondary" @click="exportTemplate"><Icon name="download" /><span>导出模板</span></button>
        <button class="btn-primary" @click="saveTemplate"><Icon name="save" /><span>保存模板</span></button>
      </div>
    </div>
  </div>

  <div class="main-container">
    <!-- 侧边栏 -->
    <div class="sidebar">
      <section class="tool-section">
        <h3 class="section-title"><Icon name="image" /> 画板底图</h3>
        <input type="file" id="fileInput" accept=".pdf,image/*" style="display:none" @change="onFileChange" />
        <button class="side-btn" @click="triggerFileInput"><Icon name="folder" /><span>{{ selectedFile ? '重新选择文件' : '选择文件' }}</span></button>
        <button class="side-btn side-btn-primary" :disabled="!selectedFile" @click="onUpload"><Icon name="upload" /><span>开始上传</span></button>
        <p v-if="selectedFile" class="file-hint" :title="selectedFile.name">{{ selectedFile.name }}</p>
      </section>

      <section class="tool-section">
        <h3 class="section-title"><Icon name="plus" /> 添加控件</h3>
        <button class="side-btn" @click="addControl('textbox')"><Icon name="type" /><span>文本框</span></button>
        <button class="side-btn" @click="addControl('checkbox')"><Icon name="check-square" /><span>复选框</span></button>
      </section>

      <section class="tool-section">
        <h3 class="section-title"><Icon name="sliders" /> 编辑器设置</h3>
        <label class="setting-row">
          <span class="setting-label">自动对齐吸附</span>
          <span class="switch">
            <input type="checkbox" v-model="enableSnapping" />
            <span class="slider"></span>
          </span>
        </label>
      </section>

      <section class="tool-section shortcut-card">
        <h3 class="section-title"><Icon name="keyboard" /> 快捷键</h3>
        <div class="shortcut-row"><span class="kbd">Ctrl</span>+滚轮 <span class="shortcut-desc">缩放画布</span></div>
        <div class="shortcut-row"><span class="kbd">Space</span>/<span class="kbd">Alt</span> <span class="shortcut-desc">抓手平移</span></div>
        <div class="shortcut-row"><span class="kbd">Del</span> <span class="shortcut-desc">快速删除</span></div>
        <div class="shortcut-row"><span class="kbd">Esc</span> <span class="shortcut-desc">关闭弹窗</span></div>
      </section>

      <button class="sidebar-back-btn" @click="router.push('/')"><Icon name="arrow-left" /> 返回列表</button>
    </div>

    <!-- 画布区域 -->
    <div class="main-content" id="scrollContainer" ref="scrollContainer">
      <div class="canvas-wrapper">
        <canvas ref="canvasEl"></canvas>
      </div>
    </div>

    <!-- 悬浮工具按钮 -->
    <div class="canvas-tools">
      <div class="tool-segmented" role="group" aria-label="编辑工具">
        <button class="seg-btn" :class="{ active: activeTool === 'edit' }" title="编辑模式（拖动控件）" @click="activeTool = 'edit'"><Icon name="mouse-pointer" /><span>编辑</span></button>
        <button class="seg-btn" :class="{ active: activeTool === 'pan' }" title="拖动模式（平移画布）" @click="activeTool = 'pan'"><Icon name="hand" /><span>拖动</span></button>
      </div>
      <div class="tool-separator"></div>
      <div class="tool-zoom">
        <button class="tool-btn" title="缩小" @click="zoomOut"><Icon name="zoom-out" /></button>
        <span class="zoom-percent">{{ zoomPercent }}</span>
        <button class="tool-btn" title="放大" @click="zoomIn"><Icon name="zoom-in" /></button>
      </div>
      <div class="tool-separator"></div>
      <button class="tool-btn" @click="fitToWidth"><Icon name="maximize" /><span>适应宽度</span></button>
      <button class="tool-btn" @click="applyZoom(1.0)"><Icon name="scan" /><span>1:1</span></button>
    </div>

    <!-- 属性面板 -->
    <div class="props-panel" id="propsPanel" v-show="propsVisible">
      <div class="props-header">
        <h3 class="props-title"><Icon name="sliders" /> 控件属性</h3>
        <button class="icon-btn" title="关闭属性面板" @click="propsVisible = false"><Icon name="x" /></button>
      </div>
      <div class="prop-section">
        <h4 class="prop-section-title">基础</h4>
        <label class="prop-field">
          <span>映射 ID（后端关联 Key）</span>
          <input type="text" id="propId" placeholder="例如: user_name" v-model="propsState.id" />
        </label>
        <label class="prop-field">
          <span>字段标签（提示文本）</span>
          <input type="text" id="propLabel" placeholder="例如: 甲方签名处" v-model="propsState.label" />
        </label>
      </div>
      <div v-if="showTextProps" class="prop-section" id="textGroup">
        <h4 class="prop-section-title">文本样式</h4>
        <label class="prop-field">
          <span>字体大小 (px)</span>
          <input type="number" id="propFontSize" v-model.number="propsState.fontSize" />
        </label>
        <label class="prop-field">
          <span>预设字体</span>
          <select id="propFontFamily" v-model="propsState.fontFamilyId">
            <option v-for="opt in allFontOptions" :key="opt.value" :value="opt.value">{{ opt.text }}</option>
          </select>
        </label>
        <label class="prop-field" id="previewTextGroup">
          <span>预览显示文本</span>
          <input type="text" id="propPreviewText" placeholder="在画布上显示的占位文字" v-model="propsState.previewText" />
        </label>
      </div>
      <div v-else class="prop-section" id="checkGroup">
        <h4 class="prop-section-title">方框</h4>
        <label class="prop-field">
          <span>方框尺寸</span>
          <input type="number" id="propCheckSize" v-model.number="propsState.checkSize" />
        </label>
      </div>
      <button class="delete-control-btn" @click="deleteSelected"><Icon name="trash" /> 彻底移除控件</button>
      <div class="props-hint"><Icon name="alert" /> 必填、默认值、校验规则请在「规则管理」中配置</div>
    </div>
  </div>

  <!-- 控件列表面板 -->
  <div
    id="controlListPanel"
    class="draggable-panel"
    v-show="controlListVisible"
    :style="{ left: panelPos.controlList.left + 'px', top: panelPos.controlList.top + 'px' }"
  >
    <div class="panel-header" @mousedown="startPanelDrag($event, 'controlList')">
      <span class="panel-title"><Icon name="list" /> 控件列表</span>
      <button class="panel-close" title="关闭" @click="controlListVisible = false"><Icon name="x" /></button>
    </div>
    <div class="panel-content">
      <div class="control-list">
        <div v-if="controlsList.length === 0" class="panel-empty">暂无控件，请先添加</div>
        <div v-for="ctrl in controlsList" :key="ctrl.id" class="control-item">
          <div class="control-info">
            <span class="control-type">{{ ctrl.customType === 'textbox' ? '文本框' : '复选框' }}</span>
            <span class="control-label">{{ ctrl.label }}<span v-if="ctrl.required" class="required-mark">必填</span></span>
            <span class="control-id">{{ ctrl.id }}</span>
          </div>
          <div class="control-actions">
            <button class="icon-btn" title="选中并聚焦" @click="selectControlFromList(ctrl.id)"><Icon name="eye" /></button>
            <button class="icon-btn danger" title="删除" @click="deleteControlFromList(ctrl.id)"><Icon name="trash" /></button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 规则管理面板 -->
  <div
    id="rulesPanel"
    class="draggable-panel"
    v-show="rulesPanelVisible"
    :style="{ left: panelPos.rules.left + 'px', top: panelPos.rules.top + 'px' }"
  >
    <div class="panel-header" @mousedown="startPanelDrag($event, 'rules')">
      <span class="panel-title"><Icon name="sliders" /> 规则管理</span>
      <button class="panel-close" title="关闭" @click="rulesPanelVisible = false"><Icon name="x" /></button>
    </div>
    <div class="panel-content">
      <div class="rules-list">
        <div v-if="rules.length === 0" class="panel-empty">暂无规则，点击下方按钮添加</div>
        <div v-for="rule in rules" :key="rule.id" class="rule-card">
          <div class="rule-name">{{ rule.name || rule.type }}</div>
          <div class="rule-desc">{{ getRuleDescription(rule) }}</div>
          <div class="rule-actions">
            <button class="icon-btn" title="编辑" @click="openRuleModal(rule.id)"><Icon name="pencil" /></button>
            <button class="icon-btn danger" title="删除" @click="deleteRule(rule.id)"><Icon name="trash" /></button>
          </div>
        </div>
      </div>
      <button class="add-rule-btn" @click="openRuleModal()"><Icon name="plus" /> 添加规则</button>
    </div>
  </div>

  <!-- 规则编辑模态框 -->
  <div v-if="ruleModalOpen" id="ruleModal" class="modal" @click.self="closeRuleModal">
    <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="ruleModalTitle">
      <div class="modal-header">
        <h3 id="ruleModalTitle">{{ ruleModalTitle }}</h3>
        <button class="icon-btn" title="关闭" @click="closeRuleModal"><Icon name="x" /></button>
      </div>
      <form @submit.prevent="saveRule">
        <div class="modal-body">
          <div class="form-group">
            <label>规则类型</label>
            <select v-model="ruleForm.type" required @change="onRuleTypeChange">
              <option value="required">必填规则</option>
              <option value="default_value">默认值规则</option>
              <option value="validation">校验规则</option>
              <option value="mutual_exclusion">互斥规则（一组控件互斥）</option>
              <option value="group_exclusion">组互斥规则（多组互斥）</option>
              <option value="trigger">触发规则（条件触发动作）</option>
              <option value="value_sync">值同步规则</option>
              <option value="arithmetic">算术规则</option>
              <option value="auto_fill">自动填充规则</option>
            </select>
          </div>
          <div class="form-group">
            <label>规则名称（可选）</label>
            <input type="text" v-model="ruleForm.name" placeholder="例如：姓名必填、默认勾选同意" />
          </div>

          <div v-if="controlsList.length === 0 && ruleForm.type !== 'auto_fill'" class="warning">
            请先添加至少一个控件
          </div>

        <template v-else>
          <!-- 必填规则 -->
          <div v-if="ruleForm.type === 'required'" class="form-group">
            <label>目标控件 (设为必填)</label>
            <select v-model="ruleForm.requiredTarget" class="full-width">
              <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
            </select>
          </div>

          <!-- 默认值规则 -->
          <div v-else-if="ruleForm.type === 'default_value'">
            <div class="form-group">
              <label>目标控件</label>
              <select v-model="ruleForm.defaultTarget" class="full-width">
                <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>默认值</label>
              <select v-if="defaultTargetType === 'checkbox'" v-model="ruleForm.defaultCheckbox" class="full-width">
                <option value="true">勾选</option>
                <option value="false">未勾选</option>
              </select>
              <input v-else type="text" v-model="ruleForm.defaultText" class="full-width" placeholder="默认文本" />
            </div>
          </div>

          <!-- 校验规则 -->
          <div v-else-if="ruleForm.type === 'validation'">
            <div class="form-group">
              <label>目标控件 (文本框)</label>
              <select v-model="ruleForm.validationTarget" class="full-width">
                <option v-for="c in textControls" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>校验类型</label>
              <select v-model="ruleForm.validationType" class="full-width">
                <option value="text">无特殊校验</option>
                <option value="number">数字</option>
                <option value="phone">手机号</option>
                <option value="idcard">身份证</option>
                <option value="regex">自定义正则</option>
              </select>
            </div>
            <div class="form-group"><label>最小长度</label><input type="number" v-model="ruleForm.minLength" class="full-width" /></div>
            <div class="form-group"><label>最大长度</label><input type="number" v-model="ruleForm.maxLength" class="full-width" /></div>
            <div v-if="ruleForm.validationType === 'regex'" class="form-group"><label>正则表达式</label><input type="text" v-model="ruleForm.pattern" class="full-width" /></div>
          </div>

          <!-- 互斥规则 -->
          <div v-else-if="ruleForm.type === 'mutual_exclusion'" class="form-group">
            <label>互斥控件组 (勾选需要互斥的控件，至少选2个)</label>
            <div class="checkbox-group">
              <label v-for="c in controlsList" :key="c.id" class="checkbox-item">
                <input type="checkbox" :value="c.id" v-model="ruleForm.mutexTargets" />
                <span>{{ c.label || c.id }} ({{ c.id }})</span>
              </label>
            </div>
          </div>

          <!-- 组互斥规则 -->
          <div v-else-if="ruleForm.type === 'group_exclusion'">
            <div v-for="(group, idx) in ruleForm.groups" :key="idx" class="group-item">
              <div class="group-header">
                <strong>组 {{ idx + 1 }}</strong>
                <button type="button" class="icon-btn danger" title="删除该组" @click="removeRuleGroup(idx)"><Icon name="x" /></button>
              </div>
              <div class="group-checkboxes">
                <label v-for="c in controlsList" :key="c.id" class="checkbox-item">
                  <input type="checkbox" :value="c.id" v-model="ruleForm.groups[idx]" />
                  <span>{{ c.label || c.id }} ({{ c.id }})</span>
                </label>
              </div>
            </div>
            <button type="button" class="add-group-btn" @click="ruleForm.groups.push([])"><Icon name="plus" /> 添加组</button>
          </div>

          <!-- 触发规则 -->
          <div v-else-if="ruleForm.type === 'trigger'">
            <div class="form-group">
              <label>源控件</label>
              <select v-model="ruleForm.triggerSource" class="full-width">
                <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>条件</label>
              <select v-model="ruleForm.triggerCondition" class="full-width">
                <option value="checked">复选框勾选时</option>
                <option value="notEmpty">文本框内容非空时</option>
                <option value="valueEqual">值等于</option>
              </select>
              <div v-if="ruleForm.triggerCondition === 'valueEqual'" style="margin-top:8px">
                <label>比较值</label>
                <input type="text" v-model="ruleForm.triggerValue" class="full-width" />
              </div>
            </div>
            <div class="form-group">
              <label>动作</label>
              <select v-model="ruleForm.triggerAction" class="full-width">
                <option value="show">显示目标控件</option>
                <option value="hide">隐藏目标控件</option>
                <option value="enable">启用目标控件</option>
                <option value="disable">禁用目标控件</option>
                <option value="clear">清空目标控件值</option>
              </select>
            </div>
            <div class="form-group">
              <label>目标控件</label>
              <select v-model="ruleForm.triggerTarget" class="full-width">
                <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
              </select>
            </div>
          </div>

          <!-- 值同步规则 -->
          <div v-else-if="ruleForm.type === 'value_sync'">
            <div class="form-group">
              <label>源控件</label>
              <select v-model="ruleForm.syncSource" class="full-width">
                <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>目标控件</label>
              <select v-model="ruleForm.syncTarget" class="full-width">
                <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>方向</label>
              <select v-model="ruleForm.syncDirection" class="full-width">
                <option value="one_way">单向（源→目标）</option>
                <option value="two_way">双向（互相同步）</option>
              </select>
            </div>
            <div class="form-group">
              <label>变换表达式</label>
              <select v-model="ruleForm.syncTransform" class="full-width">
                <option value="">无变换</option>
                <option value="add(1)">加 1</option>
                <option value="add(0.01)">加 0.01</option>
                <option value="multiply(1.1)">乘以 1.1</option>
                <option value="multiply(0.9)">乘以 0.9</option>
                <option value="custom">自定义表达式</option>
              </select>
              <input
                v-if="ruleForm.syncTransform === 'custom'"
                type="text"
                v-model="ruleForm.syncTransformCustom"
                placeholder="例如: multiply(2) 或 add(5)"
                class="full-width"
                style="margin-top:8px"
              />
            </div>
          </div>

          <!-- 算术规则 -->
          <div v-else-if="ruleForm.type === 'arithmetic'">
            <div class="form-group">
              <label>源控件</label>
              <select v-model="ruleForm.arithSource" class="full-width">
                <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>运算</label>
              <select v-model="ruleForm.arithOperation" class="full-width">
                <option value="add">加</option>
                <option value="sub">减</option>
                <option value="mul">乘</option>
                <option value="div">除</option>
              </select>
            </div>
            <div class="form-group"><label>操作数</label><input type="number" step="any" v-model="ruleForm.arithOperand" class="full-width" /></div>
            <div class="form-group">
              <label>目标控件</label>
              <select v-model="ruleForm.arithTarget" class="full-width">
                <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
              </select>
            </div>
          </div>

          <!-- 自动填充规则 -->
          <div v-else-if="ruleForm.type === 'auto_fill'">
            <div class="form-group">
              <label>目标控件</label>
              <select v-model="ruleForm.fillTarget" class="full-width">
                <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>填充源</label>
              <select v-model="ruleForm.fillSource" class="full-width">
                <option value="system.date">当前日期</option>
                <option value="system.time">当前时间</option>
                <option value="system.datetime">当前日期时间</option>
                <option value="system.year">当前年份</option>
                <option value="system.month">当前月份</option>
                <option value="system.day">当前日期（日）</option>
              </select>
            </div>
            <div class="form-group">
              <label>格式</label>
              <select v-model="ruleForm.fillFormat" class="full-width">
                <option value="YYYY-MM-DD">YYYY-MM-DD (2025-01-01)</option>
                <option value="YYYY年MM月DD日">YYYY年MM月DD日 (2025年01月01日)</option>
                <option value="HH:mm:ss">HH:mm:ss (14:30:00)</option>
                <option value="YYYY-MM-DD HH:mm:ss">完整日期时间</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY (01/01/2025)</option>
              </select>
            </div>
          </div>
        </template>
        </div>

        <div class="form-actions">
          <button type="button" class="btn-secondary" @click="closeRuleModal">取消</button>
          <button type="submit" class="btn-primary">保存</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fabric } from 'fabric'
import { api } from '@/api'
import Icon from '@/components/Icon.vue'
import Toast from '@/components/Toast.vue'
import { useToast } from '@/composables/useToast'
import type { Rule as TemplateRule, Template } from '@/types'
import {
  applyControlsToCanvas,
  applyRulesToControls,
  addCheckboxControl,
  addTextControl,
  getControlsFromCanvas,
  getFontIdByDisplayName,
  loadBackgroundImage,
  setupCanvas,
  validateEditorText,
  type EditorControlObject,
} from '@/engine/editorCanvas'
import '../styles/admin_editor.css'

const route = useRoute()
const router = useRouter()
const rawId = route.query.id
const initialTemplateId =
  rawId && rawId !== 'null' ? parseInt(String(rawId), 10) : null
let currentTemplateId: number | null = initialTemplateId

interface RuleItem extends TemplateRule {
  targetCtrlType?: string
}
interface ControlListItem {
  id: string
  customType: 'textbox' | 'checkbox'
  label: string
  required: boolean
}

const canvasEl = ref<HTMLCanvasElement | null>(null)
const scrollContainer = ref<HTMLElement | null>(null)
let canvas: fabric.Canvas | null = null
let selectedObj: EditorControlObject | null = null

const builtinFonts = [{ id: 'Arial', name: '系统默认 (Arial)' }]
const fontList = ref<{ id: string; display_name: string }[]>([])
const templateName = ref('')
const zoomPercent = ref('100%')
const bgImageUrl = ref<string | null>(null)
const enableSnapping = ref(true)
const isSpacePressed = ref(false)
let originalWidth = 800
let originalHeight = 1100
let currentZoom = 1.0

let isPanning = false
let panStartX = 0
let panStartY = 0
let lastVpt: number[] = [1, 0, 0, 1, 0, 0]

const rules = ref<RuleItem[]>([])
const editingRuleId = ref<string | null>(null)
const controlsList = ref<ControlListItem[]>([])
const controlListVisible = ref(false)
const rulesPanelVisible = ref(false)
const ruleModalOpen = ref(false)
const ruleModalTitle = ref('添加规则')
const propsVisible = ref(false)
const showTextProps = ref(false)
const selectedFile = ref<File | null>(null)
const activeTool = ref<'edit' | 'pan'>('edit')
const panelPos = reactive({
  controlList: { left: 100, top: 100 },
  rules: { left: 100, top: 100 },
})

const propsState = reactive({
  id: '',
  label: '',
  fontSize: 22,
  fontFamilyId: 'Arial',
  previewText: '',
  checkSize: 35,
})

watch(activeTool, (tool) => {
  if (!canvas) return
  canvas.selection = tool === 'edit'
  canvas.defaultCursor = tool === 'edit' ? 'default' : 'grab'
  canvas.getObjects().forEach((obj) => {
    if ((obj as unknown as EditorControlObject).id === 'guide') return
    const selectable = tool === 'edit'
    obj.set({ selectable, evented: selectable })
  })
  canvas.discardActiveObject()
  canvas.renderAll()
})

const ruleForm = reactive({
  type: 'required',
  name: '',
  requiredTarget: '',
  defaultTarget: '',
  defaultCheckbox: 'true',
  defaultText: '',
  validationTarget: '',
  validationType: 'text',
  minLength: '',
  maxLength: '',
  pattern: '',
  mutexTargets: [] as string[],
  groups: [] as string[][],
  triggerSource: '',
  triggerCondition: 'checked',
  triggerValue: '',
  triggerAction: 'show',
  triggerTarget: '',
  syncSource: '',
  syncTarget: '',
  syncDirection: 'one_way',
  syncTransform: '',
  syncTransformCustom: '',
  arithSource: '',
  arithOperation: 'add',
  arithOperand: '0',
  arithTarget: '',
  fillTarget: '',
  fillSource: 'system.date',
  fillFormat: 'YYYY-MM-DD',
})

const { showToast } = useToast()

const allFontOptions = computed(() => [
  ...fontList.value.map(f => ({ value: f.id, text: f.display_name })),
  ...builtinFonts.map(f => ({ value: f.id, text: f.name })),
])

const textControls = computed(() => controlsList.value.filter(c => c.customType === 'textbox'))

const defaultTargetType = computed(() => {
  const c = controlsList.value.find(x => x.id === ruleForm.defaultTarget)
  return c ? c.customType : 'textbox'
})

watch(enableSnapping, v => {
  showToast(v ? '对齐吸附：开启' : '对齐吸附：关闭')
})

function getObjectById(id: string): fabric.Object | null {
  if (!canvas) return null
  return canvas.getObjects().find(o => (o as unknown as EditorControlObject).id === id) || null
}

function refreshControlList() {
  if (!canvas) return
  controlsList.value = canvas
    .getObjects()
    .filter(o => {
      const ctrl = o as unknown as EditorControlObject
      return ctrl.id && ctrl.customType && ctrl.id !== 'guide'
    })
    .map(o => {
      const ctrl = o as unknown as EditorControlObject
      return {
        id: ctrl.id as string,
        customType: ctrl.customType as 'textbox' | 'checkbox',
        label: ctrl.label || '未命名',
        required: !!ctrl.required,
      }
    })
}

function applyZoom(z: number) {
  if (!canvas) return
  currentZoom = Math.min(Math.max(z, 0.1), 3.0)
  canvas.setDimensions({
    width: originalWidth * currentZoom,
    height: originalHeight * currentZoom,
  })
  canvas.setZoom(currentZoom)
  zoomPercent.value = Math.round(currentZoom * 100) + '%'
  canvas.renderAll()
}

function fitToWidth() {
  if (!scrollContainer.value) return
  const available = scrollContainer.value.clientWidth - 200
  applyZoom(available / originalWidth)
}

function createCanvas(w: number, h: number) {
  if (canvas) canvas.dispose()
  const el = canvasEl.value
  if (!el) return
  canvas = setupCanvas(el, w, h, () => enableSnapping.value)
  bindCanvasEvents(canvas)
}

function loadBackground(url: string, w: number, h: number) {
  bgImageUrl.value = url
  originalWidth = w
  originalHeight = h
  createCanvas(w, h)
  loadBackgroundImage(canvas!, url).catch(err => {
    console.warn('背景图加载失败', err)
  })
  fitToWidth()
  if (scrollContainer.value) {
    scrollContainer.value.scrollLeft = 0
    scrollContainer.value.scrollTop = 0
  }
}

function zoomIn() {
  applyZoom(currentZoom * 1.2)
}

function zoomOut() {
  applyZoom(currentZoom / 1.2)
}

function onWheel(e: fabric.IEvent) {
  const evt = e.e as WheelEvent
  if (evt.ctrlKey) {
    applyZoom(currentZoom * Math.pow(0.999, evt.deltaY))
    evt.preventDefault()
    evt.stopPropagation()
  }
}

function onCanvasMouseDown(e: fabric.IEvent) {
  const evt = e.e as MouseEvent
  if (activeTool.value === 'pan' || evt.altKey || evt.button === 1 || isSpacePressed.value) {
    isPanning = true
    if (canvas) {
      canvas.defaultCursor = 'grabbing'
      canvas.selection = false
    }
    panStartX = evt.clientX
    panStartY = evt.clientY
    lastVpt = canvas?.viewportTransform?.slice() || [1, 0, 0, 1, 0, 0]
  }
}

function onWindowMouseMove(evt: MouseEvent) {
  if (!isPanning || !canvas) return
  const dx = evt.clientX - panStartX
  const dy = evt.clientY - panStartY
  canvas.viewportTransform = [
    lastVpt[0], lastVpt[1], lastVpt[2], lastVpt[3],
    lastVpt[4] + dx, lastVpt[5] + dy
  ]
  canvas.requestRenderAll()
}

function onWindowMouseUp() {
  isPanning = false
  if (canvas) {
    canvas.defaultCursor = activeTool.value === 'pan' ? 'grab' : 'default'
    canvas.selection = activeTool.value === 'edit'
  }
}

function onDblClick(e: fabric.IEvent) {
  const obj = e.target as unknown as EditorControlObject
  if (obj && obj.customType === 'checkbox') {
    obj._checked = !obj._checked
    if (obj.checkMark) obj.checkMark.set('visible', obj._checked)
    showToast(`复选框 ${obj.id} 已${obj._checked ? '选中' : '取消选中'}`)
    canvas?.renderAll()
  }
}

function onTextChanged(e: fabric.IEvent) {
  const obj = e.target as unknown as EditorControlObject
  if (obj && obj.customType === 'textbox') {
    obj.previewText = obj.text || ''
    if (selectedObj === obj && propsVisible.value) propsState.previewText = obj.previewText
    const msg = validateEditorText(obj)
    if (msg) showToast(msg)
    canvas?.renderAll()
  }
}

function onKeyDown(e: KeyboardEvent) {
  if (e.code === 'Space') isSpacePressed.value = true
  if (e.key === 'Escape' && ruleModalOpen.value) {
    closeRuleModal()
    return
  }
  if (!canvas) return
  const activeObj = canvas.getActiveObject()
  const isEditing = (canvas as unknown as { isEditing?: boolean }).isEditing
  if (!activeObj || isEditing) return
  const step = e.shiftKey ? 10 : 1
  switch (e.key) {
    case 'ArrowLeft':
      activeObj.set('left', (activeObj.left || 0) - step)
      break
    case 'ArrowRight':
      activeObj.set('left', (activeObj.left || 0) + step)
      break
    case 'ArrowUp':
      activeObj.set('top', (activeObj.top || 0) - step)
      break
    case 'ArrowDown':
      activeObj.set('top', (activeObj.top || 0) + step)
      break
    case 'Delete':
      if (!isEditing) deleteSelected()
      return
    default:
      return
  }
  activeObj.setCoords()
  canvas.renderAll()
  e.preventDefault()
}

function onKeyUp(e: KeyboardEvent) {
  if (e.code === 'Space') isSpacePressed.value = false
}

function bindCanvasEvents(cv: fabric.Canvas) {
  cv.on('mouse:wheel', onWheel)
  cv.on('mouse:down', onCanvasMouseDown)
  cv.on('mouse:dblclick', onDblClick)
  cv.on('text:changed', onTextChanged)
  cv.on('selection:created', (e: fabric.IEvent) => {
    if (e.selected && e.selected[0]) showProps(e.selected[0])
  })
  cv.on('selection:updated', (e: fabric.IEvent) => {
    if (e.selected && e.selected[0]) showProps(e.selected[0])
  })
  cv.on('selection:cleared', hideProps)
  cv.on('object:added', refreshControlList)
  cv.on('object:removed', refreshControlList)
  cv.on('object:modified', refreshControlList)
}

function showProps(obj: fabric.Object) {
  const ctrl = obj as unknown as EditorControlObject
  propsVisible.value = true
  selectedObj = ctrl
  propsState.id = ctrl.id || ''
  propsState.label = ctrl.label || ''
  const isText = ctrl.customType === 'textbox'
  showTextProps.value = isText
  if (isText) {
    propsState.fontSize = ctrl.fontSize || 22
    propsState.fontFamilyId = getFontIdByDisplayName(ctrl.fontFamily || 'Arial', fontList.value, builtinFonts)
    propsState.previewText = ctrl.previewText || ctrl.text || ''
  } else {
    const group = ctrl as unknown as fabric.Group
    let actualSize = ctrl.width || 0
    if (ctrl.customType === 'checkbox' && group._objects && group._objects[0]) {
      actualSize = group._objects[0].width || 0
    }
    propsState.checkSize = Math.round(actualSize)
  }
}

function hideProps() {
  propsVisible.value = false
  selectedObj = null
}

watch(propsState, () => {
  const obj = selectedObj
  if (!obj || !canvas) return
  obj.id = propsState.id
  obj.label = propsState.label
  if (obj.customType === 'textbox') {
    const fontSize = parseInt(String(propsState.fontSize), 10)
    if (!isNaN(fontSize)) obj.set('fontSize', fontSize)
    const opt = allFontOptions.value.find(o => o.value === propsState.fontFamilyId)
    const displayName = opt ? opt.text : 'Arial'
    obj.set('fontFamily', displayName)
    obj.fontFamilyId = propsState.fontFamilyId
  } else {
    const sz = parseInt(String(propsState.checkSize), 10)
    if (!isNaN(sz)) {
      const group = obj as unknown as fabric.Group
      const rect = group._objects?.[0]
      if (rect) {
        rect.set({ width: sz, height: sz, scaleX: 1, scaleY: 1 })
      }
      obj.set({ width: sz, height: sz, scaleX: 1, scaleY: 1 })
      obj.setCoords()
      if (obj.checkMark) obj.checkMark.set('fontSize', sz * 0.8)
    }
  }
  canvas.renderAll()
  refreshControlList()
})

watch(
  () => propsState.previewText,
  val => {
    const obj = selectedObj
    if (!obj || !canvas || obj.customType !== 'textbox') return
    if (obj.previewText === val) return
    obj.previewText = val
    obj.set('text', val)
    canvas.renderAll()
  },
)

function deleteSelected() {
  if (!canvas) return
  const active = canvas.getActiveObject()
  if (active) {
    canvas.remove(active)
    hideProps()
  }
}

function addControl(type: 'textbox' | 'checkbox') {
  if (!bgImageUrl.value) {
    showToast('请先上传底图文件', 'error')
    return
  }
  if (!canvas) return
  let obj: EditorControlObject
  if (type === 'textbox') {
    obj = addTextControl(canvas, fontList.value, builtinFonts)
  } else {
    obj = addCheckboxControl(canvas)
  }
  canvas.setActiveObject(obj)
  canvas.renderAll()
  applyRulesToControls(canvas, rules.value)
  refreshControlList()
}

function selectControlFromList(id: string) {
  const obj = getObjectById(id)
  if (obj && canvas) {
    canvas.setActiveObject(obj)
    canvas.renderAll()
    showProps(obj)
  }
}

function deleteControlFromList(id: string) {
  const obj = getObjectById(id)
  if (!obj || !canvas) return
  if (confirm(`确定删除控件"${(obj as unknown as EditorControlObject).label || id}"吗？`)) {
    canvas.remove(obj)
    if (canvas.getActiveObject() === obj) hideProps()
    refreshControlList()
  }
}

function toggleControlList() {
  controlListVisible.value = !controlListVisible.value
  if (controlListVisible.value) refreshControlList()
}

function toggleRulesPanel() {
  rulesPanelVisible.value = !rulesPanelVisible.value
}

function startPanelDrag(e: MouseEvent, key: 'controlList' | 'rules') {
  if (e.button !== 0) return
  const target = e.target as HTMLElement
  if (target.closest('.panel-close')) return
  e.preventDefault()
  const el = (e.currentTarget as HTMLElement).closest('.draggable-panel') as HTMLElement
  if (!el) return
  const startX = e.clientX
  const startY = e.clientY
  const rect = el.getBoundingClientRect()
  const initialLeft = rect.left
  const initialTop = rect.top
  function onMove(ev: MouseEvent) {
    let newLeft = initialLeft + (ev.clientX - startX)
    let newTop = initialTop + (ev.clientY - startY)
    const maxX = window.innerWidth - el.offsetWidth
    const maxY = window.innerHeight - el.offsetHeight
    newLeft = Math.min(Math.max(newLeft, 0), maxX)
    newTop = Math.min(Math.max(newTop, 0), maxY)
    panelPos[key].left = newLeft
    panelPos[key].top = newTop
  }
  function onUp() {
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

function getRuleDescription(rule: RuleItem): string {
  switch (rule.type) {
    case 'required':
      return `控件 ${rule.target} 设为必填`
    case 'default_value':
      return `控件 ${rule.target} 默认值: ${rule.defaultValue}`
    case 'validation':
      return `控件 ${rule.target} 校验: ${rule.validationType} ${rule.minLength ? `最小${rule.minLength}` : ''} ${rule.maxLength ? `最大${rule.maxLength}` : ''}`
    case 'mutual_exclusion':
      return `互斥控件: ${(rule.targets || []).join(', ')}`
    case 'group_exclusion':
      return `组互斥: ${(rule.groups || []).map(g => `[${(g || []).join(',')}]`).join(' vs ')}`
    case 'trigger': {
      const condText =
        rule.condition === 'checked'
          ? '勾选时'
          : rule.condition === 'notEmpty'
            ? '内容非空时'
            : `值等于 ${rule.value}`
      return `当 ${rule.source} ${condText} → ${rule.action} ${rule.target}`
    }
    case 'value_sync':
      return `${rule.source} → ${rule.target} (${rule.direction}) ${rule.transform ? `变换: ${rule.transform}` : ''}`
    case 'arithmetic':
      return `${rule.source} ${rule.operation} ${rule.operand} → ${rule.target}`
    case 'auto_fill':
      return `${rule.target} 自动填充 ${rule.source} (格式: ${rule.format || '默认'})`
    default:
      return rule.type
  }
}

function resetRuleForm() {
  ruleForm.requiredTarget = ''
  ruleForm.defaultTarget = ''
  ruleForm.defaultCheckbox = 'true'
  ruleForm.defaultText = ''
  ruleForm.validationTarget = ''
  ruleForm.validationType = 'text'
  ruleForm.minLength = ''
  ruleForm.maxLength = ''
  ruleForm.pattern = ''
  ruleForm.mutexTargets = []
  ruleForm.groups = [[]]
  ruleForm.triggerSource = ''
  ruleForm.triggerCondition = 'checked'
  ruleForm.triggerValue = ''
  ruleForm.triggerAction = 'show'
  ruleForm.triggerTarget = ''
  ruleForm.syncSource = ''
  ruleForm.syncTarget = ''
  ruleForm.syncDirection = 'one_way'
  ruleForm.syncTransform = ''
  ruleForm.syncTransformCustom = ''
  ruleForm.arithSource = ''
  ruleForm.arithOperation = 'add'
  ruleForm.arithOperand = '0'
  ruleForm.arithTarget = ''
  ruleForm.fillTarget = ''
  ruleForm.fillSource = 'system.date'
  ruleForm.fillFormat = 'YYYY-MM-DD'
}

function fillRuleForm(rule: RuleItem) {
  resetRuleForm()
  ruleForm.type = rule.type
  ruleForm.name = rule.name || ''
  switch (rule.type) {
    case 'required':
      ruleForm.requiredTarget = rule.target || ''
      break
    case 'default_value':
      ruleForm.defaultTarget = rule.target || ''
      if (rule.targetCtrlType === 'checkbox') {
        ruleForm.defaultCheckbox = String(rule.defaultValue === true)
      } else {
        ruleForm.defaultText = String(rule.defaultValue ?? '')
      }
      break
    case 'validation':
      ruleForm.validationTarget = rule.target || ''
      ruleForm.validationType = rule.validationType || 'text'
      ruleForm.minLength = rule.minLength != null ? String(rule.minLength) : ''
      ruleForm.maxLength = rule.maxLength != null ? String(rule.maxLength) : ''
      ruleForm.pattern = rule.pattern || ''
      break
    case 'mutual_exclusion':
      ruleForm.mutexTargets = [...(rule.targets || [])]
      break
    case 'group_exclusion':
      ruleForm.groups = (rule.groups || []).map(g => [...g])
      break
    case 'trigger':
      ruleForm.triggerSource = rule.source || ''
      ruleForm.triggerCondition = rule.condition || 'checked'
      ruleForm.triggerValue = String(rule.value ?? '')
      ruleForm.triggerAction = rule.action || 'show'
      ruleForm.triggerTarget = rule.target || ''
      break
    case 'value_sync':
      ruleForm.syncSource = rule.source || ''
      ruleForm.syncTarget = rule.target || ''
      ruleForm.syncDirection = rule.direction || 'one_way'
      {
        const t = rule.transform || ''
        if (['add(1)', 'add(0.01)', 'multiply(1.1)', 'multiply(0.9)'].includes(t)) {
          ruleForm.syncTransform = t
        } else if (t) {
          ruleForm.syncTransform = 'custom'
          ruleForm.syncTransformCustom = t
        } else {
          ruleForm.syncTransform = ''
        }
      }
      break
    case 'arithmetic':
      ruleForm.arithSource = rule.source || ''
      ruleForm.arithOperation = rule.operation || 'add'
      ruleForm.arithOperand = rule.operand != null ? String(rule.operand) : '0'
      ruleForm.arithTarget = rule.target || ''
      break
    case 'auto_fill':
      ruleForm.fillTarget = rule.target || ''
      ruleForm.fillSource = rule.source || 'system.date'
      ruleForm.fillFormat = rule.format || 'YYYY-MM-DD'
      break
  }
}

function openRuleModal(ruleId: string | null = null) {
  refreshControlList()
  editingRuleId.value = ruleId
  const rule = ruleId ? rules.value.find(r => r.id === ruleId) : null
  if (rule) {
    ruleModalTitle.value = '编辑规则'
    fillRuleForm(rule)
  } else {
    ruleModalTitle.value = '添加规则'
    resetRuleForm()
    ruleForm.type = 'required'
  }
  prefillRuleTarget()
  ruleModalOpen.value = true
}

function closeRuleModal() {
  ruleModalOpen.value = false
  editingRuleId.value = null
}

function removeRuleGroup(idx: number) {
  ruleForm.groups.splice(idx, 1)
}

function prefillRuleTarget() {
  const first = controlsList.value[0]
  const firstText = textControls.value[0]
  switch (ruleForm.type) {
    case 'required':
      if (!ruleForm.requiredTarget) ruleForm.requiredTarget = first?.id || ''
      break
    case 'default_value':
      if (!ruleForm.defaultTarget) ruleForm.defaultTarget = first?.id || ''
      break
    case 'validation':
      if (!ruleForm.validationTarget) ruleForm.validationTarget = firstText?.id || ''
      break
    case 'trigger':
      if (!ruleForm.triggerSource) ruleForm.triggerSource = first?.id || ''
      if (!ruleForm.triggerTarget) ruleForm.triggerTarget = first?.id || ''
      break
    case 'value_sync':
      if (!ruleForm.syncSource) ruleForm.syncSource = first?.id || ''
      if (!ruleForm.syncTarget) ruleForm.syncTarget = first?.id || ''
      break
    case 'arithmetic':
      if (!ruleForm.arithSource) ruleForm.arithSource = first?.id || ''
      if (!ruleForm.arithTarget) ruleForm.arithTarget = first?.id || ''
      break
    case 'auto_fill':
      if (!ruleForm.fillTarget) ruleForm.fillTarget = first?.id || ''
      break
  }
}

function onRuleTypeChange() {
  resetRuleForm()
  prefillRuleTarget()
}

function saveRule() {
  if (!canvas) return
  const newRule: RuleItem = {
    id:
      editingRuleId.value ||
      'rule_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
    type: ruleForm.type,
    name: ruleForm.name || undefined,
  }

  switch (ruleForm.type) {
    case 'required': {
      const target = ruleForm.requiredTarget
      if (!target) {
        showToast('请选择目标控件')
        return
      }
      newRule.target = target
      break
    }
    case 'default_value': {
      const defaultTarget = ruleForm.defaultTarget
      const targetCtrl = controlsList.value.find(c => c.id === defaultTarget)
      let defaultValue: unknown
      if (targetCtrl && targetCtrl.customType === 'checkbox') {
        defaultValue = ruleForm.defaultCheckbox === 'true'
      } else {
        defaultValue = ruleForm.defaultText
      }
      newRule.target = defaultTarget
      newRule.defaultValue = defaultValue
      newRule.targetCtrlType = targetCtrl?.customType
      break
    }
    case 'validation': {
      const valTarget = ruleForm.validationTarget
      const validationType = ruleForm.validationType
      if (!valTarget) {
        showToast('请选择目标控件')
        return
      }
      newRule.target = valTarget
      newRule.validationType = validationType
      if (ruleForm.minLength) newRule.minLength = parseInt(ruleForm.minLength, 10)
      if (ruleForm.maxLength) newRule.maxLength = parseInt(ruleForm.maxLength, 10)
      if (validationType === 'regex' && ruleForm.pattern) newRule.pattern = ruleForm.pattern
      break
    }
    case 'mutual_exclusion': {
      if (ruleForm.mutexTargets.length < 2) {
        showToast('请至少选择2个控件')
        return
      }
      newRule.targets = [...ruleForm.mutexTargets]
      break
    }
    case 'group_exclusion': {
      const groups = ruleForm.groups
      if (groups.length < 2) {
        showToast('至少需要2个组')
        return
      }
      const validGroups = groups.filter(g => g.length > 0)
      if (validGroups.length < 2) {
        showToast('每个组至少包含一个控件')
        return
      }
      newRule.groups = validGroups
      break
    }
    case 'trigger': {
      const source = ruleForm.triggerSource
      const triggerTarget = ruleForm.triggerTarget
      if (!source || !triggerTarget) {
        showToast('请选择源控件和目标控件')
        return
      }
      newRule.source = source
      newRule.condition = ruleForm.triggerCondition
      newRule.action = ruleForm.triggerAction
      newRule.target = triggerTarget
      if (ruleForm.triggerCondition === 'valueEqual') {
        if (ruleForm.triggerValue === '') {
          showToast('请输入比较值')
          return
        }
        newRule.value = ruleForm.triggerValue
      }
      break
    }
    case 'value_sync': {
      const syncSource = ruleForm.syncSource
      const syncTarget = ruleForm.syncTarget
      if (!syncSource || !syncTarget) {
        showToast('请选择源和目标控件')
        return
      }
      newRule.source = syncSource
      newRule.target = syncTarget
      newRule.direction = ruleForm.syncDirection
      let transform = ruleForm.syncTransform
      if (transform === 'custom') transform = ruleForm.syncTransformCustom
      if (transform) newRule.transform = transform
      break
    }
    case 'arithmetic': {
      const operand = parseFloat(ruleForm.arithOperand)
      if (isNaN(operand)) {
        showToast('操作数必须是数字')
        return
      }
      newRule.source = ruleForm.arithSource
      newRule.operation = ruleForm.arithOperation
      newRule.operand = operand
      newRule.target = ruleForm.arithTarget
      break
    }
    case 'auto_fill': {
      newRule.target = ruleForm.fillTarget
      newRule.source = ruleForm.fillSource
      if (ruleForm.fillFormat) newRule.format = ruleForm.fillFormat
      break
    }
  }

  if (editingRuleId.value) {
    const index = rules.value.findIndex(r => r.id === editingRuleId.value)
    if (index !== -1) rules.value[index] = newRule
  } else {
    rules.value.push(newRule)
  }
  refreshRulesAndApply()
  closeRuleModal()
  showToast('规则已保存并应用', 'success')
}

function deleteRule(ruleId: string) {
  if (!confirm('确定删除此规则吗？')) return
  rules.value = rules.value.filter(r => r.id !== ruleId)
  refreshRulesAndApply()
  showToast('规则已删除', 'success')
}

function refreshRulesAndApply() {
  if (canvas) applyRulesToControls(canvas, rules.value)
  refreshControlList()
}

function migrateLegacyRules(controls: any[]): RuleItem[] {
  const newRules: RuleItem[] = []
  controls.forEach((ctrl: any) => {
    if (ctrl.required) {
      newRules.push({ id: `rule_req_${ctrl.id}`, type: 'required', target: ctrl.id, name: `${ctrl.label}必填` })
    }
    if (ctrl.type === 'checkbox' && ctrl.defaultChecked) {
      newRules.push({ id: `rule_def_${ctrl.id}`, type: 'default_value', target: ctrl.id, defaultValue: true, targetCtrlType: 'checkbox' })
    }
    if (
      ctrl.type === 'textbox' &&
      ctrl.validation &&
      (ctrl.validation.minLength || ctrl.validation.maxLength || ctrl.validation.pattern)
    ) {
      newRules.push({
        id: `rule_val_${ctrl.id}`,
        type: 'validation',
        target: ctrl.id,
        minLength: ctrl.validation.minLength,
        maxLength: ctrl.validation.maxLength,
        pattern: ctrl.validation.pattern,
        validationType: ctrl.validation.type || 'text',
      })
    }
  })
  return newRules
}

async function loadFonts() {
  try {
    const fonts = await api.listFonts()
    fontList.value = fonts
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
      }
      await document.fonts.load(`1em '${f.display_name}'`)
    }
  } catch (err) {
    console.warn('加载字体失败', err)
  }
}

function triggerFileInput() {
  const input = document.getElementById('fileInput') as HTMLInputElement | null
  input?.click()
}

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  selectedFile.value = input.files?.[0] || null
}

async function uploadDocument(file: File): Promise<boolean> {
  if (!currentTemplateId) {
    try {
      const created = await api.createTemplate('未命名模板')
      currentTemplateId = created.id
      router.replace({ query: { id: String(created.id) } })
      templateName.value = '未命名模板'
    } catch (err) {
      showToast('创建模板失败，无法上传: ' + (err as Error).message, 'error')
      return false
    }
  }
  showToast('系统处理中...')
  try {
    const d = await api.uploadTemplateFile(currentTemplateId, file)
    if (d.bg_image_url) {
      const [w, h] = await readImageDimensions(d.bg_image_url)
      loadBackground(d.bg_image_url, w || 800, h || 1100)
      showToast('资源已挂载')
      return true
    } else {
      showToast('上传失败：未知错误', 'error')
      return false
    }
  } catch (err) {
    showToast('上传请求失败: ' + (err as Error).message, 'error')
    return false
  }
}

function readImageDimensions(url: string): Promise<[number, number]> {
  return new Promise(resolve => {
    const img = new Image()
    img.onload = () => resolve([img.naturalWidth, img.naturalHeight])
    img.onerror = () => resolve([0, 0])
    img.src = url
  })
}

async function onUpload() {
  const file = selectedFile.value
  if (!file) return
  await uploadDocument(file)
}

async function saveTemplate() {
  const name = templateName.value
  if (!name || !bgImageUrl.value) {
    showToast('请填写协议名称并上传底图', 'error')
    return
  }
  if (!canvas) return
  const payload: Partial<Template> = {
    name,
    bg_image_url: bgImageUrl.value,
    width: originalWidth,
    height: originalHeight,
    controls: getControlsFromCanvas(canvas),
    rules: rules.value,
  }
  try {
    if (currentTemplateId) {
      await api.updateTemplate(currentTemplateId, payload)
    } else {
      const created = await api.createTemplate(name)
      currentTemplateId = created.id
      await api.updateTemplate(created.id, payload)
      router.replace({ query: { id: String(created.id) } })
    }
    showToast('配置已持久化', 'success')
    setTimeout(() => router.push('/'), 800)
  } catch (err) {
    showToast('保存失败: ' + (err as Error).message, 'error')
  }
}

async function exportTemplate() {
  if (!currentTemplateId) {
    showToast('请先保存模板再导出', 'error')
    return
  }
  try {
    const { blob, filename } = await api.exportTemplate(currentTemplateId)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.download = filename
    a.href = url
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    showToast('导出成功', 'success')
  } catch (err) {
    showToast('导出失败: ' + (err as Error).message, 'error')
  }
}

async function init() {
  await loadFonts()
  if (currentTemplateId) {
    try {
      const data = await api.getTemplate(currentTemplateId)
      templateName.value = data.name || '未命名模板'
      loadBackground(data.bg_image_url, data.width || 800, data.height || 1100)
      setTimeout(() => {
        if (!canvas) return
        applyControlsToCanvas(canvas, data.controls)
        rules.value = data.rules || migrateLegacyRules(data.controls)
        applyRulesToControls(canvas, rules.value)
        canvas.renderAll()
        refreshControlList()
      }, 800)
    } catch (e) {
      console.error('加载模板失败', e)
      createCanvas(800, 1100)
    }
  } else {
    createCanvas(800, 1100)
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('mousemove', onWindowMouseMove)
  window.addEventListener('mouseup', onWindowMouseUp)
  init()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  window.removeEventListener('mousemove', onWindowMouseMove)
  window.removeEventListener('mouseup', onWindowMouseUp)
  if (canvas) {
    canvas.dispose()
    canvas = null
  }
})
</script>