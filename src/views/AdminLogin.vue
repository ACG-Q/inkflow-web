<template>
  <div class="login-page">
    <form class="login-card" @submit.prevent="submit">
      <h2>🔐 管理登录</h2>
      <p class="login-subtitle">请输入管理员账号与密码</p>
      <label class="login-field">
        <span>用户名</span>
        <input v-model="username" type="text" autocomplete="username" placeholder="admin" />
      </label>
      <label class="login-field">
        <span>密码</span>
        <input v-model="password" type="password" autocomplete="current-password" placeholder="请输入密码" />
      </label>
      <p v-if="error" class="login-error">{{ error }}</p>
      <button type="submit" class="login-btn" :disabled="loading">
        {{ loading ? '登录中...' : '登 录' }}
      </button>
      <router-link to="/" class="login-back">← 返回首页</router-link>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import '../styles/admin_login.css'

const router = useRouter()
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
    router.push('/admin')
  } catch (err) {
    error.value = (err as Error).message || '登录失败'
  } finally {
    loading.value = false
  }
}
</script>
