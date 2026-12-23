<template>
  <div class="ink-editor-root">
    <header class="ink-editor-bar">
      <div class="ink-editor-bar-left">
        <InkBackButton fallback="/admin/templates" />
        <div class="ink-editor-bar-title">
          <h2>协议模板配置终端</h2>
          <InkBadge tone="paper">{{ pages.length > 1 ? `多页 · ${pages.length} 页` : 'v3.0 规则引擎' }}</InkBadge>
        </div>
      </div>
      <label class="sr-only" for="templateNameInput">模板名称</label>
      <Input id="templateNameInput" v-model="templateName" class="ink-editor-name" placeholder="未命名协议" />
      <div class="ink-editor-bar-right">
        <InkTooltip text="导出当前模板为 ZIP">
          <Button variant="outline" size="sm" aria-label="导出模板" @click="exportTemplate">
            <Icon name="download" :size="14" />
            <span class="hide-sm">导出模板</span>
            <span class="ink-sm-only">导出</span>
          </Button>
        </InkTooltip>
        <InkTooltip text="保存模板与控件配置">
          <Button size="sm" aria-label="保存模板" @click="saveTemplate">
            <Icon name="save" :size="14" />
            <span class="hide-sm">保存模板</span>
            <span class="ink-sm-only">保存</span>
          </Button>
        </InkTooltip>
      </div>
    </header>

    <div class="ink-editor-mobile-bar">
      <button
        type="button"
        class="ink-mobile-tab"
        :class="{ active: leftSidebarOpen }"
        @click="leftSidebarOpen = !leftSidebarOpen; propsVisible = false; controlListVisible = false; rulesPanelVisible = false"
      >
        <Icon name="image" :size="14" />
        画板与控件
      </button>
      <button
        type="button"
        class="ink-mobile-tab"
        :class="{ active: controlListVisible }"
        @click="leftSidebarOpen = false; toggleControlList()"
      >
        <Icon name="list" :size="14" />
        控件列表
      </button>
      <button
        type="button"
        class="ink-mobile-tab"
        :class="{ active: rulesPanelVisible }"
        @click="leftSidebarOpen = false; toggleRulesPanel()"
      >
        <Icon name="sliders" :size="14" />
        规则管理
      </button>
    </div>

    <div class="ink-editor-body">
      <div v-if="leftSidebarOpen" class="ink-editor-scrim" @click="leftSidebarOpen = false"></div>
      <aside class="ink-editor-side" :class="{ open: leftSidebarOpen }">
        <InkTooltip text="关闭画板面板">
          <button
            type="button"
            class="ink-sheet-close"
            aria-label="关闭画板面板"
            @click="leftSidebarOpen = false"
          >
            <Icon name="x" :size="16" />
          </button>
        </InkTooltip>

        <section class="ink-side-section">
          <div class="ink-side-section-head">
            <h3><Icon name="layers" :size="13" /> 页面管理</h3>
            <InkBadge tone="outline">{{ pages.length }} 页</InkBadge>
          </div>
          <div class="ink-editor-pages" role="listbox" aria-label="模板页面列表">
            <div
              v-for="(page, idx) in pages"
              :key="pageKey(page, idx)"
              class="ink-editor-page-card"
              :class="{ active: activePageIndex === idx }"
              role="option"
              :aria-selected="activePageIndex === idx"
              tabindex="0"
              @click="switchEditorPage(idx)"
              @keydown.enter.prevent="switchEditorPage(idx)"
              @keydown.space.prevent="switchEditorPage(idx)"
            >
              <div class="ink-editor-page-thumb">
                <img v-if="page.bg_image_url" :src="page.bg_image_url" :alt="`第 ${idx + 1} 页缩略图`" />
                <span v-else class="ink-editor-page-thumb-empty"><Icon name="image" :size="18" /></span>
              </div>
              <div class="ink-editor-page-meta">
                <span class="ink-editor-page-index">第 {{ idx + 1 }} 页</span>
                <span class="ink-editor-page-name">{{ page.name || `第 ${idx + 1} 页` }}</span>
                <span class="ink-editor-page-count">{{ pageControlCount(idx) }} 个控件</span>
              </div>
              <InkTooltip v-if="pages.length > 1" :text="`删除第 ${idx + 1} 页`">
                <button
                  type="button"
                  class="ink-editor-page-del"
                  :aria-label="`删除第 ${idx + 1} 页`"
                  @click.stop="deletePage(idx)"
                >
                  <Icon name="trash" :size="13" />
                </button>
              </InkTooltip>
            </div>
          </div>
        </section>

        <section class="ink-side-section">
          <h3><Icon name="image" :size="13" /> 画板底图</h3>
          <input type="file" id="fileInput" accept=".pdf,image/*" class="hidden" aria-label="选择画板底图文件" @change="onFileChange" />
          <input ref="appendFileInput" type="file" accept=".pdf,image/*" class="hidden" aria-label="选择追加页面文件" @change="onAppendFileChange" />
          <div class="grid gap-2">
            <InkTooltip :text="selectedFile ? '重新选择替换全部页面的底图文件' : '选择 PDF 或图片替换全部页面'">
              <Button variant="outline" size="sm" class="w-full justify-start" @click="triggerFileInput">
                <Icon name="folder" :size="15" />
                <span>{{ selectedFile ? '重新选择文件' : '选择底图文件' }}</span>
              </Button>
            </InkTooltip>
            <InkTooltip :text="selectedFile ? '上传所选底图并替换全部页面' : '请先选择画板底图文件'">
              <Button size="sm" class="w-full justify-start" :disabled="!selectedFile" @click="onUpload">
                <Icon name="upload" :size="15" />
                <span>上传并替换全部</span>
              </Button>
            </InkTooltip>
            <InkTooltip text="上传 PDF 或图片，追加到现有页面末尾并保留现有控件">
              <Button variant="outline" size="sm" class="w-full justify-start" @click="triggerAppendFileInput">
                <Icon name="plus" :size="15" />
                <span>追加页面</span>
              </Button>
            </InkTooltip>
          </div>
          <p v-if="selectedFile" class="ink-file-chip m-0" :title="selectedFile.name">{{ selectedFile.name }}</p>
          <p class="ink-side-hint">PDF 会自动拆分为多页，图片作为单页；追加页面不会影响已有控件。</p>
        </section>

        <section class="ink-side-section">
          <h3><Icon name="plus" :size="13" /> 添加控件</h3>
          <InkTooltip text="在画板添加文本输入控件">
            <Button variant="outline" size="sm" class="w-full justify-start" @click="addControl('textbox')">
              <Icon name="type" :size="15" />
              <span>文本框</span>
            </Button>
          </InkTooltip>
          <InkTooltip text="在画板添加勾选框控件">
            <Button variant="outline" size="sm" class="w-full justify-start" @click="addControl('checkbox')">
              <Icon name="check-square" :size="15" />
              <span>复选框</span>
            </Button>
          </InkTooltip>
        </section>

        <section class="ink-side-section">
          <h3><Icon name="sliders" :size="13" /> 编辑器设置</h3>
          <div class="flex h-[38px] cursor-pointer items-center justify-between px-1">
            <span class="text-sm text-[var(--ink-ink)]">自动对齐吸附</span>
            <Switch aria-label="自动对齐吸附" :model-value="enableSnapping" @update:model-value="(v: boolean) => (enableSnapping = v)" />
          </div>
        </section>

        <section class="ink-side-section">
          <h3><Icon name="list" :size="13" /> 工作面板</h3>
          <div class="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              :class="controlListVisible ? 'border-[var(--ink-green-700)] bg-[var(--ink-green-50)] text-[var(--ink-green-700)]' : ''"
              @click="leftSidebarOpen = false; toggleControlList()"
            >
              <Icon name="list" :size="14" />
              控件列表
            </Button>
            <Button
              variant="outline"
              size="sm"
              :class="rulesPanelVisible ? 'border-[var(--ink-green-700)] bg-[var(--ink-green-50)] text-[var(--ink-green-700)]' : ''"
              @click="leftSidebarOpen = false; toggleRulesPanel()"
            >
              <Icon name="sliders" :size="14" />
              规则管理
            </Button>
          </div>
        </section>

        <details class="ink-help-box">
          <summary class="ink-help-summary">
            <Icon name="info" :size="13" /> 使用说明（5 条）
          </summary>
          <div class="ink-help-body">
            <p><b>1.</b> 上传协议底图（支持 PDF 自动分页 / PNG / JPG，可继续追加页面）</p>
            <p><b>2.</b> 在页面管理切换页面，添加文本框或复选框并拖拽到合适位置</p>
            <p><b>3.</b> 点击控件编辑属性（字体、大小、占位文字）</p>
            <p><b>4.</b> 开启「必填」「签署日期」等规则</p>
            <p><b>5.</b> 点击保存，模板即可用于签署</p>
            <p class="my-2 border-t border-[var(--ink-line)] pt-2"><kbd>Ctrl</kbd> + 滚轮 缩放画布</p>
            <p><kbd>Alt</kbd> 按住拖拽平移画布</p>
            <p><kbd>Del</kbd> 快速删除选中控件</p>
          </div>
        </details>
      </aside>

      <div class="ink-editor-stage">
        <div class="ink-editor-canvas" id="scrollContainer" ref="scrollContainer">
          <div
            v-if="loadPhase !== 'ready' && loadPhase !== 'idle' && loadPhase !== 'error'"
            class="absolute inset-0 z-50 flex items-center justify-center bg-[var(--ink-paper)]/85 backdrop-blur-sm"
            role="status"
          >
            <div class="flex flex-col items-center gap-3 text-[var(--ink-ink-2)]">
              <div class="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
              <span class="text-sm font-medium">{{ loadPhaseLabel }}</span>
            </div>
          </div>
          <div
            v-if="loadPhase === 'error'"
            class="absolute inset-0 z-50 flex items-center justify-center bg-[var(--ink-paper)]/85 backdrop-blur-sm"
          >
            <div class="flex flex-col items-center gap-3 text-center">
              <div class="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <Icon name="alert" :size="24" />
              </div>
              <p class="text-sm text-destructive">{{ loadError || '加载失败' }}</p>
              <Button variant="outline" size="sm" @click="init()">重试</Button>
            </div>
          </div>
          <div
            ref="boardEl"
            class="absolute h-fit w-fit rounded-md border border-[var(--ink-line)] bg-white leading-none shadow-[0_18px_44px_-26px_rgba(24,37,29,0.45)]"
            :style="{ left: boardOffset.x + 'px', top: boardOffset.y + 'px' }"
          >
            <canvas ref="canvasEl"></canvas>
          </div>
        </div>

        <div v-if="pages.length" class="ink-editor-pagebar" role="navigation" aria-label="页面上下文">
          <div class="ink-editor-pagebar-nav">
            <button
              type="button"
              class="ink-canvas-nav-btn"
              :disabled="activePageIndex <= 0"
              aria-label="上一页"
              @click="switchEditorPage(activePageIndex - 1)"
            >
              <Icon name="chevron-left" :size="15" />
            </button>
            <span class="ink-editor-pagebar-index">第 {{ activePageIndex + 1 }} / {{ pages.length }} 页</span>
            <button
              type="button"
              class="ink-canvas-nav-btn"
              :disabled="activePageIndex >= pages.length - 1"
              aria-label="下一页"
              @click="switchEditorPage(activePageIndex + 1)"
            >
              <Icon name="chevron-right" :size="15" />
            </button>
          </div>
          <label class="sr-only" for="activePageNameInput">当前页名称</label>
          <input
            v-if="activePage"
            id="activePageNameInput"
            v-model="activePage.name"
            class="ink-editor-pagebar-name"
            placeholder="页面名称"
            maxlength="30"
            title="点击重命名页面"
            aria-label="当前页名称"
          />
          <div v-if="pages.length > 1" class="ink-editor-pagebar-tabs" role="tablist" aria-label="页面切换">
            <button
              v-for="(page, idx) in pages"
              :key="pageKey(page, idx)"
              type="button"
              role="tab"
              class="ink-editor-pagebar-tab"
              :class="{ active: activePageIndex === idx }"
              :aria-selected="activePageIndex === idx"
              :aria-label="`切换到第 ${idx + 1} 页`"
              @click="switchEditorPage(idx)"
            >
              {{ idx + 1 }}
            </button>
          </div>
        </div>

        <div class="ink-editor-floating">
          <div class="flex items-center rounded-lg bg-[var(--ink-paper)] p-0.5" role="group" aria-label="编辑工具">
            <InkTooltip text="编辑模式（拖动控件）">
              <Button
                variant="ghost"
                size="sm"
                :class="{ 'bg-[var(--ink-surface)] text-primary shadow-sm': effectiveTool === 'edit' }"
                aria-label="编辑模式"
                @click="activeTool = 'edit'"
              >
                <Icon name="mouse-pointer" :size="15" /><span class="max-lg:hidden">编辑</span>
              </Button>
            </InkTooltip>
            <InkTooltip text="拖动模式（平移画布）">
              <Button
                variant="ghost"
                size="sm"
                :class="{ 'bg-[var(--ink-surface)] text-primary shadow-sm': effectiveTool === 'pan' }"
                aria-label="拖动模式"
                @click="activeTool = 'pan'"
              >
                <Icon name="hand" :size="15" /><span class="max-lg:hidden">拖动</span>
              </Button>
            </InkTooltip>
          </div>
          <div class="mx-1 h-[22px] w-px bg-[var(--ink-line)]"></div>
          <div class="flex items-center gap-1">
            <InkTooltip text="缩小">
              <Button variant="ghost" size="icon-sm" aria-label="缩小" @click="zoomOut">
                <Icon name="zoom-out" :size="15" />
              </Button>
            </InkTooltip>
            <span class="min-w-[44px] text-center text-xs font-semibold text-[var(--ink-ink)] tabular-nums">{{ zoomPercent }}</span>
            <InkTooltip text="放大">
              <Button variant="ghost" size="icon-sm" aria-label="放大" @click="zoomIn">
                <Icon name="zoom-in" :size="15" />
              </Button>
            </InkTooltip>
          </div>
          <div class="mx-1 h-[22px] w-px bg-[var(--ink-line)]"></div>
          <InkTooltip text="适应宽度">
            <Button variant="ghost" size="sm" class="max-sm:hidden" aria-label="适应宽度" @click="fitToWidth">
              <Icon name="maximize" :size="15" /><span>适应宽度</span>
            </Button>
          </InkTooltip>
          <InkTooltip text="1:1 原始比例">
            <Button variant="ghost" size="sm" class="max-sm:hidden" aria-label="1:1缩放" @click="resetZoom">
              <Icon name="scan" :size="15" /><span>1:1</span>
            </Button>
          </InkTooltip>
        </div>
      </div>

      <div v-if="propsVisible" class="ink-editor-scrim" @click="propsVisible = false"></div>

      <aside id="propsPanel" v-show="propsVisible" class="ink-editor-props" :class="{ open: propsVisible }">
        <InkTooltip text="关闭属性面板">
          <button
            type="button"
            class="ink-sheet-close"
            aria-label="关闭属性面板"
            @click="propsVisible = false"
          >
            <Icon name="x" :size="16" />
          </button>
        </InkTooltip>
        <div class="flex items-center justify-between border-b border-[var(--ink-line)] pb-3">
          <h3 class="flex items-center gap-2 text-[15px] font-semibold text-[var(--ink-ink)]">
            <Icon name="sliders" :size="16" /> 控件属性
          </h3>
          <InkTooltip text="关闭属性面板">
            <button
              type="button"
              class="ink-props-close"
              aria-label="关闭属性面板"
              @click="propsVisible = false"
            >
              <Icon name="x" :size="16" />
            </button>
          </InkTooltip>
        </div>

        <div class="ink-prop-section">
          <h4>基础</h4>
          <label class="flex flex-col gap-1.5 text-xs text-[var(--ink-ink-2)]">
            <span class="font-medium">映射 ID（后端关联 Key）</span>
            <Input id="propId" placeholder="例如: user_name" v-model="propsState.id" class="h-[34px] bg-card" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-[var(--ink-ink-2)]">
            <span class="font-medium">字段标签（提示文本）</span>
            <Input id="propLabel" placeholder="例如: 甲方签名处" v-model="propsState.label" class="h-[34px] bg-card" />
          </label>
        </div>

        <div v-if="showTextProps" id="textGroup" class="ink-prop-section">
          <h4>文本样式</h4>
          <label class="flex flex-col gap-1.5 text-xs text-[var(--ink-ink-2)]">
            <span class="font-medium">字体大小 (px)</span>
            <Input id="propFontSize" type="number" v-model="propsState.fontSize" class="h-[34px] bg-card" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-[var(--ink-ink-2)]">
            <span class="font-medium">预设字体</span>
            <div ref="fontSelectRef" class="font-select relative" @click.stop="toggleFontDropdown">
              <div class="flex h-[34px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--ink-line-2)] bg-card px-2.5 text-sm text-[var(--ink-ink)] transition-colors select-none hover:border-primary">
                <span class="min-w-0 flex-1 truncate">{{ currentFontOpt ? currentFontOpt.text : 'Arial' }}</span>
                <span class="shrink-0 text-sm text-[var(--ink-ink-3)]" :style="currentFontOpt ? { fontFamily: currentFontOpt.fontCss } : undefined">ABC123</span>
                <span class="shrink-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[var(--ink-ink-3)] transition-transform" :class="{ 'rotate-180': fontDropdownOpen }" aria-hidden="true"></span>
              </div>
              <div
                v-if="fontDropdownOpen"
                class="fixed z-[var(--z-toast)] max-h-[260px] overflow-y-auto rounded-lg border border-[var(--ink-line)] bg-[var(--ink-surface)] p-1 shadow-lg"
                role="listbox"
                :style="{ top: fontDropdownPos.top + 'px', left: fontDropdownPos.left + 'px', width: fontDropdownPos.width + 'px' }"
              >
                <button
                  v-for="opt in allFontOptions"
                  :key="opt.value"
                  type="button"
                  role="option"
                  class="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-[var(--ink-ink)] transition-colors hover:bg-[var(--ink-green-50)] hover:text-[var(--ink-green-700)]"
                  :class="{ 'bg-[var(--ink-green-50)] text-[var(--ink-green-700)]': opt.value === propsState.fontFamilyId }"
                  @click="selectFontOption(opt)"
                >
                  <span class="min-w-0 flex-1 truncate">{{ opt.text }}</span>
                  <span class="shrink-0 text-[15px]" :style="{ fontFamily: opt.fontCss }">ABC123</span>
                </button>
              </div>
            </div>
          </label>
          <label id="previewTextGroup" class="flex flex-col gap-1.5 text-xs text-[var(--ink-ink-2)]">
            <span class="font-medium">预览显示文本</span>
            <Input id="propPreviewText" placeholder="在画布上显示的占位文字" v-model="propsState.previewText" class="h-[34px] bg-card" />
          </label>
        </div>

        <div v-else id="checkGroup" class="ink-prop-section">
          <h4>方框</h4>
          <label class="flex flex-col gap-1.5 text-xs text-[var(--ink-ink-2)]">
            <span class="font-medium">方框尺寸</span>
            <Input id="propCheckSize" type="number" v-model="propsState.checkSize" class="h-[34px] bg-card" />
          </label>
        </div>

        <InkTooltip text="移除当前选中的控件">
          <Button variant="outline" size="sm" class="w-full border-destructive text-destructive hover:bg-destructive hover:text-white" @click="deleteSelected">
            <Icon name="trash" :size="15" /> 彻底移除控件
          </Button>
        </InkTooltip>
        <div class="flex items-start gap-2 rounded-[10px] bg-[var(--ink-green-50)] p-2.5 text-xs leading-relaxed text-[var(--ink-ink-2)]">
          <Icon name="alert" :size="15" class="mt-0.5 shrink-0 text-primary" /> 必填、默认值、校验规则请在「规则管理」中配置
        </div>
      </aside>
    </div>

    <div
      v-if="(controlListVisible || rulesPanelVisible)"
      class="fixed inset-0 z-[var(--z-overlay)] bg-black/40 max-sm:block hidden"
      @click="controlListVisible = false; rulesPanelVisible = false"
    ></div>

    <div
      id="controlListPanel"
      v-show="controlListVisible"
      class="draggable-panel absolute z-[var(--z-modal)] min-w-[300px] max-w-[360px] overflow-hidden rounded-xl border border-[var(--ink-line)] bg-[var(--ink-surface)] shadow-lg max-sm:fixed max-sm:bottom-0 max-sm:left-0 max-sm:right-0 max-sm:min-w-0 max-sm:max-w-full max-sm:rounded-b-none max-sm:rounded-t-xl"
      :style="{ left: panelPos.controlList.left + 'px', top: panelPos.controlList.top + 'px' }"
    >
      <div class="flex cursor-grab items-center justify-between border-b border-[var(--ink-line)] bg-[var(--ink-paper)] p-2.5 select-none active:cursor-grabbing" @mousedown="startPanelDrag($event, 'controlList')">
        <span class="flex items-center gap-2 text-sm font-semibold text-[var(--ink-ink)]"><Icon name="list" :size="16" /> 控件列表</span>
        <InkTooltip text="关闭控件列表">
          <Button variant="ghost" size="icon-sm" class="panel-close" aria-label="关闭控件列表面板" @click="controlListVisible = false"><Icon name="x" :size="15" /></Button>
        </InkTooltip>
      </div>
      <div class="max-h-[380px] overflow-y-auto p-2">
        <div v-if="controlsList.length === 0" class="p-4 text-center text-xs text-[var(--ink-ink-3)]">暂无控件，请先添加</div>
        <div v-for="ctrl in controlsList" :key="ctrl.id" class="flex items-center justify-between gap-2 rounded-lg p-2 transition-colors hover:bg-[var(--ink-paper)]">
          <div class="flex min-w-0 flex-col gap-0.5">
            <span class="flex items-center gap-1.5">
              <span class="self-start rounded-full bg-[var(--ink-green-50)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-green-700)]">{{ ctrl.customType === 'textbox' ? '文本框' : '复选框' }}</span>
              <InkBadge v-if="pages.length > 1" tone="paper">第 {{ (ctrl.pageIndex ?? 0) + 1 }} 页</InkBadge>
            </span>
            <span class="max-w-[200px] truncate text-sm font-medium text-[var(--ink-ink)]">{{ ctrl.label }}<span v-if="ctrl.required" class="ml-1.5 rounded bg-destructive/10 px-1 text-[10px] text-destructive">必填</span></span>
            <span class="font-mono text-[11px] text-[var(--ink-ink-3)]">{{ ctrl.id }}</span>
          </div>
          <div class="flex shrink-0 items-center gap-1">
            <InkTooltip text="选中并聚焦">
              <Button variant="ghost" size="icon-sm" aria-label="选中并聚焦" @click="selectControlFromList(ctrl.id)"><Icon name="eye" :size="15" /></Button>
            </InkTooltip>
            <InkTooltip text="删除控件">
              <Button variant="ghost" size="icon-sm" class="text-[var(--ink-ink-3)] hover:bg-destructive/10 hover:text-destructive" aria-label="删除控件" @click="deleteControlFromList(ctrl.id)"><Icon name="trash" :size="15" /></Button>
            </InkTooltip>
          </div>
        </div>
      </div>
    </div>

    <div
      id="rulesPanel"
      v-show="rulesPanelVisible"
      class="draggable-panel absolute z-[var(--z-modal)] min-w-[300px] max-w-[360px] overflow-hidden rounded-xl border border-[var(--ink-line)] bg-[var(--ink-surface)] shadow-lg max-sm:fixed max-sm:bottom-0 max-sm:left-0 max-sm:right-0 max-sm:min-w-0 max-sm:max-w-full max-sm:rounded-b-none max-sm:rounded-t-xl"
      :style="{ left: panelPos.rules.left + 'px', top: panelPos.rules.top + 'px' }"
    >
      <div class="flex cursor-grab items-center justify-between border-b border-[var(--ink-line)] bg-[var(--ink-paper)] p-2.5 select-none active:cursor-grabbing" @mousedown="startPanelDrag($event, 'rules')">
        <span class="flex items-center gap-2 text-sm font-semibold text-[var(--ink-ink)]"><Icon name="sliders" :size="16" /> 规则管理</span>
        <InkTooltip text="关闭规则管理">
          <Button variant="ghost" size="icon-sm" class="panel-close" aria-label="关闭规则管理面板" @click="rulesPanelVisible = false"><Icon name="x" :size="15" /></Button>
        </InkTooltip>
      </div>
      <div class="max-h-[380px] overflow-y-auto p-2">
        <div v-if="rules.length === 0" class="p-4 text-center text-xs text-[var(--ink-ink-3)]">暂无规则，点击下方按钮添加</div>
        <div v-for="rule in rules" :key="rule.id" class="relative mb-2 rounded-lg border border-[var(--ink-line)] p-2.5 transition-colors hover:border-[var(--ink-green-700)] hover:bg-[var(--ink-green-50)]">
          <div class="mb-0.5 text-sm font-semibold text-[var(--ink-ink)]">{{ rule.name || rule.type }}</div>
          <p class="pr-15 text-xs text-[var(--ink-ink-2)]">{{ getRuleDescription(rule) }}</p>
          <div class="absolute top-2 right-2 flex gap-1">
            <InkTooltip text="编辑规则">
              <Button variant="ghost" size="icon-sm" aria-label="编辑规则" @click="openRuleModal(rule.id)"><Icon name="pencil" :size="15" /></Button>
            </InkTooltip>
            <InkTooltip text="删除规则">
              <Button variant="ghost" size="icon-sm" class="text-[var(--ink-ink-3)] hover:bg-destructive/10 hover:text-destructive" aria-label="删除规则" @click="deleteRule(rule.id)"><Icon name="trash" :size="15" /></Button>
            </InkTooltip>
          </div>
        </div>
        <InkTooltip text="为控件添加新的条件规则">
          <Button variant="outline" size="sm" class="w-full border-dashed border-primary text-primary hover:bg-[var(--ink-green-50)] hover:text-primary" @click="openRuleModal()"><Icon name="plus" :size="15" /> 添加规则</Button>
        </InkTooltip>
      </div>
    </div>

    <!-- 规则编辑模态框 -->
    <div v-if="ruleModalOpen" id="ruleModal" class="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-slate-950/55 max-sm:bg-slate-950/70" @click.self="closeRuleModal">
      <div class="flex max-h-[82vh] w-[520px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-2xl bg-card shadow-xl max-sm:w-full max-sm:h-full max-sm:max-w-full max-sm:rounded-none max-sm:max-h-none" role="dialog" aria-modal="true" aria-labelledby="ruleModalTitle">
        <div class="flex items-center justify-between border-b border-border px-4.5 py-3.5">
          <h3 id="ruleModalTitle" class="m-0 text-[15px] font-bold text-foreground">{{ ruleModalTitle }}</h3>
          <InkTooltip text="关闭">
            <Button variant="ghost" size="icon" class="h-11 w-11" aria-label="关闭规则编辑模态框" @click="closeRuleModal"><Icon name="x" /></Button>
          </InkTooltip>
        </div>
        <form @submit.prevent="saveRule">
          <div class="flex flex-col gap-3 overflow-y-auto px-4.5 py-4">
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-foreground">规则类型</label>
              <Select v-model="ruleForm.type" @update:model-value="onRuleTypeChange">
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="选择规则类型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="required">必填规则</SelectItem>
                  <SelectItem value="default_value">默认值规则</SelectItem>
                  <SelectItem value="validation">校验规则</SelectItem>
                  <SelectItem value="mutual_exclusion">互斥规则</SelectItem>
                  <SelectItem value="trigger">触发规则</SelectItem>
                  <SelectItem value="value_sync">值同步规则</SelectItem>
                  <SelectItem value="auto_fill">自动填充规则</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-foreground">规则名称（可选）</label>
              <Input type="text" v-model="ruleForm.name" placeholder="例如：姓名必填、默认勾选同意" class="h-9" />
            </div>

            <!-- 已选控件列表 -->
            <div v-if="selectedControlIds.length > 0" class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-foreground">
                已选控件
                <span class="ml-1 text-muted-foreground font-normal">({{ selectedControlIds.length }}个)</span>
              </label>
              <div class="flex flex-wrap gap-1.5 rounded-lg bg-muted p-2.5">
                <span v-for="cid in selectedControlIds" :key="cid" class="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-xs text-foreground">
                  {{ controlsList.find(c => c.id === cid)?.label || cid }}
                  <button type="button" class="ml-0.5 text-muted-foreground hover:text-destructive" @click="removeSelectedControl(cid)">&times;</button>
                </span>
              </div>
            </div>

            <div v-if="controlsList.length === 0 && ruleForm.type !== 'auto_fill'" class="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              请先添加至少一个控件
            </div>

            <template v-else>
              <!-- 必填规则 -->
              <div v-if="ruleForm.type === 'required'" class="flex flex-col gap-1.5">
                <label class="text-xs font-medium text-foreground">目标控件 (设为必填)</label>
                <Select v-model="ruleForm.requiredTarget">
                  <SelectTrigger class="w-full">
                    <SelectValue placeholder="选择控件" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem v-for="c in textControls" :key="c.id" :value="c.id">{{ c.label || c.id }}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <!-- 默认值规则 -->
              <template v-else-if="ruleForm.type === 'default_value'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件</label>
                  <Select v-model="ruleForm.defaultTarget">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择控件" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">默认值</label>
                  <Select v-if="defaultTargetType === 'checkbox'" v-model="ruleForm.defaultCheckbox">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择默认值" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">勾选</SelectItem>
                      <SelectItem value="false">未勾选</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input v-else type="text" v-model="ruleForm.defaultText" class="h-9" placeholder="默认文本" />
                </div>
              </template>

              <!-- 校验规则 -->
              <template v-else-if="ruleForm.type === 'validation'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件 (文本框)</label>
                  <Select v-model="ruleForm.validationTarget">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择控件" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="c in textControls" :key="c.id" :value="c.id">{{ c.label || c.id }}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">校验类型</label>
                  <Select v-model="ruleForm.validationType">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择校验类型" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">无特殊校验</SelectItem>
                      <SelectItem value="number">数字</SelectItem>
                      <SelectItem value="phone">手机号</SelectItem>
                      <SelectItem value="idcard">身份证</SelectItem>
                      <SelectItem value="regex">自定义正则</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="flex flex-col gap-1.5"><label class="text-xs font-medium text-foreground">最小长度</label><Input type="number" v-model="ruleForm.minLength" class="h-9" /></div>
                <div class="flex flex-col gap-1.5"><label class="text-xs font-medium text-foreground">最大长度</label><Input type="number" v-model="ruleForm.maxLength" class="h-9" /></div>
                <div v-if="ruleForm.validationType === 'regex'" class="flex flex-col gap-1.5"><label class="text-xs font-medium text-foreground">正则表达式</label><Input type="text" v-model="ruleForm.pattern" class="h-9" /></div>
              </template>

              <!-- 互斥规则 -->
              <div v-else-if="ruleForm.type === 'mutual_exclusion'" class="flex flex-col gap-1.5">
                <label class="text-xs font-medium text-foreground">互斥控件组 (勾选需要互斥的控件，至少选2个)</label>
                <div class="flex flex-col gap-1.5 rounded-lg bg-muted p-2.5">
                  <label v-for="c in checkboxControls" :key="c.id" class="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                    <input type="checkbox" :value="c.id" v-model="ruleForm.mutexTargets" class="h-4 w-4 accent-primary" />
                    <span>{{ c.label || c.id }} ({{ c.id }})</span>
                  </label>
                </div>
                <label class="text-xs font-medium text-foreground">默认选中项 (签署页初始自动勾选，可留空)</label>
                <Select v-model="ruleForm.mutexDefault">
                  <SelectTrigger class="w-full">
                    <SelectValue placeholder="不预设" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">— 不预设 —</SelectItem>
                    <SelectItem v-for="c in controlsList.filter(x => x.customType === 'checkbox' && ruleForm.mutexTargets.includes(x.id))" :key="c.id" :value="c.id">{{ c.label || c.id }} ({{ c.id }})</SelectItem>
                  </SelectContent>
                </Select>
                <p v-if="controlsList.filter(x => x.customType === 'checkbox' && ruleForm.mutexTargets.includes(x.id)).length === 0" class="text-xs text-muted-foreground">需在互斥组中包含至少一个复选框控件才可设置默认选中项</p>
              </div>

              <!-- 触发规则 -->
              <template v-else-if="ruleForm.type === 'trigger'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">源控件</label>
                  <Select v-model="ruleForm.triggerSource">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择控件" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">条件</label>
                  <Select v-model="ruleForm.triggerCondition">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择条件" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="checked">复选框勾选时</SelectItem>
                      <SelectItem value="notEmpty">文本框内容非空时</SelectItem>
                      <SelectItem value="valueEqual">值等于</SelectItem>
                    </SelectContent>
                  </Select>
                  <div v-if="ruleForm.triggerCondition === 'valueEqual'" class="flex flex-col gap-1.5">
                    <label class="text-xs font-medium text-foreground">比较值</label>
                    <Input type="text" v-model="ruleForm.triggerValue" class="h-9" />
                  </div>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">动作</label>
                  <Select v-model="ruleForm.triggerAction">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择动作" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="show">显示目标控件</SelectItem>
                      <SelectItem value="hide">隐藏目标控件</SelectItem>
                      <SelectItem value="enable">启用目标控件</SelectItem>
                      <SelectItem value="disable">禁用目标控件</SelectItem>
                      <SelectItem value="clear">清空目标控件值</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件</label>
                  <Select v-model="ruleForm.triggerTarget">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择控件" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </template>

              <!-- 值同步规则 -->
              <template v-else-if="ruleForm.type === 'value_sync'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">源控件</label>
                  <Select v-model="ruleForm.syncSource">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择控件" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }} ({{ c.customType === 'textbox' ? '文本' : '复选' }})</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件</label>
                  <Select v-model="ruleForm.syncTarget">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择控件" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }} ({{ c.customType === 'textbox' ? '文本' : '复选' }})</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">方向</label>
                  <Select v-model="ruleForm.syncDirection">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择方向" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="one_way">单向（源→目标）</SelectItem>
                      <SelectItem value="two_way">双向（互相同步）</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div v-if="syncHasTextbox" class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">变换表达式</label>
                  <Select v-model="ruleForm.syncTransform">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择变换" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">无变换</SelectItem>
                      <SelectItem value="add(1)">加 1</SelectItem>
                      <SelectItem value="add(0.01)">加 0.01</SelectItem>
                      <SelectItem value="multiply(1.1)">乘以 1.1</SelectItem>
                      <SelectItem value="multiply(0.9)">乘以 0.9</SelectItem>
                      <SelectItem value="custom">自定义表达式</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    v-if="ruleForm.syncTransform === 'custom'"
                    type="text"
                    v-model="ruleForm.syncTransformCustom"
                    placeholder="例如: multiply(2) 或 add(5)"
                    class="h-9"
                  />
                </div>
              </template>

              <!-- 自动填充规则 -->
              <template v-else-if="ruleForm.type === 'auto_fill'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件 (文本框)</label>
                  <Select v-model="ruleForm.fillTarget">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择控件" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="c in textControls" :key="c.id" :value="c.id">{{ c.label || c.id }}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">填充源</label>
                  <Select v-model="ruleForm.fillSource">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择填充源" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="system.date">当前日期</SelectItem>
                      <SelectItem value="system.time">当前时间</SelectItem>
                      <SelectItem value="system.datetime">当前日期时间</SelectItem>
                      <SelectItem value="system.year">当前年份</SelectItem>
                      <SelectItem value="system.month">当前月份</SelectItem>
                      <SelectItem value="system.day">当前日期（日）</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">格式</label>
                  <Select v-model="ruleForm.fillFormat">
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="选择格式" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="YYYY-MM-DD">YYYY-MM-DD (2025-01-01)</SelectItem>
                      <SelectItem value="YYYY年MM月DD日">YYYY年MM月DD日 (2025年01月01日)</SelectItem>
                      <SelectItem value="HH:mm:ss">HH:mm:ss (14:30:00)</SelectItem>
                      <SelectItem value="YYYY-MM-DD HH:mm:ss">完整日期时间</SelectItem>
                      <SelectItem value="MM/DD/YYYY">MM/DD/YYYY (01/01/2025)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </template>
            </template>
          </div>

          <div class="flex justify-end gap-2.5 border-t border-border px-4.5 py-3">
            <InkTooltip text="放弃修改并关闭">
              <Button type="button" variant="outline" @click="closeRuleModal">取消</Button>
            </InkTooltip>
            <InkTooltip text="保存规则设置">
              <Button type="submit">保存</Button>
            </InkTooltip>
          </div>
        </form>
      </div>
    </div>

    <!-- 右键菜单 -->
    <Teleport to="body">
      <div v-if="contextMenu.visible" data-context-menu class="fixed z-[var(--z-toast)] min-w-[160px] overflow-hidden rounded-xl border border-border bg-card p-1 shadow-xl"
           :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }"
           @click.stop @contextmenu.prevent>
        <template v-if="contextMenu.hasSelection">
          <div class="px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">规则设置</div>
          <!-- 文本框规则 -->
          <template v-if="contextMenu.hasTextbox">
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleRequired')">
              <Icon name="alert" :size="15" /> 必填
            </button>
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleDefault')">
              <Icon name="pencil" :size="15" /> 默认值
            </button>
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleValidation')">
              <Icon name="check" :size="15" /> 校验
            </button>
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleTrigger')">
              <Icon name="eye" :size="15" /> 触发
            </button>
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleSync')">
              <Icon name="arrow-right" :size="15" /> 值同步
            </button>
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleAutoFill')">
              <Icon name="file-check" :size="15" /> 自动填充
            </button>
          </template>
          <!-- 复选框规则 -->
          <template v-if="contextMenu.hasCheckbox && !contextMenu.hasTextbox">
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleDefault')">
              <Icon name="pencil" :size="15" /> 默认值
            </button>
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleMutex')">
              <Icon name="check-square" :size="15" /> 互斥
            </button>
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleTrigger')">
              <Icon name="eye" :size="15" /> 触发
            </button>
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleSync')">
              <Icon name="arrow-right" :size="15" /> 值同步
            </button>
          </template>
          <!-- 混合选中：只显示通用规则 -->
          <template v-if="contextMenu.hasTextbox && contextMenu.hasCheckbox">
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleDefault')">
              <Icon name="pencil" :size="15" /> 默认值
            </button>
            <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('ruleTrigger')">
              <Icon name="eye" :size="15" /> 触发
            </button>
          </template>
          <div class="my-1 h-px bg-border"></div>
          <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-destructive transition-colors hover:bg-destructive/10" @click="contextMenuAction('delete')">
            <Icon name="trash" :size="15" /> 删除
          </button>
        </template>
        <template v-else>
          <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('addTextbox')">
            <Icon name="type" :size="15" /> 添加文本框
          </button>
          <button class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary" @click="contextMenuAction('addCheckbox')">
            <Icon name="check-square" :size="15" /> 添加复选框
          </button>
        </template>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fabric } from 'fabric'
