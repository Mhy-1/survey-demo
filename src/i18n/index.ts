import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import type { Lang } from '../domain/model'
import { ar } from './ar'
import { en } from './en'

const LANGUAGE_KEY = 'same-thread:language'

function savedLanguage(): Lang {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === 'ar' ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

function applyToDocument(lang: Lang) {
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
}

export async function startI18n() {
  const lng = savedLanguage()
  applyToDocument(lng)
  await i18next.use(initReactI18next).init({
    lng,
    fallbackLng: 'en',
    resources: { en: { translation: en }, ar: { translation: ar } },
    interpolation: { escapeValue: false },
  })
}

export async function changeLanguage(lang: Lang) {
  applyToDocument(lang)
  try {
    localStorage.setItem(LANGUAGE_KEY, lang)
  } catch {
    // The choice then lasts until reload.
  }
  await i18next.changeLanguage(lang)
}
