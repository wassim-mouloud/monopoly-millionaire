import type { ReactNode } from 'react'
import type { Tier } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { picture, slotFor } from './pictures.ts'
import { MOVER_NAMES } from './theme.ts'

const DARK = '#08080a'
const CREAM = '#fbf5e4'
const GOLD = '#d4af37'

/** Side-on silhouettes facing right, on a 64 x 40 canvas. `currentColor` is the player's color. */
const SHAPES: Record<Fleet, Record<Tier, ReactNode>> = {
  SEA: {
    1: (
      <>
        <path d="M34 20 48 6" stroke={CREAM} strokeWidth="2.5" />
        <path d="M8 19h48q-4 14-15 14H22Q11 33 8 19Z" fill="currentColor" />
        <path d="M11 24h42" stroke={DARK} strokeOpacity=".45" strokeWidth="1.5" />
        <path d="M36 18 20 37" stroke={CREAM} strokeWidth="2.5" />
        <path d="m22 33-6 6 5 0 4-4Z" fill={CREAM} />
      </>
    ),
    3: (
      <>
        <path d="M23 21 31 11h4l5 10Z" fill={CREAM} />
        <path d="M5 22h38l18-5q-5 15-17 17H12Q6 32 5 22Z" fill="currentColor" />
        <path d="M6 27h48" stroke={GOLD} strokeWidth="2.5" />
        <path d="M2 18h9v5H2Z" fill={DARK} />
        <path d="M1 37q8-3 15 0t15 0" stroke={CREAM} strokeOpacity=".7" strokeWidth="1.5" fill="none" />
      </>
    ),
    5: (
      <>
        <path d="m23 8 3-6M22.5 2h8" stroke={GOLD} strokeWidth="1.8" />
        <path d="M19 13V8h11l4 5Z" fill={CREAM} />
        <path d="M13 19v-6h24l6 6Z" fill={CREAM} />
        <path d="M7 26v-7h39l7 7Z" fill={CREAM} />
        <path d="M17 16h18M12 22.5h34" stroke={DARK} strokeWidth="2.2" strokeDasharray="3 2" />
        <path d="M2 25h61q-5 12-15 13H11Q4 37 2 25Z" fill="currentColor" />
        <path d="M4 29.5h56" stroke={GOLD} strokeWidth="2.5" />
      </>
    ),
  },
  AIR: {
    1: (
      <>
        <path d="M4 31v-6q1-5 9-6l8-9h17l10 9q11 1 12 7v5Z" fill="currentColor" />
        <path d="M18 18l5-5h6v5ZM32 18v-5h5l6 5Z" fill={CREAM} />
        <circle cx="17" cy="31" r="6" fill={DARK} />
        <circle cx="48" cy="31" r="6" fill={DARK} />
        <circle cx="17" cy="31" r="2.3" fill={CREAM} />
        <circle cx="48" cy="31" r="2.3" fill={CREAM} />
      </>
    ),
    3: (
      <>
        <path d="M7 21 3 7h7l11 12Z" fill="currentColor" />
        <path d="M6 21q14-7 36-7 14 1 20 8-7 6-21 6H15Q8 26 6 21Z" fill="currentColor" />
        <path d="M47 17q6 1 9 4H46Z" fill={CREAM} />
        <path d="M36 22 17 36h8l22-14Z" fill={GOLD} />
      </>
    ),
    5: (
      <>
        <path d="M6 18 2 4h8l12 12Z" fill="currentColor" />
        <path d="M0 4h15" stroke={GOLD} strokeWidth="2.8" />
        <path d="M2 18Q12 11 40 11q17 1 23 10-7 7-24 7H15Q5 26 2 18Z" fill={CREAM} />
        <path d="M4 22h58q-7 6-23 6H15q-7-1-11-6Z" fill="currentColor" />
        <path d="M5 21.5h57" stroke={GOLD} strokeWidth="1.8" />
        <path d="M22 17h24" stroke={DARK} strokeWidth="2.8" strokeDasharray="3 2.4" />
        <path d="M51 15q5 1 8 4h-8Z" fill={DARK} />
        <rect x="9" y="11" width="14" height="6" rx="3" fill="currentColor" stroke={DARK} strokeOpacity=".4" />
        <path d="M38 24 17 39h9l25-15Z" fill={GOLD} />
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
