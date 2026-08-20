<template>
  <div class="editor-root relative flex h-screen flex-col overflow-hidden bg-[#eef2f6]">
    <!-- 顶级导航（滚动时自动隐藏） -->
    <div ref="navWrapEl" class="z-100 shrink-0 transition-transform duration-300">
      <SiteNav />
    </div>

    <!-- 编辑器工具栏（常驻，导航隐藏时上移补位） -->
    <div ref="toolbarEl" class="z-90 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4 shadow-[0_1px_4px_rgba(30,41,59,0.04)] transition-transform duration-300">
      <div class="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" title="返回列表" @click="router.push('/')"><Icon name="arrow-left" /></Button>
        <div class="flex min-w-0 items-baseline gap-2.5">
          <h2 class="text-base font-bold whitespace-nowrap text-foreground">协议模板配置终端</h2>
          <Badge variant="secondary" class="whitespace-nowrap">v3.0 规则引擎</Badge>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <div class="flex items-center gap-2">
          <Button variant="ghost" size="sm" :class="{ 'bg-primary/10 font-semibold text-primary': controlListVisible }" @click="toggleControlList">
            <Icon name="list" /><span>控件列表</span>
          </Button>
          <Button variant="ghost" size="sm" :class="{ 'bg-primary/10 font-semibold text-primary': rulesPanelVisible }" @click="toggleRulesPanel">
            <Icon name="sliders" /><span>规则管理</span>
          </Button>
        </div>
        <div class="min-w-[180px] max-w-[320px] flex-1 border-l border-border pl-3">
          <label class="sr-only" for="templateNameInput">模板名称</label>
          <Input id="templateNameInput" type="text" v-model="templateName" class="h-9 bg-muted" placeholder="未命名协议" />
        </div>
        <div class="flex items-center gap-2 border-l border-border pl-3">
          <Button variant="outline" size="sm" @click="exportTemplate"><Icon name="download" /><span>导出模板</span></Button>
          <Button size="sm" @click="saveTemplate"><Icon name="save" /><span>保存模板</span></Button>
        </div>
        <div class="flex items-center gap-2 border-l border-border pl-3">
          <UserMenu compact />
        </div>
      </div>
    </div>

    <div class="relative flex flex-1 overflow-hidden">
      <!-- 侧边栏 -->
      <aside class="z-90 flex w-[280px] shrink-0 flex-col gap-5 overflow-y-auto border-r border-border bg-card p-4">
        <section class="flex flex-col gap-2">
          <h3 class="ml-0.5 mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase"><Icon name="image" /> 画板底图</h3>
          <input type="file" id="fileInput" accept=".pdf,image/*" class="hidden" @change="onFileChange" />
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
            <Switch aria-label="自动对齐吸附" :checked="enableSnapping" @update:checked="(v: boolean) => (enableSnapping = v)" />
          </div>
        </section>

        <section class="flex flex-col gap-1 rounded-[10px] bg-muted p-3">
          <h3 class="ml-0.5 mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase"><Icon name="keyboard" /> 快捷键</h3>
          <div class="flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground"><kbd class="rounded-[5px] border border-border border-b-2 bg-card px-1.5 py-0.5 text-[11px] font-semibold text-foreground">Ctrl</kbd>+滚轮 <span class="ml-1">缩放画布</span></div>
          <div class="flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground"><kbd class="rounded-[5px] border border-border border-b-2 bg-card px-1.5 py-0.5 text-[11px] font-semibold text-foreground">Space</kbd>/<kbd class="rounded-[5px] border border-border border-b-2 bg-card px-1.5 py-0.5 text-[11px] font-semibold text-foreground">Alt</kbd> <span class="ml-1">抓手平移</span></div>
          <div class="flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground"><kbd class="rounded-[5px] border border-border border-b-2 bg-card px-1.5 py-0.5 text-[11px] font-semibold text-foreground">Del</kbd> <span class="ml-1">快速删除</span></div>
          <div class="flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground"><kbd class="rounded-[5px] border border-border border-b-2 bg-card px-1.5 py-0.5 text-[11px] font-semibold text-foreground">Esc</kbd> <span class="ml-1">关闭弹窗</span></div>
        </section>

        <Button variant="outline" class="mt-auto w-full" @click="router.push('/')"><Icon name="arrow-left" /> 返回列表</Button>
      </aside>

      <!-- 画布区域 -->
      <div class="relative flex flex-1 overflow-auto bg-[#eef2f6] bg-[radial-gradient(#d5dce3_1px,transparent_1px)] bg-size-[24px_24px]" id="scrollContainer" ref="scrollContainer">
        <div class="m-12 h-fit w-fit rounded-md border border-border bg-card leading-none shadow-md">
          <canvas ref="canvasEl"></canvas>
        </div>
      </div>

      <!-- 属性面板 -->
      <aside id="propsPanel" v-show="propsVisible" class="flex w-[320px] shrink-0 flex-col gap-3 overflow-y-auto border-l border-border bg-card p-4">
        <div class="flex items-center justify-between border-b border-border pb-3">
          <h3 class="flex items-center gap-2 text-[15px] font-semibold text-foreground"><Icon name="sliders" /> 控件属性</h3>
          <Button variant="ghost" size="icon-sm" title="关闭属性面板" @click="propsVisible = false"><Icon name="x" /></Button>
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
              <div v-if="fontDropdownOpen" class="fixed z-300 max-h-[260px] overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-lg" role="listbox"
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
    <div class="fixed right-[340px] bottom-6 z-100 flex items-center gap-1 rounded-xl border border-border bg-card p-1.5 shadow-lg">
      <div class="flex items-center rounded-lg bg-muted p-0.5" role="group" aria-label="编辑工具">
        <Button variant="ghost" size="sm" class="h-[30px] rounded-md px-2.5 text-xs" :class="{ 'bg-card font-semibold text-primary shadow-sm': activeTool === 'edit' }" title="编辑模式（拖动控件）" @click="activeTool = 'edit'"><Icon name="mouse-pointer" /><span>编辑</span></Button>
        <Button variant="ghost" size="sm" class="h-[30px] rounded-md px-2.5 text-xs" :class="{ 'bg-card font-semibold text-primary shadow-sm': activeTool === 'pan' }" title="拖动模式（平移画布）" @click="activeTool = 'pan'"><Icon name="hand" /><span>拖动</span></Button>
      </div>
      <div class="mx-1 h-[22px] w-px bg-border"></div>
      <div class="flex items-center gap-1">
        <Button variant="ghost" size="sm" class="h-[30px] rounded-md px-2.5 text-xs" title="缩小" @click="zoomOut"><Icon name="zoom-out" /></Button>
        <span class="min-w-[46px] text-center text-xs font-semibold text-foreground tabular-nums">{{ zoomPercent }}</span>
        <Button variant="ghost" size="sm" class="h-[30px] rounded-md px-2.5 text-xs" title="放大" @click="zoomIn"><Icon name="zoom-in" /></Button>
      </div>
      <div class="mx-1 h-[22px] w-px bg-border"></div>
      <Button variant="ghost" size="sm" class="h-[30px] rounded-md px-2.5 text-xs" @click="fitToWidth"><Icon name="maximize" /><span>适应宽度</span></Button>
      <Button variant="ghost" size="sm" class="h-[30px] rounded-md px-2.5 text-xs" @click="applyZoom(1.0)"><Icon name="scan" /><span>1:1</span></Button>
    </div>

    <!-- 控件列表面板 -->
    <div
      id="controlListPanel"
      class="draggable-panel absolute z-150 min-w-[300px] max-w-[360px] overflow-hidden rounded-xl border border-border bg-card shadow-lg"
      v-show="controlListVisible"
      :style="{ left: panelPos.controlList.left + 'px', top: panelPos.controlList.top + 'px' }"
    >
      <div class="flex cursor-grab items-center justify-between border-b border-border bg-muted p-2.5 select-none active:cursor-grabbing" @mousedown="startPanelDrag($event, 'controlList')">
        <span class="flex items-center gap-2 text-sm font-semibold text-foreground"><Icon name="list" /> 控件列表</span>
        <Button variant="ghost" size="icon-sm" class="panel-close" title="关闭" @click="controlListVisible = false"><Icon name="x" /></Button>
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
            <Button variant="ghost" size="icon-sm" title="选中并聚焦" @click="selectControlFromList(ctrl.id)"><Icon name="eye" /></Button>
            <Button variant="ghost" size="icon-sm" class="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="删除" @click="deleteControlFromList(ctrl.id)"><Icon name="trash" /></Button>
          </div>
        </div>
      </div>
    </div>

    <!-- 规则管理面板 -->
    <div
      id="rulesPanel"
      class="draggable-panel absolute z-150 min-w-[300px] max-w-[360px] overflow-hidden rounded-xl border border-border bg-card shadow-lg"
      v-show="rulesPanelVisible"
      :style="{ left: panelPos.rules.left + 'px', top: panelPos.rules.top + 'px' }"
    >
      <div class="flex cursor-grab items-center justify-between border-b border-border bg-muted p-2.5 select-none active:cursor-grabbing" @mousedown="startPanelDrag($event, 'rules')">
        <span class="flex items-center gap-2 text-sm font-semibold text-foreground"><Icon name="sliders" /> 规则管理</span>
        <Button variant="ghost" size="icon-sm" class="panel-close" title="关闭" @click="rulesPanelVisible = false"><Icon name="x" /></Button>
      </div>
      <div class="max-h-[380px] overflow-y-auto p-2">
        <div v-if="rules.length === 0" class="p-4 text-center text-xs text-muted-foreground">暂无规则，点击下方按钮添加</div>
        <div v-for="rule in rules" :key="rule.id" class="relative mb-2 rounded-lg border border-border p-2.5 transition-colors hover:border-primary hover:bg-primary/10">
          <div class="mb-0.5 text-sm font-semibold text-foreground">{{ rule.name || rule.type }}</div>
          <p class="pr-15 text-xs text-muted-foreground">{{ getRuleDescription(rule) }}</p>
          <div class="absolute top-2 right-2 flex gap-1">
            <Button variant="ghost" size="icon-sm" title="编辑" @click="openRuleModal(rule.id)"><Icon name="pencil" /></Button>
            <Button variant="ghost" size="icon-sm" class="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="删除" @click="deleteRule(rule.id)"><Icon name="trash" /></Button>
          </div>
        </div>
        <Button variant="outline" class="w-full border-dashed border-primary text-primary hover:bg-primary/10 hover:text-primary" @click="openRuleModal()"><Icon name="plus" /> 添加规则</Button>
      </div>
    </div>

    <!-- 规则编辑模态框 -->
    <div v-if="ruleModalOpen" id="ruleModal" class="fixed inset-0 z-200 flex items-center justify-center bg-slate-950/55" @click.self="closeRuleModal">
      <div class="flex max-h-[82vh] w-[520px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-2xl bg-card shadow-xl" role="dialog" aria-modal="true" aria-labelledby="ruleModalTitle">
        <div class="flex items-center justify-between border-b border-border px-4.5 py-3.5">
          <h3 id="ruleModalTitle" class="m-0 text-[15px] font-bold text-foreground">{{ ruleModalTitle }}</h3>
          <Button variant="ghost" size="icon-sm" title="关闭" @click="closeRuleModal"><Icon name="x" /></Button>
        </div>
        <form @submit.prevent="saveRule">
          <div class="flex flex-col gap-3 overflow-y-auto px-4.5 py-4">
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-foreground">规则类型</label>
              <select v-model="ruleForm.type" required @change="onRuleTypeChange" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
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
            <div class="flex flex-col gap-1.5">
              <label class="text-xs font-medium text-foreground">规则名称（可选）</label>
              <Input type="text" v-model="ruleForm.name" placeholder="例如：姓名必填、默认勾选同意" class="h-9" />
            </div>

            <div v-if="controlsList.length === 0 && ruleForm.type !== 'auto_fill'" class="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              请先添加至少一个控件
            </div>

            <template v-else>
              <!-- 必填规则 -->
              <div v-if="ruleForm.type === 'required'" class="flex flex-col gap-1.5">
                <label class="text-xs font-medium text-foreground">目标控件 (设为必填)</label>
                <select v-model="ruleForm.requiredTarget" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                  <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
                </select>
              </div>

              <!-- 默认值规则 -->
              <template v-else-if="ruleForm.type === 'default_value'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件</label>
                  <select v-model="ruleForm.defaultTarget" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">默认值</label>
                  <select v-if="defaultTargetType === 'checkbox'" v-model="ruleForm.defaultCheckbox" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option value="true">勾选</option>
                    <option value="false">未勾选</option>
                  </select>
                  <Input v-else type="text" v-model="ruleForm.defaultText" class="h-9" placeholder="默认文本" />
                </div>
              </template>

              <!-- 校验规则 -->
              <template v-else-if="ruleForm.type === 'validation'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件 (文本框)</label>
                  <select v-model="ruleForm.validationTarget" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option v-for="c in textControls" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">校验类型</label>
                  <select v-model="ruleForm.validationType" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option value="text">无特殊校验</option>
                    <option value="number">数字</option>
                    <option value="phone">手机号</option>
                    <option value="idcard">身份证</option>
                    <option value="regex">自定义正则</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5"><label class="text-xs font-medium text-foreground">最小长度</label><Input type="number" v-model="ruleForm.minLength" class="h-9" /></div>
                <div class="flex flex-col gap-1.5"><label class="text-xs font-medium text-foreground">最大长度</label><Input type="number" v-model="ruleForm.maxLength" class="h-9" /></div>
                <div v-if="ruleForm.validationType === 'regex'" class="flex flex-col gap-1.5"><label class="text-xs font-medium text-foreground">正则表达式</label><Input type="text" v-model="ruleForm.pattern" class="h-9" /></div>
              </template>

              <!-- 互斥规则 -->
              <div v-else-if="ruleForm.type === 'mutual_exclusion'" class="flex flex-col gap-1.5">
                <label class="text-xs font-medium text-foreground">互斥控件组 (勾选需要互斥的控件，至少选2个)</label>
                <div class="flex flex-col gap-1.5 rounded-lg bg-muted p-2.5">
                  <label v-for="c in controlsList" :key="c.id" class="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                    <input type="checkbox" :value="c.id" v-model="ruleForm.mutexTargets" class="h-4 w-4 accent-primary" />
                    <span>{{ c.label || c.id }} ({{ c.id }})</span>
                  </label>
                </div>
              </div>

              <!-- 组互斥规则 -->
              <div v-else-if="ruleForm.type === 'group_exclusion'">
                <div v-for="(group, idx) in ruleForm.groups" :key="idx" class="rounded-[10px] border border-border bg-muted p-2.5">
                  <div class="mb-2 flex items-center justify-between">
                    <strong class="text-xs text-foreground">组 {{ idx + 1 }}</strong>
                    <Button type="button" variant="ghost" size="icon-xs" class="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="删除该组" @click="removeRuleGroup(idx)"><Icon name="x" /></Button>
                  </div>
                  <div class="flex flex-col gap-1.5">
                    <label v-for="c in controlsList" :key="c.id" class="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                      <input type="checkbox" :value="c.id" v-model="ruleForm.groups[idx]" class="h-4 w-4 accent-primary" />
                      <span>{{ c.label || c.id }} ({{ c.id }})</span>
                    </label>
                  </div>
                </div>
                <Button type="button" variant="outline" size="sm" class="mt-2 w-full border-dashed border-primary text-primary hover:bg-primary/10 hover:text-primary" @click="ruleForm.groups.push([])"><Icon name="plus" /> 添加组</Button>
              </div>

              <!-- 触发规则 -->
              <template v-else-if="ruleForm.type === 'trigger'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">源控件</label>
                  <select v-model="ruleForm.triggerSource" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">条件</label>
                  <select v-model="ruleForm.triggerCondition" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option value="checked">复选框勾选时</option>
                    <option value="notEmpty">文本框内容非空时</option>
                    <option value="valueEqual">值等于</option>
                  </select>
                  <div v-if="ruleForm.triggerCondition === 'valueEqual'" class="flex flex-col gap-1.5">
                    <label class="text-xs font-medium text-foreground">比较值</label>
                    <Input type="text" v-model="ruleForm.triggerValue" class="h-9" />
                  </div>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">动作</label>
                  <select v-model="ruleForm.triggerAction" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option value="show">显示目标控件</option>
                    <option value="hide">隐藏目标控件</option>
                    <option value="enable">启用目标控件</option>
                    <option value="disable">禁用目标控件</option>
                    <option value="clear">清空目标控件值</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件</label>
                  <select v-model="ruleForm.triggerTarget" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
                  </select>
                </div>
              </template>

              <!-- 值同步规则 -->
              <template v-else-if="ruleForm.type === 'value_sync'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">源控件</label>
                  <select v-model="ruleForm.syncSource" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件</label>
                  <select v-model="ruleForm.syncTarget" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">方向</label>
                  <select v-model="ruleForm.syncDirection" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option value="one_way">单向（源→目标）</option>
                    <option value="two_way">双向（互相同步）</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">变换表达式</label>
                  <select v-model="ruleForm.syncTransform" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option value="">无变换</option>
                    <option value="add(1)">加 1</option>
                    <option value="add(0.01)">加 0.01</option>
                    <option value="multiply(1.1)">乘以 1.1</option>
                    <option value="multiply(0.9)">乘以 0.9</option>
                    <option value="custom">自定义表达式</option>
                  </select>
                  <Input
                    v-if="ruleForm.syncTransform === 'custom'"
                    type="text"
                    v-model="ruleForm.syncTransformCustom"
                    placeholder="例如: multiply(2) 或 add(5)"
                    class="h-9"
                  />
                </div>
              </template>

              <!-- 算术规则 -->
              <template v-else-if="ruleForm.type === 'arithmetic'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">源控件</label>
                  <select v-model="ruleForm.arithSource" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">运算</label>
                  <select v-model="ruleForm.arithOperation" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option value="add">加</option>
                    <option value="sub">减</option>
                    <option value="mul">乘</option>
                    <option value="div">除</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5"><label class="text-xs font-medium text-foreground">操作数</label><Input type="number" step="any" v-model="ruleForm.arithOperand" class="h-9" /></div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件</label>
                  <select v-model="ruleForm.arithTarget" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
                  </select>
                </div>
              </template>

              <!-- 自动填充规则 -->
              <template v-else-if="ruleForm.type === 'auto_fill'">
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">目标控件</label>
                  <select v-model="ruleForm.fillTarget" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option v-for="c in controlsList" :key="c.id" :value="c.id">{{ c.label || c.id }}</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">填充源</label>
                  <select v-model="ruleForm.fillSource" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option value="system.date">当前日期</option>
                    <option value="system.time">当前时间</option>
                    <option value="system.datetime">当前日期时间</option>
                    <option value="system.year">当前年份</option>
                    <option value="system.month">当前月份</option>
                    <option value="system.day">当前日期（日）</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1.5">
                  <label class="text-xs font-medium text-foreground">格式</label>
                  <select v-model="ruleForm.fillFormat" class="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30">
                    <option value="YYYY-MM-DD">YYYY-MM-DD (2025-01-01)</option>
                    <option value="YYYY年MM月DD日">YYYY年MM月DD日 (2025年01月01日)</option>
                    <option value="HH:mm:ss">HH:mm:ss (14:30:00)</option>
                    <option value="YYYY-MM-DD HH:mm:ss">完整日期时间</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY (01/01/2025)</option>
                  </select>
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
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fabric } from 'fabric'
import { api } from '@/api'
import Icon from '@/components/Icon.vue'
import SiteNav from '@/components/SiteNav.vue'
import UserMenu from '@/components/UserMenu.vue'
import { useHideOnScroll } from '@/composables/useHideOnScroll'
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
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'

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
const navWrapEl = ref<HTMLElement | null>(null)
const toolbarEl = ref<HTMLElement | null>(null)
let canvas: fabric.Canvas | null = null
let selectedObj: EditorControlObject | null = null

useHideOnScroll(scrollContainer, navWrapEl, 8, toolbarEl)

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
  if (e.key === 'Escape' && fontDropdownOpen.value) {
    fontDropdownOpen.value = false
    return
  }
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
  fontDropdownOpen.value = false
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
  document.addEventListener('mousedown', onFontDocMousedown)
  init()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  window.removeEventListener('mousemove', onWindowMouseMove)
  window.removeEventListener('mouseup', onWindowMouseUp)
  document.removeEventListener('mousedown', onFontDocMousedown)
  if (canvas) {
    canvas.dispose()
    canvas = null
  }
})
</script>