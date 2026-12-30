import type { GameState } from '../engine/types.ts'
import { PRANK } from '../prank.ts'
import { viewerOf } from './seats.ts'

export type Joke = 'BANKER' | 'JACKPOT'

/** The joke this moment calls for. Read from the game alone, so every screen at the table agrees. */
export function jokeNow(game: GameState, prank = PRANK): Joke | null {
  const player = game.players[game.currentPlayer]
  if (!player || game.phase === 'GAME_OVER') return null
  const name = prank.victim.trim().toLowerCase()
  if (name ? player.name.trim().toLowerCase() !== name : player.id !== viewerOf(game)) return null
  const round = Math.ceil(game.turn / game.players.length)
  if (round === prank.bankerRound) return 'BANKER'
  return round === prank.jackpotRound ? 'JACKPOT' : null
}