import { api } from '@/api'
import Icon from '@/components/Icon.vue'
import InkBadge from '@/components/ink/InkBadge.vue'
import InkBackButton from '@/components/ink/InkBackButton.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import { calcFitZoom } from '@/components/ink/editorLayout'
import { showToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { escapeCSSString } from '@/utils/css'
import {
  buildEditorPages,
  buildTemplateSavePayload,
  mergeUploadedPages,
  nextTempPageId,
  type EditorPageData,
} from '@/utils/templateEditor'
import type { Rule as TemplateRule, Template, TemplatePage } from '@/types'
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
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const route = useRoute()
const router = useRouter()
const rawId = route.query.id
const initialTemplateId =
  rawId && rawId !== 'null' ? parseInt(String(rawId), 10) : null
let currentTemplateId: number | null = initialTemplateId

const SAVE_REDIRECT_DELAY = 800
const BG_LOAD_TIMEOUT_MS = 10000

type LoadPhase = 'idle' | 'fonts' | 'canvas' | 'background' | 'controls' | 'ready' | 'error'
const loadPhase = ref<LoadPhase>('idle')
const loadError = ref('')

const loadPhaseLabel = computed(() => {
  const labels: Record<LoadPhase, string> = {
    idle: '',
    fonts: '加载字体...',
    canvas: '初始化画布...',
    background: '加载背景图...',
    controls: '放置控件...',
    ready: '',
    error: '',
  }
  return labels[loadPhase.value]
})

interface RuleItem extends TemplateRule {
  targetCtrlType?: string
}
interface ControlListItem {
  id: string
  customType: 'textbox' | 'checkbox'
  label: string
  required: boolean
  pageIndex?: number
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
const pages = ref<EditorPageData[]>([])
const activePageIndex = ref(0)
const activePage = computed(() => pages.value[activePageIndex.value] || pages.value[0])
const appendFileInput = ref<HTMLInputElement | null>(null)
let pageRenderToken = 0
const enableSnapping = ref(true)
const isSpacePressed = ref(false)
const isAltPressed = ref(false)
let originalWidth = 800
let originalHeight = 1100
let currentZoom = 1.0

const boardEl = ref<HTMLElement | null>(null)
const boardOffset = reactive({ x: 0, y: 0 })
let isDraggingBoard = false
const contextMenu = reactive({ visible: false, x: 0, y: 0, hasSelection: false, canvasX: 0, canvasY: 0, hasTextbox: false, hasCheckbox: false })
let dragStartX = 0
let dragStartY = 0
let dragStartOffsetX = 0
let dragStartOffsetY = 0

const rules = ref<RuleItem[]>([])
const editingRuleId = ref<string | null>(null)
const selectedControlIds = ref<string[]>([])
const controlsList = ref<ControlListItem[]>([])
const controlListVisible = ref(false)
const rulesPanelVisible = ref(false)
const leftSidebarOpen = ref(false)
const ruleModalOpen = ref(false)
const ruleModalTitle = ref('添加规则')
const propsVisible = ref(false)
const showTextProps = ref(false)
const selectedFile = ref<File | null>(null)
const activeTool = ref<'edit' | 'pan'>('edit')
const effectiveTool = computed(() => (isSpacePressed.value || isAltPressed.value) ? 'pan' : activeTool.value)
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

watch(activeTool, () => {
  syncToolState()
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
  mutexDefault: '',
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
  fillTarget: '',
  fillSource: 'system.date',
  fillFormat: 'YYYY-MM-DD',
})

const { confirm } = useConfirm()

interface FontOption {
  value: string
  text: string
  fontCss: string
}

const allFontOptions = computed<FontOption[]>(() => [
  ...fontList.value.map(f => ({ value: f.id, text: f.display_name, fontCss: f.display_name })),
  ...builtinFonts.map(f => ({ value: f.id, text: f.name, fontCss: f.id })),
])

const fontSelectRef = ref<HTMLElement | null>(null)
const fontDropdownOpen = ref(false)
const fontDropdownPos = ref({ top: 0, left: 0, width: 0 })

const currentFontOpt = computed(() =>
  allFontOptions.value.find(o => o.value === propsState.fontFamilyId) || null,
)

function toggleFontDropdown() {
  if (fontDropdownOpen.value) {
    fontDropdownOpen.value = false
    return
  }
  const el = fontSelectRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  fontDropdownPos.value = { top: rect.bottom + 4, left: rect.left, width: rect.width }
  fontDropdownOpen.value = true
}

function selectFontOption(opt: FontOption) {
  propsState.fontFamilyId = opt.value
  fontDropdownOpen.value = false
}

function onFontDocMousedown(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (!target.closest('.font-select')) fontDropdownOpen.value = false
}

const textControls = computed(() => controlsList.value.filter(c => c.customType === 'textbox'))
const checkboxControls = computed(() => controlsList.value.filter(c => c.customType === 'checkbox'))
const syncHasTextbox = computed(() => {
  const src = controlsList.value.find(c => c.id === ruleForm.syncSource)
  const tgt = controlsList.value.find(c => c.id === ruleForm.syncTarget)
  return (src?.customType === 'textbox') || (tgt?.customType === 'textbox')
})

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

function syncActivePageControls() {
  const page = activePage.value
  if (!canvas || !page) return
  page.controls = getControlsFromCanvas(canvas, page.id) as EditorPageData['controls']
}

function pageKey(page: EditorPageData, idx: number): string {
  return `editor-page-${page.id}-${idx}`
}

function pageControlCount(idx: number): number {
  if (idx === activePageIndex.value) {
    return controlsList.value.filter(c => (c.pageIndex ?? activePageIndex.value) === idx).length
  }
  return pages.value[idx]?.controls.length ?? 0
}

function syncToolState() {
  if (!canvas) return
  const tool = activeTool.value
  canvas.selection = tool === 'edit'
  canvas.defaultCursor = tool === 'edit' ? 'default' : 'grab'
  canvas.getObjects().forEach((obj) => {
    if ((obj as unknown as EditorControlObject).id === 'guide') return
    const selectable = tool === 'edit'
    obj.set({ selectable, evented: selectable })
  })
  canvas.discardActiveObject()
  canvas.renderAll()
}

function refreshControlList() {
  if (!canvas) return
  const activeIdx = activePageIndex.value
  const activeItems: ControlListItem[] = canvas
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
        pageIndex: activeIdx,
      }
    })
  const list: ControlListItem[] = []
  pages.value.forEach((page, idx) => {
    if (idx === activeIdx) {
      list.push(...activeItems)
      return
    }
    page.controls.forEach((ctrl) => {
      list.push({
        id: ctrl.id,
        customType: ctrl.type,
        label: ctrl.label || '未命名',
        required: !!ctrl.required || rules.value.some(r => r.type === 'required' && r.target === ctrl.id),
        pageIndex: idx,
      })
    })
  })
  controlsList.value = list
}

