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
      aria-label="Game board"
      className="brushed-gold aspect-square w-full rounded-lg p-[0.9%] shadow-[0_2px_0_#7d5f1a,0_4px_0_#4f3b0e,0_7px_0_#14100a,0_9px_0_#070503,0_26px_45px_rgb(0_0_0/0.75)]"
    >
      <div className="onyx @container relative h-full w-full overflow-hidden rounded-[4px]">
        {BOARD.map((_, index) => (
          <Tile key={index} game={game} index={index} onInspect={onInspect} />
        ))}
        {children}
        {/* The fold across the middle of the board. */}
        <span aria-hidden className="pointer-events-none absolute inset-y-[15.7%] left-1/2 w-[5px] -translate-x-1/2 bg-linear-to-r from-transparent via-black/60 to-white/8" />
        <Movers game={game} fleets={fleets} fast={fast} />
      </div>
    </section>
  )
}
