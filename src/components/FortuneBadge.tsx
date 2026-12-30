import { Emblem } from './Emblem.tsx'

/** The face-down Fortune card waiting on an unvisited property. */
export function FortuneBadge({ className = '' }: { className?: string }) {
  return (
    <span role="img" aria-label="Face-down Fortune card" className={`relative block ${className}`}>
      <span className="animate-fortune absolute -inset-[24%] rounded-[22%] bg-gold-light blur-[7px]" />
      <svg viewBox="0 0 26 34" className="relative block h-full w-full">
        <rect x=".75" y=".75" width="24.5" height="32.5" rx="3" fill="#08080a" stroke="#d4af37" strokeWidth="1.5" />
      </svg>
      <Emblem className="absolute top-1/2 left-[17%] w-[66%] -translate-y-1/2" />
    </span>
  )
}
