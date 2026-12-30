import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { BOARD, propertyAt } from '../engine/board.ts'
import { getFortuneCard } from '../engine/cards.ts'
import { JAIL_FINE, MAX_JAIL_TURNS } from '../engine/constants.ts'
import { getActivePlayer, getPlayer } from '../engine/rules.ts'
import type { Dice as DiceValue, GameAction, GameState, PlayerId } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { Button } from './Button.tsx'
import { DeckCard, FortuneFace } from './CardFace.tsx'
import { Dice } from './Dice.tsx'
import { DebtPanel, PanelTitle } from './ManagePanel.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { useViewStore } from './scene/viewStore.ts'
import { heldCard } from './playable.ts'
import { money, MOVER_NAMES, playerColor } from './theme.ts'
import { TitleDeed } from './TitleDeed.tsx'

export type OpenPanel = { kind: 'TRADE' } | { kind: 'DEAL'; cardId: string } | null

export interface StageProps {
  game: GameState
  fleets: Fleet[]
  me: PlayerId
  dice: DiceValue
  throws: number
  fast: boolean
  dispatch: (action: GameAction) => void
  setPanel: (panel: OpenPanel) => void
}

/** What's happening right now, and the everyday controls. Bigger decisions open in GameModals. */
export function Stage(props: StageProps) {
  const { game, me, dispatch, setPanel } = props
  const flat = useViewStore((view) => view.flat)
  const mine = getActivePlayer(game) === me
  if (mine && game.phase === 'DEBT') {
    return <DebtPanel game={game} me={me} dispatch={dispatch} onTrade={() => setPanel({ kind: 'TRADE' })} />
  }

  // On the 3D table the dice are rolling right there, so the panel doesn't repeat them.
  const visual = visualFor(props)
  if (!flat) {
    return (
      <div className={visual ? 'grid grid-cols-[150px_minmax(0,1fr)] items-center gap-4 lg:grid-cols-1 lg:gap-3' : ''}>
        {visual && <div className="mx-auto w-full max-w-48">{visual}</div>}
        <div>
          <Prompt {...props} mine={mine} />
        </div>
      </div>
    )
  }

  return (
    <div className="grid h-full grid-cols-[minmax(140px,176px)_minmax(0,1fr)] items-center gap-4">
      {visual ?? <Dice dice={props.dice} throws={props.throws} fast={props.fast} />}
      <div>
        <Prompt {...props} mine={mine} />
      </div>
    </div>
  )
}

/** The card, deed or mover the moment is about; null while it's only about the dice. */
function visualFor({ game, me, fleets }: StageProps): ReactNode {
  if (game.phase === 'FORTUNE_RESOLUTION' && game.pendingFortune !== null) {
    return <FortuneFace cardId={game.pendingFortune} hidden={game.currentPlayer !== me} />
  }
  if (game.phase === 'SPACE_ACTION' && game.spaceAction?.kind === 'CARD') {
    return <DeckCard key={game.spaceAction.cardId} deck={game.spaceAction.deck} cardId={game.spaceAction.cardId} />
  }
  if (game.phase === 'SPACE_ACTION' && game.spaceAction && 'property' in game.spaceAction) {
    return <TitleDeed compact game={game} index={game.spaceAction.property} />
  }
  if (game.phase === 'AUCTION' && game.auction) {
    return <TitleDeed compact game={game} index={game.auction.property} />
  }
  if (game.phase === 'PASSING_GO_UPGRADE') {
    const { tier } = getPlayer(game, game.currentPlayer)
    const next = tier === 1 ? 3 : 5
    const fleet = fleets[game.currentPlayer] ?? 'SEA'
    const color = playerColor(game.currentPlayer)
    return (
      <div className="flex flex-col items-center gap-1 text-center text-sm">
        <MoverIcon fleet={fleet} tier={tier} color={color} className="w-16 opacity-70" />
        <span className="text-mist">{MOVER_NAMES[fleet][tier]}</span>
        <ArrowRight className="my-1 rotate-90 text-gold" aria-hidden />
        <MoverIcon fleet={fleet} tier={next} color={color} className="w-28" />
        <span className="font-medium">{MOVER_NAMES[fleet][next]}</span>
      </div>
    )
  }
  return null
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-wrap gap-2 [&>button]:grow">{children}</div>
}

