import { describe, expect, it } from 'vitest'
import {
  BARGAIN_ROW, expectRejected, FORTUNE_VALLEY, give, HARBOR_WALK, landOn, MOTOR_DRIVE, newGame,
  PLATINUM_POINT, player, property, run,
} from './helpers.ts'

const landWithFortune = (cardId: string, target = HARBOR_WALK) => {
  const state = newGame(3)
  property(state, target).fortuneCard = cardId
  return landOn(state, target)
}

describe('drawing Fortune cards', () => {
  it('picks the card up on the first landing only', () => {
    let state = landWithFortune('STASH-1')
    expect(state).toMatchObject({ phase: 'FORTUNE_RESOLUTION', pendingFortune: 'STASH-1' })
    expect(property(state, HARBOR_WALK).fortuneCard).toBeNull()

    state = run(state, { type: 'RESOLVE_FORTUNE' }, { type: 'BUY_PROPERTY' }, { type: 'END_TURN' })
    expect(landOn(state, HARBOR_WALK).phase).toBe('SPACE_ACTION')
  })

  it('resolves a use-now card before the buy decision', () => {
    const state = run(landWithFortune('WINDFALL-1'), { type: 'RESOLVE_FORTUNE' })
    expect(player(state, 0)).toMatchObject({ cash: 402_000, fortuneCards: [] })
    expect(state.fortuneDiscard).toEqual(['WINDFALL-1'])
    expect(state).toMatchObject({ phase: 'SPACE_ACTION', spaceAction: { kind: 'BUY' } })
  })

  it('keeps a keep-until-needed card in hand, then offers the property', () => {
    const state = run(landWithFortune('NO-1'), { type: 'RESOLVE_FORTUNE' })
    expect(player(state, 0).fortuneCards).toEqual(['NO-1'])
    expect(state.spaceAction).toMatchObject({ kind: 'BUY', property: HARBOR_WALK })
  })

  it('collects from every other player', () => {
    const state = run(landWithFortune('TOAST-1'), { type: 'RESOLVE_FORTUNE' })
    expect(state.players.map((p) => p.cash)).toEqual([392_000, 362_000, 362_000])
  })

  it('halves this price only, rounded up to a whole M1k bill', () => {
    const state = run(landWithFortune('BARGAIN-1'), { type: 'RESOLVE_FORTUNE' })
    expect(state.spaceAction).toMatchObject({ kind: 'BUY', price: 13_000 })
    expect(state.halfPrice).toBe(false)
  })

  it('Weekend Away buys here first, then moves to the next unowned property', () => {
    const start = newGame()
    property(start, HARBOR_WALK).fortuneCard = 'TRIP-1'
    give(start, 1, 6)
    let state = run(landOn(start, HARBOR_WALK), { type: 'RESOLVE_FORTUNE' }, { type: 'BUY_PROPERTY' })
    expect(property(state, HARBOR_WALK).owner).toBe(0)
    expect(state.phase).toBe('MOVING')
    state = run(state, { type: 'ADVANCE' })
    expect(state.spaceAction).toMatchObject({ kind: 'BUY', property: 7 })
    expect(run(state, { type: 'BUY_PROPERTY' }).phase).toBe('TURN_END')
  })

  it('Weekend Away pays the salary when it wraps past GO', () => {
    const start = newGame()
    property(start, FORTUNE_VALLEY).fortuneCard = 'TRIP-1'
    const state = run(
      landOn(start, FORTUNE_VALLEY),
      { type: 'RESOLVE_FORTUNE' },
      { type: 'BUY_PROPERTY' },
      { type: 'ADVANCE' },
    )
    expect(state.phase).toBe('PASSING_GO_UPGRADE')
    expect(player(state, 0)).toMatchObject({ position: MOTOR_DRIVE, cash: 372_000 - 170_000 + 150_000 })
  })
})

describe('playing held Fortune cards', () => {
  const holding = (id: number, cardId: string) => {
    const state = newGame()
    player(state, id).fortuneCards = [cardId]
    return state
  }

  it('Secret Stash pays out once, and can win the game', () => {
    const state = holding(0, 'STASH-1')
    const next = run(state, { type: 'PLAY_FORTUNE', cardId: 'STASH-1' })
    expect(player(next, 0)).toMatchObject({ cash: 422_000, fortuneCards: [] })
    expectRejected(next, { type: 'PLAY_FORTUNE', cardId: 'STASH-1' })

    player(state, 0).cash = 950_000
    expect(run(state, { type: 'PLAY_FORTUNE', cardId: 'STASH-1' }).winner).toBe(0)
  })

  it('Not Today cancels rent but cannot be played at random', () => {
    const state = holding(0, 'NO-1')
    give(state, 1, FORTUNE_VALLEY)
    expectRejected(state, { type: 'PLAY_FORTUNE', cardId: 'NO-1' })
    const next = run(landOn(state, FORTUNE_VALLEY), { type: 'PLAY_FORTUNE', cardId: 'NO-1' })
    expect(next.players.map((p) => p.cash)).toEqual([372_000, 372_000])
    expect(next.phase).toBe('TURN_END')
  })

  it('Quiet Takeover takes a property, but never from a full set', () => {
    const state = holding(0, 'SLY-1')
    give(state, 1, HARBOR_WALK, MOTOR_DRIVE, BARGAIN_ROW)
    expectRejected(state, { type: 'PLAY_FORTUNE', cardId: 'SLY-1', take: MOTOR_DRIVE })
    const next = run(state, { type: 'PLAY_FORTUNE', cardId: 'SLY-1', take: HARBOR_WALK })
    expect(property(next, HARBOR_WALK).owner).toBe(0)
    expect(next.phase).toBe('PRE_ROLL')
  })

  it('Straight Swap swaps two properties', () => {
    const state = holding(0, 'FORCED-1')
    give(state, 0, MOTOR_DRIVE)
    give(state, 1, PLATINUM_POINT)
    expectRejected(state, { type: 'PLAY_FORTUNE', cardId: 'FORCED-1', take: PLATINUM_POINT })
    const next = run(state, { type: 'PLAY_FORTUNE', cardId: 'FORCED-1', take: PLATINUM_POINT, give: MOTOR_DRIVE })
    expect(property(next, PLATINUM_POINT).owner).toBe(0)
    expect(property(next, MOTOR_DRIVE).owner).toBe(1)
  })

  it('lets the victim cancel a deal with Not Today, but not simply decline', () => {
    const state = holding(0, 'SLY-1')
    player(state, 1).fortuneCards = ['NO-1']
    give(state, 1, HARBOR_WALK)
    const played = run(state, { type: 'PLAY_FORTUNE', cardId: 'SLY-1', take: HARBOR_WALK })
    expect(played.phase).toBe('TRADE')
    expectRejected(played, { type: 'RESPOND_TRADE', accept: false })

    const refused = run(played, { type: 'PLAY_FORTUNE', cardId: 'NO-1' })
    expect(property(refused, HARBOR_WALK).owner).toBe(1)
    expect(refused.phase).toBe('PRE_ROLL')
    expect(refused.fortuneDiscard).toEqual(['SLY-1', 'NO-1'])

    const accepted = run(played, { type: 'RESPOND_TRADE', accept: true })
    expect(property(accepted, HARBOR_WALK).owner).toBe(0)
  })
})
