import { groupOf, propertyAt, PROPERTY_INDEXES } from './board.ts'
import { getFortuneCard } from './cards.ts'
import { HOTEL_LEVEL, JAIL_FINE, WINNING_CASH } from './constants.ts'
import {
  canBeTaken,
  canBuild,
  canMortgage,
  canSellBuilding,
  canTransfer,
  canUnmortgage,
  getActivePlayer,
  getPlayer,
  getPropertyState,
  getRent,
  liquidationValue,
  minimumBid,
  ownedBy,
  ownsFullSet,
  salePrice,
} from './rules.ts'
import type { FortuneEffect, GameAction, GameState, PlayerId, TradeSide } from './types.ts'

/*
 * The AI only uses what a person at the table could see: it never reads the
 * decks, the face-down Fortune cards, other players' hands or the dice seed.
 */

/** Close enough to the million that hoarding cash beats investing it. */
const SPRINT_CASH = 800_000
const LAST_UPGRADE_CASH = 700_000
const MIN_RESERVE = 40_000
const JAIL_CARD_VALUE = 30_000

const SET_MULTIPLIER = 2.2
const PARTIAL_MULTIPLIER = 1.3
/** How much an opponent's gain counts against a deal. */
const RIVAL_WEIGHT = 0.4

type Owners = (index: number) => PlayerId | null

export function isAiTurn(state: GameState): boolean {
  return state.phase !== 'GAME_OVER' && getPlayer(state, getActivePlayer(state)).isAI
}

/** The next action for whichever player the game is waiting on. Always legal. */
export function chooseAiAction(state: GameState): GameAction {
  const me = getActivePlayer(state)
  const player = getPlayer(state, me)

  // Cash in a Secret Stash the moment it wins.
  if (state.phase !== 'ROLLING' && state.phase !== 'MOVING') {
    const stash = heldCard(state, me, 'COLLECT')
    if (stash && player.cash + stash.amount >= WINNING_CASH) return play(stash.cardId)
  }

  switch (state.phase) {
    case 'ROLLING':
    case 'MOVING':
      return { type: 'ADVANCE' }
    case 'PRE_ROLL':
      return preRoll(state, me)
    case 'PASSING_GO_UPGRADE':
      return { type: 'CHOOSE_UPGRADE', upgrade: player.cash < LAST_UPGRADE_CASH }
    case 'FORTUNE_RESOLUTION':
      return { type: 'RESOLVE_FORTUNE' }
    case 'SPACE_ACTION':
      return spaceAction(state, me)
    case 'AUCTION':
      return bid(state, me)
    case 'TRADE':
      return respondToTrade(state, me)
    case 'BUILD':
      return investment(state, me) ?? { type: 'CLOSE_BUILD' }
    case 'DEBT':
      return raiseMoney(state, me)
    case 'TURN_END':
      return manage(state, me) ?? { type: 'END_TURN' }
    case 'GAME_OVER':
      throw new Error('The game is over')
  }
}

// ---------------------------------------------------------------- phases

function preRoll(state: GameState, me: PlayerId): GameAction {
  const managed = manage(state, me)
  if (managed) return managed
  const player = getPlayer(state, me)
  if (player.inJail) {
    // Time in Kharrouba is time not collecting salaries, so leave when it's affordable.
    if (player.jailCards.length > 0) return { type: 'USE_JAIL_CARD' }
    const spare = player.cash - JAIL_FINE
    if (player.cash < SPRINT_CASH && spare >= reserve(state, me)) return { type: 'PAY_JAIL_FINE' }
  }
  return { type: 'ROLL_DICE' }
}

/** Everything optional an AI may do before rolling or before ending its turn. */
function manage(state: GameState, me: PlayerId): GameAction | null {
  return (
    sellToWin(state, me) ??
    playDealCard(state, me) ??
    (investment(state, me) ? ({ type: 'OPEN_BUILD' } as const) : null) ??
    proposeTrade(state, me)
  )
}

