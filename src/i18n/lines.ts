import { DECKS, FORTUNE_CARDS } from '../engine/cards.ts'
import { isFrench } from './language.ts'
import { cardText } from './t.ts'

/*
 * The game writes its history and announcements in English, and an online table
 * shares one history. So each screen puts those lines into its own language.
 */

const CARDS = new Map([...DECKS.CHANCE, ...DECKS.LIFESTYLE, ...FORTUNE_CARDS].map((card) => [card.title, card]))

function quoted(title: string): string {
  const card = CARDS.get(title)
  return `« ${card ? cardText(card).title : title} »`
}

type Rule = readonly [RegExp, (...parts: string[]) => string]

const M = String.raw`(M[\d,.]+k?)`

/** What a player did, without their name in front. */
const DEEDS: readonly Rule[] = [
  [/^rolls (\d) \+ (\d)$/, (a, b) => `lance ${a} + ${b}`],
  [/^rolls (\d) \+ (\d): success$/, (a, b) => `lance ${a} + ${b} : gagné`],
  [/^rolls (\d) \+ (\d): no luck$/, (a, b) => `lance ${a} + ${b} : perdu`],
  [new RegExp(`^buys (.+) for ${M}$`), (city, price) => `achète ${city} pour ${price}`],
  [new RegExp(`^owes (.+) ${M} rent$`), (name, rent) => `doit ${rent} de loyer à ${name}`],
  [new RegExp(`^bids ${M}$`), (bid) => `mise ${bid}`],
  [new RegExp(`^wins (.+) for ${M}$`), (city, price) => `remporte ${city} pour ${price}`],
  [new RegExp(`^collects ${M} from GO$`), (salary) => `reçoit ${salary} au Départ`],
  [/^collects no rent in Kharrouba$/, () => 'ne touche pas de loyer à Kharrouba'],
  [/^upgrades to (.+)$/, (tier) => `passe à ${tier}`],
  [/^builds a house on (.+)$/, (city) => `construit une maison à ${city}`],
  [/^builds a hotel on (.+)$/, (city) => `construit un hôtel à ${city}`],
  [/^repays the mortgage on (.+)$/, (city) => `lève l’hypothèque sur ${city}`],
  [new RegExp(`^sells (.+) to the bank for ${M}$`), (city, price) => `vend ${city} à la banque pour ${price}`],
  [/^sells a building on (.+)$/, (city) => `vend un bâtiment à ${city}`],
  [/^mortgages (.+)$/, (city) => `hypothèque ${city}`],
  [/^declines the trade$/, () => 'refuse l’échange'],
  [/^goes bankrupt$/, () => 'fait faillite'],
  [/^stays in Kharrouba$/, () => 'reste à Kharrouba'],
  [/^goes to Kharrouba$/, () => 'va à Kharrouba'],
  [/^leaves Kharrouba$/, () => 'sort de Kharrouba'],
  [/^draws (.+)$/, (title) => `pioche ${quoted(title)}`],
  [/^keeps a Fortune card$/, () => 'garde une carte Fortune'],
  [/^uses Fortune card (.+)$/, (title) => `utilise la carte Fortune ${quoted(title)}`],
  [/^plays (.+)$/, (title) => `joue ${quoted(title)}`],
  [/^wins!$/, () => 'gagne la partie !'],
  [/^(.+) and (.+) complete a deal$/, (a, b) => `${a} et ${b} concluent un échange`],
  [/^(.+) goes to auction$/, (city) => `${city} : aux enchères`],
  [/^Nobody bids on (.+)$/, (city) => `Personne ne mise sur ${city}`],
]

const NOTICES: readonly Rule[] = [
  [/^No bids\. (.+) stays unowned$/, (city) => `Aucune offre. ${city} reste à vendre`],
  [new RegExp(`^Sold! (.+) wins (.+) for ${M}$`), (name, city, price) => `Adjugé ! ${name} remporte ${city} pour ${price}`],
  [/^(.+) accepts your offer$/, (name) => `${name} accepte votre offre`],
  [/^(.+) declines your offer$/, (name) => `${name} refuse votre offre`],
  [/^(.+) plays (Quiet Takeover|Straight Swap) on (.+) for (.+)$/, (name, title, target, city) => `${name} joue ${quoted(title)} contre ${target} pour ${city}`],
  [/^(.+?) plays (.+)$/, (name, title) => `${name} joue ${quoted(title)}`],
]

function reword(line: string, rules: readonly Rule[]): string {
  if (!isFrench()) return line
  for (const [pattern, write] of rules) {
    const found = pattern.exec(line)
    if (found) return write(...found.slice(1))
  }
  return line
}

export const historyLine = (text: string) => reword(text, DEEDS)
export const noticeLine = (text: string) => reword(text, NOTICES)
