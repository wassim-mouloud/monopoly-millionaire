import { describe, expect, it } from 'vitest'
import { getActivePlayer, getRent } from '../rules.ts'
import type { GameState, TradeSide } from '../types.ts'
import {
  BARGAIN_ROW, expectRejected, FORTUNE_VALLEY, give, HARBOR_WALK, landOn, MOTOR_DRIVE, newGame,
  PLATINUM_POINT, player, property, run,
} from './helpers.ts'

const side = (partial: Partial<TradeSide> = {}): TradeSide => ({
  cash: 0,
  properties: [],
  jailCards: 0,
  ...partial,
})

describe('rent', () => {
  it('charges base rent, doubled for an unimproved full set', () => {
    const state = newGame()
    give(state, 1, FORTUNE_VALLEY)
    expect(getRent(state, FORTUNE_VALLEY)).toBe(65_000)
    give(state, 1, PLATINUM_POINT)
    expect(getRent(state, FORTUNE_VALLEY)).toBe(130_000)
  })

  it.each([
    [1, 160_000],
    [2, 250_000],
    [3, 370_000],
    [4, 430_000],
    [5, 550_000],
  ])('with %i buildings charges the printed rent, not doubled', (buildings, rent) => {
    const state = newGame()
    give(state, 1, FORTUNE_VALLEY, PLATINUM_POINT)
    property(state, FORTUNE_VALLEY).buildings = buildings
    expect(getRent(state, FORTUNE_VALLEY)).toBe(rent)
  })

  it('keeps an unimproved property doubled while its neighbor has houses', () => {
    const state = newGame()
    give(state, 1, FORTUNE_VALLEY, PLATINUM_POINT)
    property(state, FORTUNE_VALLEY).buildings = 1
    expect(getRent(state, PLATINUM_POINT)).toBe(116_000)
  })

  it('is zero when unowned or mortgaged, and landing there just ends the move', () => {
    const state = newGame()
    expect(getRent(state, FORTUNE_VALLEY)).toBe(0)
    give(state, 1, FORTUNE_VALLEY)
    property(state, FORTUNE_VALLEY).mortgaged = true
    expect(getRent(state, FORTUNE_VALLEY)).toBe(0)
    expect(landOn(state, FORTUNE_VALLEY).phase).toBe('TURN_END')
  })

  it('moves the money from tenant to owner, and nothing on your own property', () => {
    const state = newGame()
    give(state, 1, FORTUNE_VALLEY)
    const paid = run(landOn(state, FORTUNE_VALLEY), { type: 'PAY_RENT' })
    expect(paid.players.map((p) => p.cash)).toEqual([307_000, 437_000])
    give(state, 0, FORTUNE_VALLEY)
    expect(landOn(state, FORTUNE_VALLEY).phase).toBe('TURN_END')
  })
})

describe('auctions', () => {
  const auction = (setup: (state: GameState) => void = () => {}) => {
    const state = newGame(3)
    setup(state)
    return run(landOn(state, HARBOR_WALK), { type: 'DECLINE_PROPERTY' })
  }

  it('opens at M1k and includes the player who declined', () => {
    const state = auction()
    expect(state.phase).toBe('AUCTION')
    expect(state.auction?.bidders).toEqual([0, 1, 2])
    expectRejected(state, { type: 'BID', amount: 0 })
    expectRejected(state, { type: 'BID', amount: 999 })
    expect(run(state, { type: 'BID', amount: 1_000 }).auction?.highBid).toBe(1_000)
  })

  it('rotates bidders and sells to the last one standing', () => {
    let state = run(auction(), { type: 'BID', amount: 1_000 })
    expect(getActivePlayer(state)).toBe(1)
    state = run(state, { type: 'BID', amount: 5_000 }, { type: 'PASS_BID' })
    expect(getActivePlayer(state)).toBe(0)
    expectRejected(state, { type: 'BID', amount: 5_000 })
    state = run(state, { type: 'BID', amount: 8_000 }, { type: 'PASS_BID' })
    expect(property(state, HARBOR_WALK).owner).toBe(0)
    expect(state.players.map((p) => p.cash)).toEqual([364_000, 372_000, 372_000])
    expect(state).toMatchObject({ phase: 'TURN_END', auction: null, currentPlayer: 0 })
  })

  it('lets the last remaining player open the bidding', () => {
    const state = run(auction(), { type: 'PASS_BID' }, { type: 'PASS_BID' })
    expect(getActivePlayer(state)).toBe(2)
    expect(property(run(state, { type: 'BID', amount: 1_000 }), HARBOR_WALK).owner).toBe(2)
  })

  it('leaves the property unowned if everyone passes', () => {
    const state = run(auction(), { type: 'PASS_BID' }, { type: 'PASS_BID' }, { type: 'PASS_BID' })
    expect(property(state, HARBOR_WALK).owner).toBeNull()
    expect(state.phase).toBe('TURN_END')
  })

  it('rejects bids beyond a bidder\'s cash and skips players priced out', () => {
    const state = auction((s) => {
      player(s, 0).cash = 10_000
      player(s, 1).cash = 5_000
    })
    expectRejected(state, { type: 'BID', amount: 11_000 })
    expect(run(state, { type: 'BID', amount: 5_000 }).auction?.bidders).toEqual([2, 0])
  })

  it('lets a jailed player bid, but not a bankrupt one', () => {
    const state = auction((s) => {
      player(s, 1).inJail = true
      player(s, 2).bankrupt = true
    })
    expect(state.auction?.bidders).toEqual([0, 1])
  })
})

