import { describe, expect, it } from 'vitest'
import { toBills } from '../money.ts'

const counts = (cash: number) => toBills(cash).map((stack) => stack.count)

describe('toBills', () => {
  it('deals the starting cash as two of every bill', () => {
    expect(counts(372_000)).toEqual([2, 2, 2, 2, 2, 2])
  })

  it('uses the fewest bills below that', () => {
    expect(counts(87_000)).toEqual([0, 1, 1, 1, 1, 2])
    expect(counts(0)).toEqual([0, 0, 0, 0, 0, 0])
  })

  it('always adds up to the exact cash', () => {
    for (let cash = 0; cash <= 1_100_000; cash += 1_000) {
      expect(toBills(cash).reduce((sum, { value, count }) => sum + value * count, 0)).toBe(cash)
    }
  })
})
