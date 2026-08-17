import { ref } from 'vue'

export function useToast() {
  const toastMessage = ref('')
  const toastVisible = ref(false)
  const toastBg = ref('rgba(30, 41, 59, 0.95)')
  let timer: number | undefined

  function showToast(msg: string, isError = false, bg?: string) {
    toastMessage.value = msg
    toastBg.value = bg || (isError ? 'rgba(211, 47, 47, 0.95)' : 'rgba(30, 41, 59, 0.95)')
    toastVisible.value = true
    if (timer) window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      toastVisible.value = false
    }, 3000)
  }

  return { toastMessage, toastVisible, toastBg, showToast }
}