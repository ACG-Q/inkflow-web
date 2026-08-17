# inkflow-web 设计：contract-signature-system 前端 Vue 化

日期：2026-08-17
状态：已批准

## 1. 目标

将 `contract-signature-system`（Flask 应用）的前端代码转换为 Vue 开发的应用，放在新目录 `inkflow-web`。

- 照搬业务逻辑，保证与原版完全一致（9 类规则、手写笔迹绘制、Fabric 编辑器行为）。
- 分三阶段转换：照搬 → Vue 化 → 改 API。
- 最终对接 inkflow-go 后端（端口 8080）。

## 2. 技术栈

| 项 | 选择 | 理由 |
|----|------|------|
| 框架 | Vue 3（`<script setup>` SFC） | 与现有 inkflow 生态一致 |
| 语言 | TypeScript | 与现有 inkflow 前端一致 |
| 构建 | Vite | 生态标准 |
| 路由 | vue-router 4（history 模式） | 页面路由 |
| 画布 | Fabric.js 5.3.0（npm 依赖） | 编辑器与源项目同版本，行为一致 |
| UI 库 | 无，plain CSS | 保留原版视觉风格 |
| 状态管理 | 无 Pinia，页面内局部状态 + composable | 源项目无全局状态 |

## 3. 项目结构

```
inkflow-web/
├─ index.html
├─ package.json
├─ vite.config.ts          # @ 别名；server.proxy 在阶段1-2 指向 Flask:5000，阶段3 指向 inkflow-go:8080
├─ tsconfig.json / tsconfig.app.json / tsconfig.node.json
├─ public/                 # 静态资源（阶段3 前依赖后端代理 /static）
└─ src/
   ├─ main.ts
   ├─ App.vue              # 根组件：路由出口 + 全局 toast
   ├─ env.d.ts
   ├─ router/index.ts      # 路由定义（阶段3 增加登录/鉴权守卫）
   ├─ styles/
   │  ├─ global.css        # 原样保留
   │  ├─ index.css / sign_front.css / admin_dashboard.css
   │  ├─ admin_editor.css / admin_fonts.css / admin_records.css
   ├─ api/
   │  └─ index.ts          # 阶段1-2：原 Flask API 形状；阶段3：inkflow-go API（包络解包 + JWT + 分页）
   ├─ engine/              # 纯逻辑模块（照搬，与框架无关）
   │  ├─ ruleEngine.ts     # 9 类规则引擎（阶段1 先并入组件，阶段2 提取）
   │  ├─ canvasRenderer.ts # 手写笔迹/复选框/纸张纹理绘制
   │  └─ fonts.ts          # @font-face 注入
   └─ views/
      ├─ Home.vue          # 模板列表
      ├─ SignFront.vue     # 签署页（表单 + 画布预览 + 规则引擎 + 生成下载）
      ├─ AdminDashboard.vue# 仪表盘（统计 + 导入）
      ├─ AdminEditor.vue   # 模板编辑器（Fabric.js 画布 + 控件 + 规则管理）
      ├─ AdminFonts.vue    # 字体管理器
      ├─ AdminRecords.vue  # 签署记录
      ├─ AdminLogin.vue    # 登录页（仅阶段3）
      └─ AdminSettings.vue # 手写设置页（仅阶段3）
```

## 4. 三阶段转换流程（每个页面依次执行）

### 阶段 1：照搬

- HTML 结构原样复制为 Vue 模板（仅做 Vue 语法最小必要转换：`onclick` → `@click`、`onchange` → `@change`、`style="display:none"` 等属性保留）。
- CSS 原样复制到 `src/styles/` 并全局引入。
- JS 原样放入组件的 `onMounted` / 事件处理器，`getElementById`、`innerHTML` 等 DOM 操作照旧使用。
- 页面在阶段 1 即可运行（业务逻辑零改动）。

### 阶段 2：Vue 化

