import { BOARD, isProperty, JAIL_POSITION, propertyAt } from './board.ts'
import { getCard, getFortuneCard } from './cards.ts'
import {
  DOUBLES_TO_JAIL,
  GO_SALARY,
  HOTEL_LEVEL,
  JAIL_FINE,
  MAX_JAIL_TURNS,
  UPGRADE_COST,
  WINNING_CASH,
} from './constants.ts'
import { nextDice } from './rng.ts'
import {
  canBeTaken,
  canBuild,
  canMortgage,
  canOffer,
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
  rentDue,
  salePrice,
} from './rules.ts'
import type { DeckName, Dice, GameAction, GameState, PlayerId, Resume, Tier, Trade, TradeSide } from './types.ts'

/*
 * PRE_ROLL -> ROLLING -> MOVING -> [PASSING_GO_UPGRADE] -> [FORTUNE_RESOLUTION]
 *   -> [SPACE_ACTION -> [AUCTION]] -> TURN_END -> PRE_ROLL (next player, or same after doubles)
 *
 * TRADE and BUILD branch off PRE_ROLL and TURN_END and return there. DEBT
 * interrupts any payment a player can't cover. Any credit that lifts a player
 * to M1,000,000 ends the game on the spot.
 *
 * `gameReducer` works on a private copy, so the helpers below may mutate it.
 */

const LOG_LIMIT = 200
const NEXT_TIER: Readonly<Record<Tier, Tier | null>> = { 1: 3, 3: 5, 5: null }

/** Pure. An illegal action returns the very same state object. */
export function gameReducer(state: GameState, action: GameAction): GameState {
  if (state.phase === 'GAME_OVER') return state
  const draft = structuredClone(state)
  if (!apply(draft, action)) return state
  if (draft.winner !== null) endGame(draft)
  if (draft.log.length > LOG_LIMIT) draft.log = draft.log.slice(-LOG_LIMIT)
  return draft
}

