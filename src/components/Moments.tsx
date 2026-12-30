import { t, tr } from '../i18n/t.ts'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { BOARD } from '../engine/board.ts'
import type { GameState } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { KNOWN_FOR } from './cities.ts'
import { MoverIcon } from './MoverIcon.tsx'
import { PropertyArt } from './PropertyArt.tsx'
import { GROUP_COLORS, playerColor } from './theme.ts'
import { pace } from './timing.ts'

type Moment = { id: number } & ({ kind: 'TURN' } | { kind: 'CITY'; index: number; player: number })

interface Props {
  game: GameState
  fleets: Fleet[]
  me: number
  fast: boolean
}

/** Short title cards over the middle of the board: your turn, and each city as someone arrives. */
export function Moments({ game, fleets, me, fast }: Props) {
  const [moment, setMoment] = useState<Moment | null>(null)
  const before = useRef({ phase: game.phase, turn: game.turn, player: game.currentPlayer })
  const count = useRef(0)

  useEffect(() => {
    const was = before.current
    before.current = { phase: game.phase, turn: game.turn, player: game.currentPlayer }
    const player = game.players[game.currentPlayer]
    if (!player || game.phase === 'GAME_OVER') return setMoment(null)
    const id = ++count.current
    if (game.currentPlayer === me && game.phase === 'PRE_ROLL' && (was.turn !== game.turn || was.player !== me)) {
      setMoment({ id, kind: 'TURN' })
    } else if (was.phase === 'MOVING' && game.phase !== 'MOVING' && BOARD[player.position]?.kind === 'PROPERTY') {
      setMoment({ id, kind: 'CITY', index: player.position, player: player.id })
    }
  }, [game, me])

  useEffect(() => {
    if (!moment) return
    const timer = setTimeout(() => setMoment(null), pace(moment.kind === 'CITY' ? 1_900 : 1_300, fast))
    return () => clearTimeout(timer)
  }, [moment, fast])

  const space = moment?.kind === 'CITY' ? BOARD[moment.index] : undefined
  return (
    // Clicks pass straight through, so nothing waits for these.
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-20 grid h-[min(100vw,62dvh)] place-items-center overflow-hidden lg:h-dvh">
      <AnimatePresence mode="wait">
        {moment?.kind === 'TURN' && (
          <motion.div
            key={moment.id}
            className="turn-banner flex items-center gap-4 px-14 py-4 max-sm:px-8"
            initial={{ opacity: 0, scaleX: 0.3 }}
            animate={{ opacity: 1, scaleX: 1 }}
            exit={{ opacity: 0, scaleY: 0 }}
            transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <motion.span initial={{ x: -90, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.12, type: 'spring', stiffness: 200, damping: 17 }}>
              <MoverIcon fleet={fleets[me] ?? 'CARS'} tier={game.players[me]?.tier ?? 1} color={playerColor(me)} className="w-20 max-sm:w-14" />
            </motion.span>
            <motion.span initial={{ letterSpacing: '0.3em', opacity: 0 }} animate={{ letterSpacing: '0em', opacity: 1 }} transition={{ delay: 0.1, duration: 0.45 }} className="font-display text-5xl whitespace-nowrap text-ivory italic max-sm:text-3xl">
              {t('Your turn')}
            </motion.span>
          </motion.div>
        )}
        {moment?.kind === 'CITY' && space?.kind === 'PROPERTY' && (
          <motion.div
            key={moment.id}
            className="w-[min(58vw,340px)] overflow-hidden rounded-2xl bg-onyx-deep shadow-[0_24px_70px_rgb(0_0_0/0.85)] ring-2"
            style={{ ['--tw-ring-color' as string]: playerColor(moment.player), transformPerspective: 900 }}
            initial={{ opacity: 0, y: 70, rotateX: -50, scale: 0.7 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            exit={{ opacity: 0, y: -40, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 210, damping: 20 }}
          >
            <div className="overflow-hidden">
              <motion.div initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ duration: 1.8, ease: 'easeOut' }}>
                <PropertyArt index={moment.index} className="block aspect-[100/62] w-full" />
              </motion.div>
            </div>
            <div className="h-2" style={{ backgroundColor: GROUP_COLORS[space.group] }} />
            <div className="px-4 py-3 text-center max-sm:py-2">
              <p className="font-display text-3xl leading-tight text-ivory max-sm:text-xl">{space.name}</p>
              <p className="text-sm text-mist">{tr(KNOWN_FOR[space.name] ?? '')}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
