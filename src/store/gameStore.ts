import type { Fleet } from '../fleets.ts'
import { create } from 'zustand'
import { getCard } from '../engine/cards.ts'
import { gameReducer } from '../engine/gameReducer.ts'
import { createGame } from '../engine/setup.ts'
import type { PlayerConfig } from '../engine/setup.ts'
import type { Dice, GameAction, GameState } from '../engine/types.ts'
import { noticeFor } from './notices.ts'

export type { Fleet }

export interface Notice {
  id: number
  text: string
}

const MUTED_KEY = 'monopoly-millionaire:muted'

interface GameStore {
  game: GameState | null
  /** Which mover line each player uses, by player id. */
  fleets: Fleet[]
  /** What the dice on the table show, and how often they've been thrown. */
  dice: Dice
  throws: number
  fast: boolean
  muted: boolean
  notice: Notice | null
  start: (players: PlayerConfig[], fleets: Fleet[], startingCash: number, jailRent: boolean) => void
  dispatch: (action: GameAction) => void
  /** Shows a game run elsewhere; `action` is what led to it, if this follows the last one. */
  receive: (game: GameState, action: GameAction | null, fleets: Fleet[], fast: boolean) => void
  quit: () => void
  toggleSpeed: () => void
  toggleMuted: () => void
  dismissNotice: () => void
}

export const useGameStore = create<GameStore>()((set) => ({
  game: null,
  fleets: [],
  dice: [6, 6],
  throws: 0,
  fast: false,
  muted: readMuted(),
  notice: null,

  start: (players, fleets, startingCash, jailRent) =>
    set({ game: createGame(players, Math.floor(Math.random() * 2 ** 32), startingCash, jailRent), fleets, notice: null }),

  dispatch: (action) =>
    set((store) => {
      if (!store.game) return store
      const game = gameReducer(store.game, action)
      return game === store.game ? store : follow(store, store.game, action, game)
    }),

  receive: (game, action, fleets, fast) =>
    set((store) => ({
      fleets,
      fast,
      ...(store.game && action ? follow(store, store.game, action, game) : { game, notice: null }),
    })),

  quit: () => set({ game: null }),
  toggleSpeed: () => set((store) => ({ fast: !store.fast })),
  toggleMuted: () =>
    set((store) => {
      saveMuted(!store.muted)
      return { muted: !store.muted }
    }),
  dismissNotice: () => set({ notice: null }),
}))

/** Everything on the table that changes along with the game itself. */
function follow(store: GameStore, before: GameState, action: GameAction, game: GameState): Partial<GameStore> {
  const thrown = diceThrownBy(action, before, game)
  const text = noticeFor(before, action, game)
  return {
    game,
    ...(thrown && { dice: thrown, throws: store.throws + 1 }),
    ...(text !== null && { notice: { id: (store.notice?.id ?? 0) + 1, text } }),
  }
}

function diceThrownBy(action: GameAction, before: GameState, after: GameState): Dice | null {
  if (action.type === 'ROLL_DICE') return after.dice
  if (action.type === 'RESOLVE_CARD' && before.spaceAction?.kind === 'CARD') {
    const { effect } = getCard(before.spaceAction.cardId)
    if (effect.type === 'ROLL_TO_COLLECT') return after.cardRoll
  }
  return null
}

/** Storage can be missing or blocked; the setting then lasts for the visit only. */
function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === 'true'
  } catch {
    return false
  }
}

function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTED_KEY, String(muted))
  } catch {
    // Nothing to do.
  }
}
