import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DECKS } from '../../engine/cards.ts'
import { ClubArt, ClubFront, sideOf } from '../ClubCard.tsx'

describe('football cards', () => {
  it('print each card on the side its story belongs to', () => {
    for (const { id, text } of DECKS.LIFESTYLE) expect(sideOf(id)).toBe(/Real Madrid/.test(text) ? 'MADRID' : 'BARCA')
  })

  it('give every card its own picture', () => {
    const pictures = DECKS.LIFESTYLE.map(({ id }) => renderToString(<ClubArt cardId={id} />))
    expect(new Set(pictures).size).toBe(DECKS.LIFESTYLE.length)
  })

  it('always say what the card does', () => {
    for (const { id, title } of DECKS.LIFESTYLE) expect(renderToString(<ClubFront cardId={id} className="" />)).toContain(title)
  })
})
