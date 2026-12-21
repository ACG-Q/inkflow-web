<template>
  <header class="ink-site-header">
    <div class="ink-site-header-inner">
      <div class="ink-site-left">
        <InkBackButton mobile-only />
        <InkBrand to="/" />
        <nav class="ink-site-links" aria-label="主导航">
          <a href="#library" @click="menuOpen = false">模板库</a>
          <a href="#features" @click="menuOpen = false">手写能力</a>
          <RouterLink to="/admin">管理后台</RouterLink>
        </nav>
      </div>
      <div class="ink-site-right">
        <InkTooltip :text="menuOpen ? '关闭导航' : '打开导航'">
          <button
            type="button"
            class="ink-site-menu-btn ink-top-link"
            :aria-expanded="menuOpen"
            :aria-label="menuOpen ? '关闭导航' : '打开导航'"
            @click="menuOpen = !menuOpen"
          >
            <Icon :name="menuOpen ? 'x' : 'list'" :size="20" />
          </button>
        </InkTooltip>
        <UserMenu />
        <InkTooltip text="新建协议模板">
          <Button size="sm" class="site-cta rounded-full" as-child>
            <RouterLink to="/admin/editor">
              <Icon name="plus" :size="15" />
              创建新模板
            </RouterLink>
          </Button>
        </InkTooltip>
      </div>
    </div>
    <nav
      v-show="menuOpen"
      class="ink-site-mobile-panel"
      :class="{ open: menuOpen }"
      aria-label="移动端导航"
    >
      <a href="#library" @click="menuOpen = false">模板库</a>
      <a href="#features" @click="menuOpen = false">手写能力</a>
      <RouterLink to="/admin" @click="menuOpen = false">管理后台</RouterLink>
      <RouterLink v-if="!authState.loggedIn" to="/admin/login" @click="menuOpen = false">管理员登录</RouterLink>
    </nav>
  </header>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import UserMenu from '@/components/UserMenu.vue'
import Icon from '@/components/Icon.vue'
import InkBrand from '@/components/ink/InkBrand.vue'
import InkBackButton from '@/components/ink/InkBackButton.vue'
import InkTooltip from '@/components/ink/InkTooltip.vue'
import { Button } from '@/components/ui/button'
import { authState } from '@/composables/useAuth'

const route = useRoute()
const menuOpen = ref(false)

watch(() => route.fullPath, () => {
  menuOpen.value = false
})
</script>