function Prompt(props: StageProps & { mine: boolean }) {
  const { game, dispatch, setPanel, mine } = props
  const player = getPlayer(game, getActivePlayer(game))
  const space = BOARD[player.position]?.name ?? ''
  const manage = (
    <>
      <Button onClick={() => dispatch({ type: 'OPEN_BUILD' })}>Build</Button>
      <Button onClick={() => setPanel({ kind: 'TRADE' })}>Trade</Button>
    </>
  )

  switch (game.phase) {
    case 'PRE_ROLL':
      if (!mine) return <PanelTitle>{player.name}'s turn</PanelTitle>
      if (player.inJail) {
        const attempt = player.jailTurns + 1
        return (
          <>
            <PanelTitle
              note={
                attempt === MAX_JAIL_TURNS
                  ? `Last attempt: without a double you pay ${money(JAIL_FINE)} and move.`
                  : `Roll a double to get out. Attempt ${attempt} of ${MAX_JAIL_TURNS}.`
              }
            >
              You're in Jail
            </PanelTitle>
            <Actions>
              <Button variant="primary" onClick={() => dispatch({ type: 'ROLL_DICE' })}>
                Roll for a double
              </Button>
              <Button disabled={player.cash < JAIL_FINE} onClick={() => dispatch({ type: 'PAY_JAIL_FINE' })}>
                Pay {money(JAIL_FINE)}
              </Button>
              {player.jailCards.length > 0 && (
                <Button onClick={() => dispatch({ type: 'USE_JAIL_CARD' })}>Use Jail Free card</Button>
              )}
              {manage}
            </Actions>
          </>
        )
      }
      return (
        <>
          <PanelTitle note={game.doublesCount > 0 ? 'You rolled a double, so go again.' : undefined}>
            Your turn
          </PanelTitle>
          <Actions>
            <Button variant="primary" className="basis-full py-2.5 text-base!" onClick={() => dispatch({ type: 'ROLL_DICE' })}>
              Roll dice
            </Button>
            {manage}
          </Actions>
        </>
      )

    case 'ROLLING':
      return <PanelTitle>{mine ? 'Rolling…' : `${player.name} rolls…`}</PanelTitle>

    case 'MOVING': {
      const target = BOARD[game.movement?.to ?? 0]?.name
      return <PanelTitle note={`On the way to ${target}`}>{mine ? 'You move' : `${player.name} moves`}</PanelTitle>
    }

    case 'PASSING_GO_UPGRADE':
      return <PanelTitle>{mine ? 'You reach GO' : `${player.name} reaches GO`}</PanelTitle>

    case 'FORTUNE_RESOLUTION': {
      if (!mine || game.pendingFortune === null) {
        return <PanelTitle note="Fortune cards stay secret until they're used.">{player.name} finds a Fortune card</PanelTitle>
      }
      const keep = getFortuneCard(game.pendingFortune).timing === 'KEEP'
      return (
        <>
          <PanelTitle note={keep ? 'It goes into your hand, hidden from your rivals.' : `It takes effect before you deal with ${space}.`}>
            You found a Fortune card
          </PanelTitle>
          <Actions>
            <Button variant="primary" onClick={() => dispatch({ type: 'RESOLVE_FORTUNE' })}>
              {keep ? 'Keep it' : 'Use it now'}
            </Button>
          </Actions>
        </>
      )
    }

    case 'SPACE_ACTION':
      return <SpacePrompt {...props} />

    case 'AUCTION':
      return <PanelTitle>Auction in progress</PanelTitle>
    case 'TRADE': {
      const proposer = getPlayer(game, game.trade?.from ?? 0)
      return <PanelTitle>{proposer.name} and {player.name} talk business</PanelTitle>
    }
    case 'BUILD':
      return <PanelTitle>{mine ? "You're building" : `${player.name} is building`}</PanelTitle>
    case 'DEBT':
      return <PanelTitle note={`Owes ${money(game.debts[0]?.amount ?? 0)}`}>{player.name} is raising money</PanelTitle>

    case 'TURN_END':
      if (!mine) return <PanelTitle>{player.name} finishes up</PanelTitle>
      return (
        <>
          <PanelTitle note={player.inJail ? "You're in Jail." : `You're on ${space}.`}>
            {game.extraRoll ? 'Double! Roll again' : 'Anything else?'}
          </PanelTitle>
          <Actions>
            <Button variant="primary" className="basis-full py-2.5 text-base!" onClick={() => dispatch({ type: 'END_TURN' })}>
              {game.extraRoll ? 'Continue' : 'End turn'}
            </Button>
            {manage}
          </Actions>
        </>
      )

    default:
      return null
  }
}

function SpacePrompt({ game, me, dispatch, mine }: StageProps & { mine: boolean }) {
  const refusal = heldCard(game, me, 'JUST_SAY_NO')
  const action = game.spaceAction
  const player = getPlayer(game, game.currentPlayer)
  if (!action) return null

  if (action.kind === 'BUY') {
    const { name, price } = propertyAt(action.property)
    if (!mine) return <PanelTitle note={`The price is ${money(action.price)}.`}>{player.name} considers {name}</PanelTitle>
    const affordable = player.cash >= action.price
    return (
      <>
        <PanelTitle
          note={
            !affordable
              ? `You have ${money(player.cash)}, so it has to go to auction.`
              : action.price < price
                ? `Half price for you: ${money(action.price)} instead of ${money(price)}.`
                : `Buy it, or it goes to auction from M1k.`
          }
        >
          {name} is for sale
        </PanelTitle>
        <Actions>
          <Button variant="primary" disabled={!affordable} onClick={() => dispatch({ type: 'BUY_PROPERTY' })}>
            Buy for {money(action.price)}
          </Button>
          <Button onClick={() => dispatch({ type: 'DECLINE_PROPERTY' })}>Auction it</Button>
        </Actions>
      </>
    )
  }

  if (action.kind === 'RENT') {
    const owner = action.owner === me ? 'you' : getPlayer(game, action.owner).name
    if (!mine) return <PanelTitle note={`${money(action.amount)} to ${owner}`}>{player.name} owes rent</PanelTitle>
    return (
      <>
        <PanelTitle note={`${owner} owns ${propertyAt(action.property).name}.`}>Rent: {money(action.amount)}</PanelTitle>
        <Actions>
          <Button variant="primary" onClick={() => dispatch({ type: 'PAY_RENT' })}>
            Pay {money(action.amount)}
          </Button>
          {refusal && (
            <Button onClick={() => dispatch({ type: 'PLAY_FORTUNE', cardId: refusal })}>Not Today!</Button>
          )}
        </Actions>
      </>
    )
  }

  if (!mine) return <PanelTitle>{player.name} draws a card</PanelTitle>
  return (
    <>
      <PanelTitle note={`Where amounts differ, they're for 1★ / 3★ / 5★. You're ${player.tier}★.`}>You draw a card</PanelTitle>
      <Actions>
        <Button variant="primary" onClick={() => dispatch({ type: 'RESOLVE_CARD' })}>
          Continue
        </Button>
      </Actions>
    </>
  )
}
