import { AnimatePresence, motion } from 'framer-motion'
import type { GameState } from '../engine/types.ts'

const SHOWN = 30

/** Newest first; older entries scroll. */
export function Ticker({ log }: { log: GameState['log'] }) {
  const entries = log.slice(-SHOWN).reverse()
  return (
    <section aria-label="Activity" className="h-[72px] shrink-0 overflow-hidden lg:h-auto lg:max-h-60 lg:min-h-9 lg:flex-1 lg:basis-0 rounded-md bg-onyx-deep/80 py-1.5 ring-1 ring-bone/25">
      <ol aria-live="polite" aria-relevant="additions" className="scroll-bone h-full overflow-y-auto px-2.5 text-[13px] leading-5">
        {entries.length === 0 && <li className="text-mist">The table is set. Good luck!</li>}
        <AnimatePresence initial={false}>
          {entries.map((entry, n) => (
            <motion.li
              key={entry.id}
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              className={n === 0 ? 'font-medium text-ivory' : 'text-mist'}
            >
              {entry.text}
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </section>
  )
}
