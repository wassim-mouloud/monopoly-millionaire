import { t, tr } from '../i18n/t.ts'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { BOARD, propertyAt } from '../engine/board.ts'
import { getFortuneCard } from '../engine/cards.ts'
import { JAIL_FINE, MAX_JAIL_TURNS } from '../engine/constants.ts'
import { getActivePlayer, getPlayer } from '../engine/rules.ts'
import type { GameAction, GameState, PlayerId } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { Button } from './Button.tsx'
import { DeckCard, FortuneFace } from './CardFace.tsx'
import { DebtPanel, PanelTitle } from './ManagePanel.tsx'
import { ManageTiles } from './ManageTiles.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { heldCard } from './playable.ts'
import { money, MOVER_NAMES, playerColor } from './theme.ts'
import { TitleDeed } from './TitleDeed.tsx'

export type OpenPanel = { kind: 'TRADE' } | { kind: 'DEAL'; cardId: string } | null

export interface StageProps {
  game: GameState
  fleets: Fleet[]
  me: PlayerId
  dispatch: (action: GameAction) => void
  setPanel: (panel: OpenPanel) => void
}

/** What's happening right now, and the everyday controls. Bigger decisions open in GameModals. */
export function Stage(props: StageProps) {
  const { game, me, dispatch, setPanel } = props
  const mine = getActivePlayer(game) === me
  if (mine && game.phase === 'DEBT') {
    return <DebtPanel game={game} me={me} dispatch={dispatch} onTrade={() => setPanel({ kind: 'TRADE' })} />
  }

  const visual = visualFor(props)
  return (
    <div className={visual ? 'grid grid-cols-[150px_minmax(0,1fr)] items-center gap-4 lg:grid-cols-1 lg:gap-3' : ''}>
      {visual && <div className="mx-auto w-full max-w-48">{visual}</div>}
      <motion.div key={`${game.phase}-${game.currentPlayer}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }}>
        <Prompt {...props} mine={mine} />
      </motion.div>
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
    const fleet = fleets[game.currentPlayer] ?? 'CARS'
    const color = playerColor(game.currentPlayer)
    return (
      <div className="flex flex-col items-center gap-1 text-center text-sm">
        <MoverIcon fleet={fleet} tier={tier} color={color} className="w-16 opacity-70" />
        <span className="text-mist">{tr(MOVER_NAMES[fleet][tier])}</span>
        <ArrowRight className="my-1 rotate-90 text-bone" aria-hidden />
        <MoverIcon fleet={fleet} tier={next} color={color} className="w-28" />
        <span className="font-medium">{tr(MOVER_NAMES[fleet][next])}</span>
      </div>
    )
  }
  return null
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-wrap gap-2 [&>button]:grow">{children}</div>
}

function Prompt(props: StageProps & { mine: boolean }) {
  const { game, fleets, dispatch, setPanel, mine } = props
  const player = getPlayer(game, getActivePlayer(game))
  const space = tr(BOARD[player.position]?.name ?? '')
  const manage = (
    <ManageTiles
      game={game}
      me={player.id}
      onBuild={() => dispatch({ type: 'OPEN_BUILD' })}
      onTrade={() => setPanel({ kind: 'TRADE' })}
    />
  )
  const heading = (title: string, note: string) => (
    <div className="flex items-center gap-3">
      <span className="grid size-13 shrink-0 place-items-center rounded-full bg-onyx-raised ring-1 ring-bone/30">
        <MoverIcon fleet={fleets[player.id] ?? 'CARS'} tier={player.tier} color={playerColor(player.id)} className="w-10" />
      </span>
      <div className="min-w-0 [&>header]:mb-0">
        <PanelTitle note={note}>{title}</PanelTitle>
      </div>
    </div>
  )

  switch (game.phase) {
    case 'PRE_ROLL':
      if (!mine) return <PanelTitle>{t("{name}'s turn", { name: player.name })}</PanelTitle>
      if (player.inJail) {
        const attempt = player.jailTurns + 1
        return (
          <>
            <PanelTitle
              note={
                attempt === MAX_JAIL_TURNS
                  ? t('Last attempt: without a double you pay {amount} and move.', { amount: money(JAIL_FINE) })
                  : t('Roll a double to get out. Attempt {attempt} of {max}.', { attempt, max: MAX_JAIL_TURNS })
              }
            >
              {t("You're in Kharrouba")}
            </PanelTitle>
            <Actions>
              <Button disabled={player.cash < JAIL_FINE} onClick={() => dispatch({ type: 'PAY_JAIL_FINE' })}>
                {t('Pay {amount}', { amount: money(JAIL_FINE) })}
              </Button>
              {player.jailCards.length > 0 && (
                <Button onClick={() => dispatch({ type: 'USE_JAIL_CARD' })}>{t('Use Kharrouba Free card')}</Button>
              )}
            </Actions>
            {manage}
          </>
        )
      }
      return (
        <>
          {heading(t('Your turn'), game.doublesCount > 0 ? t('You rolled a double, so go again.') : t("You're on {space}.", { space }))}
          {manage}
        </>
      )

    case 'ROLLING':
      return <PanelTitle>{mine ? t('Rolling…') : t('{name} rolls…', { name: player.name })}</PanelTitle>

    case 'MOVING': {
      const target = tr(BOARD[game.movement?.to ?? 0]?.name ?? '')
      return <PanelTitle note={t('On the way to {space}', { space: target })}>{mine ? t('You move') : t('{name} moves', { name: player.name })}</PanelTitle>
    }

    case 'PASSING_GO_UPGRADE':
      return <PanelTitle>{mine ? t('You reach GO') : t('{name} reaches GO', { name: player.name })}</PanelTitle>

    case 'FORTUNE_RESOLUTION': {
      if (!mine || game.pendingFortune === null) {
        return <PanelTitle note={t("Fortune cards stay secret until they're used.")}>{t('{name} finds a Fortune card', { name: player.name })}</PanelTitle>
      }
      const keep = getFortuneCard(game.pendingFortune).timing === 'KEEP'
      return (
        <>
          <PanelTitle note={keep ? t('It goes into your hand, hidden from your rivals.') : t('It takes effect before you deal with {space}.', { space })}>
            {t('You found a Fortune card')}
          </PanelTitle>
          <Actions>
            <Button variant="primary" onClick={() => dispatch({ type: 'RESOLVE_FORTUNE' })}>
              {keep ? t('Keep it') : t('Use it now')}
            </Button>
          </Actions>
        </>
      )
    }

    case 'SPACE_ACTION':
      return <SpacePrompt {...props} />

    case 'AUCTION':
      return <PanelTitle>{t('Auction in progress')}</PanelTitle>
    case 'TRADE': {
      const proposer = getPlayer(game, game.trade?.from ?? 0)
      return <PanelTitle>{t('{a} and {b} talk business', { a: proposer.name, b: player.name })}</PanelTitle>
    }
    case 'BUILD':
      return <PanelTitle>{mine ? t("You're building") : t('{name} is building', { name: player.name })}</PanelTitle>
    case 'DEBT':
      return <PanelTitle note={t('Owes {amount}', { amount: money(game.debts[0]?.amount ?? 0) })}>{t('{name} is raising money', { name: player.name })}</PanelTitle>

    case 'TURN_END':
      if (!mine) return <PanelTitle>{t('{name} finishes up', { name: player.name })}</PanelTitle>
      return (
        <>
          {heading(
            game.extraRoll ? t('Double! Roll again') : t('Anything else?'),
            player.inJail ? t("You're in Kharrouba.") : t("You're on {space}.", { space }),
          )}
          {manage}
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
    if (!mine) return <PanelTitle note={t('The price is {amount}.', { amount: money(action.price) })}>{t('{name} considers {city}', { name: player.name, city: name })}</PanelTitle>
    const affordable = player.cash >= action.price
    return (
      <>
        <PanelTitle
          note={
            !affordable
              ? t('You have {amount}, so it has to go to auction.', { amount: money(player.cash) })
              : action.price < price
                ? t('Half price for you: {price} instead of {full}.', { price: money(action.price), full: money(price) })
                : t('Buy it, or it goes to auction from M1k.')
          }
        >
          {t('{city} is for sale', { city: name })}
        </PanelTitle>
        <Actions>
          <Button variant="primary" disabled={!affordable} onClick={() => dispatch({ type: 'BUY_PROPERTY' })}>
            {t('Buy for {amount}', { amount: money(action.price) })}
          </Button>
          <Button onClick={() => dispatch({ type: 'DECLINE_PROPERTY' })}>{t('Auction it')}</Button>
        </Actions>
      </>
    )
  }

  if (action.kind === 'RENT') {
    const owner = action.owner === me ? t('you') : getPlayer(game, action.owner).name
    if (!mine) return <PanelTitle note={t('{amount} to {name}', { amount: money(action.amount), name: owner })}>{t('{name} owes rent', { name: player.name })}</PanelTitle>
    return (
      <>
        <PanelTitle note={t('{name} owns {city}.', { name: owner, city: propertyAt(action.property).name })}>{t('Rent: {amount}', { amount: money(action.amount) })}</PanelTitle>
        <Actions>
          <Button variant="primary" onClick={() => dispatch({ type: 'PAY_RENT' })}>
            {t('Pay {amount}', { amount: money(action.amount) })}
          </Button>
          {refusal && (
            <Button onClick={() => dispatch({ type: 'PLAY_FORTUNE', cardId: refusal })}>{t('Not Today!')}</Button>
          )}
        </Actions>
      </>
    )
  }

  if (!mine) return <PanelTitle>{t('{name} draws a card', { name: player.name })}</PanelTitle>
  return (
    <>
      <PanelTitle note={t("Where amounts differ, they're for 1★ / 3★ / 5★. You're {tier}★.", { tier: player.tier })}>{t('You draw a card')}</PanelTitle>
      <Actions>
        <Button variant="primary" onClick={() => dispatch({ type: 'RESOLVE_CARD' })}>
          {t('Continue')}
        </Button>
      </Actions>
    </>
  )
}
