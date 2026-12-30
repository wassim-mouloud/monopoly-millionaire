import { describe, expect, it } from 'vitest'
import { getNetWorth, nextBuildRound } from '../rules.ts'
import { BARGAIN_ROW, FORTUNE_VALLEY, give, MOTOR_DRIVE, newGame, player, property, run } from './helpers.ts'

describe('nextBuildRound', () => {
  const withSet = () => {
    const state = newGame()
    give(state, 0, MOTOR_DRIVE, BARGAIN_ROW)
    return state
  }

  it('covers the whole set, then only the properties lagging behind', () => {
    const state = withSet()
    expect(nextBuildRound(state, 0, MOTOR_DRIVE)).toEqual([MOTOR_DRIVE, BARGAIN_ROW])
    property(state, MOTOR_DRIVE).buildings = 1
    expect(nextBuildRound(state, 0, MOTOR_DRIVE)).toEqual([BARGAIN_ROW])
  })

  it('returns steps the reducer accepts all the way up to hotels', () => {
    let state = run(withSet(), { type: 'OPEN_BUILD' })
    for (let level = 1; level <= 5; level++) {
      const round = nextBuildRound(state, 0, MOTOR_DRIVE)
      state = run(state, ...round.map((index) => ({ type: 'BUILD', property: index }) as const))
      expect(property(state, BARGAIN_ROW).buildings).toBe(level)
    }
    expect(nextBuildRound(state, 0, MOTOR_DRIVE)).toEqual([])
  })

  it('is empty without the full set, the cash or the supply for every property', () => {
    expect(nextBuildRound(newGame(), 0, MOTOR_DRIVE)).toEqual([])
    const poor = withSet()
    player(poor, 0).cash = 19_000
    expect(nextBuildRound(poor, 0, MOTOR_DRIVE)).toEqual([])
    const short = withSet()
    short.houses = 1
    expect(nextBuildRound(short, 0, MOTOR_DRIVE)).toEqual([])
  })
})

describe('getNetWorth', () => {
  it('adds cash, deeds less mortgages, and buildings at cost', () => {
    const state = newGame()
    give(state, 0, MOTOR_DRIVE, BARGAIN_ROW, FORTUNE_VALLEY)
    property(state, MOTOR_DRIVE).buildings = 5
    property(state, FORTUNE_VALLEY).mortgaged = true
    expect(getNetWorth(state, 0)).toEqual({
      cash: 372_000,
      properties: 5_000 + 15_000 + 170_000 - 65_000,
      buildings: 50_000,
      total: 547_000,
    })
  })
})
