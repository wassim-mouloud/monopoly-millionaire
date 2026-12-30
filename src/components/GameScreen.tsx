import { motion } from 'framer-motion'
import { Armchair, LayoutGrid, Video } from 'lucide-react'
import { useState } from 'react'
import type { CSSProperties } from 'react'
import { BOARD } from '../engine/board.ts'
import type { Dice, GameAction, GameState } from '../engine/types.ts'
import type { Fleet, Notice } from '../store/gameStore.ts'
import { Board } from './Board.tsx'
import { BoardCenter } from './BoardCenter.tsx'
import { GameModals } from './GameModals.tsx'
import { GameOver } from './GameOver.tsx'
import { EDGE } from './geometry.ts'
import { HandDock } from './HandDock.tsx'
import { MillionProgress } from './MillionProgress.tsx'
import { NoticeToast } from './NoticeToast.tsx'
import { useViewStore } from './scene/viewStore.ts'
import { Holdings, RailHeader, SideRail } from './SideRail.tsx'
import { Stage } from './Stage.tsx'
import type { OpenPanel } from './Stage.tsx'
import { tableStyle } from './tableStyle.ts'
import { Ticker } from './Ticker.tsx'
import { describe } from './Tile.tsx'

export interface GameScreenProps {
  game: GameState
  fleets: Fleet[]
  dice: Dice
  throws: number
  fast: boolean
  muted: boolean
  notice: Notice | null
  dispatch: (action: GameAction) => void
  onToggleSpeed: () => void
  onToggleMuted: () => void
  onNoticeDone: () => void
  onQuit: () => void
}

const CAMERAS = [
  { view: 'TABLE', label: 'Table', icon: Armchair },
  { view: 'TOP', label: 'From above', icon: LayoutGrid },
  { view: 'CHASE', label: 'Follow', icon: Video },
] as const

const PANEL = 'pointer-events-auto rounded-lg bg-onyx-deep/90 p-2.5 shadow-[0_10px_30px_rgb(0_0_0/0.5)] ring-1 ring-gold/30'