/** Returns false when the action isn't legal right now. */
function apply(s: GameState, action: GameAction): boolean {
  const actor = getActivePlayer(s)
  const betweenMoves = s.phase === 'PRE_ROLL' || s.phase === 'TURN_END'

  switch (action.type) {
    case 'ROLL_DICE':
      if (s.phase !== 'PRE_ROLL') return false
      s.dice = nextDice(s)
      s.phase = 'ROLLING'
      say(s, `${nameOf(s, actor)} rolls ${s.dice[0]} + ${s.dice[1]}`)
      return true

    case 'ADVANCE':
      if (s.phase === 'ROLLING') resolveRoll(s)
      else if (s.phase === 'MOVING') completeMove(s)
      else return false
      return true

    case 'PAY_JAIL_FINE': {
      const player = getPlayer(s, actor)
      if (s.phase !== 'PRE_ROLL' || !player.inJail || player.cash < JAIL_FINE) return false
      player.cash -= JAIL_FINE
      releaseFromJail(s, actor)
      return true
    }

    case 'USE_JAIL_CARD': {
      const player = getPlayer(s, actor)
      if (s.phase !== 'PRE_ROLL' || !player.inJail) return false
      const card = player.jailCards.shift()
      if (!card) return false
      s.decks[card.deck].push(card.cardId)
      releaseFromJail(s, actor)
      return true
    }

    case 'CHOOSE_UPGRADE': {
      if (s.phase !== 'PASSING_GO_UPGRADE') return false
      const player = getPlayer(s, actor)
      const next = NEXT_TIER[player.tier]
      if (action.upgrade && next !== null) {
        player.cash -= UPGRADE_COST
        player.tier = next
        say(s, `${player.name} upgrades to ${next}★`)
      }
      land(s)
      return true
    }

    case 'RESOLVE_FORTUNE':
      if (s.phase !== 'FORTUNE_RESOLUTION') return false
      resolveFortune(s)
      return true

    case 'PLAY_FORTUNE':
      return playFortune(s, actor, action.cardId, action.take, action.give)

    case 'BUY_PROPERTY': {
      if (s.phase !== 'SPACE_ACTION' || s.spaceAction?.kind !== 'BUY') return false
      const { property, price } = s.spaceAction
      const player = getPlayer(s, actor)
      if (player.cash < price) return false
      player.cash -= price
      getPropertyState(s, property).owner = actor
      say(s, `${player.name} buys ${propertyAt(property).name} for ${money(price)}`)
      finishSpace(s)
      return true
    }

    case 'DECLINE_PROPERTY':
      if (s.phase !== 'SPACE_ACTION' || s.spaceAction?.kind !== 'BUY') return false
      startAuction(s, s.spaceAction.property)
      return true

    case 'PAY_RENT':
      if (s.phase !== 'SPACE_ACTION' || s.spaceAction?.kind !== 'RENT') return false
      say(s, `${nameOf(s, actor)} owes ${nameOf(s, s.spaceAction.owner)} ${money(s.spaceAction.amount)} rent`)
      s.debts.push({ from: actor, to: s.spaceAction.owner, amount: s.spaceAction.amount })
      s.spaceAction = null
      settleDebts(s, 'FINISH_SPACE')
      return true

    case 'RESOLVE_CARD':
      if (s.phase !== 'SPACE_ACTION' || s.spaceAction?.kind !== 'CARD') return false
      resolveCard(s, s.spaceAction.deck, s.spaceAction.cardId)
      return true

    case 'BID': {
      const { auction } = s
      if (s.phase !== 'AUCTION' || !auction) return false
      const { amount } = action
      if (!Number.isInteger(amount) || amount < minimumBid(s)) return false
      if (amount > getPlayer(s, actor).cash) return false
      auction.highBid = amount
      auction.highBidder = actor
      auction.bidders.push(...auction.bidders.splice(0, 1))
      say(s, `${nameOf(s, actor)} bids ${money(amount)}`)
      continueAuction(s)
      return true
    }

    case 'PASS_BID':
      if (s.phase !== 'AUCTION' || !s.auction) return false
      s.auction.bidders.shift()
      continueAuction(s)
      return true

    case 'PROPOSE_TRADE': {
      const { to, give, get } = action
      if (!betweenMoves && s.phase !== 'DEBT') return false
      if (to === actor || !s.players[to] || getPlayer(s, to).bankrupt) return false
      if (!canOffer(s, actor, give) || !canOffer(s, to, get)) return false
      if (isEmpty(give) && isEmpty(get)) return false
      s.trade = structuredClone({ from: actor, to, give, get, forced: false, returnPhase: s.phase })
      s.tradesProposed += 1
      s.phase = 'TRADE'
      return true
    }

    case 'RESPOND_TRADE': {
      const { trade } = s
      if (s.phase !== 'TRADE' || !trade) return false
      if (trade.forced && !action.accept) return false
      if (action.accept) executeTrade(s, trade)
      else say(s, `${nameOf(s, trade.to)} declines the trade`)
      closeTrade(s, trade)
      return true
    }

    case 'OPEN_BUILD':
      if (!betweenMoves) return false
      s.buildReturn = s.phase
      s.phase = 'BUILD'
      return true

    case 'CLOSE_BUILD':
      if (s.phase !== 'BUILD' || !s.buildReturn) return false
      s.phase = s.buildReturn
      s.buildReturn = null
      return true

    case 'BUILD': {
      if (s.phase !== 'BUILD' || !canBuild(s, actor, action.property)) return false
      const property = getPropertyState(s, action.property)
      const { buildCost, name } = propertyAt(action.property)
      getPlayer(s, actor).cash -= buildCost
      property.buildings += 1
      if (property.buildings === HOTEL_LEVEL) {
        s.hotels -= 1
        s.houses += HOTEL_LEVEL - 1
      } else {
        s.houses -= 1
      }
      const built = property.buildings === HOTEL_LEVEL ? 'a hotel' : 'a house'
      say(s, `${nameOf(s, actor)} builds ${built} on ${name}`)
      return true
    }

    case 'UNMORTGAGE': {
      if (s.phase !== 'BUILD' || !canUnmortgage(s, actor, action.property)) return false
      const { mortgage, name } = propertyAt(action.property)
      getPlayer(s, actor).cash -= mortgage
      getPropertyState(s, action.property).mortgaged = false
      say(s, `${nameOf(s, actor)} repays the mortgage on ${name}`)
      return true
    }

    // Selling is open on your own turn as well as in debt, and a sale that
    // reaches the million wins. Mortgaging is only for debts.
    case 'SELL_BUILDING':
      if (!betweenMoves && s.phase !== 'DEBT') return false
      if (!canSellBuilding(s, actor, action.property)) return false
      say(s, `${nameOf(s, actor)} sells a building on ${propertyAt(action.property).name}`)
      credit(s, actor, sellBuilding(s, action.property))
      if (s.phase === 'DEBT') settleDebts(s, s.resume)
      return true

    case 'SELL_PROPERTY': {
      if (!betweenMoves && s.phase !== 'DEBT') return false
      if (!canTransfer(s, actor, action.property)) return false
      const amount = salePrice(s, action.property)
      say(s, `${nameOf(s, actor)} sells ${propertyAt(action.property).name} to the bank for ${money(amount)}`)
      Object.assign(getPropertyState(s, action.property), { owner: null, mortgaged: false })
      credit(s, actor, amount)
      if (s.phase === 'DEBT') settleDebts(s, s.resume)
      return true
    }

    case 'MORTGAGE':
      if (s.phase !== 'DEBT' || !canMortgage(s, actor, action.property)) return false
      say(s, `${nameOf(s, actor)} mortgages ${propertyAt(action.property).name}`)
      getPropertyState(s, action.property).mortgaged = true
      credit(s, actor, propertyAt(action.property).mortgage)
      settleDebts(s, s.resume)
      return true

    case 'DECLARE_BANKRUPTCY': {
      const debt = s.debts[0]
      if (s.phase !== 'DEBT' || !debt) return false
      if (getPlayer(s, actor).cash + liquidationValue(s, actor) >= debt.amount) return false
      goBankrupt(s, actor, debt.to)
      return true
    }

    case 'END_TURN':
      if (s.phase !== 'TURN_END') return false
      if (s.extraRoll) s.phase = 'PRE_ROLL'
      else startNextTurn(s)
      s.extraRoll = false
      return true
  }
}

