import type { Dice } from './types.ts'

/*
 * Seeded generator (mulberry32). Its state lives in GameState, which keeps the
 * reducer pure: the same state and action always give the same result.
 */
interface HasRng {
  rng: number
}

export function nextRandom(holder: HasRng): number {
  holder.rng = (holder.rng + 0x6d2b79f5) >>> 0
  let t = holder.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
}

export function nextInt(holder: HasRng, max: number): number {
  return Math.floor(nextRandom(holder) * max)
}

export function nextDice(holder: HasRng): Dice {
  return [nextInt(holder, 6) + 1, nextInt(holder, 6) + 1]
}

export function shuffle<T>(holder: HasRng, items: readonly T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = nextInt(holder, i + 1)
    ;[result[i], result[j]] = [result[j] as T, result[i] as T]
  }
  return result
}
