<script setup lang="ts">
withDefaults(defineProps<{
  title?: string
}>(), {
  title: '',
})
</script>

<template>
  <div class="ink-paper-preview" role="img" :aria-label="title ? `${title} 纸张预览` : '协议纸张预览'">
    <div class="ink-doc">
      <span class="ink-doc-line dark"></span>
      <span class="ink-doc-line w90"></span>
      <span class="ink-doc-line w80"></span>
      <span class="ink-doc-line w90"></span>
      <span class="ink-doc-line w65"></span>
      <span class="ink-doc-line w80"></span>
      <span class="ink-doc-line w90"></span>
      <span class="ink-doc-line w65"></span>
      <div class="ink-doc-sign">
        <span>张三</span>
        <span class="ink-doc-seal">墨流</span>
      </div>
    </div>
    <span class="ink-seal-bg" aria-hidden="true"></span>
  </div>
</template>
