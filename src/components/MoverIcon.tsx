import type { ReactNode } from 'react'
import type { Tier } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { picture, slotFor } from './pictures.ts'
import { MOVER_NAMES } from './theme.ts'

const DARK = '#08080a'
const CREAM = '#fbf5e4'
const GOLD = '#d8d2c4'
const WOOD = '#6b3a20'
const GLASS = '#142130'

/** Side-on silhouettes facing right, on a 64 x 40 canvas. `currentColor` is the player's color. */
const SHAPES: Record<Fleet, Record<Tier, ReactNode>> = {
  SEA: {
    1: (
      <>
        <path d="M36 21 51 7" stroke={CREAM} strokeWidth="2" />
        <path d="M49 9q1-5 6-6 0 5-5 7Z" fill={CREAM} />
        <path d="M6 17q24 6 53-2-4 17-18 18H18Q8 31 6 17Z" fill="currentColor" />
        <path d="M8 23q23 5 48-1M11 28q20 4 40 0" stroke={DARK} strokeOpacity=".35" strokeWidth="1.2" />
        <path d="M6 17q24 6 53-2" stroke={WOOD} strokeWidth="2.6" />
        <path d="M36 20 21 34" stroke={CREAM} strokeWidth="2" />
        <path d="M23 32q-6 1-7 7 6 0 8-6Z" fill={CREAM} />
      </>
    ),
    3: (
      <>
        <path d="M34 20q2-7 9-9l-3 9Z" fill={GLASS} stroke={CREAM} strokeWidth="1.2" />
        <path d="M15 19q0-5 4-5 3 0 3 5ZM25 19q0-5 4-5 3 0 3 5Z" fill={CREAM} />
        <path d="M3 20q30-2 59-3Q55 32 41 33H9Q4 28 3 20Z" fill="currentColor" />
        <path d="M3 20q30-2 59-3" stroke={WOOD} strokeWidth="2.6" />
        <path d="M6 28q22 2 45-1" stroke={CREAM} strokeWidth="1.8" />
        <path d="M5 19 3 9" stroke={GOLD} strokeWidth="1.2" />
        <path d="M3 9h-4v4h5Z" fill="currentColor" />
        <path d="M2 38q8-3 16 0t16 0 16 0" stroke={CREAM} strokeOpacity=".55" strokeWidth="1.4" />
      </>
    ),
    5: (
      <>
        <path d="M21 8q1-5 6-5M24 3V0" stroke={GOLD} strokeWidth="1.6" />
        <path d="M17 12V8h15q4 1 6 4Z" fill="currentColor" />
        <path d="M12 18v-5h26q5 1 8 5Z" fill={CREAM} />
        <path d="M7 24v-5h40q5 1 8 5Z" fill={CREAM} />
        <path d="M18 15.5h22M13 21.5h35" stroke={GLASS} strokeWidth="2" />
        <path d="M1 24q32 1 62-4-5 16-17 17H8Q2 33 1 24Z" fill="currentColor" />
        <path d="M1 24q32 1 62-4" stroke={GOLD} strokeWidth="1.4" />
        <path d="M17 28.5q14 0 27-2" stroke={GLASS} strokeWidth="2" />
        <path d="M5 33.5q24 1 47-1" stroke={CREAM} strokeWidth="1.6" />
      </>
    ),
  },
  AIR: {
    1: (
      <>
        <path d="M3 30q-1-9 6-10l9-2q6-9 16-9 9 0 15 9 12 1 13 7v5Z" fill="currentColor" />
        <path d="M20 18q4-6 10-6v6ZM33 12q7 0 11 6H33Z" fill={GLASS} />
        <path d="M8 24h48" stroke={CREAM} strokeOpacity=".6" strokeWidth="1.2" />
        {[17, 48].map((x) => (
          <g key={x}>
            <circle cx={x} cy="30" r="6.5" fill={DARK} />
            <circle cx={x} cy="30" r="3.4" fill={GOLD} />
            <circle cx={x} cy="30" r="1.2" fill={DARK} />
          </g>
        ))}
        <circle cx="60" cy="23" r="1.6" fill={CREAM} />
      </>
    ),
    3: (
      <>
        <path d="M17 18 6 4H2l3 16Z" fill="currentColor" />
        <path d="M32 16q4-6 11-5 6 1 9 6Z" fill={GLASS} />
        <path d="M41 11v6" stroke={CREAM} strokeWidth="1.2" />
        <path d="M2 19q14-4 34-4 18 0 28 6-12 6-30 6H8Q3 25 2 19Z" fill="currentColor" />
        <path d="M6 22h45" stroke={CREAM} strokeWidth="1.4" />
        <path d="M3 18-1 19v5l5 1Z" fill={GOLD} />
        <path d="M40 23 15 36h-5l10-13ZM13 23 3 29H0l5-6Z" fill={CREAM} />
      </>
    ),
    5: (
      <>
        <path d="M18 16 8 3H2l5 14Z" fill="currentColor" />
        <path d="M-1 2.5h12" stroke={CREAM} strokeWidth="2.4" />
        <path d="M2 15q8-3 40-3 15 1 21 8-6 7-21 7H22Q8 25 2 15Z" fill={CREAM} />
        <path d="M6 20.500h57q-6 6.500-21 6.500H22Q12 26 6 20.500Z" fill="currentColor" />
        <path d="M27 17h22" stroke={GLASS} strokeWidth="2.6" strokeDasharray=".1 3.6" />
        <path d="M53 14.500q4 1 6 3h-7Z" fill={GLASS} />
        <path d="M11 12.500h10q3 0 3 2.700t-3 2.700H12Q9 15 11 12.500Z" fill="currentColor" stroke={DARK} strokeOpacity=".45" />
        <path d="M43 23 18 36h-5l12-13Z" fill={GOLD} />
        <path d="m18 36-9-4 4 4Z" fill="currentColor" />
      </>
    ),
  },
}

interface Props {
  fleet: Fleet
  tier: Tier
  color: string
  className?: string
}

export function MoverIcon({ fleet, tier, color, className }: Props) {
  const name = MOVER_NAMES[fleet][tier]
  const photo = picture(slotFor.mover(name))
  if (photo) return <img src={photo} alt={name} className={`aspect-[66/42] object-contain ${className ?? ''}`} />
  return (
    <svg
      viewBox="-1 -1 66 42"
      className={className}
      style={{ color }}
      fill="none"
      strokeLinecap="round"
      role="img"
      aria-label={name}
    >
      {SHAPES[fleet][tier]}
    </svg>
  )
}
