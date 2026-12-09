import type { GuestProfile } from '../types/event'

const GUEST_STORAGE_KEY = 'encore_guest_profile_v1'
const DISPLAY_MODE_STORAGE_KEY = 'encore_display_mode_v1'

export const GUEST_AVATARS = ['🐻', '🦌', '🐕', '🧋', '🥟', '🎤', '🏮', '⭐', '🔥', '🎊'] as const

export const GUEST_BALL_COLORS = [
  '#F5A623', // Gold
  '#D92B3A', // Crimson
  '#0052B4', // Cobalt
  '#10B981', // Emerald
  '#8B5CF6', // Violet
  '#F97316', // Tangerine
] as const

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `guest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function normalizeNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 18)
}

export function getGuestProfile(): GuestProfile | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<GuestProfile>
    if (!parsed.id || !parsed.nickname) return null
    return {
      id: String(parsed.id),
      nickname: normalizeNickname(String(parsed.nickname)),
      avatar: typeof parsed.avatar === 'string' && parsed.avatar ? parsed.avatar : GUEST_AVATARS[0],
      color: typeof parsed.color === 'string' && parsed.color ? parsed.color : GUEST_BALL_COLORS[0],
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export function saveGuestProfile(input: {
  nickname: string
  avatar: string
  color: string
  existingId?: string
}): GuestProfile {
  const existing = getGuestProfile()
  const profile: GuestProfile = {
    id: input.existingId ?? existing?.id ?? generateUuid(),
    nickname: normalizeNickname(input.nickname),
    avatar: input.avatar || GUEST_AVATARS[0],
    color: input.color || GUEST_BALL_COLORS[0],
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(profile))
      window.sessionStorage.removeItem(DISPLAY_MODE_STORAGE_KEY)
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }

  return profile
}

export function clearGuestProfile(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(GUEST_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function isDisplayModeActive(): boolean {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  if (params.get('display') === '1' || params.get('embedded') === '1') return true
  try {
    return window.sessionStorage.getItem(DISPLAY_MODE_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function setDisplayModeActive(active: boolean): void {
  if (typeof window === 'undefined') return
  try {
    if (active) {
      window.sessionStorage.setItem(DISPLAY_MODE_STORAGE_KEY, '1')
    } else {
      window.sessionStorage.removeItem(DISPLAY_MODE_STORAGE_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}
