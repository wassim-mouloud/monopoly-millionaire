import { describe, expect, it } from 'vitest'
import { PROPERTY_INDEXES, propertyAt } from '../../engine/board.ts'
import { KNOWN_FOR } from '../cities.ts'
import { slug } from '../pictures.ts'

const names = PROPERTY_INDEXES.map((index) => propertyAt(index).name)

describe('cities', () => {
  it('includes Blida and Tizi-Ouzou, and never repeats a city', () => {
    expect(names).toContain('Blida')
    expect(names).toContain('Tizi-Ouzou')
    expect(new Set(names).size).toBe(22)
  })

  it('says what every city is known for', () => {
    expect(Object.keys(KNOWN_FOR).sort()).toEqual([...names].sort())
  })

  it('names photo files without accents', () => {
    expect(['Béjaïa', 'Sidi Bel Abbès', 'Tizi-Ouzou'].map(slug)).toEqual(['bejaia', 'sidi-bel-abbes', 'tizi-ouzou'])
  })
})
