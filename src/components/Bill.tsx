import type { BillStack } from '../engine/money.ts'
import { Emblem } from './Emblem.tsx'
import { picture, slotFor } from './pictures.ts'
import { useViewStore } from './scene/viewStore.ts'
import { money } from './theme.ts'

/** Paper and ink for each bill. */
export const INKS: Record<BillStack['value'], { paper: string; ink: string }> = {
  1_000: { paper: '#d9d6cc', ink: '#4a4a4d' },
  5_000: { paper: '#e6c3a8', ink: '#7d3a1b' },
  10_000: { paper: '#b5d6d0', ink: '#1d5a55' },
  20_000: { paper: '#d3d8a5', ink: '#55601a' },
  50_000: { paper: '#d9bfd6', ink: '#653060' },
  100_000: { paper: '#ecd694', ink: '#6b4c08' },
}

/** Interlaced ellipses, like the engraving on a banknote. */
const PETALS = Array.from({ length: 9 }, (_, n) => n * 20)

export function Bill({ value }: { value: BillStack['value'] }) {
  const banker = useViewStore((view) => view.banker)
  const portrait = banker ? picture('troll') : undefined
  const photo = picture(slotFor.bill(value))
  if (photo) return <img src={photo} alt="" className="block aspect-[2/1] w-full rounded-[2px] object-cover" />
  const { paper, ink } = INKS[value]
  const label = value / 1_000
  return (
    <span className="relative block aspect-[2/1] w-full overflow-hidden rounded-[2px]" style={{ backgroundColor: paper }}>
      <svg viewBox="0 0 100 50" className="absolute inset-0 size-full" fill="none" stroke={ink} aria-hidden>
        <rect x="3" y="3" width="94" height="44" rx="1" strokeWidth="1.2" />
        <rect x="5.5" y="5.5" width="89" height="39" strokeWidth=".4" strokeDasharray="1 1" />
        {PETALS.map((angle) => (
          <ellipse key={angle} cx="50" cy="25" rx="23" ry="9" strokeWidth=".45" opacity=".55" transform={`rotate(${angle} 50 25)`} />
        ))}
        <circle cx="50" cy="25" r="11.5" fill={paper} strokeWidth=".8" />
        <g fill={ink} stroke="none" fontSize="12" fontWeight="700" className="font-display">
          <text x="9" y="17">{label}</text>
          <text x="91" y="42" textAnchor="end">{label}</text>
        </g>
      </svg>
      {portrait ? (
        <img src={portrait} alt="" className="absolute top-1/2 left-1/2 aspect-square w-[27%] -translate-1/2 rounded-full object-cover" />
      ) : (
        <Emblem dark className="absolute top-1/2 left-1/2 w-[15%] -translate-1/2" />
      )}
    </span>
  )
}

/** More than this and the pile stops growing; the number underneath keeps counting. */
const VISIBLE = 7

/** A slightly untidy pile you can count. */
export function BillPile({ value, count }: BillStack) {
  const shown = Math.min(count, VISIBLE)
  return (
    <li
      aria-label={`${count} ${count === 1 ? 'bill' : 'bills'} of ${money(value)}`}
      className="flex flex-col justify-end"
    >
      <span aria-hidden className="relative block" style={{ paddingTop: VISIBLE * 2 }}>
        {count === 0 ? (
          <span className="block aspect-[2/1] rounded-[2px] border border-dashed border-bone/35" />
        ) : (
          Array.from({ length: shown }, (_, n) => (
            <span
              key={n}
              className={`animate-deal block shadow-[0_1px_1.5px_rgb(0_0_0/0.6)] ${n === 0 ? 'relative' : 'absolute inset-x-0 bottom-0'}`}
              style={{ translate: `${((n * 7) % 5) - 2}px ${-n * 2}px`, rotate: `${((n * 5) % 4) - 1.5}deg` }}
            >
              <Bill value={value} />
            </span>
          ))
        )}
      </span>
      <span className="mt-1 text-center text-xs text-mist">
        <span className="font-semibold text-cream">{count}</span> × {money(value)}
      </span>
    </li>
  )
}