let _refreshDebounceTimer: ReturnType<typeof setTimeout> | null = null
function debouncedRefreshControlList() {
  if (_refreshDebounceTimer) clearTimeout(_refreshDebounceTimer)
  _refreshDebounceTimer = setTimeout(() => {
    _refreshDebounceTimer = null
    refreshControlList()
  }, 100)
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

function centerBoard() {
  const sc = scrollContainer.value
  const board = boardEl.value
  if (!sc || !board) return
  const boardW = board.offsetWidth
  const boardH = board.offsetHeight
  const topPad = window.innerWidth <= 720 ? 104 : 60
  boardOffset.x = Math.max(0, (sc.clientWidth - boardW) / 2)
  boardOffset.y = Math.max(topPad, (sc.clientHeight - boardH) / 2)
  sc.scrollLeft = 0
  sc.scrollTop = 0
}

function fitToWidth() {
  if (!scrollContainer.value) return
  applyZoom(calcFitZoom(scrollContainer.value.clientWidth, originalWidth))
  nextTick(centerBoard)
}

function createCanvas(w: number, h: number) {
  originalWidth = w
  originalHeight = h
  if (!canvas) {
    const el = canvasEl.value
    if (!el) return
    canvas = setupCanvas(el, w, h, () => enableSnapping.value)
    bindCanvasEvents(canvas)
  } else {
    canvas.discardActiveObject()
    canvas.getObjects().slice().forEach(obj => canvas!.remove(obj))
    canvas.setBackgroundImage(null as unknown as fabric.Image, () => {})
    canvas.setDimensions({ width: w, height: h })
    canvas.setZoom(1)
    currentZoom = 1
    zoomPercent.value = '100%'
  }
  nextTick(centerBoard)
}

async function renderActivePage(opts: { fit?: boolean } = {}) {
  const page = activePage.value
  if (!page) return
  const token = ++pageRenderToken
  bgImageUrl.value = page.bg_image_url || null
  originalWidth = page.width || 800
  originalHeight = page.height || 1000
  createCanvas(originalWidth, originalHeight)
  if (!canvas) return
  if (page.bg_image_url) {
    try {
      await loadBackgroundSafe(page.bg_image_url)
    } catch (err) {
      console.warn('背景图加载失败，使用空白背景', err)
    }
  }
  if (token !== pageRenderToken || !canvas) return
  applyControlsToCanvas(canvas, page.controls)
  applyRulesToControls(canvas, rules.value)
  syncToolState()
  canvas.renderAll()
  if (opts.fit !== false) fitToWidth()
  refreshControlList()
}

async function switchEditorPage(index: number) {
  if (index < 0 || index >= pages.value.length) return
  if (index === activePageIndex.value || loadPhase.value !== 'ready') return
  syncActivePageControls()
  hideProps()
  contextMenu.visible = false
  activePageIndex.value = index
  await renderActivePage()
  leftSidebarOpen.value = false
}

function ruleReferencesControls(rule: RuleItem, ids: Set<string>): boolean {
  if (rule.target && ids.has(rule.target)) return true
  if (rule.source && ids.has(rule.source)) return true
  if (Array.isArray(rule.targets) && rule.targets.some(id => ids.has(id))) return true
  return false
}

async function deletePage(index: number) {
  if (pages.value.length <= 1) {
    showToast('至少保留一页', 'error')
    return
  }
  const page = pages.value[index]
  if (!page) return
  const ok = await confirm(`确定删除第 ${index + 1} 页「${page.name || `第 ${index + 1} 页`}」吗？该页上的控件也会一并移除。`, '删除页面', 'danger')
  if (!ok) return
  const isActive = index === activePageIndex.value
  const removedControls = isActive && canvas
    ? getControlsFromCanvas(canvas, page.id)
    : page.controls
  const removedIds = new Set(removedControls.map(c => c.id))
  if (removedIds.size > 0) {
    rules.value = rules.value.filter(rule => !ruleReferencesControls(rule, removedIds))
  }
  pages.value.splice(index, 1)
  pages.value.forEach((p, i) => { p.page_index = i })
  if (isActive) {
    hideProps()
    activePageIndex.value = Math.min(index, pages.value.length - 1)
    if (loadPhase.value === 'ready') await renderActivePage()
  } else {
    if (index < activePageIndex.value) activePageIndex.value -= 1
    refreshControlList()
  }
  showToast('页面已删除', 'success')
}

async function loadBackgroundSafe(url: string): Promise<void> {
  if (!canvas) return
  await Promise.race([
    loadBackgroundImage(canvas, url),
    new Promise<void>((_, reject) =>
      setTimeout(() => reject(new Error('背景图加载超时')), BG_LOAD_TIMEOUT_MS),
    ),
  ])
}

function resetZoom() {
  applyZoom(1.0)
  nextTick(centerBoard)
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
    isDraggingBoard = true
    if (canvas) {
      canvas.defaultCursor = 'grabbing'
      canvas.selection = false
    }
    dragStartX = evt.clientX
    dragStartY = evt.clientY
    dragStartOffsetX = boardOffset.x
    dragStartOffsetY = boardOffset.y
    if (evt.button === 1) evt.preventDefault()
  }
}

