# 仪表盘视觉打磨 实现计划

> **面向 AI 代理的工作者：** 必需子技能：使用 superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。
>
> **提交约定：** 按项目 AGENTS.md 规范，未经用户明确要求不执行 `git commit`。本计划各任务以"验证"步骤代替 commit 步骤。

**目标：** 在保持信息结构不变的前提下，为管理仪表盘的统计卡与导航卡做视觉打磨：差异化图标配色、hover 渐变填充、阴影与圆角统一。

**架构：** 纯模板样式改动（Tailwind utilities），不涉及脚本逻辑。统计卡（3 张）与导航卡（5 张）各绑定专属色调；导航卡补 `group` class 以激活现有 `group-hover` 效果，并新增右上角 hover 箭头；`Icon.vue` 新增 `arrow-right` 图标。

**技术栈：** Vue 3 `<script setup>`、shadcn-vue `Card`、Tailwind CSS v4（`dark:` 变体基于 `.dark` 祖先）。

**规格：** `docs/superpowers/specs/2026-08-20-dashboard-polish-design.md`

---

### 任务 1：Icon.vue 新增 arrow-right 图标

**文件：**
- 修改：`src/components/Icon.vue:13-16`

- [ ] **步骤 1：在 `arrow-left` 模板之后新增 `arrow-right`**

在 `src/components/Icon.vue` 第 16 行 `</template>`（`arrow-left` 分支）之后、`save` 分支之前插入：

```html
    <template v-else-if="name === 'arrow-right'">
      <line x1="5" y1="12" x2="19" y2="12"></line>
      <polyline points="12 5 19 12 12 19"></polyline>
    </template>
```

- [ ] **步骤 2：验证类型检查**

运行：`npx vue-tsc --noEmit`
预期：无错误，输出 `TSC_OK`。

### 任务 2：AdminDashboard.vue —— 统计卡片视觉打磨

**文件：**
- 修改：`src/views/AdminDashboard.vue:6-35`

- [ ] **步骤 1：替换统计卡区块模板**

将 `src/views/AdminDashboard.vue` 中 `v-else-if="stats"` 的 grid 整块（3 张 `Card`）替换为以下内容：

```html
      <div v-else-if="stats" class="mb-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card class="flex items-center gap-4 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg">
          <div class="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors hover:bg-primary/15">
            <Icon name="file-text" :size="20" />
          </div>
          <div>
            <div class="text-3xl leading-tight font-bold text-foreground tabular-nums">{{ stats.template_count }}</div>
            <div class="mt-0.5 text-[13px] tracking-wider text-muted-foreground uppercase">模板总数</div>
          </div>
        </Card>
        <Card class="flex items-center gap-4 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-500/60 hover:shadow-lg">
          <div class="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 transition-colors hover:bg-blue-500/15 dark:bg-blue-500/15 dark:text-blue-400">
            <Icon name="list" :size="20" />
          </div>
          <div>
            <div class="text-3xl leading-tight font-bold text-foreground tabular-nums">{{ stats.record_count }}</div>
            <div class="mt-0.5 text-[13px] tracking-wider text-muted-foreground uppercase">签署记录</div>
          </div>
        </Card>
        <Card class="flex items-center gap-4 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-lg">
          <div class="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 transition-colors hover:bg-amber-500/15 dark:bg-amber-500/15 dark:text-amber-400">
            <Icon name="type" :size="20" />
          </div>
          <div>
            <div class="text-3xl leading-tight font-bold text-foreground tabular-nums">{{ stats.fonts_count }}</div>
            <div class="mt-0.5 text-[13px] tracking-wider text-muted-foreground uppercase">字体数量</div>
          </div>
        </Card>
      </div>
```

- [ ] **步骤 2：验证类型检查与测试**

运行：`npx vue-tsc --noEmit`，随后 `npx vitest run`
预期：`TSC_OK`；18 个测试全过（`TEST_OK`）。

### 任务 3：AdminDashboard.vue —— 导航卡片视觉打磨

**文件：**
- 修改：`src/views/AdminDashboard.vue:37-82`

- [ ] **步骤 1：替换导航卡片区块模板**

将 `src/views/AdminDashboard.vue` 中导航 grid（5 张 `Card`）整块替换为以下内容（注意外层 grid 增加 `items-stretch`，每张卡加 `group relative h-full`）：

