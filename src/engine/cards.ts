import type { Card, CardEffect, DeckName, FortuneCard, FortuneEffect, TierAmounts } from './types.ts'

/*
 * Card counts (14 / 14 / 22) and the cards marked "rulebook" come from the
 * official Hasbro rulebook. It doesn't list the rest, so those are original.
 */

const tiers = (one: number, three: number, five: number): TierAmounts => ({
  1: one * 1_000,
  3: three * 1_000,
  5: five * 1_000,
})

const card = (id: string, title: string, text: string, effect: CardEffect): Card => ({
  id,
  title,
  text,
  effect,
})

/** Good news comes from FC Barcelona, bad news from Real Madrid. */
const LIFESTYLE: Card[] = [
  // rulebook
  card('ML01', 'Treble Season', 'Your investments in FC Barcelona grew after a historic treble. Collect M50k / M100k / M200k.', { type: 'COLLECT', amounts: tiers(50, 100, 200) }),
  // rulebook
  card('ML02', 'Socio Bonus', 'Your FC Barcelona membership finally pays off. Collect M10k / M25k / M50k.', { type: 'COLLECT', amounts: tiers(10, 25, 50) }),
  card('ML03', 'Camp Nou Box', 'You rent out your Barça box for El Clásico. Collect M20k / M50k / M100k.', { type: 'COLLECT', amounts: tiers(20, 50, 100) }),
  card('ML04', 'La Masia Gem', 'The kid you spotted signs for the Barça first team. Collect M25k / M60k / M120k.', { type: 'COLLECT', amounts: tiers(25, 60, 120) }),
  card('ML05', 'Shirt Designer', 'FC Barcelona picks your design for the new home shirt. Collect M15k / M35k / M70k.', { type: 'COLLECT', amounts: tiers(15, 35, 70) }),
  card('ML06', 'Tiki-Taka Royalties', 'Your book on the Barça passing game is a bestseller. Collect M10k / M30k / M60k.', { type: 'COLLECT', amounts: tiers(10, 30, 60) }),
  card('ML07', 'Bernabéu Season Ticket', 'You bought a Real Madrid season ticket by mistake. No refunds. Pay M10k / M20k / M40k.', { type: 'PAY', amounts: tiers(10, 20, 40) }),
  card('ML08', 'Real Madrid Shares', 'Your investments in Real Madrid crashed overnight. Pay M15k / M30k / M60k.', { type: 'PAY', amounts: tiers(15, 30, 60) }),
  card('ML09', 'Boxes of White Shirts', 'You stocked up on Real Madrid shirts. Nobody wants them. Pay M5k / M15k / M30k.', { type: 'PAY', amounts: tiers(5, 15, 30) }),
  card('ML10', 'Clásico Party', 'Barça win El Clásico at your place. Collect M10k / M15k / M20k from each player.', { type: 'COLLECT_FROM_EACH', amounts: tiers(10, 15, 20) }),
  card('ML11', 'Lost Clásico Bet', 'You backed Real Madrid. What were you thinking? Pay each player M5k / M10k / M15k.', { type: 'PAY_EACH', amounts: tiers(5, 10, 15) }),
  card('ML12', 'Victory Parade', 'Hop on the FC Barcelona open-top bus. Advance to GO.', { type: 'MOVE_TO', space: 0 }),
  card('ML13', 'Culé Lawyer', 'A fellow Barça fan takes your case for free. Get Out of Kharrouba Free. Keep until needed.', { type: 'JAIL_FREE' }),
  card('ML14', 'Wrong Stand', 'You cheered for Real Madrid among the Barça fans. Go directly to Kharrouba. Do not pass GO.', { type: 'GO_TO_JAIL' }),
]

