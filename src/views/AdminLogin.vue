<template>
  <div class="flex min-h-dvh items-center justify-center bg-gradient-to-br from-background to-accent p-4">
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
            <Label for="login-username">用户名 <span class="text-destructive">*</span></Label>
            <div class="relative">
              <Icon name="user" :size="16"
                    class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input id="login-username" ref="usernameRef" v-model="username" type="text" autocomplete="username"
                     placeholder="admin" class="pl-9" :class="{ 'border-destructive focus-visible:ring-destructive': errors.username }" />
            </div>
            <p v-if="errors.username" class="text-xs text-destructive">{{ errors.username }}</p>
          </div>

          <div class="space-y-1.5">
            <Label for="login-password">密码 <span class="text-destructive">*</span></Label>
            <div class="relative">
              <Icon name="lock" :size="16"
                    class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input id="login-password" ref="passwordRef" v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password"
                     placeholder="请输入密码" class="pl-9 pr-9" :class="{ 'border-destructive focus-visible:ring-destructive': errors.password }" />
              <button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                      @click="showPassword = !showPassword" tabindex="-1">
                <Icon :name="showPassword ? 'eye-off' : 'eye'" :size="16" />
              </button>
            </div>
            <p v-if="errors.password" class="text-xs text-destructive">{{ errors.password }}</p>
          </div>

          <p v-if="error" class="text-center text-sm text-destructive">{{ error }}</p>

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
import { nextTick, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { api } from '@/api'
import { refreshAuth } from '@/composables/useAuth'
import Icon from '@/components/Icon.vue'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const router = useRouter()
const route = useRoute()
const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')
const showPassword = ref(false)
const errors = ref<{ username?: string; password?: string }>({})
const usernameRef = ref<InstanceType<typeof Input> | null>(null)
const passwordRef = ref<InstanceType<typeof Input> | null>(null)

function validate() {
  errors.value = {}
  if (!username.value) errors.value.username = '请输入用户名'
  if (!password.value) errors.value.password = '请输入密码'
  return Object.keys(errors.value).length === 0
}

async function submit() {
  error.value = ''
  if (!validate()) {
    nextTick(() => {
      const firstField = errors.value.username ? usernameRef.value?.$el : passwordRef.value?.$el
      firstField?.querySelector?.('input')?.focus() ?? firstField?.focus?.()
    })
    return
  }
  loading.value = true
  try {
    const data = await api.login(username.value, password.value)
    api.setToken(data.token)
    refreshAuth()
    const redirect = route.query.redirect
    router.push(typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/admin')
  } catch (err) {
    error.value = (err as Error).message || '登录失败'
    nextTick(() => {
      const firstField = errors.value.username ? usernameRef.value?.$el : passwordRef.value?.$el
      firstField?.querySelector?.('input')?.focus() ?? firstField?.focus?.()
    })
  } finally {
    loading.value = false
  }
}
</script>