# 首页重设计：品牌落地页 + 模板库

日期：2026-08-19
状态：已批准（用户已确认方案）

## 1. 目标

重设计公开首页 `Home.vue`（路径 `/`），从朴素的模板列表页升级为「品牌落地页 + 模板库」结构，全面对标模板编辑器（AdminEditor）的视觉语言，去除全部 emoji，改用 `Icon.vue` 组件。

## 2. 设计约束

- 视觉语言参考 AdminEditor：绿色主色（`--color-primary: #2c5f2d`）、圆角 8px 控件、大写字母区标题、`Inter` 字体、柔和阴影与 `var(--transition)` 过渡。
- 复用全局设计令牌（`global.css` 的 CSS 变量），天然支持 `[data-theme="dark"]`。
- 图标全部来自现有 `components/Icon.vue`（不再使用 emoji）。
- 不新增后端接口；Hero 区不设实时统计（stats 接口需鉴权，公开页不可用）。
- 产品名：**墨流 Inkflow**。

## 3. 页面结构

1. **顶部导航（sticky）**：白底半透明 + 背景模糊；左侧 Logo（file-text 图标 + 「墨流 Inkflow」），右侧「管理后台」（outline）与「创建新模板」（primary）。
2. **Hero 品牌区**：淡绿渐变背景 + 轻装饰；大标题「墨流 Inkflow」、标语「让签署如墨水流淌般自然」、副文案一句话；两个 CTA：「创建新模板」（→ `/admin/editor`）、「浏览模板库」（锚点滚动到模板区）。
3. **亮点区**：3 张功能卡片：
   - 手写字体签名（`hand`）— 支持上传手写字体，签署效果自然逼真
   - 模板即点即用（`file-text`）— 预设协议模板，免配置直接发起签署
   - 一键导出归档（`download`）— 签署完成自动生成图片，随时下载
4. **模板库区**：区头「模板库」+ 模板计数 + 「＋ 新建」；卡片网格，卡片 = 背景图预览（无图显示占位图标）+ 模板名 + 更新时间 + 操作（前往签署 primary / 配置 outline / 删除 危险色文字按钮，保留现有 confirm 交互与删除后淡出动画）。
5. **页脚**：版权行「© 2026 墨流 Inkflow · 协议签署系统」。

## 4. 实现方案

- 重写 `src/views/Home.vue`；**移除对 `src/styles/index.css` 的依赖**（其 `.card/.btn` 与全局样式冲突），新建 `src/styles/home.css` 存放首页特有样式，类名统一加 `home-` 前缀。
- 卡片复用全局 `.card`（hover 上浮 + 主色边框 + `--shadow-xl`）。
- 区块进场使用全局 `fadeInUp` 动画；移动端（≤768px）单列、导航按钮收窄、CTA 全宽；≤480px 卡片操作纵向排列。
- 脚本逻辑保留：`fetchTemplates` / `deleteTemplate` / `formatDate` / `useToast`，仅改造模板结构与样式绑定。

## 5. 数据流

- 不变：`api.listTemplates()` → 卡片列表；删除 → `api.deleteTemplate(id)` → Toast + 列表刷新。Hero/亮点/页脚为纯静态内容。

## 6. 测试与验证

- `npx vue-tsc --noEmit`、`npm test`（16 用例）、`npm run build` 通过。
- dev server（:5173）编译 `Home.vue` 无错误；浏览器检查：导航吸顶、锚点滚动、卡片 hover、暗色主题、移动端布局、删除交互与 Toast。