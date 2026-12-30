import { describe, expect, it } from 'vitest'
import { DECKS, FORTUNE_CARDS } from '../cards.ts'

const BAD = new Set(['PAY', 'PAY_EACH', 'PAY_PER_BUILDING', 'GO_TO_JAIL'])

describe('Millionaire Lifestyle cards', () => {
  it.each(DECKS.LIFESTYLE.map((card) => [card.title, card] as const))('%s sides with the right club', (_, { text, effect }) => {
    const madrid = BAD.has(effect.type)
    expect(/Real Madrid/.test(text)).toBe(madrid)
    if (!madrid) expect(text).toMatch(/Barcelona|Barça/)
  })

  it('states the amounts the game really uses', () => {
    for (const { text, effect } of DECKS.LIFESTYLE) {
      if (!('amounts' in effect)) continue
      const { 1: one, 3: three, 5: five } = effect.amounts
      expect(text).toContain([one, three, five].map((amount) => `M${amount / 1_000}k`).join(' / '))
    }
  })
})

describe('Fortune cards', () => {
  it('has a single card that takes a property outright', () => {
    expect(FORTUNE_CARDS.filter(({ effect }) => effect.type === 'SLY_DEAL')).toHaveLength(1)
  })
})
