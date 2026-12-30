import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

interface Props {
  label: string
  children: ReactNode
  /** Leave out when the game needs an answer: Escape and outside clicks then do nothing. */
  onDismiss?: () => void
  placement?: 'center' | 'right'
  /** Width of the panel. */
  width?: string
  /** Drawn behind the panel, over the dimmed table. */
  backdrop?: ReactNode
}

const PANEL = {
  center: {
    frame: 'm-auto rounded-xl max-h-[calc(100dvh-1.5rem)]',
    hidden: { opacity: 0, scale: 0.9, y: 24 },
    shown: { opacity: 1, scale: 1, y: 0 },
  },
  right: {
    frame: 'ml-auto h-dvh rounded-l-xl',
    hidden: { opacity: 1, x: '100%' },
    shown: { opacity: 1, x: 0 },
  },
} as const

/** A native modal dialog, so focus stays inside. Wrap in AnimatePresence for the exit. */
export function Modal({ label, children, onDismiss, placement = 'center', width = 'max-w-xl', backdrop }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const { frame, hidden, shown } = PANEL[placement]

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-transparent text-cream backdrop:bg-transparent open:flex ${placement === 'center' ? 'p-3' : ''}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !onDismiss) event.preventDefault()
      }}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss?.()
      }}
      // Backstop: browsers may still close it, for example with a phone's back gesture.
      onClose={(event) => {
        const dialog = event.currentTarget
        if (!onDismiss && dialog.isConnected && !dialog.open) dialog.showModal()
      }}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-onyx-deep/80"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onDismiss}
      />
      {backdrop}
      <motion.div
        className={`onyx-frame ring-1 ring-ivory/40 relative flex w-full flex-col p-1 shadow-[0_24px_80px_rgb(0_0_0/0.7)] ${frame} ${width}`}
        initial={hidden}
        animate={shown}
        exit={{ ...hidden, transition: { duration: 0.16 } }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      >
        <div className="onyx scroll-bone min-h-0 flex-1 overflow-y-auto rounded-[9px] p-4 sm:p-6">{children}</div>
      </motion.div>
    </dialog>
  )
}

export function ModalTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <header className="mb-4">
      <h2 className="font-display text-3xl leading-tight font-semibold text-balance text-ivory">{children}</h2>
      {note && <p className="mt-1 text-mist">{note}</p>}
    </header>
  )
}

export function ModalActions({ children }: { children: ReactNode }) {
  return <div className="mt-5 flex flex-wrap gap-2 [&>button]:min-h-11 [&>button]:grow">{children}</div>
}
