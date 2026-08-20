<template>
  <div>
    <header class="sticky top-0 z-100 h-[58px] border-b bg-card/88 backdrop-blur">
      <div class="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-4 px-4">
        <router-link to="/" class="inline-flex items-center gap-2 text-foreground no-underline">
          <span class="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary text-white">
            <Icon name="file-text" :size="20" />
          </span>
          <span class="text-lg font-bold tracking-wide">墨流 <em class="font-semibold text-muted-foreground not-italic">Inkflow</em></span>
        </router-link>
        <div class="flex items-center gap-3">
          <UserMenu />
          <Button v-if="!authState.loggedIn" variant="outline" size="sm" class="hidden rounded-full sm:inline-flex" as-child>
            <router-link to="/admin"><Icon name="sliders" :size="16" /> 管理后台</router-link>
          </Button>
          <Button size="sm" class="rounded-full shadow-sm" as-child>
            <router-link to="/admin/editor"><Icon name="plus" :size="16" /> 创建新模板</router-link>
          </Button>
        </div>
      </div>
    </header>

    <section class="border-b bg-gradient-to-b from-primary/20 to-background px-4 pt-20 pb-16 text-center">
      <div class="mx-auto max-w-2xl animate-[fadeInUp_0.5s_ease_both]">
        <p class="mb-4 text-xs font-semibold tracking-[0.18em] text-primary uppercase">协议签署系统</p>
        <h1 class="mb-4 text-[clamp(2.5rem,6vw,4rem)] leading-tight font-extrabold tracking-tight text-foreground">
          墨流 <span class="text-primary">Inkflow</span>
        </h1>
        <p class="mb-3 text-[clamp(1.125rem,2.5vw,1.5rem)] font-semibold text-muted-foreground">让签署如墨水流淌般自然</p>
        <p class="mx-auto mb-9 max-w-xl text-base text-muted-foreground">在线创建协议模板、配置手写字体，一键发起签署并自动归档成图。</p>
        <div class="flex flex-wrap justify-center gap-4">
          <Button size="lg" class="rounded-full px-7 shadow-md" as-child>
            <router-link to="/admin/editor"><Icon name="plus" :size="18" /> 创建新模板</router-link>
          </Button>
          <Button size="lg" variant="outline" class="rounded-full px-7" as-child>
            <a href="#template-library"><Icon name="folder" :size="18" /> 浏览模板库</a>
          </Button>
        </div>
      </div>
    </section>

    <section class="px-4 pt-16 pb-8">
      <div class="mx-auto w-full max-w-7xl">
        <p class="mb-6 text-center text-xs font-semibold tracking-[0.18em] text-primary uppercase">为什么选择墨流</p>
        <div class="grid grid-cols-1 gap-6 md:grid-cols-3">
          <Card v-for="(f, i) in features" :key="f.title"
                class="animate-[fadeInUp_0.5s_ease_both] p-7 text-center transition-all hover:-translate-y-1 hover:border-primary hover:shadow-xl"
                :style="{ animationDelay: `${i * 0.08}s` }">
            <div class="mx-auto mb-4 flex h-13 w-13 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Icon :name="f.icon" :size="22" />
            </div>
            <h3 class="mb-2 text-lg font-bold text-foreground">{{ f.title }}</h3>
            <p class="text-sm leading-relaxed text-muted-foreground">{{ f.desc }}</p>
          </Card>
        </div>
      </div>
    </section>

    <main class="px-4 pt-12 pb-16" id="template-library">
      <div class="mx-auto w-full max-w-7xl">
        <div class="mb-7 flex items-end justify-between gap-4">
          <div>
            <p class="mb-1 text-xs font-semibold tracking-[0.18em] text-primary uppercase">Template Library</p>
            <h2 class="text-2xl font-bold text-foreground">模板库</h2>
          </div>
          <Button size="sm" class="rounded-full shadow-sm" as-child>
            <router-link to="/admin/editor"><Icon name="plus" :size="16" /> 新建</router-link>
          </Button>
        </div>

        <div class="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
          <div v-if="loading" class="col-span-full py-14 text-center text-muted-foreground">正在加载模板库...</div>

          <div v-else-if="!templates.length && !loadError"
               class="col-span-full rounded-3xl border-2 border-dashed bg-card px-8 py-14 text-center">
            <div class="mx-auto mb-4 flex h-18 w-18 items-center justify-center rounded-[20px] bg-primary/10 text-primary">
              <Icon name="file-text" :size="36" />
            </div>
            <h3 class="mb-2 text-xl font-bold text-foreground">暂无任何模板</h3>
            <p class="mb-6 text-sm text-muted-foreground">点击「创建新模板」来开启您的第一份协议。</p>
            <Button class="rounded-full px-7" as-child>
              <router-link to="/admin/editor">创建新模板</router-link>
            </Button>
          </div>

          <template v-else>
            <Card v-for="t in templates" :key="t.id"
                  class="group animate-[fadeInUp_0.4s_ease_both] flex flex-col overflow-hidden"
                  :id="`card-${t.id}`">
              <Button variant="ghost" size="icon-sm" :aria-label="`删除模板 ${t.name || '未命名模板'}`"
                      class="absolute top-2.5 right-2.5 z-10 bg-card/90 text-muted-foreground opacity-0 transition-all group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive"
                      @click="deleteTemplate(t)">
                <Icon name="trash" :size="14" />
              </Button>
              <div class="relative aspect-16/10 overflow-hidden bg-gradient-to-br from-muted to-border">
                <img v-if="t.bg_image_url" :src="t.bg_image_url" alt="bg" loading="lazy"
                     class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
                <div v-else class="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/20 via-card to-muted text-muted-foreground">
                  <Icon name="file-text" :size="30" />
                  <span class="max-w-4/5 truncate text-[13px] font-semibold tracking-wider">{{ t.name || '未命名模板' }}</span>
                </div>
              </div>
              <div class="flex flex-1 flex-col gap-1 px-5 py-4">
                <h3 class="truncate text-[17px] font-bold text-foreground">{{ t.name || '未命名模板' }}</h3>
                <p class="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Icon name="eye" :size="14" /> 更新于 {{ formatDate(t.created_at) }}
                </p>
                <div class="mt-3 grid grid-cols-2 gap-2">
                  <Button size="sm" class="rounded-full shadow-sm" as-child>
                    <router-link :to="`/sign?template_id=${t.id}`"><Icon name="pencil" :size="15" /> 前往签署</router-link>
                  </Button>
                  <Button size="sm" variant="outline" class="rounded-full" as-child>
                    <router-link :to="`/admin/editor?id=${t.id}`"><Icon name="sliders" :size="15" /> 配置</router-link>
                  </Button>
                </div>
              </div>
            </Card>
          </template>

          <p v-if="loadError" class="col-span-full flex items-center justify-center gap-2 py-14 text-destructive">
            <Icon name="alert" :size="16" /> 后端连接失败，请确认服务是否运行。
          </p>
        </div>
      </div>
    </main>

    <footer class="border-t px-4 py-8 text-center">
      <p class="text-[13px] text-muted-foreground">© 2026 墨流 Inkflow · 协议签署系统</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/api'
