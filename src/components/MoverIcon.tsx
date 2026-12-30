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
const GLASS_PALE = '#a9c4d2'
const YELLOW = '#f0bd2d'
const RED = '#b3352c'
const ROSE = '#e79bb0'
const ORANGE = '#ee8a25'
const BREAD = '#d9a55c'
const OLIVE = '#6d7d53'

interface WheelProps {
  at: [number, number]
  y: number
  r: number
}

const Tires = ({ at, y, r }: WheelProps) =>
  at.map((x) => (
    <g key={x}>
      <circle cx={x} cy={y} r={r} fill={DARK} />
      <circle cx={x} cy={y} r={r * 0.53} fill={GOLD} />
      <circle cx={x} cy={y} r={r * 0.19} fill={DARK} />
    </g>
  ))

const Spokes = ({ at, y, r }: WheelProps) =>
  at.map((x) => (
    <g key={x}>
      <path d={`M${x - r} ${y}h${r * 2}M${x} ${y - r}v${r * 2}`} stroke={GOLD} strokeWidth=".7" />
      <circle cx={x} cy={y} r={r - 0.6} stroke={GOLD} strokeWidth="1" />
      <circle cx={x} cy={y} r={r} stroke={DARK} strokeWidth="2.4" />
      <circle cx={x} cy={y} r="1.6" fill={GOLD} />
    </g>
  ))

