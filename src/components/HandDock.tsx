import { cardText, t } from '../i18n/t.ts'
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { getFortuneCard } from '../engine/cards.ts'
import { getPlayer } from '../engine/rules.ts'
import type { FortuneCard, GameAction, GameState, PlayerId } from '../engine/types.ts'
import { Button } from './Button.tsx'
import { Diamond } from './Diamond.tsx'
import { picture, slotFor } from './pictures.ts'
import { playability } from './playable.ts'
import type { OpenPanel } from './Stage.tsx'

interface Props {
  game: GameState
  me: PlayerId
  dispatch: (action: GameAction) => void
  setPanel: (panel: OpenPanel) => void
}

const CARD_WIDTH = 88
/** The narrowest side panel, less room for the tilted ends. */
const FAN_WIDTH = 205

/** Held Fortune cards, fanned along the bottom of the screen. */
export function HandDock({ game, me, dispatch, setPanel }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const hand = getPlayer(game, me).fortuneCards.map(getFortuneCard)
  const open = hand.find((card) => card.id === selected)

  const play = (card: FortuneCard) => {
    setSelected(null)
    if (playability(game, me, card) === 'PICK') setPanel({ kind: 'DEAL', cardId: card.id })
    else dispatch({ type: 'PLAY_FORTUNE', cardId: card.id })
  }

  return (
    <section
      aria-label={t('Your Fortune cards')}
      className={`fixed inset-x-0 bottom-0 z-30 shrink-0 lg:static ${hand.length === 0 ? 'max-lg:hidden' : ''}`}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            key={open.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.15 }}
            className="mx-auto mb-3 flex w-[min(92vw,360px)] items-center gap-3 rounded-lg bg-cream p-3 text-ink shadow-[0_8px_24px_rgb(0_0_0/0.6)] max-lg:absolute max-lg:inset-x-0 max-lg:bottom-full lg:w-full"
          >
            <p className="min-w-0 flex-1 text-sm leading-snug">
              <strong className="block font-display text-base">{cardText(open).title}</strong>
              {cardText(open).text}
              {!playability(game, me, open) && <span className="mt-1 block font-medium">{waitingFor(open)}</span>}
            </p>
            {playability(game, me, open) && (
              <Button variant="primary" onClick={() => play(open)}>
                {t('Play')}
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="border-t border-bone/50 bg-onyx-deep/90 px-3 pt-2 lg:rounded-t-lg lg:border-x">
        <h2 className="font-display text-lg leading-tight text-ivory max-lg:sr-only">{t('Your Fortune cards')}</h2>
        {hand.length === 0 ? (
          <p className="py-3 text-sm text-mist">{t('None yet. Land on a glowing property to pick one up.')}</p>
        ) : (
          <ul className="flex h-14 justify-center overflow-visible lg:mt-2 lg:h-28">
            <AnimatePresence>
              {hand.map((card, n) => (
                <FannedCard
                  key={card.id}
                  card={card}
                  offset={n - (hand.length - 1) / 2}
                  overlap={Math.max(10, (CARD_WIDTH - FAN_WIDTH / hand.length) / 2)}
                  playable={playability(game, me, card) !== null}
                  selected={card.id === selected}
                  onSelect={() => setSelected(card.id === selected ? null : card.id)}
                />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </section>
  )
}

function waitingFor(card: FortuneCard): string {
  if (card.effect.type === 'JUST_SAY_NO') return t('Play it when you owe rent or a deal is played on you.')
  if (card.effect.type === 'COLLECT') return t("Play it when it's your move.")
  return t('Play it on your turn, before rolling or before you end it.')
}

interface FannedProps {
  card: FortuneCard
  /** Distance from the middle of the fan, in cards. */
  offset: number
  /** How far it slides under its neighbors, in pixels. */
  overlap: number
  playable: boolean
  selected: boolean
  onSelect: () => void
}

function FannedCard({ card, offset, overlap, playable, selected, onSelect }: FannedProps) {
  const drop = Math.abs(offset) * 5
  const photo = picture(slotFor.cardFront(card.title))
  return (
    <motion.li
      layout
      className="origin-bottom"
      style={{ marginInline: -overlap }}
      initial={{ y: 140, rotate: 0 }}
      animate={{ y: selected ? -14 : drop, rotate: selected ? 0 : offset * 6, zIndex: selected ? 10 : 0 }}
      whileHover={{ y: -14, rotate: 0, zIndex: 11 }}
      exit={{ y: -160, opacity: 0, scale: 1.2 }}
      transition={{ type: 'spring', stiffness: 380, damping: 26 }}
    >
      <button
        type="button"
        aria-expanded={selected}
        onClick={onSelect}
        className={`card-stock relative flex h-32 w-[88px] flex-col items-center overflow-hidden rounded-lg text-center text-ink ${playable ? 'outline-2 outline-bone drop-shadow-[0_0_7px_rgb(241_233_218/0.3)]' : ''} ${photo ? '' : 'px-1.5 pt-2.5'}`}
      >
        {photo ? (
          <img src={photo} alt={cardText(card).title} className="size-full object-cover object-top" />
        ) : (
          <>
            <span className="font-display text-[15px] leading-tight font-semibold">{cardText(card).title}</span>
            <Diamond className="mt-2.5 w-11" />
            <span aria-hidden className="pointer-events-none absolute inset-1 rounded-[5px] border border-stone/50" />
          </>
        )}
        <span className="sr-only">{playable ? t('Can be played now') : t('Not playable yet')}</span>
      </button>
    </motion.li>
  )
}
