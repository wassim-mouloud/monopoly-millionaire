import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { GameState, Player } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { pathBetween, tileCenter, tileRect } from './geometry.ts'
import { MoverIcon } from './MoverIcon.tsx'
import { playerColor } from './theme.ts'
import { moveDuration } from './timing.ts'

/** Percent of the board's width; a better mover is a bigger one. */
const SIZE = { 1: 6, 3: 7, 5: 8 } as const

interface Props {
  game: GameState
  fleets: Fleet[]
  fast: boolean
}

export function Movers({ game, fleets, fast }: Props) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {game.players
        .filter((player) => !player.bankrupt)
        .map((player) => (
          <Mover
            key={player.id}
            game={game}
            player={player}
            fleet={fleets[player.id] ?? 'CARS'}
            fast={fast}
          />
        ))}
    </div>
  )
}

function Mover({ game, player, fleet, fast }: { game: GameState; player: Player; fleet: Fleet; fast: boolean }) {
  const reduced = useReducedMotion()
  const current = player.id === game.currentPlayer
  const movement = current && game.phase === 'MOVING' ? game.movement : null
  const spaces = movement ? pathBetween(movement.from, movement.to) : [player.position]
  const points = spaces.map((space) => placeOn(game, player, space))
  const seconds = movement ? moveDuration(movement.from, movement.to, fast) / 1_000 : 0.45
  const { side } = tileRect(player.position)
  const facingLeft = side === 'BOTTOM' || side === 'LEFT'
  const size = SIZE[player.tier]

  return (
    <motion.div
      className="absolute"
      style={{ width: `${size}%`, x: '-50%', y: '-50%', zIndex: current ? 2 : 1 }}
      initial={false}
      animate={{ left: points.map((p) => `${p.x}%`), top: points.map((p) => `${p.y}%`) }}
      transition={{ duration: reduced ? 0 : seconds, ease: movement ? 'linear' : 'easeOut' }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={player.tier}
          initial={{ scale: 0.2, opacity: 0, filter: 'brightness(3)' }}
          animate={{ scale: 1, opacity: 1, filter: 'brightness(1)' }}
          exit={{ scale: 1.7, opacity: 0 }}
          transition={{ duration: 0.7, ease: 'backOut' }}
        >
          {/* The shadow stays on the board while the piece hops. */}
          <span aria-hidden className="absolute top-[72%] left-[12%] h-[45%] w-full -skew-x-[28deg] rounded-[50%] bg-black/75 blur-[3px]" />
          <motion.div
            className="relative"
            animate={movement && !reduced ? { y: ['0%', '-34%', '0%'] } : { y: '0%' }}
            transition={
              movement
                ? { duration: seconds / Math.max(1, spaces.length - 1), repeat: spaces.length - 2 }
                : { duration: 0.15 }
            }
          >
            <Stand color={playerColor(player.id)} />
            <MoverIcon
              fleet={fleet}
              tier={player.tier}
              color={playerColor(player.id)}
              className={`relative w-full ${CHUNKY} ${facingLeft ? '-scale-x-100' : ''}`}
            />
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}

/** Stacked hard shadows give the flat shape a molded, solid side. */
const CHUNKY =
  '[filter:drop-shadow(0_-0.5px_0_rgb(255_255_255/0.45))_drop-shadow(0_1px_0_#3b2f22)_drop-shadow(0_1px_0_#2a2118)_drop-shadow(0_1px_0_#15100b)]'

/** A thick round base in the player's color, so photos can be told apart too. */
function Stand({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 66 24" className="absolute top-[68%] left-0 w-full" aria-hidden>
      <path d="M7 9v5c0 5 12 9 26 9s26-4 26-9V9Z" fill={color} />
      <path d="M7 9v5c0 5 12 9 26 9s26-4 26-9V9Z" fill="#000" opacity=".5" />
      <ellipse cx="33" cy="9" rx="26" ry="8" fill={color} />
      <ellipse cx="33" cy="8.5" rx="22" ry="6" fill="#fff" opacity=".18" />
    </svg>
  )
}

/** Movers sharing a space spread out so none is hidden. */
function placeOn(game: GameState, player: Player, space: number): { x: number; y: number } {
  const center = tileCenter(space)
  const { side, corner } = tileRect(space)
  // Side tiles keep their name next to the color bar, so movers stand at the outer end.
  const outward = corner ? 0 : side === 'LEFT' ? -4 : side === 'RIGHT' ? 4 : 0
  const x = center.x + outward
  const { y } = center
  const here = game.players.filter(
    (other) => !other.bankrupt && (other.id === player.id || other.position === space),
  )
  if (here.length < 2) return { x, y }
  const slot = here.indexOf(player)
  const spread = (slot - (here.length - 1) / 2) * (corner ? 3.2 : 2.6)
  return { x: x + (slot % 2 === 0 ? -1 : 1), y: y + spread }
}
