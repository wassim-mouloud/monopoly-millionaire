import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { noticeLine } from '../i18n/lines.ts'
import type { Notice } from '../store/gameStore.ts'

const SHOWN_MS = 3_600

export function NoticeToast({ notice, onDone }: { notice: Notice | null; onDone: () => void }) {
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(onDone, SHOWN_MS)
    return () => clearTimeout(timer)
  }, [notice, onDone])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-4 z-40 flex justify-center px-4">
      <AnimatePresence mode="wait">
        {notice && (
          <motion.p
            key={notice.id}
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.22 }}
            className="satin rounded-lg px-5 py-2.5 text-center font-semibold text-balance text-ink shadow-[0_8px_30px_rgb(0_0_0/0.6)]"
          >
            {noticeLine(notice.text)}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
