<template>
  <div>
    <SiteNav />

    <section class="ink-hero">
      <div class="ink-hero-inner">
        <div>
          <span class="ink-eyebrow">协议签署系统 · INKFLOW</span>
          <h1>让每一次签署，<br />都如<em>墨落纸</em>般从容。</h1>
          <p class="ink-lead">
            在线创建协议模板、配置手写字体，按规则填写后一键生成签署图片，清晰留痕、随时归档。
          </p>
          <div class="ink-hero-actions">
            <InkTooltip text="新建协议模板并配置控件">
              <Button size="lg" class="rounded-xl" as-child>
                <RouterLink to="/admin/editor">
                  <Icon name="plus" :size="17" />
                  创建新模板
                </RouterLink>
              </Button>
            </InkTooltip>
            <InkTooltip text="跳转到模板库列表">
              <Button size="lg" variant="outline" class="rounded-xl" as-child>
                <a href="#library">
                  <Icon name="folder" :size="17" />
                  浏览模板库
                </a>
              </Button>
            </InkTooltip>
          </div>
          <div class="ink-hero-points">
            <span class="ink-hero-point"><Icon name="hand" :size="16" />手写字体签名</span>
            <span class="ink-hero-point"><Icon name="sliders" :size="16" />条件规则引擎</span>
            <span class="ink-hero-point"><Icon name="download" :size="16" />自动归档成图</span>
          </div>
        </div>

        <div class="ink-hero-visual" aria-hidden="true">
          <div class="ink-hero-sheet-2"></div>
          <div class="ink-hero-sheet">
            <span class="ink-doc-line dark"></span>
            <span class="ink-doc-line w90"></span>
            <span class="ink-doc-line w80"></span>
            <span class="ink-doc-line w90"></span>
            <span class="ink-doc-line w65"></span>
            <span class="ink-doc-line w80"></span>
            <span class="ink-doc-line w90"></span>
            <span class="ink-doc-line w65"></span>
            <span class="ink-doc-line w80"></span>
            <div class="sign-area">
              <span class="sign-name">张三</span>
              <span class="ink-doc-seal">墨流</span>
            </div>
          </div>
          <div class="ink-hero-badge">
            <span class="ink-hero-badge-ic"><Icon name="check" :size="15" /></span>
            <span>签署完成<small>已归档为 PNG 图片</small></span>
          </div>
        </div>
      </div>
    </section>

    <section id="features" class="px-6 pt-2 pb-6">
      <div class="mx-auto grid max-w-[1180px] grid-cols-1 gap-5 md:grid-cols-3">
        <div v-for="f in features" :key="f.title" class="ink-card ink-card--md flex items-start gap-4">
          <span class="ink-empty-icon !h-11 !w-11 !rounded-xl">
            <Icon :name="f.icon" :size="20" />
          </span>
          <div>
            <h3 class="mb-1 text-[15px] font-bold text-foreground">{{ f.title }}</h3>
            <p class="m-0 text-[13px] leading-relaxed text-muted-foreground">{{ f.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <main id="library" class="ink-library">
      <div class="ink-library-inner">
        <div class="ink-library-head">
          <div>
            <h2>模板库</h2>
            <p>选择一份协议模板，填写表单后即可发起签署</p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <InkSearchInput v-model="keyword" placeholder="搜索模板名称" aria-label="搜索模板名称" />
            <InkBadge tone="paper">共 {{ total }} 份模板</InkBadge>
          </div>
        </div>

        <div v-if="loading" class="ink-tpl-grid" aria-busy="true" aria-label="模板加载中">
          <div v-for="i in 6" :key="i" class="ink-card animate-pulse overflow-hidden">
            <div class="aspect-[16/10] bg-muted"></div>
            <div class="space-y-2 p-4">
              <div class="h-4 w-2/3 rounded bg-muted"></div>
              <div class="h-3 w-1/3 rounded bg-muted"></div>
            </div>
          </div>
        </div>

        <InkEmptyState
          v-else-if="loadError"
          icon="alert"
          tone="danger"
          title="后端连接失败"
          description="请确认服务是否正在运行，然后重试。"
        >
          <InkTooltip text="重新加载模板列表">
            <Button size="sm" variant="outline" class="rounded-full" @click="fetchTemplates">重新加载</Button>
          </InkTooltip>
        </InkEmptyState>

        <InkEmptyState
          v-else-if="!templates.length && keyword.trim()"
          icon="search"
          title="没有匹配的模板"
          description="换一个关键词试试。"
        />

        <InkEmptyState
          v-else-if="!templates.length"
          icon="file-text"
          title="暂无任何模板"
          description="点击「创建新模板」来开启您的第一份协议。"
        >
          <InkTooltip text="创建您的第一份协议模板">
            <Button size="sm" class="rounded-full px-5" as-child>
              <RouterLink to="/admin/editor">创建新模板</RouterLink>
            </Button>
          </InkTooltip>
        </InkEmptyState>

        <template v-else>
        <div class="ink-tpl-grid">
          <InkTemplateCard
            v-for="t in templates"
            :id="`card-${t.id}`"
            :key="t.id"
            :name="t.name || '未命名模板'"
            :image-url="t.bg_image_url"
            :meta="`创建于 ${formatDate(t.created_at || '')}`"
            :deletable="authState.loggedIn"
            public-card
            tag="协议模板"
            @delete="deleteTemplate(t)"
          >
            <InkTooltip text="填写表单并生成签署图片">
              <Button size="sm" class="rounded-full" as-child>
                <RouterLink :to="`/sign?template_id=${t.id}`">
                  <Icon name="pencil" :size="14" />
                  前往签署
                </RouterLink>
              </Button>
            </InkTooltip>
            <InkTooltip v-if="authState.loggedIn" text="进入后台配置模板">
              <Button size="sm" variant="outline" class="rounded-full" as-child>
                <RouterLink :to="`/admin/editor?id=${t.id}`">
                  <Icon name="sliders" :size="14" />
                  配置
                </RouterLink>
              </Button>
            </InkTooltip>
          </InkTemplateCard>
        </div>
        <InkPagination
          v-if="!loading && !loadError && total > 0"
          :page="page"
          :page-size="pageSize"
          :total="total"
          item-label="份模板"
          @update:page="onPageChange"
        />
        </template>
      </div>
    </main>

    <footer class="ink-site-footer">
      <div class="ink-site-footer-inner">
        <InkBrand size="sm" to="/" />
        <span>让签署如墨水流淌般自然 · 协议签署系统</span>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/api'
import type { Template } from '@/types'
import Icon from '@/components/Icon.vue'
import SiteNav from '@/components/SiteNav.vue'
import InkBrand from '@/components/ink/InkBrand.vue'
import InkTemplateCard from '@/components/ink/InkTemplateCard.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import InkEmptyState from '@/components/ink/InkEmptyState.vue'
import InkPagination from '@/components/ink/InkPagination.vue'
import InkSearchInput from '@/components/ink/InkSearchInput.vue'
import InkBadge from '@/components/ink/InkBadge.vue'
import { showToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { useAuth } from '@/composables/useAuth'
import { formatDate } from '@/utils/date'
import { PAGE_SIZE_TEMPLATES, totalPages } from '@/components/ink/pagination'
import { Button } from '@/components/ui/button'

const features = [
  { icon: 'hand', title: '手写字体签名', desc: '支持上传手写字体，签署效果自然逼真，还原纸面手感。' },
  { icon: 'file-text', title: '模板即点即用', desc: '预设协议模板，免配置直接发起签署，编辑保存即生效。' },
  { icon: 'download', title: '一键导出归档', desc: '签署完成自动生成签署图片，随时预览、下载、留档。' },
]

const templates = ref<Template[]>([])
const keyword = ref('')
const page = ref(1)
const pageSize = PAGE_SIZE_TEMPLATES
const total = ref(0)
const loading = ref(true)
const loadError = ref(false)
const { confirm } = useConfirm()
const { authState } = useAuth()
let searchTimer: ReturnType<typeof setTimeout> | null = null
let loadSeq = 0

async function fetchTemplates() {
  const seq = ++loadSeq
  loading.value = true
  loadError.value = false
  try {
    const data = await api.listTemplates(page.value, pageSize, keyword.value)
    if (seq !== loadSeq) return
    const maxPage = totalPages(data.total, pageSize)
    if (page.value > maxPage) {
      page.value = maxPage
      await fetchTemplates()
      return
    }
    templates.value = data.items
    total.value = data.total
  } catch {
    if (seq !== loadSeq) return
    loadError.value = true
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

function onPageChange(next: number) {
  page.value = next
  fetchTemplates()
}

watch(keyword, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    fetchTemplates()
  }, 300)
})

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})

async function deleteTemplate(t: Template) {
  if (!await confirm(`确定要删除模板《${t.name}》吗？删除后所有配置及关联的签署链接都将失效。`, '删除模板', 'danger')) return
  try {
    await api.deleteTemplate(t.id)
    showToast('模板已永久删除', 'success')
    const card = document.getElementById(`card-${t.id}`)
    const refresh = () => {
      if (templates.value.length === 1 && page.value > 1) page.value -= 1
      fetchTemplates()
    }
    if (card) {
      card.style.opacity = '0'
      card.style.transform = 'scale(0.9)'
      window.setTimeout(refresh, 300)
    } else {
      refresh()
    }
  } catch (err) {
    showToast((err as Error).message || '请求失败，请检查网络', 'error')
  }
}

onMounted(fetchTemplates)
</script>
