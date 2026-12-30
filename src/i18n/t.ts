import type { Card, FortuneCard } from '../engine/types.ts'
import { CARDS_FR, FR } from './fr.ts'
import { isFrench } from './language.ts'

type Values = Record<string, string | number>

const fill = (text: string, values: Values) =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole))

/** A phrase in the player's language. Only phrases with a French version are allowed. */
export function t(phrase: keyof typeof FR, values: Values = {}): string {
  return fill(isFrench() ? FR[phrase] : phrase, values)
}

/** The same for wording that comes from data, left as it is when there's no French for it. */
export function tr(text: string): string {
  return isFrench() ? ((FR as Record<string, string>)[text] ?? text) : text
}

/** A card's words. Fortune cards come in numbered copies that share theirs. */
export function cardText({ id, title, text }: Pick<Card | FortuneCard, 'id' | 'title' | 'text'>): { title: string; text: string } {
  const french = isFrench() ? CARDS_FR[id.replace(/-\d+$/, '')] : undefined
  return french ? { title: french[0], text: french[1] } : { title, text }
}
