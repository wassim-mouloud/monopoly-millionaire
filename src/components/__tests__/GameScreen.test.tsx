import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PROPERTY_INDEXES, propertyAt } from '../../engine/board.ts'
import { chooseAiAction } from '../../engine/aiPlayer.ts'
import { gameReducer } from '../../engine/gameReducer.ts'
import { getActivePlayer } from '../../engine/rules.ts'
import { createGame } from '../../engine/setup.ts'
import type { GameState } from '../../engine/types.ts'
import { GameScreen } from '../GameScreen.tsx'

const noop = () => {}

function render(game: GameState): string {
  return renderToString(
    <GameScreen
      game={game}
      fleets={['BOATS', 'PLANES', 'CARS']}
      dice={[3, 4]}
      throws={1}
      fast={false}
      muted={false}
      notice={null}
      dispatch={noop}
      onToggleSpeed={noop}
      onToggleMuted={noop}
      onNoticeDone={noop}
      onQuit={noop}
    />,
  )
}

/** Plays whole games, rendering each kind of moment a few times from both sides of the table. */
function renderGames(seeds: number[]): Map<string, string> {
  const seen = new Map<string, string>()
  for (const seed of seeds) {
    let game = createGame(
      [
        { name: 'Ann', isAI: false },
        { name: 'Bot', isAI: true },
        { name: 'Cy', isAI: true },
      ],
      seed,
    )
    for (let step = 0; step < 20_000; step++) {
      const who = getActivePlayer(game) === 0 ? 'me' : 'rival'
      const key = [who, game.phase, game.spaceAction?.kind].filter(Boolean).join(' ')
      if (!seen.has(key)) seen.set(key, render(game))
      if (game.phase === 'GAME_OVER') break
      game = gameReducer(game, chooseAiAction(game))
    }
  }
  return seen
}

describe('GameScreen', () => {
  const screens = renderGames([1, 2, 3, 4, 5, 6, 7, 8])

  it.each([
    ['me PRE_ROLL', 'Roll dice'],
    ['me PASSING_GO_UPGRADE', 'Upgrade for'],
    ['me FORTUNE_RESOLUTION', 'You found a Fortune card'],
    ['me SPACE_ACTION BUY', 'Auction it'],
    ['me SPACE_ACTION RENT', 'Rent:'],
    ['me SPACE_ACTION CARD', 'Continue'],
    ['me AUCTION', 'Pass'],
    ['me TRADE', 'Accept'],
    ['me BUILD', 'Done building'],
    ['me DEBT', 'Raise the money'],
    ['me TURN_END', 'End turn'],
  ])('offers the right controls in %s', (moment, control) => {
    expect(screens.get(moment)).toContain(control)
  })

  it('gives no controls while a rival decides', () => {
    for (const [moment, html] of screens) {
      if (!moment.startsWith('rival')) continue
      expect(html, moment).not.toMatch(/Roll dice|Auction it|End turn|>Pass<|Done building/)
    }
  })

  it('shows a rival\'s Fortune card face down', () => {
    const game = createGame([{ name: 'Ann', isAI: false }, { name: 'Bot', isAI: true }], 1)
    Object.assign(game, { currentPlayer: 1, phase: 'FORTUNE_RESOLUTION', pendingFortune: 'SLY-1' })
    expect(render(game)).not.toContain('Quiet Takeover')
    game.currentPlayer = 0
    expect(render(game)).toContain('Quiet Takeover')
  })

  it('shows each player\'s exact cash and distance to the million', () => {
    const html = render(createGame([{ name: 'Ann', isAI: false }, { name: 'Bot', isAI: true }], 1))
    expect(html).toContain('M372,000')
    expect(html).toContain('M628,000 to go')
  })

  it('shows who owns what for every player at once', () => {
    const game = createGame([{ name: 'Ann', isAI: false }, { name: 'Bot', isAI: true }], 1)
    const [mine, theirs] = PROPERTY_INDEXES
    for (const [index, owner] of [[mine, 0], [theirs, 1]] as const) {
      const property = game.properties[index ?? -1]
      if (property) property.owner = owner
    }
    const html = render(game)
    for (const index of [mine, theirs]) expect(html).toContain(`title="${propertyAt(index ?? -1).name}"`)
    expect(html).toContain('>You</span>')
    expect(html).toContain('>Bot</span>')
  })

  it('compares both tiers when offering an upgrade', () => {
    const html = screens.get('me PASSING_GO_UPGRADE') ?? ''
    for (const perk of ['Fishing Boat', 'Corsair Xebec', 'M150k', 'M200k', 'Doubles', '8 or more']) {
      expect(html).toContain(perk)
    }
  })

  it('breaks down everyone\'s net worth at the end', () => {
    const over = [...screens].find(([moment]) => moment.includes('GAME_OVER'))?.[1] ?? ''
    expect(over).toContain('Net worth')
    for (const name of ['Ann', 'Bot', 'Cy']) expect(over).toContain(name)
  })

  it('docks held Fortune cards', () => {
    const game = createGame([{ name: 'Ann', isAI: false }, { name: 'Bot', isAI: true }], 1)
    const [ann, bot] = game.players
    if (ann) ann.fortuneCards = ['STASH-1']
    if (bot) bot.fortuneCards = ['SLY-1']
    expect(render(game)).toContain('Secret Stash')
    expect(render(game)).not.toContain('Quiet Takeover')
  })
})
