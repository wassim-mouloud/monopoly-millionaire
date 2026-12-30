import { propertyAt } from '../engine/board.ts'
import { getRent, ownsFullSet } from '../engine/rules.ts'
import type { GameState } from '../engine/types.ts'
import { Buildings } from './Buildings.tsx'
import { picture, slotFor } from './pictures.ts'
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
    ['Rent', space.rents[0]],
    ['Full set', space.rents[0] * 2],
    ['1 house', space.rents[1]],
    ['2 houses', space.rents[2]],
    ['3 houses', space.rents[3]],
    ['4 houses', space.rents[4]],
    ['Hotel', space.rents[5]],
  ] as const
  const buildings = property?.buildings ?? 0
  const activeRow = !owner || property?.mortgaged ? -1 : buildings > 0 ? buildings + 1 : fullSet ? 1 : 0

  const status = (
    <p className="mt-1 truncate border-t border-gold-dark/40 px-1.5 pt-1 text-center text-xs">
      {owner ? (
        <>
          <span
            className="mr-1 inline-block size-2.5 rounded-full border border-ink/50 align-[-1px]"
            style={{ backgroundColor: playerColor(owner.id) }}
          />
          {owner.name}
          {property?.mortgaged && ' (mortgaged)'}
        </>
      ) : (
        <strong className="font-semibold">Price {money(space.price)}</strong>
      )}
    </p>
  )
  const photo = picture(slotFor.deed(space.name))
  if (photo) {
    return (
      <article className={`${PAPER} w-full p-1.5`} aria-label={`${space.name} title deed`}>
        <img src={photo} alt="" className={`w-full rounded-sm object-contain ${compact ? 'max-h-64 short:max-h-40' : ''}`} />
        <p className="mt-1 flex justify-between px-1.5 text-xs font-semibold">
          <span>{space.name}</span>
          {owner && <span>Rent {money(getRent(game, index))}</span>}
        </p>
        {status}
      </article>
    )
  }

  return (
    <article className={`${PAPER} w-full p-1.5`} aria-label={`${space.name} title deed`}>
      <header
        className="rounded-sm px-1 py-1.5 text-center"
        style={{ backgroundColor: GROUP_COLORS[space.group], color: GROUP_INK[space.group] }}
      >
        <h3 className="font-display text-[15px] leading-tight font-semibold">{space.name}</h3>
      </header>
      <dl className="mt-1 text-xs leading-[1.45]">
        {rows.map(([label, rent], row) => (
          <div
            key={label}
            className={`flex justify-between rounded-sm px-1.5 ${row === activeRow ? 'bg-gold/35 font-semibold' : ''}`}
          >
            <dt>{label}</dt>
            <dd>{money(rent)}</dd>
          </div>
        ))}
        <div className={`mt-1 flex justify-between border-t border-gold-dark/40 px-1.5 pt-1 ${compact ? 'short:hidden' : ''}`}>
          <dt>Building</dt>
          <dd>{money(space.buildCost)}</dd>
        </div>
        <div className={`flex justify-between px-1.5 ${compact ? 'short:hidden' : ''}`}>
          <dt>Mortgage</dt>
          <dd>{money(space.mortgage)}</dd>
        </div>
      </dl>
      {status}
    </article>
  )
}

/** A small deed for hands and lists. */
export function MiniDeed({ game, index, onInspect }: Props & { onInspect: (index: number) => void }) {
  const space = propertyAt(index)
  const property = game.properties[index]
  return (
    <button
      type="button"
      onClick={() => onInspect(index)}
      className={`${PAPER} overflow-hidden text-left transition-transform hover:-translate-y-0.5 ${property?.mortgaged ? 'opacity-55' : ''}`}
    >
      <span
        className="flex h-4 items-center justify-center"
        style={{ backgroundColor: GROUP_COLORS[space.group] }}
      >
        <Buildings count={property?.buildings ?? 0} className="h-3.5" />
      </span>
      <span className="block px-1.5 py-1 text-xs leading-tight">
        <span className="block truncate font-medium">{space.name}</span>
        <span className="text-ink/70">{property?.mortgaged ? 'Mortgaged' : money(space.price)}</span>
      </span>
    </button>
  )
}
