import { useState } from 'react'
import type { ReactNode } from 'react'
import { FastForward, Volume2, VolumeX } from 'lucide-react'
import { useOnlineStore } from '../online/onlineStore.ts'
import { getPlayer, ownedBy } from '../engine/rules.ts'
import type { GameState, PlayerId } from '../engine/types.ts'
import { Button } from './Button.tsx'
import { Emblem, Wordmark } from './Emblem.tsx'
import { MoneyTray } from './MoneyTray.tsx'
import { OnlineStatus } from './OnlineStatus.tsx'
import { MiniDeed } from './TitleDeed.tsx'

interface Props {
  game: GameState
  me: PlayerId
  viewing: PlayerId
  fast: boolean
  muted: boolean
  onInspect: (index: number) => void
  onToggleSpeed: () => void
  onToggleMuted: () => void
  onQuit: () => void
}

type HeaderProps = Pick<Props, 'fast' | 'muted' | 'onToggleSpeed' | 'onToggleMuted' | 'onQuit'> & { children?: ReactNode }

/** The name and the table's switches; `children` are extra buttons. */
export function RailHeader({ fast, muted, onToggleSpeed, onToggleMuted, onQuit, children }: HeaderProps) {
  const [leaving, setLeaving] = useState(false)
  const online = useOnlineStore((state) => state.table !== null)
  return (
    <header>
      <h1 className="flex items-center gap-3 font-display text-3xl leading-none font-semibold text-gold-light">
        <Emblem className="w-16 shrink-0" />
        <span>
          <Wordmark />
        </span>
      </h1>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button aria-label="Mute sound" aria-pressed={muted} title={muted ? 'Sound is off' : 'Sound is on'} onClick={onToggleMuted}>
          {muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
        </Button>
        <Button aria-pressed={fast} variant={fast ? 'primary' : 'secondary'} onClick={onToggleSpeed}>
          <FastForward className="mr-1.5 inline size-4 align-[-3px]" aria-hidden />
          Fast play
        </Button>
        {children}
        {leaving ? (
          <>
            <Button variant="danger" onClick={onQuit}>
              {online ? 'Leave for good' : 'End this game'}
            </Button>
            <Button onClick={() => setLeaving(false)}>Keep playing</Button>
          </>
        ) : (
          <Button onClick={() => setLeaving(true)}>{online ? 'Leave table' : 'New game'}</Button>
        )}
      </div>
      <OnlineStatus />
    </header>
  )
}

/** Your money, and the deeds of whoever is being looked at. */
export function Holdings({ game, me, viewing, onInspect }: Pick<Props, 'game' | 'me' | 'viewing' | 'onInspect'>) {
  const owner = getPlayer(game, viewing)
  const deeds = ownedBy(game, viewing)
  return (
    <>
      <MoneyTray cash={getPlayer(game, me).cash} />

      <section>
        <h2 className="mb-1.5 font-display text-lg text-gold-light">
          {viewing === me ? 'Your deeds' : `${owner.name}'s deeds`}
        </h2>
        {viewing !== me && (
          <p className="mb-2 text-sm text-mist">
            {owner.fortuneCards.length} hidden Fortune {owner.fortuneCards.length === 1 ? 'card' : 'cards'}
          </p>
        )}
        {deeds.length === 0 && <p className="text-sm text-mist">No properties yet.</p>}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2">
          {deeds.map((index) => (
            <MiniDeed key={index} game={game} index={index} onInspect={onInspect} />
          ))}
        </div>
      </section>
    </>
  )
}

export function SideRail(props: Props) {
  return (
    <aside className="scroll-gold flex min-h-0 flex-1 flex-col gap-5 pt-1 lg:overflow-y-auto lg:pr-1">
      <RailHeader {...props} />
      <Holdings {...props} />
    </aside>
  )
}
