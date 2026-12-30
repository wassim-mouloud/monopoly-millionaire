import { describe, expect, it } from 'vitest'
import { FLEETS, freshFleet } from '../../fleets.ts'
import type { Fleet } from '../../fleets.ts'
import { MOVER_NAMES } from '../../components/theme.ts'

describe('families of playing pieces', () => {
  it('gives every computer player a different family from everyone else', () => {
    for (const first of FLEETS) {
      const table: Fleet[] = [first]
      while (table.length < 4) table.push(freshFleet(table))
      expect(new Set(table).size).toBe(4)
    }
  })

  it('still finds a family when all of them are taken', () => {
    expect(FLEETS).toContain(freshFleet([...FLEETS]))
  })

  it('names twelve different pieces', () => {
    expect(new Set(FLEETS.flatMap((fleet) => Object.values(MOVER_NAMES[fleet]))).size).toBe(12)
  })
})
