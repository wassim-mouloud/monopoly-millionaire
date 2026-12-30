import { chooseAiAction, isAiTurn } from '../engine/aiPlayer.ts'
import type { GameAction, GameState } from '../engine/types.ts'
import { DICE_MS, moveDuration, pace, thinkingTime } from './timing.ts'

export interface Step {
  delay: number
  action: () => GameAction
}

/** What happens next without anyone touching the table, or null while a person decides. */
export function nextStep(game: GameState, fast: boolean): Step | null {
  if (game.phase === 'ROLLING') {
    return { delay: pace(DICE_MS + 350, fast), action: () => ({ type: 'ADVANCE' }) }
  }
  if (game.phase === 'MOVING' && game.movement) {
    const { from, to } = game.movement
    return { delay: moveDuration(from, to, fast) + 200, action: () => ({ type: 'ADVANCE' }) }
  }
  if (isAiTurn(game)) {
    return { delay: thinkingTime(game, fast), action: () => chooseAiAction(game) }
  }
  return null
}
