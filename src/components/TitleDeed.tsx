import { t } from '../i18n/t.ts'
import { propertyAt } from '../engine/board.ts'
import { getRent, ownsFullSet } from '../engine/rules.ts'
import type { GameState } from '../engine/types.ts'
import { picture, slotFor } from './pictures.ts'
import { PropertyArt } from './PropertyArt.tsx'
import { GROUP_COLORS, GROUP_INK, money, playerColor } from './theme.ts'

const PAPER = 'card-stock rounded-md text-ink'

interface Props {
  game: GameState
  index: number
}

/** The full card, with the rent that applies right now picked out. `compact` trims it on short screens. */
export function TitleDeed({ game, index, compact = false }: Props & { compact?: boolean }) {
  const space = propertyAt(index)
  const property = game.properties[index]
  const owner = property?.owner != null ? game.players[property.owner] : undefined
  const fullSet = owner !== undefined && ownsFullSet(game, owner.id, index)
  const rows = [
    [t('Rent'), space.rents[0]],
    [t('Full set'), space.rents[0] * 2],
    [t('{count} house', { count: 1 }), space.rents[1]],
    [t('{count} houses', { count: 2 }), space.rents[2]],
    [t('{count} houses', { count: 3 }), space.rents[3]],
    [t('{count} houses', { count: 4 }), space.rents[4]],
    [t('Hotel'), space.rents[5]],
  ] as const
  const buildings = property?.buildings ?? 0
  const activeRow = !owner || property?.mortgaged ? -1 : buildings > 0 ? buildings + 1 : fullSet ? 1 : 0

  const status = (
    <p className="mt-1 truncate border-t border-stone/40 px-1.5 pt-1 text-center text-xs">
      {owner ? (
        <>
          <span
            className="mr-1 inline-block size-2.5 rounded-full border border-ink/50 align-[-1px]"
            style={{ backgroundColor: playerColor(owner.id) }}
          />
          {owner.name}
          {property?.mortgaged && ` (${t('mortgaged')})`}
        </>
      ) : (
        <strong className="font-semibold">{t('Price {amount}', { amount: money(space.price) })}</strong>
      )}
    </p>
  )
  const photo = picture(slotFor.deed(space.name))
  if (photo) {
    return (
      <article className={`${PAPER} w-full p-1.5`} aria-label={t('{city} title deed', { city: space.name })}>
        <img src={photo} alt="" className={`w-full rounded-sm object-contain ${compact ? 'max-h-64 short:max-h-40' : ''}`} />
        <p className="mt-1 flex justify-between px-1.5 text-xs font-semibold">
          <span>{space.name}</span>
          {owner && <span>{t('Rent {amount}', { amount: money(getRent(game, index)) })}</span>}
        </p>
        {status}
      </article>
    )
  }

  return (
    <article className={`${PAPER} w-full p-1.5`} aria-label={t('{city} title deed', { city: space.name })}>
      <header
        className="rounded-sm px-1 py-1.5 text-center"
        style={{ backgroundColor: GROUP_COLORS[space.group], color: GROUP_INK[space.group] }}
      >
        <h3 className="font-display text-[15px] leading-tight font-semibold">{space.name}</h3>
      </header>
      {compact && <PropertyArt index={index} className="mt-1 block h-18 w-full rounded-sm short:h-12" />}
      <dl className="mt-1 text-xs leading-[1.45]">
        {rows.map(([label, rent], row) => (
          <div
            key={label}
            className={`flex justify-between rounded-sm px-1.5 ${row === activeRow ? 'bg-bone/35 font-semibold' : ''}`}
          >
            <dt>{label}</dt>
            <dd>{money(rent)}</dd>
          </div>
        ))}
        <div className={`mt-1 flex justify-between border-t border-stone/40 px-1.5 pt-1 ${compact ? 'short:hidden' : ''}`}>
          <dt>{t('Building')}</dt>
          <dd>{money(space.buildCost)}</dd>
        </div>
        <div className={`flex justify-between px-1.5 ${compact ? 'hidden' : ''}`}>
          <dt>{t('Mortgage')}</dt>
          <dd>{money(space.mortgage)}</dd>
        </div>
      </dl>
      {status}
    </article>
  )
}
