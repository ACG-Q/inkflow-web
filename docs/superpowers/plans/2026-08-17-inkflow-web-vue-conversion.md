# inkflow-web Vue 化实现计划

> 面向 AI 代理：使用 superpowers:subagent-driven-development（推荐）或 executing-plans 逐任务实现。步骤用 `- [ ]` 追踪。

**目标：** 将 `contract-signature-system`（Flask）前端分三阶段转换为 Vue3+TS 应用 `inkflow-web`，业务逻辑完全一致，最终对接 inkflow-go 后端（:8080）。

**三阶段流程（用户指定）：** ①照搬代码 → ②一步步改 Vue 版本（业务逻辑不变）→ ③最后改 API。

**技术栈：** Vue 3 `<script setup>` + TS + Vite + vue-router 4（history）；Fabric.js 5.3.0（npm 替代 CDN）；vitest（规则引擎单测）；无 UI 库，保留原版 plain CSS。

**路径：** 源 `C:\Users\LiuJi\Desktop\test4\contract-signature-system`；目标 `C:\Users\LiuJi\Desktop\test4\inkflow-web`

## 文件结构

```
inkflow-web/
├─ index.html
├─ package.json
├─ vite.config.ts              # @别名；proxy 阶段1-2→:5000，阶段3→:8080；vitest 配置
├─ tsconfig.json / tsconfig.app.json / tsconfig.node.json
├─ tests/
│  └─ ruleEngine.spec.ts
└─ src/
   ├─ main.ts                  # createApp + router + global.css
   ├─ App.vue                  # <router-view/>
   ├─ env.d.ts
   ├─ types/index.ts           # Template/Control/Rule/Record/Font/Stats
   ├─ utils/escapeHtml.ts
   ├─ api/index.ts             # ★阶段3 唯一大改文件（Flask 形状→inkflow-go 形状）
   ├─ composables/useToast.ts
   ├─ engine/
   │  ├─ ruleEngine.ts         # 9 类规则引擎（照搬 sign_front.js）
   │  ├─ canvasRenderer.ts     # 手写笔迹/复选框/纸张纹理 + 文本图层 dataURL
   │  └─ editorCanvas.ts       # Fabric.js 编辑器核心（照搬 admin_editor.js）
   ├─ styles/                  # 7 个原 CSS 原样复制
   ├─ router/index.ts          # 6 路由；阶段3 增加 /admin/login + 鉴权守卫
   └─ views/
      ├─ Home.vue / SignFront.vue / AdminDashboard.vue
      ├─ AdminFonts.vue / AdminRecords.vue / AdminEditor.vue
      ├─ AdminLogin.vue        # 阶段3 新增
      └─ AdminSettings.vue     # 阶段3 新增（手写设置）
```

**关键约定：**
- Fabric 用 `import * as fabric from 'fabric'`（等价原版全局 `fabric`）。
- 页面 CSS 通过组件内 `import '../styles/xxx.css'` 引入（配合路由懒加载，等同原版按页加载）。
- 模板保留原版 HTML 结构；`escapeHtml` 收敛到 `src/utils/escapeHtml.ts`（Vue 插值已自动转义）。
- Fabric 对象动态属性定义 `EditorControlObject extends fabric.Object` 接口，禁止 `any`。
- 阶段1-2 Vite proxy 指向 `http://localhost:5000`（Flask），`/api` 与 `/static` 均代理。

## 任务 1：项目脚手架

- [ ] **步骤 1** 创建 `package.json` 并 `npm install`：

```json
{
  "name": "inkflow-web",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run"
  },
  "dependencies": {
    "fabric": "^5.3.0",
    "vue": "^3.5.13",
    "vue-router": "^4.5.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.2.1",
    "@vue/tsconfig": "^0.7.0",
    "typescript": "~5.7.2",
    "vite": "^6.0.7",
    "vitest": "^2.1.8",
    "vue-tsc": "^2.2.0"
  }
}
```

在 `inkflow-web` 运行 `npm install`。若某版本不存在，用 `npm install -D <pkg>@latest` 解析。

- [ ] **步骤 2** 创建 `vite.config.ts`：

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': resolve(__dirname, 'src') },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
      '/static': 'http://localhost:5000',
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.spec.ts'],
  },
})
```

（阶段3 把 `5000` 改为 `8080`。）

- [ ] **步骤 3** 创建 `tsconfig.json`（references 指向 app/node）、`tsconfig.app.json`（extends `@vue/tsconfig/tsconfig.dom.json`，include `env.d.ts, src/**/*, src/**/*.vue, tests/**/*.ts`，`strict: true`，paths `@/*`→`./src/*`）、`tsconfig.node.json`（include `vite.config.*`，module ESNext，types `["node"]`）。

- [ ] **步骤 4** 创建 `index.html`（`<div id="app"></div>` + `<script type="module" src="/src/main.ts">`），标题「inkflow - 协议签署系统」。

- [ ] **步骤 5** 创建 `src/main.ts`、`src/App.vue`、`src/env.d.ts`：

```ts
// main.ts
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './styles/global.css'

createApp(App).use(router).mount('#app')
```

```vue
<!-- App.vue -->
<template>
  <router-view />
</template>
```

```ts
// env.d.ts
/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}
```

- [ ] **步骤 6** 复制 CSS：`Copy-Item "contract-signature-system\static\css\*.css" "inkflow-web\src\styles\"`，用 diff 抽查一致。

- [ ] **步骤 7** 创建 `src/router/index.ts`（6 条路由，均懒加载 views），并建 6 个空占位视图保证 build 通过：

```ts
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/Home.vue') },
    { path: '/sign', name: 'sign', component: () => import('@/views/SignFront.vue') },
    { path: '/admin', name: 'dashboard', component: () => import('@/views/AdminDashboard.vue') },
    { path: '/admin/editor', name: 'editor', component: () => import('@/views/AdminEditor.vue') },
    { path: '/admin/fonts', name: 'fonts', component: () => import('@/views/AdminFonts.vue') },
    { path: '/admin/records', name: 'records', component: () => import('@/views/AdminRecords.vue') },
  ],
})

export default router
```

- [ ] **步骤 8** 验证：`npm run build` 成功，生成 `dist/`。
- [ ] **步骤 9** Commit：`git init; git add -A; git commit -m "chore: scaffold inkflow-web Vue3+TS+Vite project"`

## 任务 2：共享类型、工具与 API 层（原 Flask 形状）

- [ ] **步骤 1** `src/types/index.ts`（阶段1-2 与原 Flask 字段一致，阶段3 追加 inkflow-go 类型）：

```ts
export type ControlType = 'textbox' | 'checkbox'

export interface Control {
  id: string
  label: string
  type: ControlType
  x: number
  y: number
  width: number
  height: number
  fontSize?: number
  fontFamily?: string
  defaultText?: string
}

export interface Rule {
  id: string
  type: string
  name?: string
  target?: string
  targets?: string[]
  groups?: string[][]
  source?: string
  condition?: string
  value?: any
  action?: string
  direction?: string
  transform?: string
  operation?: string
  operand?: number
  format?: string
  defaultValue?: any
  validationType?: string
  minLength?: number
  maxLength?: number
  pattern?: string
}

export interface Template {
  id: number
  name: string
  bg_image_url: string
  width: number
  height: number
  controls: Control[]
  rules: Rule[]
}

export interface SigningRecord {
  id: number
  template_id: number
  template_name: string
  fields: Record<string, any>
  image_url: string
  ip: string
  created_at: string
}

export interface FontItem {
  id: string
  display_name: string
  file: string
  created_at?: string
}

export interface AdminStats {
  template_count: number
  record_count: number
  fonts_count: number
}
```

- [ ] **步骤 2** `src/utils/escapeHtml.ts`（`str.replace(/[&<>]/g, m => ...)`）。
- [ ] **步骤 3** `src/composables/useToast.ts`（`toastMessage`/`toastVisible`/`showToast`，延时 3s 隐藏）。
- [ ] **步骤 4** `src/api/index.ts`：集中封装原 Flask 形状 API（照搬各 JS 的 fetch 调用与返回类型）：

```ts
import type { AdminStats, FontItem, Rule, SigningRecord, Template } from '@/types'

const BASE = '/api'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, options)
  if (!res.ok) {
    let msg = `请求失败: ${res.status}`
    try {
      const body = await res.json()
      msg = body.error || body.errors?.join?.('\n') || msg
    } catch { /* ignore */ }
    throw new Error(msg)
  }
  return res.json()
}

