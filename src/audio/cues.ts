import type { GameState } from '../engine/types.ts'

export type Cue = 'DICE' | 'CASH' | 'FLIP' | 'FANFARE' | 'FLOP'

interface Moment {
  game: GameState | null
  throws: number
}

/** Which sounds a change on the table should make. Only the person's own money chimes. */
export function cuesBetween(before: Moment, after: Moment): Cue[] {
  const [was, now] = [before.game, after.game]
  if (!was || !now || was === now) return []
  if (now.phase === 'GAME_OVER') return was.phase === 'GAME_OVER' ? [] : ['FANFARE']

  const cues: Cue[] = []
  if (after.throws !== before.throws) cues.push('DICE')
  const drewFortune = now.pendingFortune !== null && was.pendingFortune === null
  const drewCard = now.spaceAction?.kind === 'CARD' && was.spaceAction?.kind !== 'CARD'
  if (drewFortune || drewCard) cues.push('FLIP')
  const cash = (game: GameState) => game.players.find((player) => !player.isAI)?.cash
  if (cash(now) !== cash(was)) cues.push('CASH')
  return cues
}
