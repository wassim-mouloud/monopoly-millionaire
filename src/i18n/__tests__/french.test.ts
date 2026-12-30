import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { chooseAiAction } from '../../engine/aiPlayer.ts'
import { BOARD } from '../../engine/board.ts'
import { DECKS, FORTUNE_CARDS } from '../../engine/cards.ts'
import { gameReducer } from '../../engine/gameReducer.ts'
import { createGame } from '../../engine/setup.ts'
import { readHistory } from '../../components/history.ts'
import { KNOWN_FOR } from '../../components/cities.ts'
import { MOVER_NAMES, TIER_NAMES } from '../../components/theme.ts'
import { noticeFor } from '../../store/notices.ts'
import { CARDS_FR, FR } from '../fr.ts'
import { useLanguage } from '../language.ts'
import { historyLine, noticeLine } from '../lines.ts'
import { cardText, t } from '../t.ts'

const speak = (language: 'en' | 'fr') => useLanguage.setState({ language })

describe('French', () => {
  beforeEach(() => speak('fr'))
  afterEach(() => speak('en'))

  it('fills in values, and leaves English alone', () => {
    expect(t('Buy for {amount}', { amount: 'M5k' })).toBe('Acheter pour M5k')
    speak('en')
    expect(t('Buy for {amount}', { amount: 'M5k' })).toBe('Buy for M5k')
  })

  it('keeps the same blanks in both languages', () => {
    const blanks = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort()
    for (const [english, french] of Object.entries(FR)) expect(blanks(french), english).toEqual(blanks(english))
  })

  it('covers every card, with the same amounts', () => {
    const amounts = (text: string) => (text.match(/M\d+k/g) ?? []).sort()
    for (const card of [...DECKS.CHANCE, ...DECKS.LIFESTYLE, ...FORTUNE_CARDS]) {
      expect(CARDS_FR[card.id.replace(/-\d+$/, '')], card.id).toBeDefined()
      expect(amounts(cardText(card).text), card.id).toEqual(amounts(card.text))
    }
  })

  it('covers every space, city nickname, mover and tier', () => {
    const words = [
      ...BOARD.filter((space) => space.kind !== 'PROPERTY').map((space) => space.name),
      ...Object.values(KNOWN_FOR),
      ...Object.values(MOVER_NAMES).flatMap((names) => Object.values(names)),
      ...Object.values(TIER_NAMES),
    ]
    for (const word of words) expect(FR, word).toHaveProperty([word])
  })

  it('puts every line of whole games into French', () => {
    const names = ['Victoria', 'Sterling', 'Margaux']
    const left = new Set<string>()
    for (let seed = 1; seed <= 40; seed++) {
      let game = createGame(names.map((name) => ({ name, isAI: true })), seed, undefined, seed % 2 === 0)
      let last = 0
      for (let step = 0; step < 20_000 && game.phase !== 'GAME_OVER'; step++) {
        const action = chooseAiAction(game)
        const next = gameReducer(game, action)
        const notice = noticeFor(game, action, next)
        if (notice !== null && noticeLine(notice) === notice) left.add(notice)
        for (const entry of next.log) {
          if (entry.id <= last) continue
          last = entry.id
          const { text } = readHistory(entry.text, names)
          if (historyLine(text) === text) left.add(text)
        }
        game = next
      }
    }
    expect([...left]).toEqual([])
  })
})