const jsonHeaders = { 'Content-Type': 'application/json' }

export const api = {
  listTemplates: () => request<Template[]>('/templates'),
  createTemplate: (name: string) => request<{ id: number }>('/templates', {
    method: 'POST', headers: jsonHeaders, body: JSON.stringify({ name }),
  }),
  getTemplate: (id: number | string) => request<Template>(`/templates/${id}`),
  updateTemplate: (id: number | string, data: Partial<Template>) =>
    request<{ id: number; status: string }>(`/templates/${id}`, {
      method: 'PUT', headers: jsonHeaders, body: JSON.stringify(data),
    }),
  deleteTemplate: (id: number | string) =>
    request<{ success: boolean }>(`/templates/${id}`, { method: 'DELETE' }),
  uploadTemplateFile: (id: number | string, file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<{ bg_image_url: string; width: number; height: number; all_pages?: string[] }>(
      `/templates/${id}/upload`, { method: 'POST', body: fd },
    )
  },
  exportTemplateUrl: (id: number | string) => `${BASE}/templates/${id}/export`,
  importTemplate: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<{ id: number; name: string }>('/templates/import', { method: 'POST', body: fd })
  },
  signTemplate: (id: number | string, data: { fields: Record<string, any>; text_layer_data_url: string }) =>
    request<{ image_url: string }>(`/templates/${id}/sign`, {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify(data),
    }),
  listRecords: () => request<SigningRecord[]>('/records'),
  deleteRecord: (id: number | string) =>
    request<{ success: boolean }>(`/records/${id}`, { method: 'DELETE' }),
  listFonts: () => request<FontItem[]>('/fonts'),
  uploadFont: (file: File, displayName: string) => {
    const fd = new FormData()
    fd.append('font', file)
    if (displayName) fd.append('display_name', displayName)
    return request<{ success: boolean; id?: string; display_name?: string }>('/fonts', {
      method: 'POST', body: fd,
    })
  },
  updateFont: (id: string, displayName: string) =>
    request<{ success: boolean }>(`/fonts/${encodeURIComponent(id)}`, {
      method: 'PUT', headers: jsonHeaders, body: JSON.stringify({ display_name: displayName }),
    }),
  deleteFont: (id: string) =>
    request<{ success: boolean }>(`/fonts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getStats: () => request<AdminStats>('/admin/stats'),
}
```

- [ ] **步骤 5** 验证：`npm run build` 通过；`npm run test` 0 用例通过。
- [ ] **步骤 6** Commit：`feat: shared types, utils, toast and api layer (Flask shape)`
## 任务 3：Home.vue

- [ ] **步骤 1** 模板照搬 `index.html`，Vue 化：

```vue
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
      <div v-else-if="!templates.length" class="empty-state">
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
```

- [ ] **步骤 2** 脚本（逻辑来自 `index.js`，含删除确认与卡片淡出后刷新）：

```ts
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import type { Template } from '@/types'
import { escapeHtml } from '@/utils/escapeHtml'
import { useToast } from '@/composables/useToast'
import '../styles/index.css'

const templates = ref<Template[]>([])
const loading = ref(true)
const loadError = ref(false)
const { toastMessage, toastVisible, showToast } = useToast()
const toastBg = ref('rgba(30, 41, 59, 0.95)')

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
      showToast('删除失败: ' + ((result as { error?: string }).error || '未知错误'))
    }
  } catch {
    showToast('请求失败，请检查网络')
  }
}

onMounted(fetchTemplates)
```

- [ ] **步骤 3** 验证：Flask 运行（`python app.py`，:5000），`npm run dev` 打开 `http://localhost:5173/`，模板列表/空态/跳转/删除均正常；`npm run build` 通过。
- [ ] **步骤 4** Commit：`feat: convert Home page to Vue`

## 任务 4：AdminDashboard.vue

- [ ] **步骤 1** 模板照搬 `admin_dashboard.html`（统计卡片 + 4 个 action-card + 隐藏的 zip file input）：

```vue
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
      <div class="action-card" style="cursor:pointer;" @click="triggerImport">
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
```

- [ ] **步骤 2** 脚本：

```ts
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
    if (data.id) {
      alert(`模板"${data.name}"导入成功！`)
      loadStats()
    } else {
      alert('导入失败: ' + ((data as { error?: string }).error || '未知错误'))
    }
  } catch (err) {
    alert('导入请求失败: ' + (err as Error).message)
  }
  input.value = ''
}

onMounted(loadStats)
```

- [ ] **步骤 3** 验证：`http://localhost:5173/admin` 统计卡片与导入功能正常；`npm run build` 通过。
- [ ] **步骤 4** Commit：`feat: convert AdminDashboard page to Vue`

## 任务 5：AdminFonts.vue

- [ ] **步骤 1** 模板照搬 `admin_fonts.html`（拖拽上传区 + 表单 + 字体卡片网格 + 内联重命名）：

```vue
<template>
  <div class="container">
    <div class="header">
      <h1>🔤 字体管理器</h1>
      <router-link to="/admin" class="back-link">← 管理仪表盘</router-link>
    </div>

    <div class="upload-card">
      <div id="dropZone" class="upload-area" :class="{ 'drag-over': dragOver }" @click="fileInput?.click()"
           @dragenter.prevent="dragOver = true" @dragover.prevent="dragOver = true"
           @dragleave.prevent="dragOver = false" @drop.prevent="onDrop">
        <div class="upload-area-icon">📁</div>
        <div class="upload-area-text">
          将字体文件拖拽到此区域，或点击下方按钮选择文件<br />
          <strong>支持格式：.ttf / .otf / .woff / .woff2</strong>
        </div>
      </div>

      <div class="upload-form">
        <div class="file-input-wrapper">
          <label>或者手动选择字体文件</label>
          <input ref="fileInput" type="file" accept=".ttf,.otf,.woff,.woff2" @change="onFileChange" />
        </div>
        <div class="name-input-wrapper">
          <label>显示名称（可选）</label>
          <input v-model="displayName" type="text" placeholder="如：我的可爱字体" />
        </div>
        <button class="btn btn-primary" @click="upload">上传字体</button>
      </div>
    </div>

    <div id="fontListContainer">
      <div v-if="fontsLoading" class="loading">加载字体列表中...</div>
      <div v-else-if="!fonts.length" class="empty-state">暂无字体，请上传一个字体文件开始使用。</div>
      <div v-else class="font-grid">
        <div v-for="font in fonts" :key="font.id" class="font-card">
          <div class="font-preview" :style="{ fontFamily: `'"'"'${font.display_name}'"'"', monospace` }">预览文字：AaBbCc 123</div>
          <div class="font-info">
            <div class="font-name">
              <input v-if="editingId === font.id" v-model="editingName" class="edit-name-input" style="flex:1"
                     @keyup.enter="saveRename(font)" @blur="saveRename(font)" />
              <template v-else>
                <span class="name-display">{{ font.display_name }}</span>
                <button class="edit-name-btn" style="background: transparent;" @click="startRename(font)">✏️</button>
              </template>
            </div>
            <div class="font-file">{{ font.file }}</div>
            <button class="delete-btn" @click="remove(font)">删除字体</button>
          </div>
        </div>
      </div>
    </div>

    <div id="toast" class="toast" v-show="toastVisible">{{ toastMessage }}</div>
  </div>
</template>
```

- [ ] **步骤 2** 脚本（含 @font-face 注入、拖拽、内联重命名）：

```ts
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import type { FontItem } from '@/types'
import { useToast } from '@/composables/useToast'
import '../styles/admin_fonts.css'

const fonts = ref<FontItem[]>([])
const fontsLoading = ref(true)
const displayName = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const dragOver = ref(false)
const editingId = ref<string | null>(null)
const editingName = ref('')
const { toastMessage, toastVisible, showToast } = useToast()

function injectFontFace(font: FontItem) {
  const styleId = `font-${font.id}`
  if (document.getElementById(styleId)) return
  const style = document.createElement('style')
  style.id = styleId
  style.textContent = `
    @font-face {
      font-family: '${font.display_name}';
      src: url('/static/fonts/${font.file}');
      font-display: swap;
    }
  `
  document.head.appendChild(style)
}

async function loadFonts() {
  fontsLoading.value = true
  try {
    fonts.value = await api.listFonts()
    fonts.value.forEach(injectFontFace)
  } catch (err) {
    console.error(err)
  } finally {
    fontsLoading.value = false
  }
}

async function upload() {
  const file = fileInput.value?.files?.[0]
  if (!file) { showToast('请选择字体文件'); return }
  const ext = file.name.split('.').pop()?.toLowerCase() || ''
  if (!['ttf', 'otf', 'woff', 'woff2'].includes(ext)) {
    showToast('不支持的字体格式，仅支持 .ttf/.otf/.woff/.woff2'); return
  }
  try {
    const data = await api.uploadFont(file, displayName.value.trim())
    if (data.success) {
      showToast(`字体"${data.display_name}"上传成功`)
      displayName.value = ''
      if (fileInput.value) fileInput.value.value = ''
      loadFonts()
    } else {
      showToast((data as { error?: string }).error || '上传失败')
    }
  } catch {
    showToast('上传请求失败')
  }
}

function onFileChange() {
  const file = fileInput.value?.files?.[0]
  if (file && !displayName.value.trim()) {
    displayName.value = file.name.replace(/\.[^/.]+$/, '')
  }
}

async function onDrop(e: DragEvent) {
  dragOver.value = false
  const file = e.dataTransfer?.files?.[0]
  if (!file) return
  const name = displayName.value.trim() || file.name.replace(/\.[^/.]+$/, '')
  displayName.value = name
  try {
    const data = await api.uploadFont(file, name)
    if (data.success) showToast(`字体"${data.display_name}"上传成功`)
    else showToast((data as { error?: string }).error || '上传失败')
    loadFonts()
  } catch {
    showToast('上传请求失败')
  }
}

function startRename(font: FontItem) {
  editingId.value = font.id
  editingName.value = font.display_name
}

async function saveRename(font: FontItem) {
  if (editingId.value !== font.id) return
  const newName = editingName.value.trim()
  editingId.value = null
  if (!newName || newName === font.display_name) return
  try {
    const data = await api.updateFont(font.id, newName)
    if (data.success) showToast('名称已更新')
    else showToast((data as { error?: string }).error || '更新失败')
  } catch {
    showToast('请求失败')
  }
  loadFonts()
}

async function remove(font: FontItem) {
  if (!confirm('确定要删除该字体吗？')) return
  try {
    const res = await api.deleteFont(font.id)
    if (res.success) showToast('字体已删除')
    loadFonts()
  } catch {
    showToast('删除请求失败')
  }
}

onMounted(loadFonts)
```

- [ ] **步骤 3** 验证：列表加载、@font-face 注入、上传/拖拽/重命名/删除正常；`npm run build` 通过。
- [ ] **步骤 4** Commit：`feat: convert AdminFonts page to Vue`

## 任务 6：AdminRecords.vue

- [ ] **步骤 1** 模板照搬 `admin_records.html`（记录表格 + 填写内容详情模态框 + 图片预览模态框）：

```vue
<template>
  <div>
    <div id="toast" class="toast-message" v-show="toastVisible">{{ toastMessage }}</div>

    <div class="records-container">
      <div class="page-header">
        <h1>📋 签署记录</h1>
        <router-link to="/" class="back-link">← 返回模板列表</router-link>
      </div>

      <div>
        <div v-if="recordsLoading" class="loading">正在加载签署记录...</div>
        <div v-else-if="!records.length" class="empty-state">
          <div>📭</div>
          <h3>暂无签署记录</h3>
          <p>当用户签署协议后，记录将显示在这里。</p>
        </div>
        <div v-else class="record-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>模板名称</th><th>填写内容</th><th>签署时间</th><th>IP地址</th><th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in records" :key="record.id">
                <td><span class="badge">{{ record.template_name }}</span></td>
                <td><button class="btn-icon btn-view" @click="showFields(record)">📄 查看详情</button></td>
                <td>{{ formatDate(record.created_at) }}</td>
                <td><code>{{ record.ip || '-' }}</code></td>
                <td>
                  <button class="btn-icon btn-preview" @click="previewImage(record.image_url)">🖼️ 预览</button>
                  <a :href="record.image_url" download class="btn-icon btn-download">📥 下载图片</a>
                  <button class="btn-icon btn-delete" @click="remove(record.id)">🗑️ 删除</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div v-if="fieldsModalOpen" class="modal" @click.self="fieldsModalOpen = false">
      <div class="modal-content">
        <div class="modal-header">
          <h3>📝 填写内容详情</h3>
          <span class="modal-close" @click="fieldsModalOpen = false">&times;</span>
        </div>
        <div class="modal-body">
          <table v-if="fieldEntries.length" class="fields-table">
            <tr v-for="[ctrlId, val] in fieldEntries" :key="ctrlId">
              <td>{{ controlDisplayName(ctrlId) }}</td>
              <td>{{ displayVal(val) }}</td>
            </tr>
          </table>
          <p v-else>暂无填写内容</p>
        </div>
      </div>
    </div>

    <div v-if="previewImageUrl !== null" class="modal" @click.self="previewImageUrl = null">
      <div class="modal-content" style="max-width: 90vw; width: auto;">
        <div class="modal-header">
          <h3>🖼️ 签署图片预览</h3>
          <span class="modal-close" @click="previewImageUrl = null">&times;</span>
        </div>
        <div class="modal-body" style="text-align: center;">
          <img :src="previewImageUrl" alt="签署图片" style="max-width: 100%; max-height: 70vh; border-radius: 8px;" />
        </div>
      </div>
    </div>
  </div>
</template>
```

- [ ] **步骤 2** 脚本（控件名映射缓存照搬）：

```ts
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import type { SigningRecord } from '@/types'
import { useToast } from '@/composables/useToast'
import '../styles/admin_records.css'

const records = ref<SigningRecord[]>([])
const recordsLoading = ref(true)
const templateControlsCache = new Map<number, { id: string; label: string }[]>()
const fieldsModalOpen = ref(false)
const fieldEntries = ref<[string, any][]>([])
const activeRecordTemplateId = ref<number | null>(null)
const previewImageUrl = ref<string | null>(null)
const { toastMessage, toastVisible, showToast } = useToast()

async function fetchTemplateControls(templateId: number) {
  if (templateControlsCache.has(templateId)) return templateControlsCache.get(templateId)!
  try {
    const template = await api.getTemplate(templateId)
    const controls = (template.controls || []).map(c => ({ id: c.id, label: c.label || c.id }))
    templateControlsCache.set(templateId, controls)
    return controls
  } catch (err) {
    console.error('加载模板控件失败', err)
    return []
  }
}

function controlDisplayName(ctrlId: string) {
  const controls = templateControlsCache.get(activeRecordTemplateId.value ?? -1) || []
  const ctrl = controls.find(c => c.id === ctrlId)
  if (ctrl && ctrl.label && ctrl.label !== ctrl.id) return `${ctrl.label} (${ctrl.id})`
  return ctrlId
}

function displayVal(val: any) {
  if (typeof val === 'boolean') return val ? '✓ 是' : '✗ 否'
  if (val === undefined || val === null) return ''
  return String(val)
}

async function showFields(record: SigningRecord) {
  activeRecordTemplateId.value = record.template_id
  await fetchTemplateControls(record.template_id)
  fieldEntries.value = Object.entries(record.fields || {})
  fieldsModalOpen.value = true
}

function previewImage(url: string) {
  previewImageUrl.value = url
}

async function remove(recordId: number) {
  if (!confirm('确定要删除这条签署记录吗？删除后无法恢复。')) return
  try {
    const data = await api.deleteRecord(recordId)
    if (data.success) {
      showToast('删除成功')
      loadRecords()
    } else {
      showToast('删除失败：' + ((data as { error?: string }).error || '未知错误'))
    }
  } catch (err) {
    showToast('删除失败：' + (err as Error).message)
  }
}

function formatDate(iso: string) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('zh-CN')
  } catch {
    return iso
  }
}

async function loadRecords() {
  recordsLoading.value = true
  try {
    records.value = await api.listRecords()
  } catch (err) {
    showToast('加载记录失败：' + (err as Error).message)
  } finally {
    recordsLoading.value = false
  }
}

onMounted(loadRecords)
```

- [ ] **步骤 3** 验证：表格、详情（控件名映射）、预览/下载/删除正常；`npm run build` 通过。
- [ ] **步骤 4** Commit：`feat: convert AdminRecords page to Vue`

## 任务 7：规则引擎与画布绘制模块（等价提取自 sign_front.js）+ 单测

**源参考：** `static/js/sign_front.js`（函数体逐行照搬，仅把 DOM 访问抽象为 context）。

- [ ] **步骤 1（TDD 红灯）** 先写 `tests/ruleEngine.spec.ts`：

```ts
import { describe, it, expect } from 'vitest'
import {
  applyAllRules,
  applyInitialDefaults,
  mergeRulesToControls,
  validateField,
  applyTransform,
  getAutoFillValue,
  type Rule,
  type RuleEngineContext,
} from '@/engine/ruleEngine'

function makeContext(controls: any[], inputs: Record<string, any> = {}) {
  const values: Record<string, any> = { ...inputs }
  const hidden = new Set<string>()
  const disabled = new Set<string>()
  const ctx: RuleEngineContext = {
    getValue: (id) => values[id],
    setValue: (id, v) => { values[id] = v },
    getControl: (id) => controls.find(c => c.id === id),
    getControlInput: (id) => {
      const c = controls.find(c => c.id === id)
      return c ? { type: c.type === 'checkbox' ? 'checkbox' : 'text' } : null
    },
    getGroupDisplay: (id) => (hidden.has(id) ? 'none' : 'block'),
    setGroupDisplay: (id, d) => { d === 'none' ? hidden.add(id) : hidden.delete(id) },
    setDisabled: (id, dis) => { dis ? disabled.add(id) : disabled.delete(id) },
  }
  return { ctx, values, hidden, disabled }
}

describe('ruleEngine 等价性（对照 sign_front.js）', () => {
  it('validateField: 必填与校验', () => {
    const ctrl: any = { id: 'a', label: '姓名', type: 'textbox', required: true }
    expect(validateField(ctrl, '')).toEqual(['【姓名】为必填项'])
    ctrl.validation = { type: 'phone' }
    expect(validateField(ctrl, '123')).toContain('【姓名】手机号格式不正确')
    expect(validateField(ctrl, '13800138000')).toEqual([])
  })

  it('applyInitialDefaults: default_value 仅在空时生效', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'default_value', target: 'a', config: { default_value: '张三' } },
    ]
    const { ctx, values } = makeContext([{ id: 'a', type: 'textbox' }], { a: '' })
    applyInitialDefaults(ctx, rules)
    expect(values.a).toBe('张三')
  })

  it('applyAllRules: 算术规则', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'arithmetic', target: 'b', config: { source: 'a', operation: 'mul', operand: 2 } },
    ]
    const { ctx, values } = makeContext([{ id: 'a', type: 'textbox' }, { id: 'b', type: 'textbox' }], { a: '5' })
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe(10)
  })

  it('applyAllRules: 互斥规则清空其他选中', () => {
    const rules: Rule[] = [
      { id: 'r1', type: 'mutual_exclusion', target: '', config: { targets: ['a', 'b'] } },
    ]
    const { ctx, values } = makeContext(
      [{ id: 'a', type: 'checkbox' }, { id: 'b', type: 'checkbox' }],
      { a: true, b: true },
    )
    applyAllRules(ctx, rules, 'a')
    expect(values.b).toBe(false)
    expect(values.a).toBe(true)
  })

  it('applyTransform / getAutoFillValue', () => {
    expect(applyTransform('10', 'add(5)')).toBe(15)
    expect(applyTransform('4', 'multiply(0.5)')).toBe(2)
    expect(getAutoFillValue('system.year', '')).toMatch(/^\d{4}$/)
  })
})
```

运行 `npx vitest run`，预期 FAIL（模块未实现）。

- [ ] **步骤 2（绿灯）** 实现 `src/engine/ruleEngine.ts`，从 `sign_front.js` 逐行搬运：
  - `mergeRulesToControls(controls, rulesList, defaultValuesMap)`（含 required 重置、validation 合并、defaultValuesMap 填充）
  - `validateField(ctrl, value): string[]`（必填 `【label】为必填项`；类型/手机/身份证/邮箱/长度/正则校验）
  - `applyTransform(value, transform)`（`add(n)`/`multiply(n)`）
  - `getAutoFillValue(source, format)`（system.date / system.year / system.month / system.day / system.timestamp / system.id）
  - `applyMutualExclusion` / `applyGroupExclusion`（group_exclusion 用 `groups`）
  - `applyTriggerRule(ctx, rule, changedId)`（show/hide/enable/disable/clear；条件 checked/notEmpty/valueEqual；含非命中反向逻辑）
  - `applyValueSyncRule`（one_way/two_way + transform）
  - `applyArithmeticRule`（add/sub/mul/div，`operation`+`operand`，`source`）
  - `applyAutoFillRule`
  - `applyAllRules(ctx, rules, changedId)` / `applyInitialDefaults(ctx, rules)`

关键接口（与测试一致）：

```ts
export interface ControlView {
  id: string
  label: string
  type: 'textbox' | 'checkbox'
  required?: boolean
  validation?: {
    type: string
    minLength?: number
    maxLength?: number
    pattern?: string
  }
}

export interface Rule {
  id: string
  type: string
  name?: string
  target: string
  config: Record<string, any>
}

export interface RuleEngineContext {
  getValue(ctrlId: string): any
  setValue(ctrlId: string, value: any, skipEvent?: boolean): void
  getControl(ctrlId: string): ControlView | undefined
  getControlInput(ctrlId: string): { type: string } | null
  getGroupDisplay(ctrlId: string): 'block' | 'none'
  setGroupDisplay(ctrlId: string, display: 'block' | 'none'): void
  setDisabled(ctrlId: string, disabled: boolean): void
}
```

**等价性要求（逐条对照原版）：**
- trigger 条件判断与 action 分支、非命中时的反向逻辑与原版完全一致。
- hide/clear 时调用 `ctx.setValue(id, ctrl.type === 'checkbox' ? false : '')`。
- `applyArithmeticRule` 除法 `operand===0` 时按原版处理（不额外加守卫，保持行为一致）。
- `validateField` 必填判断顺序 `(ctrl.type === 'checkbox' && !value)` 与 `if (!value)` 照搬。

- [ ] **步骤 3** 运行 `npx vitest run` 预期 PASS；`npm run build` 通过。

- [ ] **步骤 4** 实现 `src/engine/canvasRenderer.ts`（DOM 无关绘制函数，照搬 sign_front.js）：
  - `drawPaperTexture(ctx, width, height)`：纸张纤维线 + 噪点，随机参数不变
  - `drawTextOnContext(ctx, text, ctrl)`：逐字手写（基线漂移、字符抖动/旋转、墨迹透明度、墨点、字距随机）
  - `drawCheckOnContext(ctx, ctrl)`：手绘对勾二次曲线 + 随机偏移
  - `renderPreview({ctx,width,height,bgImg,controls,getValue,isVisible})`：清空→底图→纸张→逐控件绘制；跳过 display:none
  - `generateTextLayerDataURL({width,height,controls,getValue,isVisible})`：离屏 canvas 生成 PNG dataURL，失败抛 `new Error('生成文本图层失败')`

签名：

```ts
export interface RenderControl {
  id: string
  type: 'textbox' | 'checkbox'
  x: number
  y: number
  width: number
  height: number
  fontSize?: number
  fontFamily?: string
}

export function drawPaperTexture(ctx: CanvasRenderingContext2D, width: number, height: number): void
export function drawTextOnContext(ctx: CanvasRenderingContext2D, text: string, ctrl: RenderControl): void
export function drawCheckOnContext(ctx: CanvasRenderingContext2D, ctrl: RenderControl): void
export function renderPreview(params: {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  bgImg: HTMLImageElement
  controls: RenderControl[]
  getValue: (id: string) => any
  isVisible: (id: string) => boolean
}): void
export function generateTextLayerDataURL(params: {
  width: number
  height: number
  controls: RenderControl[]
  getValue: (id: string) => any
  isVisible: (id: string) => boolean
}): string
```

**等价性要求：** `builtinFontMap = { Arial: "Arial, sans-serif" }`、`ctx.textBaseline = 'top'`、`measureText`、间距 `fontSize*0.4`、对勾 `quadraticCurveTo` 坐标公式等全部与 sign_front.js 一致。

- [ ] **步骤 5** 验证：`npm run test` PASS、`npm run build` 通过。
- [ ] **步骤 6** Commit：`feat: port rule engine and canvas renderer from sign_front.js with unit tests`

## 任务 8：SignFront.vue

**源参考：** `templates/sign_front.html`、`static/js/sign_front.js`、`static/css/sign_front.css`

- [ ] **步骤 1** 模板照搬（顶部栏 + 表单侧 + 预览画布侧 + loading 遮罩）：

```vue
<template>
  <div>
    <div id="toast" v-show="toastVisible" :style="{ background: toastBg }">{{ toastMessage }}</div>

    <div class="top-bar">
      <h2>{{ templateName }}</h2>
      <div class="top-bar-actions">
        <button class="cancel-btn" @click="router.push('/')">取消</button>
        <button class="btn-generate" :disabled="generating" @click="generateAndDownload">✨ 生成并下载最终件</button>
      </div>
    </div>

    <div class="main-layout">
      <div class="form-side">
        <div v-for="ctrl in controls" :key="ctrl.id" class="form-group" :id="`group_${ctrl.id}`"
             :style="{ display: getGroupDisplay(ctrl.id) }">
          <template v-if="ctrl.type === 'textbox'">
            <label>{{ ctrl.label }}<span v-if="ctrl.required" style="color:var(--danger); margin-left:4px;">*</span></label>
            <input type="text" :id="`input_${ctrl.id}`" placeholder="请输入内容" autocomplete="off"
                   :disabled="isDisabled(ctrl.id)"
                   :value="values[ctrl.id] ?? ''"
                   @input="onInput(ctrl)" />
            <div class="field-error" :style="{ color: 'var(--danger)', fontSize: '12px', marginTop: '4px', display: errors[ctrl.id] ? 'block' : 'none' }">
              {{ errors[ctrl.id] }}
            </div>
          </template>
          <template v-else>
            <label class="checkbox-label">
              <input type="checkbox" :id="`input_${ctrl.id}`" :disabled="isDisabled(ctrl.id)"
                     :checked="!!values[ctrl.id]" @change="onInput(ctrl)" />
              <span>{{ ctrl.label }}<span v-if="ctrl.required" style="color:var(--danger); margin-left:4px;">*</span></span>
            </label>
            <div class="field-error" :style="{ color: 'var(--danger)', fontSize: '12px', marginTop: '4px', display: errors[ctrl.id] ? 'block' : 'none' }">
              {{ errors[ctrl.id] }}
            </div>
          </template>
        </div>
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
  </div>
</template>
```

- [ ] **步骤 2** 脚本（规则引擎 + 画布渲染接入，逻辑照搬 sign_front.js）：

```ts
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import {
  applyAllRules,
  applyInitialDefaults,
  mergeRulesToControls,
  validateField,
  type RuleEngineContext,
} from '@/engine/ruleEngine'
import { renderPreview, generateTextLayerDataURL, type RenderControl } from '@/engine/canvasRenderer'
import '../styles/sign_front.css'

const route = useRoute()
const router = useRouter()
const templateId = String(route.query.template_id || '')

const templateName = ref('📄 载入协议中...')
const templateTitle = ref('')
const controls = ref<RenderControl[]>([])
const rules = ref<any[]>([])
const values = reactive<Record<string, any>>({})
const errors = reactive<Record<string, string>>({})
const requiredMap = reactive<Record<string, boolean>>({})
const validationMap = reactive<Record<string, any>>({})
const hidden = reactive<Set<string>>(new Set())
const disabled = reactive<Set<string>>(new Set())
const previewCanvas = ref<HTMLCanvasElement | null>(null)
const generating = ref(false)
const updating = ref(false)
const bgImg = new Image()

const toastVisible = ref(false)
const toastMessage = ref('')
const toastBg = ref('rgba(30, 41, 59, 0.95)')
function showToast(msg: string, isError = false) {
  toastMessage.value = msg
  toastBg.value = isError ? 'rgba(211, 47, 47, 0.95)' : 'rgba(30, 41, 59, 0.95)'
  toastVisible.value = true
  window.setTimeout(() => { toastVisible.value = false }, 3000)
}

function getGroupDisplay(id: string) { return hidden.has(id) ? 'none' : 'block' }
function isDisabled(id: string) { return disabled.has(id) }

function ctrlWithMeta(id: string) {
  const c = controls.value.find(x => x.id === id)
  return c ? { ...c, required: requiredMap[id], validation: validationMap[id] } : undefined
}

const ctx: RuleEngineContext = {
  getValue: (id) => values[id],
  setValue: (id, v, skipEvent = true) => {
    updating.value = true
    values[id] = v
    if (!skipEvent) {
      const input = document.getElementById(`input_${id}`) as HTMLInputElement | null
      if (input) input.dispatchEvent(new Event(input.type === 'checkbox' ? 'change' : 'input'))
    }
    updating.value = false
  },
  getControl: (id) => ctrlWithMeta(id),
  getControlInput: (id) => {
    const c = controls.value.find(x => x.id === id)
    return c ? { type: c.type === 'checkbox' ? 'checkbox' : 'text' } : null
  },
  getGroupDisplay: (id) => getGroupDisplay(id),
  setGroupDisplay: (id, d) => { d === 'none' ? hidden.add(id) : hidden.delete(id) },
  setDisabled: (id, dis) => { dis ? disabled.add(id) : disabled.delete(id) },
}

function onInput(ctrl: RenderControl) {
  if (updating.value) return
  const value = ctrl.type === 'checkbox' ? !!values[ctrl.id] : (values[ctrl.id] ?? '')
  const ctrlMeta = ctrlWithMeta(ctrl.id)
  if (ctrlMeta) errors[ctrl.id] = validateField(ctrlMeta, value).join('；')
  applyAllRules(ctx, rules.value, ctrl.id)
  renderPreviewFn()
}
```

- [ ] **步骤 3** 字体加载 + 模板加载 + 预览/下载（照搬 init 逻辑）：

```ts
async function loadFontsForPreview() {
  try {
    const fonts = await api.listFonts()
    await Promise.all(fonts.map(async (f) => {
      const styleId = `font-${f.id}`
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style')
        style.id = styleId
        style.textContent = `@font-face { font-family: '${f.display_name}'; src: url('/static/fonts/${f.file}'); font-display: swap; }`
        document.head.appendChild(style)
      }
      return document.fonts.load(`1em '${f.display_name}'`)
    }))
  } catch (err) {
    console.warn('加载字体失败，预览可能使用默认字体', err)
  }
}

function renderPreviewFn() {
  const canvas = previewCanvas.value
  if (!canvas) return
  const c2d = canvas.getContext('2d')
  if (!c2d || !bgImg.complete || bgImg.naturalWidth === 0) return
  renderPreview({
    ctx: c2d, width: canvas.width, height: canvas.height, bgImg,
    controls: controls.value,
    getValue: (id) => values[id],
    isVisible: (id) => getGroupDisplay(id) !== 'none',
  })
}

async function generateAndDownload() {
  const fields: Record<string, any> = {}
  let missingRequired = false
  const validationErrors: string[] = []
  if (!controls.value.length) { showToast('模板数据异常', true); return }

  for (const ctrl of controls.value) {
    const val = ctrl.type === 'checkbox' ? !!values[ctrl.id] : (values[ctrl.id] ?? '')
    fields[ctrl.id] = val
    if (getGroupDisplay(ctrl.id) !== 'none' && requiredMap[ctrl.id]) {
      if ((ctrl.type === 'checkbox' && !val) || (ctrl.type === 'textbox' && (!val || String(val).trim() === ''))) {
        missingRequired = true
      }
    }
    if (ctrl.type === 'textbox' && val && String(val).trim() !== '') {
      const meta = ctrlWithMeta(ctrl.id)
      if (meta) { const errs = validateField(meta, val); if (errs.length) validationErrors.push(...errs) }
    }
  }
  if (missingRequired) { showToast('请填写所有必填项后再提交！', true); return }
  if (validationErrors.length) { showToast('存在格式错误：\n' + validationErrors.join('\n'), true); return }

  let textLayerDataURL: string
  try {
    textLayerDataURL = generateTextLayerDataURL({
      width: previewCanvas.value!.width, height: previewCanvas.value!.height,
      controls: controls.value,
      getValue: (id) => values[id],
      isVisible: (id) => getGroupDisplay(id) !== 'none',
    })
  } catch (err) {
    showToast('生成文本图层失败: ' + (err as Error).message, true)
    return
  }
  if (!textLayerDataURL) { showToast('无法生成文本图层', true); return }

  generating.value = true
  try {
    const data = await api.signTemplate(templateId, { fields, text_layer_data_url: textLayerDataURL })
    const link = document.createElement('a')
    link.href = data.image_url
    link.download = `Signed_${templateTitle.value || 'protocol'}_${Date.now()}.png`
    link.click()
    showToast('签署图片已生成并下载')
  } catch (err) {
    showToast((err as Error).message, true)
  } finally {
    generating.value = false
  }
}

async function loadTemplate() {
  try {
    const t = await api.getTemplate(templateId)
    templateName.value = `📄 ${t.name || '未命名模板'}`
    templateTitle.value = t.name || ''
    controls.value = t.controls || []
    const defaultValuesMap = new Map<string, any>()
    mergeRulesToControls(controls.value as any, t.rules || [], defaultValuesMap)
    rules.value = (t.rules || []).map(r => ({ id: r.id, type: r.type, name: r.name, target: r.target, config: r.config || {} }))
    for (const c of controls.value) {
      values[c.id] = defaultValuesMap.has(c.id) ? defaultValuesMap.get(c.id) : (c.type === 'checkbox' ? false : '')
      if (c.type === 'checkbox' && (values[c.id] === undefined || values[c.id] === null)) values[c.id] = false
    }
    applyInitialDefaults(ctx, rules.value)

    if (t.bg_image_url) {
      bgImg.onload = () => {
        const canvas = previewCanvas.value
        if (!canvas) return
        canvas.width = t.width || 1200
        canvas.height = t.height || 1500
        renderPreviewFn()
      }
      bgImg.src = t.bg_image_url
    }
  } catch (err) {
    alert('加载模板失败: ' + (err as Error).message)
  }
}

onMounted(async () => {
  if (!templateId) { alert('错误：未检测到模板ID，请返回重试'); return }
  await loadFontsForPreview()
  await loadTemplate()
})
```

- [ ] **步骤 4** 验证：`http://localhost:5173/sign?template_id=<id>` 表单与规则联动、实时预览、生成下载均与 Flask 原版一致；`npm run build` 通过。
- [ ] **步骤 5** Commit：`feat: convert SignFront page to Vue using ported ruleEngine/canvasRenderer`

## 任务 9：AdminEditor.vue（最大页面，含 Fabric.js）

**源参考：** `templates/admin_editor.html`（66KB JS）、`static/css/admin_editor.css`

- [ ] **步骤 1** 将 Fabric 逻辑提取为 `src/engine/editorCanvas.ts`。先建立 Fabric 对象类型接口：

```ts
import * as fabric from 'fabric'

export interface EditorControlObject extends fabric.Object {
  id?: string
  customType?: 'textbox' | 'checkbox' | 'group'
  label?: string
  previewText?: string
  checkSize?: number
  checkMark?: boolean
  _checked?: boolean
  locked?: boolean
  defaultText?: string
  originalLeft?: number
  originalTop?: number
  originalWidth?: number
  originalHeight?: number
}
```

`editorCanvas.ts` 导出类/函数（从 admin_editor.js 照搬，仅做 DOM 无关化）：
- `setupCanvas(container, width, height)` → 创建 `fabric.Canvas`，设置 background、网格吸附、`preserveObjectStacking`、事件绑定
- `loadBackgroundImage(canvas, url)` / `getImageDimensions(url)`
- `addTextControl(...)` / `addCheckboxControl(...)`（checkbox 用 `Group`(框+勾) 或 `Rect`+`Line` 实现，照搬原版）
- `updateCheckDisplay(obj, checked)`、`selectObject(obj)`、`setObjectLocked(obj, locked)`
- `snapGrid(value, gridSize)`、`saveControlState(obj)` / `restoreControlState(obj)`
- `getControlsFromCanvas()` / `applyControlsToCanvas(controls)`
- `generateTextLayerDataURLEditor(...)`（编辑器中"文本图层"预览，照搬原版）

**Fabric 注意事项（照搬时保留原版行为）：**
- `fabric.Canvas` 依赖 DOM；编辑页只在组件 mounted 后初始化，`onBeforeUnmount` 时 `canvas.dispose()`。
- 原版 `fabric.Textbox`/`fabric.Rect`/`fabric.Text`/`fabric.Group`/`fabric.Line`/`fabric.Image` 均可从 `fabric` 命名空间取得。
- 控件移动/缩放/选中事件：`object:moving`/`object:modified`/`selection:created` 等，绑定时机在组件内注册，卸载时 `off()` 全部。

- [ ] **步骤 2** 模板照搬 `admin_editor.html`（顶部工具栏 + 左侧控件面板 + 画布区 + 右侧属性/规则面板 + 各模态框）：

```vue
<template>
  <div class="editor-page" :class="{ 'saving-state': saving, 'loading-state': loading }">
    <!-- 顶部工具栏 -->
    <div class="editor-topbar">
      <div class="toolbar-left">
        <button @click="saveTemplate" :disabled="saving">💾 保存</button>
        <button @click="exportTemplate">📦 导出</button>
        <button @click="goHome">🏠 首页</button>
      </div>
      <div class="toolbar-title">
        <input v-model="templateName" class="template-name-input" placeholder="模板名称" />
      </div>
      <div class="toolbar-right">
        <button @click="undo">↩️ 撤销</button>
        <button @click="redo">↪️ 重做</button>
        <button @click="resetCanvas">🔄 重置画布</button>
      </div>
    </div>

    <div class="editor-body">
      <!-- 左侧：控件面板 -->
      <div class="left-panel">
        <div class="panel-section">
          <h3>添加控件</h3>
          <button @click="addTextboxControl">✍️ 文本框</button>
          <button @click="addCheckboxControl">☑️ 复选框</button>
        </div>
        <div class="panel-section">
          <h3>背景</h3>
          <label class="file-btn">上传背景图
            <input type="file" accept="image/*" style="display:none" @change="onBgUpload" />
          </label>
        </div>
      </div>

      <!-- 中间：画布 -->
      <div class="canvas-area">
        <div class="canvas-wrapper">
          <canvas ref="canvasEl"></canvas>
        </div>
      </div>

      <!-- 右侧：属性/规则 -->
      <div class="right-panel">
        <div class="panel-section">
          <h3>控件属性</h3>
          <template v-if="selectedCtrl">
            <label>标签 <input v-model="selectedCtrl.label" @change="syncSelected" /></label>
            <label v-if="selectedCtrl.customType === 'textbox'">
              默认文本 <input v-model="selectedCtrl.previewText" @change="syncSelected" />
            </label>
            <label v-if="selectedCtrl.customType === 'textbox'">
              字号 <input v-model.number="selectedCtrl.fontSize" type="number" @change="syncSelected" />
            </label>
            <label v-if="selectedCtrl.customType === 'checkbox'">
              框大小 <input v-model.number="selectedCtrl.checkSize" type="number" @change="syncSelected" />
            </label>
            <label>字体
              <select v-model="selectedCtrl.fontFamily" @change="syncSelected">
                <option value="Arial">Arial</option>
                <option v-for="font in fonts" :key="font.id" :value="font.display_name">{{ font.display_name }}</option>
              </select>
            </label>
            <label>锁定
              <input type="checkbox" v-model="selectedCtrl.locked" @change="syncSelected" />
            </label>
          </template>
          <p v-else>未选中控件</p>
        </div>
        <div class="panel-section">
          <h3>字段与规则</h3>
          <button @click="openRuleModal">⚙️ 管理字段/规则</button>
        </div>
      </div>
    </div>

    <!-- 规则模态框（照搬原版字段/规则管理 UI） -->
    <div v-if="ruleModalOpen" class="modal">
      ...原版字段与规则管理表单...
    </div>
  </div>
</template>
```

- [ ] **步骤 3** 脚本（组件生命周期管理 Fabric）：

```ts
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as fabric from 'fabric'
import { api } from '@/api'
import { setupCanvas, loadBackgroundImage, type EditorControlObject } from '@/engine/editorCanvas'
import '../styles/admin_editor.css'

const route = useRoute()
const router = useRouter()
const templateId = route.query.id ? String(route.query.id) : ''
const canvasEl = ref<HTMLCanvasElement | null>(null)
let canvas: fabric.Canvas | null = null
let undoStack: string[] = []
let redoStack: string[] = []
let isNew = false

const templateName = ref('未命名模板')
const selectedCtrl = ref<EditorControlObject | null>(null)
const fonts = ref<{ id: string; display_name: string }[]>([])
const saving = ref(false)
const loading = ref(true)
const ruleModalOpen = ref(false)

function undo() {
  if (!undoStack.length) return
  redoStack.push(JSON.stringify(canvas?.toJSON()))
  canvas?.loadFromJSON(undoStack.pop() as string, () => { canvas?.renderAll() })
}
function redo() {
  if (!redoStack.length) return
  undoStack.push(JSON.stringify(canvas?.toJSON()))
  canvas?.loadFromJSON(redoStack.pop() as string, () => { canvas?.renderAll() })
}

async function onBgUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file || !templateId) return
  try {
    const data = await api.uploadTemplateFile(templateId, file)
    await loadBackgroundImage(canvas!, data.bg_image_url)
  } catch (err) {
    alert('背景上传失败: ' + (err as Error).message)
  }
  input.value = ''
}

async function saveTemplate() {
  saving.value = true
  try {
    const controls = /* 从 canvas 提取控件数组，照搬原版 getControlsFromCanvas */ []
    const rules = /* 从 rule 状态提取（字段/规则表单），照搬原版收集逻辑 */ []
    const body: any = { name: templateName.value, controls, rules }
    if (isNew) {
      const created = await api.createTemplate(templateName.value)
      const id = created.id
      await api.updateTemplate(id, body)
      isNew = false
      router.replace({ query: { id: String(id) } })
    } else {
      await api.updateTemplate(templateId, body)
    }
    alert('模板已保存')
  } catch (err) {
    alert('保存失败: ' + (err as Error).message)
  } finally {
    saving.value = false
  }
}

async function exportTemplate() {
  if (!templateId) { alert('请先保存模板'); return }
  window.open(api.exportTemplateUrl(templateId), '_blank')
}

function goHome() { router.push('/') }

async function init() {
  loading.value = true
  try {
    const fontsRes = await api.listFonts()
    fonts.value = fontsRes
    if (templateId) {
      const t = await api.getTemplate(templateId)
      templateName.value = t.name || '未命名模板'
      canvas = setupCanvas(canvasEl.value!, t.width || 1200, t.height || 1500)
      if (t.bg_image_url) await loadBackgroundImage(canvas, t.bg_image_url)
      /* 应用 t.controls / t.rules 到画布，照搬原版 */
    } else {
      isNew = true
      canvas = setupCanvas(canvasEl.value!, 1200, 1500)
    }
  } catch (err) {
    alert('加载模板失败: ' + (err as Error).message)
  } finally {
    loading.value = false
  }
}

function syncSelected() { /* 从 selectedCtrl 同步到画布对象并重绘，照搬原版 */ }

onMounted(init)
onBeforeUnmount(() => { canvas?.dispose() })
```

- [ ] **步骤 4** 逐段照搬原版 `admin_editor.js` 的：撤销/重做栈、控件增删、属性面板绑定、字段/规则管理（字段 CRUD、规则 CRUD、规则参数表单）、背景上传、保存/导出、文本图层预览。保持字段与规则数据结构与原版一致（字段数组含 label/type/x/y/w/h 等；规则数组含 type/target/config 等）。
- [ ] **步骤 5** 验证：`http://localhost:5173/admin/editor`（新建）与 `?id=<模板id>`（编辑）：添加/拖动/缩放控件、属性修改、锁定、背景上传、规则配置、保存后重新打开可还原。`npm run build` 通过。
- [ ] **步骤 6** Commit：`feat: convert AdminEditor page to Vue with fabric editor engine`

## 任务 10：切换 API 至 inkflow-go + 登录页与路由守卫（阶段3）

**前置：** 用户已在 inkflow-go 项目运行 `inkflow init <password>`（默认账号 `admin`），服务运行于 :8080。本任务只改 `src/api/index.ts`、`src/types/index.ts`、`src/router/index.ts`，新增 `AdminLogin.vue`，**业务逻辑不改**。

- [ ] **步骤 1** 更新 `vite.config.ts` proxy：`5000` → `8080`。
- [ ] **步骤 2** 更新 `src/types/index.ts`，新增 inkflow-go 形状：

```ts
// inkflow-go 响应包络
export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

// 分页
export interface PageResult<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

// inkflow-go 模板（fields/controls 为 snake_case）
export interface GoControl {
  id: string
  label: string
  type: 'textbox' | 'checkbox'
  x: number
  y: number
  width: number
  height: number
  fontSize?: number
  fontFamily?: string
  required?: boolean
  previewText?: string
  checkSize?: number
  defaultText?: string
}

export interface GoRule {
  id: string
  type: string
  name: string
  target: string
  config: Record<string, any>
}

export interface GoTemplate {
  id: number
  name: string
  bg_image: string            // 相对路径，图片 URL = `/static/${bg_image}`
  width: number
  height: number
  fields: GoControl[]
  rules: GoRule[]
  font_count: number
  created_at: string
  updated_at: string
}

export interface GoFont {
  id: number
  display_name: string
  file: string
  font_type: string
  file_size: number
  created_at: string
}

export interface GoRecord {
  id: number
  template_id: number
  template_name: string
  fields: Record<string, any>
  image_url: string
  ip: string
  created_at: string
}

export interface GoStats {
  template_count: number
  record_count: number
  font_count: number
}

export interface GoSignResult {
  record_id: number
  image_url: string
}
```

- [ ] **步骤 3** 重写 `src/api/index.ts`（解包 `ApiResponse.data`，带 JWT header）：

```ts
import type {
  ApiResponse, PageResult,
  GoTemplate, GoControl, GoRule, GoFont, GoRecord, GoStats, GoSignResult,
} from '@/types'

const BASE = '/api'
let token: string | null = localStorage.getItem('inkflow_token')

function authHeaders(): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const headers = { ...(options?.headers || {}) }
  if (options?.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }
  const res = await fetch(`${BASE}${url}`, { ...options, headers: { ...headers, ...authHeaders() } })
  const body = await res.json().catch(() => ({})) as ApiResponse<T>
  if (!res.ok || body.code !== 0) {
    throw new Error(body.message || `请求失败: ${res.status}`)
  }
  return body.data
}

export const api = {
  // 鉴权
  login: (username: string, password: string) =>
    request<{ token: string; username: string }>('/auth/login', {
      method: 'POST', body: JSON.stringify({ username, password }),
    }),
  setToken: (t: string | null) => { token = t },

  // 模板（管理端 + 公开）
  listTemplates: () => request<GoTemplate[]>('/templates'),
  createTemplate: (name: string) => request<GoTemplate>('/templates', {
    method: 'POST', body: JSON.stringify({ name }),
  }),
  getTemplate: (id: number | string) => request<GoTemplate>(`/templates/${id}`),
  updateTemplate: (id: number | string, data: Partial<GoTemplate>) =>
    request<GoTemplate>(`/templates/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTemplate: (id: number | string) =>
    request<{ deleted: boolean }>(`/templates/${id}`, { method: 'DELETE' }),
  uploadTemplateFile: (id: number | string, file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<{ bg_image: string; width: number; height: number }>(`/templates/${id}/upload`, {
      method: 'POST', body: fd,
    })
  },
  exportTemplateUrl: (id: number | string) => `${BASE}/templates/${id}/export`,
  importTemplate: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return request<GoTemplate>('/templates/import', { method: 'POST', body: fd })
  },
  signTemplate: (id: number | string, data: { fields: Record<string, any>; effect_preset: string; text_layer_data: any }) =>
    request<GoSignResult>(`/templates/${id}/sign`, { method: 'POST', body: JSON.stringify(data) }),

  // 签署记录
  listRecords: (page = 1, pageSize = 20) =>
    request<PageResult<GoRecord>>(`/records?page=${page}&page_size=${pageSize}`),
  deleteRecord: (id: number | string) =>
    request<{ deleted: boolean }>(`/records/${id}`, { method: 'DELETE' }),

  // 字体
  listFonts: () => request<GoFont[]>('/fonts'),
  uploadFont: (file: File, displayName: string) => {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('display_name', displayName)
    return request<GoFont>('/fonts', { method: 'POST', body: fd })
  },
  updateFont: (id: number | string, displayName: string) =>
    request<GoFont>(`/fonts/${id}`, { method: 'PUT', body: JSON.stringify({ display_name: displayName }) }),
  deleteFont: (id: number | string) =>
    request<{ deleted: boolean }>(`/fonts/${id}`, { method: 'DELETE' }),

  // 统计
  getStats: () => request<GoStats>('/admin/stats'),

  // 手写设置（可选，AdminSettings 用）
  getHandwritingSettings: () => request<Record<string, any>>('/settings/handwriting'),
  updateHandwritingSettings: (data: Record<string, any>) =>
    request<Record<string, any>>('/settings/handwriting', { method: 'PUT', body: JSON.stringify(data) }),
}
```

- [ ] **步骤 4** 修改各视图适配字段映射（仅映射层，业务逻辑不变）：
  - 模板/记录/字体：`t.bg_image_url` → `/static/${t.bg_image}`；`t.created_at` 同名字段保留；字体预览 `fontFamily` 使用 `display_name`。
  - 编辑器保存：`api.updateTemplate(id, { name, fields: controls, rules })`（字段键 `fields`）。
  - sign 载荷：`{ fields, effect_preset, text_layer_data }`（`effect_preset` 传原版默认值如 `'handwriting'`；`text_layer_data` 用 `generateTextLayerDataURL` 结果字符串）。
  - AdminRecords 分页：改用 `items`/`total`/`page`/`page_size`；AdminFonts 字体列表 `file` 字段同上。
  - AdminDashboard 统计：`fonts_count` → `font_count`。

- [ ] **步骤 5** 新增 `src/views/AdminLogin.vue`（模板+脚本照搬原版/参照 inkflow-go/frontend 登录逻辑）：

```vue
<template>
  <div class="login-page">
    <form class="login-card" @submit.prevent="submit">
      <h2>🔐 管理登录</h2>
      <label>用户名 <input v-model="username" type="text" autocomplete="username" /></label>
      <label>密码 <input v-model="password" type="password" autocomplete="current-password" /></label>
      <button type="submit" :disabled="loading">{{ loading ? '登录中...' : '登录' }}</button>
      <p class="error">{{ error }}</p>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'

