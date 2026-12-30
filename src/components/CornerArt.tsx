import type { ReactNode } from 'react'

interface Props {
  className?: string
  /** Shows more of the scene to each side, for a banner. */
  wide?: boolean
}

function Scene({ id, wide, className, children }: Required<Props> & { id: string; children: ReactNode }) {
  const clip = `corner-${id}${wide ? '-wide' : ''}`
  return (
    <svg viewBox={wide ? '-60 0 220 100' : '0 0 100 100'} preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <clipPath id={clip}>{wide ? <path d="M-60 0h220v100H-60Z" /> : <rect width="100" height="100" rx="8" />}</clipPath>
      <g clipPath={`url(#${clip})`}>{children}</g>
    </svg>
  )
}

const Palm = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-1.5 0Q1-18-1-34l3 0Q4-18 2.5 0Z" fill="#6b4a35" />
    <g fill="#2f7d5b">
      <path d="M0-34Q-12-42-19-31-10-36 0-34Z" />
      <path d="M0-34Q12-43 20-32 10-36 0-34Z" />
      <path d="M0-34Q-10-35-15-22-8-31 0-34Z" />
      <path d="M0-34Q11-36 16-22 8-31 0-34Z" />
    </g>
    <path d="M0-34Q-8-47-15-42-6-41 0-34ZM0-34Q7-48 15-43 7-41 0-34Z" fill="#43a077" />
  </g>
)

/** Free Parking: one car resting by the sea at sunset. */
export function ParkingArt({ className = '', wide = false }: Props) {
  return (
    <Scene id="parking" wide={wide} className={className}>
      <path d="M-60 0h220v26H-60Z" fill="#5d5a8c" />
      <path d="M-60 20h220v20H-60Z" fill="#c9798a" />
      <path d="M-60 34h220v22H-60Z" fill="#f2b27c" />
      <circle cx="70" cy="50" r="11" fill="#ffe3a6" />
      <path d="M-60 51h220v14H-60Z" fill="#2f6f8f" />
      <path d="M60 55h20M56 59h28M63 63h14" stroke="#ffe3a6" strokeWidth="1.4" strokeLinecap="round" opacity=".75" />
      <path d="M-60 63h220v5H-60Z" fill="#e6d3ab" />
      <path d="M-60 67h220v33H-60Z" fill="#3b3d47" />
      <path d="M-34 100l8-30M12 100l4-30M88 100l-4-30M134 100l-8-30" stroke="#f4efe4" strokeWidth="2.2" />
      <Palm x={-38} y={68} size={1.1} />
      <Palm x={91} y={68} />
      <Palm x={132} y={68} size={1.25} />
      {/* The sign. */}
      <path d="M17 34h3v36h-3Z" fill="#c9ccd3" />
      <rect x="8" y="14" width="21" height="24" rx="4" fill="#f4efe4" />
      <rect x="9.8" y="15.8" width="17.4" height="20.4" rx="2.8" fill="#27509b" />
      <path d="M15 32V20h4.5a4 4 0 0 1 0 8H15" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinejoin="round" />
      {/* The car. */}
      <ellipse cx="51" cy="91" rx="31" ry="3.4" fill="#000" opacity=".4" />
      <path d="M22 86v-9q1-5 8-6l6-1 8-10q2-2 5-2h13q4 0 6 3l7 9q6 1 6 7v9Z" fill="#f1e9da" />
      <path d="M22 86v-6h59v6Z" fill="#cfc5b1" />
      <path d="m40 70 6.5-8q1-1 3-1h3v9ZM55.5 61h6q2 0 3.2 1.6L70 70H55.5Z" fill="#35506b" />
      <path d="m42.5 68 4-5h2l-4 5Z" fill="#9cc3d8" />
      <path d="M54 71v12M58 74h4" stroke="#a89d87" strokeWidth="1" />
      <path d="M22 76h3.5v4H22Z" fill="#d3453f" />
      <path d="M78 74h3v4h-3Z" fill="#ffd97a" />
      {[34, 69].map((x) => (
        <g key={x}>
          <circle cx={x} cy="86" r="6" fill="#17171a" />
          <circle cx={x} cy="86" r="2.8" fill="#c9ccd3" />
        </g>
      ))}
    </Scene>
  )
}

const BRICKS = [0, 1, 2, 3, 4, 5].flatMap((row) =>
  [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((n) => ({ x: n * 25 + (row % 2) * 12.5 - 6, y: row * 13, light: (n * 7 + row * 5) % 4 === 0 })),
)

/** Kharrouba: moonlight through a barred window. */
export function CellArt({ className = '', wide = false }: Props) {
  return (
    <Scene id="cell" wide={wide} className={className}>
      <path d="M-60 0h220v100H-60Z" fill="#23262f" />
      {BRICKS.map(({ x, y, light }) => (
        <rect key={`${x} ${y}`} x={x + 0.7} y={y + 0.7} width="23.6" height="11.6" rx="1.5" fill={light ? '#454a58' : '#393d49'} />
      ))}
      <path d="M-60 78h220v22H-60Z" fill="#191b22" />
      <path d="M-60 78h220v2.5H-60Z" fill="#0f1015" />
      {/* Moonlight on the floor. */}
      <path d="M30 60h40l20 40H34Z" fill="#cfe0f5" opacity=".1" />
      <path d="M42 84h34l8 13H44Z" fill="#cfe0f5" opacity=".26" />
      <path d="m51 84 3 13M59 84l6 13M67 84l9 13" stroke="#191b22" strokeWidth="2.4" />
      {/* The window. */}
      <path d="M26 62V33a24 24 0 0 1 48 0v29Z" fill="#5c6272" />
      <path d="M31 58V33a19 19 0 0 1 38 0v25Z" fill="#17264a" />
      <path d="M31 58V46q10-6 20-1t18-3v16Z" fill="#101a35" />
      <path d="M57 21a10 10 0 1 0 5 15 8.5 8.5 0 0 1-5-15Z" fill="#f7ecc9" />
      <path d="M38 26v3M36.5 27.5h3M44 41v2M43 42h2M64 44v2M63 45h2" stroke="#f7ecc9" strokeWidth="1" strokeLinecap="round" />
      <path d="M40.5 16v42M50 14v44M59.5 16v42" stroke="#0c0d11" strokeWidth="3.6" />
      <path d="M39.6 16v42M49.1 14v44M58.6 16v42" stroke="#8b91a1" strokeWidth="1" />
      <path d="M31 39h38" stroke="#0c0d11" strokeWidth="3" />
      <path d="M22 60h56v6H22Z" fill="#6d7384" />
      {/* A bunk on one side, a cell door on the other, seen in the banner. */}
      <path d="M-46 70h48v5h-48Z" fill="#8a6a4a" />
      <path d="M-46 64h12v6h-12Z" fill="#e8e0cf" />
      <path d="M-34 65h36v5h-36Z" fill="#7a3038" />
      <path d="M-43 75v9M-2 75v9" stroke="#5e452f" strokeWidth="3" />
      <path d="M100 18h38v64h-38Z" fill="#0c0d11" />
      <path d="M100 18h38v64h-38ZM109.5 18v64M119 18v64M128.5 18v64M100 48h38" fill="none" stroke="#8b91a1" strokeWidth="2.4" />
      <path d="M130 50h7v9h-7Z" fill="#d6b25e" />
      <circle cx="133.5" cy="53.5" r="1.3" fill="#191b22" />
    </Scene>
  )
}
