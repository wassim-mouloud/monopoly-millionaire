import { useId } from 'react'
import type { ReactNode } from 'react'

/** Four small lozenges set into the ring. */
const STUDS = [0, 90, 180, 270]

/** The fine double ring around the question mark; the 3D board prints the letter itself on top. */
export function ChanceRing({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <g fill="none" stroke="#f1e9da">
        <circle cx="50" cy="50" r="45" strokeWidth="1.3" />
        <circle cx="50" cy="50" r="40.5" strokeWidth=".5" opacity=".65" />
      </g>
      {STUDS.map((angle) => (
        <path key={angle} d="m50 1 3.2 4-3.2 4-3.2-4Z" fill="#fff" stroke="#0a0a0c" strokeWidth="1.2" transform={`rotate(${angle} 50 50)`} />
      ))}
      {children}
    </svg>
  )
}

/** An engraved serif question mark, lit from above. */
export function ChanceMark({ ring = false, className = '' }: { ring?: boolean; className?: string }) {
  const id = useId()
  const letter = (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".5" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".55" stopColor="#eee5d4" />
          <stop offset="1" stopColor="#a8a193" />
        </linearGradient>
      </defs>
      <text x="50" y={ring ? 71 : 85} textAnchor="middle" fontSize={ring ? 60 : 100} fontWeight="600" className="font-display" fill={`url(#${id})`}>
        ?
      </text>
    </>
  )
  if (ring) return <ChanceRing className={className}>{letter}</ChanceRing>
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {letter}
    </svg>
  )
}
