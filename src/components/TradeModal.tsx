import { cardText, t } from '../i18n/t.ts'
import { ArrowLeftRight, Banknote, Check, KeyRound } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { groupOf, propertyAt } from '../engine/board.ts'
import { getFortuneCard } from '../engine/cards.ts'
import { WINNING_CASH } from '../engine/constants.ts'
import { canBeTaken, canOffer, canTransfer, getPlayer, ownedBy } from '../engine/rules.ts'
import type { GameAction, GameState, Player, PlayerId, Trade, TradeSide } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { Button } from './Button.tsx'
import { sideValue } from './holdings.ts'
import { Modal, ModalActions, ModalTitle } from './Modal.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { heldCard } from './playable.ts'
import { PropertyArt } from './PropertyArt.tsx'
import { GROUP_COLORS, money, playerColor } from './theme.ts'

interface Props {
  game: GameState
  me: PlayerId
  fleets: Fleet[]
  dispatch: (action: GameAction) => void
  onClose: () => void
}

const NOTHING: TradeSide = { cash: 0, properties: [], jailCards: 0 }

const isEmpty = (side: TradeSide) =>
  side.cash === 0 && side.jailCards === 0 && side.properties.length === 0

function listItems(side: TradeSide): string[] {
  return [
    ...(side.cash > 0 ? [money(side.cash)] : []),
    ...side.properties.map((index) => propertyAt(index).name),
    ...(side.jailCards > 0 ? [t('Get Out of Kharrouba Free')] : []),
  ]
}

