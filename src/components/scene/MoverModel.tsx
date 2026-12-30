import { Billboard, RoundedBox } from '@react-three/drei'
import type { ReactNode } from 'react'
import {
  BufferGeometry, CatmullRomCurve3, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Shape, Vector2, Vector3,
} from 'three'
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Tier } from '../../engine/types.ts'
import type { Fleet } from '../../store/gameStore.ts'
import { picture, slotFor } from '../pictures.ts'
import { MOVER_NAMES } from '../theme.ts'
import { Dark, Enamel, Glass, Gold, Ivory, Lit, Teak, usePhoto } from './materials.tsx'

/* Six original playing pieces. Each points along +x and stands on y = 0. */

/** A boat's shell and deck, lofted from cross sections running stern to bow. */
function hull(length: number, beam: number, height: number, sheer: number, deckDrop: number) {
  const STATIONS = 20
  const RIBS = 12
  const shell: number[] = []
  const deck: number[] = []
  const shellIndex: number[] = []
  const deckIndex: number[] = []
  for (let s = 0; s <= STATIONS; s++) {
    const u = s / STATIONS
    const half = (beam / 2) * (u < 0.45 ? 0.8 + (0.2 * u) / 0.45 : Math.sqrt(Math.max(0, 1 - ((u - 0.45) / 0.55) ** 2)))
    const keel = u < 0.6 ? 0 : height * 0.55 * ((u - 0.6) / 0.4) ** 2
    const rim = height * (1 + sheer * u * u)
    for (let r = 0; r <= RIBS; r++) {
      const angle = (r / RIBS) * Math.PI
      const belly = Math.sin(angle) ** 0.6
      shell.push((u - 0.5) * length + (1 - belly) * u * u * length * 0.1, rim - belly * (rim - keel), Math.cos(angle) * half)
      if (s < STATIONS && r < RIBS) {
        const a = s * (RIBS + 1) + r
        shellIndex.push(a, a + 1, a + RIBS + 1, a + 1, a + RIBS + 2, a + RIBS + 1)
      }
    }
    const x = (u - 0.5) * length + u * u * length * 0.1
    deck.push(x, rim - deckDrop, half * 0.96, x, rim - deckDrop, -half * 0.96)
    if (s < STATIONS) deckIndex.push(s * 2, s * 2 + 2, s * 2 + 1, s * 2 + 1, s * 2 + 2, s * 2 + 3)
  }
  // Close the stern.
  for (let r = 1; r < RIBS; r++) shellIndex.push(0, r + 1, r)
  return { shell: build(shell, shellIndex), deck: build(deck, deckIndex) }
}

function build(points: number[], index: number[]): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

type Points = readonly (readonly [number, number])[]

function plate(points: Points, depth: number, bevel = 0.01): ExtrudeGeometry {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)))
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 12,
  })
  geometry.translate(0, 0, -depth / 2)
  return geometry
}

/** Wings lie flat: the outline's second number runs towards the wing tip. */
const wing = (points: Points, thickness: number) => plate(points, thickness, 0.006).rotateX(Math.PI / 2)

/** A round body, nose first along +x, from [distance from tail, radius] pairs. */
const fuselage = (profile: Points) =>
  new LatheGeometry(profile.map(([x, r]) => new Vector2(r, x)), 28).rotateZ(-Math.PI / 2)

const mirror = (points: Points): Points => [...points, ...[...points].reverse().map(([x, z]) => [x, -z] as const)]

const ROWBOAT = hull(0.82, 0.34, 0.17, 0.35, 0.1)
const SPEEDBOAT = hull(0.98, 0.34, 0.16, 0.45, 0.02)
const YACHT = hull(1.24, 0.38, 0.2, 0.45, 0.02)

