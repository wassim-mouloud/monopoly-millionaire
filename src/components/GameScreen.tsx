import { t } from '../i18n/t.ts'
import { useState } from 'react'
import { BOARD } from '../engine/board.ts'
import type { Dice, GameAction, GameState } from '../engine/types.ts'
import type { Fleet, Notice } from '../store/gameStore.ts'
import { getPlayer } from '../engine/rules.ts'
import { Board } from './Board.tsx'
import { BoardCenter } from './BoardCenter.tsx'
import { Dice as DrawnDice } from './Dice.tsx'
import { GameModals } from './GameModals.tsx'
import { GameOver } from './GameOver.tsx'
import { HandDock } from './HandDock.tsx'
import { Moments } from './Moments.tsx'
import { MoneyTray } from './MoneyTray.tsx'
import { NoticeToast } from './NoticeToast.tsx'
import { useViewStore } from './scene/viewStore.ts'
import { Players } from './Players.tsx'
import { RollConsole } from './RollConsole.tsx'
import { RailHeader } from './SideRail.tsx'
import { viewerOf } from './seats.ts'
import { Stage } from './Stage.tsx'
import type { OpenPanel } from './Stage.tsx'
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

const PANEL = 'pointer-events-auto rounded-lg bg-onyx-deep/90 p-2.5 shadow-[0_10px_30px_rgb(0_0_0/0.5)] ring-1 ring-bone/30'

export function GameScreen(props: GameScreenProps) {
  const { game, fleets, fast, onQuit } = props
  const me = viewerOf(game)
  const { flat, camera, inspecting, inspect } = useViewStore()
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
      <Moments game={game} fleets={fleets} me={me} fast={fast} />
      <NoticeToast notice={props.notice} onDone={props.onNoticeDone} />
    </>
  )
  const now =
    game.phase === 'GAME_OVER' ? (
      <GameOver game={game} fleets={fleets} me={me} onQuit={onQuit} onShowResults={() => setResultsClosed(false)} />
    ) : (
      <Stage {...props} me={me} setPanel={setPanel} />
    )

  return (
    // Only the panels catch the pointer; everything between them belongs to the 3D board.
    <main className={`pointer-events-none relative ${flat ? 'bg-onyx-deep' : ''}`}>
      <div className="flex min-h-dvh flex-col gap-2 p-2 max-lg:pb-20 lg:grid lg:h-dvh lg:grid-cols-[var(--side)_minmax(0,calc(105dvh+16px))_var(--side)] lg:justify-center lg:gap-0 lg:p-0">
        <div className="contents min-h-0 flex-col gap-2 lg:flex lg:p-2">
          <div className={`${PANEL} shrink-0 max-lg:order-5`}>
            <RailHeader {...props} />
          </div>
          <section aria-label={t('Players')} className="scroll-bone pointer-events-auto min-h-0 max-lg:order-2 lg:shrink lg:overflow-y-auto lg:p-0.5">
            <Players game={game} fleets={fleets} onInspect={inspect} />
          </section>
          <div className="pointer-events-auto max-lg:order-3 lg:flex lg:min-h-9 lg:flex-1 lg:flex-col">
            <Ticker log={game.log} players={game.players} />
          </div>
        </div>

        <div className="order-first grid place-items-center lg:order-none">
          <div className="@container relative w-full lg:aspect-square lg:w-[min(100dvh,calc(100vw-2*var(--side)))]">
          {flat ? (
            <div className="pointer-events-auto w-full">
              <Board game={game} fleets={fleets} fast={fast} onInspect={inspect}>
                <BoardCenter>
                  <DrawnDice dice={props.dice} throws={props.throws} fast={fast} />
                </BoardCenter>
              </Board>
            </div>
          ) : (
            <div className="h-[min(100vw,62dvh)] lg:hidden" />
          )}
            {game.phase !== 'GAME_OVER' && (
              <div className={`relative z-10 flex justify-center max-lg:pt-2 lg:absolute lg:inset-x-0 ${flat || camera === 'CHASE' ? 'lg:top-[76%]' : 'lg:top-[71%]'}`}>
                <RollConsole {...props} me={me} />
              </div>
            )}
          </div>
        </div>

        <div className="contents min-h-0 flex-col gap-2 lg:flex lg:p-2 lg:pb-0">
          <section aria-label={t('This turn')} className={`${PANEL} scroll-bone min-h-24 p-3.5! max-lg:order-1 lg:overflow-y-auto`}>
            {now}
          </section>
          <div className={`${PANEL} max-lg:order-4 lg:mt-auto lg:shrink-0 short:hidden`}>
            <MoneyTray cash={getPlayer(game, me).cash} />
          </div>
          <div className="pointer-events-auto shrink-0 short:mt-auto">
            <HandDock {...props} me={me} setPanel={setPanel} />
          </div>
        </div>
      </div>
      {!flat && <BoardByKeyboard game={game} />}
      <div className="pointer-events-auto contents">{modals}</div>
    </main>
  )
}

/** The 3D board can't take keyboard focus, so its properties are also here as buttons. */
function BoardByKeyboard({ game }: { game: GameState }) {
  const { inspect, hover } = useViewStore()
  return (
    <ul aria-label={t('Properties on the board')} className="sr-only">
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
