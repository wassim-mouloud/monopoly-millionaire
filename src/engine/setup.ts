import { PROPERTY_INDEXES } from './board.ts'
import { DECKS, FORTUNE_CARDS } from './cards.ts'
import { HOTEL_SUPPLY, HOUSE_SUPPLY, MAX_PLAYERS, MIN_PLAYERS, STARTING_CASH } from './constants.ts'
import { nextInt, shuffle } from './rng.ts'
import type { GameState } from './types.ts'

export interface PlayerConfig {
  name: string
  isAI: boolean
}

/** The seed decides everything random: decks, Fortune cards, dice and who starts. */
export function createGame(players: readonly PlayerConfig[], seed: number): GameState {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new Error(`Monopoly Millionaire needs ${MIN_PLAYERS}-${MAX_PLAYERS} players`)
  }
  const random = { rng: seed >>> 0 }
  const fortunes = shuffle(random, FORTUNE_CARDS.map((card) => card.id))
  const decks = {
    CHANCE: shuffle(random, DECKS.CHANCE.map((card) => card.id)),
    LIFESTYLE: shuffle(random, DECKS.LIFESTYLE.map((card) => card.id)),
  }
  const currentPlayer = nextInt(random, players.length)

  return {
    phase: 'PRE_ROLL',
    players: players.map(({ name, isAI }, id) => ({
      id,
      name,
      isAI,
      cash: STARTING_CASH,
      tier: 1,
      position: 0,
      inJail: false,
      jailTurns: 0,
      jailCards: [],
      fortuneCards: [],
      bankrupt: false,
    })),
    currentPlayer,
    turn: 1,
    properties: Object.fromEntries(
      PROPERTY_INDEXES.map((index, n) => [
        index,
        { owner: null, buildings: 0, mortgaged: false, fortuneCard: fortunes[n] ?? null },
      ]),
    ),
    decks,
    fortuneDiscard: [],
    houses: HOUSE_SUPPLY,
    hotels: HOTEL_SUPPLY,
    dice: null,
    doublesCount: 0,
    extraRoll: false,
    cardRoll: null,
    movement: null,
    pendingFortune: null,
    halfPrice: false,
    tripPending: false,
    spaceAction: null,
    auction: null,
    trade: null,
    tradesProposed: 0,
    buildReturn: null,
    debts: [],
    resume: null,
    winner: null,
    winReason: null,
    rng: random.rng,
    log: [],
  }
}
