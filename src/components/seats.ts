import { t } from '../i18n/t.ts'
import type { GameState, PlayerId } from '../engine/types.ts'

/** The player looking at this screen; everyone else counts as a rival. */
export function viewerOf(game: GameState): PlayerId {
  return Math.max(0, game.players.findIndex((player) => !player.isAI))
}

/** How a player is named on the board. */
export function seatName(game: GameState, id: PlayerId): string {
  return id === viewerOf(game) ? t('You') : (game.players[id]?.name ?? '')
}
