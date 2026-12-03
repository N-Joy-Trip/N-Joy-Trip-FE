import { computed, shallowRef } from 'vue'
import avatarUrl from '../assets/demo-avatar.webp'

const sessionKey = 'njoy.demo-session.v1'
const profileKey = 'njoy.demo-profile.v1'
const demoProfile = { id: 'demo-traveler', name: '김여행', email: 'demo@example.com', avatarUrl }
type EditableProfile = Pick<typeof demoProfile, 'name' | 'avatarUrl'>

export const avatarMimeTypes = ['image/jpeg', 'image/png', 'image/webp']
export const maxAvatarBytes = 1024 * 1024
export const maxProfileNameLength = 30
export const demoLoginEnabled = import.meta.env.DEV

function isValidAvatar(url: unknown): url is string {
  return typeof url === 'string' && (
    url === avatarUrl ||
    (url.length <= Math.ceil(maxAvatarBytes / 3) * 4 + 32 && /^data:image\/(jpeg|png|webp);base64,[\w+/]+=*$/.test(url))
  )
}

function readProfile() {
  try {
    const stored = JSON.parse(localStorage.getItem(profileKey) ?? 'null')
    if (typeof stored?.name === 'string' && stored.name.trim() && stored.name.length <= maxProfileNameLength) {
      return { ...demoProfile, name: stored.name, avatarUrl: isValidAvatar(stored.avatarUrl) ? stored.avatarUrl : avatarUrl }
    }
  } catch {
    // A missing or unreadable profile uses the demo defaults.
  }
  return demoProfile
}

function readSession() {
  if (!demoLoginEnabled) return false

  try {
    return localStorage.getItem(sessionKey) === demoProfile.id
  } catch {
    return false
  }
}

const signedIn = shallowRef(readSession())
const savedProfile = shallowRef(readProfile())
const profile = computed(() => signedIn.value ? savedProfile.value : null)

function setSession(nextSignedIn: boolean) {
  try {
    if (nextSignedIn) localStorage.setItem(sessionKey, demoProfile.id)
    else localStorage.removeItem(sessionKey)
  } catch {
    // Keep the demo usable for this tab when browser storage is unavailable.
  }

  signedIn.value = nextSignedIn
}

function updateProfile(changes: EditableProfile) {
  const name = changes.name.trim()
  if (!signedIn.value || !name || name.length > maxProfileNameLength || !isValidAvatar(changes.avatarUrl)) return false

  const next = { name, avatarUrl: changes.avatarUrl }
  try {
    localStorage.setItem(profileKey, JSON.stringify(next))
  } catch {
    return false
  }

  savedProfile.value = { ...demoProfile, ...next }
  return true
}

export function useDemoSession() {
  return {
    profile,
    signIn: () => {
      if (demoLoginEnabled) setSession(true)
    },
    signOut: () => setSession(false),
    updateProfile,
  }
}