/** Once everything it owns would fetch the million, an AI sells up, the dearest city first. */
function sellToWin(state: GameState, me: PlayerId): GameAction | null {
  if (getPlayer(state, me).cash + liquidationValue(state, me) < WINNING_CASH) return null
  const mine = ownedBy(state, me)
  const city = lowest(
    mine.filter((index) => canTransfer(state, me, index)),
    (index) => -salePrice(state, index),
  )
  if (city !== undefined) return { type: 'SELL_PROPERTY', property: city }
  const site = mine.find((index) => canSellBuilding(state, me, index))
  return site === undefined ? null : { type: 'SELL_BUILDING', property: site }
}

function spaceAction(state: GameState, me: PlayerId): GameAction {
  const pending = state.spaceAction
  const { cash } = getPlayer(state, me)
  if (pending?.kind === 'BUY') {
    const { property, price } = pending
    const worthIt =
      price <= valueTo(state, me, property) &&
      cash - price >= MIN_RESERVE &&
      cash < SPRINT_CASH
    return { type: worthIt ? 'BUY_PROPERTY' : 'DECLINE_PROPERTY' }
  }
  if (pending?.kind === 'RENT') {
    const refusal = heldCard(state, me, 'JUST_SAY_NO')
    const ownerWins = getPlayer(state, pending.owner).cash + pending.amount >= WINNING_CASH
    if (refusal && (pending.amount >= 45_000 || pending.amount > cash || ownerWins)) {
      return play(refusal.cardId)
    }
    return { type: 'PAY_RENT' }
  }
  return { type: 'RESOLVE_CARD' }
}

function bid(state: GameState, me: PlayerId): GameAction {
  const { auction } = state
  if (!auction) return { type: 'PASS_BID' }
  const { cash } = getPlayer(state, me)
  const { price } = propertyAt(auction.property)
  // While sprinting, only a bargain is worth delaying the million for.
  const worth = cash >= SPRINT_CASH ? price * 0.3 : valueTo(state, me, auction.property)
  const limit = Math.min(worth, cash - MIN_RESERVE)
  const minimum = minimumBid(state)
  if (minimum > limit) return { type: 'PASS_BID' }
  const raise = minimum + Math.floor(price / 10_000) * 1_000
  return { type: 'BID', amount: raise <= limit ? raise : minimum }
}

function respondToTrade(state: GameState, me: PlayerId): GameAction {
  const { trade } = state
  if (!trade) return { type: 'RESPOND_TRADE', accept: false }
  const gain = tradeGain(state, me, trade.from, trade.give, trade.get)
  if (trade.forced) {
    const refusal = heldCard(state, me, 'JUST_SAY_NO')
    return refusal && gain < -30_000 ? play(refusal.cardId) : { type: 'RESPOND_TRADE', accept: true }
  }
  return { type: 'RESPOND_TRADE', accept: gain > 0 }
}

/** Gives up the least useful assets first; bankruptcy only when nothing can cover the debt. */
function raiseMoney(state: GameState, me: PlayerId): GameAction {
  const stash = heldCard(state, me, 'COLLECT')
  if (stash) return play(stash.cardId)
  const owed = state.debts[0]?.amount ?? 0
  if (getPlayer(state, me).cash + liquidationValue(state, me) < owed) {
    return { type: 'DECLARE_BANKRUPTCY' }
  }

  const mine = ownedBy(state, me)
  const mortgageable = mine
    .filter((index) => canMortgage(state, me, index))
    .sort((a, b) => valueTo(state, me, a) - valueTo(state, me, b))
  const loose = mortgageable.find((index) => !ownsFullSet(state, me, index))
  if (loose !== undefined) return { type: 'MORTGAGE', property: loose }

  const sale = lowest(
    mine.filter((index) => canSellBuilding(state, me, index)),
    (index) => rentStep(index, getPropertyState(state, index).buildings - 1),
  )
  if (sale !== undefined) return { type: 'SELL_BUILDING', property: sale }
  const [last] = mortgageable
  if (last !== undefined) return { type: 'MORTGAGE', property: last }
  // Everything is mortgaged by now; the bank still pays the difference.
  const [gone] = mine.sort((a, b) => valueTo(state, me, a) - valueTo(state, me, b))
  return gone === undefined ? { type: 'DECLARE_BANKRUPTCY' } : { type: 'SELL_PROPERTY', property: gone }
}

