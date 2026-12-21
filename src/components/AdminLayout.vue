<template>
  <div class="ink-admin">
    <aside class="ink-sidebar" aria-label="管理后台导航">
      <InkBackButton on-dark mobile-only />
      <InkBrand to="/" on-dark />
      <div class="ink-side-label">工作台</div>
      <nav class="ink-side-nav">
        <RouterLink
          v-for="item in ADMIN_NAV_ITEMS"
          :key="item.to"
          :to="item.to"
          class="ink-nav-link"
          :class="{ active: item.match(route.path) }"
          :aria-current="item.match(route.path) ? 'page' : undefined"
        >
          <Icon :name="item.icon" :size="17" />
          {{ item.label }}
        </RouterLink>
      </nav>
      <div class="ink-side-foot">
        <div class="ink-account">
          <span class="ink-avatar" aria-hidden="true">{{ initial }}</span>
          <div class="ink-account-info">
            <div class="ink-account-name">{{ displayName }}</div>
            <div class="ink-account-role">管理员</div>
          </div>
        </div>
        <InkTooltip text="退出当前管理员账号">
          <button type="button" class="ink-side-logout" @click="logout">
            <Icon name="log-out" :size="16" />
            退出登录
          </button>
        </InkTooltip>
      </div>
      <InkTooltip text="打开导航菜单">
        <button
          type="button"
          class="ink-mobile-menu-btn"
          aria-label="打开导航菜单"
          :aria-expanded="drawerOpen"
          @click="drawerOpen = true"
        >
          <Icon name="list" :size="18" />
        </button>
      </InkTooltip>
    </aside>

    <div class="ink-workspace">
      <header class="ink-topbar">
        <div class="ink-crumb">
          管理中心 <span aria-hidden="true">/</span>
          <strong>{{ currentLabel }}</strong>
        </div>
        <div class="ink-topbar-right">
          <InkTooltip text="打开前台页面">
            <RouterLink to="/" class="ink-top-link">
              <Icon name="external" :size="14" />
              查看前台
            </RouterLink>
          </InkTooltip>
          <span class="ink-avatar !h-8 !w-8 !rounded-[9px] !text-[12px]" aria-hidden="true" :title="displayName">{{ initial }}</span>
        </div>
      </header>
      <main class="ink-workspace-main">
        <router-view />
      </main>
    </div>

    <div
      class="ink-drawer-overlay"
      :class="{ open: drawerOpen }"
      aria-hidden="true"
      @click="drawerOpen = false"
    ></div>
    <div
      class="ink-mobile-drawer"
      :class="{ open: drawerOpen }"
      role="dialog"
      aria-modal="true"
      aria-label="导航菜单"
    >
      <div class="ink-drawer-head">
        <InkBrand to="/" on-dark />
        <InkTooltip text="关闭导航菜单">
          <button
            ref="closeBtn"
            type="button"
            class="ink-drawer-close"
            aria-label="关闭导航菜单"
            @click="drawerOpen = false"
          >
            <Icon name="x" :size="18" />
          </button>
        </InkTooltip>
      </div>
      <div class="ink-side-label">工作台</div>
      <nav class="ink-side-nav">
        <RouterLink
          v-for="item in ADMIN_NAV_ITEMS"
          :key="item.to"
          :to="item.to"
          class="ink-nav-link"
          :class="{ active: item.match(route.path) }"
          :aria-current="item.match(route.path) ? 'page' : undefined"
          @click="drawerOpen = false"
        >
          <Icon :name="item.icon" :size="17" />
          {{ item.label }}
        </RouterLink>
      </nav>
      <div class="ink-side-foot">
        <div class="ink-account">
          <span class="ink-avatar" aria-hidden="true">{{ initial }}</span>
          <div class="ink-account-info">
            <div class="ink-account-name">{{ displayName }}</div>
            <div class="ink-account-role">管理员</div>
          </div>
        </div>
        <InkTooltip text="退出当前管理员账号">
          <button type="button" class="ink-side-logout" @click="logout">
            <Icon name="log-out" :size="16" />
            退出登录
          </button>
        </InkTooltip>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import { authState, logoutAuth } from '@/composables/useAuth'
import Icon from '@/components/Icon.vue'
import InkBrand from '@/components/ink/InkBrand.vue'
import InkBackButton from '@/components/ink/InkBackButton.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import { ADMIN_NAV_ITEMS, initialsOf, resolveAdminCrumb } from '@/components/ink/navigation'

const route = useRoute()
const router = useRouter()
const drawerOpen = ref(false)
const closeBtn = ref<HTMLButtonElement | null>(null)
const username = ref('')

const currentLabel = computed(() => resolveAdminCrumb(route.path))
const displayName = computed(() => username.value || '管理员')
const initial = computed(() => initialsOf(displayName.value))

async function loadUser() {
  if (!authState.loggedIn) {
    username.value = ''
    return
  }
  try {
    const data = await api.me()
    username.value = data.username || ''
  } catch {
    username.value = ''
  }
}

async function logout() {
  drawerOpen.value = false
  logoutAuth()
  await router.push('/')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && drawerOpen.value) {
    drawerOpen.value = false
  }
}

watch(drawerOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
  if (open) {
    nextTick(() => closeBtn.value?.focus())
  }
})

watch(() => route.fullPath, () => {
  drawerOpen.value = false
})

watch(() => authState.loggedIn, loadUser, { immediate: true })

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  document.removeEventListener('keydown', onKeydown)
})

document.addEventListener('keydown', onKeydown)
</script>
