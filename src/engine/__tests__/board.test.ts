import { describe, expect, it } from 'vitest'
import { BOARD, groupOf, JAIL_POSITION, PROPERTY_INDEXES, propertyAt } from '../board.ts'
import { DECKS, FORTUNE_CARDS } from '../cards.ts'
import { createGame } from '../setup.ts'

describe('board and card data', () => {
  it('has 32 spaces, 22 properties and 8 color groups', () => {
    expect(BOARD).toHaveLength(32)
    expect(PROPERTY_INDEXES).toHaveLength(22)
    const groups = new Set(PROPERTY_INDEXES.map((i) => propertyAt(i).group))
    expect(groups.size).toBe(8)
    expect(JAIL_POSITION).toBe(8)
  })

  it('has sets of two for brown and blue, three for the rest', () => {
    for (const index of PROPERTY_INDEXES) {
      const pair = ['BROWN', 'BLUE'].includes(propertyAt(index).group)
      expect(groupOf(index)).toHaveLength(pair ? 2 : 3)
    }
  })

  it('gives every property rents that rise with each building', () => {
    for (const index of PROPERTY_INDEXES) {
      const { rents } = propertyAt(index)
      expect([...rents].sort((a, b) => a - b)).toEqual(rents)
      expect(new Set(rents).size).toBe(6)
    }
  })

  it('has 14 Chance, 14 Lifestyle and 22 Fortune cards with unique ids', () => {
    expect(DECKS.CHANCE).toHaveLength(14)
    expect(DECKS.LIFESTYLE).toHaveLength(14)
    expect(FORTUNE_CARDS).toHaveLength(22)
    const ids = [...DECKS.CHANCE, ...DECKS.LIFESTYLE, ...FORTUNE_CARDS].map((c) => c.id)
    expect(new Set(ids).size).toBe(50)
  })
})

describe('createGame', () => {
  const players = [
    { name: 'Ann', isAI: false },
    { name: 'Bot', isAI: true },
  ]

  it('deals M372k, tier 1 and one Fortune card per property', () => {
    const state = createGame(players, 7)
    for (const p of state.players) expect(p).toMatchObject({ cash: 372_000, tier: 1, position: 0 })
    const placed = Object.values(state.properties).map((p) => p.fortuneCard)
    expect(new Set(placed).size).toBe(22)
    expect(placed).not.toContain(null)
  })

  it('is reproducible from its seed', () => {
    expect(createGame(players, 7)).toEqual(createGame(players, 7))
    expect(createGame(players, 7)).not.toEqual(createGame(players, 8))
  })

  it('accepts only 2-4 players', () => {
    expect(createGame(players, 1, 500_000).players.every((one) => one.cash === 500_000)).toBe(true)
    for (const cash of [0, 99_000, 1_000_000, 200_500, NaN]) expect(() => createGame(players, 1, cash)).toThrow()
    expect(() => createGame(players.slice(0, 1), 1)).toThrow()
    expect(() => createGame([...players, ...players, ...players], 1)).toThrow()
  })
})