// ---------------------------------------------------------------- money

/** Every payment to a player goes through here, so no win can be missed. */
function credit(s: GameState, id: PlayerId, amount: number): void {
  if (s.winner !== null) return
  const player = getPlayer(s, id)
  player.cash += amount
  if (player.cash >= WINNING_CASH) {
    s.winner = id
    s.winReason = 'MILLION'
  }
}

/** Pays queued debts in order, pausing in DEBT at the first one that can't be covered. */
function settleDebts(s: GameState, resume: Resume | null): void {
  while (s.winner === null) {
    const debt = s.debts[0]
    if (!debt) {
      s.resume = null
      continueAfterPayment(s, resume)
      return
    }
    const payer = getPlayer(s, debt.from)
    if (payer.cash < debt.amount) {
      s.phase = 'DEBT'
      s.resume = resume
      return
    }
    payer.cash -= debt.amount
    if (debt.to !== 'BANK') credit(s, debt.to, debt.amount)
    s.debts.shift()
  }
}

function continueAfterPayment(s: GameState, resume: Resume | null): void {
  if (getPlayer(s, s.currentPlayer).bankrupt) startNextTurn(s)
  else if (resume === 'SPACE_ACTION') enterSpaceAction(s)
  else if (resume === 'MOVE_DICE') moveByDice(s)
  else finishSpace(s)
}

