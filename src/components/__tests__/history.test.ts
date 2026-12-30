import { describe, expect, it } from 'vitest'
import { chooseAiAction } from '../../engine/aiPlayer.ts'
import { gameReducer } from '../../engine/gameReducer.ts'
import { createGame } from '../../engine/setup.ts'
import { readHistory } from '../history.ts'

describe('readHistory', () => {
  const names = ['Player 1', 'Player 10', 'Lina']

  it('finds the player, the kind of event and the dice', () => {
    expect(readHistory('Lina rolls 6 + 2', names)).toEqual({ player: 2, text: 'rolls 6 + 2', kind: 'ROLL', dice: [6, 2] })
    expect(readHistory('Player 10 buys Blida for M55k', names)).toMatchObject({ player: 1, text: 'buys Blida for M55k', kind: 'BUY' })
    expect(readHistory('Player 1 collects M150k from GO', names)).toMatchObject({ player: 0, kind: 'EARN' })
  })

  it('leaves lines about the whole table alone', () => {
    expect(readHistory('Oran goes to auction', names)).toMatchObject({ player: null, text: 'Oran goes to auction', kind: 'AUCTION' })
    expect(readHistory('Lina and Player 1 complete a deal', names)).toMatchObject({ player: null, text: 'Lina and Player 1 complete a deal', kind: 'DEAL' })
  })

  it('recognizes everything the game says in whole games', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      let game = createGame(['Ann', 'Bot', 'Cy'].map((name) => ({ name, isAI: true })), seed)
      const said = new Set<string>()
      for (let step = 0; step < 20_000 && game.phase !== 'GAME_OVER'; step++) {
        game = gameReducer(game, chooseAiAction(game))
        for (const { text } of game.log.slice(-6)) said.add(text)
      }
      const unknown = [...said].filter((text) => readHistory(text, ['Ann', 'Bot', 'Cy']).kind === 'OTHER')
      expect(unknown).toEqual([])
    }
  })
})
