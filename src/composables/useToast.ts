import { toast } from 'vue-sonner'

export type ToastType = 'success' | 'error' | 'info'

/**
 * 全局轻提示。内部委托 vue-sonner，保持原有 showToast(message, type) 调用方式不变。
 */
function showToast(message: string, type: ToastType = 'info') {
  if (type === 'success') {
    toast.success(message)
  } else if (type === 'error') {
    toast.error(message)
  } else {
    toast.info(message)
  }
}

export function useToast() {
  return { showToast }
}