function onWindowMouseMove(evt: MouseEvent) {
  if (!isDraggingBoard) return
  const dx = evt.clientX - dragStartX
  const dy = evt.clientY - dragStartY
  boardOffset.x = dragStartOffsetX + dx
  boardOffset.y = dragStartOffsetY + dy
}

function onWindowMouseUp() {
  isDraggingBoard = false
  if (canvas) {
    canvas.defaultCursor = activeTool.value === 'pan' ? 'grab' : 'default'
    canvas.selection = activeTool.value === 'edit'
  }
}

function getSelectedControlIds(): string[] {
  if (!canvas) return []
  const active = canvas.getActiveObject()
  if (!active) return []
  if ((active as fabric.ActiveSelection).type === 'activeSelection') {
    return (active as fabric.ActiveSelection)
      .getObjects()
      .map((o) => (o as unknown as EditorControlObject).id)
      .filter((id): id is string => !!id)
  }
  const id = (active as unknown as EditorControlObject).id
  return id ? [id] : []
}

function getSelectedControls(): EditorControlObject[] {
  if (!canvas) return []
  const active = canvas.getActiveObject()
  if (!active) return []
  if ((active as fabric.ActiveSelection).type === 'activeSelection') {
    return (active as fabric.ActiveSelection)
      .getObjects()
      .filter((o) => !!(o as unknown as EditorControlObject).id) as unknown as EditorControlObject[]
  }
  const id = (active as unknown as EditorControlObject).id
  if (!id) return []
  return [active as unknown as EditorControlObject]
}