function goBankrupt(s: GameState, id: PlayerId, creditor: PlayerId | 'BANK'): void {
  const player = getPlayer(s, id)
  say(s, `${player.name} goes bankrupt`)

  for (const index of ownedBy(s, id)) {
    const property = getPropertyState(s, index)
    while (property.buildings > 0) player.cash += sellBuilding(s, index)
    if (creditor === 'BANK') {
      property.owner = null
      property.mortgaged = false
    } else {
      property.owner = creditor
    }
  }
  for (const card of player.jailCards) s.decks[card.deck].push(card.cardId)
  s.fortuneDiscard.push(...player.fortuneCards)

  const cash = player.cash
  Object.assign(player, { cash: 0, jailCards: [], fortuneCards: [], inJail: false, bankrupt: true })
  s.debts = s.debts.filter((debt) => debt.from !== id && debt.to !== id)
  if (creditor !== 'BANK') credit(s, creditor, cash)

  const survivors = s.players.filter((other) => !other.bankrupt)
  if (s.winner === null && survivors.length === 1) {
    s.winner = survivors[0]?.id ?? null
    s.winReason = 'LAST_STANDING'
  }
  settleDebts(s, s.resume)
}

/** Removes one building and returns its half-price refund. */
function sellBuilding(s: GameState, index: number): number {
  const property = getPropertyState(s, index)
  if (property.buildings === HOTEL_LEVEL) {
    // A hotel turns back into four houses. That may overdraw the bank's supply:
    // a shortage only blocks new building, never someone paying a debt.
    s.hotels += 1
    s.houses -= HOTEL_LEVEL - 1
  } else {
    s.houses += 1
  }
  property.buildings -= 1
  return propertyAt(index).buildCost / 2
}

// ---------------------------------------------------------------- moving

function resolveRoll(s: GameState): void {
  const player = getPlayer(s, s.currentPlayer)
  const [a, b] = s.dice as Dice
  const isDouble = a === b
  s.extraRoll = false

  if (player.inJail) {
    if (isDouble) {
      // Escaping on a double doesn't earn another roll.
      releaseFromJail(s, player.id)
      moveByDice(s)
      return
    }
    player.jailTurns += 1
    if (player.jailTurns < MAX_JAIL_TURNS) {
      say(s, `${player.name} stays in Kharrouba`)
      s.phase = 'TURN_END'
      return
    }
    releaseFromJail(s, player.id)
    s.debts.push({ from: player.id, to: 'BANK', amount: JAIL_FINE })
    settleDebts(s, 'MOVE_DICE')
    return
  }

  s.doublesCount = isDouble ? s.doublesCount + 1 : 0
  if (s.doublesCount === DOUBLES_TO_JAIL) {
    sendToJail(s)
    return
  }
  s.extraRoll = isDouble
  moveByDice(s)
}

function moveByDice(s: GameState): void {
  const [a, b] = s.dice as Dice
  const { position } = getPlayer(s, s.currentPlayer)
  startMove(s, (position + a + b) % BOARD.length)
}

/** Always moves forward, so reaching a lower index means passing GO. */
function startMove(s: GameState, to: number): void {
  const from = getPlayer(s, s.currentPlayer).position
  s.spaceAction = null
  s.movement = { from, to, passesGo: to <= from }
  s.phase = 'MOVING'
}

function completeMove(s: GameState): void {
  const { movement } = s
  if (!movement) return
  const player = getPlayer(s, s.currentPlayer)
  player.position = movement.to
  s.movement = null
  if (movement.passesGo) {
    // The full salary lands before the upgrade is paid from it, so a salary
    // that reaches the million wins outright.
    const salary = GO_SALARY[player.tier]
    say(s, `${player.name} collects ${money(salary)} from GO`)
    credit(s, player.id, salary)
    if (NEXT_TIER[player.tier] !== null) {
      s.phase = 'PASSING_GO_UPGRADE'
      return
    }
  }
  land(s)
}

function sendToJail(s: GameState): void {
  const player = getPlayer(s, s.currentPlayer)
  player.position = JAIL_POSITION
  player.inJail = true
  player.jailTurns = 0
  s.extraRoll = false
  s.tripPending = false
  s.spaceAction = null
  s.phase = 'TURN_END'
  say(s, `${player.name} goes to Kharrouba`)
}

function releaseFromJail(s: GameState, id: PlayerId): void {
  const player = getPlayer(s, id)
  player.inJail = false
  player.jailTurns = 0
  say(s, `${player.name} leaves Kharrouba`)
}

