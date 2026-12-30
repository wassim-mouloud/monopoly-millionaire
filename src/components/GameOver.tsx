import { t } from '../i18n/t.ts'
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
      ? t('{cash} in cash after {turn} turns', { cash: exactMoney(winner.cash), turn: game.turn })
      : t('Last player standing after {turn} turns', { turn: game.turn })
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="flex h-full flex-col items-center justify-center py-4 text-center"
    >
      <MoverIcon
        fleet={fleets[winner.id] ?? 'CARS'}
        tier={winner.tier}
        color={playerColor(winner.id)}
        className="w-40 drop-shadow-[0_6px_16px_rgb(241_233_218/0.3)]"
      />
      <h2 className="mt-3 font-display text-4xl leading-tight font-semibold text-ivory">
        {winner.id === me ? t('You win!') : t('{name} wins', { name: winner.name })}
      </h2>
      <p className="mt-1">{how}</p>
      <div className="mt-4 flex gap-2">
        <Button onClick={onShowResults}>{t('Net worth')}</Button>
        <Button variant="primary" className="px-6 text-base!" onClick={onQuit}>
          {t('Play again')}
        </Button>
      </div>
    </motion.div>
  )
}
