import { groupOf, isProperty, propertyAt, PROPERTY_INDEXES } from './board.ts'
import { HOTEL_LEVEL, MIN_BID, SALE_SHARE } from './constants.ts'
import type { GameState, Player, PlayerId, PropertyState, TradeSide } from './types.ts'

/* Read-only questions about a game state, shared by the reducer, the AI and the UI. */

export function getPlayer(state: GameState, id: PlayerId): Player {
  const player = state.players[id]
  if (!player) throw new Error(`Unknown player ${id}`)
  return player
}

export function getPropertyState(state: GameState, index: number): PropertyState {
  const property = state.properties[index]
  if (!property) throw new Error(`Space ${index} is not a property`)
  return property
}

/** Whose decision the game is waiting for. */
export function getActivePlayer(state: GameState): PlayerId {
  if (state.phase === 'AUCTION') return state.auction?.bidders[0] ?? state.currentPlayer
  if (state.phase === 'TRADE') return state.trade?.to ?? state.currentPlayer
  if (state.phase === 'DEBT') return state.debts[0]?.from ?? state.currentPlayer
  return state.currentPlayer
}

export function ownedBy(state: GameState, id: PlayerId): number[] {
  return PROPERTY_INDEXES.filter((index) => getPropertyState(state, index).owner === id)
}

export function ownsFullSet(state: GameState, id: PlayerId, index: number): boolean {
  return groupOf(index).every((member) => getPropertyState(state, member).owner === id)
}

function isInFullSet(state: GameState, index: number): boolean {
  const { owner } = getPropertyState(state, index)
  return owner !== null && ownsFullSet(state, owner, index)
}

function groupHasBuildings(state: GameState, index: number): boolean {
  return groupOf(index).some((member) => getPropertyState(state, member).buildings > 0)
}

/** Rent due to the owner. A full set doubles the rent only while the property is unimproved. */
export function getRent(state: GameState, index: number): number {
  const { owner, buildings, mortgaged } = getPropertyState(state, index)
  if (owner === null || mortgaged) return 0
  const rent = propertyAt(index).rents[buildings] ?? 0
  return buildings === 0 && ownsFullSet(state, owner, index) ? rent * 2 : rent
}

/** What landing there costs right now: nothing while the owner is in Kharrouba, if that's the house rule. */
export function rentDue(state: GameState, index: number): number {
  const { owner } = getPropertyState(state, index)
  if (owner !== null && !state.jailRent && getPlayer(state, owner).inJail) return 0
  return getRent(state, index)
}

/** Full set, nothing mortgaged, evenly built, affordable, and a piece left in the bank. */
export function canBuild(state: GameState, id: PlayerId, index: number): boolean {
  if (!isProperty(index) || !ownsFullSet(state, id, index)) return false
  const group = groupOf(index).map((member) => getPropertyState(state, member))
  const { buildings } = getPropertyState(state, index)
  return (
    buildings < HOTEL_LEVEL &&
    group.every((member) => !member.mortgaged && member.buildings >= buildings) &&
    (buildings === HOTEL_LEVEL - 1 ? state.hotels : state.houses) > 0 &&
    getPlayer(state, id).cash >= propertyAt(index).buildCost
  )
}

/** Buildings come off as evenly as they went on. */
export function canSellBuilding(state: GameState, id: PlayerId, index: number): boolean {
  if (!isProperty(index)) return false
  const { owner, buildings } = getPropertyState(state, index)
  return (
    owner === id &&
    buildings > 0 &&
    groupOf(index).every((member) => getPropertyState(state, member).buildings <= buildings)
  )
}

export function canMortgage(state: GameState, id: PlayerId, index: number): boolean {
  if (!isProperty(index)) return false
  const { owner, buildings, mortgaged } = getPropertyState(state, index)
  return owner === id && buildings === 0 && !mortgaged
}

export function canUnmortgage(state: GameState, id: PlayerId, index: number): boolean {
  if (!isProperty(index)) return false
  const { owner, mortgaged } = getPropertyState(state, index)
  return owner === id && mortgaged && getPlayer(state, id).cash >= propertyAt(index).mortgage
}

/** What the bank pays for a property, less any mortgage still owed on it. */
export function salePrice(state: GameState, index: number): number {
  const { price, mortgage } = propertyAt(index)
  const value = Math.round((price * SALE_SHARE) / 1_000) * 1_000
  return value - (getPropertyState(state, index).mortgaged ? mortgage : 0)
}

/** The most a player could raise from the bank by selling everything. */
export function liquidationValue(state: GameState, id: PlayerId): number {
  return ownedBy(state, id).reduce((sum, index) => {
    const { buildings } = getPropertyState(state, index)
    return sum + (buildings * propertyAt(index).buildCost) / 2 + salePrice(state, index)
  }, 0)
}

export function minimumBid(state: GameState): number {
  return (state.auction?.highBid ?? 0) + MIN_BID
}

/** Buildings must be sold before any property in the group changes hands. */
export function canTransfer(state: GameState, id: PlayerId, index: number): boolean {
  return (
    isProperty(index) &&
    getPropertyState(state, index).owner === id &&
    !groupHasBuildings(state, index)
  )
}

/** Sly and Straight Swaps can't break up a full set. */
export function canBeTaken(state: GameState, taker: PlayerId, index: number): boolean {
  if (!isProperty(index)) return false
  const { owner } = getPropertyState(state, index)
  return owner !== null && owner !== taker && !isInFullSet(state, index)
}

export function canOffer(state: GameState, id: PlayerId, side: TradeSide): boolean {
  const player = getPlayer(state, id)
  return (
    Number.isInteger(side.cash) &&
    side.cash >= 0 &&
    side.cash <= player.cash &&
    Number.isInteger(side.jailCards) &&
    side.jailCards >= 0 &&
    side.jailCards <= player.jailCards.length &&
    new Set(side.properties).size === side.properties.length &&
    side.properties.every((index) => canTransfer(state, id, index))
  )
}

/**
 * The properties to build on, in order, to raise a whole set by one level (or
 * to finish an uneven level). Empty unless the player can pay for all of it.
 */
export function nextBuildRound(state: GameState, id: PlayerId, index: number): number[] {
  if (!ownsFullSet(state, id, index)) return []
  const group = groupOf(index)
  const level = Math.min(...group.map((member) => getPropertyState(state, member).buildings))
  const round = group.filter((member) => getPropertyState(state, member).buildings === level)
  const supply = level === HOTEL_LEVEL - 1 ? state.hotels : state.houses
  const cost = round.length * propertyAt(index).buildCost
  const possible =
    round.every((member) => canBuild(state, id, member)) &&
    supply >= round.length &&
    getPlayer(state, id).cash >= cost
  return possible ? round : []
}

export interface NetWorth {
  cash: number
  /** List prices, less any mortgage still owed. */
  properties: number
  /** What the buildings cost to put up. */
  buildings: number
  total: number
}

export function getNetWorth(state: GameState, id: PlayerId): NetWorth {
  const { cash } = getPlayer(state, id)
  let properties = 0
  let buildings = 0
  for (const index of ownedBy(state, id)) {
    const { price, mortgage, buildCost } = propertyAt(index)
    const owned = getPropertyState(state, index)
    properties += price - (owned.mortgaged ? mortgage : 0)
    buildings += owned.buildings * buildCost
  }
  return { cash, properties, buildings, total: cash + properties + buildings }
}
