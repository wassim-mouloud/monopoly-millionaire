import { describe, expect, it } from 'vitest'
import { gameReducer } from '../gameReducer.ts'
import type { Tier } from '../types.ts'
import {
  BARGAIN_ROW, expectRejected, FORTUNE_VALLEY, FREE_PARKING, give, HARBOR_WALK, JAIL, landOn,
  LIFESTYLE_SPACE, MOTOR_DRIVE, newGame, PLATINUM_POINT, player, property, rigDice, rollTo, run,
} from './helpers.ts'

describe('turn flow', () => {
  it('walks PRE_ROLL -> ROLLING -> MOVING -> SPACE_ACTION -> TURN_END -> next player', () => {
    let state = newGame()
    rigDice(state, 1, 2)
    state = run(state, { type: 'ROLL_DICE' })
    expect(state).toMatchObject({ phase: 'ROLLING', dice: [1, 2] })
    state = run(state, { type: 'ADVANCE' })
    expect(state.phase).toBe('MOVING')
    expect(player(state, 0).position).toBe(0)
    state = run(state, { type: 'ADVANCE' })
    expect(state.phase).toBe('SPACE_ACTION')
    expect(player(state, 0).position).toBe(3)
    state = run(state, { type: 'BUY_PROPERTY' })
    expect(state.phase).toBe('TURN_END')
    expect(property(state, 3).owner).toBe(0)
    expect(player(state, 0).cash).toBe(372_000 - 15_000)
    state = run(state, { type: 'END_TURN' })
    expect(state).toMatchObject({ phase: 'PRE_ROLL', currentPlayer: 1, turn: 2 })
  })

  it('never mutates its input and returns the same object for illegal actions', () => {
    const state = newGame()
    const snapshot = structuredClone(state)
    gameReducer(state, { type: 'ROLL_DICE' })
    expect(state).toEqual(snapshot)
    expectRejected(state, { type: 'END_TURN' })
    expectRejected(state, { type: 'BUY_PROPERTY' })
    expectRejected(state, { type: 'BID', amount: 1_000 })
  })

  it('gives another roll after a double', () => {
    let state = newGame()
    player(state, 0).position = 12
    state = run(rollTo(state, 2, 2), { type: 'END_TURN' })
    expect(state).toMatchObject({ phase: 'PRE_ROLL', currentPlayer: 0, doublesCount: 1 })
  })

  it('sends a player to Jail on the third double in a row', () => {
    const state = newGame()
    state.doublesCount = 2
    rigDice(state, 4, 4)
    const next = run(state, { type: 'ROLL_DICE' }, { type: 'ADVANCE' })
    expect(player(next, 0)).toMatchObject({ inJail: true, position: JAIL })
    expect(next).toMatchObject({ phase: 'TURN_END', extraRoll: false })
  })

  it('numbers log entries in order, even after old ones are dropped', () => {
    const state = newGame()
    state.log = Array.from({ length: 200 }, (_, n) => ({ id: n + 1, text: 'old' }))
    const next = run(state, { type: 'ROLL_DICE' })
    expect(next.log).toHaveLength(200)
    expect(next.log.at(-1)?.id).toBe(201)
  })

  it('does nothing on Free Parking', () => {
    const state = landOn(newGame(), FREE_PARKING)
    expect(state.phase).toBe('TURN_END')
    expect(player(state, 0).cash).toBe(372_000)
  })
})

describe('win detection', () => {
  it('ends the game the moment rent reaches exactly M1,000,000', () => {
    const state = newGame()
    give(state, 1, MOTOR_DRIVE)
    player(state, 1).cash = 998_000
    const next = run(landOn(state, MOTOR_DRIVE), { type: 'CHOOSE_UPGRADE', upgrade: false }, { type: 'PAY_RENT' })
    expect(player(next, 1).cash).toBe(1_000_000)
    expect(next).toMatchObject({ phase: 'GAME_OVER', winner: 1, winReason: 'MILLION' })
  })

  it('does not end the game at M999,000', () => {
    const state = newGame()
    give(state, 1, MOTOR_DRIVE)
    player(state, 1).cash = 997_000
    const next = run(landOn(state, MOTOR_DRIVE), { type: 'CHOOSE_UPGRADE', upgrade: false }, { type: 'PAY_RENT' })
    expect(next).toMatchObject({ phase: 'TURN_END', winner: null })
  })

  it('wins on the GO salary before any upgrade is offered', () => {
    const state = newGame()
    player(state, 0).cash = 850_000
    const next = landOn(state, 0)
    expect(next).toMatchObject({ phase: 'GAME_OVER', winner: 0 })
  })

  it('wins on a card payout', () => {
    const state = newGame()
    player(state, 0).cash = 990_000
    player(state, 0).position = 31
    state.decks.LIFESTYLE = ['ML02']
    state.phase = 'SPACE_ACTION'
    state.spaceAction = { kind: 'CARD', deck: 'LIFESTYLE', cardId: 'ML02' }
    expect(run(state, { type: 'RESOLVE_CARD' })).toMatchObject({ phase: 'GAME_OVER', winner: 0 })
  })

  it('stops collecting from other players once the million is reached', () => {
    const state = newGame(3)
    player(state, 0).cash = 990_000
    state.phase = 'SPACE_ACTION'
    state.spaceAction = { kind: 'CARD', deck: 'CHANCE', cardId: 'CH14' }
    const next = run(state, { type: 'RESOLVE_CARD' })
    expect(next.winner).toBe(0)
    expect(player(next, 2).cash).toBe(372_000)
  })

  it('wins on trade cash, but only on the net amount', () => {
    const state = newGame()
    player(state, 0).cash = 900_000
    give(state, 0, MOTOR_DRIVE)
    const offer = (cash: number, back: number) =>
      run(
        state,
        {
          type: 'PROPOSE_TRADE',
          to: 1,
          give: { cash: back, properties: [MOTOR_DRIVE], jailCards: 0 },
          get: { cash, properties: [], jailCards: 0 },
        },
        { type: 'RESPOND_TRADE', accept: true },
      )
    expect(offer(100_000, 0)).toMatchObject({ phase: 'GAME_OVER', winner: 0 })
    expect(offer(100_000, 50_000)).toMatchObject({ phase: 'PRE_ROLL', winner: null })
  })

  it('freezes the finished game', () => {
    const state = newGame()
    player(state, 0).cash = 850_000
    expectRejected(landOn(state, 0), { type: 'ROLL_DICE' })
  })
})

