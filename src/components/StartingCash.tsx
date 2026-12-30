import { t } from '../i18n/t.ts'
import { RotateCcw } from 'lucide-react'
import { STARTING_CASH, STARTING_CASH_RANGE } from '../engine/constants.ts'
import { money } from './theme.ts'

interface Props {
  value: number
  onChange: (cash: number) => void
  /** When the slider is let go, for changes that travel to other people. */
  onSettled?: (cash: number) => void
}

export function StartingCash({ value, onChange, onSettled }: Props) {
  const settle = () => onSettled?.(value)
  return (
    <div className="mt-3">
      <div className="flex h-6 items-baseline justify-between gap-1">
        <label htmlFor="starting-cash" className="font-medium whitespace-nowrap">
          {t('Starting cash')}
        </label>
        <span className="flex items-baseline gap-1">
          {value !== STARTING_CASH && (
            <button
              type="button"
              aria-label={t('Back to {amount}', { amount: money(STARTING_CASH) })}
              title={t('Back to {amount}', { amount: money(STARTING_CASH) })}
              className="self-center p-1 text-mist hover:text-ivory"
              onClick={() => {
                onChange(STARTING_CASH)
                onSettled?.(STARTING_CASH)
              }}
            >
              <RotateCcw className="size-3.5" aria-hidden />
            </button>
          )}
          <output htmlFor="starting-cash" className="font-display text-lg leading-6 text-ivory">
            {money(value)}
          </output>
        </span>
      </div>
      <input
        id="starting-cash"
        type="range"
        {...STARTING_CASH_RANGE}
        value={value}
        aria-valuetext={money(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={settle}
        onPointerCancel={settle}
        onKeyUp={settle}
        onBlur={settle}
        className="mt-1.5 h-6 w-full accent-bone"
      />
    </div>
  )
}
