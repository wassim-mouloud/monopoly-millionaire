import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { ComponentRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { GameState } from '../../engine/types.ts'
import { SPAN, tilePoint } from '../geometry.ts'
import { spots } from './Pieces.tsx'
import { prefersStill } from './motion.ts'
import { useViewStore } from './viewStore.ts'

export const FOV = 32
/** Width of the two side panels with their margins, on a wide screen. */
const PANELS = 2 * 344
const WIDE = 1_024

const goal = new Vector3()
const aim = new Vector3()

/** Frames the board for the chosen view. Dragging takes over until a view is picked again. */
export function CameraRig({ game }: { game: GameState | null }) {
  const { camera, shot } = useViewStore()
  const { width, height } = useThree((state) => state.size)
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const steering = useRef(false)
  const looking = useRef(new Vector3())
  const wide = width >= WIDE
  const playing = game !== null

  useEffect(() => {
    steering.current = false
  }, [camera, shot, playing])

  useFrame(({ camera: lens, clock }, delta) => {
    if (steering.current || !(lens instanceof PerspectiveCamera)) return
    const still = prefersStill()
    const across = 2 * Math.tan(MathUtils.degToRad(FOV / 2))
    const aspect = (wide ? Math.max(320, width - PANELS) : width) / height
    let speed = 2.4

    if (!game) {
      const swing = still ? 0 : Math.sin(clock.elapsedTime * 0.2) * 0.22
      goal.set(Math.sin(swing) * 16, 10.5, Math.cos(swing) * 16)
      aim.set(0, 0, 0.4)
    } else if (camera === 'TOP') {
      const fit = (SPAN + 0.7) / across
      goal.set(0, Math.max(fit, fit / aspect), 0.02)
      aim.set(0, 0, 0)
    } else if (camera === 'CHASE') {
      const player = game.players[game.currentPlayer]
      const at = spots.get(game.currentPlayer)
      if (!player || !at) return
      // Behind the mover's shoulder, from outside the board.
      const { turn } = tilePoint(player.position)
      goal.set(at.x + Math.sin(turn) * 4.6, 3.1, at.z + Math.cos(turn) * 4.6)
      aim.set(at.x * 0.82, 0.2, at.z * 0.82)
      speed = 3
    } else {
      const tilt = MathUtils.degToRad(56)
      const fit = Math.max(18.4, 3.1 + (SPAN + 0.6) / (across * aspect))
      const moving = game.phase === 'MOVING' || game.phase === 'ROLLING'
      const at = game.phase === 'MOVING' ? spots.get(game.currentPlayer) : undefined
      const near = fit * (moving && !still ? 0.94 : 1)
      aim.set(0, 0, -0.1)
      if (at && !still) aim.set(at.x * 0.1, 0, at.z * 0.1)
      goal.set(aim.x, Math.sin(tilt) * near, aim.z + Math.cos(tilt) * near)
    }

    const pull = still ? 1 : 1 - Math.exp(-speed * Math.min(delta, 0.05))
    lens.position.lerp(goal, pull)
    looking.current.lerp(aim, pull)
    lens.lookAt(looking.current)
    controls.current?.target.copy(looking.current)
  })

  // On a phone, dragging has to scroll the page, so the camera is left to the view button.
  if (!playing || !wide) return null
  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      minDistance={4}
      maxDistance={34}
      maxPolarAngle={1.42}
      onStart={() => {
        steering.current = true
      }}
    />
  )
}
