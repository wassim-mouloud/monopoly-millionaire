import { useEffect } from 'react'
import { useGameStore } from '../store/gameStore.ts'
import { cuesBetween } from './cues.ts'
import { play } from './synth.ts'

export function useSound(): void {
  useEffect(
    () =>
      useGameStore.subscribe((after, before) => {
        if (!after.muted) cuesBetween(before, after).forEach(play)
      }),
    [],
  )
}