describe('building', () => {
  const builder = () => {
    const state = newGame()
    give(state, 0, MOTOR_DRIVE, BARGAIN_ROW)
    return run(state, { type: 'OPEN_BUILD' })
  }

  it('returns to the phase it was opened from', () => {
    expect(run(builder(), { type: 'CLOSE_BUILD' }).phase).toBe('PRE_ROLL')
  })

  it('needs the full set, unmortgaged', () => {
    const partial = newGame()
    give(partial, 0, MOTOR_DRIVE)
    expectRejected(run(partial, { type: 'OPEN_BUILD' }), { type: 'BUILD', property: MOTOR_DRIVE })

    const state = builder()
    property(state, BARGAIN_ROW).mortgaged = true
    expectRejected(state, { type: 'BUILD', property: MOTOR_DRIVE })
  })

  it('must be even across the set', () => {
    const state = run(builder(), { type: 'BUILD', property: MOTOR_DRIVE })
    expect(player(state, 0).cash).toBe(362_000)
    expectRejected(state, { type: 'BUILD', property: MOTOR_DRIVE })
    run(state, { type: 'BUILD', property: BARGAIN_ROW }, { type: 'BUILD', property: MOTOR_DRIVE })
  })

  it('swaps four houses for a hotel, then stops', () => {
    let state = builder()
    for (let level = 0; level < 5; level++) {
      state = run(state, { type: 'BUILD', property: MOTOR_DRIVE }, { type: 'BUILD', property: BARGAIN_ROW })
      if (level === 3) expect(state.houses).toBe(24)
    }
    expect(property(state, MOTOR_DRIVE).buildings).toBe(5)
    expect(state).toMatchObject({ houses: 32, hotels: 10 })
    expectRejected(state, { type: 'BUILD', property: MOTOR_DRIVE })
  })

  it('stops when the bank runs out of houses', () => {
    const state = builder()
    state.houses = 0
    expectRejected(state, { type: 'BUILD', property: MOTOR_DRIVE })
  })
})