import type { Template } from '@/types'
import Icon from '@/components/Icon.vue'
import UserMenu from '@/components/UserMenu.vue'
import { useToast } from '@/composables/useToast'
import { useAuth } from '@/composables/useAuth'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const features = [
  { icon: 'hand', title: '手写字体签名', desc: '支持上传手写字体，签署效果自然逼真，还原纸面手感。' },
  { icon: 'file-text', title: '模板即点即用', desc: '预设协议模板，免配置直接发起签署，编辑保存即生效。' },
  { icon: 'download', title: '一键导出归档', desc: '签署完成自动生成签署图片，随时预览、下载、留档。' },
]

const templates = ref<Template[]>([])
const loading = ref(true)
const loadError = ref(false)
const { showToast } = useToast()
const { authState } = useAuth()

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
  if (!confirm(`警告：确定要删除模板《${t.name}》吗？\n删除后所有配置及关联的签署链接都将失效。`)) return
  try {
    await api.deleteTemplate(t.id)
    showToast('模板已永久删除', 'success')
    const card = document.getElementById(`card-${t.id}`)
    if (card) {
      card.style.opacity = '0'
      card.style.transform = 'scale(0.9)'
      window.setTimeout(fetchTemplates, 300)
    } else {
      fetchTemplates()
    }
  } catch (err) {
    showToast((err as Error).message || '请求失败，请检查网络', 'error')
  }
}

onMounted(fetchTemplates)
</script>