function startNextTurn(s: GameState): void {
  let next = s.currentPlayer
  do next = (next + 1) % s.players.length
  while (getPlayer(s, next).bankrupt)
  s.currentPlayer = next
  s.turn += 1
  s.phase = 'PRE_ROLL'
  s.dice = null
  s.doublesCount = 0
  s.extraRoll = false
  s.tripPending = false
  s.halfPrice = false
  s.spaceAction = null
  s.tradesProposed = 0
}

// ---------------------------------------------------------------- spaces

function land(s: GameState): void {
  const { position } = getPlayer(s, s.currentPlayer)
  if (isProperty(position)) {
    const property = getPropertyState(s, position)
    if (property.fortuneCard !== null) {
      s.pendingFortune = property.fortuneCard
      property.fortuneCard = null
      s.phase = 'FORTUNE_RESOLUTION'
      return
    }
  }
  enterSpaceAction(s)
}

function enterSpaceAction(s: GameState): void {
  const player = getPlayer(s, s.currentPlayer)
  const space = BOARD[player.position]
  const halfPrice = s.halfPrice
  s.halfPrice = false

  if (space?.kind === 'GO_TO_JAIL') {
    sendToJail(s)
    return
  }
  if (space?.kind === 'CARD') {
    const cardId = s.decks[space.deck].shift()
    if (cardId !== undefined) {
      s.spaceAction = { kind: 'CARD', deck: space.deck, cardId }
      s.phase = 'SPACE_ACTION'
      return
    }
  }
  if (space?.kind === 'PROPERTY') {
    const property = player.position
    const { owner } = getPropertyState(s, property)
    if (owner === null) {
      s.spaceAction = { kind: 'BUY', property, price: halfPrice ? halfOf(space.price) : space.price }
      s.phase = 'SPACE_ACTION'
      return
    }
    const amount = rentDue(s, property)
    if (owner !== player.id && amount === 0 && getRent(s, property) > 0) {
      say(s, `${nameOf(s, owner)} collects no rent in Kharrouba`)
    }
    if (owner !== player.id && amount > 0) {
      s.spaceAction = { kind: 'RENT', property, owner, amount }
      s.phase = 'SPACE_ACTION'
      return
    }
  }
  finishSpace(s)
}

function finishSpace(s: GameState): void {
  s.spaceAction = null
  if (s.tripPending) {
    s.tripPending = false
    const target = nextUnownedProperty(s)
    if (target !== null) {
      startMove(s, target)
      return
    }
  }
  s.phase = 'TURN_END'
}

function nextUnownedProperty(s: GameState): number | null {
  const { position } = getPlayer(s, s.currentPlayer)
  for (let step = 1; step < BOARD.length; step++) {
    const index = (position + step) % BOARD.length
    if (isProperty(index) && getPropertyState(s, index).owner === null) return index
  }
  return null
}

// ---------------------------------------------------------------- cards

function chargeOthers(s: GameState, amount: number): void {
  for (const other of opponentsInTurnOrder(s)) {
    s.debts.push({ from: other, to: s.currentPlayer, amount })
  }
}

function opponentsInTurnOrder(s: GameState): PlayerId[] {
  return s.players
    .map((_, offset) => (s.currentPlayer + offset) % s.players.length)
    .filter((id) => id !== s.currentPlayer && !getPlayer(s, id).bankrupt)
}

