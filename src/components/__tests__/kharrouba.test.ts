import { describe, expect, it } from 'vitest'
import { BOARD } from '../../engine/board.ts'
import { DECKS, FORTUNE_CARDS } from '../../engine/cards.ts'
import { readHistory } from '../history.ts'

const sources = import.meta.glob<string>(['../**/*.{ts,tsx}', '../../engine/*.ts', '!../__tests__/**'], { query: '?raw', import: 'default', eager: true })

describe('Kharrouba', () => {
  it('is the name on the board and on every card', () => {
    const words = [...BOARD.map(({ name }) => name), ...[...DECKS.CHANCE, ...DECKS.LIFESTYLE, ...FORTUNE_CARDS].flatMap(({ title, text }) => [title, text])]
    expect(words.filter((text) => /jail/i.test(text))).toEqual([])
    expect(words.filter((text) => text.includes('Kharrouba')).length).toBeGreaterThanOrEqual(6)
  })

  it('is the only name used in the game\'s wording', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(20)
    for (const [file, code] of Object.entries(sources)) expect(code, file).not.toMatch(/\bJail\b/)
  })

  it('is recognized in the history', () => {
    const kind = (text: string) => readHistory(`Lina ${text}`, ['Lina']).kind
    expect(['goes to Kharrouba', 'stays in Kharrouba', 'leaves Kharrouba'].map(kind)).toEqual(['JAIL', 'JAIL', 'FREE'])
  })
})
