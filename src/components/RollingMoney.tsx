import { animate, AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { exactMoney, money } from './theme.ts'

/** Cash that counts up or down to its new amount. */
export function RollingMoney({ value }: { value: number }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  const still = useReducedMotion()
  useEffect(() => {
    if (from.current === value) return
    if (still) {
      from.current = value
      setShown(value)
      return
    }
    const run = animate(from.current, value, {
      duration: 0.9,
      ease: 'easeOut',
      onUpdate: (now) => {
        from.current = now
        setShown(Math.round(now / 1_000) * 1_000)
      },
      onComplete: () => {
        from.current = value
        setShown(value)
      },
    })
    return () => run.stop()
  }, [value, still])
  return <>{exactMoney(shown)}</>
}

/** "+M50k" or "−M50k" floating up beside a player's cash whenever it changes. */
export function MoneyChange({ value }: { value: number }) {
  const last = useRef(value)
  const count = useRef(0)
  const [change, setChange] = useState<{ id: number; by: number } | null>(null)
  useEffect(() => {
    const by = value - last.current
    last.current = value
    if (by === 0) return
    setChange({ id: count.current++, by })
    const timer = setTimeout(() => setChange(null), 1_500)
    return () => clearTimeout(timer)
  }, [value])
  return (
    <AnimatePresence>
      {change && (
        <motion.span
          key={change.id}
          aria-hidden
          initial={{ opacity: 0, y: 8, scale: 0.7 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ type: 'spring', stiffness: 420, damping: 22 }}
          className={`pointer-events-none absolute top-full right-0 z-10 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap shadow-lg ${change.by > 0 ? 'bg-[#1f6b46] text-[#d9ffe9]' : 'bg-[#7a2a26] text-[#ffe1dc]'}`}
        >
          {change.by > 0 ? '+' : '−'}
          {money(Math.abs(change.by))}
        </motion.span>
      )}
    </AnimatePresence>
  )
}