describe('GO and mover upgrades', () => {
  it.each([
    [1, 150_000],
    [3, 200_000],
    [5, 250_000],
  ] as [Tier, number][])('pays a %i★ player M%i', (tier, salary) => {
    const state = newGame()
    player(state, 0).tier = tier
    expect(player(landOn(state, 0), 0).cash).toBe(372_000 + salary)
  })

  it('upgrades 1★ -> 3★ -> 5★, one step per visit, for M50k each', () => {
    let state = newGame()
    state = run(landOn(state, 0), { type: 'CHOOSE_UPGRADE', upgrade: true })
    expect(player(state, 0)).toMatchObject({ tier: 3, cash: 372_000 + 100_000 })
    expect(state.phase).toBe('TURN_END')
    expectRejected(state, { type: 'CHOOSE_UPGRADE', upgrade: true })

    state.phase = 'PRE_ROLL'
    state = run(landOn(state, 0), { type: 'CHOOSE_UPGRADE', upgrade: true })
    expect(player(state, 0)).toMatchObject({ tier: 5, cash: 372_000 + 100_000 + 150_000 })
  })

  it('pays the full salary and keeps the tier when declined', () => {
    const state = run(landOn(newGame(), 0), { type: 'CHOOSE_UPGRADE', upgrade: false })
    expect(player(state, 0)).toMatchObject({ tier: 1, cash: 522_000 })
  })

  it('offers no upgrade at 5★', () => {
    const state = newGame()
    player(state, 0).tier = 5
    expect(landOn(state, 0).phase).toBe('TURN_END')
  })

  it('also applies when passing GO, before the landing space resolves', () => {
    let state = newGame()
    player(state, 0).position = 30
    state = rollTo(state, 2, 3)
    expect(state.phase).toBe('PASSING_GO_UPGRADE')
    expect(player(state, 0).position).toBe(BARGAIN_ROW)
    state = run(state, { type: 'CHOOSE_UPGRADE', upgrade: true })
    expect(state.spaceAction).toMatchObject({ kind: 'BUY', property: BARGAIN_ROW })
  })
})

describe('rent for a player in jail', () => {
  const visit = (jailRent: boolean, inJail: boolean) => {
    const state = newGame()
    state.jailRent = jailRent
    give(state, 1, FORTUNE_VALLEY)
    Object.assign(player(state, 1), { inJail, position: JAIL })
    return landOn(state, FORTUNE_VALLEY)
  }

  it('is due by default', () => {
    expect(newGame().jailRent).toBe(true)
    expect(visit(true, true).spaceAction).toMatchObject({ kind: 'RENT', owner: 1 })
  })

  it('is waived when the table chose so, until they are out', () => {
    const free = visit(false, true)
    expect(free).toMatchObject({ phase: 'TURN_END', spaceAction: null })
    expect(free.log.at(-1)?.text).toBe('Bob collects no rent in Kharrouba')
    expect(free.players.map((one) => one.cash)).toEqual([372_000, 372_000])
    expect(visit(false, false).spaceAction).toMatchObject({ kind: 'RENT', owner: 1 })
  })
})

