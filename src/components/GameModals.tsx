import { AnimatePresence } from 'framer-motion'
import type { ReactElement } from 'react'
import { getActivePlayer, getPlayer } from '../engine/rules.ts'
import type { GameAction, GameState, PlayerId } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { AuctionModal } from './AuctionModal.tsx'
import { BuildDrawer } from './BuildDrawer.tsx'
import { DeedDialog } from './DeedDialog.tsx'
import { SellDrawer } from './SellDrawer.tsx'
import type { OpenPanel } from './Stage.tsx'
import { DealModal, OfferModal, TradeModal } from './TradeModal.tsx'
import { UpgradeModal } from './UpgradeModal.tsx'
import { VictoryModal } from './VictoryModal.tsx'

interface Props {
  game: GameState
  fleets: Fleet[]
  me: PlayerId
  dispatch: (action: GameAction) => void
  onQuit: () => void
  panel: OpenPanel
  setPanel: (panel: OpenPanel) => void
  inspecting: number | null
  onInspect: (index: number | null) => void
  resultsClosed: boolean
  onCloseResults: () => void
}

/** At most one window is open: whatever the game needs answered comes first. */
export function GameModals(props: Props) {
  return <AnimatePresence>{currentModal(props)}</AnimatePresence>
}

function currentModal(props: Props): ReactElement | null {
  const { game, fleets, me, dispatch, panel, setPanel, inspecting, onInspect } = props
  const mine = getActivePlayer(game) === me
  const close = () => setPanel(null)
  const betweenMoves = game.phase === 'PRE_ROLL' || game.phase === 'TURN_END'

  if (game.phase === 'GAME_OVER' && game.winner !== null && !props.resultsClosed) {
    return (
      <VictoryModal
        key="victory"
        game={game}
        winner={getPlayer(game, game.winner)}
        fleets={fleets}
        me={me}
        onPlayAgain={props.onQuit}
        onClose={props.onCloseResults}
      />
    )
  }
  if (game.phase === 'AUCTION' && game.auction) {
    return (
      <AuctionModal
        key={`auction-${game.turn}-${game.auction.property}`}
        game={game}
        auction={game.auction}
        fleets={fleets}
        me={me}
        dispatch={dispatch}
      />
    )
  }
  if (game.phase === 'TRADE' && game.trade && [game.trade.from, game.trade.to].includes(me)) {
    return <OfferModal key="offer" game={game} trade={game.trade} me={me} dispatch={dispatch} />
  }
  if (mine && game.phase === 'PASSING_GO_UPGRADE') {
    return <UpgradeModal key="upgrade" player={getPlayer(game, me)} fleet={fleets[me] ?? 'CARS'} dispatch={dispatch} />
  }
  if (mine && game.phase === 'BUILD') {
    return (
      <BuildDrawer
        key="build"
        game={game}
        me={me}
        dispatch={dispatch}
        onTrade={() => {
          dispatch({ type: 'CLOSE_BUILD' })
          setPanel({ kind: 'TRADE' })
        }}
      />
    )
  }
  if (inspecting !== null) {
    return <DeedDialog key="deed" game={game} index={inspecting} onClose={() => onInspect(null)} />
  }
  if (mine && panel?.kind === 'TRADE' && (betweenMoves || game.phase === 'DEBT')) {
    return <TradeModal key="trade" game={game} me={me} fleets={fleets} dispatch={dispatch} onClose={close} />
  }
  if (mine && panel?.kind === 'SELL' && betweenMoves) {
    return (
      <SellDrawer
        key="sell"
        game={game}
        me={me}
        dispatch={dispatch}
        onTrade={() => setPanel({ kind: 'TRADE' })}
        onClose={close}
      />
    )
  }
  if (mine && panel?.kind === 'DEAL' && betweenMoves) {
    return <DealModal key={panel.cardId} game={game} me={me} dispatch={dispatch} onClose={close} cardId={panel.cardId} />
  }
  return null
}
