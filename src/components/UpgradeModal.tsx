import { cardText, t, tr } from '../i18n/t.ts'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { getCard } from '../engine/cards.ts'
import { GO_SALARY, UPGRADE_COST } from '../engine/constants.ts'
import type { GameAction, Player, Tier } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { Button } from './Button.tsx'
import { Stars } from './Players.tsx'
import { Modal, ModalActions, ModalTitle } from './Modal.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { money, MOVER_NAMES, playerColor, TIER_NAMES } from './theme.ts'

/** Example cards that show what a tier is worth, read from the real decks. */
const EXAMPLES = ['ML01', 'CH01', 'ML08']

function perk(cardId: string, tier: Tier): string {
  const { effect } = getCard(cardId)
  if (effect.type === 'COLLECT') return `+${money(effect.amounts[tier])}`
  if (effect.type === 'PAY') return `−${money(effect.amounts[tier])}`
  if (effect.type === 'ROLL_TO_COLLECT') {
    const target = effect.targets[tier]
    return target === 'DOUBLES' ? t('Doubles') : t('{target} or more', { target })
  }
  return ''
}

function perkLabel(cardId: string): string {
  const card = getCard(cardId)
  const { effect } = card
  if (effect.type === 'ROLL_TO_COLLECT') return t('Roll to win {amount}', { amount: money(effect.amount) })
  return cardText(card).title
}

interface Props {
  player: Player
  fleet: Fleet
  dispatch: (action: GameAction) => void
}

export function UpgradeModal({ player, fleet, dispatch }: Props) {
  const { tier } = player
  const next: Tier = tier === 1 ? 3 : 5
  const raise = GO_SALARY[next] - GO_SALARY[tier]
  const laps = Math.ceil(UPGRADE_COST / raise)
  const choose = (upgrade: boolean) => dispatch({ type: 'CHOOSE_UPGRADE', upgrade })

  return (
    <Modal label={t('Upgrade your mover')} width="max-w-2xl" backdrop={<Rays />}>
      <ModalTitle note={t('Your {salary} salary is in, so you hold {cash}.', { salary: money(GO_SALARY[tier]), cash: money(player.cash) })}>
        {t('Go {tier}?', { tier: tr(TIER_NAMES[next]) })}
      </ModalTitle>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
        <TierCard tier={tier} fleet={fleet} color={playerColor(player.id)} />
        <ArrowRight className="text-bone sm:size-8" aria-hidden />
        <TierCard tier={next} fleet={fleet} color={playerColor(player.id)} featured />
      </div>
      <p className="mt-4 text-center">
        {laps === 1
          ? t('The upgrade pays for itself after one more trip past GO.')
          : t('The upgrade pays for itself after {laps} more trips past GO.', { laps })}
      </p>
      <ModalActions>
        <Button variant="primary" className="text-base!" onClick={() => choose(true)}>
          {t('Upgrade for {amount}', { amount: money(UPGRADE_COST) })}
        </Button>
        <Button onClick={() => choose(false)}>{t('Stay {tier}', { tier: tr(TIER_NAMES[tier]) })}</Button>
      </ModalActions>
    </Modal>
  )
}

function TierCard({ tier, fleet, color, featured = false }: { tier: Tier; fleet: Fleet; color: string; featured?: boolean }) {
  return (
    <section
      className={`h-full rounded-lg p-3 sm:p-4 ${featured ? 'bg-onyx-raised shadow-[0_0_30px_rgb(241_233_218/0.3)] ring-2 ring-bone' : 'bg-onyx-deep/60 ring-1 ring-bone/25'}`}
    >
      <div className="grid h-20 place-items-center sm:h-24">
        <motion.div
          className={featured ? 'w-28 sm:w-36' : 'w-16 opacity-80 sm:w-20'}
          initial={{ x: featured ? -60 : 0, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: featured ? 0.25 : 0, duration: 0.6, ease: 'easeOut' }}
        >
          <MoverIcon fleet={fleet} tier={tier} color={color} />
        </motion.div>
      </div>
      <h3 className="mt-1 text-center font-display text-lg leading-tight sm:text-xl">{tr(MOVER_NAMES[fleet][tier])}</h3>
      <div className="mt-1 flex justify-center">
        <Stars tier={tier} />
      </div>
      <dl className="mt-3 text-sm">
        {[
          [t('GO salary'), money(GO_SALARY[tier])],
          ...EXAMPLES.map((id) => [perkLabel(id), perk(id, tier)]),
        ].map(([label, value]) => (
          <div key={label} className="border-t border-bone/20 py-1.5 sm:flex sm:items-baseline sm:justify-between sm:gap-2">
            <dt className="leading-tight text-mist">{label}</dt>
            <dd className={`font-semibold whitespace-nowrap ${featured ? 'text-ivory' : ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Slow, faint rays, like a showroom reveal. */
function Rays() {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-1/2 size-[180vmax] -translate-1/2 rounded-full bg-[repeating-conic-gradient(rgb(241_233_218/0.09)_0_7deg,transparent_7deg_20deg)] mask-radial-from-0% mask-radial-to-60%"
      initial={{ opacity: 0, rotate: 0 }}
      animate={{ opacity: 1, rotate: 40 }}
      exit={{ opacity: 0 }}
      transition={{ opacity: { duration: 0.6 }, rotate: { duration: 40, ease: 'linear' } }}
    />
  )
}
