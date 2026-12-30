import { BOARD } from '../engine/board.ts'
import { BILL_DENOMINATIONS } from '../engine/constants.ts'
import type { BillStack } from '../engine/money.ts'

/** Each side is two corners and seven tiles; a corner is 1.6 tiles deep. */
const CORNER = 1.6
/** The board's width, in tiles. */
export const SPAN = CORNER * 2 + 7

export type Side = 'BOTTOM' | 'LEFT' | 'TOP' | 'RIGHT'

export interface TileRect {
  side: Side
  corner: boolean
  /** Percentages of the board's width. */
  left: number
  top: number
  width: number
  height: number
}

const percent = (units: number) => (units / SPAN) * 100

/** Share of the board taken by the tiles on each edge. */
export const EDGE = percent(CORNER)

/** GO sits bottom right and play runs clockwise. */
export function tileRect(index: number): TileRect {
  const step = index % 8
  const far = SPAN - CORNER
  const corner = step === 0
  const long = corner ? CORNER : 1
  // Distance from the corner this side starts at, and the same measured from the other end.
  const forward = corner ? 0 : CORNER + step - 1
  const backward = corner ? far : far - step
  const rect = (side: Side, left: number, top: number, width: number, height: number) => ({
    side,
    corner,
    left: percent(left),
    top: percent(top),
    width: percent(width),
    height: percent(height),
  })
  if (index < 8) return rect('BOTTOM', backward, far, long, CORNER)
  if (index < 16) return rect('LEFT', 0, backward, CORNER, long)
  if (index < 24) return rect('TOP', forward, 0, long, CORNER)
  return rect('RIGHT', far, forward, CORNER, long)
}

export function tileCenter(index: number): { x: number; y: number } {
  const { left, top, width, height } = tileRect(index)
  return { x: left + width / 2, y: top + height / 2 }
}

/** Every space touched moving forward, both ends included. */
export function pathBetween(from: number, to: number): number[] {
  const steps = (to - from + BOARD.length) % BOARD.length || BOARD.length
  return Array.from({ length: steps + 1 }, (_, step) => (from + step) % BOARD.length)
}

/** Quarter turns that make each side's spaces face the person sitting there. */
const TURN: Record<Side, number> = { BOTTOM: 0, LEFT: -Math.PI / 2, TOP: Math.PI, RIGHT: Math.PI / 2 }

export interface TablePoint {
  x: number
  z: number
  /** Rotation about the vertical axis. */
  turn: number
}

/**
 * A point on the 3D table, one unit per tile, with the board's center at 0, 0.
 * `across` runs left to right as read from that side; `out` runs towards the rim.
 */
export function tilePoint(index: number, across = 0, out = 0): TablePoint {
  const center = tileCenter(index)
  const turn = TURN[tileRect(index).side]
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  return {
    x: (center.x / 100 - 0.5) * SPAN + across * cos + out * sin,
    z: (center.y / 100 - 0.5) * SPAN - across * sin + out * cos,
    turn,
  }
}

/** The space under a point on the 3D table, if any. */
export function tileAt(x: number, z: number): number | null {
  const left = (x / SPAN + 0.5) * 100
  const top = (z / SPAN + 0.5) * 100
  const found = BOARD.findIndex((_, index) => {
    const rect = tileRect(index)
    return left >= rect.left && left < rect.left + rect.width && top >= rect.top && top < rect.top + rect.height
  })
  return found === -1 ? null : found
}

/** Width of each side panel on a wide screen: whatever a full-height board leaves over. Matches `--side` in index.css. */
export function sideWidth(width: number, height: number): number {
  return Math.min(420, Math.max(250, (width - height * 1.05) / 2 - 8))
}

/** Straight up the board, as an angle. */
const MIDDLE = -Math.PI / 2

/** Where the diamond is printed, as a distance down from the board's center. */
export const DIAMOND_Z = -0.75

export interface BankSpot {
  value: BillStack['value']
  x: number
  z: number
  /** Rotation about the vertical axis. */
  turn: number
}

/** The bank: one pile of each bill, fanned in an arc over the diamond. Units as in `tilePoint`. */
export const BANK_SPOTS: readonly BankSpot[] = BILL_DENOMINATIONS.map((value, n) => {
  const angle = MIDDLE + (n - (BILL_DENOMINATIONS.length - 1) / 2) * 0.57
  return {
    value,
    x: Math.cos(angle) * 2.5,
    z: DIAMOND_Z + Math.sin(angle) * 1.9,
    turn: (MIDDLE - angle) * 0.75,
  }
})
