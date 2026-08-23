import { ref } from 'vue'

interface ConfirmState {
  open: boolean
  title: string
  message: string
  variant: 'danger' | 'warning' | 'info'
  resolve: ((value: boolean) => void) | null
}

const state = ref<ConfirmState>({
  open: false,
  title: '',
  message: '',
  variant: 'danger',
  resolve: null,
})

export function useConfirm() {
  function confirm(message: string, title = '确认操作', variant: ConfirmState['variant'] = 'danger'): Promise<boolean> {
    return new Promise(resolve => {
      state.value = { open: true, title, message, variant, resolve }
    })
  }

  function handleConfirm() {
    state.value.resolve?.(true)
    state.value.open = false
  }

  function handleCancel() {
    state.value.resolve?.(false)
    state.value.open = false
  }

  return { state, confirm, handleConfirm, handleCancel }
}