- 将 DOM 操作改写为 Vue 响应式状态：`ref` / `reactive` + `v-for` / `v-if` / `@click` / `:style`。
- 纯逻辑（Fabric 编辑器初始化、9 类规则引擎、手写绘制、字体注入）提取到 `src/engine/` 与 `src/composables/`，逐函数等价搬运，不改变行为。
- 转换前后行为对照：控件列表、属性面板、规则列表/模态框、画布交互、预览绘制、Toast 提示全部一致。

### 阶段 3：API 改造（最后一步）

统一切换到 inkflow-go 后端，仅改动 `src/api/` 与必要的字段映射，业务逻辑不变：

| 原 Flask API | inkflow-go API | 差异 |
|--------------|----------------|------|
| `GET /api/templates` 返回数组 | `GET /api/templates?page=&page_size=&keyword=` 返回 `{items,total,page,page_size}` | 分页包络 |
| `POST /api/templates` `{name}` | 同，返回 `{id}` | `data` 包络 |
| `GET /api/templates/{id}` `bg_image_url` | `bg_image`（相对路径） | 字段名 + 图片前缀 `/static/{bg_image}` |
| `PUT /api/templates/{id}` `{bg_image_url,width,height,controls,rules}` | `{bg_image,width,height,controls,rules,handwriting}`；控件字段 camelCase（`fontSize`,`fontFamily`,`previewText`,`checkSize`），规则 `{id,type,name,target,config}` config 为 snake_case | 结构差异 |
| `POST /api/templates/{id}/upload` | 同，接受 png/jpg/jpeg/pdf，返回 `{bg_image}` | 返回字段 |
| `POST /api/templates/{id}/sign` `{fields,text_layer_data_url}` | `{fields_data,effect_preset,text_layer_data}` | 字段名 + effect_preset |
| `GET /api/records` 数组 | `GET /api/records?page=&page_size=` 分页 | 分页包络 |
| `GET /api/fonts` | 同（`display_name`,`file`→`filename`） | 字段名 |
| `GET /api/admin/stats` | 同（`fonts_count`→`font_count`） | 字段名 |
| 无鉴权 | `POST /api/auth/login` + JWT Bearer；管理页需登录 | 新增登录页 + 路由守卫 |
| 无设置 | `GET/PUT /api/settings/handwriting` | 新增设置页（可选） |

- Vite 代理目标从 `http://localhost:5000` 改为 `http://localhost:8080`。
- 图片 URL：模板背景图 `bg_image` 以 `/static/` 前缀访问；输出图 `/static/output/...`。

## 5. 数据流

- **Home**：`api.listTemplates()` → 卡片列表；删除 → `api.deleteTemplate(id)`。
- **SignFront**：`api.getTemplate(id)` → 构建动态表单（含规则合并）→ 输入变化触发 `ruleEngine.applyAllRules` + `canvasRenderer.renderPreview` → 提交时 `api.signTemplate(id, {fields_data, effect_preset, text_layer_data})`。
- **AdminEditor**：Fabric.js 画布管理控件对象；控件/规则状态在 `ref`/`reactive` 中镜像；保存 → `api.updateTemplate`。
- **AdminFonts / AdminRecords / AdminDashboard**：对应 API 读写，交互与原版一致。

## 6. 错误处理与一致性

- 网络失败 / 非 2xx → 原版 Toast/alert 行为保留。
- 规则引擎校验错误信息文案与原版一致。
- 每个页面在阶段 1→2→3 各节点保持可运行，可作为回滚点。

## 7. 测试与验证

- `npm run dev` 启动 Vite，手动走通各页面核心流程。
- 阶段 1-2 对接 Flask（`python app.py`，端口 5000）验证逻辑一致。
- 阶段 3 对接 inkflow-go（`inkflow.exe`，端口 8080）验证 API 适配。
- 验证点：
  - Home：列表/创建/删除/跳转签署。
  - SignFront：默认值、必填、校验、互斥/组互斥/触发/值同步/算术/自动填充、预览绘制、生成下载。
  - AdminEditor：底图上传、控件添加/属性编辑/删除、对齐吸附、缩放、规则增删改、保存/导出。
  - AdminFonts：上传/重命名/删除/预览。
  - AdminRecords：列表/详情/图片预览/下载/删除。
  - AdminLogin：登录/登出/路由守卫（阶段3）。