function openRuleModalForSelection(type: string) {
  const ids = getSelectedControlIds()
  if (!ids.length) { showToast('请先选中控件', 'error'); return }
  openRuleModal(null, ids, type)
}

function removeSelectedControl(cid: string) {
  if (selectedControlIds.value.length <= 1) {
    showToast('至少需要保留一个控件', 'error')
    return
  }
  selectedControlIds.value = selectedControlIds.value.filter(id => id !== cid)
}

const contextMenuActionHandlers: Record<string, () => void> = {
  addTextbox: () => addControl('textbox', contextMenu.canvasX, contextMenu.canvasY),
  addCheckbox: () => addControl('checkbox', contextMenu.canvasX, contextMenu.canvasY),
  delete: deleteSelected,
  ruleRequired: () => openRuleModalForSelection('required'),
  ruleDefault: () => openRuleModalForSelection('default_value'),
  ruleValidation: () => openRuleModalForSelection('validation'),
  ruleMutex: () => openRuleModalForSelection('mutual_exclusion'),
  ruleTrigger: () => openRuleModalForSelection('trigger'),
  ruleSync: () => openRuleModalForSelection('value_sync'),
  ruleAutoFill: () => openRuleModalForSelection('auto_fill'),
}

function contextMenuAction(action: string) {
  contextMenu.visible = false
  contextMenuActionHandlers[action]?.()
}