describe('jail', () => {
  const jailed = () => {
    const state = newGame()
    Object.assign(player(state, 0), { inJail: true, position: JAIL })
    return state
  }

  it('sends the player there from Go To Jail without passing GO', () => {
    const state = landOn(newGame(), 24)
    expect(player(state, 0)).toMatchObject({ inJail: true, position: JAIL, cash: 372_000 })
    expect(state.phase).toBe('TURN_END')
  })

  it('releases on a double, with no extra roll', () => {
    const state = rollTo(jailed(), 4, 4)
    expect(player(state, 0)).toMatchObject({ inJail: false, position: FREE_PARKING })
    expect(state).toMatchObject({ phase: 'TURN_END', extraRoll: false })
  })

  it('releases for M50k or a Get Out of Jail Free card, which returns to its deck', () => {
    const paid = run(jailed(), { type: 'PAY_JAIL_FINE' })
    expect(player(paid, 0)).toMatchObject({ inJail: false, cash: 322_000 })
    expect(paid.phase).toBe('PRE_ROLL')

    const state = jailed()
    state.decks.CHANCE = state.decks.CHANCE.filter((id) => id !== 'CH12')
    player(state, 0).jailCards = [{ deck: 'CHANCE', cardId: 'CH12' }]
    const freed = run(state, { type: 'USE_JAIL_CARD' })
    expect(player(freed, 0)).toMatchObject({ inJail: false, cash: 372_000, jailCards: [] })
    expect(freed.decks.CHANCE.at(-1)).toBe('CH12')
  })

  it('forces the fine and a move after the third failed roll', () => {
    let state = jailed()
    for (const failed of [1, 2]) {
      rigDice(state, 1, 2)
      state = run(state, { type: 'ROLL_DICE' }, { type: 'ADVANCE' })
      expect(state.phase).toBe('TURN_END')
      expect(player(state, 0).jailTurns).toBe(failed)
      state.phase = 'PRE_ROLL'
    }
    state = rollTo(state, 1, 2)
    expect(player(state, 0)).toMatchObject({ inJail: false, position: 11, cash: 322_000 })
  })

  it('still lets a jailed owner collect rent', () => {
    const state = newGame()
    give(state, 1, FORTUNE_VALLEY)
    Object.assign(player(state, 1), { inJail: true, position: JAIL })
    const next = run(landOn(state, FORTUNE_VALLEY), { type: 'PAY_RENT' })
    expect(player(next, 1).cash).toBe(372_000 + 65_000)
  })
})

describe('Chance and Millionaire Lifestyle cards', () => {
  const draw = (cardId: string, tier: Tier = 1) => {
    const state = newGame()
    player(state, 0).tier = tier
    state.decks.LIFESTYLE = [cardId, 'ML07']
    const ready = structuredClone(state)
    player(ready, 0).position = 31
    ready.phase = 'PRE_ROLL'
    return run(rollTo(ready, 1, 2), ...(tier === 5 ? [] : [{ type: 'CHOOSE_UPGRADE', upgrade: false } as const]))
  }

  it.each([
    [1, 150_000 + 50_000],
    [3, 200_000 + 100_000],
    [5, 250_000 + 200_000],
  ] as [Tier, number][])('scales the payout for a %i★ player', (tier, gained) => {
    const state = draw('ML01', tier)
    expect(player(state, 0).position).toBe(LIFESTYLE_SPACE)
    const next = run(state, { type: 'RESOLVE_CARD' })
    expect(player(next, 0).cash).toBe(372_000 + gained)
    expect(next.decks.LIFESTYLE).toEqual(['ML07', 'ML01'])
  })

  it.each([
    [1, 3, 3, true],
    [1, 6, 5, false],
    [3, 4, 4, true],
    [3, 3, 4, false],
    [5, 2, 3, true],
    [5, 2, 2, false],
  ] as [Tier, number, number, boolean][])('at %i★, rolling %i + %i on Open a Restaurant pays: %s', (tier, a, b, pays) => {
    const state = newGame()
    player(state, 0).tier = tier
    state.phase = 'SPACE_ACTION'
    state.spaceAction = { kind: 'CARD', deck: 'CHANCE', cardId: 'CH01' }
    rigDice(state, a, b)
    const next = run(state, { type: 'RESOLVE_CARD' })
    expect(next.cardRoll).toEqual([a, b])
    expect(player(next, 0).cash).toBe(372_000 + (pays ? 150_000 : 0))
  })

  it('moves to the named space, then plays that space', () => {
    const state = newGame()
    player(state, 0).position = 5
    state.phase = 'SPACE_ACTION'
    state.spaceAction = { kind: 'CARD', deck: 'CHANCE', cardId: 'CH05' }
    const next = run(state, { type: 'RESOLVE_CARD' }, { type: 'ADVANCE' })
    expect(next.spaceAction).toMatchObject({ kind: 'BUY', property: FORTUNE_VALLEY })
    expect(player(next, 0).cash).toBe(372_000)
  })

  it('keeps a Get Out of Jail Free card out of the deck', () => {
    const next = run(draw('ML13'), { type: 'RESOLVE_CARD' })
    expect(player(next, 0).jailCards).toEqual([{ deck: 'LIFESTYLE', cardId: 'ML13' }])
    expect(next.decks.LIFESTYLE).toEqual(['ML07'])
  })
})

describe('board indexes used by the tests', () => {
  it('match the board', () => {
    expect([HARBOR_WALK, PLATINUM_POINT]).toEqual([4, 30])
  })
})
