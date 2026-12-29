import { describe, expect, it } from 'vitest'
import { STARTING_CASH, WINNING_CASH } from '../constants.ts'

describe('game constants', () => {
  it('starts each player with M372k (two of each bill)', () => {
    expect(STARTING_CASH).toBe(372_000)
  })

  it('sets the win threshold at M1,000,000', () => {
    expect(WINNING_CASH).toBe(1_000_000)
  })
})
