import { useSyncExternalStore } from 'react'

export type ThemePreference = 'system' | 'light' | 'dark'

const storageKey = 'brie:theme'
const darkQuery = '(prefers-color-scheme: dark)'
const listeners = new Set<() => void>()

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(storageKey)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch { return 'system' }
}

let preference = readPreference()

export function setThemePreference(next: ThemePreference) {
  preference = next
  try {
    if (next === 'system') localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, next)
  } catch { /* private mode: the choice lasts until reload */ }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const media = window.matchMedia(darkQuery)
  media.addEventListener('change', listener)
  return () => {
    listeners.delete(listener)
    media.removeEventListener('change', listener)
  }
}

export function useThemePreference() {
  return useSyncExternalStore(subscribe, () => preference)
}

export function useDarkTheme() {
  return useSyncExternalStore(subscribe, () =>
    preference === 'dark' || (preference === 'system' && window.matchMedia(darkQuery).matches))
}
