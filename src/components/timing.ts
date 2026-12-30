import type { GameState } from '../engine/types.ts'
import { pathBetween } from './geometry.ts'

/* All durations are milliseconds. */

export const DICE_MS = 1_300
const STEP_MS = 220
const LONGEST_MOVE_MS = 3_200
const FAST = 0.4

export function pace(ms: number, fast: boolean): number {
  return fast ? ms * FAST : ms
}

export function moveDuration(from: number, to: number, fast: boolean): number {
  return pace(Math.min((pathBetween(from, to).length - 1) * STEP_MS, LONGEST_MOVE_MS), fast)
}

/** How long an AI "thinks", so a person can follow what it's doing. */
export function thinkingTime(game: GameState, fast: boolean): number {
  switch (game.phase) {
    case 'AUCTION':
      return pace(650, fast)
    case 'BUILD':
      return pace(400, fast)
    case 'FORTUNE_RESOLUTION':
    case 'TRADE':
      return pace(1_500, fast)
    case 'SPACE_ACTION':
      return pace(game.spaceAction?.kind === 'CARD' ? 2_400 : 1_300, fast)
    default:
      return pace(800, fast)
  }
}
