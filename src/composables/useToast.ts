import { reactive } from 'vue'

export type ToastType = 'success' | 'error' | 'info'

const state = reactive({
  visible: false,
  message: '',
  type: 'info' as ToastType,
})

let timer: number | undefined

function showToast(message: string, type: ToastType = 'info') {
  state.message = message
  state.type = type
  state.visible = true
  if (timer) window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    state.visible = false
  }, 3000)
}

function closeToast() {
  state.visible = false
  if (timer) window.clearTimeout(timer)
}

export function useToast() {
  return { state, showToast, closeToast }
}