/** A player holding at least this much liquid cash wins immediately. */
export const WINNING_CASH = 1_000_000

export const BILL_DENOMINATIONS = [1_000, 5_000, 10_000, 20_000, 50_000, 100_000] as const

/** Each player starts with this many of every denomination. */
export const STARTING_BILLS_PER_DENOMINATION = 2

export const STARTING_CASH =
  STARTING_BILLS_PER_DENOMINATION * BILL_DENOMINATIONS.reduce((sum, bill) => sum + bill, 0)

/** The table may agree on another amount, short of what a couple of salaries would win with. */
export const STARTING_CASH_RANGE = { min: 100_000, max: 750_000, step: 10_000 } as const

/** Share of the list price the bank pays for a property. */
export const SALE_SHARE = 0.75

export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 4

/** GO salary by mover tier, as printed on the GO space. */
export const GO_SALARY = { 1: 150_000, 3: 200_000, 5: 250_000 } as const
export const UPGRADE_COST = 50_000

export const JAIL_FINE = 50_000
export const MAX_JAIL_TURNS = 3
export const DOUBLES_TO_JAIL = 3

/** Opening bid and smallest raise. */
export const MIN_BID = 1_000

export const HOUSE_SUPPLY = 32
export const HOTEL_SUPPLY = 12
/** `buildings` runs 0-4 for houses; 5 means a hotel. */
export const HOTEL_LEVEL = 5
