import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { play } from '../audio/synth.ts'
import type { GameState } from '../engine/types.ts'
import { PRANK } from '../prank.ts'
import { useGameStore } from '../store/gameStore.ts'
import { Confetti } from './Confetti.tsx'
import { picture } from './pictures.ts'
import { jokeNow } from './jokes.ts'
import type { Joke } from './jokes.ts'
import { useViewStore } from './scene/viewStore.ts'

const SETUP_MS = 2_600
const PUNCHLINE_MS = 3_200

/** While developing, /?joke=banker or /?joke=jackpot shows one right away. */
const preview = (): Joke | null => {
  if (!import.meta.env.DEV) return null
  const asked = new URLSearchParams(globalThis.location?.search ?? '').get('joke')?.toUpperCase()
  return asked === 'BANKER' || asked === 'JACKPOT' ? asked : null
}

const sound = (cue: Parameters<typeof play>[0]) => {
  if (!useGameStore.getState().muted) play(cue)
}

/** Puts a friend's face on the money for a turn, and hands them a jackpot of nothing. */
export function Prank({ game }: { game: GameState }) {
  const photo = picture('troll')
  return photo ? <Joker game={game} photo={photo} /> : null
}

function Joker({ game, photo }: { game: GameState; photo: string }) {
  const joke = preview() ?? jokeNow(game)
  const banker = joke === 'BANKER'
  const jackpot = joke === 'JACKPOT'
  const [stage, setStage] = useState<'WAITING' | 'SETUP' | 'PUNCHLINE' | 'DONE'>('WAITING')
  const winner = game.players[game.currentPlayer]?.name

  useEffect(() => {
    useViewStore.getState().setBanker(banker)
    return () => useViewStore.getState().setBanker(false)
  }, [banker])

  useEffect(() => {
    if (jackpot) setStage((now) => (now === 'WAITING' ? 'SETUP' : now))
  }, [jackpot])

  useEffect(() => {
    if (stage !== 'SETUP' && stage !== 'PUNCHLINE') return
    sound(stage === 'SETUP' ? 'FANFARE' : 'FLOP')
    const timer = setTimeout(
      () => setStage(stage === 'SETUP' ? 'PUNCHLINE' : 'DONE'),
      stage === 'SETUP' ? SETUP_MS : PUNCHLINE_MS,
    )
    return () => clearTimeout(timer)
  }, [stage])

  const showing = stage === 'SETUP' || stage === 'PUNCHLINE'
  return (
    // Clicks pass straight through, so the joke never holds up the game.
    <div role="status" className="pointer-events-none fixed inset-0 z-50 grid place-items-center overflow-hidden">
      <AnimatePresence>
        {showing && (
          <motion.div
            key="jackpot"
            className="absolute inset-0 grid place-items-center bg-onyx-deep/85 p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Confetti />
            <div className="relative z-20 flex flex-col items-center gap-6 text-center font-display text-ivory">
              {stage === 'PUNCHLINE' && (
                <motion.img
                  src={photo}
                  alt=""
                  className="max-h-[52dvh] max-w-[min(80vw,460px)] rounded-xl shadow-[0_20px_70px_rgb(0_0_0/0.8)] ring-4 ring-ivory"
                  initial={{ scale: 0, rotate: -200 }}
                  animate={{ scale: 1, rotate: -3 }}
                  transition={{ type: 'spring', stiffness: 170, damping: 13 }}
                />
              )}
              <motion.p
                key={stage}
                className="text-4xl leading-tight font-semibold text-balance sm:text-6xl"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              >
                {stage === 'SETUP' && <span className="mb-2 block text-2xl font-normal sm:text-3xl">{winner}</span>}
                {stage === 'SETUP' ? PRANK.setup : PRANK.punchline}
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
