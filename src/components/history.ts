export type HistoryKind =
  | 'ROLL' | 'BUY' | 'PAY' | 'EARN' | 'BUILD' | 'CARD' | 'AUCTION' | 'DEAL' | 'JAIL' | 'FREE' | 'UPGRADE' | 'BANK' | 'WIN' | 'OUT' | 'OTHER'

export interface HistoryLine {
  /** Whose line this is, or null when it's about the table. */
  player: number | null
  /** The text without that player's name. */
  text: string
  kind: HistoryKind
  dice: readonly [number, number] | null
}

/** Tested in order, so the more particular wording comes first. */
const KINDS: readonly (readonly [RegExp, HistoryKind])[] = [
  [/^rolls /, 'ROLL'],
  [/^buys /, 'BUY'],
  [/^owes /, 'PAY'],
  [/^collects no rent/, 'JAIL'],
  [/^collects /, 'EARN'],
  [/^upgrades /, 'UPGRADE'],
  [/^builds /, 'BUILD'],
  [/^(repays|sells|mortgages) /, 'BANK'],
  [/^goes to Kharrouba|^stays in Kharrouba/, 'JAIL'],
  [/^leaves Kharrouba/, 'FREE'],
  [/^goes bankrupt/, 'OUT'],
  [/^wins!/, 'WIN'],
  [/^(bids|wins) |goes to auction$|^Nobody bids/, 'AUCTION'],
  [/complete a deal$|^declines the trade/, 'DEAL'],
  [/^(draws|keeps|uses|plays) /, 'CARD'],
]

/** Works out who and what a line of the game's log is about, for drawing it. */
export function readHistory(entry: string, names: readonly string[]): HistoryLine {
  let player: number | null = null
  names.forEach((name, n) => {
    // The longest match, so "Player 1" never claims a line about "Player 10".
    if (entry.startsWith(`${name} `) && name.length > (player === null ? 0 : (names[player]?.length ?? 0))) player = n
  })
  const name = player === null ? undefined : names[player]
  const shared = name !== undefined && entry.startsWith(`${name} and `)
  const text = name === undefined || shared ? entry : entry.slice(name.length + 1)
  const kind = KINDS.find(([pattern]) => pattern.test(text))?.[1] ?? 'OTHER'
  const thrown = /^rolls (\d) \+ (\d)/.exec(text)
  return { player: shared ? null : player, text, kind, dice: thrown ? [Number(thrown[1]), Number(thrown[2])] : null }
}