function onDocClick(e: MouseEvent) {
  if (contextMenuJustOpened) return
  const target = e.target as HTMLElement
  if (!target.closest('[data-context-menu]')) {
    contextMenu.visible = false
  }
}

let contextMenuJustOpened = false
let _contextmenuHandler: ((evt: MouseEvent) => void) | null = null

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
  if (e.code === 'AltLeft' || e.code === 'AltRight') {
    isAltPressed.value = true
    if (canvas && activeTool.value === 'edit') {
      canvas.defaultCursor = 'grab'
      canvas.selection = false
      canvas.getObjects().forEach((obj) => {
        if ((obj as unknown as EditorControlObject).id === 'guide') return
        obj.set({ selectable: false, evented: false })
      })
    }
  }
  if (e.key === 'Escape' && ruleModalOpen.value) {
    closeRuleModal()
    return
  }
  if (e.key === 'Escape' && fontDropdownOpen.value) {
    fontDropdownOpen.value = false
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
  if ((e.code === 'AltLeft' || e.code === 'AltRight') && !isDraggingBoard) {
    isAltPressed.value = false
    if (canvas && activeTool.value === 'edit') {
      canvas.defaultCursor = 'default'
      canvas.selection = true
      canvas.getObjects().forEach((obj) => {
        if ((obj as unknown as EditorControlObject).id === 'guide') return
        obj.set({ selectable: true, evented: true })
      })
      canvas.renderAll()
    }
  }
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
  const scrollEl = scrollContainer.value
  if (scrollEl) {
    _contextmenuHandler = (evt: MouseEvent) => {
      evt.preventDefault()
      contextMenu.x = evt.clientX
      contextMenu.y = evt.clientY
      const pointer = cv.restorePointerVpt(new fabric.Point(evt.clientX, evt.clientY))
      const boardRect = boardEl.value?.getBoundingClientRect()
      if (boardRect) {
        contextMenu.canvasX = (evt.clientX - boardRect.left) / currentZoom
        contextMenu.canvasY = (evt.clientY - boardRect.top) / currentZoom
      }
      const active = cv.getActiveObject()
      contextMenu.hasSelection = !!active
      if (active) {
        const objs = (active as fabric.ActiveSelection).type === 'activeSelection'
          ? (active as fabric.ActiveSelection).getObjects()
          : [active]
        let hasT = false, hasC = false
        for (const o of objs) {
          const ctrl = o as unknown as EditorControlObject
          if (ctrl.customType === 'textbox') hasT = true
          else if (ctrl.customType === 'checkbox') hasC = true
        }
        contextMenu.hasTextbox = hasT
        contextMenu.hasCheckbox = hasC
      } else {
        contextMenu.hasTextbox = false
        contextMenu.hasCheckbox = false
      }
      contextMenu.visible = true
      contextMenuJustOpened = true
      setTimeout(() => { contextMenuJustOpened = false }, 50)
    }
    scrollEl.addEventListener('contextmenu', _contextmenuHandler)
  }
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
  fontDropdownOpen.value = false
}