/** A side view with every corner rounded off, shaded as one smooth surface. */
function curved(points: Points, depth: number, bevel: number): BufferGeometry {
  const outline = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)), true, 'catmullrom', 0.35)
  const geometry = new ExtrudeGeometry(new Shape(outline.getPoints(72).map(({ x, y }) => new Vector2(x, y))), {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 8,
  }).translate(0, 0, -depth / 2)
  geometry.deleteAttribute('uv')
  geometry.deleteAttribute('normal')
  return toCreasedNormals(mergeVertices(geometry, 1e-4), 0.9)
}

const CAR_BODY = curved(
  [[-0.38, 0.1], [0, 0.09], [0.37, 0.1], [0.42, 0.15], [0.36, 0.215], [0.14, 0.24], [-0.1, 0.25], [-0.34, 0.25], [-0.41, 0.2]],
  0.24, 0.045,
)
const CAR_CABIN = curved([[-0.33, 0.24], [0, 0.23], [0.2, 0.24], [0.06, 0.35], [-0.08, 0.385], [-0.2, 0.36]], 0.17, 0.035)
const CAR_ROOF = curved([[-0.19, 0.392], [-0.06, 0.4], [0.03, 0.392], [-0.04, 0.418], [-0.13, 0.42]], 0.17, 0.014)

const JET_BODY = fuselage([[-0.42, 0], [-0.4, 0.045], [-0.2, 0.085], [0.12, 0.09], [0.3, 0.07], [0.42, 0.03], [0.47, 0]])
const JET_WING = wing(mirror([[0.16, 0], [-0.14, 0.42], [-0.24, 0.42], [-0.16, 0]]), 0.018)
const JET_TAIL = wing(mirror([[-0.26, 0], [-0.38, 0.18], [-0.44, 0.18], [-0.4, 0]]), 0.014)
const JET_FIN = plate([[-0.2, 0.06], [-0.38, 0.27], [-0.46, 0.27], [-0.4, 0.04]], 0.016, 0.006)

const LINER_BODY = fuselage([
  [-0.62, 0], [-0.6, 0.03], [-0.42, 0.085], [-0.25, 0.105], [0.32, 0.105], [0.46, 0.085], [0.56, 0.045], [0.6, 0],
])
const LINER_WING = wing(mirror([[0.18, 0], [-0.16, 0.56], [-0.27, 0.56], [-0.18, 0]]), 0.022)
const LINER_FIN = plate([[-0.34, 0.08], [-0.55, 0.34], [-0.66, 0.34], [-0.58, 0.05]], 0.02, 0.008)
const LINER_TAIL = wing(mirror([[-0.52, 0], [-0.63, 0.2], [-0.69, 0.2], [-0.66, 0]]), 0.014)

interface PartProps {
  color: string
}

const Rowboat = ({ color }: PartProps) => (
  <group>
    <mesh geometry={ROWBOAT.shell} castShadow>
      <Enamel color={color} />
    </mesh>
    <mesh geometry={ROWBOAT.deck}>
      <Teak />
    </mesh>
    {[-0.2, 0.08].map((x) => (
      <mesh key={x} position={[x, 0.15, 0]} castShadow>
        <boxGeometry args={[0.08, 0.018, 0.31]} />
        <Teak />
      </mesh>
    ))}
    {[1, -1].map((side) => (
      <group key={side} position={[-0.06, 0.19, side * 0.16]} rotation={[side * 1.78, 0, 0]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.011, 0.011, 0.44, 8]} />
          <Ivory />
        </mesh>
        <mesh position={[0, 0.34, 0]} castShadow>
          <boxGeometry args={[0.055, 0.12, 0.012]} />
          <Gold />
        </mesh>
      </group>
    ))}
  </group>
)

