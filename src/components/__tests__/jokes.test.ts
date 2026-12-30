import { describe, expect, it } from 'vitest'
import { createGame } from '../../engine/setup.ts'
import { jokeNow } from '../jokes.ts'

const prank = { victim: ' sam ', bankerRound: 3, jackpotRound: 6, setup: '', punchline: '' }
const moment = (currentPlayer: number, round: number) => ({
  ...createGame([{ name: 'Ann', isAI: false }, { name: 'Sam', isAI: true }, { name: 'Cy', isAI: true }], 1),
  currentPlayer,
  turn: (round - 1) * 3 + 1 + currentPlayer,
})

describe('the jokes', () => {
  it('come on the named friend\'s third and sixth turns only', () => {
    const seen = Array.from({ length: 8 }, (_, n) => jokeNow(moment(1, n + 1), prank))
    expect(seen).toEqual([null, null, 'BANKER', null, null, 'JACKPOT', null, null])
  })

  it('leave everyone else alone', () => {
    for (const other of [0, 2]) for (const round of [3, 6]) expect(jokeNow(moment(other, round), prank)).toBeNull()
  })

  it('without a name, find whoever is looking at the screen', () => {
    expect(jokeNow(moment(0, 3), { ...prank, victim: '' })).toBe('BANKER')
    expect(jokeNow(moment(1, 3), { ...prank, victim: '' })).toBeNull()
  })
})
