import { Component, lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import { useGameStore } from '../../store/gameStore.ts'
import { useViewStore } from './viewStore.ts'

/** Loaded on its own, so the page itself appears without waiting for the 3D code. */
const Table3D = lazy(() => import('./Table3D.tsx'))

/** The 3D table behind everything else. If it can't run, the drawn board takes over. */
export function SceneLayer() {
  const flat = useViewStore((view) => view.flat)
  const { game, fleets, dice, throws, fast } = useGameStore()
  if (flat) return null
  return (
    <div
      className={
        game
          ? 'absolute inset-x-0 top-0 h-(--table-height) [--table-height:min(100vw,62dvh)] lg:fixed lg:inset-0 lg:h-full'
          : 'fixed inset-0'
      }
    >
      <Guard>
        <Suspense fallback={null}>
          <Table3D game={game} fleets={fleets} dice={dice} throws={throws} fast={fast} />
        </Suspense>
      </Guard>
    </div>
  )
}

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidCatch() {
    useViewStore.getState().goFlat()
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}
