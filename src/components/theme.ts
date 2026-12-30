import type { ColorGroup, Tier } from '../engine/types.ts'
import { isFrench } from '../i18n/language.ts'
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

export const PLAYER_COLORS = ['#e3a35c', '#7db4d2', '#ad9ad4', '#94bd97'] as const

export function playerColor(id: number): string {
  return PLAYER_COLORS[id] ?? PLAYER_COLORS[0]
}

export const MOVER_NAMES: Readonly<Record<Fleet, Readonly<Record<Tier, string>>>> = {
  CARS: { 1: 'Taxi', 3: 'Sahara 4x4', 5: 'Wedding Cortège' },
  MOTOS: { 1: 'Bakery Moped', 3: 'Scooter', 5: 'Desert Rally Bike' },
  BOATS: { 1: 'Fishing Boat', 3: 'Corsair Xebec', 5: 'Superyacht' },
  PLANES: { 1: 'Sahara Mail Plane', 3: 'Water Bomber', 5: 'Private Jet' },
}

export const TIER_NAMES: Readonly<Record<Tier, string>> = {
  1: 'Basic',
  3: 'Up-and-Coming',
  5: 'High Life',
}

const locale = () => (isFrench() ? 'fr-FR' : 'en-US')

/** M372k, for prices and buttons. */
export function money(amount: number): string {
  return amount === 0 ? 'M0' : `M${(amount / 1_000).toLocaleString(locale())}k`
}

/** M372,000, where the exact figure matters. */
export function exactMoney(amount: number): string {
  return `M${amount.toLocaleString(locale())}`
}
