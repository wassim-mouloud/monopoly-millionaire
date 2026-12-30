import { describe, expect, it } from 'vitest'
import { cuesBetween } from '../../audio/cues.ts'
import { gameReducer } from '../../engine/gameReducer.ts'
import { createGame } from '../../engine/setup.ts'
import type { GameAction, GameState } from '../../engine/types.ts'
import { noticeFor } from '../notices.ts'

function table(change: (game: GameState) => void = () => {}): GameState {
  const game = createGame([{ name: 'Ann', isAI: false }, { name: 'Bot', isAI: true }], 1)
  game.currentPlayer = 0
  change(game)
  return game
}

const after = (game: GameState, action: GameAction) => gameReducer(game, action)
const cues = (before: GameState, now: GameState, threw = false) =>
  cuesBetween({ game: before, throws: 0 }, { game: now, throws: threw ? 1 : 0 })

describe('sound cues', () => {
  it('rattles for a throw and is silent when nothing changes', () => {
    const game = table()
    expect(cues(game, after(game, { type: 'ROLL_DICE' }), true)).toEqual(['DICE'])
    expect(cues(game, game)).toEqual([])
  })

  it('flips once for a drawn card', () => {
    const game = table()
    const drawn = table((g) => Object.assign(g, { phase: 'FORTUNE_RESOLUTION', pendingFortune: 'NO-1' }))
    expect(cues(game, drawn)).toEqual(['FLIP'])
    expect(cues(drawn, structuredClone(drawn))).toEqual([])
  })

  it('chimes for the person\'s money, not a rival\'s', () => {
    const game = table()
    const paid = (id: number) =>
      table((g) => {
        const player = g.players[id]
        if (player) player.cash += 1_000
      })
    expect(cues(game, paid(0))).toEqual(['CASH'])
    expect(cues(game, paid(1))).toEqual([])
  })

  it('plays only the fanfare on a win', () => {
    const game = table((g) => {
      const player = g.players[0]
      if (player) Object.assign(player, { cash: 950_000, fortuneCards: ['STASH-1'] })
    })
    const won = after(game, { type: 'PLAY_FORTUNE', cardId: 'STASH-1' })
    expect(won.phase).toBe('GAME_OVER')
    expect(cues(game, won)).toEqual(['FANFARE'])
  })
})

describe('notices', () => {
  it('announces the end of an auction, sold or not', () => {
    const start = table((g) => {
      g.phase = 'AUCTION'
      g.auction = { property: 4, highBid: 0, highBidder: null, bidders: [1] }
    })
    const bid = { type: 'BID', amount: 7_000 } as const
    expect(noticeFor(start, bid, after(start, bid))).toBe('Sold! Bot wins Harbor Walk for M7k')
    const pass = { type: 'PASS_BID' } as const
    expect(noticeFor(start, pass, after(start, pass))).toBe('No bids. Harbor Walk stays unowned')
  })

  it('reports the answer to your offer', () => {
    const game = after(table(), {
      type: 'PROPOSE_TRADE',
      to: 1,
      give: { cash: 1_000, properties: [], jailCards: 0 },
      get: { cash: 0, properties: [], jailCards: 0 },
    })
    const answer = { type: 'RESPOND_TRADE', accept: false } as const
    expect(noticeFor(game, answer, after(game, answer))).toBe('Bot declines your offer')
  })

  it('says who took what with a Fortune card', () => {
    const game = table((g) => {
      g.currentPlayer = 1
      const [bot, valley] = [g.players[1], g.properties[31]]
      if (bot) bot.fortuneCards = ['SLY-1']
      if (valley) valley.owner = 0
    })
    const steal = { type: 'PLAY_FORTUNE', cardId: 'SLY-1', take: 31 } as const
    expect(noticeFor(game, steal, after(game, steal))).toBe('Bot plays Quiet Takeover on Ann for Diamond Ridge')
  })
})
