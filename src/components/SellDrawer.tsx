import { t } from '../i18n/t.ts'
import { useState } from 'react'
import { groupOf, propertyAt } from '../engine/board.ts'
import { WINNING_CASH } from '../engine/constants.ts'
import {
  canSellBuilding, canTransfer, getPlayer, getPropertyState, getRent, ownedBy, ownsFullSet, salePrice,
} from '../engine/rules.ts'
import type { GameAction, GameState, PlayerId } from '../engine/types.ts'
import { Button } from './Button.tsx'
import { PropertyRow } from './ManagePanel.tsx'
import { Modal, ModalTitle } from './Modal.tsx'
import { money } from './theme.ts'

interface Props {
  game: GameState
  me: PlayerId
  dispatch: (action: GameAction) => void
  onTrade: () => void
  onClose: () => void
}

/** Your cities and what the bank pays for each. Selling a city takes a second click. */
export function SellDrawer({ game, me, dispatch, onTrade, onClose }: Props) {
  const [chosen, setChosen] = useState<number | null>(null)
  const mine = ownedBy(game, me)
  const { cash } = getPlayer(game, me)

  return (
    <Modal label={t('Sell')} placement="right" width="max-w-md" onDismiss={onClose}>
      <div className="flex min-h-full flex-col">
        <ModalTitle>{t('Sell')}</ModalTitle>
        <p className="mb-4 flex items-baseline justify-between rounded-lg bg-onyx-deep/60 px-4 py-3 ring-1 ring-bone/30">
          <span className="text-sm text-mist">{t('Your cash')}</span>
          <span className="font-display text-2xl text-ivory">{money(cash)}</span>
        </p>
        <p className="mb-2 text-sm leading-snug text-mist">
          {t('The bank pays 75% of the price, and the city goes back on sale. A rival may pay more.')}
        </p>
        <ul className="flex-1">
          {mine.map((index) => {
            const { name, buildCost } = propertyAt(index)
            const { buildings, mortgaged } = getPropertyState(game, index)
            const amount = salePrice(game, index)
            const breaks = groupOf(index).length > 1 && ownsFullSet(game, me, index)
            const note = mortgaged
              ? t('Mortgaged, no rent')
              : `${t('Rent {amount}', { amount: money(getRent(game, index)) })}${breaks ? ` · ${t('Full color')}` : ''}`
            return (
              <PropertyRow key={index} game={game} index={index} note={note}>
                {canTransfer(game, me, index) ? (
                  <Button
                    variant={chosen === index ? 'primary' : 'secondary'}
                    aria-label={t(chosen === index ? 'Confirm: sell {city} for {amount}' : 'Sell {city} for {amount}', { city: name, amount: money(amount) })}
                    onClick={() => {
                      if (chosen === index) dispatch({ type: 'SELL_PROPERTY', property: index })
                      setChosen(chosen === index ? null : index)
                    }}
                  >
                    {chosen !== index
                      ? `+${money(amount)}`
                      : cash + amount >= WINNING_CASH
                        ? t('Sell and win')
                        : t('Confirm +{amount}', { amount: money(amount) })}
                  </Button>
                ) : buildings > 0 ? (
                  <Button
                    aria-label={t('Sell building for {amount}', { amount: money(buildCost / 2) })}
                    disabled={!canSellBuilding(game, me, index)}
                    onClick={() => dispatch({ type: 'SELL_BUILDING', property: index })}
                  >
                    {t('Building +{amount}', { amount: money(buildCost / 2) })}
                  </Button>
                ) : (
                  <span className="max-w-28 text-right text-xs leading-snug text-mist">{t('Sell the buildings of this color first')}</span>
                )}
              </PropertyRow>
            )
          })}
          {mine.length === 0 && <li className="text-mist">{t('You have no city to sell yet.')}</li>}
        </ul>
        <div className="mt-5 flex gap-2 [&>button]:min-h-11 [&>button]:flex-1">
          <Button onClick={onTrade}>{t('Sell to a rival')}</Button>
          <Button variant="primary" onClick={onClose}>
            {t('Close')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