const CHANCE: Card[] = [
  // rulebook
  card('CH01', 'Open a Restaurant', 'To make M150k, roll doubles / 8-12 / 5-12.', { type: 'ROLL_TO_COLLECT', amount: 150_000, targets: { 1: 'DOUBLES', 3: 8, 5: 5 } }),
  card('CH02', 'Stock Tip', 'To make M100k, roll 9-12 / 7-12 / 5-12.', { type: 'ROLL_TO_COLLECT', amount: 100_000, targets: { 1: 9, 3: 7, 5: 5 } }),
  card('CH03', 'Talent Show', 'To make M50k, roll 8-12 / 6-12 / 4-12.', { type: 'ROLL_TO_COLLECT', amount: 50_000, targets: { 1: 8, 3: 6, 5: 4 } }),
  card('CH04', 'Advance to GO', 'Payday! Advance to GO.', { type: 'MOVE_TO', space: 0 }),
  card('CH05', 'Dream Address', 'Advance to Alger.', { type: 'MOVE_TO', space: 31 }),
  card('CH06', 'Opening Night', 'Advance to Tipaza.', { type: 'MOVE_TO', space: 20 }),
  card('CH07', 'Test Drive', 'Advance to Tamanrasset.', { type: 'MOVE_TO', space: 1 }),
  card('CH08', 'Investment Matures', 'Collect M20k / M40k / M80k.', { type: 'COLLECT', amounts: tiers(20, 40, 80) }),
  card('CH09', 'Inheritance', 'Collect M30k / M50k / M75k.', { type: 'COLLECT', amounts: tiers(30, 50, 75) }),
  card('CH10', 'Speeding Fine', 'Pay M10k / M15k / M25k.', { type: 'PAY', amounts: tiers(10, 15, 25) }),
  card('CH11', 'Property Repairs', 'Pay M5k per house and M20k per hotel.', { type: 'PAY_PER_BUILDING', house: 5_000, hotel: 20_000 }),
  card('CH12', 'Get Out of Kharrouba Free', 'Keep until needed.', { type: 'JAIL_FREE' }),
  card('CH13', 'Go to Kharrouba', 'Go directly to Kharrouba. Do not pass GO.', { type: 'GO_TO_JAIL' }),
  card('CH14', 'Winning Bet', 'Collect M10k / M15k / M20k from each player.', { type: 'COLLECT_FROM_EACH', amounts: tiers(10, 15, 20) }),
]

const fortune = (
  copies: number,
  id: string,
  title: string,
  timing: FortuneCard['timing'],
  text: string,
  effect: FortuneEffect,
): FortuneCard[] =>
  Array.from({ length: copies }, (_, n) => ({ id: `${id}-${n + 1}`, title, timing, text, effect }))

const FORTUNE: FortuneCard[] = [
  // rulebook
  ...fortune(3, 'TRIP', 'Weekend Away!', 'USE_NOW', 'Buy or auction this space, then advance to the next unowned property and buy or auction it.', { type: 'TAKE_A_TRIP' }),
  ...fortune(4, 'WINDFALL', 'Windfall', 'USE_NOW', 'Collect M30k.', { type: 'COLLECT', amount: 30_000 }),
  ...fortune(2, 'BARGAIN', 'Insider Deal', 'USE_NOW', 'You may buy this property for half price.', { type: 'HALF_PRICE' }),
  ...fortune(2, 'TOAST', 'Toast of the Town', 'USE_NOW', 'Collect M10k from each player.', { type: 'COLLECT_FROM_EACH', amount: 10_000 }),
  ...fortune(2, 'SPREE', 'Shopping Spree', 'USE_NOW', 'Pay M20k.', { type: 'PAY', amount: 20_000 }),
  // rulebook (Not Today, Quiet Takeover and Straight Swap are all named there)
  ...fortune(3, 'NO', 'Not Today!', 'KEEP', 'Refuse to pay rent, or cancel a Quiet Takeover or Straight Swap played on you.', { type: 'JUST_SAY_NO' }),
  ...fortune(1, 'SLY', 'Quiet Takeover', 'KEEP', 'Take a property from another player. It cannot be part of a full set.', { type: 'SLY_DEAL' }),
  ...fortune(2, 'FORCED', 'Straight Swap', 'KEEP', 'Swap one of your properties for another player\'s. Theirs cannot be part of a full set.', { type: 'FORCED_DEAL' }),
  ...fortune(3, 'STASH', 'Secret Stash', 'KEEP', 'Collect M50k whenever you choose.', { type: 'COLLECT', amount: 50_000 }),
]

export const DECKS: Readonly<Record<DeckName, readonly Card[]>> = { CHANCE, LIFESTYLE }
export const FORTUNE_CARDS: readonly FortuneCard[] = FORTUNE

const cardsById = new Map([...CHANCE, ...LIFESTYLE].map((c) => [c.id, c]))
const fortuneById = new Map(FORTUNE.map((c) => [c.id, c]))

export function getCard(id: string): Card {
  const found = cardsById.get(id)
  if (!found) throw new Error(`Unknown card ${id}`)
  return found
}

export function getFortuneCard(id: string): FortuneCard {
  const found = fortuneById.get(id)
  if (!found) throw new Error(`Unknown Fortune card ${id}`)
  return found
}
