import { ArrowLeftRight, Check } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { groupOf, propertyAt } from '../engine/board.ts'
import { getFortuneCard } from '../engine/cards.ts'
import { WINNING_CASH } from '../engine/constants.ts'
import { canBeTaken, canOffer, canTransfer, getPlayer, ownedBy } from '../engine/rules.ts'
import type { GameAction, GameState, Player, PlayerId, Trade, TradeSide } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { Button } from './Button.tsx'
import { Modal, ModalActions, ModalTitle } from './Modal.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { heldCard } from './playable.ts'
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
    ...(side.jailCards > 0 ? ['Get Out of Jail Free'] : []),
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
    <Modal label="Build a trade" width="max-w-3xl" onDismiss={onClose}>
      <ModalTitle>Make a deal</ModalTitle>
      {rivals.length > 1 && (
        <div role="group" aria-label="Trade with" className="mb-4 flex gap-2">
          {rivals.map((other) => (
            <Button
              key={other.id}
              aria-pressed={to === other.id}
              variant={to === other.id ? 'primary' : 'secondary'}
              className="min-w-0 flex-1 truncate"
              onClick={() => {
                setTo(other.id)
                setGet(NOTHING)
              }}
            >
              {other.name}
            </Button>
          ))}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <Pane game={game} owner={getPlayer(game, me)} receiver={to} title="You give" fleet={fleets[me]} side={give} onChange={setGive} />
        <ArrowLeftRight className="self-center justify-self-center text-gold max-sm:rotate-90" aria-hidden />
        <Pane key={to} game={game} owner={rival} receiver={me} title={`${rival.name} gives`} fleet={fleets[to]} side={get} onChange={setGet} />
      </div>
      <p aria-live="polite" className="mt-4 text-center">
        {handsOverWin ? (
          <strong className="font-semibold text-[#ffb4a3]">This deal would make {rival.name} the millionaire.</strong>
        ) : isEmpty(give) && isEmpty(get) ? (
          'Pick deeds or set an amount on either side.'
        ) : (
          `You give ${listItems(give).join(' + ') || 'nothing'} for ${listItems(get).join(' + ') || 'nothing'}.`
        )}
      </p>
      <ModalActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="primary"
          disabled={!valid}
          onClick={() => {
            dispatch({ type: 'PROPOSE_TRADE', to, give, get })
            onClose()
          }}
        >
          Send offer
        </Button>
      </ModalActions>
    </Modal>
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
    <section className="min-w-0 rounded-lg bg-onyx-deep/60 p-3 ring-1 ring-gold/30">
      <h3 className="flex items-center gap-2 font-display text-xl text-gold-light">
        <MoverIcon fleet={fleet ?? 'SEA'} tier={owner.tier} color={playerColor(owner.id)} className="w-9" />
        {title}
      </h3>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="range"
          aria-label={`${title}: cash`}
          aria-valuetext={money(side.cash)}
          min={0}
          max={owner.cash}
          step={1_000}
          value={side.cash}
          onChange={(event) => setCash(Number(event.target.value))}
          className="h-9 min-w-0 flex-1 accent-gold"
        />
        <label className="flex items-center gap-1 text-sm">
          M
          <input
            type="number"
            aria-label={`${title}: cash in thousands`}
            min={0}
            max={owner.cash / 1_000}
            value={side.cash === 0 ? '' : side.cash / 1_000}
            placeholder="0"
            onChange={(event) => setCash((Number(event.target.value) || 0) * 1_000)}
            className="w-16 rounded-md border border-gold/50 bg-onyx-deep px-1.5 py-1 text-right"
          />
          k
        </label>
      </div>
      <p className="text-xs text-mist">of {money(owner.cash)}</p>
      <div className="scroll-gold mt-2 grid max-h-52 grid-cols-2 gap-2 overflow-y-auto p-1">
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
      {properties.length === 0 && <p className="text-sm text-mist">No deeds to trade.</p>}
      {properties.length < owned.length && (
        <p className="mt-1 text-xs text-mist">Sets with buildings can't be traded.</p>
      )}
      {owner.jailCards.length > 0 && (
        <label className="mt-2 flex min-h-8 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-gold"
            checked={side.jailCards > 0}
            onChange={(event) => onChange({ ...side, jailCards: event.target.checked ? 1 : 0 })}
          />
          Get Out of Jail Free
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
      className={`relative cursor-pointer overflow-hidden rounded-md bg-cream text-ink transition has-focus-visible:outline-2 has-focus-visible:outline-gold-light ${checked ? '-translate-y-0.5 shadow-[0_0_0_3px_var(--color-gold)]' : 'opacity-85 hover:opacity-100'}`}
    >
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="sr-only"
      />
      <span className="block h-3" style={{ backgroundColor: GROUP_COLORS[group] }} />
      <span className="block px-1.5 py-1 text-xs leading-tight">
        <span className="block font-medium">{title}</span>
        <span className="text-ink/70">{game.properties[index]?.mortgaged ? 'Mortgaged' : money(price)}</span>
        {completes && <span className="block font-semibold text-[#7a5a00]">Completes a set</span>}
      </span>
      {checked && (
        <Check className="absolute right-1 bottom-1 size-4 rounded-full bg-ink p-0.5 text-gold-light" strokeWidth={4} aria-hidden />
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
    ? `${rival.name} is thinking it over…`
    : trade.forced
      ? `${rival.name} plays a deal on you`
      : `${rival.name} has an offer`

  return (
    <Modal label="Trade offer">
      <ModalTitle note={mine && trade.forced ? 'Only Not Today! can stop it.' : undefined}>{title}</ModalTitle>
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2 sm:gap-3">
        <OfferSide title="You give">{listItems(mine ? trade.get : trade.give)}</OfferSide>
        <ArrowLeftRight className="self-center text-gold" aria-hidden />
        <OfferSide title="You get">{listItems(mine ? trade.give : trade.get)}</OfferSide>
      </div>
      {mine && (
        <ModalActions>
          {trade.forced ? (
            <>
              {refusal && (
                <Button variant="primary" onClick={() => dispatch({ type: 'PLAY_FORTUNE', cardId: refusal })}>
                  Not Today!
                </Button>
              )}
              <Button onClick={() => dispatch({ type: 'RESPOND_TRADE', accept: true })}>Let it happen</Button>
            </>
          ) : (
            <>
              <Button onClick={() => dispatch({ type: 'RESPOND_TRADE', accept: false })}>Decline</Button>
              <Button variant="primary" onClick={() => dispatch({ type: 'RESPOND_TRADE', accept: true })}>
                Accept
              </Button>
            </>
          )}
        </ModalActions>
      )}
    </Modal>
  )
}

function OfferSide({ title, children }: { title: string; children: string[] }) {
  return (
    <section className="rounded-lg bg-onyx-deep/70 p-3 ring-1 ring-gold/30">
      <h3 className="text-sm text-mist">{title}</h3>
      <ul className="mt-1 text-lg leading-snug font-medium">
        {children.length > 0 ? children.map((item) => <li key={item}>{item}</li>) : <li>Nothing</li>}
      </ul>
    </section>
  )
}

/** Picks the properties for a Quiet Takeover or Straight Swap. */
export function DealModal({ game, me, dispatch, onClose, cardId }: Omit<Props, 'fleets'> & { cardId: string }) {
  const { title, text, effect } = getFortuneCard(cardId)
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
        <Choices legend="Take" empty={targets.length === 0 ? 'Nothing can be taken right now.' : null}>
          {targets.map(({ rival, properties }) => (
            <div key={rival.id} className="mb-3">
              <p className="mb-1 text-sm text-mist">From {rival.name}</p>
              <div className="grid grid-cols-2 gap-2">
                {properties.map((index) => (
                  <DeedChoice key={index} game={game} index={index} type="radio" name="take" receiver={me} checked={take === index} onChange={() => setTake(index)} />
                ))}
              </div>
            </div>
          ))}
        </Choices>
        {swap && (
          <Choices legend="Give in return" empty={mine.length === 0 ? 'You have no deed to swap.' : null}>
            <div className="grid grid-cols-2 gap-2">
              {mine.map((index) => (
                <DeedChoice key={index} game={game} index={index} type="radio" name="give" receiver={taker} checked={give === index} onChange={() => setGive(index)} />
              ))}
            </div>
          </Choices>
        )}
      </div>
      <ModalActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="primary"
          disabled={take === undefined || (swap && give === undefined)}
          onClick={() => {
            dispatch({ type: 'PLAY_FORTUNE', cardId, take, give: swap ? give : undefined })
            onClose()
          }}
        >
          Play card
        </Button>
      </ModalActions>
    </Modal>
  )
}

function Choices({ legend, empty, children }: { legend: string; empty: string | null; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 font-medium text-gold-light">{legend}</legend>
      {empty ? <p className="text-sm text-mist">{empty}</p> : children}
    </fieldset>
  )
}
