<template>
  <nav class="site-nav">
    <div class="site-nav-inner">
      <router-link to="/" class="site-nav-logo">
        <span class="site-nav-logo-icon"><Icon name="file-text" :size="18" /></span>
        <span class="site-nav-logo-text">墨流 <em>Inkflow</em></span>
      </router-link>
      <div class="site-nav-links" :class="{ open: menuOpen }">
        <router-link
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="site-nav-link"
          :class="{ active: link.match(route.path) }"
          @click="menuOpen = false"
        >
          {{ link.label }}
        </router-link>
      </div>
      <div class="site-nav-right">
        <UserMenu />
        <button class="site-nav-hamburger" @click="menuOpen = !menuOpen" :aria-label="menuOpen ? '关闭菜单' : '打开菜单'">
          <Icon :name="menuOpen ? 'x' : 'list'" :size="20" />
        </button>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import UserMenu from '@/components/UserMenu.vue'
import Icon from '@/components/Icon.vue'

const route = useRoute()
const menuOpen = ref(false)

const navLinks = [
  { to: '/admin', label: '仪表盘', match: (p: string) => p === '/admin' },
  { to: '/admin/templates', label: '模板管理', match: (p: string) => p.startsWith('/admin/templates') },
  { to: '/admin/fonts', label: '字体管理', match: (p: string) => p.startsWith('/admin/fonts') },
  { to: '/admin/records', label: '签署记录', match: (p: string) => p.startsWith('/admin/records') },
  { to: '/admin/settings', label: '手写设置', match: (p: string) => p.startsWith('/admin/settings') },
]
</script>

<style scoped>
.site-nav {
  position: sticky;
  top: 0;
  z-index: 100;
  background: var(--color-card);
  border-bottom: 1px solid var(--color-border);
}
.site-nav-inner {
  max-width: 1280px;
  margin: 0 auto;
  width: 100%;
  padding: 0 1rem;
  height: 58px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.site-nav-logo {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  text-decoration: none;
  color: var(--color-foreground);
  flex-shrink: 0;
}
.site-nav-logo-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--color-primary);
  color: #fff;
}
.site-nav-logo span {
  font-size: 1.0625rem;
  font-weight: 700;
}
.site-nav-logo em {
  font-style: normal;
  font-weight: 600;
  color: var(--color-muted-foreground);
}
.site-nav-links {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
}
.site-nav-link {
  padding: 0.45rem 0.875rem;
  border-radius: 2rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-muted-foreground);
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.2s ease, background-color 0.2s ease;
}
.site-nav-link:hover {
  color: var(--color-primary);
  background: var(--color-secondary);
}
.site-nav-link.active {
  color: var(--color-primary);
  background: var(--color-secondary);
}
.site-nav-right {
  flex-shrink: 0;
  display: flex;
  align-items: center;
}
.site-nav-hamburger {
  display: none;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: none;
  background: none;
  color: var(--color-foreground);
  cursor: pointer;
  border-radius: 8px;
}
.site-nav-hamburger:hover {
  background: var(--color-secondary);
}

@media (max-width: 768px) {
  .site-nav-inner {
    gap: 0.5rem;
  }
  .site-nav-hamburger {
    display: flex;
  }
  .site-nav-links {
    display: none;
    position: absolute;
    top: 58px;
    left: 0;
    right: 0;
    background: var(--color-card);
    border-bottom: 1px solid var(--color-border);
    flex-direction: column;
    padding: 0.5rem 1rem;
    gap: 0.25rem;
    z-index: 99;
  }
  .site-nav-links.open {
    display: flex;
  }
  .site-nav-link {
    width: 100%;
    padding: 0.75rem 1rem;
    border-radius: 0.5rem;
    font-size: 0.9375rem;
  }
}
</style>
