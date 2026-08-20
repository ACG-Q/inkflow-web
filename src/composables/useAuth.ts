import { reactive } from 'vue'
import { clearAuthToken, hasValidToken } from '@/api'

export const authState = reactive({
  loggedIn: hasValidToken(),
})

export function refreshAuth() {
  authState.loggedIn = hasValidToken()
}

export function logoutAuth() {
  clearAuthToken()
  authState.loggedIn = false
}

export function useAuth() {
  return { authState, refreshAuth, logoutAuth }
}