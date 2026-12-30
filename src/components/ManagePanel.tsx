import { t } from '../i18n/t.ts'
import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { propertyAt } from '../engine/board.ts'
import {
  canMortgage, canSellBuilding, canTransfer, getPlayer, getPropertyState, liquidationValue, ownedBy, salePrice,
} from '../engine/rules.ts'
import type { GameAction, GameState, PlayerId } from '../engine/types.ts'
import { Buildings } from './Buildings.tsx'
import { Button } from './Button.tsx'
import { PropertyArt } from './PropertyArt.tsx'
import { GROUP_COLORS, money } from './theme.ts'

export function PanelTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <header className="mb-2">
      <h2 className="font-display text-xl leading-tight text-ivory">{children}</h2>
      {note && <p className="text-sm leading-snug text-mist">{note}</p>}
    </header>
  )
}

interface RowProps {
  game: GameState
  index: number
  note?: string
  /** Puts the buttons on a line of their own. */
  wide?: boolean
  children: ReactNode
}

export function PropertyRow({ game, index, note, wide = false, children }: RowProps) {
  const { group, name } = propertyAt(index)
  const { buildings } = getPropertyState(game, index)
  return (
    <li className={`flex min-h-13 items-center gap-2 border-b border-bone/15 py-1.5 ${wide ? 'flex-wrap' : ''}`}>
      <span className="block w-13 shrink-0 overflow-hidden rounded ring-1 ring-bone/30">
        <span className="block h-1.5" style={{ backgroundColor: GROUP_COLORS[group] }} />
        <PropertyArt index={index} className="block h-8 w-full" />
      </span>
      <span className="min-w-0 flex-1 text-sm leading-tight">
        <span className="flex items-center gap-2">
          <span className="truncate">{name}</span>
          <Buildings count={buildings} className="h-4 shrink-0" />
        </span>
        {note && <span className="text-xs text-mist">{note}</span>}
      </span>
      {children}
    </li>
  )
}

interface DebtProps {
  game: GameState
  me: PlayerId
  dispatch: (action: GameAction) => void
  onTrade: () => void
}

export function DebtPanel({ game, me, dispatch, onTrade }: DebtProps) {
  const debt = game.debts[0]
  if (!debt) return null
  const { cash } = getPlayer(game, me)
  const creditor = debt.to === 'BANK' ? t('the bank') : getPlayer(game, debt.to).name
  const hopeless = cash + liquidationValue(game, me) < debt.amount
  const assets = ownedBy(game, me).filter(
    (index) => canMortgage(game, me, index) || canTransfer(game, me, index) || getPropertyState(game, index).buildings > 0,
  )
  return (
    <div>
      <PanelTitle
        note={t('You owe {name} {debt} and hold {cash}. Raise {rest} more.', { name: creditor, debt: money(debt.amount), cash: money(cash), rest: money(debt.amount - cash) })}
      >
        {t('Raise the money')}
      </PanelTitle>
      <div aria-hidden className="mb-2 h-2 overflow-hidden rounded-full bg-onyx-raised">
        <motion.span className="satin block h-full rounded-full" initial={false} animate={{ width: `${Math.min(1, cash / debt.amount) * 100}%` }} />
      </div>
      <ul>
        {assets.map((index) => {
          const { mortgage, buildCost } = propertyAt(index)
          const { buildings } = getPropertyState(game, index)
          return (
            <PropertyRow key={index} game={game} index={index} wide>
              <span className="flex w-full gap-1.5 [&>button]:flex-1 [&>button]:px-1.5">
                {buildings > 0 && (
                  <Button
                    aria-label={t('Sell building for {amount}', { amount: money(buildCost / 2) })}
                    disabled={!canSellBuilding(game, me, index)}
                    onClick={() => dispatch({ type: 'SELL_BUILDING', property: index })}
                  >
                    {t('Building +{amount}', { amount: money(buildCost / 2) })}
                  </Button>
                )}
                {canMortgage(game, me, index) && (
                  <Button onClick={() => dispatch({ type: 'MORTGAGE', property: index })}>
                    {t('Mortgage +{amount}', { amount: money(mortgage) })}
                  </Button>
                )}
                {canTransfer(game, me, index) && (
                  <Button onClick={() => dispatch({ type: 'SELL_PROPERTY', property: index })}>
                    {t('Sell +{amount}', { amount: money(salePrice(game, index)) })}
                  </Button>
                )}
              </span>
            </PropertyRow>
          )
        })}
      </ul>
      <div className="mt-3 flex gap-2">
        <Button className="flex-1" onClick={onTrade}>
          {t('Offer a trade')}
        </Button>
        {hopeless && (
          <Button variant="danger" className="flex-1" onClick={() => dispatch({ type: 'DECLARE_BANKRUPTCY' })}>
            {t('Declare bankruptcy')}
          </Button>
        )}
      </div>
      {hopeless && (
        <p className="mt-2 text-sm text-mist">
          {t("Selling everything to the bank won't cover this. A trade or a Secret Stash still could.")}
        </p>
      )}
    </div>
  )
}
