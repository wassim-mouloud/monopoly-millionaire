import { t } from '../i18n/t.ts'
import { groupOf, PROPERTY_INDEXES, propertyAt } from '../engine/board.ts'
import { canBuild, canTransfer, getPropertyState, liquidationValue, ownedBy } from '../engine/rules.ts'
import type { GameState, PlayerId, TradeSide } from '../engine/types.ts'

export interface ColorProgress {
  group: number[]
  missing: number[]
}

/** The colors a player has started, closest to complete first. Full sets have nothing missing. */
export function colorProgress(game: GameState, id: PlayerId): ColorProgress[] {
  return PROPERTY_INDEXES.filter((index) => groupOf(index)[0] === index)
    .map((index) => {
      const group = [...groupOf(index)]
      return { group, missing: group.filter((member) => getPropertyState(game, member).owner !== id) }
    })
    .filter(({ group, missing }) => missing.length < group.length)
    .sort((a, b) => a.missing.length - b.missing.length)
}

/** One short line for the Build tile. */
export function buildStatus(game: GameState, id: PlayerId): { text: string; ready: boolean } {
  const ready = ownedBy(game, id).filter((index) => canBuild(game, id, index)).length
  if (ready > 0) return { text: t(ready === 1 ? '{count} city ready' : '{count} cities ready', { count: ready }), ready: true }
  const [best] = colorProgress(game, id)
  if (!best) return { text: t('Needs a full color'), ready: false }
  if (best.missing.length === 0) return { text: t('Nothing to add now'), ready: false }
  const count = best.missing.length
  return { text: t(count === 1 ? '{count} city from a full color' : '{count} cities from a full color', { count }), ready: false }
}

/** Rival cities that can change hands, those that finish one of your colors first. */
export function tradeTargets(game: GameState, id: PlayerId): { index: number; completes: boolean }[] {
  const last = new Set(colorProgress(game, id).flatMap(({ missing }) => (missing.length === 1 ? missing : [])))
  return game.players
    .filter((player) => player.id !== id && !player.bankrupt)
    .flatMap((rival) => ownedBy(game, rival.id).filter((index) => canTransfer(game, rival.id, index)))
    .map((index) => ({ index, completes: last.has(index) }))
    .sort((a, b) => Number(b.completes) - Number(a.completes))
}

/** One short line for the Trade tile. */
export function tradeStatus(game: GameState, id: PlayerId): { text: string; ready: boolean } {
  const targets = tradeTargets(game, id)
  const [best] = targets
  if (!best) return { text: t('Rivals have no cities'), ready: false }
  if (best.completes) return { text: t('{city} completes a color', { city: propertyAt(best.index).name }), ready: true }
  const count = targets.length
  return { text: t(count === 1 ? 'Rivals hold {count} city' : 'Rivals hold {count} cities', { count }), ready: false }
}

/** One short line for the Sell tile. */
export function sellStatus(game: GameState, id: PlayerId): string {
  if (ownedBy(game, id).length === 0) return t('No city to sell yet')
  return t('Up to {amount} for everything', { amount: `M${liquidationValue(game, id) / 1_000}k` })
}

/** Cash plus deeds at list price, less any mortgage. */
export function sideValue(game: GameState, side: TradeSide): number {
  return side.properties.reduce((sum, index) => {
    const { price, mortgage } = propertyAt(index)
    return sum + price - (getPropertyState(game, index).mortgaged ? mortgage : 0)
  }, side.cash)
}
