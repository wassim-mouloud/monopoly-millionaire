import { useLanguage } from '../i18n/language.ts'
import type { Language } from '../i18n/language.ts'

const LANGUAGES: readonly (readonly [Language, string])[] = [
  ['en', 'English'],
  ['fr', 'Français'],
]

/** Both languages side by side, each written in its own words. */
export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage()
  return (
    <div role="group" aria-label="Language / Langue" className="mx-auto mb-3 flex w-fit rounded-full bg-onyx-deep p-1 ring-1 ring-bone/30">
      {LANGUAGES.map(([id, label]) => (
        <button
          key={id}
          type="button"
          lang={id}
          aria-pressed={language === id}
          onClick={() => setLanguage(id)}
          className={`rounded-full px-4 py-1 text-sm transition ${language === id ? 'satin font-semibold text-ink' : 'text-mist hover:text-ivory'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
