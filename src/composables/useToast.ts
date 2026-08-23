import { toast } from 'vue-sonner'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

const map: Record<ToastType, typeof toast.success> = {
  success: toast.success,
  error: toast.error,
  warning: toast.warning,
  info: toast.info,
}

export function showToast(message: string, type: ToastType = 'info') {
  map[type](message)
}