const router = useRouter()
const username = ref('admin')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function submit() {
  if (!username.value || !password.value) { error.value = '请输入用户名和密码'; return }
  loading.value = true
  error.value = ''
  try {
    const data = await api.login(username.value, password.value)
    api.setToken(data.token)
    localStorage.setItem('inkflow_token', data.token)
    router.push('/admin')
  } catch (err) {
    error.value = (err as Error).message || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>
```

- [ ] **步骤 6** 路由与守卫：所有 `/admin*` 路由包一层 `meta: { requiresAuth: true }`；新增 `/admin/login`；全局 `beforeEach` 检查 token（存于 localStorage `inkflow_token`），未登录跳 `/admin/login`；已登录访问 `/admin/login` 跳 `/admin`。共享 token 状态可直接读 localStorage。

- [ ] **步骤 7** 验证（inkflow-go 运行于 :8080）：
  - `http://localhost:5173/` 首页模板列表、`/sign` 签署流程、`/admin` 系列页面全部走通。
  - 登录：未登录访问 `/admin` 重定向 `/admin/login`，错误密码提示，正确密码进入仪表盘。
  - `npm run build` 通过；`npm run test` PASS。
- [ ] **步骤 8** Commit：`feat: switch API layer to inkflow-go backend with login and route guard`

## 任务 11：AdminSettings.vue + 最终验证（可选/收尾）

- [ ] **步骤 1** 新增 `src/views/AdminSettings.vue`：读写 `GET/PUT /api/settings/handwriting`，展示手写参数表单（对照 inkflow-go handlers/settings.go 字段：如 `baseline_drift`、`char_jitter`、`char_rotation`、`ink_opacity`、`spacing`、`seed` 等，具体以 settings.go 实际字段为准）。
- [ ] **步骤 2** 路由新增 `/admin/settings`；AdminDashboard 增加「手写设置」入口卡片。
- [ ] **步骤 3** 全量回归验证清单：
  - [ ] `npm run test`（ruleEngine 单测 PASS）
  - [ ] `npm run build`（vue-tsc + vite 通过，无 any 违规）
  - [ ] 首页/签署/仪表盘/字体/记录/编辑器 全部功能走查通过
  - [ ] 未登录守卫、登录流程、token 失效处理（401 时清 token 跳登录）
- [ ] **步骤 4** Commit：`feat: add AdminSettings page and final verification`

## 收尾

- [ ] 三阶段完成后，向用户总结：文件结构、API 映射变更点、inkflow-go 对接说明（`inkflow init <password>`、运行 :8080、前端 `npm run dev`）。
- [ ] 若用户需要，初始化 git 并完成最终 commit。
