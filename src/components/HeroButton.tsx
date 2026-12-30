import { t } from '../i18n/t.ts'
import { useEffect } from 'react'
import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  onClick: () => void
}

const TAKEN = 'button, a, input, select, textarea, [role="slider"]'

/** The one big thing to do right now. The space bar presses it too. */
export function HeroButton({ children, onClick }: Props) {
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat) return
      const busy = event.target instanceof Element && event.target.closest(TAKEN)
      if (busy || document.querySelector('dialog[open], [role="dialog"]')) return
      event.preventDefault()
      onClick()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [onClick])

  return (
    <button
      type="button"
      title={t('Or press the space bar')}
      onClick={onClick}
      className="hero-button group pointer-events-auto relative flex size-full items-center justify-center gap-3 rounded-full px-5 text-ink"
    >
      <span aria-hidden className="absolute inset-[4px] rounded-full border border-ink/30" />
      <Stud className="group-hover:-translate-x-1" />
      <span className="font-display text-[clamp(1.1rem,2.7cqw,1.6rem)] leading-none font-semibold whitespace-nowrap">{children}</span>
      <Stud className="group-hover:translate-x-1" />
    </button>
  )
}

/** The small lozenge that also marks the Chance ring. */
const Stud = ({ className }: { className: string }) => (
  <span aria-hidden className={`size-1.5 shrink-0 rotate-45 bg-ink transition-transform duration-300 ${className}`} />
)
