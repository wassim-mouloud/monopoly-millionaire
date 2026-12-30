import { useEffect } from 'react'
import type { GameAction, GameState } from '../engine/types.ts'
import { nextStep } from './pacing.ts'

/** Moves the game along whenever it isn't waiting on a person. */
export function useGameLoop(
  game: GameState,
  dispatch: (action: GameAction) => void,
  fast: boolean,
  /** True while the board is being set out, or when a server runs the game. */
  waiting: boolean,
): void {
  useEffect(() => {
    const next = waiting ? null : nextStep(game, fast)
    if (!next) return
    const timer = setTimeout(() => dispatch(next.action()), next.delay)
    return () => clearTimeout(timer)
  }, [game, dispatch, fast, waiting])
}
