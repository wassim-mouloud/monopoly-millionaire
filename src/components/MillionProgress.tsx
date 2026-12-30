import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import { WINNING_CASH } from '../engine/constants.ts'
import { getActivePlayer } from '../engine/rules.ts'
import type { GameState, Tier } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { MoverIcon } from './MoverIcon.tsx'
import { exactMoney, playerColor, TIER_NAMES } from './theme.ts'

export function Stars({ tier }: { tier: Tier }) {
  return (
    <span role="img" aria-label={`${tier} star, ${TIER_NAMES[tier]}`} className="flex text-gold">
      {Array.from({ length: tier }, (_, n) => (
        <Star key={n} className="size-2.5 fill-current" aria-hidden />
      ))}
    </span>
  )
}

interface Props {
  game: GameState
  fleets: Fleet[]
  viewing: number
  onView: (id: number) => void
}

/** The race to M1,000,000. Picking a player shows their deeds. */
export function MillionProgress({ game, fleets, viewing, onView }: Props) {
  const active = getActivePlayer(game)
  return (
    <ul className="@container flex flex-col gap-0.5">
      {game.players.map((player) => {
        const left = Math.max(0, WINNING_CASH - player.cash)
        const share = Math.min(1, player.cash / WINNING_CASH)
        return (
          <li key={player.id}>
            <button
              type="button"
              aria-pressed={viewing === player.id}
              onClick={() => onView(player.id)}
              className={`grid w-full grid-cols-[34px_1fr_auto] items-center gap-x-2 gap-y-1 @min-[340px]:grid-cols-[34px_minmax(64px,96px)_1fr_auto] rounded-md px-1.5 py-0.5 text-left hover:bg-onyx-raised/70 ${active === player.id ? 'bg-onyx-raised ring-1 ring-gold/60' : ''} ${player.bankrupt ? 'opacity-45' : ''}`}
            >
              <MoverIcon fleet={fleets[player.id] ?? 'SEA'} tier={player.tier} color={playerColor(player.id)} />
              <span className="min-w-0">
                <span className="block truncate text-sm leading-tight font-medium">{player.name}</span>
                {player.inJail ? (
                  <span className="block text-xs leading-tight text-[#ffb4a3]">In Jail</span>
                ) : (
                  <Stars tier={player.tier} />
                )}
              </span>
              <span
                role="progressbar"
                aria-label={`${player.name}'s progress to M1,000,000`}
                aria-valuemin={0}
                aria-valuemax={WINNING_CASH}
                aria-valuenow={Math.min(player.cash, WINNING_CASH)}
                className="h-2.5 overflow-hidden @max-[340px]:order-last @max-[340px]:col-span-3 @max-[340px]:h-2 rounded-full bg-onyx-deep shadow-[inset_0_1px_3px_rgb(0_0_0/0.8)] ring-1 ring-gold/35"
              >
                <motion.span
                  className="brushed-gold block h-full origin-left rounded-full"
                  initial={false}
                  animate={{ width: `${share * 100}%` }}
                  transition={{ type: 'spring', stiffness: 90, damping: 20 }}
                />
              </span>
              <span className="w-[104px] text-right leading-tight">
                <span className="block text-sm font-semibold text-gold-light">
                  {player.bankrupt ? 'Bankrupt' : exactMoney(player.cash)}
                </span>
                {!player.bankrupt && (
                  <span className="block text-xs text-mist">
                    {left === 0 ? 'Millionaire!' : `${exactMoney(left)} to go`}
                  </span>
                )}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
