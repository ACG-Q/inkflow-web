<template>
  <Transition name="toast">
    <div
      v-if="state.visible"
      class="toast"
      :class="`toast--${state.type}`"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span class="toast-icon"><Icon :name="iconName" :size="18" /></span>
      <span class="toast-message">{{ state.message }}</span>
      <button class="toast-close" title="关闭" aria-label="关闭提示" @click="closeToast">
        <Icon name="x" :size="16" />
      </button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Icon from './Icon.vue'
import { useToast } from '@/composables/useToast'

const { state, closeToast } = useToast()

const iconName = computed(() => {
  switch (state.type) {
    case 'success':
      return 'check'
    case 'error':
      return 'alert'
    default:
      return 'info'
  }
})
</script>

<style scoped>
.toast {
  position: fixed;
  top: 1.25rem;
  right: 1.25rem;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(420px, calc(100vw - 2rem));
  padding: 10px 10px 10px 12px;
  border-radius: 12px;
  color: #fff;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.5;
  box-shadow: var(--shadow-lg);
  z-index: 2000;
}
.toast--success {
  background: var(--color-primary);
}
.toast--error {
  background: var(--color-danger);
}
.toast--info {
  background: #1e293b;
}
.toast-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.18);
}
.toast-message {
  min-width: 0;
  word-break: break-word;
}
.toast-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  margin-left: auto;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  transition: var(--transition);
}
.toast-close:hover {
  background: rgba(255, 255, 255, 0.18);
  color: #fff;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.2s ease-out;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>