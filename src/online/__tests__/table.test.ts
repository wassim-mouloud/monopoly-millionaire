import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseAiAction } from '../../engine/aiPlayer.ts'
import { getActivePlayer } from '../../engine/rules.ts'
import { createGame } from '../../engine/setup.ts'
import type { GameState } from '../../engine/types.ts'
import { cleanName, readAction, readClientMessage, viewFor } from '../protocol.ts'
import type { ServerMessage, TableInfo } from '../protocol.ts'
import { PATIENCE_MS, Table } from '../table.ts'

/** A browser that remembers the last thing it was told. */
function browser() {
  const heard: ServerMessage[] = []
  const last = <T extends ServerMessage['type']>(type: T) =>
    heard.findLast((message): message is Extract<ServerMessage, { type: T }> => message.type === type)
  return {
    line: { send: (message: ServerMessage) => void heard.push(structuredClone(message)), close: vi.fn() },
    get table() {
      return last('table')?.table as TableInfo
    },
    get game() {
      return last('game')?.game as GameState
    },
    get version() {
      return last('game')?.version ?? -1
    },
    get key() {
      return last('seated')?.key ?? ''
    },
  }
}

function sitDown(count = 2, seed = 1) {
  let keys = 0
  const table = new Table('TESTTEST', () => `key-${keys++}`, () => seed)
  const people = Array.from({ length: count }, (_, n) => {
    const person = browser()
    expect(table.join(person.line, `P${n}`, 'BOATS')).toBeNull()
    return person
  })
  const [ann, bob] = people
  if (!ann || !bob) throw new Error('Needs two')
  return { table, people, ann, bob }
}

