import { t } from '../i18n/t.ts'
import type { ReactNode } from 'react'
import { BOARD } from '../engine/board.ts'
import type { GameState } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { Movers } from './Movers.tsx'
import { Tile } from './Tile.tsx'

interface Props {
  game: GameState
  fleets: Fleet[]
  fast: boolean
  onInspect: (index: number) => void
  children?: ReactNode
}

export function Board({ game, fleets, fast, onInspect, children }: Props) {
  return (
    <section
      aria-label={t('Game board')}
      className="onyx-frame aspect-square w-full rounded-lg p-[0.9%] shadow-[0_2px_0_#1f1e1c,0_4px_0_#141312,0_7px_0_#14100a,0_9px_0_#070503,0_26px_45px_rgb(0_0_0/0.75)]"
    >
      <div className="onyx @container relative h-full w-full overflow-hidden rounded-[4px] ring-1 ring-ivory/70">
        {BOARD.map((_, index) => (
          <Tile key={index} game={game} index={index} onInspect={onInspect} />
        ))}
        {/* The fold across the middle of the board. */}
        <span aria-hidden className="pointer-events-none absolute inset-y-[15.7%] left-1/2 w-[5px] -translate-x-1/2 bg-linear-to-r from-transparent via-black/60 to-white/8" />
        {children}
        <Movers game={game} fleets={fleets} fast={fast} />
      </div>
    </section>
  )
}
