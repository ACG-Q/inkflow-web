# 管理仪表盘视觉打磨设计

日期：2026-08-20
状态：已确认，待实现

## 背景

用户反馈管理仪表盘「卡片太单调」，希望在不改变信息结构的前提下做视觉打磨：
提升卡片的层次感、增加阴影/渐变/差异化图标配色。

方向选择（头脑风暴结论）：**方案 A —— 色块差异化 + 渐变质感**。

- 仅改 `src/views/AdminDashboard.vue` 的模板样式（Tailwind utilities）。
- 不动 PageHeader、信息结构、功能逻辑与脚本。

## 设计

### 1. 统计卡片（模板 / 记录 / 字体 3 张）

| 卡片 | 配色 |
| ---- | ---- |
| 模板总数 | 墨流绿 `primary` |
| 签署记录 | 蓝 `blue-600`（dark `blue-400`） |
| 字体数量 | 琥珀 `amber-600`（dark `amber-400`） |

- 图标块：`h-11 w-11 rounded-xl`，`bg-{色}-500/10 text-{色}-600`；
  dark 下 `bg-{色}-500/15 text-{色}-400`。
- 数字：`text-3xl font-bold tabular-nums`（等宽，避免跳动）。
- 卡片：`rounded-2xl shadow-sm`，hover 时 `-translate-y-0.5` + `shadow-lg` +
  边框着对应色（`hover:border-{色}-500/60`）。

### 2. 导航卡片（编辑器 / 字体 / 记录 / 设置 / 导入 5 张）

| 卡片 | 配色 |
| ---- | ---- |
| 模板编辑器 | 绿 `primary` |
| 字体管理器 | 琥珀 `amber-600` |
| 签署记录 | 蓝 `blue-600` |
| 手写设置 | 紫 `violet-600` |
| 导入模板 | 玫红 `rose-600` |

- 图标块：`h-12 w-12 rounded-2xl`，静态 `bg-{色}-500/10 text-{色}-600`；
  hover 渐变填充 `group-hover:bg-gradient-to-br group-hover:from-{色}-600 group-hover:to-{色}-500 group-hover:text-white`。
- 修复 bug：在卡片上补 `group` class（现有 `group-hover` 因缺少父级 `group` 从未生效）。
- 右上角箭头：`arrow-right` 图标默认 `opacity-0`，`group-hover:opacity-100` 淡入。
  **注意：`Icon.vue` 目前没有 `arrow-right`（仅有 `arrow-left`），需在 `Icon.vue` 中新增镜像模板。**
- 卡片：`rounded-2xl shadow-sm`，hover `-translate-y-1` + `shadow-xl` + 边框着色；
  加 `h-full` 保证 5 张等高（grid 需 `items-stretch`）。

### 3. 通用质感与细节

- 卡片圆角统一 `rounded-2xl`。
- 间距按 8px 节奏微调；标题行高固定，避免长短不齐。
- 所有新增颜色提供 `dark:` 变体，暗色下色块 `bg-{色}-500/15 text-{色}-400`。

## 不做什么（YAGNI）

- 不改信息结构与数据展示方式。
- 不加趋势图、欢迎横幅、最近记录等新模块。
- 不改其他页面。

## 文件改动

- `src/views/AdminDashboard.vue`：统计卡与导航卡模板样式（Tailwind utilities）。
- `src/components/Icon.vue`：新增 `arrow-right` 图标。

## 验证

- `vue-tsc --noEmit` 无错误。
- `vitest run` 18 个测试全过。
- `npm run build` 成功。
- 浏览器（localhost:5173，SPA 导航 + mock）核对：5 张导航卡 hover 渐变填充与箭头出现、
  3 张统计卡配色与数字渲染、dark 变体 class 存在。