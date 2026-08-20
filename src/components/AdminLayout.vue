<template>
  <div class="admin-layout">
    <SiteNav />

    <main class="admin-layout-main">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import SiteNav from '@/components/SiteNav.vue'
import '../styles/admin_layout.css'
</script>