const Speedboat = ({ color }: PartProps) => (
  <group>
    <mesh geometry={SPEEDBOAT.shell} castShadow>
      <Enamel color={color} />
    </mesh>
    <mesh geometry={SPEEDBOAT.deck} castShadow>
      <Ivory />
    </mesh>
    <mesh position={[0.06, 0.23, 0]} rotation={[0, 0, 0.7]} castShadow>
      <boxGeometry args={[0.012, 0.13, 0.24]} />
      <Glass />
    </mesh>
    <RoundedBox args={[0.12, 0.09, 0.22]} radius={0.02} position={[-0.12, 0.2, 0]} castShadow>
      <Enamel color="#7b2a22" />
    </RoundedBox>
    <RoundedBox args={[0.2, 0.05, 0.24]} radius={0.02} position={[-0.32, 0.18, 0]} castShadow>
      <Teak />
    </RoundedBox>
    {[0.07, -0.07].map((z) => (
      <RoundedBox key={z} args={[0.09, 0.17, 0.075]} radius={0.025} position={[-0.53, 0.17, z]} castShadow>
        <Dark />
      </RoundedBox>
    ))}
    <mesh position={[0.47, 0.25, 0]} castShadow>
      <sphereGeometry args={[0.018, 12, 12]} />
      <Gold />
    </mesh>
  </group>
)

const Superyacht = ({ color }: PartProps) => (
  <group>
    <mesh geometry={YACHT.shell} castShadow>
      <Enamel color={color} />
    </mesh>
    <mesh geometry={YACHT.deck}>
      <Teak />
    </mesh>
    {([[0.72, 0.29, -0.06], [0.52, 0.24, -0.09], [0.32, 0.19, -0.11]] as const).map(([length, width, x], deck) => (
      <group key={deck} position={[x, 0.25 + deck * 0.095, 0]}>
        <RoundedBox args={[length, 0.085, width]} radius={0.03} castShadow>
          <Ivory />
        </RoundedBox>
        <RoundedBox args={[length * 0.9, 0.035, width + 0.008]} radius={0.012} position={[0.02, 0.008, 0]}>
          <Glass />
        </RoundedBox>
        <mesh position={[0, 0.046, 0]}>
          <boxGeometry args={[length * 0.96, 0.008, width * 0.96]} />
          <Gold />
        </mesh>
      </group>
    ))}
    <mesh position={[-0.13, 0.56, 0]} rotation={[0, 0, 0.25]} castShadow>
      <cylinderGeometry args={[0.012, 0.022, 0.17, 10]} />
      <Ivory />
    </mesh>
    <mesh position={[-0.15, 0.64, 0]}>
      <boxGeometry args={[0.02, 0.015, 0.15]} />
      <Gold />
    </mesh>
    <mesh position={[0.42, 0.285, 0]}>
      <cylinderGeometry args={[0.1, 0.1, 0.012, 28]} />
      <Dark />
    </mesh>
    <mesh position={[0.42, 0.293, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.07, 0.007, 8, 28]} />
      <Gold />
    </mesh>
  </group>
)

const Car = ({ color }: PartProps) => (
  <group>
    <mesh geometry={CAR_BODY} castShadow>
      <Enamel color={color} />
    </mesh>
    <mesh geometry={CAR_CABIN} castShadow>
      <Glass />
    </mesh>
    <mesh geometry={CAR_ROOF} castShadow>
      <Enamel color={color} />
    </mesh>
    {[-0.25, 0.25].flatMap((x) =>
      [0.17, -0.17].map((z) => (
        <group key={`${x}${z}`} position={[x, 0.1, z]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.095, 0.095, 0.07, 24]} />
            <Dark />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.055, 0.055, 0.076, 16]} />
            <Gold />
          </mesh>
        </group>
      )),
    )}
    {[0.11, -0.11].map((z) => (
      <mesh key={z} position={[0.435, 0.175, z]}>
        <sphereGeometry args={[0.03, 14, 14]} />
        <Lit />
      </mesh>
    ))}
    <mesh position={[0.455, 0.115, 0]}>
      <boxGeometry args={[0.02, 0.025, 0.3]} />
      <Gold />
    </mesh>
  </group>
)

