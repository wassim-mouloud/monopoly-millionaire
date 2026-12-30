import { t, tr } from '../i18n/t.ts'
import { motion } from 'framer-motion'
import { Eye, Gem, Star } from 'lucide-react'
import { PROPERTY_INDEXES, propertyAt } from '../engine/board.ts'
import { HOTEL_LEVEL, WINNING_CASH } from '../engine/constants.ts'
import { getActivePlayer } from '../engine/rules.ts'
import type { ColorGroup, GameState, Player, Tier } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { MoverIcon } from './MoverIcon.tsx'
import { MoneyChange, RollingMoney } from './RollingMoney.tsx'
import { useViewStore } from './scene/viewStore.ts'
import { viewerOf } from './seats.ts'
import { exactMoney, GROUP_COLORS, GROUP_INK, playerColor, TIER_NAMES } from './theme.ts'

export function Stars({ tier }: { tier: Tier }) {
  return (
    <span role="img" aria-label={t('{tier} star, {name}', { tier, name: tr(TIER_NAMES[tier]) })} className="flex text-bone">
      {Array.from({ length: tier }, (_, n) => (
        <Star key={n} className="size-2.5 fill-current" aria-hidden />
      ))}
    </span>
  )
}

/** The color sets in board order, each with its properties. */
const SETS = [...new Set(PROPERTY_INDEXES.map((index) => propertyAt(index).group))].map(
  (group) => [group, PROPERTY_INDEXES.filter((index) => propertyAt(index).group === group)] as const,
)

interface Props {
  game: GameState
  fleets: Fleet[]
  onInspect: (index: number) => void
}

/** Everyone's cash, distance to the million and properties, all at once. */
export function Players({ game, fleets, onInspect }: Props) {
  const active = getActivePlayer(game)
  const me = viewerOf(game)
  return (
    <ul className="flex flex-col gap-2 short:gap-1.5">
      {game.players.map((player) => (
        <li
          key={player.id}
          className={`rounded-lg border-l-[6px] bg-[#141418] p-2 short:py-1 ${active === player.id ? 'animate-active ring-2 ring-bone' : 'ring-1 ring-white/8'} ${player.bankrupt ? 'opacity-45' : ''}`}
          style={{ borderLeftColor: playerColor(player.id) }}
        >
          <Summary player={player} fleet={fleets[player.id] ?? 'CARS'} mine={player.id === me} />
          {!player.bankrupt && <Sets game={game} player={player} onInspect={onInspect} />}
        </li>
      ))}
    </ul>
  )
}

