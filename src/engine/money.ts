import { BILL_DENOMINATIONS, STARTING_BILLS_PER_DENOMINATION, STARTING_CASH } from './constants.ts'

export interface BillStack {
  value: (typeof BILL_DENOMINATIONS)[number]
  count: number
}

/**
 * Cash laid out as paper bills, largest first. Anyone holding at least the
 * starting cash keeps two of each bill as change; the rest is made up of the
 * fewest bills possible.
 */
export function toBills(cash: number): BillStack[] {
  const change = cash >= STARTING_CASH ? STARTING_BILLS_PER_DENOMINATION : 0
  let left = cash - (change > 0 ? STARTING_CASH : 0)
  return [...BILL_DENOMINATIONS].reverse().map((value) => {
    const count = Math.floor(left / value)
    left -= count * value
    return { value, count: count + change }
  })
}
