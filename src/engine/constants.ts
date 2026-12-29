/** A player holding at least this much liquid cash wins immediately. */
export const WINNING_CASH = 1_000_000

export const BILL_DENOMINATIONS = [1_000, 5_000, 10_000, 20_000, 50_000, 100_000] as const

/** Each player starts with this many of every denomination. */
export const STARTING_BILLS_PER_DENOMINATION = 2

export const STARTING_CASH =
  STARTING_BILLS_PER_DENOMINATION * BILL_DENOMINATIONS.reduce((sum, bill) => sum + bill, 0)
