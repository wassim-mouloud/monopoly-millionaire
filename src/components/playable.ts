import { getFortuneCard } from '../engine/cards.ts'
import { getActivePlayer, getPlayer } from '../engine/rules.ts'
import type { FortuneCard, FortuneEffect, GameState, PlayerId } from '../engine/types.ts'

/** NOW plays on the spot; PICK needs a property chosen first; null can't be played yet. */
export function playability(game: GameState, me: PlayerId, card: FortuneCard): 'NOW' | 'PICK' | null {
  if (getActivePlayer(game) !== me) return null
  switch (card.effect.type) {
    case 'COLLECT':
      return ['ROLLING', 'MOVING', 'GAME_OVER'].includes(game.phase) ? null : 'NOW'
    case 'JUST_SAY_NO':
      return game.spaceAction?.kind === 'RENT' || game.trade?.forced ? 'NOW' : null
    case 'SLY_DEAL':
    case 'FORCED_DEAL':
      return game.phase === 'PRE_ROLL' || game.phase === 'TURN_END' ? 'PICK' : null
    default:
      return null
  }
}

export function heldCard(game: GameState, id: PlayerId, type: FortuneEffect['type']): string | undefined {
  return getPlayer(game, id).fortuneCards.find((cardId) => getFortuneCard(cardId).effect.type === type)
}
