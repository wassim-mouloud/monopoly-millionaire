import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useViewStore } from './scene/viewStore.ts'
import { tableStyle } from './tableStyle.ts'

/** The lid of the box, lying on the table. It lifts away when the next screen comes. */
export function BoxLid({ children }: { children: ReactNode }) {
  const flat = useViewStore((view) => view.flat)
  return (
    <motion.main
      style={{ ...(flat && tableStyle()), perspective: 1_400 }}
      exit={{ opacity: 0, transition: { duration: 0.2, delay: 0.4 } }}
      className={`relative grid min-h-dvh place-items-center overflow-hidden p-4 ${flat ? 'tabletop' : ''}`}
    >
      <motion.div
        exit={{ y: '-115%', rotateX: 28, rotate: -5 }}
        transition={{ duration: 0.6, ease: [0.5, 0, 0.8, 0.5] }}
        className="brushed-gold w-full max-w-lg rounded-xl p-1.5 shadow-[0_3px_0_#7d5f1a,0_8px_0_#2a2008,0_16px_0_#14100a,0_24px_0_#0a0806,0_44px_60px_rgb(0_0_0/0.8)]"
      >
        {children}
      </motion.div>
    </motion.main>
  )
}
