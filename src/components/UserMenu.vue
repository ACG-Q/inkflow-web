<template>
  <DropdownMenu v-if="visible">
    <DropdownMenuTrigger as-child>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 text-muted-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        :aria-label="`当前用户 ${username}`"
      >
        <Avatar class="ring-2 ring-border">
          <AvatarFallback class="bg-primary font-bold text-white">{{ initial }}</AvatarFallback>
        </Avatar>
        <Icon v-if="!compact" name="chevron-down" :size="14" />
      </button>
    </DropdownMenuTrigger>

    <DropdownMenuContent align="end" :side-offset="8" class="min-w-56 p-1.5 shadow-lg">
      <DropdownMenuLabel>
        <div class="flex items-center gap-2.5 px-1 py-1">
          <Avatar>
            <AvatarFallback class="bg-primary font-bold text-white">{{ initial }}</AvatarFallback>
          </Avatar>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold">{{ username }}</p>
            <p class="text-xs text-muted-foreground">管理员</p>
          </div>
        </div>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem as-child>
        <router-link to="/admin" class="flex items-center gap-2">
          <Icon name="sliders" :size="15" /> 管理后台
        </router-link>
      </DropdownMenuItem>
      <DropdownMenuItem variant="destructive" @select="logout">
        <Icon name="log-out" :size="15" /> 登出
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, hasValidToken } from '@/api'
import { authState, logoutAuth, refreshAuth } from '@/composables/useAuth'
import Icon from '@/components/Icon.vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const props = defineProps<{ compact?: boolean }>()

const router = useRouter()
const username = ref('管理员')

const visible = computed(() => authState.loggedIn)
const initial = computed(() => (username.value.trim() ? username.value.trim()[0].toUpperCase() : '管'))

async function logout() {
  logoutAuth()
  await router.push('/')
}

onMounted(async () => {
  refreshAuth()
  if (!hasValidToken()) return
  try {
    const data = await api.me()
    if (data.username) username.value = data.username
  } catch {
    username.value = '管理员'
  }
})
</script>