<template>
  <div class="ink-login-page">
    <header class="ink-login-header">
      <InkBrand to="/" />
      <InkBackButton fallback="/" aria-label="返回首页" tooltip="返回首页" label="返回首页" />
    </header>

    <main class="ink-login-main">
      <div class="ink-login-card">
        <section class="ink-login-brand">
          <div>
            <span class="ink-eyebrow">协议签署系统</span>
            <h1>让每一次签署，<br />都清晰留痕。</h1>
            <p>在线创建协议模板、配置手写字体，一键发起签署并自动归档成图。</p>
          </div>
          <ul class="ink-login-points">
            <li>
              <span class="lp-icon"><Icon name="sliders" :size="15" /></span>
              模板与手写字体统一管理
            </li>
            <li>
              <span class="lp-icon"><Icon name="pencil" :size="15" /></span>
              表单填写后一键生成签署图片
            </li>
            <li>
              <span class="lp-icon"><Icon name="download" :size="15" /></span>
              签署记录可查、可预览、可下载
            </li>
          </ul>
        </section>

        <section class="ink-login-form-side">
          <div class="ink-login-form-head">
            <span class="head-icon"><Icon name="user" :size="20" /></span>
            <div>
              <h2>管理员登录</h2>
              <p>使用管理员账号进入管理后台</p>
            </div>
          </div>

          <form class="ink-login-form" @submit.prevent="submit">
            <InkFormField label="用户名" for-id="login-username" required :error="errors.username">
              <div class="ink-input-wrap">
                <Icon name="user" :size="16" />
                <Input
                  id="login-username"
                  ref="usernameRef"
                  v-model="username"
                  type="text"
                  autocomplete="username"
                  placeholder="请输入用户名"
                  class="h-11 rounded-[11px] pl-[38px]"
                  :aria-invalid="!!errors.username"
                  :class="{ 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20': errors.username }"
                />
              </div>
            </InkFormField>

            <InkFormField label="密码" for-id="login-password" required :error="errors.password">
              <div class="ink-input-wrap">
                <Icon name="lock" :size="16" />
                <Input
                  id="login-password"
                  ref="passwordRef"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="请输入密码"
                  class="ink-input-pw h-11 rounded-[11px] pr-[42px] pl-[38px]"
                  :aria-invalid="!!errors.password"
                  :class="{ 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20': errors.password }"
                />
                <InkTooltip :text="showPassword ? '隐藏密码' : '显示密码'">
                  <button
                    type="button"
                    class="ink-toggle"
                    :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                    :aria-pressed="showPassword"
                    @click="showPassword = !showPassword"
                  >
                    <Icon :name="showPassword ? 'eye-off' : 'eye'" :size="16" />
                  </button>
                </InkTooltip>
              </div>
            </InkFormField>

            <p
              v-if="error"
              class="m-0 rounded-[10px] border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {{ error }}
            </p>

            <InkTooltip text="登录管理后台">
              <Button type="submit" class="mt-1 h-11 w-full rounded-[11px] text-sm" size="lg" :disabled="loading">
                <InkSpinner v-if="loading" size="sm" light />
                <span>{{ loading ? '登录中...' : '登 录' }}</span>
              </Button>
            </InkTooltip>
          </form>

          <p class="ink-login-note">仅限管理员使用，登录后可管理模板、字体与签署记录</p>
        </section>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { api } from '@/api'
import { refreshAuth } from '@/composables/useAuth'
import Icon from '@/components/Icon.vue'
import InkBackButton from '@/components/ink/InkBackButton.vue'
import InkBrand from '@/components/ink/InkBrand.vue'
import InkFormField from '@/components/ink/InkFormField.vue'
import InkSpinner from '@/components/ink/InkSpinner.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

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

function focusFirstInvalid() {
  nextTick(() => {
    const firstField = errors.value.username ? usernameRef.value?.$el : passwordRef.value?.$el
    firstField?.querySelector?.('input')?.focus() ?? firstField?.focus?.()
  })
}

async function submit() {
  error.value = ''
  if (!validate()) {
    focusFirstInvalid()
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
    focusFirstInvalid()
  } finally {
    loading.value = false
  }
}
</script>