/** The split-pane builder: your side on the left, theirs on the right. */
export function TradeModal({ game, me, fleets, dispatch, onClose }: Props) {
  const rivals = game.players.filter((player) => player.id !== me && !player.bankrupt)
  const [to, setTo] = useState(rivals[0]?.id ?? me)
  const [give, setGive] = useState(NOTHING)
  const [get, setGet] = useState(NOTHING)
  const rival = getPlayer(game, to)
  const valid = !(isEmpty(give) && isEmpty(get)) && canOffer(game, me, give) && canOffer(game, to, get)
  const handsOverWin = rival.cash + give.cash - get.cash >= WINNING_CASH

  return (
    <Modal label={t('Make a deal')} width="max-w-3xl" onDismiss={onClose}>
      <ModalTitle>{t('Make a deal')}</ModalTitle>
      {rivals.length > 1 && (
        <div role="group" aria-label={t('Trade with')} className="mb-4 flex gap-2">
          {rivals.map((other) => (
            <button
              key={other.id}
              type="button"
              aria-pressed={to === other.id}
              className={`flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2 text-left ring-1 transition max-sm:flex-col max-sm:gap-1 max-sm:text-center ${to === other.id ? 'bg-onyx-raised ring-ivory/80' : 'bg-onyx-deep/60 opacity-65 ring-bone/25 hover:opacity-100'}`}
              onClick={() => {
                setTo(other.id)
                setGet(NOTHING)
              }}
            >
              <MoverIcon fleet={fleets[other.id] ?? 'CARS'} tier={other.tier} color={playerColor(other.id)} className="w-10 shrink-0" />
              <span className="min-w-0 max-sm:w-full">
                <span className="block truncate font-medium text-ivory">{other.name}</span>
                <span className="block truncate text-xs text-mist">{money(other.cash)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <Pane game={game} owner={getPlayer(game, me)} receiver={to} title={t('You give')} fleet={fleets[me]} side={give} onChange={setGive} />
        <ArrowLeftRight className="self-center justify-self-center text-bone max-sm:rotate-90" aria-hidden />
        <Pane key={to} game={game} owner={rival} receiver={me} title={t('{name} gives', { name: rival.name })} fleet={fleets[to]} side={get} onChange={setGet} />
      </div>
      <p aria-live="polite" className="mt-4 text-center">
        {handsOverWin ? (
          <strong className="font-semibold text-[#ffb4a3]">{t('This deal would make {name} the millionaire.', { name: rival.name })}</strong>
        ) : isEmpty(give) && isEmpty(get) ? (
          t('Pick deeds or set an amount on either side.')
        ) : (
          t('You give {give} for {get}.', {
            give: listItems(give).join(' + ') || t('nothing'),
            get: listItems(get).join(' + ') || t('nothing'),
          })
        )}
      </p>
      <Balance give={sideValue(game, give)} get={sideValue(game, get)} />
      <ModalActions>
        <Button onClick={onClose}>{t('Cancel')}</Button>
        <Button
          variant="primary"
          disabled={!valid}
          onClick={() => {
            dispatch({ type: 'PROPOSE_TRADE', to, give, get })
            onClose()
          }}
        >
          {t('Send offer')}
        </Button>
      </ModalActions>
    </Modal>
  )
}

/** What each side is worth, so a lopsided deal is easy to spot. */
function Balance({ give, get }: { give: number; get: number }) {
  const total = give + get
  if (total === 0) return null
  return (
    <div className="mx-auto mt-3 max-w-md">
      <div aria-hidden className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
        <span className="bg-bone/50 transition-[width] duration-300" style={{ width: `${(give / total) * 100}%` }} />
        <span className="flex-1 bg-ivory" />
      </div>
      <p className="mt-1.5 flex justify-between text-xs text-mist">
        <span>{t('You give {amount}', { amount: money(give) })}</span>
        <span>{t('at list price')}</span>
        <span className="text-ivory">{t('You get {amount}', { amount: money(get) })}</span>
      </p>
    </div>
  )
}

interface PaneProps {
  game: GameState
  owner: Player
  receiver: PlayerId
  title: string
  fleet: Fleet | undefined
  side: TradeSide
  onChange: (side: TradeSide) => void
}

function Pane({ game, owner, receiver, title, fleet, side, onChange }: PaneProps) {
  const owned = ownedBy(game, owner.id)
  const properties = owned.filter((index) => canTransfer(game, owner.id, index))
  const setCash = (cash: number) =>
    onChange({ ...side, cash: Math.min(Math.max(0, Math.floor(cash / 1_000) * 1_000), owner.cash) })

  return (
    <section className="min-w-0 rounded-lg bg-onyx-deep/60 p-3 ring-1 ring-bone/30">
      <h3 className="flex items-center gap-2 font-display text-xl text-ivory">
        <MoverIcon fleet={fleet ?? 'CARS'} tier={owner.tier} color={playerColor(owner.id)} className="w-9" />
        {title}
      </h3>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="range"
          aria-label={t('{title}: cash', { title })}
          aria-valuetext={money(side.cash)}
          min={0}
          max={owner.cash}
          step={1_000}
          value={side.cash}
          onChange={(event) => setCash(Number(event.target.value))}
          className="h-9 min-w-0 flex-1 accent-bone"
        />
        <label className="flex items-center gap-1 text-sm">
          M
          <input
            type="number"
            aria-label={t('{title}: cash in thousands', { title })}
            min={0}
            max={owner.cash / 1_000}
            value={side.cash === 0 ? '' : side.cash / 1_000}
            placeholder="0"
            onChange={(event) => setCash((Number(event.target.value) || 0) * 1_000)}
            className="w-16 rounded-md border border-bone/50 bg-onyx-deep px-1.5 py-1 text-right"
          />
          k
        </label>
      </div>
      <p className="text-xs text-mist">{t('of {amount}', { amount: money(owner.cash) })}</p>
      <div className="scroll-bone mt-2 grid max-h-64 grid-cols-2 gap-2 overflow-y-auto p-1">
        {properties.map((index) => (
          <DeedChoice
            key={index}
            game={game}
            index={index}
            type="checkbox"
            name={`give-${owner.id}`}
            receiver={receiver}
            checked={side.properties.includes(index)}
            onChange={(checked) =>
              onChange({
                ...side,
                properties: checked
                  ? [...side.properties, index]
                  : side.properties.filter((other) => other !== index),
              })
            }
          />
        ))}
      </div>
      {properties.length === 0 && <p className="text-sm text-mist">{t('No deeds to trade.')}</p>}
      {properties.length < owned.length && (
        <p className="mt-1 text-xs text-mist">{t("Sets with buildings can't be traded.")}</p>
      )}
      {owner.jailCards.length > 0 && (
        <label className="mt-2 flex min-h-8 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-bone"
            checked={side.jailCards > 0}
            onChange={(event) => onChange({ ...side, jailCards: event.target.checked ? 1 : 0 })}
          />
          {t('Get Out of Kharrouba Free')}
        </label>
      )}
    </section>
  )
}

interface DeedChoiceProps {
  game: GameState
  index: number
  type: 'checkbox' | 'radio'
  name: string
  receiver: PlayerId
  checked: boolean
  onChange: (checked: boolean) => void
}

/** A small title deed that works as a checkbox or radio button. */
function DeedChoice({ game, index, type, name, receiver, checked, onChange }: DeedChoiceProps) {
  const { group, name: title, price } = propertyAt(index)
  const completes = groupOf(index).every(
    (other) => other === index || game.properties[other]?.owner === receiver,
  )
  return (
    <label
      className={`relative cursor-pointer overflow-hidden rounded-md bg-cream text-ink transition has-focus-visible:outline-2 has-focus-visible:outline-ivory ${checked ? '-translate-y-0.5 shadow-[0_0_0_3px_var(--color-bone)]' : 'opacity-85 hover:opacity-100'}`}
    >
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="sr-only"
      />
      <span className="block h-2.5" style={{ backgroundColor: GROUP_COLORS[group] }} />
      <PropertyArt index={index} className={`block h-14 w-full ${game.properties[index]?.mortgaged ? 'grayscale' : ''}`} />
      <span className="block px-2 py-1.5 text-xs leading-tight">
        <span className="block truncate text-sm font-medium">{title}</span>
        <span className="text-ink/70">{game.properties[index]?.mortgaged ? t('Mortgaged') : money(price)}</span>
        {completes && <span className="block font-semibold text-[#7a5a00]">{t('Completes a set')}</span>}
      </span>
      {checked && (
        <Check className="absolute right-1 bottom-1 size-4 rounded-full bg-ink p-0.5 text-ivory" strokeWidth={4} aria-hidden />
      )}
    </label>
  )
}

/** An offer on the table: one made to you, or yours while a rival thinks it over. */
export function OfferModal({ game, trade, me, dispatch }: { trade: Trade } & Pick<Props, 'game' | 'me' | 'dispatch'>) {
  const mine = trade.to === me
  const rival = getPlayer(game, mine ? trade.from : trade.to)
  const refusal = heldCard(game, me, 'JUST_SAY_NO')
  const title = !mine
    ? t('{name} is thinking it over…', { name: rival.name })
    : trade.forced
      ? t('{name} plays a deal on you', { name: rival.name })
      : t('{name} has an offer', { name: rival.name })

  return (
    <Modal label={title}>
      <ModalTitle note={mine && trade.forced ? t('Only Not Today! can stop it.') : undefined}>{title}</ModalTitle>
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2 sm:gap-3">
        <OfferSide title={t('You give')} side={mine ? trade.get : trade.give} />
        <ArrowLeftRight className="self-center text-bone" aria-hidden />
        <OfferSide title={t('You get')} side={mine ? trade.give : trade.get} />
      </div>
      {mine && (
        <ModalActions>
          {trade.forced ? (
            <>
              {refusal && (
                <Button variant="primary" onClick={() => dispatch({ type: 'PLAY_FORTUNE', cardId: refusal })}>
                  {t('Not Today!')}
                </Button>
              )}
              <Button onClick={() => dispatch({ type: 'RESPOND_TRADE', accept: true })}>{t('Let it happen')}</Button>
            </>
          ) : (
            <>
              <Button onClick={() => dispatch({ type: 'RESPOND_TRADE', accept: false })}>{t('Decline')}</Button>
              <Button variant="primary" onClick={() => dispatch({ type: 'RESPOND_TRADE', accept: true })}>
                {t('Accept')}
              </Button>
            </>
          )}
        </ModalActions>
      )}
    </Modal>
  )
}

function OfferSide({ title, side }: { title: string; side: TradeSide }) {
  return (
    <section className="min-w-0 rounded-lg bg-onyx-deep/70 p-3 ring-1 ring-bone/30">
      <h3 className="font-display text-xl text-ivory">{title}</h3>
      {isEmpty(side) && <p className="mt-2 text-mist">{t('Nothing')}</p>}
      <ul className="mt-2 space-y-2">
        {side.cash > 0 && (
          <li className="flex items-center gap-2 rounded-md bg-onyx-raised px-3 py-2.5 font-display text-2xl text-ivory">
            <Banknote className="size-5 shrink-0 text-bone" strokeWidth={1.5} aria-hidden />
            {money(side.cash)}
          </li>
        )}
        {side.properties.map((index) => {
          const { group, name, price } = propertyAt(index)
          return (
            <li key={index} className="overflow-hidden rounded-md bg-cream text-ink">
              <span className="block h-2.5" style={{ backgroundColor: GROUP_COLORS[group] }} />
              <PropertyArt index={index} className="block h-16 w-full" />
              <span className="flex flex-wrap justify-between gap-x-2 px-2 py-1.5 text-sm leading-tight">
                <span className="font-medium">{name}</span>
                <span className="text-ink/70">{money(price)}</span>
              </span>
            </li>
          )
        })}
        {side.jailCards > 0 && (
          <li className="flex items-center gap-2 rounded-md bg-onyx-raised px-3 py-2.5 text-sm">
            <KeyRound className="size-4 shrink-0 text-bone" aria-hidden />
            {t('Get Out of Kharrouba Free')}
          </li>
        )}
      </ul>
    </section>
  )
}

/** Picks the properties for a Quiet Takeover or Straight Swap. */
export function DealModal({ game, me, dispatch, onClose, cardId }: Omit<Props, 'fleets'> & { cardId: string }) {
  const card = getFortuneCard(cardId)
  const { title, text } = cardText(card)
  const { effect } = card
  const swap = effect.type === 'FORCED_DEAL'
  const [take, setTake] = useState<number>()
  const [give, setGive] = useState<number>()
  const mine = ownedBy(game, me).filter((index) => canTransfer(game, me, index))
  const targets = game.players
    .filter((player) => player.id !== me)
    .map((rival) => ({
      rival,
      properties: ownedBy(game, rival.id).filter((index) => canBeTaken(game, me, index)),
    }))
    .filter(({ properties }) => properties.length > 0)
  const taker = take === undefined ? me : (game.properties[take]?.owner ?? me)

  return (
    <Modal label={title} onDismiss={onClose} width={swap ? 'max-w-3xl' : 'max-w-xl'}>
      <ModalTitle note={text}>{title}</ModalTitle>
      <div className={swap ? 'grid gap-4 sm:grid-cols-2' : ''}>
        <Choices legend={t('Take')} empty={targets.length === 0 ? t('Nothing can be taken right now.') : null}>
          {targets.map(({ rival, properties }) => (
            <div key={rival.id} className="mb-3">
              <p className="mb-1 text-sm text-mist">{t('From {name}', { name: rival.name })}</p>
              <div className="grid grid-cols-2 gap-2">
                {properties.map((index) => (
                  <DeedChoice key={index} game={game} index={index} type="radio" name="take" receiver={me} checked={take === index} onChange={() => setTake(index)} />
                ))}
              </div>
            </div>
          ))}
        </Choices>
        {swap && (
          <Choices legend={t('Give in return')} empty={mine.length === 0 ? t('You have no deed to swap.') : null}>
            <div className="grid grid-cols-2 gap-2">
              {mine.map((index) => (
                <DeedChoice key={index} game={game} index={index} type="radio" name="give" receiver={taker} checked={give === index} onChange={() => setGive(index)} />
              ))}
            </div>
          </Choices>
        )}
      </div>
      <ModalActions>
        <Button onClick={onClose}>{t('Cancel')}</Button>
        <Button
          variant="primary"
          disabled={take === undefined || (swap && give === undefined)}
          onClick={() => {
            dispatch({ type: 'PLAY_FORTUNE', cardId, take, give: swap ? give : undefined })
            onClose()
          }}
        >
          {t('Play card')}
        </Button>
      </ModalActions>
    </Modal>
  )
}

function Choices({ legend, empty, children }: { legend: string; empty: string | null; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 font-medium text-ivory">{legend}</legend>
      {empty ? <p className="text-sm text-mist">{empty}</p> : children}
    </fieldset>
  )
}
