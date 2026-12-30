export type Phase =
  | 'PRE_ROLL'
  | 'ROLLING'
  | 'MOVING'
  | 'PASSING_GO_UPGRADE'
  | 'FORTUNE_RESOLUTION'
  | 'SPACE_ACTION'
  | 'AUCTION'
  | 'TRADE'
  | 'BUILD'
  /** A player owes more than they hold and must raise money or go bankrupt. */
  | 'DEBT'
  | 'TURN_END'
  | 'GAME_OVER'

export type Tier = 1 | 3 | 5
export type PlayerId = number
export type Dice = readonly [number, number]
export type DeckName = 'CHANCE' | 'LIFESTYLE'

export type ColorGroup =
  | 'BROWN'
  | 'LIGHT_BLUE'
  | 'PINK'
  | 'ORANGE'
  | 'RED'
  | 'YELLOW'
  | 'GREEN'
  | 'BLUE'

export interface PropertySpace {
  kind: 'PROPERTY'
  name: string
  group: ColorGroup
  price: number
  /** Indexed by `buildings`: base rent, 1-4 houses, hotel. */
  rents: readonly [number, number, number, number, number, number]
  mortgage: number
  /** Price of each house, and of the hotel that replaces four of them. */
  buildCost: number
}

export type Space =
  | PropertySpace
  | { kind: 'GO' | 'JAIL' | 'FREE_PARKING' | 'GO_TO_JAIL'; name: string }
  | { kind: 'CARD'; name: string; deck: DeckName }

/** Amounts for the 1★, 3★ and 5★ tiers. */
export type TierAmounts = Readonly<Record<Tier, number>>

export type CardEffect =
  | { type: 'COLLECT' | 'PAY' | 'COLLECT_FROM_EACH' | 'PAY_EACH'; amounts: TierAmounts }
  /** Roll at least the tier's target (or any double) to collect. */
  | { type: 'ROLL_TO_COLLECT'; amount: number; targets: Readonly<Record<Tier, number | 'DOUBLES'>> }
  | { type: 'MOVE_TO'; space: number }
  | { type: 'PAY_PER_BUILDING'; house: number; hotel: number }
  | { type: 'GO_TO_JAIL' }
  | { type: 'JAIL_FREE' }

export interface Card {
  id: string
  title: string
  text: string
  effect: CardEffect
}

export type FortuneEffect =
  | { type: 'COLLECT' | 'PAY' | 'COLLECT_FROM_EACH'; amount: number }
  /** The property being landed on costs half price. */
  | { type: 'HALF_PRICE' }
  /** After buying or auctioning this space, advance to the next unowned property. */
  | { type: 'TAKE_A_TRIP' }
  | { type: 'JUST_SAY_NO' }
  | { type: 'SLY_DEAL' }
  | { type: 'FORCED_DEAL' }

export interface FortuneCard {
  id: string
  title: string
  text: string
  timing: 'USE_NOW' | 'KEEP'
  effect: FortuneEffect
}

export interface Player {
  id: PlayerId
  name: string
  isAI: boolean
  cash: number
  tier: Tier
  position: number
  inJail: boolean
  /** Failed attempts to roll out during the current stay. */
  jailTurns: number
  jailCards: { deck: DeckName; cardId: string }[]
  fortuneCards: string[]
  bankrupt: boolean
}

export interface PropertyState {
  owner: PlayerId | null
  /** 0-4 houses, 5 = hotel. */
  buildings: number
  mortgaged: boolean
  /** Face-down Fortune card, until someone lands here. */
  fortuneCard: string | null
}

export type SpaceAction =
  | { kind: 'BUY'; property: number; price: number }
  | { kind: 'RENT'; property: number; owner: PlayerId; amount: number }
  | { kind: 'CARD'; deck: DeckName; cardId: string }

export interface Auction {
  property: number
  highBid: number
  highBidder: PlayerId | null
  /** Players still in, in bidding order; the first one acts next. */
  bidders: PlayerId[]
}

export interface TradeSide {
  cash: number
  properties: number[]
  jailCards: number
}

export interface Trade {
  from: PlayerId
  to: PlayerId
  give: TradeSide
  get: TradeSide
  /** From a Sly/Straight Swap: `to` cannot decline except with Not Today. */
  forced: boolean
  returnPhase: Phase
}

export interface Debt {
  from: PlayerId
  to: PlayerId | 'BANK'
  amount: number
}

/** Where the turn continues once all debts are paid. */
export type Resume = 'SPACE_ACTION' | 'FINISH_SPACE' | 'MOVE_DICE'

export interface GameState {
  /** House rule, agreed before the game: do players in Kharrouba still collect rent? */
  jailRent: boolean
  phase: Phase
  players: Player[]
  currentPlayer: PlayerId
  turn: number
  /** Keyed by board index. */
  properties: Record<number, PropertyState>
  decks: Record<DeckName, string[]>
  fortuneDiscard: string[]
  houses: number
  hotels: number
  dice: Dice | null
  doublesCount: number
  /** The last roll was a double that earns another roll. */
  extraRoll: boolean
  /** Dice thrown for the latest "roll to collect" card. */
  cardRoll: Dice | null
  movement: { from: number; to: number; passesGo: boolean } | null
  pendingFortune: string | null
  halfPrice: boolean
  tripPending: boolean
  spaceAction: SpaceAction | null
  auction: Auction | null
  trade: Trade | null
  tradesProposed: number
  /** Phase to go back to when BUILD closes. */
  buildReturn: Phase | null
  debts: Debt[]
  resume: Resume | null
  winner: PlayerId | null
  winReason: 'MILLION' | 'LAST_STANDING' | null
  rng: number
  /** Most recent 200 entries; ids keep counting up. */
  log: { id: number; text: string }[]
}

export type GameAction =
  | { type: 'ROLL_DICE' }
  /** Leaves ROLLING or MOVING, once the UI has finished animating it. */
  | { type: 'ADVANCE' }
  | { type: 'PAY_JAIL_FINE' }
  | { type: 'USE_JAIL_CARD' }
  | { type: 'CHOOSE_UPGRADE'; upgrade: boolean }
  | { type: 'RESOLVE_FORTUNE' }
  | { type: 'PLAY_FORTUNE'; cardId: string; take?: number; give?: number }
  | { type: 'BUY_PROPERTY' }
  | { type: 'DECLINE_PROPERTY' }
  | { type: 'PAY_RENT' }
  | { type: 'RESOLVE_CARD' }
  | { type: 'BID'; amount: number }
  | { type: 'PASS_BID' }
  | { type: 'PROPOSE_TRADE'; to: PlayerId; give: TradeSide; get: TradeSide }
  | { type: 'RESPOND_TRADE'; accept: boolean }
  | { type: 'OPEN_BUILD' }
  | { type: 'CLOSE_BUILD' }
  /** Adds one house, or the hotel once four houses stand. */
  | { type: 'BUILD'; property: number }
  | { type: 'UNMORTGAGE'; property: number }
  | { type: 'SELL_BUILDING'; property: number }
  | { type: 'MORTGAGE'; property: number }
  /** Back to the bank, for good. */
  | { type: 'SELL_PROPERTY'; property: number }
  | { type: 'DECLARE_BANKRUPTCY' }
  | { type: 'END_TURN' }
