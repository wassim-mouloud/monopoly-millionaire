import { BOARD, PROPERTY_INDEXES } from '../engine/board.ts'
import { DECKS, FORTUNE_CARDS } from '../engine/cards.ts'
import { BILL_DENOMINATIONS } from '../engine/constants.ts'
import type { DeckName, Space } from '../engine/types.ts'
import { MOVER_NAMES } from './theme.ts'

/* Photos dropped into src/art replace the drawn artwork. See src/art/README.md. */
const files = import.meta.glob<string>('../art/*.{jpg,jpeg,png,webp,svg}', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const slug = (name: string) =>
  name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const bySlot = new Map(
  Object.entries(files).map(([path, url]) => [slug(path.replace(/^.*\/|\.[^.]+$/g, '')), url]),
)

/** The file name, without its extension, that fills each place on the table. */
export const slotFor = {
  property: (name: string) => slug(name),
  deed: (name: string) => `deed-${slug(name)}`,
  space: (space: Exclude<Space, { kind: 'PROPERTY' }>) =>
    space.kind === 'CARD' ? `${space.deck.toLowerCase()}-space` : slug(space.kind),
  cardFront: (title: string) => `card-${slug(title)}`,
  cardBack: (deck: DeckName | 'FORTUNE') => `${deck.toLowerCase()}-back`,
  /** A club's badge, printed at the top of its football cards. */
  badge: (side: 'BARCA' | 'MADRID') => `badge-${side.toLowerCase()}`,
  mover: (name: string) => slug(name),
  bill: (value: number) => `bill-${value / 1_000}k`,
}

export function picture(slot: string): string | undefined {
  return bySlot.get(slot)
}

/** Every slot there is, for the guide and its test. */
export function allSlots(): string[] {
  const names = PROPERTY_INDEXES.map((index) => BOARD[index]?.name ?? '')
  const spaces = BOARD.flatMap((space) => (space.kind === 'PROPERTY' ? [] : [slotFor.space(space)]))
  const titles = [...DECKS.CHANCE, ...DECKS.LIFESTYLE, ...FORTUNE_CARDS].map((card) => card.title)
  const movers = Object.values(MOVER_NAMES).flatMap((line) => Object.values(line))
  return [
    ...names.map(slotFor.property),
    ...names.map(slotFor.deed),
    ...new Set(spaces),
    ...new Set(titles.map(slotFor.cardFront)),
    ...(['CHANCE', 'LIFESTYLE', 'FORTUNE'] as const).map(slotFor.cardBack),
    'card-back',
    ...(['BARCA', 'MADRID'] as const).map(slotFor.badge),
    ...movers.map(slotFor.mover),
    ...BILL_DENOMINATIONS.map(slotFor.bill),
    'board-center',
    'table',
  ]
}
