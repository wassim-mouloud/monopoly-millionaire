import type { ColorGroup, Tier } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'

export const GROUP_COLORS: Readonly<Record<ColorGroup, string>> = {
  BROWN: '#8a5a33',
  LIGHT_BLUE: '#93d5f0',
  PINK: '#d9529c',
  ORANGE: '#ee8a2b',
  RED: '#d32f3f',
  YELLOW: '#f3d13b',
  GREEN: '#219a58',
  BLUE: '#2a4bc4',
}

/** Header text that stays readable on each group color. */
export const GROUP_INK: Readonly<Record<ColorGroup, string>> = {
  BROWN: '#fffaf0',
  LIGHT_BLUE: '#121214',
  PINK: '#121214',
  ORANGE: '#121214',
  RED: '#fffaf0',
  YELLOW: '#121214',
  GREEN: '#121214',
  BLUE: '#fffaf0',
}

export const PLAYER_COLORS = ['#ff6b4a', '#5cc8ff', '#c08cff', '#86e39a'] as const

export function playerColor(id: number): string {
  return PLAYER_COLORS[id] ?? PLAYER_COLORS[0]
}

export const MOVER_NAMES: Readonly<Record<Fleet, Readonly<Record<Tier, string>>>> = {
  SEA: { 1: 'Rowboat', 3: 'Speedboat', 5: 'Superyacht' },
  AIR: { 1: 'Car', 3: 'Jet', 5: 'Private Jet' },
}

export const TIER_NAMES: Readonly<Record<Tier, string>> = {
  1: 'Basic',
  3: 'Up-and-Coming',
  5: 'High Life',
}

/** M372k, for prices and buttons. */
export function money(amount: number): string {
  return amount === 0 ? 'M0' : `M${(amount / 1_000).toLocaleString('en-US')}k`
}

/** M372,000, where the exact figure matters. */
export function exactMoney(amount: number): string {
  return `M${amount.toLocaleString('en-US')}`
}
