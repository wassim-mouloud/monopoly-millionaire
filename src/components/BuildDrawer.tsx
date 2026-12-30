import { groupOf, propertyAt } from '../engine/board.ts'
import { HOTEL_LEVEL } from '../engine/constants.ts'
import {
  canBuild, canUnmortgage, getPlayer, getPropertyState, getRent, nextBuildRound, ownedBy, ownsFullSet,
} from '../engine/rules.ts'
import type { GameAction, GameState, PlayerId } from '../engine/types.ts'
import { Button } from './Button.tsx'
import { PropertyRow } from './ManagePanel.tsx'
import { Modal, ModalTitle } from './Modal.tsx'
import { GROUP_COLORS, money } from './theme.ts'

interface Props {
  game: GameState
  me: PlayerId
  dispatch: (action: GameAction) => void
}

export function BuildDrawer({ game, me, dispatch }: Props) {
  const mine = ownedBy(game, me)
  const sets = mine
    .filter((index) => ownsFullSet(game, me, index) && groupOf(index)[0] === index)
    .map((index) => groupOf(index))
  const inSets = new Set(sets.flat())
  const looseMortgages = mine.filter((index) => !inSets.has(index) && getPropertyState(game, index).mortgaged)
  const close = () => dispatch({ type: 'CLOSE_BUILD' })

  return (
    <Modal label="Build manager" placement="right" width="max-w-md" onDismiss={close}>
      <div className="flex min-h-full flex-col">
        <ModalTitle
          note={`You hold ${money(getPlayer(game, me).cash)}. The bank has ${game.houses} houses and ${game.hotels} hotels.`}
        >
          Build
        </ModalTitle>
        <div className="flex-1">
          {sets.map((group) => (
            <ColorSet key={group[0]} game={game} me={me} dispatch={dispatch} group={group} />
          ))}
          {sets.length === 0 && (
            <p>You can build once you own every property of a color. Trading is the quickest way to finish a set.</p>
          )}
          {looseMortgages.length > 0 && (
            <section className="mt-5">
              <h3 className="font-display text-lg text-gold-light">Mortgaged deeds</h3>
              <ul>
                {looseMortgages.map((index) => (
                  <Row key={index} game={game} me={me} dispatch={dispatch} index={index} />
                ))}
              </ul>
            </section>
          )}
        </div>
        <Button variant="primary" className="mt-5 min-h-11 w-full" onClick={close}>
          Done building
        </Button>
      </div>
    </Modal>
  )
}

function ColorSet({ game, me, dispatch, group }: Props & { group: number[] }) {
  const [first = 0] = group
  const { group: color, buildCost } = propertyAt(first)
  const round = nextBuildRound(game, me, first)
  const levels = group.map((index) => getPropertyState(game, index).buildings)
  const complete = Math.min(...levels) === HOTEL_LEVEL
  const hotels = Math.min(...levels) === HOTEL_LEVEL - 1
  const noun = hotels ? 'hotel' : 'house'
  const label =
    round.length === group.length ? `Add a ${noun} to all ${group.length}` : `Even up with ${round.length} more`

  return (
    <section className="mb-5 overflow-hidden rounded-lg bg-onyx-deep/60 ring-1 ring-gold/30">
      <span className="block h-2.5" style={{ backgroundColor: GROUP_COLORS[color] }} />
      <div className="px-3 pb-3">
        <ul>
          {group.map((index) => (
            <Row key={index} game={game} me={me} dispatch={dispatch} index={index} />
          ))}
        </ul>
        {!complete && (
          <Button
            variant="primary"
            className="mt-3 min-h-11 w-full"
            disabled={round.length === 0}
            onClick={() => round.forEach((property) => dispatch({ type: 'BUILD', property }))}
          >
            {round.length === 0 ? 'Not enough to raise the whole set' : `${label}: ${money(round.length * buildCost)}`}
          </Button>
        )}
      </div>
    </section>
  )
}

function Row({ game, me, dispatch, index }: Props & { index: number }) {
  const { buildCost, mortgage, rents } = propertyAt(index)
  const { buildings, mortgaged } = getPropertyState(game, index)
  const next = rents[buildings + 1]
  return (
    <PropertyRow
      game={game}
      index={index}
      note={
        mortgaged
          ? 'Mortgaged'
          : next === undefined
            ? `Rent ${money(getRent(game, index))}`
            : `Rent ${money(getRent(game, index))} → ${money(next)}`
      }
    >
      {mortgaged ? (
        <Button disabled={!canUnmortgage(game, me, index)} onClick={() => dispatch({ type: 'UNMORTGAGE', property: index })}>
          Repay {money(mortgage)}
        </Button>
      ) : buildings === HOTEL_LEVEL ? (
        <span className="px-3 text-sm text-mist">Complete</span>
      ) : (
        <Button disabled={!canBuild(game, me, index)} onClick={() => dispatch({ type: 'BUILD', property: index })}>
          {buildings === HOTEL_LEVEL - 1 ? 'Hotel' : 'House'} {money(buildCost)}
        </Button>
      )}
    </PropertyRow>
  )
}
