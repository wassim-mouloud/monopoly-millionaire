import { AnimatePresence, MotionConfig } from 'framer-motion'
import { useEffect } from 'react'
import { GameScreen } from './components/GameScreen.tsx'
import type { GameScreenProps } from './components/GameScreen.tsx'
import { Lobby } from './components/Lobby.tsx'
import { SceneLayer } from './components/scene/SceneLayer.tsx'
import { useViewStore } from './components/scene/viewStore.ts'
import { SetupScreen } from './components/SetupScreen.tsx'
import { useGameLoop } from './components/useGameLoop.ts'
import { useLanguage } from './i18n/language.ts'
import { act, leaveTable, openInvitation, playAgain, toggleOnlineSpeed, useOnlineStore } from './online/onlineStore.ts'
import { useSound } from './audio/useSound.ts'
import { useGameStore } from './store/gameStore.ts'

export default function App() {
  const store = useGameStore()
  useSound()
  const table = useOnlineStore((online) => online.table)
  // Reading it here redraws every screen when it changes.
  const language = useLanguage((store) => store.language)
  useEffect(openInvitation, [])
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])
  return (
    <MotionConfig reducedMotion="user">
      <SceneLayer />
      <AnimatePresence mode="wait">
      {store.game ? (
        <LiveGame
          key="game"
          game={store.game}
          fleets={store.fleets}
          dice={store.dice}
          throws={store.throws}
          fast={store.fast}
          muted={store.muted}
          notice={store.notice}
          online={table !== null}
          dispatch={table ? act : store.dispatch}
          onToggleSpeed={table ? toggleOnlineSpeed : store.toggleSpeed}
          onToggleMuted={store.toggleMuted}
          onNoticeDone={store.dismissNotice}
          onQuit={table ? (store.game.phase === 'GAME_OVER' ? playAgain : leaveTable) : store.quit}
        />
      ) : table ? (
        <Lobby key="lobby" table={table} />
      ) : (
        <SetupScreen key="setup" onStart={store.start} />
      )}
      </AnimatePresence>
    </MotionConfig>
  )
}

function LiveGame({ online, ...props }: GameScreenProps & { online: boolean }) {
  const unfolding = useViewStore((view) => !view.flat && !view.laidOut)
  useGameLoop(props.game, props.dispatch, props.fast, unfolding || online)
  return <GameScreen {...props} />
}
