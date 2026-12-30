import { PROPERTY_INDEXES } from './board.ts'
import { DECKS, FORTUNE_CARDS } from './cards.ts'
import { HOTEL_SUPPLY, HOUSE_SUPPLY, MAX_PLAYERS, MIN_PLAYERS, STARTING_CASH, STARTING_CASH_RANGE } from './constants.ts'
import { nextInt, shuffle } from './rng.ts'
import type { GameState } from './types.ts'

export interface PlayerConfig {
  name: string
  isAI: boolean
}

/** Whole M1k bills, within what makes a playable game. */
export function isStartingCash(value: unknown): value is number {
  const { min, max } = STARTING_CASH_RANGE
  return typeof value === 'number' && value >= min && value <= max && value % 1_000 === 0
}

/** The seed decides everything random: decks, Fortune cards, dice and who starts. */
export function createGame(
  players: readonly PlayerConfig[],
  seed: number,
  startingCash: number = STARTING_CASH,
  jailRent = true,
): GameState {
  if (!isStartingCash(startingCash)) throw new Error(`Nobody can start with ${startingCash}`)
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
    jailRent,
    phase: 'PRE_ROLL',
    players: players.map(({ name, isAI }, id) => ({
      id,
      name,
      isAI,
      cash: startingCash,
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