// ---------------------------------------------------------------- investing

/** The best thing to spend spare cash on, or null when saving is better. */
function investment(state: GameState, me: PlayerId): GameAction | null {
  const { cash } = getPlayer(state, me)
  if (cash >= SPRINT_CASH) return null
  const spare = cash - reserve(state, me)
  const mine = ownedBy(state, me)

  const redeemable = mine
    .filter((i) => canUnmortgage(state, me, i) && propertyAt(i).mortgage <= spare)
    .sort((a, b) => valueTo(state, me, b) - valueTo(state, me, a))
  if (redeemable[0] !== undefined) return { type: 'UNMORTGAGE', property: redeemable[0] }

  const returnOnBuild = (i: number) =>
    -rentStep(i, getPropertyState(state, i).buildings) / propertyAt(i).buildCost
  const site = lowest(
    mine.filter((i) => canBuild(state, me, i) && propertyAt(i).buildCost <= spare),
    returnOnBuild,
  )
  return site === undefined ? null : { type: 'BUILD', property: site }
}

/** Extra rent earned by the next building. */
function rentStep(index: number, buildings: number): number {
  const { rents } = propertyAt(index)
  const from = Math.max(0, Math.min(buildings, HOTEL_LEVEL - 1))
  return (rents[from + 1] ?? 0) - (rents[from] ?? 0)
}

/** Cash to keep back: about half of the worst rent on the board. */
function reserve(state: GameState, me: PlayerId): number {
  const worst = PROPERTY_INDEXES.reduce((max, index) => {
    const { owner } = getPropertyState(state, index)
    return owner === null || owner === me ? max : Math.max(max, getRent(state, index))
  }, 0)
  return Math.max(MIN_RESERVE, Math.min(worst / 2, 200_000))
}

// ---------------------------------------------------------------- deals

function playDealCard(state: GameState, me: PlayerId): GameAction | null {
  const targets = PROPERTY_INDEXES.filter((index) => canBeTaken(state, me, index))

  const sly = heldCard(state, me, 'SLY_DEAL')
  if (sly) {
    const best = lowest(targets, (index) => -valueTo(state, me, index))
    // Hold out for something that builds or completes a set.
    if (best !== undefined && valueTo(state, me, best) >= 90_000) return play(sly.cardId, best)
  }

  const forced = heldCard(state, me, 'FORCED_DEAL')
  if (forced) {
    const options = targets.flatMap((take) =>
      ownedBy(state, me)
        .filter((give) => canTransfer(state, me, give))
        .map((give) => {
          const owner = getPropertyState(state, take).owner as PlayerId
          return { take, give, gain: tradeGain(state, me, owner, side([take]), side([give])) }
        }),
    )
    const best = lowest(options, (option) => -option.gain)
    if (best && best.gain >= 60_000) return play(forced.cardId, best.take, best.give)
  }
  return null
}

/** One offer per turn: cash, or cash plus a property, for the last piece of a set. */
function proposeTrade(state: GameState, me: PlayerId): GameAction | null {
  const { cash } = getPlayer(state, me)
  if (state.tradesProposed > 0 || cash >= SPRINT_CASH) return null
  const budget = cash - reserve(state, me)

  let best: { gain: number; action: GameAction } | null = null
  for (const wanted of PROPERTY_INDEXES) {
    const { owner } = getPropertyState(state, wanted)
    if (owner === null || owner === me || !canTransfer(state, owner, wanted)) continue
    const others = groupOf(wanted).filter((index) => index !== wanted)
    if (!others.every((index) => getPropertyState(state, index).owner === me)) continue

    const swaps = ownedBy(state, me).filter(
      (index) => canTransfer(state, me, index) && !others.includes(index),
    )
    for (const properties of [[], ...swaps.map((index) => [index])]) {
      // The smallest payment the owner should find worthwhile.
      const shortfall = -tradeGain(state, owner, me, side(properties), side([wanted]))
      // Cash moves an owner's gain twice: they receive it, and their rival loses it.
      const fair = shortfall / (1 + RIVAL_WEIGHT)
      const price = Math.max(0, Math.floor(fair / 1_000 + 1) * 1_000)
      if (price > budget || getPlayer(state, owner).cash + price >= WINNING_CASH) continue
      const give = side(properties, price)
      const gain = tradeGain(state, me, owner, side([wanted]), give)
      if (gain > 0 && (!best || gain > best.gain)) {
        best = { gain, action: { type: 'PROPOSE_TRADE', to: owner, give, get: side([wanted]) } }
      }
    }
  }
  return best?.action ?? null
}