watch(
  [() => propsState.id, () => propsState.label, () => propsState.fontSize, () => propsState.fontFamilyId, () => propsState.checkSize],
  () => {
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
    debouncedRefreshControlList()
  },
)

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

function addControl(type: 'textbox' | 'checkbox', x?: number, y?: number) {
  if (!bgImageUrl.value) {
    showToast('请先上传底图文件', 'error')
    return
  }
  if (!canvas) return
  let obj: EditorControlObject
  if (type === 'textbox') {
    obj = addTextControl(canvas, fontList.value, builtinFonts, x, y)
  } else {
    obj = addCheckboxControl(canvas, x, y)
  }
  canvas.setActiveObject(obj)
  canvas.renderAll()
  leftSidebarOpen.value = false
  applyRulesToControls(canvas, rules.value)
  refreshControlList()
}

async function selectControlFromList(id: string) {
  const item = controlsList.value.find(c => c.id === id)
  const targetPage = item?.pageIndex ?? activePageIndex.value
  if (targetPage !== activePageIndex.value) {
    await switchEditorPage(targetPage)
  }
  const obj = getObjectById(id)
  if (obj && canvas) {
    canvas.setActiveObject(obj)
    canvas.renderAll()
    showProps(obj)
    leftSidebarOpen.value = false
  }
}

function deleteControlFromList(id: string) {
  const item = controlsList.value.find(c => c.id === id)
  const targetPage = item?.pageIndex ?? activePageIndex.value
  confirm(`确定删除控件"${item?.label || id}"吗？`, '删除控件').then(ok => {
    if (!ok) return
    if (targetPage !== activePageIndex.value) {
      const page = pages.value[targetPage]
      if (!page) return
      page.controls = page.controls.filter(c => c.id !== id)
      refreshControlList()
      return
    }
    const obj = getObjectById(id)
    if (!obj || !canvas) return
    canvas.remove(obj)
    if (canvas.getActiveObject() === obj) hideProps()
    refreshControlList()
  })
}

function toggleControlList() {
  controlListVisible.value = !controlListVisible.value
  if (controlListVisible.value) {
    rulesPanelVisible.value = false
    refreshControlList()
  }
}

function toggleRulesPanel() {
  rulesPanelVisible.value = !rulesPanelVisible.value
  if (rulesPanelVisible.value) {
    controlListVisible.value = false
  }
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
  ruleForm.mutexDefault = ''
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
      ruleForm.mutexDefault = rule.defaultTarget || ''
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
    case 'auto_fill':
      ruleForm.fillTarget = rule.target || ''
      ruleForm.fillSource = rule.source || 'system.date'
      ruleForm.fillFormat = rule.format || 'YYYY-MM-DD'
      break
  }
}

function openRuleModal(ruleId: string | null = null, prefillControlIds: string | string[] | null = null, prefillType: string | null = null) {
  refreshControlList()
  editingRuleId.value = ruleId
  const ids = Array.isArray(prefillControlIds) ? prefillControlIds : prefillControlIds ? [prefillControlIds] : []
  selectedControlIds.value = [...ids]
  const rule = ruleId ? rules.value.find(r => r.id === ruleId) : null
  if (rule) {
    ruleModalTitle.value = '编辑规则'
    fillRuleForm(rule)
    if (rule.type === 'mutual_exclusion' && rule.targets) {
      selectedControlIds.value = [...rule.targets]
    } else if (rule.target) {
      selectedControlIds.value = [rule.target]
    }
  } else {
    ruleModalTitle.value = '添加规则'
    resetRuleForm()
    ruleForm.type = prefillType || 'required'
    if (ids.length === 1) {
      const cid = ids[0]
      switch (prefillType) {
        case 'auto_fill': ruleForm.fillTarget = cid; break
        case 'default_value': ruleForm.defaultTarget = cid; break
        case 'validation': ruleForm.validationTarget = cid; break
        case 'trigger': ruleForm.triggerSource = cid; break
        case 'value_sync': ruleForm.syncSource = cid; break
        case 'mutual_exclusion': ruleForm.mutexTargets = [...ids]; ruleForm.mutexDefault = cid; break
        default: ruleForm.requiredTarget = cid; break
      }
    } else if (ids.length > 1) {
      switch (prefillType) {
        case 'mutual_exclusion':
          ruleForm.mutexTargets = [...ids]
          ruleForm.mutexDefault = ids[0]
          break
        case 'required':
          ruleForm.requiredTarget = ids[0]
          break
        case 'trigger':
          ruleForm.triggerSource = ids[0]
          break
        case 'value_sync':
          ruleForm.syncSource = ids[0]
          break
        default:
          ruleForm.requiredTarget = ids[0]
          break
      }
    }
  }
  prefillRuleTarget()
  ruleModalOpen.value = true
}

function closeRuleModal() {
  ruleModalOpen.value = false
  editingRuleId.value = null
}

