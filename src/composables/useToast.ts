import { ref } from 'vue'

export function useToast() {
  const toastMessage = ref('')
  const toastVisible = ref(false)
  let timer: number | undefined

  function showToast(msg: string, isError = false) {
    toastMessage.value = msg
    toastVisible.value = true
    if (timer) window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      toastVisible.value = false
    }, isError ? 3000 : 3000)
  }

  return { toastMessage, toastVisible, showToast }
}