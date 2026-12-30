import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { ComponentRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { GameState } from '../../engine/types.ts'
import { sideWidth, SPAN, tilePoint } from '../geometry.ts'
import { impact, spots } from './Pieces.tsx'
import { prefersStill } from './motion.ts'
import { useViewStore } from './viewStore.ts'

export const FOV = 32
/** Nearly straight down: every space is readable, and the pieces still stand up. */
const TILT = MathUtils.degToRad(83)
/** Half the board with its frame and a sliver of room. */
const HALF = SPAN / 2 + 0.2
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
    const reach = Math.tan(MathUtils.degToRad(FOV / 2))
    const aspect = (wide ? Math.max(320, width - 2 * sideWidth(width, height)) : width) / height
    let speed = 2.4

    if (!game) {
      const swing = still ? 0 : Math.sin(clock.elapsedTime * 0.2) * 0.22
      goal.set(Math.sin(swing) * 16, 10.5, Math.cos(swing) * 16)
      aim.set(0, 0, 0.4)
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
      // The near edge looks larger, so the aim moves up until both edges touch the screen's.
      const up = Math.sin(TILT)
      const back = Math.cos(TILT)
      const shift = (HALF * back * reach) / up
      const near = HALF - shift
      const far = Math.max((near * (up + back * reach)) / reach, HALF / (reach * aspect) + near * back)
      aim.set(0, 0, shift)
      goal.set(0, up * far, shift + back * far)
    }

    const pull = still ? 1 : 1 - Math.exp(-speed * Math.min(delta, 0.05))
    lens.position.lerp(goal, pull)
    looking.current.lerp(aim, pull)
    lens.lookAt(looking.current)
    // The table jumps a little when the dice hit it.
    const since = (performance.now() - impact.at) / 1_000
    if (!still && since < 0.35) lens.rotateZ(Math.sin(since * 70) * 0.004 * (1 - since / 0.35))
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
