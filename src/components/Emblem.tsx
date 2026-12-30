import { useId } from 'react'
import { BRAND } from '../brand.ts'

/** An M folded from four planes, each catching the light differently. Ivory, or `dark` for pale paper. */
export function Emblem({ className = '', dark = false }: { className?: string; dark?: boolean }) {
  const id = useId()
  const shade = (name: string, from: string, to: string) => (
    <linearGradient id={`${id}${name}`} x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stopColor={from} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  )
  return (
    <svg viewBox="0 0 120 92" className={className} aria-hidden>
      <defs>
        {dark ? shade('a', '#5a5750', '#2b2926') : shade('a', '#fbf7ee', '#cfc8b9')}
        {dark ? shade('b', '#2b2926', '#121110') : shade('b', '#8a857a', '#45423c')}
        {dark ? shade('c', '#4c4943', '#232120') : shade('c', '#ece6d9', '#b3ac9d')}
        {dark ? shade('d', '#3a3833', '#161514') : shade('d', '#cfc8b9', '#6a665d')}
      </defs>
      <path d="M4 88 20 4h20L26 88Z" fill={`url(#${id}a)`} />
      <path d="M20 4h20l26 58-10 20Z" fill={`url(#${id}b)`} />
      <path d="M100 4H80L54 62l2 20 10 0Z" fill={`url(#${id}c)`} />
      <path d="M116 88 100 4H80l14 84Z" fill={`url(#${id}d)`} />
      <path d="M20 4h20M80 4h20M20 4 4 88M100 4l16 84" stroke="#fbf5e8" strokeWidth=".8" fill="none" />
    </svg>
  )
}

export function Wordmark() {
  return (
    <>
      {BRAND.first} <em className="block font-normal">{BRAND.second}</em>
    </>
  )
}