function prefillRuleTarget() {
  const first = controlsList.value[0]
  const firstText = textControls.value[0]
  switch (ruleForm.type) {
    case 'required':
      if (!ruleForm.requiredTarget) ruleForm.requiredTarget = firstText?.id || ''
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
      if (!ruleForm.syncSource) ruleForm.syncSource = firstText?.id || ''
      if (!ruleForm.syncTarget) ruleForm.syncTarget = firstText?.id || ''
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

function buildRuleFromForm(id: string, fallbackTarget: string): RuleItem | string | null {
  const rule: RuleItem = {
    id,
    type: ruleForm.type,
    name: ruleForm.name || undefined,
  }
  switch (ruleForm.type) {
    case 'required': {
      const target = ruleForm.requiredTarget || fallbackTarget
      if (!target) return '请选择目标控件'
      rule.target = target
      break
    }
    case 'default_value': {
      const target = ruleForm.defaultTarget || fallbackTarget
      const targetCtrl = controlsList.value.find(c => c.id === target)
      rule.target = target
      rule.defaultValue = targetCtrl?.customType === 'checkbox'
        ? ruleForm.defaultCheckbox === 'true'
        : ruleForm.defaultText
      rule.targetCtrlType = targetCtrl?.customType
      break
    }
    case 'validation': {
      const target = ruleForm.validationTarget || fallbackTarget
      if (!target) return '请选择目标控件'
      rule.target = target
      rule.validationType = ruleForm.validationType
      if (ruleForm.minLength) rule.minLength = parseInt(ruleForm.minLength, 10)
      if (ruleForm.maxLength) rule.maxLength = parseInt(ruleForm.maxLength, 10)
      if (ruleForm.validationType === 'regex' && ruleForm.pattern) rule.pattern = ruleForm.pattern
      break
    }
    case 'mutual_exclusion': {
      if (ruleForm.mutexTargets.length < 2) return '请至少选择2个控件'
      rule.targets = [...ruleForm.mutexTargets]
      rule.defaultTarget = ruleForm.mutexDefault || undefined
      break
    }
    case 'trigger': {
      const source = ruleForm.triggerSource || fallbackTarget
      const target = ruleForm.triggerTarget || fallbackTarget
      if (!source || !target) return '请选择源控件和目标控件'
      rule.source = source
      rule.condition = ruleForm.triggerCondition
      rule.action = ruleForm.triggerAction
      rule.target = target
      if (ruleForm.triggerCondition === 'valueEqual') {
        if (ruleForm.triggerValue === '') return '请输入比较值'
        rule.value = ruleForm.triggerValue
      }
      break
    }
    case 'value_sync': {
      const source = ruleForm.syncSource || fallbackTarget
      const target = ruleForm.syncTarget || fallbackTarget
      if (!source || !target) return '请选择源和目标控件'
      rule.source = source
      rule.target = target
      rule.direction = ruleForm.syncDirection
      let transform = ruleForm.syncTransform
      if (transform === 'custom') transform = ruleForm.syncTransformCustom
      if (transform) rule.transform = transform
      break
    }
    case 'auto_fill': {
      rule.target = ruleForm.fillTarget || fallbackTarget
      rule.source = ruleForm.fillSource
      if (ruleForm.fillFormat) rule.format = ruleForm.fillFormat
      break
    }
  }
  return rule
}

function saveRule() {
  if (!canvas) return

  if (editingRuleId.value) {
    const result = buildRuleFromForm(editingRuleId.value, '')
    if (typeof result === 'string') { showToast(result); return }
    const rule = result as RuleItem
    const index = rules.value.findIndex(r => r.id === editingRuleId.value)
    if (index !== -1) rules.value[index] = rule
  } else {
    const ids = selectedControlIds.value
    if (ruleForm.type === 'required') {
      let added = 0
      for (const id of ids) {
        const exists = rules.value.some(r => r.type === 'required' && r.target === id)
        if (exists) continue
        rules.value.push({
          id: 'rule_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
          type: 'required',
          name: ruleForm.name || undefined,
          target: id,
        })
        added++
      }
      if (added === 0) { showToast('所选控件已有必填规则', 'info'); closeRuleModal(); return }
    } else if (ruleForm.type === 'mutual_exclusion') {
      if (ids.length < 2) { showToast('互斥规则需要至少2个控件'); return }
      rules.value.push({
        id: 'rule_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        type: 'mutual_exclusion',
        name: ruleForm.name || undefined,
        targets: [...ids],
        defaultTarget: ruleForm.mutexDefault || ids[0],
      })
    } else {
      const newId = 'rule_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5)
      const result = buildRuleFromForm(newId, ids[0])
      if (typeof result === 'string') { showToast(result); return }
      rules.value.push(result as RuleItem)
    }
  }
  refreshRulesAndApply()
  closeRuleModal()
  showToast('规则已保存并应用', 'success')
}

async function deleteRule(ruleId: string) {
  if (!await confirm('确定删除此规则吗？', '删除规则')) return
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
    const fonts = await api.listAllFonts()
    fontList.value = fonts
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
      }
      await document.fonts.load(`1em '${escapeCSSString(f.display_name)}'`)
    }
  } catch (err) {
    console.warn('加载字体失败', err)
  }
}

function triggerFileInput() {
  const input = document.getElementById('fileInput') as HTMLInputElement | null
  input?.click()
}

function triggerAppendFileInput() {
  appendFileInput.value?.click()
}

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  selectedFile.value = input.files?.[0] || null
}

async function onAppendFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  await uploadDocument(file, true)
}

async function ensureTemplateForUpload(): Promise<boolean> {
  if (currentTemplateId) return true
  try {
    const created = await api.createTemplate('未命名模板')
    currentTemplateId = created.id
    void router.replace({ query: { id: String(created.id) } })
    templateName.value = '未命名模板'
    return true
  } catch (err) {
    showToast('创建模板失败，无法上传: ' + (err as Error).message, 'error')
    return false
  }
}

async function fillPageDimensions(page: TemplatePage): Promise<TemplatePage> {
  if (page.width > 0 && page.height > 0) return page
  if (!page.bg_image_url) {
    return { ...page, width: page.width || 800, height: page.height || 1000 }
  }
  const [w, h] = await readImageDimensions(page.bg_image_url)
  return {
    ...page,
    width: page.width || w || 800,
    height: page.height || h || 1000,
  }
}

async function uploadDocument(file: File, append = false): Promise<boolean> {
  if (!await ensureTemplateForUpload()) return false
  showToast(append ? '正在追加页面...' : '系统处理中...')
  try {
    if (append) syncActivePageControls()
    const d = await api.uploadTemplateFile(currentTemplateId!, file, append)
    let uploaded: TemplatePage[] = d.pages?.length ? d.pages : []
    if (!uploaded.length && d.bg_image_url) {
      uploaded = [{
        id: 0,
        page_index: 0,
        name: '第 1 页',
        bg_image_url: d.bg_image_url,
        width: d.width || 800,
        height: d.height || 1000,
      }]
    }
    if (!uploaded.length) {
      showToast('上传失败：未知错误', 'error')
      return false
    }
    uploaded = await Promise.all(uploaded.map(fillPageDimensions))
    const merged = mergeUploadedPages(pages.value, uploaded, append)
    pages.value = merged.pages
    activePageIndex.value = Math.min(merged.activeIndex, Math.max(0, pages.value.length - 1))
    loadPhase.value = 'canvas'
    await renderActivePage()
    loadPhase.value = 'ready'
    showToast(append ? `已追加页面，共 ${pages.value.length} 页` : '资源已挂载', 'success')
    return true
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
  const ok = await uploadDocument(file, false)
  if (ok) {
    selectedFile.value = null
    const input = document.getElementById('fileInput') as HTMLInputElement | null
    if (input) input.value = ''
  }
}

async function saveTemplate() {
  const name = templateName.value.trim()
  syncActivePageControls()
  if (!name || !pages.value.some(p => p.bg_image_url)) {
    showToast('请填写协议名称并上传底图', 'error')
    return
  }
  if (!canvas) return
  const payload = buildTemplateSavePayload(name, pages.value, rules.value)
  try {
    if (currentTemplateId) {
      await api.updateTemplate(currentTemplateId, payload)
    } else {
      const created = await api.createTemplate(name)
      currentTemplateId = created.id
      await api.updateTemplate(created.id, payload)
      void router.replace({ query: { id: String(created.id) } })
    }
    showToast('配置已持久化', 'success')
    setTimeout(() => router.push('/'), SAVE_REDIRECT_DELAY)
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
  loadPhase.value = 'fonts'
  loadError.value = ''
  await loadFonts()

  if (!currentTemplateId) {
    pages.value = [{
      id: 0,
      page_index: 0,
      name: '第 1 页',
      bg_image_url: '',
      width: 800,
      height: 1100,
      controls: [],
    }]
    activePageIndex.value = 0
    rules.value = []
    loadPhase.value = 'canvas'
    await renderActivePage()
    loadPhase.value = 'ready'
    return
  }

  try {
    const data = await api.getTemplate(currentTemplateId)
    templateName.value = data.name || '未命名模板'
    rules.value = data.rules || migrateLegacyRules(data.controls)
    pages.value = buildEditorPages(data)
    activePageIndex.value = 0
    loadPhase.value = 'canvas'
    await renderActivePage()
    loadPhase.value = 'ready'
  } catch (e) {
    console.error('加载模板失败', e)
    loadError.value = (e as Error).message || '加载失败'
    loadPhase.value = 'error'
    createCanvas(800, 1100)
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('mousemove', onWindowMouseMove)
  window.addEventListener('mouseup', onWindowMouseUp)
  document.addEventListener('mousedown', onFontDocMousedown)
  document.addEventListener('mousedown', onDocClick)
  init()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  window.removeEventListener('mousemove', onWindowMouseMove)
  window.removeEventListener('mouseup', onWindowMouseUp)
  document.removeEventListener('mousedown', onFontDocMousedown)
  document.removeEventListener('mousedown', onDocClick)
  pageRenderToken++
  if (_contextmenuHandler && scrollContainer.value) {
    scrollContainer.value.removeEventListener('contextmenu', _contextmenuHandler)
    _contextmenuHandler = null
  }
  if (canvas) {
    canvas.dispose()
    canvas = null
  }
})
</script>