import { describe, expect, it } from 'vitest'
import guide from '../../art/README.md?raw'
import { allSlots } from '../pictures.ts'

describe('photo slots', () => {
  it('gives every place its own file name', () => {
    const slots = allSlots()
    expect(slots.filter((slot, n) => slots.indexOf(slot) !== n)).toEqual([])
  })

  it('lists every file name in the guide', () => {
    expect(allSlots().filter((slot) => !guide.includes(`\`${slot}\``))).toEqual([])
  })
})
