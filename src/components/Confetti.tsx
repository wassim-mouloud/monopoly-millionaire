import type { CSSProperties } from 'react'

const COLORS = ['#d4af37', '#f3dc8c', '#fbf5e4', '#ff6b4a', '#5cc8ff', '#c08cff', '#86e39a']
const PIECES = 110

/** Repeatable scatter, so re-rendering never reshuffles pieces in mid-air. */
const scatter = (n: number, salt: number) => {
  const value = Math.sin(n * 12.9898 + salt * 78.233) * 43_758.5453
  return value - Math.floor(value)
}

const pieces = Array.from({ length: PIECES }, (_, n): CSSProperties => ({
  left: `${scatter(n, 1) * 100}%`,
  width: 6 + scatter(n, 2) * 6,
  height: 10 + scatter(n, 3) * 8,
  backgroundColor: COLORS[n % COLORS.length],
  borderRadius: n % 4 === 0 ? '50%' : 1,
  animationDelay: `${scatter(n, 4) * 1.6}s`,
  animationDuration: `${2.8 + scatter(n, 5) * 2.4}s`,
  '--drift': `${(scatter(n, 6) - 0.5) * 30}vw`,
  '--spin': `${360 + scatter(n, 7) * 1_080}deg`,
} as CSSProperties))

export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {pieces.map((style, n) => (
        <span key={n} className="animate-confetti absolute -top-6" style={style} />
      ))}
    </div>
  )
}
