import { expect } from 'vitest'
import { gameReducer } from '../gameReducer.ts'
import { nextDice } from '../rng.ts'
import { createGame } from '../setup.ts'
import type { GameAction, GameState, Player, PlayerId, PropertyState } from '../types.ts'

/** Board indexes used across the tests. */
export const MOTOR_DRIVE = 1
export const LIFESTYLE_SPACE = 2
export const BARGAIN_ROW = 3
export const HARBOR_WALK = 4
export const JAIL = 8
export const FREE_PARKING = 16
export const PLATINUM_POINT = 30
export const FORTUNE_VALLEY = 31

/** A game where player 0 is up and no Fortune cards are on the board. */
export function newGame(playerCount = 2): GameState {
  const names = ['Ann', 'Bob', 'Cat', 'Dan'].slice(0, playerCount)
  const state = createGame(names.map((name) => ({ name, isAI: false })), 1)
  state.currentPlayer = 0
  for (const property of Object.values(state.properties)) property.fortuneCard = null
  return state
}

export function player(state: GameState, id: PlayerId): Player {
  const found = state.players[id]
  if (!found) throw new Error(`No player ${id}`)
  return found
}

export function property(state: GameState, index: number): PropertyState {
  const found = state.properties[index]
  if (!found) throw new Error(`No property ${index}`)
  return found
}

export function give(state: GameState, owner: PlayerId, ...indexes: number[]): void {
  for (const index of indexes) property(state, index).owner = owner
}

/** Applies actions, failing if any of them is rejected. */
export function run(state: GameState, ...actions: GameAction[]): GameState {
  return actions.reduce((current, action) => {
    const next = gameReducer(current, action)
    expect(next, `${action.type} rejected in ${current.phase}`).not.toBe(current)
    return next
  }, state)
}

export function expectRejected(state: GameState, action: GameAction): void {
  expect(gameReducer(state, action)).toBe(state)
}

/** Sets a seed that makes the next throw come up as asked. */
export function rigDice(state: GameState, a: number, b: number): void {
  for (let seed = 0; seed < 10_000; seed++) {
    const [x, y] = nextDice({ rng: seed })
    if (x === a && y === b) {
      state.rng = seed
      return
    }
  }
  throw new Error(`No seed found for ${a} + ${b}`)
}

/** Rolls the given dice and completes the move. */
export function rollTo(state: GameState, a: number, b: number): GameState {
  const rigged = structuredClone(state)
  rigDice(rigged, a, b)
  return run(rigged, { type: 'ROLL_DICE' }, { type: 'ADVANCE' }, { type: 'ADVANCE' })
}

/** Puts player 0 three spaces short of `target` and rolls 1 + 2. */
export function landOn(state: GameState, target: number): GameState {
  const placed = structuredClone(state)
  player(placed, placed.currentPlayer).position = (target + 29) % 32
  return rollTo(placed, 1, 2)
}
