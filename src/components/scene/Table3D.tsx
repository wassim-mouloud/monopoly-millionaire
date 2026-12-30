import { Environment, Lightformer } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { MirroredRepeatWrapping } from 'three'
import type { Dice, GameState } from '../../engine/types.ts'
import type { Fleet } from '../../store/gameStore.ts'
import { getActivePlayer } from '../../engine/rules.ts'
import { picture } from '../pictures.ts'
import { viewerOf } from '../seats.ts'
import { BoardModel, Decks, HoveredSpace, Properties } from './BoardModel.tsx'
import { CameraRig, FOV } from './CameraRig.tsx'
import { usePainted, usePhoto } from './materials.tsx'
import { woodTexture } from './paint.tsx'
import { Celebrations, Destination, Motes } from './Effects.tsx'
import { useViewStore } from './viewStore.ts'
import { Bank, CoinBurst, FlyingCash, Movers, RollingDice, Showcase, spots } from './Pieces.tsx'

interface Props {
  game: GameState | null
  fleets: Fleet[]
  dice: Dice
  throws: number
  fast: boolean
}

/** Twice the screen's own points, even on a plain monitor; only a huge window gets less, to keep it smooth. */
function sharpness(): number {
  const MOST_PIXELS = 12_000_000
  return Math.min(2, Math.max(1, Math.sqrt(MOST_PIXELS / (innerWidth * innerHeight))))
}

export default function Table3D({ game, fleets, dice, throws, fast }: Props) {
  return (
    <Canvas
      shadows="percentage"
      dpr={sharpness()}
      camera={{ fov: FOV, position: [0, 10.5, 16], near: 0.5, far: 90 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-hidden
    >
      <color attach="background" args={[game ? '#040405' : '#0b0705']} />
      <fog attach="fog" args={['#0b0705', 26, 60]} />
      <Lights />
      {/* In play the board is all there is to see. */}
      {!game && <Tabletop />}
      <CameraRig game={game} />
      <BoardModel open={game !== null}>
        {game && <OnceOpen game={game} fleets={fleets} dice={dice} throws={throws} fast={fast} />}
      </BoardModel>
      {!game && <Showcase />}
    </Canvas>
  )
}

/** The pieces are set out after the board has unfolded. */
function OnceOpen({ game, fleets, dice, throws, fast }: Props & { game: GameState }) {
  const laidOut = useViewStore((view) => view.laidOut)
  if (!laidOut) return null
  const champion = game.winner === null ? undefined : spots.get(game.winner)
  return (
    <>
      <Bank />
      <Properties game={game} />
      <Decks game={game} />
      <Movers game={game} fleets={fleets} fast={fast} />
      <RollingDice dice={dice} throws={throws} fast={fast} thrower={game.currentPlayer} ready={game.phase === 'PRE_ROLL' && getActivePlayer(game) === viewerOf(game)} />
      <FlyingCash game={game} />
      <HoveredSpace game={game} />
      <Destination game={game} />
      <Celebrations game={game} />
      <Motes />
      {champion && (
        <group position={champion}>
          <CoinBurst count={160} spread={3.2} />
        </group>
      )}
    </>
  )
}

/** One clear lamp over the table, with softer light around the room for the metal to reflect. */
function Lights() {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#15120e', 0.22]} />
      <spotLight
        position={[-4.5, 15, 5]}
        angle={0.72}
        penumbra={0.9}
        intensity={820}
        color="#fff3ea"
        castShadow
        shadow-mapSize={[2_048, 2_048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-camera-near={5}
        shadow-camera-far={32}
      />
      <Environment resolution={256} environmentIntensity={0.55}>
        <Lightformer form="rect" intensity={5} color="#fff6ea" position={[0, 7, -7]} scale={[12, 3, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#cfe0ff" position={[-9, 4, 2]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#ffeedb" position={[9, 4, 2]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="circle" intensity={4} color="#ffffff" position={[0, 10, 3]} rotation-x={Math.PI / 2} scale={5} />
      </Environment>
    </>
  )
}

function Tabletop() {
  const own = usePhoto(picture('table'))
  const wood = usePainted('wood', async () => {
    const texture = woodTexture()
    texture.wrapS = MirroredRepeatWrapping
    texture.wrapT = MirroredRepeatWrapping
    texture.repeat.set(5, 6)
    return texture
  })
  const map = own ?? wood
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.222, 0]} receiveShadow>
      <planeGeometry args={own ? [44, 30] : [70, 70]} />
      <meshStandardMaterial
        key={map ? map.uuid : 'plain'}
        color={map ? (own ? '#8c8c8c' : '#c4b8ae') : '#3a2414'}
        map={map}
        bumpMap={own ? null : wood}
        bumpScale={1.2}
        roughness={0.55}
      />
    </mesh>
  )
}
