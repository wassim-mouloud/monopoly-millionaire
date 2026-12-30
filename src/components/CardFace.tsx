import { cardText, t } from '../i18n/t.ts'
import { motion } from 'framer-motion'
import { getCard, getFortuneCard } from '../engine/cards.ts'
import type { DeckName } from '../engine/types.ts'
import { ChanceMark } from './ChanceMark.tsx'
import { ClubFront } from './ClubCard.tsx'
import { Diamond } from './Diamond.tsx'
import { Emblem } from './Emblem.tsx'
import { picture, slotFor } from './pictures.ts'

type Kind = DeckName | 'FORTUNE'

const HEADINGS = {
  CHANCE: 'Chance',
  LIFESTYLE: 'Millionaire Lifestyle',
  FORTUNE: 'Fortune',
} as const satisfies Record<Kind, string>

const FACE = 'col-start-1 row-start-1 flex min-h-56 w-full flex-col items-center rounded-lg p-2.5 text-center backface-hidden'

/** The dark back shared by all three decks. */
function Back({ kind }: { kind: Kind }) {
  const photo = picture(slotFor.cardBack(kind)) ?? picture('card-back')
  if (photo) return <img src={photo} alt="" className={`${FACE} h-full object-cover p-0!`} />
  return (
    <div className={`${FACE} justify-center border-2 border-bone bg-[repeating-linear-gradient(45deg,#08080a_0_7px,#1a1a1f_7px_14px)] text-bone shadow-[0_1px_0_#e0d3b0,0_2px_0_#cdbd94,0_3px_0_#a8966c,0_8px_16px_rgb(0_0_0/0.6)]`}>
      <span className="grid size-24 place-items-center rounded-full border border-bone/60 bg-onyx-deep">
        {kind === 'CHANCE' && <ChanceMark className="size-16" />}
        {kind === 'LIFESTYLE' && <Diamond className="w-18" />}
        {kind === 'FORTUNE' && <Emblem className="w-16" />}
      </span>
      <span className="mt-3 font-display text-lg leading-tight text-ivory">{t(HEADINGS[kind])}</span>
    </div>
  )
}

interface FlipProps {
  kind: Kind
  /** Left out for a card that must stay face down. */
  front?: { photo: string | undefined; title: string; text: string; footer?: string; clubCard?: string }
}

/** Lands face down, lifts, and turns over. */
function FlipCard({ kind, front }: FlipProps) {
  if (!front) {
    return (
      <motion.div
        role="img"
        aria-label={t('Face-down {kind} card', { kind: t(HEADINGS[kind]) })}
        animate={{ rotate: [0, -3, 3, 0], y: [0, -6, 0] }}
        transition={{ duration: 0.8, ease: 'easeInOut' }}
      >
        <Back kind={kind} />
      </motion.div>
    )
  }
  return (
    <div style={{ perspective: 900 }}>
      <motion.article
        className="grid transform-3d"
        initial={{ rotateY: 180, scale: 0.9 }}
        animate={{ rotateY: 0, scale: [0.9, 1.1, 1] }}
        transition={{ duration: 0.75, delay: 0.12, ease: [0.3, 0.1, 0.2, 1] }}
      >
        <div aria-hidden className="col-start-1 row-start-1 rotate-y-180 backface-hidden">
          <Back kind={kind} />
        </div>
        <Front kind={kind} {...front} />
      </motion.article>
    </div>
  )
}

function Front({ kind, photo, title, text, footer, clubCard }: { kind: Kind } & NonNullable<FlipProps['front']>) {
  if (photo) {
    return (
      <div className={`${FACE} card-stock text-ink`}>
        <img src={photo} alt="" className="max-h-52 w-full rounded object-contain" />
        {/* What the game will actually do, in case the photographed card differs. */}
        <p className="mt-1.5 text-xs leading-snug">
          <strong className="font-semibold">{title}.</strong> {text}
        </p>
      </div>
    )
  }
  if (clubCard) return <ClubFront cardId={clubCard} className={FACE} />
  return (
    <div className={`${FACE} card-stock text-ink`}>
      <span aria-hidden className="pointer-events-none absolute inset-1.5 rounded border border-stone/60" />
      <p className="mt-1 text-xs font-medium">{t(HEADINGS[kind])}</p>
      <div className="my-2 text-stone">
        {kind === 'CHANCE' ? (
          <span className="grid size-18 place-items-center rounded-full bg-onyx-deep ring-1 ring-ink/40 ring-offset-2 ring-offset-cream">
            <ChanceMark className="size-13" />
          </span>
        ) : (
          <Diamond className="w-14" />
        )}
      </div>
      <h3 className="font-display text-base leading-tight font-semibold">{title}</h3>
      <p className="mt-1.5 px-1 text-[13px] leading-snug">{text}</p>
      {footer && <p className="mt-auto pt-1.5 pb-1 text-xs font-semibold">{footer}</p>}
    </div>
  )
}

export function DeckCard({ deck, cardId }: { deck: DeckName; cardId: string }) {
  const card = getCard(cardId)
  return <FlipCard kind={deck} front={{ photo: picture(slotFor.cardFront(card.title)), ...cardText(card), ...(deck === 'LIFESTYLE' && { clubCard: cardId }) }} />
}

/** Fortune cards are private, so a rival's never turns over. */
export function FortuneFace({ cardId, hidden }: { cardId: string; hidden: boolean }) {
  if (hidden) return <FlipCard kind="FORTUNE" />
  const card = getFortuneCard(cardId)
  const footer = card.timing === 'KEEP' ? t('Keep until needed') : t('Use now')
  return <FlipCard kind="FORTUNE" front={{ photo: picture(slotFor.cardFront(card.title)), ...cardText(card), footer }} />
}