/** Side-on silhouettes facing right, on a 64 x 40 canvas. `currentColor` is the player's color. */
const SHAPES: Record<Fleet, Record<Tier, ReactNode>> = {
  CARS: {
    1: (
      <>
        <path d="M14 9h9v5h-9ZM8 10h5v4H8Z" fill={WOOD} />
        <path d="M6 14.500h19" stroke={GOLD} strokeWidth="1.4" />
        <path d="M28 9.500h9V14h-9Z" fill={YELLOW} />
        <path d="M3 31q-1-9 3-11l3-6h25q7 1 11 7 13 1 15 5v5Z" fill="currentColor" />
        <path d="M12 16.500h9V21H9.500ZM23.500 16.500H33q5 .5 7.500 4.500h-17Z" fill={GLASS} />
        <path d="M4 25.500h55" stroke={YELLOW} strokeWidth="2.4" />
        <Tires at={[15, 47]} y={31} r={6} />
        <circle cx="59.500" cy="24" r="1.6" fill={CREAM} />
      </>
    ),
    3: (
      <>
        <path d="M9 4h4v5H9ZM14 4h4v5h-4Z" fill={OLIVE} />
        <path d="M27 5h7v4h-7Z" fill={WOOD} />
        <circle cx="22.500" cy="6.500" r="2.700" fill={RED} />
        <path d="M6 10h33" stroke={GOLD} strokeWidth="1.5" />
        <path d="M5 29V13q0-1.500 2-1.500h29q3 0 5 7l15 1.500q3 1 3 9Z" fill="currentColor" />
        <path d="M9 14h9v5.500H9ZM20 14h8v5.500h-8ZM30 14h5q2 1 3 5.500h-8Z" fill={GLASS} />
        <path d="M60 18v11" stroke={GOLD} strokeWidth="1.8" />
        <path d="M2 14v11" stroke={DARK} strokeWidth="4" />
        <Tires at={[17, 48]} y={30} r={8} />
        <path d="M41 19V8h3" stroke={DARK} strokeWidth="1.8" />
      </>
    ),
    5: (
      <>
        <path d="M0 30q9-12 18-13l8-6q10-2 19 6 15 1 18 7l1 6Z" fill="currentColor" />
        <path d="M20 17.500q4-4 8-4.500v4.500ZM30 13q7 0 11 4.500H30Z" fill={GLASS} />
        <path d="M62 21Q52 20 43 17M2 23q8-3 14-6" stroke={CREAM} strokeWidth="1.6" />
        <path d="M1 27-3 30M1 25l-4 1" stroke={CREAM} strokeWidth="1.2" />
        <path d="M4 25.500h56" stroke={GOLD} strokeWidth="1.1" />
        <circle cx="49" cy="17" r="2.600" fill={ROSE} />
        <circle cx="53" cy="17.500" r="2.300" fill={CREAM} />
        <circle cx="51" cy="14.500" r="2.300" fill={RED} />
        <circle cx="29" cy="10" r="2" fill={ROSE} />
        <circle cx="33" cy="9.500" r="2" fill={CREAM} />
        <Tires at={[14, 50]} y={31} r={6.2} />
      </>
    ),
  },
  MOTOS: {
    1: (
      <>
        <path d="M8 14 5 4M12 14 11 2M16 14l2-11" stroke={BREAD} strokeWidth="4" />
        <path d="M3 13h18v10H3Z" fill="currentColor" />
        <path d="M3 16.500h18M3 20h18" stroke={DARK} strokeOpacity=".4" strokeWidth="1.1" />
        <Spokes at={[14, 50]} y={31} r={7} />
        <path d="M50 31 43 10M43 10l-5-2" stroke={GOLD} strokeWidth="2" />
        <path d="M44 15q-3 12-11 12-9 0-9-8" stroke="currentColor" strokeWidth="5" />
        <path d="M21 17q5-3 11 1" stroke={WOOD} strokeWidth="3.4" />
        <circle cx="30" cy="30" r="4" fill={DARK} stroke={GOLD} />
        <circle cx="47" cy="12" r="2.200" fill={CREAM} />
      </>
    ),
    3: (
      <>
        <circle cx="5" cy="10" r="2.600" fill={ORANGE} />
        <circle cx="10" cy="9.500" r="2.800" fill={ORANGE} />
        <path d="M1 11h13l-2 8H3Z" fill={BREAD} />
        <Spokes at={[16, 52]} y={32} r={5.6} />
        <path d="M52 32 45 8" stroke={GOLD} strokeWidth="2" />
        <path d="M5 28q0-11 12-11h12q3 0 4 9h8q3-7 1-18l5-1q2 14 0 24H27q-3-6-10-6-8 0-10 5Z" fill="currentColor" />
        <path d="M14 15.500h17" stroke={RED} strokeWidth="4" />
        <path d="M18 14v3M26 14v3" stroke={CREAM} strokeWidth="1.4" />
        <path d="M46 8 40 5" stroke={DARK} strokeWidth="2.400" />
        <circle cx="48.500" cy="9.500" r="2.200" fill={CREAM} />
      </>
    ),
    5: (
      <>
        <Spokes at={[13, 51]} y={29} r={9} />
        <path d="M51 29 40 6" stroke={GOLD} strokeWidth="2.400" />
        <path d="M13 29l16-3 10-11" stroke={GOLD} strokeWidth="2" />
        <circle cx="30" cy="27" r="5" fill={DARK} stroke={GOLD} strokeWidth="1.2" />
        <path d="M27 18 44 8l7 3-6 6-9 5H26Z" fill="currentColor" />
        <path d="M9 14h20l-2 4H12Z" fill={CREAM} />
        <path d="M4 18h14v9H4Z" fill="currentColor" />
        <path d="M6 20h10v5H6Z" fill={CREAM} />
        <path d="M45 8 42-1" stroke={GLASS_PALE} strokeWidth="2" />
        <circle cx="12" cy="11" r="3" fill={RED} />
        <path d="M44 20q7-4 14 1" stroke="currentColor" strokeWidth="2.600" />
        <circle cx="50" cy="12" r="1.600" fill={CREAM} />
      </>
    ),
  },
  BOATS: {
    1: (
      <>
        <path d="M31 21V2M31 4l19 9" stroke={WOOD} strokeWidth="1.8" />
        <path d="M31 3 60 16M31 3 5 19" stroke={CREAM} strokeOpacity=".6" strokeWidth=".7" />
        <path d="M13 9h16v11H13Z" fill={CREAM} />
        <path d="M11 6.500h20V10H11Z" fill="currentColor" />
        <path d="M16 12h4v4h-4ZM22 12h5v4h-5Z" fill={GLASS} />
        <path d="M4 19q26 5 57-4-4 19-18 21H16Q6 32 4 19Z" fill="currentColor" />
        <path d="M6 23q26 5 53-3" stroke={CREAM} strokeWidth="2.6" />
        <path d="M8 27q24 4 48-3" stroke={RED} strokeWidth="1.2" />
        <path d="M4 19q26 5 57-4" stroke={WOOD} strokeWidth="2" />
        <circle cx="53" cy="21" r="2" fill={CREAM} />
        <circle cx="53.500" cy="21" r=".9" fill={DARK} />
        <circle cx="38" cy="19" r="2" fill={ORANGE} />
        <circle cx="42.500" cy="18.500" r="2" fill={ORANGE} />
      </>
    ),
    3: (
      <>
        <path d="M12 25V9M30 26V4M46 25V8" stroke={WOOD} strokeWidth="1.8" />
        <path d="M9 7 18 20 5 22Z" fill={CREAM} />
        <path d="M23 0 41 20 17 23Z" fill="currentColor" />
        <path d="M43 5 56 19 38 22Z" fill={CREAM} />
        <path d="M8 5.500 19 21M22-1 42 21.500M42 3 57 20" stroke={WOOD} strokeWidth="1.500" />
        <path d="M2 20h11l2 5q22 2 40-2l9-4q-6 15-18 17H14Q3 34 2 20Z" fill="currentColor" />
        <path d="M4 25.500q26 5 51-1" stroke={CREAM} strokeWidth="3" />
        <path d="M14 27.500h.1M21 28h.1M28 28.200h.1M35 28h.1M42 27.200h.1" stroke={DARK} strokeWidth="2.200" />
        <path d="M2 20h11l2 4.500" stroke={WOOD} strokeWidth="1.600" />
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
  PLANES: {
    1: (
      <>
        <path d="M10 18 5 6H1l2 13Z" fill={CREAM} />
        <path d="M3 17q20-4 48-2 4 1 4 6t-4 6q-14 2-25 0Q8 24 3 17Z" fill="currentColor" />
        <path d="M49 14.500q6 1 6 6.500t-6 6.500Z" fill={GOLD} />
        <circle cx="27" cy="12" r="2.800" fill={WOOD} />
        <path d="m25 15-7-1.500" stroke={RED} strokeWidth="2" />
        <path d="M34 7v20M46 7v20" stroke={GOLD} strokeWidth="1.3" />
        <path d="M29 6h22" stroke="currentColor" strokeWidth="4" />
        <path d="M29 28h20" stroke={CREAM} strokeWidth="3.2" />
        <path d="m42 29 2 5" stroke={GOLD} strokeWidth="1.400" />
        <circle cx="44" cy="35.500" r="3.600" fill={DARK} stroke={CREAM} strokeWidth="1.1" />
        <path d="M57.500 9v24" stroke={CREAM} strokeWidth="1.8" />
      </>
    ),
    3: (
      <>
        <path d="M25 31l-3 3M31 32l-2 5M20 30l-6 5M36 32l-1 4" stroke="#6fc3d6" strokeWidth="2.200" />
        <path d="M14 16 7 1H2l3 16Z" fill="currentColor" />
        <path d="M0 6.500h13" stroke={CREAM} strokeWidth="2.400" />
        <path d="M3 13q10-2 45-1 11 2 13 8-3 6-15 8H28Q8 25 3 13Z" fill="currentColor" />
        <path d="M14 22q20 5 46-1-4 6-14 7H28q-8-1-14-6Z" fill={CREAM} />
        <path d="M14 12.500 13 21" stroke={RED} strokeWidth="3.200" strokeLinecap="butt" />
        <path d="M49 13.500q5 1 7 4h-7Z" fill={GLASS} />
        <path d="M27 17h.1M33 17h.1M39 17h.1" stroke={GLASS} strokeWidth="3" />
        <path d="M22 9.500h24" stroke="currentColor" strokeWidth="4" />
        <path d="M31 9.500h17" stroke={CREAM} strokeWidth="5" />
        <path d="M52 2v15" stroke={DARK} strokeWidth="1.8" />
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
