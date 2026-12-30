import { useId } from 'react'

type Point = readonly [number, number]

/** Tones of a colorless stone, from a bare glint to the dark of its depths. */
const TONES = { W: '#ffffff', P: '#f0f2f5', S: '#cdd3db', M: '#949dab', D: '#535b69', K: '#23272f', B: '#d5e3f3', R: '#f3e4de' } as const
type Tone = keyof typeof TONES

/* Our own cut, seen from the side. Each row of corners runs left to right. */
const TABLE: Point[] = [[-28, -26], [-10, -26], [10, -26], [28, -26]]
const STAR: Point[] = [[-39, -15], [-19.5, -16], [0, -16.5], [19.5, -16], [39, -15]]
const GIRDLE: Point[] = [[-50, -4], [-30, -4], [-10.5, -4], [10.5, -4], [30, -4], [50, -4]]
const BELT: Point[] = GIRDLE.map(([x]) => [x, -2])
const DEEP: Point[] = [[-27.5, 17], [-13.5, 21], [0, 22.5], [13.5, 21], [27.5, 17]]
const CULET: Point = [0, 55]

interface Facet {
  points: Point[]
  /** The tones it runs between, top to bottom. */
  tones: string
}

const at = (row: Point[], n: number): Point => row[n] ?? CULET

const FACETS: Facet[] = [
  // Crown: stars under the flat top, split kites between them, slim triangles along the widest line.
  ...['PS', 'WP', 'SM'].map((tones, n) => ({ points: [at(TABLE, n), at(TABLE, n + 1), at(STAR, n + 1)], tones })),
  ...['WP', 'BS', 'WB', 'SD'].map((tones, n) => ({ points: [at(TABLE, n), at(STAR, n), at(GIRDLE, n + 1)], tones })),
  ...['SM', 'MD', 'PS', 'MK'].map((tones, n) => ({ points: [at(TABLE, n), at(STAR, n + 1), at(GIRDLE, n + 1)], tones })),
  ...['MS', 'DM', 'WS', 'DS', 'KM'].map((tones, n) => ({ points: [at(STAR, n), at(GIRDLE, n), at(GIRDLE, n + 1)], tones })),
  // The thin belt around the widest point.
  ...['PS', 'WP', 'WW', 'PS', 'SM'].map((tones, n) => ({ points: [at(GIRDLE, n), at(GIRDLE, n + 1), at(BELT, n + 1), at(BELT, n)], tones })),
  // Pavilion: triangles below the belt, then long blades meeting at the point.
  ...['SD', 'WB', 'KD', 'PS', 'MK'].map((tones, n) => ({ points: [at(BELT, n), at(BELT, n + 1), at(DEEP, n)], tones })),
  { points: [at(BELT, 0), at(DEEP, 0), CULET], tones: 'PM' },
  ...['DM', 'WS', 'MK', 'WR'].map((tones, n) => ({ points: [at(BELT, n + 1), at(DEEP, n), CULET], tones })),
  ...['PS', 'KM', 'BW', 'DK'].map((tones, n) => ({ points: [at(BELT, n + 1), at(DEEP, n + 1), CULET], tones })),
  { points: [at(BELT, 5), at(DEEP, 4), CULET], tones: 'MD' },
]
const PAIRS = [...new Set(FACETS.map(({ tones }) => tones))]
const OUTLINE = [at(TABLE, 0), at(TABLE, 3), at(GIRDLE, 5), at(BELT, 5), CULET, at(BELT, 0), at(GIRDLE, 0)]
const path = (points: readonly Point[]) => `M${points.map((point) => point.join(' ')).join('L')}Z`

/** A four-pointed glint. */
const glint = (x: number, y: number, r: number) => {
  const c = r * 0.09
  return `M${x} ${y - r}Q${x + c} ${y - c} ${x + r} ${y}Q${x + c} ${y + c} ${x} ${y + r}Q${x - c} ${y + c} ${x - r} ${y}Q${x - c} ${y - c} ${x} ${y - r}Z`
}

/** Width over height, for anyone placing the picture. */
export const DIAMOND_SHAPE = 116 / 100

/** A cut diamond, drawn flat. */
export function Diamond({ className = '' }: { className?: string }) {
  const id = useId()
  return (
    <svg viewBox="-58 -40 116 100" className={className} aria-hidden>
      <defs>
        {PAIRS.map((pair) => (
          <linearGradient key={pair} id={`${id}${pair}`} x1=".2" y1="0" x2=".7" y2="1">
            <stop offset="0" stopColor={TONES[pair[0] as Tone]} />
            <stop offset="1" stopColor={TONES[pair[1] as Tone]} />
          </linearGradient>
        ))}
        <linearGradient id={`${id}light`} x1="0" y1="0" x2="1" y2=".8">
          <stop offset="0" stopColor="#fff" stopOpacity=".4" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#0b0d12" stopOpacity=".28" />
        </linearGradient>
      </defs>
      {FACETS.map(({ points, tones }, n) => (
        // The hairline of its own color closes the seam between neighbors.
        <path key={n} d={path(points)} fill={`url(#${id}${tones})`} stroke={`url(#${id}${tones})`} strokeWidth=".3" />
      ))}
      <path d={path(OUTLINE)} fill={`url(#${id}light)`} />
      <g fill="none" stroke="#fff" strokeLinejoin="round">
        {FACETS.map(({ points }, n) => (
          <path key={n} d={path(points)} strokeWidth=".22" opacity=".55" />
        ))}
        <path d={path(OUTLINE)} strokeWidth=".6" opacity=".9" />
      </g>
      <g fill="#fff">
        <path d={glint(-28, -26, 9)} />
        <path d={glint(38, -10, 5.5)} />
        <path d={glint(-13, 21, 4)} />
      </g>
    </svg>
  )
}
