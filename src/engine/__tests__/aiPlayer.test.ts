import { describe, expect, it } from 'vitest'
import { chooseAiAction, isAiTurn } from '../aiPlayer.ts'
import { FORTUNE_CARDS } from '../cards.ts'
import { gameReducer } from '../gameReducer.ts'
import { createGame } from '../setup.ts'
import type { GameState } from '../types.ts'
import {
  BARGAIN_ROW, FORTUNE_VALLEY, give, HARBOR_WALK, landOn, MOTOR_DRIVE, newGame, PLATINUM_POINT,
  player, property, run,
} from './helpers.ts'

/** Things that must hold after every single action. */
function checkInvariants(state: GameState): void {
  const problems: string[] = []
  for (const p of state.players) {
    if (p.cash < 0 || p.cash % 1_000 !== 0) problems.push(`${p.name} has ${p.cash}`)
    if (p.cash >= 1_000_000 && state.winner !== p.id) problems.push(`${p.name} should have won`)
  }
  const properties = Object.values(state.properties)
  const houses = properties.reduce((n, p) => n + (p.buildings < 5 ? p.buildings : 0), 0)
  const hotels = properties.filter((p) => p.buildings === 5).length
  if (houses + state.houses !== 32 || hotels + state.hotels !== 12) problems.push('building count')

  if (state.phase !== 'GAME_OVER') {
    const fortunes =
      properties.filter((p) => p.fortuneCard !== null).length +
      state.players.reduce((n, p) => n + p.fortuneCards.length, 0) +
      state.fortuneDiscard.length +
      (state.pendingFortune === null ? 0 : 1)
    if (fortunes !== FORTUNE_CARDS.length) problems.push(`${fortunes} Fortune cards`)
    const cards =
      state.decks.CHANCE.length +
      state.decks.LIFESTYLE.length +
      state.players.reduce((n, p) => n + p.jailCards.length, 0) +
      (state.spaceAction?.kind === 'CARD' ? 1 : 0)
    if (cards !== 28) problems.push(`${cards} deck cards`)
  }
  if (problems.length > 0) throw new Error(`Turn ${state.turn}: ${problems.join(', ')}`)
}

function playOut(playerCount: number, seed: number, cash?: number): GameState {
  const names = ['Ada', 'Bot', 'Cy', 'Dot'].slice(0, playerCount)
  let state = createGame(names.map((name) => ({ name, isAI: true })), seed, cash)
  for (let step = 0; step < 20_000; step++) {
    if (state.phase === 'GAME_OVER') return state
    const action = chooseAiAction(state)
    const next = gameReducer(state, action)
    if (next === state) throw new Error(`AI chose illegal ${JSON.stringify(action)} in ${state.phase}`)
    checkInvariants(next)
    state = next
  }
  throw new Error(`Game ${seed} never finished (turn ${state.turn})`)
}

describe('AI self-play', () => {
  it.each([2, 3, 4])('finishes 25 legal games with %i players', (count) => {
    for (let seed = 1; seed <= 25; seed++) {
      const { winner } = playOut(count, seed)
      expect(winner).not.toBeNull()
    }
  })

  it.each([100_000, 750_000])('finishes legal games that start with %i', (cash) => {
    for (let seed = 1; seed <= 15; seed++) expect(playOut(3, seed, cash).winner).not.toBeNull()
  })

  it('is deterministic', () => {
    expect(playOut(3, 99)).toEqual(playOut(3, 99))
  })
})

