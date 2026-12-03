import { readonly, shallowRef } from 'vue'
import avatarUrl from '../assets/demo-avatar.webp'

const storageKey = 'njoy.demo-session.v1'
const demoProfile = { id: 'demo-traveler', name: '김여행', avatarUrl } as const

function readSession() {
  try {
    return localStorage.getItem(storageKey) === demoProfile.id ? demoProfile : null
  } catch {
    return null
  }
}

const profile = shallowRef(readSession())

function setSession(nextProfile: typeof demoProfile | null) {
  try {
    if (nextProfile) localStorage.setItem(storageKey, nextProfile.id)
    else localStorage.removeItem(storageKey)
  } catch {
    // Keep the demo usable for this tab when browser storage is unavailable.
  }

  profile.value = nextProfile
}

export function useDemoSession() {
  return {
    profile: readonly(profile),
    signIn: () => setSession(demoProfile),
    signOut: () => setSession(null),
  }
}
