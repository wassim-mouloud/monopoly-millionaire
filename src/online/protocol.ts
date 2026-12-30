import { FLEETS } from '../fleets.ts'
import { PROPERTY_INDEXES } from '../engine/board.ts'
import { isStartingCash } from '../engine/setup.ts'
import type { GameAction, GameState, TradeSide } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'

/* What the browser and the server say to each other, as JSON over one WebSocket. */

export const SOCKET_PATH = '/play'
export const NAME_LENGTH = 14
/** Close codes that mean "don't reconnect". */
export const REPLACED = 4_001
export const GONE = 4_004

export interface SeatInfo {
  name: string
  fleet: Fleet
  /** A computer rival, or a friend who left and was replaced by one. */
  computer: boolean
  online: boolean
}

export interface TableInfo {
  code: string
  seats: SeatInfo[]
  /** Your own seat, and the seat that may start the game. */
  you: number
  host: number
  /** What everyone will start with. */
  cash: number
  /** Whether players in Kharrouba still collect rent. */
  jailRent: boolean
  playing: boolean
}

export type ServerMessage =
  /** The key gets you back into your seat after a lost connection. */
  | { type: 'seated'; code: string; key: string }
  | { type: 'table'; table: TableInfo }
  | { type: 'game'; game: GameState; action: GameAction | null; fleets: Fleet[]; fast: boolean; version: number }
  | { type: 'refused'; reason: string }

export type ClientMessage =
  | { type: 'create'; name: string; fleet: Fleet }
  | { type: 'join'; code: string; name: string; fleet: Fleet }
  | { type: 'return'; code: string; key: string }
  | { type: 'rivals'; count: number }
  | { type: 'cash'; amount: number }
  | { type: 'jailRent'; on: boolean }
  | { type: 'start' }
  /** `version` is the game the player was looking at, so a double click can't act twice. */
  | { type: 'act'; action: GameAction; version: number }
  | { type: 'fast' }
  | { type: 'again' }
  | { type: 'leave' }

type Fields = Record<string, unknown>

const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown, limit = 64): value is string => typeof value === 'string' && value.length <= limit
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0
const isProperty = (value: unknown): value is number => PROPERTY_INDEXES.includes(value as number)
/** The smallest bill is M1k. */
const isCash = (value: unknown): value is number => isCount(value) && value % 1_000 === 0
const isFleet = (value: unknown): value is Fleet => FLEETS.some((fleet) => fleet === value)

/** Tidies a typed name: no control characters or runs of spaces. */
export function cleanName(name: string): string {
  return Array.from(name.replace(/[\p{C}\s]+/gu, ' ').trim()).slice(0, NAME_LENGTH).join('').trim()
}

/** Reads a message from a browser, which may contain anything at all. */
export function readClientMessage(text: string): ClientMessage | null {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  if (!isObject(value)) return null
  const { type, code, name, fleet, key, count, amount, on, version } = value
  switch (type) {
    case 'create':
      return isText(name) && isFleet(fleet) ? { type, name, fleet } : null
    case 'join':
      return isText(code) && isText(name) && isFleet(fleet) ? { type, code, name, fleet } : null
    case 'return':
      return isText(code) && isText(key) ? { type, code, key } : null
    case 'rivals':
      return isCount(count) ? { type, count } : null
    case 'cash':
      return isStartingCash(amount) ? { type, amount } : null
    case 'jailRent':
      return typeof on === 'boolean' ? { type, on } : null
    case 'act': {
      const action = readAction(value.action)
      return action && isCount(version) ? { type, action, version } : null
    }
    case 'start':
    case 'fast':
    case 'again':
    case 'leave':
      return { type }
    default:
      return null
  }
}

/** Only the shape is checked here; whether a move is legal is up to the engine. */
export function readAction(value: unknown): GameAction | null {
  if (!isObject(value)) return null
  const { type, property, amount, accept, upgrade, cardId, take, give, to } = value
  switch (type) {
    case 'ROLL_DICE':
    case 'PAY_JAIL_FINE':
    case 'USE_JAIL_CARD':
    case 'RESOLVE_FORTUNE':
    case 'BUY_PROPERTY':
    case 'DECLINE_PROPERTY':
    case 'PAY_RENT':
    case 'RESOLVE_CARD':
    case 'PASS_BID':
    case 'OPEN_BUILD':
    case 'CLOSE_BUILD':
    case 'DECLARE_BANKRUPTCY':
    case 'END_TURN':
      return { type }
    case 'CHOOSE_UPGRADE':
      return typeof upgrade === 'boolean' ? { type, upgrade } : null
    case 'BID':
      return isCash(amount) ? { type, amount } : null
    case 'RESPOND_TRADE':
      return typeof accept === 'boolean' ? { type, accept } : null
    case 'BUILD':
    case 'SELL_BUILDING':
    case 'SELL_PROPERTY':
    case 'MORTGAGE':
    case 'UNMORTGAGE':
      return isProperty(property) ? { type, property } : null
    case 'PLAY_FORTUNE':
      if (!isText(cardId) || (take !== undefined && !isProperty(take)) || (give !== undefined && !isProperty(give))) return null
      return { type, cardId, ...(take !== undefined && { take }), ...(give !== undefined && { give }) }
    case 'PROPOSE_TRADE': {
      const [mine, theirs] = [readSide(value.give), readSide(value.get)]
      return isCount(to) && mine && theirs ? { type, to, give: mine, get: theirs } : null
    }
    // ADVANCE belongs to the server's clock.
    default:
      return null
  }
}

function readSide(value: unknown): TradeSide | null {
  if (!isObject(value)) return null
  const { cash, properties, jailCards } = value
  if (!isCash(cash) || !isCount(jailCards) || !Array.isArray(properties) || !properties.every(isProperty)) return null
  return { cash, jailCards, properties }
}

const HIDDEN = 'HIDDEN'

/**
 * The game as one seat may see it. Everyone else is marked as a rival, which is
 * how the screens tell whose controls to show; secrets never leave the server.
 */
export function viewFor(game: GameState, seat: number): GameState {
  return {
    ...game,
    rng: 0,
    decks: { CHANCE: [], LIFESTYLE: [] },
    pendingFortune: game.pendingFortune !== null && game.currentPlayer !== seat ? HIDDEN : game.pendingFortune,
    properties: Object.fromEntries(
      Object.entries(game.properties).map(([index, property]) => [
        index,
        { ...property, fortuneCard: property.fortuneCard === null ? null : HIDDEN },
      ]),
    ),
    players: game.players.map((player) => ({
      ...player,
      isAI: player.id !== seat,
      fortuneCards: player.id === seat ? player.fortuneCards : player.fortuneCards.map(() => HIDDEN),
    })),
  }
}
