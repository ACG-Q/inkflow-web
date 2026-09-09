<template>
  <div class="editor-root relative flex h-dvh flex-col overflow-hidden bg-[#eef2f6]">
    <!-- 编辑器工具栏 -->
    <div class="z-[var(--z-sidebar)] flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4 shadow-[0_1px_4px_rgba(30,41,59,0.04)]">
      <div class="flex min-w-0 items-center gap-2 sm:gap-3">
        <Button variant="ghost" size="icon" title="返回上一页" aria-label="返回上一页" @click="router.back()"><Icon name="arrow-left" /></Button>
        <Button variant="ghost" size="icon" class="lg:hidden" title="切换侧边栏" aria-label="切换侧边栏" @click="leftSidebarOpen = !leftSidebarOpen">
          <Icon name="list" />
        </Button>
        <div class="flex min-w-0 items-baseline gap-2">
          <h2 class="text-sm font-bold whitespace-nowrap text-foreground sm:text-base">协议模板配置终端</h2>
          <Badge variant="secondary" class="hidden whitespace-nowrap sm:inline-block">v3.0 规则引擎</Badge>
        </div>
      </div>
      <div class="flex items-center gap-2 sm:gap-3">
        <div class="flex items-center gap-2 sm:hidden">
          <Button variant="ghost" size="icon" :class="{ 'bg-primary/10 text-primary': controlListVisible }" @click="toggleControlList" title="控件列表" aria-label="控件列表">
            <Icon name="list" />
          </Button>
          <Button variant="ghost" size="icon" :class="{ 'bg-primary/10 text-primary': rulesPanelVisible }" @click="toggleRulesPanel" title="规则管理" aria-label="规则管理">
            <Icon name="sliders" />
          </Button>
        </div>
        <div class="hidden items-center gap-2 sm:flex">
          <Button variant="ghost" size="sm" :class="{ 'bg-primary/10 font-semibold text-primary': controlListVisible }" @click="toggleControlList">
            <Icon name="list" /><span>控件列表</span>
          </Button>
          <Button variant="ghost" size="sm" :class="{ 'bg-primary/10 font-semibold text-primary': rulesPanelVisible }" @click="toggleRulesPanel">
            <Icon name="sliders" /><span>规则管理</span>
          </Button>
        </div>
        <div class="hidden min-w-[180px] max-w-[320px] flex-1 border-l border-border pl-3 sm:block">
          <label class="sr-only" for="templateNameInput">模板名称</label>
          <Input id="templateNameInput" type="text" v-model="templateName" class="h-9 bg-muted" placeholder="未命名协议" />
        </div>
        <div class="flex items-center gap-1.5 border-l border-border pl-2 sm:gap-2 sm:pl-3">
          <Button variant="outline" size="sm" class="gap-1 px-2 sm:px-3" @click="exportTemplate"><Icon name="download" /><span class="hidden sm:inline">导出模板</span></Button>
          <Button size="sm" class="gap-1 px-2 sm:px-3" @click="saveTemplate"><Icon name="save" /><span class="hidden sm:inline">保存模板</span></Button>
        </div>
      </div>
    </div>

    <div class="relative flex flex-1 overflow-hidden">
      <!-- 移动端侧边栏遮罩 -->
      <div v-if="leftSidebarOpen" class="fixed inset-0 z-[var(--z-sidebar)] bg-black/40 lg:hidden" @click="leftSidebarOpen = false"></div>
      <!-- 侧边栏 -->
      <aside class="z-[var(--z-sidebar)] flex w-[280px] shrink-0 flex-col gap-5 overflow-y-auto border-r border-border bg-card p-4 transition-all duration-300 max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:top-[calc(3.5rem+var(--nav-h,0px))] max-lg:z-90 max-lg:shadow-xl" :class="{ 'max-lg:-translate-x-full': !leftSidebarOpen }">
        <section class="flex flex-col gap-2">
          <h3 class="ml-0.5 mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase"><Icon name="image" /> 画板底图</h3>
          <input type="file" id="fileInput" accept=".pdf,image/*" class="hidden" aria-label="选择画板底图文件" @change="onFileChange" />
          <Button variant="outline" class="h-[38px] w-full justify-start rounded-[10px]" @click="triggerFileInput"><Icon name="folder" /><span>{{ selectedFile ? '重新选择文件' : '选择文件' }}</span></Button>
          <Button class="h-[38px] w-full rounded-[10px]" :disabled="!selectedFile" @click="onUpload"><Icon name="upload" /><span>开始上传</span></Button>
          <p v-if="selectedFile" class="m-0 truncate rounded-lg bg-muted px-2.5 py-1.5 text-xs text-muted-foreground" :title="selectedFile.name">{{ selectedFile.name }}</p>
        </section>

        <section class="flex flex-col gap-2">
          <h3 class="ml-0.5 mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase"><Icon name="plus" /> 添加控件</h3>
          <Button variant="outline" class="h-[38px] w-full justify-start rounded-[10px]" @click="addControl('textbox')"><Icon name="type" /><span>文本框</span></Button>
          <Button variant="outline" class="h-[38px] w-full justify-start rounded-[10px]" @click="addControl('checkbox')"><Icon name="check-square" /><span>复选框</span></Button>
        </section>

        <section class="flex flex-col gap-2">
          <h3 class="ml-0.5 mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase"><Icon name="sliders" /> 编辑器设置</h3>
          <div class="flex h-[38px] cursor-pointer items-center justify-between px-1">
            <span class="text-sm text-foreground">自动对齐吸附</span>
            <Switch aria-label="自动对齐吸附" :model-value="enableSnapping" @update:model-value="(v: boolean) => (enableSnapping = v)" />
          </div>
        </section>

        <section class="flex flex-col gap-1 rounded-[10px] bg-muted p-3">
          <h3 class="ml-0.5 mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase"><Icon name="info" /> 使用说明</h3>
          <div class="text-xs leading-relaxed text-muted-foreground">
            <p class="mb-1"><span class="font-semibold text-foreground">1.</span> 上传协议底图（支持 PDF / PNG / JPG）</p>
            <p class="mb-1"><span class="font-semibold text-foreground">2.</span> 添加文本框或复选框，拖拽到合适位置</p>
            <p class="mb-1"><span class="font-semibold text-foreground">3.</span> 点击控件编辑属性（字体、大小、占位文字）</p>
            <p class="mb-1"><span class="font-semibold text-foreground">4.</span> 开启「必填」「签署日期」等规则</p>
            <p class="mb-1"><span class="font-semibold text-foreground">5.</span> 点击保存，模板即可用于签署</p>
            <div class="my-2 border-t border-border"></div>
            <p class="mb-1"><kbd class="rounded-[5px] border border-border border-b-2 bg-card px-1.5 py-0.5 text-[13px] font-semibold text-foreground">Ctrl</kbd> + 滚轮 缩放画布</p>
            <p class="mb-1"><kbd class="rounded-[5px] border border-border border-b-2 bg-card px-1.5 py-0.5 text-[13px] font-semibold text-foreground">Alt</kbd> 按住拖拽平移画布</p>
            <p><kbd class="rounded-[5px] border border-border border-b-2 bg-card px-1.5 py-0.5 text-[13px] font-semibold text-foreground">Del</kbd> 快速删除选中控件</p>
          </div>
        </section>
      </aside>

      <!-- 画布区域：滚动容器即「桌面」，画板绝对定位于其中，可拖出可视区后滚动查看 -->
      <div class="relative flex flex-1 overflow-auto bg-[#eef2f6] bg-[radial-gradient(#d5dce3_1px,transparent_1px)] bg-size-[24px_24px]" id="scrollContainer" ref="scrollContainer">
        <div v-if="loadPhase !== 'ready' && loadPhase !== 'idle' && loadPhase !== 'error'" class="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div class="flex flex-col items-center gap-3 text-muted-foreground">
            <div class="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
            <span class="text-sm font-medium">{{ loadPhaseLabel }}</span>
          </div>
        </div>
        <div v-if="loadPhase === 'error'" class="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div class="flex flex-col items-center gap-3 text-center">
            <div class="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Icon name="alert" :size="24" />
            </div>
            <p class="text-sm text-destructive">{{ loadError || '加载失败' }}</p>
            <Button variant="outline" size="sm" @click="init()">重试</Button>
          </div>
        </div>
        <div ref="boardEl" class="absolute h-fit w-fit rounded-md border border-border bg-card leading-none shadow-md" :style="{ left: boardOffset.x + 'px', top: (boardOffset.y + 100) + 'px' }">
          <canvas ref="canvasEl"></canvas>
        </div>
      </div>

      <!-- 属性面板移动端遮罩 -->
      <div v-if="propsVisible" class="fixed inset-0 z-[var(--z-overlay)] bg-black/40 max-lg:block hidden" @click="propsVisible = false"></div>

      <!-- 属性面板 -->
      <aside id="propsPanel" v-show="propsVisible" class="flex w-[320px] shrink-0 flex-col gap-3 overflow-y-auto border-l border-border bg-card p-4 max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:top-[calc(3.5rem+var(--nav-h,0px))] max-lg:z-[var(--z-sticky)] max-lg:w-[85vw] max-lg:shadow-xl max-lg:border-l-0">
        <div class="flex items-center justify-between border-b border-border pb-3">
          <h3 class="flex items-center gap-2 text-[15px] font-semibold text-foreground"><Icon name="sliders" /> 控件属性</h3>
          <Button variant="ghost" size="icon" title="关闭属性面板" aria-label="关闭属性面板" @click="propsVisible = false"><Icon name="x" /></Button>
        </div>
        <div class="flex flex-col gap-3 rounded-[10px] border border-border bg-muted p-3.5">
          <h4 class="m-0 text-xs font-semibold tracking-wider text-muted-foreground uppercase">基础</h4>
          <label class="flex flex-col gap-1.5 text-xs text-foreground">
            <span class="font-medium">映射 ID（后端关联 Key）</span>
            <Input id="propId" placeholder="例如: user_name" v-model="propsState.id" class="h-[34px] bg-card" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-foreground">
            <span class="font-medium">字段标签（提示文本）</span>
            <Input id="propLabel" placeholder="例如: 甲方签名处" v-model="propsState.label" class="h-[34px] bg-card" />
          </label>
        </div>
        <div v-if="showTextProps" id="textGroup" class="flex flex-col gap-3 rounded-[10px] border border-border bg-muted p-3.5">
          <h4 class="m-0 text-xs font-semibold tracking-wider text-muted-foreground uppercase">文本样式</h4>
          <label class="flex flex-col gap-1.5 text-xs text-foreground">
            <span class="font-medium">字体大小 (px)</span>
            <Input id="propFontSize" type="number" v-model="propsState.fontSize" class="h-[34px] bg-card" />
          </label>
          <label class="flex flex-col gap-1.5 text-xs text-foreground">
            <span class="font-medium">预设字体</span>
            <div ref="fontSelectRef" class="font-select relative" @click.stop="toggleFontDropdown">
              <div class="flex h-[34px] cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-sm text-foreground transition-colors select-none hover:border-primary">
                <span class="min-w-0 flex-1 truncate">{{ currentFontOpt ? currentFontOpt.text : 'Arial' }}</span>
                <span class="shrink-0 text-sm text-muted-foreground" :style="currentFontOpt ? { fontFamily: currentFontOpt.fontCss } : undefined">ABC123</span>
                <span class="shrink-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-muted-foreground transition-transform" :class="{ 'rotate-180': fontDropdownOpen }" aria-hidden="true"></span>
              </div>
              <div v-if="fontDropdownOpen" class="fixed z-[var(--z-toast)] max-h-[260px] overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-lg" role="listbox"
                   :style="{ top: fontDropdownPos.top + 'px', left: fontDropdownPos.left + 'px', width: fontDropdownPos.width + 'px' }">
                <button v-for="opt in allFontOptions" :key="opt.value" type="button" role="option"
                        class="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                        :class="{ 'bg-primary/10 text-primary': opt.value === propsState.fontFamilyId }"
                        @click="selectFontOption(opt)">
                  <span class="min-w-0 flex-1 truncate">{{ opt.text }}</span>
                  <span class="shrink-0 text-[15px]" :style="{ fontFamily: opt.fontCss }">ABC123</span>
                </button>
              </div>
            </div>
          </label>
          <label id="previewTextGroup" class="flex flex-col gap-1.5 text-xs text-foreground">
            <span class="font-medium">预览显示文本</span>
            <Input id="propPreviewText" placeholder="在画布上显示的占位文字" v-model="propsState.previewText" class="h-[34px] bg-card" />
          </label>
        </div>
        <div v-else id="checkGroup" class="flex flex-col gap-3 rounded-[10px] border border-border bg-muted p-3.5">
          <h4 class="m-0 text-xs font-semibold tracking-wider text-muted-foreground uppercase">方框</h4>
          <label class="flex flex-col gap-1.5 text-xs text-foreground">
            <span class="font-medium">方框尺寸</span>
            <Input id="propCheckSize" type="number" v-model="propsState.checkSize" class="h-[34px] bg-card" />
          </label>
        </div>
        <Button variant="outline" class="h-[38px] border-destructive text-destructive hover:bg-destructive hover:text-white" @click="deleteSelected"><Icon name="trash" /> 彻底移除控件</Button>
        <div class="flex items-start gap-2 rounded-[10px] bg-primary/10 p-2.5 text-xs leading-relaxed text-muted-foreground"><Icon name="alert" class="mt-0.5 text-primary" /> 必填、默认值、校验规则请在「规则管理」中配置</div>
      </aside>
    </div>

    <!-- 悬浮工具按钮 -->
    <div class="fixed z-[var(--z-sticky)] flex items-center gap-1.5 rounded-xl border border-border bg-card p-2 shadow-lg max-lg:bottom-3 max-lg:left-1/2 max-lg:-translate-x-1/2 sm:right-[340px] sm:bottom-6">
      <div class="flex items-center rounded-lg bg-muted p-0.5" role="group" aria-label="编辑工具">
        <Button variant="ghost" :class="{ 'bg-card font-semibold text-primary shadow-sm': effectiveTool === 'edit' }" title="编辑模式（拖动控件）" aria-label="编辑模式" @click="activeTool = 'edit'"><Icon name="mouse-pointer" /><span class="max-lg:hidden">编辑</span></Button>
        <Button variant="ghost" :class="{ 'bg-card font-semibold text-primary shadow-sm': effectiveTool === 'pan' }" title="拖动模式（平移画布）" aria-label="拖动模式" @click="activeTool = 'pan'"><Icon name="hand" /><span class="max-lg:hidden">拖动</span></Button>
      </div>
      <div class="mx-1 h-[22px] w-px bg-border"></div>
      <div class="flex items-center gap-1.5">
        <Button variant="ghost" size="icon" title="缩小" aria-label="缩小" @click="zoomOut"><Icon name="zoom-out" /></Button>
        <span class="min-w-[46px] text-center text-xs font-semibold text-foreground tabular-nums">{{ zoomPercent }}</span>
        <Button variant="ghost" size="icon" title="放大" aria-label="放大" @click="zoomIn"><Icon name="zoom-in" /></Button>
      </div>
      <div class="mx-1 h-[22px] w-px bg-border"></div>
      <Button variant="ghost" class="max-sm:hidden" title="适应宽度" aria-label="适应宽度" @click="fitToWidth"><Icon name="maximize" /><span>适应宽度</span></Button>
      <Button variant="ghost" class="max-sm:hidden" title="1:1" aria-label="1:1缩放" @click="resetZoom"><Icon name="scan" /><span>1:1</span></Button>
    </div>

    <!-- 移动端面板遮罩 -->
    <div v-if="(controlListVisible || rulesPanelVisible)" class="fixed inset-0 z-[var(--z-overlay)] bg-black/40 max-sm:block hidden" @click="controlListVisible = false; rulesPanelVisible = false"></div>

    <!-- 控件列表面板 -->
    <div
      id="controlListPanel"
      class="draggable-panel absolute z-[var(--z-modal)] min-w-[300px] max-w-[360px] overflow-hidden rounded-xl border border-border bg-card shadow-lg max-sm:fixed max-sm:bottom-0 max-sm:left-0 max-sm:right-0 max-sm:min-w-0 max-sm:max-w-full max-sm:rounded-b-none max-sm:rounded-t-xl"
      v-show="controlListVisible"
      :style="{ left: panelPos.controlList.left + 'px', top: panelPos.controlList.top + 'px' }"
    >
      <div class="flex cursor-grab items-center justify-between border-b border-border bg-muted p-2.5 select-none active:cursor-grabbing" @mousedown="startPanelDrag($event, 'controlList')">
        <span class="flex items-center gap-2 text-sm font-semibold text-foreground"><Icon name="list" /> 控件列表</span>
        <Button variant="ghost" size="icon" class="panel-close" title="关闭" aria-label="关闭控件列表面板" @click="controlListVisible = false"><Icon name="x" /></Button>
      </div>
      <div class="max-h-[380px] overflow-y-auto p-2">
        <div v-if="controlsList.length === 0" class="p-4 text-center text-xs text-muted-foreground">暂无控件，请先添加</div>
        <div v-for="ctrl in controlsList" :key="ctrl.id" class="flex items-center justify-between gap-2 rounded-lg p-2 transition-colors hover:bg-muted">
          <div class="flex min-w-0 flex-col gap-0.5">
            <span class="self-start rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">{{ ctrl.customType === 'textbox' ? '文本框' : '复选框' }}</span>
            <span class="max-w-[200px] truncate text-sm font-medium text-foreground">{{ ctrl.label }}<span v-if="ctrl.required" class="ml-1.5 rounded bg-destructive/10 px-1 text-[10px] text-destructive">必填</span></span>
            <span class="font-mono text-[11px] text-muted-foreground">{{ ctrl.id }}</span>
          </div>
          <div class="flex shrink-0 items-center gap-1">
            <Button variant="ghost" size="icon" title="选中并聚焦" aria-label="选中并聚焦" @click="selectControlFromList(ctrl.id)"><Icon name="eye" /></Button>
            <Button variant="ghost" size="icon" class="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="删除" aria-label="删除控件" @click="deleteControlFromList(ctrl.id)"><Icon name="trash" /></Button>
          </div>
        </div>
      </div>
    </div>

    <!-- 规则管理面板 -->
    <div
      id="rulesPanel"
      class="draggable-panel absolute z-[var(--z-modal)] min-w-[300px] max-w-[360px] overflow-hidden rounded-xl border border-border bg-card shadow-lg max-sm:fixed max-sm:bottom-0 max-sm:left-0 max-sm:right-0 max-sm:min-w-0 max-sm:max-w-full max-sm:rounded-b-none max-sm:rounded-t-xl"
      v-show="rulesPanelVisible"
      :style="{ left: panelPos.rules.left + 'px', top: panelPos.rules.top + 'px' }"
    >
      <div class="flex cursor-grab items-center justify-between border-b border-border bg-muted p-2.5 select-none active:cursor-grabbing" @mousedown="startPanelDrag($event, 'rules')">
        <span class="flex items-center gap-2 text-sm font-semibold text-foreground"><Icon name="sliders" /> 规则管理</span>
        <Button variant="ghost" size="icon" class="panel-close" title="关闭" aria-label="关闭规则管理面板" @click="rulesPanelVisible = false"><Icon name="x" /></Button>
      </div>
      <div class="max-h-[380px] overflow-y-auto p-2">
        <div v-if="rules.length === 0" class="p-4 text-center text-xs text-muted-foreground">暂无规则，点击下方按钮添加</div>
        <div v-for="rule in rules" :key="rule.id" class="relative mb-2 rounded-lg border border-border p-2.5 transition-colors hover:border-primary hover:bg-primary/10">
          <div class="mb-0.5 text-sm font-semibold text-foreground">{{ rule.name || rule.type }}</div>
          <p class="pr-15 text-xs text-muted-foreground">{{ getRuleDescription(rule) }}</p>
          <div class="absolute top-2 right-2 flex gap-1">
            <Button variant="ghost" size="icon" title="编辑" aria-label="编辑规则" @click="openRuleModal(rule.id)"><Icon name="pencil" /></Button>
            <Button variant="ghost" size="icon" class="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="删除" aria-label="删除规则" @click="deleteRule(rule.id)"><Icon name="trash" /></Button>
          </div>
        </div>
        <Button variant="outline" class="w-full border-dashed border-primary text-primary hover:bg-primary/10 hover:text-primary" @click="openRuleModal()"><Icon name="plus" /> 添加规则</Button>
      </div>
    </div>

    <!-- 规则编辑模态框 -->
    <div v-if="ruleModalOpen" id="ruleModal" class="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-slate-950/55 max-sm:bg-slate-950/70" @click.self="closeRuleModal">
      <div class="flex max-h-[82vh] w-[520px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-2xl bg-card shadow-xl max-sm:w-full max-sm:h-full max-sm:max-w-full max-sm:rounded-none max-sm:max-h-none" role="dialog" aria-modal="true" aria-labelledby="ruleModalTitle">
        <div class="flex items-center justify-between border-b border-border px-4.5 py-3.5">
          <h3 id="ruleModalTitle" class="m-0 text-[15px] font-bold text-foreground">{{ ruleModalTitle }}</h3>
          <Button variant="ghost" size="icon" class="h-11 w-11" title="关闭" aria-label="关闭规则编辑模态框" @click="closeRuleModal"><Icon name="x" /></Button>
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
            <Button type="button" variant="outline" @click="closeRuleModal">取消</Button>
            <Button type="submit">保存</Button>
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
import { showToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { escapeCSSString } from '@/utils/css'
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
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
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
  boardOffset.x = Math.max(0, (sc.clientWidth - boardW) / 2)
  boardOffset.y = Math.max(0, (sc.clientHeight - boardH) / 2)
  sc.scrollLeft = 0
  sc.scrollTop = 0
}