function resolveCard(s: GameState, deck: DeckName, cardId: string): void {
  const player = getPlayer(s, s.currentPlayer)
  const { effect, title } = getCard(cardId)
  say(s, `${player.name} draws ${title}`)
  s.spaceAction = null

  if (effect.type === 'JAIL_FREE') {
    player.jailCards.push({ deck, cardId })
    finishSpace(s)
    return
  }
  s.decks[deck].push(cardId)

  switch (effect.type) {
    case 'GO_TO_JAIL':
      sendToJail(s)
      return
    case 'MOVE_TO':
      startMove(s, effect.space)
      return
    case 'COLLECT':
      credit(s, player.id, effect.amounts[player.tier])
      break
    case 'ROLL_TO_COLLECT': {
      const roll = nextDice(s)
      const target = effect.targets[player.tier]
      const success = target === 'DOUBLES' ? roll[0] === roll[1] : roll[0] + roll[1] >= target
      s.cardRoll = roll
      say(s, `${player.name} rolls ${roll[0]} + ${roll[1]}: ${success ? 'success' : 'no luck'}`)
      if (success) credit(s, player.id, effect.amount)
      break
    }
    case 'PAY':
      s.debts.push({ from: player.id, to: 'BANK', amount: effect.amounts[player.tier] })
      break
    case 'PAY_PER_BUILDING': {
      const amount = ownedBy(s, player.id).reduce((sum, index) => {
        const { buildings } = getPropertyState(s, index)
        return sum + (buildings === HOTEL_LEVEL ? effect.hotel : buildings * effect.house)
      }, 0)
      if (amount > 0) s.debts.push({ from: player.id, to: 'BANK', amount })
      break
    }
    case 'COLLECT_FROM_EACH':
      chargeOthers(s, effect.amounts[player.tier])
      break
    case 'PAY_EACH':
      for (const other of opponentsInTurnOrder(s)) {
        s.debts.push({ from: player.id, to: other, amount: effect.amounts[player.tier] })
      }
      break
  }
  settleDebts(s, 'FINISH_SPACE')
}

function resolveFortune(s: GameState): void {
  const cardId = s.pendingFortune
  if (cardId === null) return
  const player = getPlayer(s, s.currentPlayer)
  const { effect, timing, title } = getFortuneCard(cardId)
  s.pendingFortune = null

  if (timing === 'KEEP') {
    player.fortuneCards.push(cardId)
    say(s, `${player.name} keeps a Fortune card`)
    enterSpaceAction(s)
    return
  }

  s.fortuneDiscard.push(cardId)
  say(s, `${player.name} uses Fortune card ${title}`)
  if (effect.type === 'COLLECT') credit(s, player.id, effect.amount)
  else if (effect.type === 'PAY') s.debts.push({ from: player.id, to: 'BANK', amount: effect.amount })
  else if (effect.type === 'COLLECT_FROM_EACH') chargeOthers(s, effect.amount)
  else if (effect.type === 'HALF_PRICE') s.halfPrice = true
  else if (effect.type === 'TAKE_A_TRIP') s.tripPending = true
  settleDebts(s, 'SPACE_ACTION')
}

function playFortune(
  s: GameState,
  actor: PlayerId,
  cardId: string,
  take: number | undefined,
  give: number | undefined,
): boolean {
  const player = getPlayer(s, actor)
  if (!player.fortuneCards.includes(cardId)) return false
  const { effect, title } = getFortuneCard(cardId)
  const discard = () => {
    player.fortuneCards = player.fortuneCards.filter((held) => held !== cardId)
    s.fortuneDiscard.push(cardId)
    say(s, `${player.name} plays ${title}`)
  }

  switch (effect.type) {
    case 'COLLECT':
      if (s.phase === 'ROLLING' || s.phase === 'MOVING') return false
      discard()
      credit(s, actor, effect.amount)
      if (s.phase === 'DEBT') settleDebts(s, s.resume)
      return true

    case 'JUST_SAY_NO':
      if (s.phase === 'TRADE' && s.trade?.forced) {
        discard()
        closeTrade(s, s.trade)
        return true
      }
      if (s.phase === 'SPACE_ACTION' && s.spaceAction?.kind === 'RENT') {
        discard()
        finishSpace(s)
        return true
      }
      return false

    case 'SLY_DEAL':
    case 'FORCED_DEAL': {
      if (s.phase !== 'PRE_ROLL' && s.phase !== 'TURN_END') return false
      if (take === undefined || !canBeTaken(s, actor, take)) return false
      const swap = effect.type === 'FORCED_DEAL'
      if (swap && (give === undefined || !canTransfer(s, actor, give))) return false
      const owner = getPropertyState(s, take).owner as PlayerId
      discard()
      const trade: Trade = {
        from: actor,
        to: owner,
        give: { cash: 0, properties: swap && give !== undefined ? [give] : [], jailCards: 0 },
        get: { cash: 0, properties: [take], jailCards: 0 },
        forced: true,
        returnPhase: s.phase,
      }
      const canRefuse = getPlayer(s, owner).fortuneCards.some(
        (held) => getFortuneCard(held).effect.type === 'JUST_SAY_NO',
      )
      if (canRefuse) {
        s.trade = trade
        s.phase = 'TRADE'
      } else {
        executeTrade(s, trade)
      }
      return true
    }

    default:
      return false
  }
}

