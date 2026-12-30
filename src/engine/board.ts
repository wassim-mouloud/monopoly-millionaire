import type { ColorGroup, DeckName, PropertySpace, Space } from './types.ts'

/*
 * An original board: 32 spaces and 22 Algerian cities in eight color groups. Prices and rents are our own,
 * scaled from the cheapest city to the dearest; change them freely.
 */

const K = 1_000

function property(
  group: ColorGroup,
  buildCost: number,
  name: string,
  price: number,
  mortgage: number,
  rents: PropertySpace['rents'],
): PropertySpace {
  return {
    kind: 'PROPERTY',
    name,
    group,
    price: price * K,
    mortgage: mortgage * K,
    buildCost: buildCost * K,
    rents: rents.map((rent) => rent * K) as unknown as PropertySpace['rents'],
  }
}

const card = (deck: DeckName): Space => ({
  kind: 'CARD',
  name: deck === 'CHANCE' ? 'Chance' : 'Millionaire Lifestyle',
  deck,
})

export const BOARD: readonly Space[] = [
  { kind: 'GO', name: 'GO' },
  property('BROWN', 10, 'Tamanrasset', 5, 2, [2, 10, 25, 45, 60, 90]),
  card('LIFESTYLE'),
  property('BROWN', 10, 'Timimoun', 15, 6, [5, 20, 40, 70, 95, 130]),
  property('LIGHT_BLUE', 20, 'Skikda', 25, 10, [8, 25, 55, 90, 120, 160]),
  card('CHANCE'),
  property('LIGHT_BLUE', 20, 'Mostaganem', 30, 12, [9, 30, 60, 100, 130, 175]),
  property('LIGHT_BLUE', 20, 'Jijel', 35, 14, [10, 35, 70, 110, 145, 190]),
  { kind: 'JAIL', name: 'Kharrouba / Just Visiting' },
  property('PINK', 30, 'Médéa', 45, 18, [13, 45, 85, 130, 170, 220]),
  property('PINK', 30, 'Tlemcen', 50, 20, [15, 50, 90, 140, 180, 235]),
  property('PINK', 30, 'Blida', 55, 22, [17, 55, 95, 150, 190, 250]),
  property('ORANGE', 30, 'Biskra', 65, 26, [20, 65, 110, 170, 215, 280]),
  card('LIFESTYLE'),
  property('ORANGE', 30, 'El Oued', 70, 28, [22, 70, 115, 180, 225, 295]),
  property('ORANGE', 30, 'Ghardaïa', 75, 30, [24, 75, 125, 190, 240, 310]),
  { kind: 'FREE_PARKING', name: 'Free Parking' },
  property('RED', 40, 'Batna', 85, 34, [28, 85, 140, 215, 265, 340]),
  card('CHANCE'),
  property('RED', 40, 'Sétif', 90, 36, [30, 90, 145, 225, 275, 355]),
  property('RED', 40, 'Tipaza', 95, 38, [32, 95, 155, 235, 290, 370]),
  property('YELLOW', 40, 'Tiaret', 105, 42, [36, 105, 170, 260, 310, 400]),
  property('YELLOW', 40, 'Sidi Bel Abbès', 110, 44, [38, 110, 175, 270, 320, 415]),
  property('YELLOW', 40, 'Annaba', 115, 46, [40, 115, 185, 280, 335, 430]),
  { kind: 'GO_TO_JAIL', name: 'Go To Kharrouba' },
  property('GREEN', 50, 'Béjaïa', 125, 50, [46, 125, 200, 300, 355, 450]),
  property('GREEN', 50, 'Tizi-Ouzou', 130, 52, [48, 130, 205, 310, 365, 465]),
  card('LIFESTYLE'),
  property('GREEN', 50, 'Constantine', 140, 55, [52, 135, 215, 325, 380, 480]),
  card('CHANCE'),
  property('BLUE', 60, 'Oran', 155, 60, [58, 145, 230, 345, 405, 510]),
  property('BLUE', 60, 'Alger', 170, 65, [65, 160, 250, 370, 430, 550]),
]

export const JAIL_POSITION = BOARD.findIndex((space) => space.kind === 'JAIL')

export const PROPERTY_INDEXES: readonly number[] = BOARD.flatMap((space, index) =>
  space.kind === 'PROPERTY' ? [index] : [],
)

export function isProperty(index: number): boolean {
  return BOARD[index]?.kind === 'PROPERTY'
}

export function propertyAt(index: number): PropertySpace {
  const space = BOARD[index]
  if (space?.kind !== 'PROPERTY') throw new Error(`Space ${index} is not a property`)
  return space
}

/** Board indexes of every property sharing a color with this one, itself included. */
export function groupOf(index: number): number[] {
  const { group } = propertyAt(index)
  return PROPERTY_INDEXES.filter((other) => propertyAt(other).group === group)
}