function fitToWidth() {
  if (!scrollContainer.value) return
  const available = scrollContainer.value.clientWidth - 200
  applyZoom(available / originalWidth)
  nextTick(centerBoard)
}

function createCanvas(w: number, h: number) {
  if (canvas) canvas.dispose()
  if (_contextmenuHandler && scrollContainer.value) {
    scrollContainer.value.removeEventListener('contextmenu', _contextmenuHandler)
    _contextmenuHandler = null
  }
  const el = canvasEl.value
  if (!el) return
  canvas = setupCanvas(el, w, h, () => enableSnapping.value)
  bindCanvasEvents(canvas)
  nextTick(centerBoard)
}

function loadBackground(url: string, w: number, h: number) {
  bgImageUrl.value = url
  originalWidth = w
  originalHeight = h
  createCanvas(w, h)
  fitToWidth()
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
  confirm(`确定删除控件"${(obj as unknown as EditorControlObject).label || id}"吗？`, '删除控件').then(ok => {
    if (!ok) return
    canvas!.remove(obj)
    if (canvas!.getActiveObject() === obj) hideProps()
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
    const fonts = await api.listFonts()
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
      loadPhase.value = 'canvas'
      loadBackground(d.bg_image_url, w || 800, h || 1100)
      loadPhase.value = 'background'
      try {
        await loadBackgroundSafe(d.bg_image_url)
      } catch (err) {
        console.warn('背景图加载失败', err)
      }
      loadPhase.value = 'ready'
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
    loadPhase.value = 'canvas'
    createCanvas(800, 1100)
    loadPhase.value = 'ready'
    return
  }

  try {
    const data = await api.getTemplate(currentTemplateId)
    templateName.value = data.name || '未命名模板'

    loadPhase.value = 'canvas'
    loadBackground(data.bg_image_url, data.width || 800, data.height || 1100)

    loadPhase.value = 'background'
    try {
      await loadBackgroundSafe(data.bg_image_url)
    } catch (err) {
      console.warn('背景图加载失败，使用空白背景', err)
    }

    if (!canvas) return
    loadPhase.value = 'controls'
    applyControlsToCanvas(canvas, data.controls)
    rules.value = data.rules || migrateLegacyRules(data.controls)
    applyRulesToControls(canvas, rules.value)
    canvas.renderAll()
    refreshControlList()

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
  if (canvas) {
    canvas.dispose()
    canvas = null
  }
})
</script>