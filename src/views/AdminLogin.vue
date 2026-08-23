<template>
  <div class="flex min-h-screen items-center justify-center bg-gradient-to-br from-background to-accent p-4">
    <form class="w-full max-w-sm" @submit.prevent="submit">
      <Card class="p-8">
        <div class="mb-6 flex flex-col items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Icon name="pencil" :size="22" />
          </div>
          <div class="text-center">
            <h2 class="text-xl font-bold tracking-wide text-foreground">墨流 Inkflow</h2>
            <p class="mt-1 text-sm text-muted-foreground">管理登录</p>
          </div>
        </div>

        <div class="space-y-4">
          <div class="space-y-1.5">
            <Label for="login-username">用户名</Label>
            <div class="relative">
              <Icon name="user" :size="16"
                    class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input id="login-username" v-model="username" type="text" autocomplete="username"
                     placeholder="admin" class="pl-9" />
            </div>
          </div>

          <div class="space-y-1.5">
            <Label for="login-password">密码</Label>
            <div class="relative">
              <Icon name="lock" :size="16"
                    class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input id="login-password" v-model="password" type="password" autocomplete="current-password"
                     placeholder="请输入密码" class="pl-9" />
            </div>
          </div>

          <Alert v-if="error" variant="destructive" class="justify-center">
            <AlertDescription class="text-sm">{{ error }}</AlertDescription>
          </Alert>

          <Button type="submit" class="w-full" size="lg" :disabled="loading">
            {{ loading ? '登录中...' : '登 录' }}
          </Button>

          <router-link to="/"
                       class="inline-flex w-full items-center justify-center gap-1 text-sm text-muted-foreground transition-colors hover:text-primary">
            <Icon name="arrow-left" :size="14" /> 返回首页
          </router-link>
        </div>
      </Card>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { api } from '@/api'
import { refreshAuth } from '@/composables/useAuth'
import Icon from '@/components/Icon.vue'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const router = useRouter()
const route = useRoute()
const username = ref('admin')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function submit() {
  if (!username.value || !password.value) {
    error.value = '请输入用户名和密码'
    return
  }
  loading.value = true
  error.value = ''
  try {
    const data = await api.login(username.value, password.value)
    api.setToken(data.token)
    refreshAuth()
    const redirect = route.query.redirect
    router.push(typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/admin')
  } catch (err) {
    error.value = (err as Error).message || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>