```html
    <div class="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
      <router-link to="/admin/editor">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl">
          <div class="mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-all group-hover:bg-gradient-to-br group-hover:from-primary group-hover:to-chart-2 group-hover:text-white">
            <Icon name="pencil" :size="22" />
          </div>
          <div class="text-lg leading-6 font-bold text-foreground">模板编辑器</div>
          <div class="text-sm leading-relaxed text-muted-foreground">创建或编辑协议模板，添加控件、设置关联规则</div>
          <span class="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <router-link to="/admin/fonts">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-amber-500/60 hover:shadow-xl">
          <div class="mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 transition-all group-hover:bg-gradient-to-br group-hover:from-amber-600 group-hover:to-amber-500 group-hover:text-white dark:bg-amber-500/15 dark:text-amber-400">
            <Icon name="type" :size="22" />
          </div>
          <div class="text-lg leading-6 font-bold text-foreground">字体管理器</div>
          <div class="text-sm leading-relaxed text-muted-foreground">上传、预览、管理手写字体，丰富签署风格</div>
          <span class="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <router-link to="/admin/records">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-500/60 hover:shadow-xl">
          <div class="mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 transition-all group-hover:bg-gradient-to-br group-hover:from-blue-600 group-hover:to-blue-500 group-hover:text-white dark:bg-blue-500/15 dark:text-blue-400">
            <Icon name="list" :size="22" />
          </div>
          <div class="text-lg leading-6 font-bold text-foreground">签署记录</div>
          <div class="text-sm leading-relaxed text-muted-foreground">查看所有签署历史，下载签署图片</div>
          <span class="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <router-link to="/admin/settings">
        <Card class="group relative flex h-full flex-col items-start gap-2 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-violet-500/60 hover:shadow-xl">
          <div class="mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600 transition-all group-hover:bg-gradient-to-br group-hover:from-violet-600 group-hover:to-violet-500 group-hover:text-white dark:bg-violet-500/15 dark:text-violet-400">
            <Icon name="hand" :size="22" />
          </div>
          <div class="text-lg leading-6 font-bold text-foreground">手写设置</div>
          <div class="text-sm leading-relaxed text-muted-foreground">调整签署图片的手写效果参数</div>
          <span class="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
            <Icon name="arrow-right" :size="14" />
          </span>
        </Card>
      </router-link>
      <Card class="group relative flex h-full cursor-pointer flex-col items-start gap-2 rounded-2xl p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-rose-500/60 hover:shadow-xl"
            @click="triggerImport">
        <div class="mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 transition-all group-hover:bg-gradient-to-br group-hover:from-rose-600 group-hover:to-rose-500 group-hover:text-white dark:bg-rose-500/15 dark:text-rose-400">
          <Icon name="download" :size="22" />
        </div>
        <div class="text-lg leading-6 font-bold text-foreground">导入模板</div>
        <div class="text-sm leading-relaxed text-muted-foreground">从 ZIP 包导入协议模板（含背景图）</div>
        <span class="absolute top-4 right-4 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
          <Icon name="arrow-right" :size="14" />
        </span>
      </Card>
    </div>
```

- [ ] **步骤 2：验证类型检查与测试**

运行：`npx vue-tsc --noEmit`，随后 `npx vitest run`
预期：`TSC_OK`；18 个测试全过（`TEST_OK`）。

### 任务 4：构建与浏览器验证

**文件：** 无

- [ ] **步骤 1：生产构建**

运行：`npm run build`
预期：构建成功（`BUILD_OK`），无错误。

- [ ] **步骤 2：浏览器验证（localhost:5173，SPA + mock）**

1. 打开 `http://localhost:5173/admin/login`，evaluate 注入 token 与 mock（stats 返回 `{template_count:5, record_count:12, fonts_count:3}`、auth/me 返回 admin）。
2. 通过 SPA 点击进入 `/admin`（仪表盘）。
3. evaluate 断言：
   - 统计卡图标块存在 3 个，且各自的 class 包含 `blue-500/10`、`amber-500/10`（差异化配色生效）。
   - 导航卡为 5 张，class 含 `group` 与 `rounded-2xl`，图标块含 `violet-500/10`、`rose-500/10` 等。
   - hover 任意导航卡后：图标块出现 `bg-gradient-to-br`、箭头 `opacity-100`（用 `dispatchEvent(new MouseEvent('mouseover', {bubbles:true}))` 后读取 computed style）。
   - 数字渲染为 `5 / 12 / 3` 且 `font-variant-numeric: tabular-nums`。
