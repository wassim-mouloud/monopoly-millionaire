import { t } from '../i18n/t.ts'
import { HOTEL_LEVEL } from '../engine/constants.ts'

/** A little block with a lit roof, a front and a shaded side. */
function Block({ hotel }: { hotel: boolean }) {
  const [roof, front, side] = hotel
    ? ['#ff8d80', '#d8303a', '#8f1a24']
    : ['#8ff0ae', '#2fb866', '#17713c']
  return (
    <svg
      viewBox="0 0 20 18"
      className="h-full w-auto drop-shadow-[0_1px_1px_rgb(0_0_0/0.7)]"
      stroke="#08080a"
      strokeWidth=".7"
      strokeLinejoin="round"
    >
      <path d="M12 8.5 18 6v8l-6 3Z" fill={side} />
      <path d="M2 8.5h10V17H2Z" fill={front} />
      <path d="M7 3 13 1l5 5-6 2.5Z" fill={side} />
      <path d="M2 8.5 7 3l5 5.5Z" fill={roof} />
    </svg>
  )
}

export function Buildings({ count, className = '' }: { count: number; className?: string }) {
  if (count === 0) return null
  const hotel = count === HOTEL_LEVEL
  const label = hotel ? t('Hotel') : t(count === 1 ? '{count} house' : '{count} houses', { count })
  return (
    <span role="img" aria-label={label} className={`flex items-center justify-center ${className}`}>
      {Array.from({ length: hotel ? 1 : count }, (_, n) => (
        <Block key={n} hotel={hotel} />
      ))}
    </span>
  )
}