function started(count = 2, seed = 1) {
  const all = sitDown(count, seed)
  all.table.handle(all.ann.line, { type: 'start' })
  const active = () => getActivePlayer(all.ann.game)
  const person = (seat: number) => all.people[seat] ?? all.ann
  return { ...all, active, person }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('sitting down', () => {
  it('tells everyone who is there, and keeps names apart', () => {
    const { table, ann } = sitDown()
    const twin = browser()
    table.join(twin.line, 'P0', 'PLANES')
    expect(ann.table.seats.map((seat) => seat.name)).toEqual(['P0', 'P1', 'P0 2'])
    expect([ann.table.you, twin.table.you, twin.table.host]).toEqual([0, 2, 0])
  })

  it('gives a computer\'s seat to a friend, but turns a fifth person away', () => {
    const { table, ann } = sitDown()
    table.handle(ann.line, { type: 'rivals', count: 9 })
    expect(ann.table.seats.map((seat) => seat.computer)).toEqual([false, false, true, true])
    expect(table.join(browser().line, 'Cy', 'BOATS')).toBeNull()
    expect(table.join(browser().line, 'Di', 'BOATS')).toBeNull()
    expect(ann.table.seats.some((seat) => seat.computer)).toBe(false)
    expect(table.join(browser().line, 'Ed', 'BOATS')).toMatch(/full/)
  })

  it('lets only the host start, and nobody join afterwards', () => {
    const { table, ann, bob } = sitDown()
    table.handle(bob.line, { type: 'start' })
    expect(ann.game).toBeUndefined()
    table.handle(ann.line, { type: 'start' })
    expect(ann.game.players.map((player) => player.name)).toEqual(['P0', 'P1'])
    expect(table.join(browser().line, 'Late', 'BOATS')).toMatch(/already started/)
  })

  it('lets only the host set the starting cash', () => {
    const { table, ann, bob } = sitDown()
    table.handle(ann.line, { type: 'cash', amount: 500_000 })
    table.handle(bob.line, { type: 'cash', amount: 100_000 })
    expect(bob.table.cash).toBe(500_000)
    table.handle(ann.line, { type: 'start' })
    expect(ann.game.players.map((player) => player.cash)).toEqual([500_000, 500_000])
    expect(readClientMessage('{"type":"cash","amount":999999999}')).toBeNull()
    expect(readClientMessage('{"type":"cash","amount":"500000"}')).toBeNull()
  })

  it('lets only the host decide about rent in Kharrouba', () => {
    const { table, ann, bob } = sitDown()
    table.handle(bob.line, { type: 'jailRent', on: false })
    expect(bob.table.jailRent).toBe(true)
    table.handle(ann.line, { type: 'jailRent', on: false })
    expect(bob.table.jailRent).toBe(false)
    table.handle(ann.line, { type: 'start' })
    expect(bob.game.jailRent).toBe(false)
    expect(readClientMessage('{"type":"jailRent","on":"no"}')).toBeNull()
  })

  it('passes the host\'s role on when they leave', () => {
    const { table, ann, bob } = sitDown(3)
    table.handle(ann.line, { type: 'leave' })
    expect(bob.table).toMatchObject({ you: 0, host: 0 })
    expect(bob.table.seats).toHaveLength(2)
  })
})

describe('playing', () => {
  it('accepts moves only from whoever is asked, and each only once', () => {
    const { table, active, person, ann } = started()
    const turn = active()
    const { version } = ann
    table.handle(person(1 - turn).line, { type: 'act', action: { type: 'ROLL_DICE' }, version })
    expect(ann.game.phase).toBe('PRE_ROLL')
    table.handle(person(turn).line, { type: 'act', action: { type: 'ROLL_DICE' }, version })
    expect(ann.game.phase).toBe('ROLLING')
    vi.advanceTimersByTime(1_800)
    const after = ann.game
    table.handle(person(turn).line, { type: 'act', action: { type: 'ROLL_DICE' }, version })
    expect(ann.game).toEqual(after)
  })

  it('shows every player the same table through to the end', () => {
    const { table, people, active, person, ann } = started(3, 5)
    for (let step = 0; step < 20_000 && ann.game.phase !== 'GAME_OVER'; step++) {
      const seat = person(active())
      if (['ROLLING', 'MOVING'].includes(ann.game.phase)) vi.advanceTimersByTime(4_000)
      else table.handle(seat.line, { type: 'act', action: chooseAiAction(seat.game), version: seat.version })
    }
    expect(ann.game.phase).toBe('GAME_OVER')
    for (const one of people) {
      expect(one.game.winner).toBe(ann.game.winner)
      expect(one.game.players.map((player) => player.cash)).toEqual(ann.game.players.map((player) => player.cash))
    }
    table.handle(person(1).line, { type: 'again' })
    expect(ann.table).toMatchObject({ playing: false, host: 0 })
  })

  it('waits for a lost friend, then plays for them until they return', () => {
    const { table, active, person } = started()
    const turn = active()
    const away = person(turn)
    const other = person(1 - turn)
    table.lost(away.line)
    expect(other.table.seats[turn]?.online).toBe(false)
    vi.advanceTimersByTime(PATIENCE_MS - 1_000)
    expect(other.game.phase).toBe('PRE_ROLL')
    vi.advanceTimersByTime(3_000)
    expect(other.game.phase).not.toBe('PRE_ROLL')

    const back = browser()
    expect(table.comeBack(back.line, 'wrong')).toMatch(/gone/)
    expect(table.comeBack(back.line, away.key)).toBeNull()
    expect(back.table).toMatchObject({ you: turn, playing: true })
    expect(back.game.players[turn]?.isAI).toBe(false)
  })

  it('gives an absent friend their seat back by name, but never one in use', () => {
    const { table, person, active } = started()
    const turn = active()
    const name = `P${turn}`
    expect(table.join(browser().line, name, 'BOATS')).toMatch(/already started/)
    table.lost(person(turn).line)
    const back = browser()
    expect(table.join(browser().line, 'Stranger', 'BOATS')).toMatch(/same name/)
    expect(table.join(back.line, name.toLowerCase(), 'BOATS')).toBeNull()
    expect(back.table).toMatchObject({ you: turn, playing: true })
    expect(table.comeBack(browser().line, person(turn).key)).toMatch(/gone/)
  })

  it('hands a leaver\'s seat to the computer and pauses when nobody is left', () => {
    const { table, active, person } = started()
    const turn = active()
    const other = person(1 - turn)
    table.handle(person(turn).line, { type: 'leave' })
    vi.advanceTimersByTime(8_000)
    expect(other.game.turn + other.game.log.length).toBeGreaterThan(1)
    expect(other.table.seats[turn]?.computer).toBe(true)
    table.lost(other.line)
    expect(table.emptySince).toBeGreaterThan(0)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('what each player is sent', () => {
  it('leaves out every secret but their own', () => {
    const game = createGame([{ name: 'Ann', isAI: false }, { name: 'Bob', isAI: false }], 4)
    Object.assign(game, { currentPlayer: 1, phase: 'FORTUNE_RESOLUTION', pendingFortune: 'SLY-1' })
    game.players[0]?.fortuneCards.push('NO-1')
    game.players[1]?.fortuneCards.push('STASH-2')
    const sent = JSON.stringify(viewFor(game, 0))
    expect(sent).toContain('NO-1')
    for (const secret of ['STASH-', 'SLY-', 'TRIP-', 'CH0', 'ML0', String(game.rng)]) expect(sent).not.toContain(secret)
    expect(viewFor(game, 1).pendingFortune).toBe('SLY-1')
    expect(viewFor(game, 0).players.map((player) => player.isAI)).toEqual([false, true])
  })
})

describe('messages from browsers', () => {
  it('turns away anything malformed', () => {
    const side = { cash: 0, properties: [], jailCards: 0 }
    for (const bad of [
      null, [], 'ROLL_DICE', { type: 'ADVANCE' }, { type: 'CHEAT' }, { type: 'BID', amount: '5000' },
      { type: 'BID', amount: 1_500 }, { type: 'BID', amount: -1_000 }, { type: 'BUILD', property: 0 },
      { type: 'BUILD', property: '__proto__' }, { type: 'PLAY_FORTUNE', cardId: 7 },
      { type: 'PROPOSE_TRADE', to: 1, give: side, get: { ...side, cash: -1_000 } },
      { type: 'PROPOSE_TRADE', to: 1, give: side, get: { ...side, properties: [99] } },
    ]) expect(readAction(bad)).toBeNull()
    for (const bad of ['', '{', '7', '{"type":"join"}', '{"type":"act","version":1,"action":{"type":"ADVANCE"}}']) {
      expect(readClientMessage(bad)).toBeNull()
    }
  })

  it('keeps only the fields it knows', () => {
    expect(readAction({ type: 'BID', amount: 5_000, extra: 1 })).toEqual({ type: 'BID', amount: 5_000 })
  })

  it('tidies names', () => {
    expect(cleanName('  Zoé \n\u202e  B ')).toBe('Zoé B')
    expect(cleanName('x'.repeat(50))).toHaveLength(14)
  })
})