// ---------------------------------------------------------------- auctions and trades

function startAuction(s: GameState, property: number): void {
  s.spaceAction = null
  s.auction = {
    property,
    highBid: 0,
    highBidder: null,
    bidders: [s.currentPlayer, ...opponentsInTurnOrder(s)],
  }
  s.phase = 'AUCTION'
  say(s, `${propertyAt(property).name} goes to auction`)
  continueAuction(s)
}

/** Drops anyone who can't afford the next bid, then closes the auction if nobody is left to raise. */
function continueAuction(s: GameState): void {
  const { auction } = s
  if (!auction) return
  const { property, highBid, highBidder } = auction
  const minimum = minimumBid(s)
  auction.bidders = auction.bidders.filter(
    (id) => id === highBidder || getPlayer(s, id).cash >= minimum,
  )
  if (auction.bidders.some((id) => id !== highBidder)) return

  s.auction = null
  if (highBidder === null) {
    say(s, `Nobody bids on ${propertyAt(property).name}`)
  } else {
    getPlayer(s, highBidder).cash -= highBid
    getPropertyState(s, property).owner = highBidder
    say(s, `${nameOf(s, highBidder)} wins ${propertyAt(property).name} for ${money(highBid)}`)
  }
  finishSpace(s)
}

function executeTrade(s: GameState, { from, to, give, get }: Trade): void {
  for (const index of give.properties) getPropertyState(s, index).owner = to
  for (const index of get.properties) getPropertyState(s, index).owner = from
  const proposer = getPlayer(s, from)
  const partner = getPlayer(s, to)
  const given = proposer.jailCards.splice(0, give.jailCards)
  const received = partner.jailCards.splice(0, get.jailCards)
  proposer.jailCards.push(...received)
  partner.jailCards.push(...given)
  say(s, `${proposer.name} and ${partner.name} complete a deal`)

  // Only the difference changes hands, so neither side wins on a momentary balance.
  const net = give.cash - get.cash
  const [payer, payee] = net >= 0 ? [proposer, partner] : [partner, proposer]
  payer.cash -= Math.abs(net)
  credit(s, payee.id, Math.abs(net))
}

function closeTrade(s: GameState, trade: Trade): void {
  s.trade = null
  s.phase = trade.returnPhase
  if (s.phase === 'DEBT') settleDebts(s, s.resume)
}

function isEmpty(side: TradeSide): boolean {
  return side.cash === 0 && side.properties.length === 0 && side.jailCards === 0
}

// ---------------------------------------------------------------- wrap-up

function endGame(s: GameState): void {
  s.phase = 'GAME_OVER'
  s.movement = null
  s.pendingFortune = null
  s.spaceAction = null
  s.auction = null
  s.trade = null
  s.buildReturn = null
  s.debts = []
  s.resume = null
  if (s.winner !== null) say(s, `${nameOf(s, s.winner)} wins!`)
}

function nameOf(s: GameState, id: PlayerId): string {
  return getPlayer(s, id).name
}

/** Half, rounded up to the smallest bill. */
function halfOf(price: number): number {
  return Math.ceil(price / 2_000) * 1_000
}

function money(amount: number): string {
  return `M${amount / 1_000}k`
}

function say(s: GameState, message: string): void {
  s.log.push({ id: (s.log.at(-1)?.id ?? 0) + 1, text: message })
}
