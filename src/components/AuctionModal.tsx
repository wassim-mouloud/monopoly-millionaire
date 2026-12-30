import { motion } from 'framer-motion'
import { Gavel } from 'lucide-react'
import { useState } from 'react'
import { propertyAt } from '../engine/board.ts'
import { getActivePlayer, getPlayer, minimumBid } from '../engine/rules.ts'
import type { Auction, GameAction, GameState, Player, PlayerId } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { Button } from './Button.tsx'
import { Modal, ModalTitle } from './Modal.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { heldCard } from './playable.ts'
import { money, playerColor } from './theme.ts'
import { TitleDeed } from './TitleDeed.tsx'

const RAISES = [0, 4_000, 9_000, 24_000]

interface Props {
  game: GameState
  auction: Auction
  fleets: Fleet[]
  me: PlayerId
  dispatch: (action: GameAction) => void
}

export function AuctionModal({ game, auction, fleets, me, dispatch }: Props) {
  const bids = useBidHistory(auction)
  const active = getActivePlayer(game)
  const { name, price } = propertyAt(auction.property)
  const leader = auction.highBidder === null ? null : getPlayer(game, auction.highBidder)

  return (
    <Modal label={`Auction for ${name}`} width="max-w-3xl">
      <ModalTitle note={`List price ${money(price)}. Bidding opens at M1k.`}>
        <Gavel className="mr-2 inline size-7 align-[-3px]" aria-hidden />
        {name} under the hammer
      </ModalTitle>
      <div className="grid gap-5 sm:grid-cols-[190px_1fr]">
        <div className="max-sm:hidden">
          <TitleDeed game={game} index={auction.property} />
        </div>
        <div className="min-w-0">
          <div aria-live="polite" className="rounded-lg bg-onyx-deep/80 py-2.5 text-center ring-1 ring-gold/40">
            <motion.p
              key={auction.highBid}
              initial={{ scale: 1.35 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 16 }}
              className="font-display text-5xl leading-none font-semibold text-gold-light"
            >
              {leader ? money(auction.highBid) : 'M0'}
            </motion.p>
            <p className="mt-1 text-sm text-mist">
              {leader ? (leader.id === me ? "You're leading" : `${leader.name} leads`) : 'No bids yet'}
            </p>
          </div>
          <ul className="mt-3 flex flex-col gap-1">
            {game.players
              .filter((player) => !player.bankrupt)
              .map((player) => (
                <Bidder
                  key={player.id}
                  player={player}
                  fleet={fleets[player.id] ?? 'SEA'}
                  bid={bids[player.id]}
                  status={
                    player.id === auction.highBidder
                      ? 'Leading'
                      : !auction.bidders.includes(player.id)
                        ? 'Out'
                        : player.id === active
                          ? 'Bidding…'
                          : ''
                  }
                />
              ))}
          </ul>
        </div>
      </div>
      <div className="mt-4 grid min-h-36 content-center">
        {active === me ? (
          <BidControls key={auction.highBid} game={game} me={me} dispatch={dispatch} />
        ) : (
          <p className="text-center text-mist">
            {auction.bidders.includes(me)
              ? `Waiting for ${getPlayer(game, active).name}…`
              : "You're out of this one. Watch how it ends."}
          </p>
        )}
      </div>
    </Modal>
  )
}

/** Each player's latest bid. The engine only keeps the highest, so this collects them as they come in. */
function useBidHistory(auction: Auction): Record<PlayerId, number> {
  const { highBid, highBidder } = auction
  const [bids, setBids] = useState<Record<PlayerId, number>>({})
  if (highBidder !== null && bids[highBidder] !== highBid) {
    setBids({ ...bids, [highBidder]: highBid })
  }
  return bids
}

function Bidder({ player, fleet, bid, status }: { player: Player; fleet: Fleet; bid: number | undefined; status: string }) {
  return (
    <li
      className={`grid grid-cols-[34px_1fr_auto_4.5rem] items-center gap-2 rounded-md px-2 py-1 transition-colors ${status === 'Leading' ? 'bg-gold/20 ring-1 ring-gold' : status === 'Out' ? 'opacity-45' : ''}`}
    >
      <MoverIcon fleet={fleet} tier={player.tier} color={playerColor(player.id)} />
      <span className="min-w-0 truncate leading-tight">
        <span className="font-medium">{player.name}</span>
        <span className="block text-xs text-mist">{money(player.cash)} in hand</span>
      </span>
      <span className="font-semibold text-gold-light">{bid === undefined ? '' : money(bid)}</span>
      <span className="text-right text-sm">{status}</span>
    </li>
  )
}

function BidControls({ game, me, dispatch }: Pick<Props, 'game' | 'me' | 'dispatch'>) {
  const { cash } = getPlayer(game, me)
  const minimum = minimumBid(game)
  const [custom, setCustom] = useState(minimum)
  const stash = heldCard(game, me, 'COLLECT')
  const bid = (amount: number) => dispatch({ type: 'BID', amount })

  return (
    <div>
      <div className="grid grid-cols-4 gap-2">
        {RAISES.map((raise) => (
          <Button
            key={raise}
            variant="primary"
            className="min-h-12 text-base!"
            disabled={minimum + raise > cash}
            onClick={() => bid(minimum + raise)}
          >
            {money(minimum + raise)}
          </Button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <input
          type="range"
          aria-label="Your own bid"
          aria-valuetext={money(custom)}
          min={minimum}
          max={Math.max(minimum, Math.floor(cash / 1_000) * 1_000)}
          step={1_000}
          value={custom}
          onChange={(event) => setCustom(Number(event.target.value))}
          className="h-9 min-w-0 flex-1 accent-gold"
        />
        <Button className="min-w-28" disabled={custom > cash} onClick={() => bid(custom)}>
          Bid {money(custom)}
        </Button>
      </div>
      <div className="mt-2 flex gap-2">
        {stash && (
          <Button className="flex-1" onClick={() => dispatch({ type: 'PLAY_FORTUNE', cardId: stash })}>
            Play Secret Stash (+M50k)
          </Button>
        )}
        <Button className="flex-1" onClick={() => dispatch({ type: 'PASS_BID' })}>
          Pass
        </Button>
      </div>
    </div>
  )
}
