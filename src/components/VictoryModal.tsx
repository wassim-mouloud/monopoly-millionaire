import { motion } from 'framer-motion'
import { getNetWorth } from '../engine/rules.ts'
import type { GameState, Player, PlayerId } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { Button } from './Button.tsx'
import { Confetti } from './Confetti.tsx'
import { Modal, ModalActions } from './Modal.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { exactMoney, money, MOVER_NAMES, playerColor } from './theme.ts'

interface Props {
  game: GameState
  winner: Player
  fleets: Fleet[]
  me: PlayerId
  onPlayAgain: () => void
  onClose: () => void
}

export function VictoryModal({ game, winner, fleets, me, onPlayAgain, onClose }: Props) {
  const fleet = fleets[winner.id] ?? 'SEA'
  const standings = game.players
    .map((player) => ({ player, worth: getNetWorth(game, player.id) }))
    .sort((a, b) =>
      a.player.id === winner.id ? -1 : b.player.id === winner.id ? 1 : b.worth.total - a.worth.total,
    )

  return (
    <Modal label="Game over" width="max-w-2xl" onDismiss={onClose} backdrop={<Confetti />}>
      <header className="text-center">
        <motion.div
          className="mx-auto w-44"
          initial={{ x: -260, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 60, damping: 13, delay: 0.15 }}
        >
          <MoverIcon fleet={fleet} tier={winner.tier} color={playerColor(winner.id)} />
        </motion.div>
        <h2 className="mt-2 font-display text-5xl leading-none font-semibold text-gold-light">
          {winner.id === me ? 'You win!' : `${winner.name} wins`}
        </h2>
        <p className="mt-2 text-lg">
          {game.winReason === 'MILLION'
            ? `${exactMoney(winner.cash)} in cash on turn ${game.turn}`
            : `Last player standing on turn ${game.turn}`}
        </p>
      </header>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-right text-sm sm:text-base">
          <caption className="mb-1 text-left font-display text-xl text-gold-light">Net worth</caption>
          <thead className="text-sm text-mist">
            <tr>
              <th scope="col" className="py-1 text-left font-normal">Player</th>
              <th scope="col" className="font-normal">Cash</th>
              <th scope="col" className="font-normal">Deeds</th>
              <th scope="col" className="font-normal">Buildings</th>
              <th scope="col" className="font-normal">Total</th>
            </tr>
          </thead>
          <tbody>
            {standings.map(({ player, worth }, row) => (
              <motion.tr
                key={player.id}
                className={`border-t border-gold/25 ${player.id === winner.id ? 'text-gold-light' : ''}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + row * 0.12 }}
              >
                <th scope="row" className="py-2 text-left font-medium">
                  <span className="flex items-center gap-2">
                    <MoverIcon
                      fleet={fleets[player.id] ?? 'SEA'}
                      tier={player.tier}
                      color={playerColor(player.id)}
                      className="w-8 shrink-0 max-sm:hidden"
                    />
                    <span>
                      {player.name}
                      <span className="block text-xs font-normal text-mist">
                        {player.bankrupt ? 'Bankrupt' : MOVER_NAMES[fleets[player.id] ?? 'SEA'][player.tier]}
                      </span>
                    </span>
                  </span>
                </th>
                <td>{money(worth.cash)}</td>
                <td>{money(worth.properties)}</td>
                <td>{money(worth.buildings)}</td>
                <td className="font-semibold">{money(worth.total)}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-mist">
        Deeds count at list price, less any mortgage. Buildings count at cost.
      </p>
      <ModalActions>
        <Button onClick={onClose}>See the board</Button>
        <Button variant="primary" className="text-base!" onClick={onPlayAgain}>
          Play again
        </Button>
      </ModalActions>
    </Modal>
  )
}
