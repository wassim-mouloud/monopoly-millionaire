import { motion } from 'framer-motion'
import type { GameState, PlayerId } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { Button } from './Button.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { exactMoney, playerColor } from './theme.ts'

interface Props {
  game: GameState
  fleets: Fleet[]
  me: PlayerId
  onQuit: () => void
  onShowResults: () => void
}

export function GameOver({ game, fleets, me, onQuit, onShowResults }: Props) {
  const winner = game.players[game.winner ?? -1]
  if (!winner) return null
  const how =
    game.winReason === 'MILLION'
      ? `${exactMoney(winner.cash)} in cash after ${game.turn} turns`
      : `Last player standing after ${game.turn} turns`
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="flex h-full flex-col items-center justify-center py-4 text-center"
    >
      <MoverIcon
        fleet={fleets[winner.id] ?? 'SEA'}
        tier={winner.tier}
        color={playerColor(winner.id)}
        className="w-40 drop-shadow-[0_6px_16px_rgb(212_175_55/0.45)]"
      />
      <h2 className="mt-3 font-display text-4xl leading-tight font-semibold text-gold-light">
        {winner.id === me ? "You win!" : `${winner.name} wins`}
      </h2>
      <p className="mt-1">{how}</p>
      <div className="mt-4 flex gap-2">
        <Button onClick={onShowResults}>Net worth</Button>
        <Button variant="primary" className="px-6 text-base!" onClick={onQuit}>
          Play again
        </Button>
      </div>
    </motion.div>
  )
}
