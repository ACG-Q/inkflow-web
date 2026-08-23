# AdminEditor 拖动功能重新制作 — 设计方案

日期：2026-08-21

## 背景 / 问题

当前 `AdminEditor.vue` 的「拖动」通过直接修改 `canvas.viewportTransform` 平移整个 fabric 视口
（`onWindowMouseMove`，AdminEditor.vue:756-765）。该实现与预期不符：用户期望的不是「平移视图」，
而是把**整块画板（`.canvas-container`，即承载底图 + 所有控件的画布板本身）当作桌面上的一张纸**，
用鼠标抓住它在滚动区里自由移动，并可移出可视区后用滚动查看其余部分。

## 目标

- 拖动 = 移动画板实体（DOM 位移），而非平移 fabric 视口。
- 拖动时底图 + 所有控件作为一个整体一起移动（因为它们都在同一块 canvas 内）。
- 缩放仍由 fabric `viewportTransform` 的 scale 部分控制（画板尺寸随之变化），与拖动正交、互不干扰。
- 画板可超出滚动区，出现滚动条后可滚动查看其余部分。
- 触发方式保持不变：抓手工具 / 空格 / Alt / 中键。

## 方案（方案 A：DOM 位移画板元素）

### 模板结构

`#scrollContainer`（overflow:auto，作为「窗口」）内新增一层「桌面」(`#deskSurface`)，画板绝对定位于其中：

```
#scrollContainer (overflow-auto)
  #deskSurface (position: relative; 尺寸 >= 视口，例如 min 200%)
    boardEl (position: absolute; left/top = boardOffset)
      .canvas-container (fabric 生成)
        canvas.lower / canvas.upper
```

- 画板外框 div 加 `ref="boardEl"`，改为 `position:absolute`，由 `boardOffset` 控制 `left/top`。
- `#deskSurface` 给足够大的尺寸，使画板可在其中任意摆放，且滚动容器能在各方向滚动以查看画板。

### 状态

- `boardOffset = reactive({ x: 0, y: 0 })`：画板在桌面内的左上角偏移（屏幕像素）。
- `isDraggingBoard`（沿用 `isPanning` 语义改名）：是否正在拖动画板。
- `dragStartX/Y`、`dragStartOffsetX/Y`：拖动起点。

### 交互逻辑

- `onCanvasMouseDown`（AdminEditor.vue:742）：若触发条件
  （`activeTool==='pan' || evt.altKey || evt.button===1 || isSpacePressed`），
  置 `isDraggingBoard=true`，记录 `dragStartX=evt.clientX`、`dragStartOffsetX=boardOffset.x`（y 同），
  设 `canvas.defaultCursor='grabbing'`、`canvas.selection=false`。
- `onWindowMouseMove`（AdminEditor.vue:756）：若 `isDraggingBoard`，
  `dx=evt.clientX-dragStartX`，`dy=...`；
  `boardOffset.x = dragStartOffsetX + dx`（y 同）。**不再修改 `canvas.viewportTransform`**。
- `onWindowMouseUp`（AdminEditor.vue:767）：置 `isDraggingBoard=false`，恢复 cursor / selection。

### 缩放联动

- `fitToWidth` / `applyZoom(1.0)` 后将 `boardOffset` 重置为居中值（基于 deskSurface 与画板尺寸重新计算），
  并同步 `scrollContainer` 的初始滚动位置使画板居中可见。

### 删除项

- 原 `lastVpt` 变量及 `onWindowMouseMove` 中对其的 `viewportTransform` 平移逻辑。

## 验证

1. `npx vue-tsc --noEmit` 通过、`npm run build` 成功、既有 `npx vitest run` 通过。
2. 浏览器（注入 mock + SPA 导航）：
   - 切换到抓手工具 / 按住空格 / Alt / 中键拖动 → 整块画板（底图+控件）一起移动，手感顺滑。
   - 拖出可视区 → 滚动容器出现滚动条 → 滚动可查看画板其余部分。
   - 编辑模式下点中控件拖动 → 仅移动该控件，画板不动（不影响现有控件拖动）。
   - `fitToWidth` / `1:1` → 画板重新居中。
   - 缩放（Ctrl+滚轮）仍正常，且缩放后拖动画板不受破坏。

## 不做（YAGNI）

- 不引入无限画布 / 视野变换库。
- 不改动缩放（Ctrl+滚轮）与控件拖动（编辑模式）的既有行为，仅替换「拖动平移画板」的实现。