/** Aircraft are held up by a slim gold rod. */
const InFlight = ({ height, children }: { height: number; children: ReactNode }) => (
  <group>
    <mesh position={[0, height / 2, 0]} castShadow>
      <cylinderGeometry args={[0.012, 0.018, height, 10]} />
      <Gold />
    </mesh>
    <group position={[0, height + 0.06, 0]} rotation={[0, 0, 0.12]}>
      {children}
    </group>
  </group>
)

const Jet = ({ color }: PartProps) => (
  <InFlight height={0.24}>
    <mesh geometry={JET_BODY} castShadow>
      <Enamel color={color} />
    </mesh>
    <mesh position={[0.19, 0.055, 0]} scale={[1.7, 0.8, 0.8]}>
      <sphereGeometry args={[0.065, 20, 14]} />
      <Glass />
    </mesh>
    <mesh geometry={JET_WING} castShadow>
      <Ivory />
    </mesh>
    <mesh geometry={JET_TAIL} castShadow>
      <Ivory />
    </mesh>
    <mesh geometry={JET_FIN} castShadow>
      <Enamel color={color} />
    </mesh>
    <mesh position={[-0.42, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.045, 0.055, 0.06, 18]} />
      <Gold dull />
    </mesh>
  </InFlight>
)

const PrivateJet = ({ color }: PartProps) => (
  <InFlight height={0.3}>
    <mesh geometry={LINER_BODY} castShadow>
      <Ivory />
    </mesh>
    <mesh position={[0, -0.03, 0]} scale={[0.985, 0.84, 1.012]} geometry={LINER_BODY}>
      <Enamel color={color} />
    </mesh>
    <mesh position={[0.45, 0.045, 0]} scale={[1.4, 0.7, 1.1]}>
      <sphereGeometry args={[0.055, 18, 12]} />
      <Glass />
    </mesh>
    {Array.from({ length: 7 }, (_, n) => (
      <mesh key={n} position={[0.3 - n * 0.085, 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.207, 12]} />
        <Glass />
      </mesh>
    ))}
    <mesh geometry={LINER_WING} position={[0, -0.05, 0]} castShadow>
      <Ivory />
    </mesh>
    <mesh geometry={LINER_FIN} castShadow>
      <Enamel color={color} />
    </mesh>
    <mesh geometry={LINER_TAIL} position={[0, 0.34, 0]} castShadow>
      <Ivory />
    </mesh>
    {[0.16, -0.16].map((z) => (
      <mesh key={z} position={[-0.34, 0.05, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.045, 0.14, 8, 18]} />
        <Gold />
      </mesh>
    ))}
  </InFlight>
)

const MODELS = {
  SEA: { 1: Rowboat, 3: Speedboat, 5: Superyacht },
  AIR: { 1: Car, 3: Jet, 5: PrivateJet },
} as const

export const BASE_RADIUS: Record<Tier, number> = { 1: 0.27, 3: 0.31, 5: 0.36 }

interface Props {
  fleet: Fleet
  tier: Tier
  color: string
}

/** The piece on its weighted base, or your own photo standing in the same base. */
export function MoverModel({ fleet, tier, color }: Props) {
  const Model = MODELS[fleet][tier]
  const photo = usePhoto(picture(slotFor.mover(MOVER_NAMES[fleet][tier])))
  const radius = BASE_RADIUS[tier]
  return (
    <group>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius * 0.94, radius, 0.06, 40]} />
        <Enamel color={color} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[radius * 0.93, 0.014, 10, 48]} />
        <Gold />
      </mesh>
      <group position={[0, 0.065, 0]}>
        {photo ? (
          <Billboard position={[0, 0.36, 0]}>
            <mesh castShadow>
              <planeGeometry args={[0.84, 0.54]} />
              <meshBasicMaterial map={photo} transparent alphaTest={0.4} side={2} />
            </mesh>
          </Billboard>
        ) : (
          <Model color={color} />
        )}
      </group>
    </group>
  )
}
