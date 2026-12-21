<template>
  <DropdownMenu v-if="visible">
    <DropdownMenuTrigger as-child>
      <button
        type="button"
        class="group inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card/90 py-1 pr-1.5 pl-1 text-left shadow-xs transition-all duration-200 hover:border-primary/40 hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[state=open]:border-primary/50 data-[state=open]:bg-secondary/70"
        :aria-label="`当前账号 ${displayName}（管理员）`"
      >
        <Avatar class="size-8 rounded-[10px] after:rounded-[10px]">
          <AvatarFallback class="rounded-[10px] bg-gradient-to-br from-primary to-[#3f7a40] text-[13px] font-bold text-white">
            {{ initial }}
          </AvatarFallback>
        </Avatar>
        <span v-if="!compact" class="hidden min-w-0 flex-col justify-center leading-tight sm:flex">
          <span v-if="loading && !username" class="h-3.5 w-14 animate-pulse rounded bg-muted" aria-hidden="true"></span>
          <span v-else class="max-w-[9rem] truncate text-sm font-semibold text-foreground">{{ displayName }}</span>
          <span class="mt-px text-[11px] font-medium tracking-[0.08em] text-muted-foreground">管理员</span>
        </span>
        <span v-if="compact" class="sr-only">{{ displayName }}</span>
        <Icon
          name="chevron-down"
          :size="14"
          class="mr-0.5 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
        />
      </button>
    </DropdownMenuTrigger>

    <DropdownMenuContent align="end" :side-offset="8" class="w-64 min-w-64 overflow-hidden rounded-xl p-0 shadow-xl">
      <DropdownMenuLabel class="p-0 font-normal">
        <div class="flex items-center gap-3 bg-gradient-to-br from-secondary via-card to-card px-4 py-3.5">
          <Avatar class="size-10 rounded-xl ring-2 ring-primary/10 after:rounded-xl">
            <AvatarFallback class="rounded-xl bg-gradient-to-br from-primary to-[#3f7a40] text-sm font-bold text-white">
              {{ initial }}
            </AvatarFallback>
          </Avatar>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <p class="truncate text-sm font-semibold text-foreground">{{ displayName }}</p>
              <span class="inline-flex shrink-0 items-center rounded-full bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">管理员</span>
            </div>
            <p class="mt-0.5 truncate text-xs text-muted-foreground">当前登录账号</p>
          </div>
        </div>
      </DropdownMenuLabel>
      <div class="h-px bg-border"></div>
      <div class="p-1.5">
        <DropdownMenuItem as-child class="rounded-lg px-2.5 py-2">
          <router-link to="/admin" class="flex w-full items-center gap-2">
            <Icon name="sliders" :size="15" class="text-muted-foreground" /> 管理后台
          </router-link>
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" class="mt-1 rounded-lg px-2.5 py-2" @select="logout">
          <Icon name="log-out" :size="15" /> 退出登录
        </DropdownMenuItem>
      </div>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api, getAuthToken, hasValidToken } from '@/api'
import { authState, logoutAuth } from '@/composables/useAuth'
import Icon from '@/components/Icon.vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

defineProps<{ compact?: boolean }>()

const router = useRouter()
const username = ref('')
const loading = ref(false)
const loadedToken = ref<string | null>(null)

const visible = computed(() => authState.loggedIn)
const displayName = computed(() => username.value || '管理员')
const initial = computed(() => {
  const name = displayName.value.trim()
  return name ? Array.from(name)[0].toUpperCase() : '管'
})

async function loadUser() {
  if (!authState.loggedIn || !hasValidToken()) {
    username.value = ''
    loading.value = false
    return
  }
  const token = getAuthToken()
  if (token && token === loadedToken.value && username.value) return
  loading.value = true
  try {
    const data = await api.me()
    username.value = data.username || ''
    loadedToken.value = token
  } catch {
    username.value = ''
  } finally {
    loading.value = false
  }
}

watch(
  () => authState.loggedIn,
  (loggedIn) => {
    if (loggedIn) {
      loadUser()
    } else {
      username.value = ''
      loadedToken.value = null
      loading.value = false
    }
  },
  { immediate: true },
)

async function logout() {
  logoutAuth()
  await router.push('/')
}
</script>