describe('debt, mortgages and bankruptcy', () => {
  /** Player 0 owes M65k rent with M10k in hand. */
  const inDebt = (setup: (state: GameState) => void = () => {}) => {
    const state = newGame(3)
    give(state, 1, FORTUNE_VALLEY)
    player(state, 0).cash = 10_000
    setup(state)
    return run(landOn(state, FORTUNE_VALLEY), { type: 'PAY_RENT' })
  }

  it('only allows mortgaging while unable to pay', () => {
    const state = newGame()
    give(state, 0, PLATINUM_POINT)
    expectRejected(state, { type: 'MORTGAGE', property: PLATINUM_POINT })
    expectRejected(run(state, { type: 'OPEN_BUILD' }), { type: 'MORTGAGE', property: PLATINUM_POINT })
  })

  it('mortgages to cover a debt, then finishes the turn', () => {
    const state = inDebt((s) => give(s, 0, PLATINUM_POINT))
    expect(state.phase).toBe('DEBT')
    expectRejected(state, { type: 'DECLARE_BANKRUPTCY' })
    const paid = run(state, { type: 'MORTGAGE', property: PLATINUM_POINT })
    expect(property(paid, PLATINUM_POINT).mortgaged).toBe(true)
    expect(paid.players.map((p) => p.cash)).toEqual([5_000, 437_000, 372_000])
    expect(paid.phase).toBe('TURN_END')
  })

  it('sells a city to the bank for 75%, on your own turn only', () => {
    const state = newGame()
    give(state, 0, FORTUNE_VALLEY)
    give(state, 1, PLATINUM_POINT)
    expectRejected(state, { type: 'SELL_PROPERTY', property: PLATINUM_POINT })
    const sold = run(state, { type: 'SELL_PROPERTY', property: FORTUNE_VALLEY })
    expect(property(sold, FORTUNE_VALLEY).owner).toBeNull()
    expect(player(sold, 0).cash).toBe(372_000 + 128_000)
    expect(sold.phase).toBe('PRE_ROLL')
    expect(landOn(sold, FORTUNE_VALLEY).spaceAction).toMatchObject({ kind: 'BUY', property: FORTUNE_VALLEY })
    expectRejected(run(state, { type: 'ROLL_DICE' }), { type: 'SELL_PROPERTY', property: FORTUNE_VALLEY })
  })

  it('takes the mortgage off the sale price', () => {
    const state = newGame()
    give(state, 0, FORTUNE_VALLEY)
    property(state, FORTUNE_VALLEY).mortgaged = true
    const sold = run(state, { type: 'SELL_PROPERTY', property: FORTUNE_VALLEY })
    expect(player(sold, 0).cash).toBe(372_000 + 128_000 - 65_000)
    expect(property(sold, FORTUNE_VALLEY)).toMatchObject({ owner: null, mortgaged: false })
  })

  it('sells the buildings of a color before any of its cities', () => {
    const state = newGame()
    give(state, 0, MOTOR_DRIVE, BARGAIN_ROW)
    property(state, MOTOR_DRIVE).buildings = 1
    expectRejected(state, { type: 'SELL_PROPERTY', property: BARGAIN_ROW })
    const sold = run(
      state,
      { type: 'SELL_BUILDING', property: MOTOR_DRIVE },
      { type: 'SELL_PROPERTY', property: BARGAIN_ROW },
    )
    expect(player(sold, 0).cash).toBe(372_000 + 5_000 + 11_000)
  })

  it('wins on the spot when a sale reaches the million', () => {
    const state = newGame()
    give(state, 0, FORTUNE_VALLEY)
    player(state, 0).cash = 900_000
    const sold = run(state, { type: 'SELL_PROPERTY', property: FORTUNE_VALLEY })
    expect(sold).toMatchObject({ phase: 'GAME_OVER', winner: 0, winReason: 'MILLION' })
  })

  it('pays a debt by selling a city', () => {
    const state = inDebt((s) => give(s, 0, PLATINUM_POINT))
    const paid = run(state, { type: 'SELL_PROPERTY', property: PLATINUM_POINT })
    expect(property(paid, PLATINUM_POINT).owner).toBeNull()
    expect(player(paid, 0).cash).toBe(10_000 + 116_000 - 65_000)
    expect(paid.phase).toBe('TURN_END')
  })

  it('unmortgages at face value, without interest', () => {
    const state = newGame()
    give(state, 0, FORTUNE_VALLEY)
    property(state, FORTUNE_VALLEY).mortgaged = true
    const next = run(state, { type: 'OPEN_BUILD' }, { type: 'UNMORTGAGE', property: FORTUNE_VALLEY })
    expect(property(next, FORTUNE_VALLEY).mortgaged).toBe(false)
    expect(player(next, 0).cash).toBe(307_000)
  })

  it('sells buildings evenly for half price, before mortgaging', () => {
    const state = inDebt((s) => {
      give(s, 0, 25, 26, 28)
      property(s, 25).buildings = 2
      property(s, 26).buildings = 1
      property(s, 28).buildings = 1
    })
    expectRejected(state, { type: 'MORTGAGE', property: 25 })
    expectRejected(state, { type: 'SELL_BUILDING', property: 26 })
    const sold = run(state, { type: 'SELL_BUILDING', property: 25 })
    expect(player(sold, 0).cash).toBe(35_000)
    expect(sold.phase).toBe('DEBT')
  })

  it('breaks a hotel back into four houses', () => {
    const state = inDebt((s) => {
      give(s, 0, MOTOR_DRIVE, BARGAIN_ROW)
      property(s, MOTOR_DRIVE).buildings = 5
      property(s, BARGAIN_ROW).buildings = 5
      s.hotels = 10
    })
    const sold = run(state, { type: 'SELL_BUILDING', property: MOTOR_DRIVE })
    expect(property(sold, MOTOR_DRIVE).buildings).toBe(4)
    expect(sold).toMatchObject({ hotels: 11, houses: 28 })
  })

  it('hands everything to the creditor on bankruptcy and plays on', () => {
    const state = inDebt((s) => give(s, 0, MOTOR_DRIVE))
    const next = run(state, { type: 'DECLARE_BANKRUPTCY' })
    expect(player(next, 0)).toMatchObject({ bankrupt: true, cash: 0 })
    expect(property(next, MOTOR_DRIVE).owner).toBe(1)
    expect(player(next, 1).cash).toBe(382_000)
    expect(next).toMatchObject({ phase: 'PRE_ROLL', currentPlayer: 1 })
  })

  it('returns properties to the bank when the bank is the creditor', () => {
    const state = newGame(3)
    player(state, 0).cash = 0
    give(state, 0, MOTOR_DRIVE)
    state.phase = 'SPACE_ACTION'
    state.spaceAction = { kind: 'CARD', deck: 'CHANCE', cardId: 'CH10' }
    const next = run(state, { type: 'RESOLVE_CARD' }, { type: 'DECLARE_BANKRUPTCY' })
    expect(property(next, MOTOR_DRIVE).owner).toBeNull()
  })

  it('makes another player settle their own debt on your turn', () => {
    const state = newGame(3)
    player(state, 1).cash = 0
    state.phase = 'SPACE_ACTION'
    state.spaceAction = { kind: 'CARD', deck: 'CHANCE', cardId: 'CH14' }
    const owing = run(state, { type: 'RESOLVE_CARD' })
    expect(owing).toMatchObject({ phase: 'DEBT', spaceAction: null })
    expect(getActivePlayer(owing)).toBe(1)
    const next = run(owing, { type: 'DECLARE_BANKRUPTCY' })
    expect(player(next, 0).cash).toBe(382_000)
    expect(next).toMatchObject({ phase: 'TURN_END', currentPlayer: 0 })
  })

  it('ends the game when only one player is left', () => {
    const state = newGame()
    give(state, 1, FORTUNE_VALLEY)
    player(state, 0).cash = 0
    const next = run(landOn(state, FORTUNE_VALLEY), { type: 'PAY_RENT' }, { type: 'DECLARE_BANKRUPTCY' })
    expect(next).toMatchObject({ phase: 'GAME_OVER', winner: 1, winReason: 'LAST_STANDING' })
  })
})

