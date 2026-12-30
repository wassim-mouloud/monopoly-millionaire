import { t } from '../i18n/t.ts'
import type { ReactNode } from 'react'
import { groupOf, propertyAt } from '../engine/board.ts'
import { HOTEL_LEVEL } from '../engine/constants.ts'
import {
  canBuild, canUnmortgage, getPlayer, getPropertyState, getRent, nextBuildRound, ownedBy, ownsFullSet,
} from '../engine/rules.ts'
import type { GameAction, GameState, PlayerId } from '../engine/types.ts'
import { Buildings } from './Buildings.tsx'
import { Button } from './Button.tsx'
import { colorProgress } from './holdings.ts'
import { Modal, ModalTitle } from './Modal.tsx'
import { PropertyArt } from './PropertyArt.tsx'
import { GROUP_COLORS, money, playerColor } from './theme.ts'

interface Props {
  game: GameState
  me: PlayerId
  dispatch: (action: GameAction) => void
}

export function BuildDrawer({ game, me, dispatch, onTrade }: Props & { onTrade: () => void }) {
  const mine = ownedBy(game, me)
  const sets = mine
    .filter((index) => ownsFullSet(game, me, index) && groupOf(index)[0] === index)
    .map((index) => groupOf(index))
  const inSets = new Set(sets.flat())
  const looseMortgages = mine.filter((index) => !inSets.has(index) && getPropertyState(game, index).mortgaged)
  const started = colorProgress(game, me).filter(({ missing }) => missing.length > 0).slice(0, 3)
  const close = () => dispatch({ type: 'CLOSE_BUILD' })

  return (
    <Modal label={t('Build')} placement="right" width="max-w-md" onDismiss={close}>
      <div className="flex min-h-full flex-col">
        <ModalTitle>{t('Build')}</ModalTitle>
        <dl className="mb-5 grid grid-cols-3 divide-x divide-bone/20 rounded-lg bg-onyx-deep/60 py-3 text-center ring-1 ring-bone/30">
          <Stat label={t('Your cash')}>{money(getPlayer(game, me).cash)}</Stat>
          <Stat label={t('Houses left')}>
            <Buildings count={1} className="h-4" />
            {game.houses}
          </Stat>
          <Stat label={t('Hotels left')}>
            <Buildings count={HOTEL_LEVEL} className="h-4" />
            {game.hotels}
          </Stat>
        </dl>
        <div className="flex-1">
          {sets.map((group) => (
            <ColorSet key={group[0]} game={game} me={me} dispatch={dispatch} group={group} />
          ))}
          {started.length > 0 && (
            <section>
              <h3 className="font-display text-xl text-ivory">{sets.length > 0 ? t('Next colors') : t('Your closest colors')}</h3>
              <p className="mb-3 text-sm text-mist">{t('Own every city of a color to build there.')}</p>
              {started.map(({ group, missing }) => (
                <Progress key={group[0]} game={game} me={me} group={group} missing={missing} />
              ))}
            </section>
          )}
          {sets.length === 0 && started.length === 0 && (
            <p className="text-mist">{t('Buy your first city, then collect the rest of its color to build there.')}</p>
          )}
          {sets.length === 0 && (
            <Button className="min-h-11 w-full" onClick={onTrade}>
              {t('Trade for a missing city')}
            </Button>
          )}
          {looseMortgages.length > 0 && (
            <section className="mt-5">
              <h3 className="font-display text-lg text-ivory">{t('Mortgaged deeds')}</h3>
              <ul>
                {looseMortgages.map((index) => (
                  <Row key={index} game={game} me={me} dispatch={dispatch} index={index} />
                ))}
              </ul>
            </section>
          )}
        </div>
        <Button variant="primary" className="mt-5 min-h-11 w-full" onClick={close}>
          {t('Done building')}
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
  const label =
    round.length < group.length
      ? t('Even up with {count} more', { count: round.length })
      : t(hotels ? 'Add a hotel to all {count}' : 'Add a house to all {count}', { count: group.length })

  return (
    <section className="mb-5 overflow-hidden rounded-lg bg-onyx-deep/60 ring-1 ring-bone/30">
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
            {round.length === 0 ? t('Not enough to raise the whole set') : `${label}: ${money(round.length * buildCost)}`}
          </Button>
        )}
      </div>
    </section>
  )
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-mist">{label}</dt>
      <dd className="flex items-center justify-center gap-1.5 font-display text-xl text-ivory">{children}</dd>
    </div>
  )
}

/** A color you've started: your cities lit, the missing ones dimmed with who holds them. */
function Progress({ game, me, group, missing }: Omit<Props, 'dispatch'> & { group: number[]; missing: number[] }) {
  return (
    <ul
      className="mb-3 grid gap-2 rounded-lg bg-onyx-deep/60 p-2.5 ring-1 ring-bone/25"
      style={{ gridTemplateColumns: `repeat(${group.length}, minmax(0, 1fr))` }}
    >
      {group.map((index) => {
        const { group: color, name } = propertyAt(index)
        const { owner } = getPropertyState(game, index)
        const lacking = missing.includes(index)
        return (
          <li key={index} className="min-w-0 text-center">
            <span className={`block overflow-hidden rounded-md ring-1 ${lacking ? 'opacity-40 ring-bone/40 grayscale-[.6]' : 'ring-ivory/70'}`}>
              <span className="block h-2" style={{ backgroundColor: GROUP_COLORS[color] }} />
              <PropertyArt index={index} className="block h-14 w-full" />
            </span>
            <span className="mt-1.5 block truncate text-sm text-ivory">{name}</span>
            <span
              className="block truncate text-xs text-mist"
              style={owner === null || owner === me ? undefined : { color: playerColor(owner) }}
            >
              {owner === null ? t('Not sold yet') : owner === me ? t('Yours') : getPlayer(game, owner).name}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function Row({ game, me, dispatch, index }: Props & { index: number }) {
  const { buildCost, mortgage, name, rents } = propertyAt(index)
  const { buildings, mortgaged } = getPropertyState(game, index)
  const next = rents[buildings + 1]
  return (
    <li className="flex items-center gap-3 border-b border-bone/15 py-2.5 last:border-0">
      <span className={`relative block h-14 w-18 shrink-0 overflow-hidden rounded-md ring-1 ring-bone/40 ${mortgaged ? 'grayscale' : ''}`}>
        <PropertyArt index={index} className="block h-full w-full" />
        {buildings > 0 && (
          <span className="absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-onyx-deep/90 to-transparent pt-3 pb-0.5">
            <Buildings count={buildings} className="h-3.5" />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate font-medium text-ivory">{name}</span>
        <span className="text-xs text-mist">
          {mortgaged ? t('Mortgaged, no rent') : t('Rent {amount}', { amount: money(getRent(game, index)) })}
          {!mortgaged && next !== undefined && <span className="text-ivory"> → {money(next)}</span>}
        </span>
      </span>
      {mortgaged ? (
        <Button disabled={!canUnmortgage(game, me, index)} onClick={() => dispatch({ type: 'UNMORTGAGE', property: index })}>
          {t('Repay {amount}', { amount: money(mortgage) })}
        </Button>
      ) : buildings === HOTEL_LEVEL ? (
        <span className="px-3 text-sm text-mist">{t('Complete')}</span>
      ) : (
        <Button disabled={!canBuild(game, me, index)} onClick={() => dispatch({ type: 'BUILD', property: index })}>
          {t(buildings === HOTEL_LEVEL - 1 ? 'Hotel {amount}' : 'House {amount}', { amount: money(buildCost) })}
        </Button>
      )}
    </li>
  )
}