function Summary({ player, fleet, mine }: { player: Player; fleet: Fleet; mine: boolean }) {
  const { spotlight, setSpotlight } = useViewStore()
  const lit = spotlight === player.id
  const left = Math.max(0, WINNING_CASH - player.cash)
  const cards = player.fortuneCards.length
  return (
    <>
      <div className="flex items-center gap-2">
        <MoverIcon fleet={fleet} tier={player.tier} color={playerColor(player.id)} className="w-9 shrink-0 short:w-7" />
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline gap-1.5 leading-tight font-medium">
            <span className="truncate">{player.name}</span>
            {mine && <span className="text-xs text-mist">{t('You')}</span>}
          </p>
          <p className="flex items-center gap-2 text-xs">
            {player.inJail ? <span className="whitespace-nowrap text-[#ffb4a3]">{t('In Kharrouba')}</span> : <Stars tier={player.tier} />}
            {cards > 0 && (
              <span className="flex items-center gap-0.5 text-mist" title={t('{count} Fortune cards', { count: cards })}>
                <Gem className="size-3" aria-hidden />
                {cards}
                <span className="sr-only"> {t('Fortune cards')}</span>
              </span>
            )}
          </p>
        </div>
        <p className="relative text-right text-lg short:text-base leading-tight font-semibold text-ivory">
          {player.bankrupt ? t('Bankrupt') : <RollingMoney value={player.cash} />}
          <MoneyChange value={player.cash} />
        </p>
      </div>
      {!player.bankrupt && (
        <div className="mt-1 flex items-center gap-2">
          <span
            role="progressbar"
            aria-label={t("{name}'s progress to M1,000,000", { name: player.name })}
            aria-valuemin={0}
            aria-valuemax={WINNING_CASH}
            aria-valuenow={Math.min(player.cash, WINNING_CASH)}
            className="h-2 flex-1 overflow-hidden rounded-full bg-onyx-deep"
          >
            <motion.span
              className="satin block h-full rounded-full"
              initial={false}
              animate={{ width: `${Math.min(1, player.cash / WINNING_CASH) * 100}%` }}
              transition={{ type: 'spring', stiffness: 90, damping: 20 }}
            />
          </span>
          <span className="text-xs text-mist">{left === 0 ? t('Millionaire!') : t('{amount} to go', { amount: exactMoney(left) })}</span>
          <button
            type="button"
            aria-pressed={lit}
            aria-label={mine ? t('Show your properties on the board') : t("Show {name}'s properties on the board", { name: player.name })}
            title={t('Show on the board')}
            onClick={() => setSpotlight(lit ? null : player.id)}
            className={`grid -my-1 size-7 shrink-0 place-items-center rounded-md ${lit ? 'satin text-ink' : 'text-mist hover:bg-white/10 hover:text-cream'}`}
          >
            <Eye className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </>
  )
}

/** One block per property, always in the same place, filled in when this player owns it. */
function Sets({ game, player, onInspect }: { game: GameState; player: Player; onInspect: (index: number) => void }) {
  return (
    <div className="mt-2 grid grid-cols-4 gap-1">
      {SETS.map(([group, indexes]) => {
        const complete = indexes.every((index) => game.properties[index]?.owner === player.id)
        return (
          <div
            key={group}
            title={complete ? t('Complete set') : undefined}
            className={`flex gap-0.5 rounded-[5px] p-0.5 ${complete ? 'bg-white/20 ring-2 ring-ivory' : ''}`}
          >
            {indexes.map((index) => (
              <Block key={index} game={game} index={index} group={group} owned={game.properties[index]?.owner === player.id} onInspect={onInspect} />
            ))}
          </div>
        )
      })}
    </div>
  )
}

interface BlockProps {
  game: GameState
  index: number
  group: ColorGroup
  owned: boolean
  onInspect: (index: number) => void
}

function Block({ game, index, group, owned, onInspect }: BlockProps) {
  const hover = useViewStore((view) => view.hover)
  const color = GROUP_COLORS[group]
  if (!owned) {
    return <span aria-hidden className="h-7 flex-1 rounded-[3px] border opacity-50 lg:h-5" style={{ borderColor: color }} />
  }
  const { name } = propertyAt(index)
  const { buildings = 0, mortgaged = false } = game.properties[index] ?? {}
  const built = buildings === HOTEL_LEVEL ? t('Hotel') : buildings > 0 ? t(buildings === 1 ? '{count} house' : '{count} houses', { count: buildings }) : ''
  const label = [name, built, mortgaged && t('mortgaged')].filter(Boolean).join(', ')
  return (
    <button
      type="button"
      title={label}
      aria-label={t('{label}. Show title deed', { label })}
      onClick={() => onInspect(index)}
      onPointerEnter={() => hover(index)}
      onPointerLeave={() => hover(null)}
      className="h-7 flex-1 rounded-[3px] text-xs leading-none font-bold shadow-[inset_0_1px_1px_rgb(255_255_255/0.4)] hover:brightness-125 lg:h-5"
      style={{
        color: GROUP_INK[group],
        backgroundColor: color,
        backgroundImage: mortgaged ? 'repeating-linear-gradient(135deg, rgb(0 0 0 / 0.65) 0 3px, transparent 3px 7px)' : undefined,
      }}
    >
      {buildings === HOTEL_LEVEL ? 'H' : buildings || ''}
    </button>
  )
}
