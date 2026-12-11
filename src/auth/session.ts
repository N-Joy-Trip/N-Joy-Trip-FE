import { shallowRef } from 'vue'
import { apiBaseUrl, apiRequest } from '../api/client'

export type Member = { id: number; imageUrl: string | null; nickname: string; role: 'USER' | 'ADMIN'; status: 'ACTIVATED' | 'PENDING' }

const member = shallowRef<Member | null>(null)
let loaded = false
let loading: Promise<void> | undefined

export async function loadMember() {
  if (loaded) return
  if (!loading) {
    loading = apiRequest<Member>('/api/members/me').then((result) => {
      member.value = result
    }).catch(() => {
      member.value = null
    }).finally(() => {
      loaded = true
      loading = undefined
    })
  }
  await loading
}

export function useSession() {
  return {
    member,
    login: () => { window.location.assign(`${apiBaseUrl}/oauth2/authorization/google`) },
    onboard: async (nickname: string) => {
      await apiRequest<void>('/api/members/onboarding', {
        method: 'POST', body: JSON.stringify({ nickname }),
      }, false)
      loaded = false
      await loadMember()
    },
    updateProfile: async (nickname: string, imageUrl: string | null) => {
      await apiRequest<void>('/api/members/me', {
        method: 'PATCH', body: JSON.stringify({ nickname, imageUrl }),
      })
      loaded = false
      await loadMember()
    },
    logout: async () => {
      await apiRequest<void>('/api/auth/logout', { method: 'POST' }, false)
      member.value = null
      loaded = true
    },
  }
}