describe('trading', () => {
  it('swaps properties, cash and jail cards when accepted', () => {
    const state = newGame()
    give(state, 0, MOTOR_DRIVE)
    give(state, 1, FORTUNE_VALLEY)
    player(state, 1).jailCards = [{ deck: 'CHANCE', cardId: 'CH12' }]
    const offered = run(state, {
      type: 'PROPOSE_TRADE',
      to: 1,
      give: side({ cash: 100_000, properties: [MOTOR_DRIVE] }),
      get: side({ properties: [FORTUNE_VALLEY], jailCards: 1 }),
    })
    expect(offered.phase).toBe('TRADE')
    expect(getActivePlayer(offered)).toBe(1)

    const done = run(offered, { type: 'RESPOND_TRADE', accept: true })
    expect(property(done, FORTUNE_VALLEY).owner).toBe(0)
    expect(property(done, MOTOR_DRIVE).owner).toBe(1)
    expect(done.players.map((p) => p.cash)).toEqual([272_000, 472_000])
    expect(player(done, 0).jailCards).toHaveLength(1)
    expect(done.phase).toBe('PRE_ROLL')

    const declined = run(offered, { type: 'RESPOND_TRADE', accept: false })
    expect(property(declined, FORTUNE_VALLEY).owner).toBe(1)
    expect(declined.phase).toBe('PRE_ROLL')
  })

  it('rejects impossible offers', () => {
    const state = newGame()
    give(state, 0, MOTOR_DRIVE, BARGAIN_ROW)
    property(state, BARGAIN_ROW).buildings = 1
    const propose = (give: TradeSide, get: TradeSide = side(), to = 1) =>
      expectRejected(state, { type: 'PROPOSE_TRADE', to, give, get })
    propose(side())
    propose(side({ cash: 372_001 }))
    propose(side({ cash: -1_000 }))
    propose(side({ jailCards: 1 }))
    propose(side({ properties: [MOTOR_DRIVE] })) // its set has a house
    propose(side(), side({ properties: [FORTUNE_VALLEY] }))
    propose(side({ cash: 1_000 }), side(), 0)
  })

  it('can rescue a player from debt', () => {
    const state = newGame()
    give(state, 1, FORTUNE_VALLEY)
    give(state, 0, HARBOR_WALK)
    player(state, 0).cash = 10_000
    const saved = run(
      landOn(state, FORTUNE_VALLEY),
      { type: 'PAY_RENT' },
      { type: 'PROPOSE_TRADE', to: 1, give: side({ properties: [HARBOR_WALK] }), get: side({ cash: 60_000 }) },
      { type: 'RESPOND_TRADE', accept: true },
    )
    expect(saved.phase).toBe('TURN_END')
    expect(saved.players.map((p) => p.cash)).toEqual([5_000, 377_000])
  })
})