describe('AI decisions', () => {
  it('knows when it is a bot\'s turn', () => {
    const state = newGame()
    expect(isAiTurn(state)).toBe(false)
    player(state, 0).isAI = true
    expect(isAiTurn(state)).toBe(true)
  })

  it('sells its cities once that wins the game, and not before', () => {
    const state = newGame()
    give(state, 0, FORTUNE_VALLEY)
    player(state, 0).cash = 860_000
    expect(chooseAiAction(state).type).toBe('ROLL_DICE')
    player(state, 0).cash = 880_000
    expect(chooseAiAction(state)).toEqual({ type: 'SELL_PROPERTY', property: FORTUNE_VALLEY })
  })

  it('never depends on hidden information', () => {
    const state = newGame()
    give(state, 1, HARBOR_WALK)
    const peek = structuredClone(state)
    peek.rng = 12345
    peek.decks.CHANCE.reverse()
    player(peek, 1).fortuneCards = ['NO-1']
    property(peek, MOTOR_DRIVE).fortuneCard = 'TRIP-1'
    expect(chooseAiAction(peek)).toEqual(chooseAiAction(state))
  })

  it('upgrades early but saves its cash near the million', () => {
    const state = landOn(newGame(), 0)
    expect(chooseAiAction(state)).toEqual({ type: 'CHOOSE_UPGRADE', upgrade: true })
    player(state, 0).cash = 900_000
    expect(chooseAiAction(state)).toEqual({ type: 'CHOOSE_UPGRADE', upgrade: false })
  })

  it('buys what it can afford and auctions what it cannot', () => {
    const state = landOn(newGame(), HARBOR_WALK)
    expect(chooseAiAction(state).type).toBe('BUY_PROPERTY')
    player(state, 0).cash = 30_000
    expect(chooseAiAction(state).type).toBe('DECLINE_PROPERTY')
  })

  it('bids more to complete a set than for a lone property', () => {
    const highestBid = (owned: number[]) => {
      const state = newGame()
      give(state, 0, ...owned)
      const auction = run(landOn(state, FORTUNE_VALLEY), { type: 'DECLINE_PROPERTY' })
      let highBid = 0
      for (let bid = 0; bid < 372_000; bid += 1_000) {
        if (!auction.auction) break
        auction.auction.highBid = bid
        if (chooseAiAction(auction).type === 'BID') highBid = bid + 1_000
      }
      return highBid
    }
    expect(highestBid([])).toBeGreaterThan(100_000)
    expect(highestBid([PLATINUM_POINT])).toBeGreaterThan(highestBid([]))
  })

  it('builds on a full set', () => {
    const state = newGame()
    give(state, 0, MOTOR_DRIVE, BARGAIN_ROW)
    expect(chooseAiAction(state).type).toBe('OPEN_BUILD')
    expect(chooseAiAction(run(state, { type: 'OPEN_BUILD' })).type).toBe('BUILD')
  })

  it('offers a trade for the last piece of a set that another AI accepts', () => {
    const state = newGame(3)
    give(state, 0, MOTOR_DRIVE)
    give(state, 1, BARGAIN_ROW)
    const offer = chooseAiAction(state)
    expect(offer).toMatchObject({ type: 'PROPOSE_TRADE', to: 1, get: { properties: [BARGAIN_ROW] } })
    const proposed = run(state, offer)
    expect(chooseAiAction(proposed)).toEqual({ type: 'RESPOND_TRADE', accept: true })
  })

  it('refuses lopsided trades and any that hand over the win', () => {
    const state = newGame()
    give(state, 1, FORTUNE_VALLEY)
    const respond = (cash: number, rivalCash = 372_000) => {
      const ready = structuredClone(state)
      player(ready, 0).cash = rivalCash
      const offered = run(ready, {
        type: 'PROPOSE_TRADE',
        to: 1,
        give: { cash: 0, properties: [], jailCards: 0 },
        get: { cash, properties: cash ? [] : [FORTUNE_VALLEY], jailCards: 0 },
      })
      return chooseAiAction(offered)
    }
    expect(respond(0)).toEqual({ type: 'RESPOND_TRADE', accept: false })
    expect(respond(1_000, 999_000)).toEqual({ type: 'RESPOND_TRADE', accept: false })
  })

  it('refuses painful rent with Not Today but pays small rents', () => {
    const state = newGame()
    player(state, 0).fortuneCards = ['NO-1']
    give(state, 1, FORTUNE_VALLEY, HARBOR_WALK)
    expect(chooseAiAction(landOn(state, FORTUNE_VALLEY)).type).toBe('PLAY_FORTUNE')
    expect(chooseAiAction(landOn(state, HARBOR_WALK)).type).toBe('PAY_RENT')
  })

  it('plays Secret Stash the moment it wins', () => {
    const state = newGame()
    Object.assign(player(state, 0), { cash: 950_000, fortuneCards: ['STASH-1'] })
    expect(run(state, chooseAiAction(state)).winner).toBe(0)
  })
})