export function GameScreen(props: GameScreenProps) {
  const { game, fleets, fast, onQuit } = props
  const me = Math.max(0, game.players.findIndex((player) => !player.isAI))
  const { flat, inspecting, inspect } = useViewStore()
  const [viewing, setViewing] = useState(me)
  const [panel, setPanel] = useState<OpenPanel>(null)
  const [resultsClosed, setResultsClosed] = useState(false)

  const modals = (
    <>
      <GameModals
        {...props}
        me={me}
        panel={panel}
        setPanel={setPanel}
        inspecting={inspecting}
        onInspect={inspect}
        resultsClosed={resultsClosed}
        onCloseResults={() => setResultsClosed(true)}
      />
      <NoticeToast notice={props.notice} onDone={props.onNoticeDone} />
    </>
  )
  const now =
    game.phase === 'GAME_OVER' ? (
      <GameOver game={game} fleets={fleets} me={me} onQuit={onQuit} onShowResults={() => setResultsClosed(false)} />
    ) : (
      <Stage {...props} me={me} setPanel={setPanel} />
    )

  if (!flat) {
    return (
      // Only the panels catch the pointer; everything between them belongs to the 3D table.
      <main className="pointer-events-none relative">
        <div className="flex min-h-dvh flex-col gap-2.5 p-2 pt-[calc(min(100vw,62dvh)+0.5rem)] lg:grid lg:h-dvh lg:grid-cols-[320px_320px] lg:justify-between lg:p-3">
          <div className="contents min-h-0 flex-col gap-2.5 lg:flex">
            <div className={`${PANEL} max-lg:order-3`}>
              <RailHeader {...props} />
            </div>
            <div className={`${PANEL} max-lg:order-2 max-lg:p-1.5`}>
              <MillionProgress game={game} fleets={fleets} viewing={viewing} onView={setViewing} />
            </div>
            <section aria-label="This turn" className={`${PANEL} scroll-gold min-h-24 p-3.5! max-lg:order-1 lg:overflow-y-auto`}>
              {now}
            </section>
            <div className="pointer-events-auto max-lg:order-2">
              <Ticker log={game.log} />
            </div>
          </div>
          <div className="flex min-h-0 flex-col justify-between gap-2.5 max-lg:order-4 max-lg:pb-20">
            <aside className={`${PANEL} scroll-gold flex min-h-0 flex-col gap-4 lg:overflow-y-auto`}>
              <Holdings game={game} me={me} viewing={viewing} onInspect={inspect} />
            </aside>
            <div className="pointer-events-auto shrink-0 lg:-mb-3">
              <HandDock {...props} me={me} setPanel={setPanel} />
            </div>
          </div>
        </div>
        <CameraButtons />
        <BoardByKeyboard game={game} />
        <div className="pointer-events-auto contents">{modals}</div>
      </main>
    )
  }

  return (
    <main style={tableStyle()} className="tabletop min-h-dvh p-2 sm:p-3 lg:grid lg:h-dvh lg:pb-0 lg:grid-cols-[auto_minmax(270px,380px)] lg:justify-center lg:gap-5 lg:overflow-hidden">
      <motion.div
        className="relative mx-auto w-full lg:self-start lg:w-[min(calc(100dvh-2.25rem),calc(100vw-20.5rem))]"
        style={{ transformPerspective: 1_600 }}
        initial={{ rotateX: 62, y: 120, scale: 0.8 }}
        animate={{ rotateX: 0, y: 0, scale: 1 }}
        transition={{ duration: 0.9, ease: [0.2, 0.8, 0.25, 1] }}
      >
        <Board game={game} fleets={fleets} fast={fast} onInspect={inspect}>
          <BoardCenter />
        </Board>
        <div
          className="flex flex-col gap-2 py-3 lg:absolute lg:inset-(--edge) lg:p-2.5"
          style={{ '--edge': `${EDGE * 0.982 + 0.9}%` } as CSSProperties}
        >
          <MillionProgress game={game} fleets={fleets} viewing={viewing} onView={setViewing} />
          <div className="scroll-gold min-h-64 flex-1 rounded-md px-1 lg:min-h-0 lg:overflow-y-auto">
            {now}
          </div>
          <Ticker log={game.log} />
        </div>
      </motion.div>

      <div className="flex min-h-0 flex-col gap-3 max-lg:pb-20">
        <SideRail {...props} me={me} viewing={viewing} onInspect={inspect} />
        <HandDock {...props} me={me} setPanel={setPanel} />
      </div>

      {modals}
    </main>
  )
}

function CameraButtons() {
  const { camera, setCamera } = useViewStore()
  return (
    <div role="group" aria-label="Camera" className="pointer-events-auto absolute top-2 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-onyx-deep/85 p-1 ring-1 ring-gold/30 lg:fixed lg:top-auto lg:bottom-3">
      {CAMERAS.map(({ view, label, icon: Icon }) => (
        <button
          key={view}
          type="button"
          aria-pressed={camera === view}
          onClick={() => setCamera(view)}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ${camera === view ? 'brushed-gold text-ink' : 'text-cream hover:bg-onyx-raised'}`}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  )
}

/** The 3D board can't take keyboard focus, so its properties are also here as buttons. */
function BoardByKeyboard({ game }: { game: GameState }) {
  const { inspect, hover } = useViewStore()
  return (
    <ul aria-label="Properties on the board" className="sr-only">
      {BOARD.map(
        (space, index) =>
          space.kind === 'PROPERTY' && (
            <li key={index}>
              <button type="button" onFocus={() => hover(index)} onBlur={() => hover(null)} onClick={() => inspect(index)}>
                {describe(game, index, space)}
              </button>
            </li>
          ),
      )}
    </ul>
  )
}
