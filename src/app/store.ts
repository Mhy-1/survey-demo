import { useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import type { Lang } from '../domain/model'
import { createStore } from '../storage/store'

/** Reading the property itself throws when a visitor blocks site data. */
function openStorage(name: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    return window[name]
  } catch {
    return null
  }
}

export const newId = () => crypto.randomUUID().slice(0, 8)

export const store = createStore({
  local: openStorage('localStorage'),
  session: openStorage('sessionStorage'),
  now: () => new Date().toISOString(),
  newId,
})

window.addEventListener('storage', (event) => {
  store.onExternalWrite(event.key)
})

// A page brought back by the Back button was frozen and missed every storage event.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) store.onExternalWrite(null)
})

export function useStore() {
  return useSyncExternalStore(store.subscribe, store.getState)
}

export function useLang(): Lang {
  const { i18n } = useTranslation()
  return i18n.language === 'ar' ? 'ar' : 'en'
}
