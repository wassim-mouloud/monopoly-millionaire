import { describe, expect, it } from 'vitest'
import { groupOf, PROPERTY_INDEXES, propertyAt } from '../../engine/board.ts'
import { createGame } from '../../engine/setup.ts'
import type { GameState } from '../../engine/types.ts'
import { buildStatus, colorProgress, sideValue, tradeStatus, tradeTargets } from '../holdings.ts'

const [first = 0] = PROPERTY_INDEXES
const pair = [...groupOf(first)]
const [a = 0, b = 0] = pair

function owning(owners: Record<number, number>): GameState {
  const game = createGame([{ name: 'Ann', isAI: false }, { name: 'Bot', isAI: true }], 1)
  const properties = { ...game.properties }
  for (const [index, owner] of Object.entries(owners)) {
    const state = properties[Number(index)]
    if (state) properties[Number(index)] = { ...state, owner }
  }
  return { ...game, properties }
}

describe('holdings', () => {
  it('starts with nothing to build or trade', () => {
    const game = owning({})
    expect(colorProgress(game, 0)).toEqual([])
    expect(buildStatus(game, 0).ready).toBe(false)
    expect(tradeStatus(game, 0).ready).toBe(false)
  })

  it('points at the rival city that completes a color', () => {
    const other = PROPERTY_INDEXES.at(-1) ?? 0
    const game = owning({ [a]: 0, [b]: 1, [other]: 1 })
    expect(colorProgress(game, 0)[0]?.missing).toEqual(pair.filter((index) => index !== a))
    expect(tradeTargets(game, 0)[0]).toEqual({ index: b, completes: pair.length === 2 })
  })

  it('is ready to build on a full color', () => {
    const game = owning(Object.fromEntries(pair.map((index) => [index, 0])))
    expect(buildStatus(game, 0).ready).toBe(true)
  })

  it('values a side as cash plus list price', () => {
    expect(sideValue(owning({}), { cash: 5_000, properties: [a], jailCards: 0 })).toBe(5_000 + propertyAt(a).price)
  })
})
