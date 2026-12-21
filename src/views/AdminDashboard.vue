<template>
  <InkPage title="仪表盘" :description="`欢迎回来，${username || '管理员'} · ${todayLabel}`">
    <template #actions>
      <InkTooltip text="在新页面查看前台">
        <Button variant="outline" as-child>
          <RouterLink to="/">
            <Icon name="eye" :size="16" />
            查看前台
          </RouterLink>
        </Button>
      </InkTooltip>
      <InkTooltip text="新建空白协议模板">
        <Button as-child>
          <RouterLink to="/admin/editor">
            <Icon name="plus" :size="16" />
            新建模板
          </RouterLink>
        </Button>
      </InkTooltip>
    </template>

    <div v-if="statsLoading" class="ink-loading" role="status">
      <InkSpinner />
      <span>正在加载统计数据...</span>
    </div>
    <InkEmptyState
      v-else-if="!stats"
      icon="alert"
      tone="danger"
      title="无法加载统计数据"
      description="请检查后端服务后重试。"
    >
      <InkTooltip text="重新加载统计数据">
        <Button size="sm" variant="outline" class="rounded-full" @click="loadStats">重新加载</Button>
      </InkTooltip>
    </InkEmptyState>
    <section v-else class="ink-card ink-stats">
      <InkStatCard
        label="模板总数"
        :value="stats.template_count"
        note="可用于发起签署的协议模板"
        icon="file-text"
      />
      <InkStatCard
        label="签署记录"
        :value="stats.record_count"
        note="已归档并可供下载的签署图片"
        icon="list"
      />
      <InkStatCard
        label="手写字体"
        :value="stats.fonts_count"
        note="已上传的手写字体文件"
        icon="type"
      />
    </section>

    <section class="ink-dash-grid">
      <div class="ink-card ink-card--none">
        <div class="ink-panel-head">
          <h2>最近签署</h2>
          <InkTooltip text="查看全部签署记录">
            <RouterLink to="/admin/records" class="ink-panel-link">
              全部记录
              <Icon name="arrow-right" :size="14" />
            </RouterLink>
          </InkTooltip>
        </div>
        <div v-if="recentRecords.length" class="ink-rec-list">
          <RouterLink
            v-for="record in recentRecords"
            :key="record.id"
            to="/admin/records"
            class="ink-rec-row"
          >
            <InkMiniDoc />
            <span class="ink-rec-info">
              <span class="ink-rec-title block">{{ record.template_name || '未命名模板' }}</span>
              <span class="ink-rec-sub">
                <InkBadge v-if="recordPrimaryField(record)">{{ recordPrimaryField(record) }}</InkBadge>
                <span class="truncate">{{ record.ip || '未知来源' }}</span>
              </span>
            </span>
            <span class="ink-rec-time">{{ shortTime(record.created_at) }}</span>
            <Icon name="arrow-right" :size="15" class="shrink-0 text-muted-foreground" />
          </RouterLink>
        </div>
        <p v-else class="m-0 px-6 pb-6 text-[13px] text-muted-foreground">
          暂无签署记录，完成一次签署后将在这里显示。
        </p>
      </div>

      <div class="ink-card ink-card--none">
        <div class="ink-panel-head">
          <h2>快捷入口</h2>
        </div>
        <div class="ink-quick-grid">
          <InkActionTile to="/admin/templates" icon="file-text" title="模板管理" description="新建、编辑与导出协议模板" />
          <InkActionTile to="/admin/records" icon="list" title="签署记录" description="预览、下载或返工签署图片" />
          <InkActionTile to="/admin/fonts" icon="type" title="字体管理" description="上传与管理手写字体" />
          <InkActionTile to="/admin/settings" icon="hand" title="手写设置" description="调整墨迹效果与签名参数" />
        </div>
        <div class="ink-tip-card">
          <Icon name="hand" :size="20" class="shrink-0" />
          <div>
            <b>手写效果已启用</b>
            <span>前往「手写设置」调整墨迹透明度与字体参数</span>
          </div>
        </div>
      </div>
    </section>
  </InkPage>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '@/api'
import type { AdminStats, SigningRecord } from '@/types'
import Icon from '@/components/Icon.vue'
import InkPage from '@/components/ink/InkPage.vue'
import InkStatCard from '@/components/ink/InkStatCard.vue'
import InkActionTile from '@/components/ink/InkActionTile.vue'
import InkBadge from '@/components/ink/InkBadge.vue'
import InkMiniDoc from '@/components/ink/InkMiniDoc.vue'
import InkSpinner from '@/components/ink/InkSpinner.vue'
import InkEmptyState from '@/components/ink/InkEmptyState.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import { Button } from '@/components/ui/button'

const stats = ref<AdminStats | null>(null)
const statsLoading = ref(true)
const recentRecords = ref<SigningRecord[]>([])
const username = ref('')

const todayLabel = computed(() => {
  const now = new Date()
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日 ${weekdays[now.getDay()]}`
})

function recordPrimaryField(record: SigningRecord): string {
  const values = Object.values(record.fields ?? {}).filter((v) => typeof v === 'string' || typeof v === 'number')
  return values.length ? String(values[0]) : ''
}

function shortTime(value: string): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

async function loadStats() {
  statsLoading.value = true
  try {
    const [statsData, recordsPage, me] = await Promise.allSettled([
      api.getStats(),
      api.listRecords(1, 4).then(r => r.items),
      api.me(),
    ])
    if (statsData.status === 'fulfilled') {
      stats.value = statsData.value
    } else {
      stats.value = null
      console.error(statsData.reason)
    }
    recentRecords.value = recordsPage.status === 'fulfilled' ? (recordsPage.value ?? []) : []
    if (me.status === 'fulfilled') username.value = me.value.username || ''
  } finally {
    statsLoading.value = false
  }
}

onMounted(loadStats)
</script>