// ---------------------------------------------------------------- valuation

/** What `me` gains from receiving one side and giving up the other, less part of the rival's gain. */
function tradeGain(
  state: GameState,
  me: PlayerId,
  rival: PlayerId,
  receive: TradeSide,
  give: TradeSide,
): number {
  const net = receive.cash - give.cash
  if (getPlayer(state, me).cash + net >= WINNING_CASH) return Infinity
  if (getPlayer(state, rival).cash - net >= WINNING_CASH) return -Infinity

  const before = ownersIn(state)
  const after: Owners = (index) => {
    if (receive.properties.includes(index)) return me
    if (give.properties.includes(index)) return rival
    return before(index)
  }
  const change = (id: PlayerId) => portfolio(state, id, after) - portfolio(state, id, before)
  const extras = net + (receive.jailCards - give.jailCards) * JAIL_CARD_VALUE
  return change(me) + extras - RIVAL_WEIGHT * (change(rival) - extras)
}

/** The most this property is worth to `id`, including keeping it from a rival who needs it. */
function valueTo(state: GameState, id: PlayerId, index: number): number {
  const owners = ownersIn(state)
  const worthTo = (who: PlayerId) => {
    const having: Owners = (i) => (i === index ? who : owners(i))
    const without: Owners = (i) => (i === index ? null : owners(i))
    return portfolio(state, who, having) - portfolio(state, who, without)
  }
  const rivalGain = state.players
    .filter((other) => other.id !== id && !other.bankrupt)
    .reduce((max, other) => Math.max(max, worthTo(other.id)), 0)
  const blocking = Math.max(0, rivalGain - propertyAt(index).price * PARTIAL_MULTIPLIER)
  return worthTo(id) + RIVAL_WEIGHT * blocking
}

function portfolio(state: GameState, id: PlayerId, owners: Owners): number {
  return PROPERTY_INDEXES.reduce((sum, index) => {
    if (owners(index) !== id) return sum
    const group = groupOf(index)
    const held = group.filter((member) => owners(member) === id).length
    const multiplier =
      held === group.length ? SET_MULTIPLIER : held > 1 ? PARTIAL_MULTIPLIER : 1
    const { price, mortgage } = propertyAt(index)
    const owed = getPropertyState(state, index).mortgaged ? mortgage : 0
    return sum + price * multiplier - owed
  }, 0)
}

const ownersIn =
  (state: GameState): Owners =>
  (index) =>
    getPropertyState(state, index).owner

// ---------------------------------------------------------------- helpers

function heldCard(
  state: GameState,
  id: PlayerId,
  type: FortuneEffect['type'],
): { cardId: string; amount: number } | null {
  for (const cardId of getPlayer(state, id).fortuneCards) {
    const { effect } = getFortuneCard(cardId)
    if (effect.type === type) return { cardId, amount: 'amount' in effect ? effect.amount : 0 }
  }
  return null
}

function play(cardId: string, take?: number, give?: number): GameAction {
  return { type: 'PLAY_FORTUNE', cardId, take, give }
}

function side(properties: number[], cash = 0): TradeSide {
  return { cash, properties, jailCards: 0 }
}

function lowest<T>(items: readonly T[], score: (item: T) => number): T | undefined {
  let best: T | undefined
  let bestScore = Infinity
  for (const item of items) {
    const itemScore = score(item)
    if (itemScore < bestScore) {
      best = item
      bestScore = itemScore
    }
  }
  return best
}
