import { propertyAt } from '../engine/board.ts'
import { getFortuneCard } from '../engine/cards.ts'
import { getActivePlayer, getPlayer } from '../engine/rules.ts'
import type { GameAction, GameState } from '../engine/types.ts'

/** A short announcement for things that would otherwise vanish with their window. */
export function noticeFor(before: GameState, action: GameAction, after: GameState): string | null {
  const actor = getPlayer(before, getActivePlayer(before))

  if (before.auction && !after.auction) {
    const { property, highBid } = before.auction
    const { name } = propertyAt(property)
    const owner = after.properties[property]?.owner
    if (owner == null) return `No bids. ${name} stays unowned`
    const price = action.type === 'BID' ? action.amount : highBid
    return `Sold! ${getPlayer(after, owner).name} wins ${name} for M${price / 1_000}k`
  }

  if (action.type === 'RESPOND_TRADE' && before.trade && !before.trade.forced) {
    if (getPlayer(before, before.trade.from).isAI) return null
    return `${actor.name} ${action.accept ? 'accepts' : 'declines'} your offer`
  }

  if (action.type === 'PLAY_FORTUNE' && actor.isAI) {
    const { title } = getFortuneCard(action.cardId)
    if (action.take === undefined) return `${actor.name} plays ${title}`
    const owner = before.properties[action.take]?.owner
    const target = owner == null ? '' : ` on ${getPlayer(before, owner).name}`
    return `${actor.name} plays ${title}${target} for ${propertyAt(action.take).name}`
  }
  return null
}
