import { create } from 'zustand'

export type Language = 'en' | 'fr'

const KEY = 'first-million-language'

/** The saved choice, or else the browser's own language. */
function firstLanguage(): Language {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'en' || saved === 'fr') return saved
  } catch {
    // Storage can be missing or blocked; the choice then lasts for the visit only.
  }
  return typeof document !== 'undefined' && navigator.language.startsWith('fr') ? 'fr' : 'en'
}

interface LanguageStore {
  language: Language
  setLanguage: (language: Language) => void
}

/** Each player picks their own, so friends at one online table can differ. */
export const useLanguage = create<LanguageStore>()((set) => ({
  language: firstLanguage(),
  setLanguage: (language) => {
    try {
      localStorage.setItem(KEY, language)
    } catch {
      // Nothing to do.
    }
    set({ language })
  },
}))

export const isFrench = () => useLanguage.getState().language === 'fr'
