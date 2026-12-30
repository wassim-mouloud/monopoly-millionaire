import { describe, expect, it } from 'vitest'
import { BILL_DENOMINATIONS } from '../../engine/constants.ts'
import { BANK_SPOTS, SPAN } from '../geometry.ts'

describe('the bank in the middle of the board', () => {
  it('has a pile of every bill, clear of the spaces', () => {
    expect(BANK_SPOTS.map((spot) => spot.value)).toEqual([...BILL_DENOMINATIONS])
    // The inner square ends 1.6 tiles from the rim; half a bill is 0.6 long and 0.3 deep.
    const inner = SPAN / 2 - 1.6
    for (const { x, z, turn } of BANK_SPOTS) {
      const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))]
      expect(Math.abs(x) + 0.6 * cos + 0.3 * sin).toBeLessThan(inner)
      expect(Math.abs(z) + 0.6 * sin + 0.3 * cos).toBeLessThan(inner)
    }
  })
})
