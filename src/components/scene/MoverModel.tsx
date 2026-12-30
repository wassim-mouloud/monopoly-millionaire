import { Billboard } from '@react-three/drei'
import type { ReactNode } from 'react'
import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Shape,
  SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three'
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Tier } from '../../engine/types.ts'
import type { Fleet } from '../../store/gameStore.ts'
import { picture, slotFor } from '../pictures.ts'
import { MOVER_NAMES } from '../theme.ts'
import { Dark, Enamel, Gold, Ivory, Lit, usePhoto } from './materials.tsx'
import { body, foil, house, hull, join, pair, range, sheet, tube } from './shapes.ts'
import type { Point } from './shapes.ts'

/* Six original playing pieces. Each points along +x and stands on y = 0. */

const Polished = () => <meshStandardMaterial color="#e2dccf" metalness={0.95} roughness={0.2} side={2} />
const Varnish = ({ dark = false }: { dark?: boolean }) => (
  <meshPhysicalMaterial color={dark ? '#5a2c17' : '#a06a3c'} roughness={0.38} clearcoat={0.8} clearcoatRoughness={0.15} side={2} />
)
const Leather = () => <meshStandardMaterial color="#eadfc8" roughness={0.6} />
const Tinted = () => <meshPhysicalMaterial color="#0d1722" roughness={0.05} metalness={0.5} clearcoat={1} side={2} />
const Clear = () => (
  <meshPhysicalMaterial color="#a9c4d2" roughness={0.05} metalness={0.2} transparent opacity={0.45} side={2} depthWrite={false} />
)
const Water = () => <meshPhysicalMaterial color="#4fb0c4" roughness={0.08} clearcoat={1} />

const Part = ({ shape, flat = false, children }: { shape: BufferGeometry; flat?: boolean; children: ReactNode }) => (
  <mesh geometry={shape} castShadow={!flat} receiveShadow>
    {children}
  </mesh>
)

/* ---------- Rowboat ---------- */

const ROW = hull({ length: 0.84, beam: 0.35, height: 0.16, sheer: 0.55, rake: 0.05, stern: 0.7 })
/** A plank seat reaching from one side to the other. */
const thwart = (u: number, h: number, deep: number) => {
  const [x, y, z] = ROW.at(u, h, 1, -0.008)
  return new BoxGeometry(deep, 0.014, z * 2).translate(x, y, 0)
}
const ROW_WOOD = join(
  ROW.shell(-0.009), ROW.deck(0.22, 0, 0, 0.93), thwart(0.3, 0.72, 0.075), thwart(0.58, 0.72, 0.075), thwart(0.07, 0.74, 0.1),
)
const ROW_DARK = join(
  ROW.seams(0.22, 0, 5),
  ...[0.16, 0.24, 0.38, 0.46, 0.54, 0.68, 0.77].map((u) =>
    tube(range(21).map((n) => {
      const angle = 0.12 + (n / 20) * (Math.PI - 0.24)
      return ROW.at(u, 1 - Math.sin(angle), Math.cos(angle) < 0 ? -1 : 1, -0.012)
    }), 0.0045, false, 30),
  ),
)
const ROW_STRAKES = join(ROW.trim(0.74, 0.0045, 0.001), ROW.trim(0.5, 0.0045, 0.001))
const ROW_RIM = join(ROW.trim(1, 0.011), tube([ROW.at(0, 1, 1), ROW.at(0, 1, 0), ROW.at(0, 1, -1)], 0.011, false, 8))
const OAR = join(
  new CylinderGeometry(0.008, 0.009, 0.46, 12).translate(0, 0.08, 0),
  new CapsuleGeometry(0.012, 0.05, 6, 12).translate(0, -0.15, 0),
)
const BLADE = new SphereGeometry(0.5, 20, 14).scale(0.066, 0.17, 0.014).translate(0, 0.36, 0)
const ROWLOCK = join(
  new TorusGeometry(0.015, 0.004, 8, 20).translate(0, 0.012, 0),
  new CylinderGeometry(0.004, 0.004, 0.02, 8).translate(0, -0.01, 0),
)
const ROPE = join(...range(3).map((n) => new TorusGeometry(0.034 - n * 0.009, 0.0055, 8, 28).rotateX(Math.PI / 2).translate(0.29, 0.075 + n * 0.004, 0)))

interface PartProps {
  color: string
}

const ROWBOAT_PART_1 = ROW.shell()
const ROWBOAT_PART_2 = ROW.transom()

const Rowboat = ({ color }: PartProps) => (
  <group>
    <Part shape={ROWBOAT_PART_1}><Enamel color={color} /></Part>
    <Part shape={ROW_STRAKES} flat><Ivory /></Part>
    <Part shape={ROW_WOOD}><Varnish /></Part>
    <Part shape={ROWBOAT_PART_2}><Varnish dark /></Part>
    <Part shape={ROW_DARK} flat><Varnish dark /></Part>
    <Part shape={ROW_RIM}><Varnish dark /></Part>
    <Part shape={ROPE} flat><Leather /></Part>
    {[1, -1].map((side) => (
      <group key={side} position={[-0.03, 0.182, side * 0.17]}>
        <Part shape={ROWLOCK} flat><Polished /></Part>
        <group position={[0, 0.012, 0]} rotation={[side * 1.86, 0, side * 0.22]}>
          <Part shape={OAR}><Varnish /></Part>
          <Part shape={BLADE}><Ivory /></Part>
        </group>
      </group>
    ))}
  </group>
)

/* ---------- Speedboat ---------- */

const RUN = hull({ length: 1, beam: 0.35, height: 0.15, sheer: 0.4, rake: 0.09, stern: 0.78 })
const RUN_CROWN = 0.02
const COCKPIT = house({ back: -0.27, front: 0.1, width: 0.25, rake: 0, y: 0.17, height: 0.02 })
/** The curved screen: its top edge leans back. */
const screen = (f: number, c: number): Point => {
  const angle = (c - 0.5) * 2.5
  return [0.01 + Math.cos(angle) * 0.13 - f * 0.055, 0.172 + f * 0.085 * (0.55 + 0.45 * Math.cos(angle)), Math.sin(angle) * (0.142 - f * 0.012)]
}
const bench = (x: number) => join(
  ...[-1, 0, 1].flatMap((n) => [
    new CapsuleGeometry(0.021, 0.035, 6, 14).rotateX(Math.PI / 2).translate(x, 0.198, n * 0.066),
    new CapsuleGeometry(0.021, 0.035, 6, 14).rotateX(Math.PI / 2).translate(x + 0.03, 0.194, n * 0.066),
    new CapsuleGeometry(0.018, 0.04, 6, 14).rotateX(Math.PI / 2).translate(x - 0.034, 0.226, n * 0.066),
  ]),
)
const RUN_TRIM = join(
  RUN.trim(1, 0.008),
  tube(COCKPIT.outline(1, 0.002), 0.006, true, 100),
  tube(range(25).map((n) => screen(1, n / 24)), 0.0045),
  ...[0, 1].map((c) => tube([screen(0, c), screen(1, c)], 0.0045, false, 4)),
  tube([screen(0, 0.5), screen(1, 0.5)], 0.0035, false, 4),
  // Steering wheel, bow light, cleats and the hatch vents.
  new TorusGeometry(0.026, 0.004, 8, 24).rotateY(Math.PI / 2 - 0.5).translate(0.055, 0.222, 0.06),
  new CapsuleGeometry(0.011, 0.03, 6, 12).rotateZ(Math.PI / 2).translate(0.4, 0.217, 0),
  ...[1, -1].map((side) => new CapsuleGeometry(0.005, 0.03, 4, 8).rotateZ(Math.PI / 2).translate(-0.45, 0.166, side * 0.105)),
  ...range(4).map((n) => new BoxGeometry(0.006, 0.006, 0.085).translate(-0.33 - n * 0.018, 0.203, 0)),
  ...[1, -1].map((side) => new CylinderGeometry(0.013, 0.016, 0.05, 14).rotateZ(Math.PI / 2).translate(-0.535, 0.05, side * 0.07)),
  new CylinderGeometry(0.003, 0.003, 0.11, 8).rotateZ(0.25).translate(-0.49, 0.215, 0),
)
const HATCH = house({ back: -0.44, front: -0.29, width: 0.16, rake: 0.02, y: 0.17, height: 0.028 })
const PENNANT = sheet(8, 2, (r, c) => [-0.503 - r * 0.075, 0.262 - c * 0.04 * (1 - r * 0.4) - r * 0.008, Math.sin(r * 5) * 0.007])

const SPEEDBOAT_PART_3 = RUN.shell()
const SPEEDBOAT_PART_4 = RUN.transom()
const SPEEDBOAT_PART_5 = RUN.band(0.16, 0.3)
const SPEEDBOAT_PART_6 = RUN.deck(1, RUN_CROWN)
const SPEEDBOAT_PART_7 = RUN.seams(1, RUN_CROWN, 9)
const SPEEDBOAT_PART_8 = COCKPIT.walls()
const SPEEDBOAT_PART_9 = join(bench(-0.03), bench(-0.18))
const SPEEDBOAT_PART_10 = HATCH.walls()
const SPEEDBOAT_PART_11 = sheet(3, 24, screen)

const Speedboat = ({ color }: PartProps) => (
  <group>
    <Part shape={SPEEDBOAT_PART_3}><Enamel color={color} /></Part>
    <Part shape={SPEEDBOAT_PART_4}><Varnish dark /></Part>
    <Part shape={SPEEDBOAT_PART_5} flat><Ivory /></Part>
    <Part shape={SPEEDBOAT_PART_6}><Varnish dark /></Part>
    <Part shape={SPEEDBOAT_PART_7} flat><Ivory /></Part>
    <Part shape={SPEEDBOAT_PART_8} flat><Dark /></Part>
    <Part shape={SPEEDBOAT_PART_9}><Leather /></Part>
    <Part shape={SPEEDBOAT_PART_10}><Enamel color={color} /></Part>
    <Part shape={RUN_TRIM}><Polished /></Part>
    <Part shape={PENNANT}><Enamel color={color} /></Part>
    <Part shape={SPEEDBOAT_PART_11} flat><Clear /></Part>
  </group>
)

/* ---------- Superyacht ---------- */

const YACHT = hull({ length: 1.26, beam: 0.38, height: 0.19, sheer: 0.42, rake: 0.13, stern: 0.86 })
const DECKS = [
  house({ back: -0.42, front: 0.33, width: 0.3, rake: 0.09, y: 0.195, height: 0.085 }),
  house({ back: -0.33, front: 0.2, width: 0.25, rake: 0.09, y: 0.29, height: 0.08 }),
  house({ back: -0.22, front: 0.06, width: 0.19, rake: 0.08, y: 0.38, height: 0.065 }),
]
const YACHT_WHITE = join(
  ...DECKS.flatMap((deck, n) => (n === 2 ? [deck.walls()] : [deck.walls(), deck.roof(0.02)])),
  // The swept radar arch and its domes.
  tube([[-0.2, 0.45, 0.075], [-0.17, 0.5, 0.066], [-0.15, 0.525, 0.03], [-0.15, 0.527, -0.03], [-0.17, 0.5, -0.066], [-0.2, 0.45, -0.075]], 0.011),
  ...[0.045, -0.045].map((z) => new SphereGeometry(0.026, 20, 14).translate(-0.15, 0.552, z)),
  new CylinderGeometry(0.004, 0.009, 0.13, 10).rotateZ(0.2).translate(-0.165, 0.59, 0),
)
const YACHT_GLASS = join(
  DECKS[0]!.glass(0.3, 0.78), DECKS[1]!.glass(0.28, 0.8), DECKS[2]!.glass(0.25, 0.82), YACHT.band(0.56, 0.7, 0.24, 0.74),
)
const YACHT_TRIM = join(
  YACHT.trim(1, 0.006), YACHT.trim(0.82, 0.004, 0.002), YACHT.railing(0.66, 0.04),
  new BoxGeometry(0.012, 0.008, 0.1).translate(-0.18, 0.61, 0),
  new TorusGeometry(0.052, 0.0035, 8, 40).rotateX(Math.PI / 2).translate(0.43, 0.242, 0),
  new BoxGeometry(0.006, 0.003, 0.04).translate(0.418, 0.243, 0),
  new BoxGeometry(0.006, 0.003, 0.04).translate(0.442, 0.243, 0),
  new BoxGeometry(0.024, 0.003, 0.006).translate(0.43, 0.243, 0),
)
/** The top roof wears the player's color, so the piece is easy to spot from above. */
const YACHT_ROOF = DECKS[2]!.roof(0.012)
const HELIPAD = new CylinderGeometry(0.066, 0.066, 0.008, 40).translate(0.43, 0.238, 0)
const POOL = house({ back: -0.57, front: -0.46, width: 0.13, rake: 0, y: 0.19, height: 0.012 })
const LOUNGERS = join(
  ...[0.075, 0, -0.075].map((z) => new CapsuleGeometry(0.016, 0.045, 6, 12).scale(1, 1, 1.1).rotateZ(Math.PI / 2 + 0.12).translate(-0.29, 0.393, z)),
)

const SUPERYACHT_PART_12 = YACHT.shell()
const SUPERYACHT_PART_13 = YACHT.transom()
const SUPERYACHT_PART_14 = YACHT.band(0.14, 0.24)
const SUPERYACHT_PART_15 = YACHT.deck(0.985, 0.004)
const SUPERYACHT_PART_16 = YACHT.seams(0.985, 0.004, 11)
const SUPERYACHT_PART_17 = POOL.walls()
const SUPERYACHT_PART_18 = tube(POOL.outline(1, 0.004), 0.005, true, 80)

const Superyacht = ({ color }: PartProps) => (
  <group>
    <Part shape={SUPERYACHT_PART_12}><Enamel color={color} /></Part>
    <Part shape={SUPERYACHT_PART_13}><Enamel color={color} /></Part>
    <Part shape={SUPERYACHT_PART_14} flat><Ivory /></Part>
    <Part shape={SUPERYACHT_PART_15}><Varnish /></Part>
    <Part shape={SUPERYACHT_PART_16} flat><Varnish dark /></Part>
    <Part shape={YACHT_ROOF}><Enamel color={color} /></Part>
    <Part shape={YACHT_WHITE}><Ivory /></Part>
    <Part shape={YACHT_GLASS} flat><Tinted /></Part>
    <Part shape={YACHT_TRIM}><Polished /></Part>
    <Part shape={HELIPAD} flat><Dark /></Part>
    <Part shape={SUPERYACHT_PART_17} flat><Water /></Part>
    <Part shape={SUPERYACHT_PART_18} flat><Ivory /></Part>
    <Part shape={LOUNGERS} flat><Leather /></Part>
  </group>
)

/* ---------- Car ---------- */

type Points = readonly (readonly [number, number])[]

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

const TIRE = new LatheGeometry(
  [[0.06, -0.034], [0.085, -0.036], [0.095, -0.026], [0.097, 0], [0.095, 0.026], [0.085, 0.036], [0.06, 0.034]].map(([r, y]) => new Vector2(r, y)), 40,
)
const RIM = join(
  new TorusGeometry(0.06, 0.007, 8, 36).rotateX(Math.PI / 2).translate(0, 0.032, 0),
  new TorusGeometry(0.06, 0.007, 8, 36).rotateX(Math.PI / 2).translate(0, -0.032, 0),
  new CylinderGeometry(0.016, 0.016, 0.074, 16),
  ...range(5).map((n) => new BoxGeometry(0.118, 0.06, 0.012).rotateY((n / 5) * Math.PI)),
)
const GRILLE = join(...range(5).map((n) => new BoxGeometry(0.012, 0.045, 0.005).translate(0.462, 0.165, (n - 2) * 0.026)))

const Car = ({ color }: PartProps) => (
  <group>
    <mesh geometry={CAR_BODY} castShadow>
      <Enamel color={color} />
    </mesh>
    <mesh geometry={CAR_CABIN} castShadow>
      <Tinted />
    </mesh>
    <mesh geometry={CAR_ROOF} castShadow>
      <Enamel color={color} />
    </mesh>
    {[-0.25, 0.25].flatMap((x) =>
      [0.17, -0.17].map((z) => (
        <group key={`${x}${z}`} position={[x, 0.1, z]} rotation={[Math.PI / 2, 0, 0]}>
          <Part shape={TIRE}><Dark /></Part>
          <Part shape={RIM} flat><Polished /></Part>
        </group>
      )),
    )}
    {[0.11, -0.11].map((z) => (
      <mesh key={z} position={[0.435, 0.175, z]}>
        <sphereGeometry args={[0.03, 14, 14]} />
        <Lit />
      </mesh>
    ))}
    <Part shape={GRILLE} flat><Polished /></Part>
    <mesh position={[0.455, 0.115, 0]}>
      <boxGeometry args={[0.02, 0.025, 0.3]} />
      <Gold />
    </mesh>
  </group>
)

/* ---------- Aircraft ---------- */

/** Aircraft are held up by a slim rod. */
const InFlight = ({ height, children }: { height: number; children: ReactNode }) => (
  <group>
    <mesh position={[0, height / 2, 0]} castShadow>
      <cylinderGeometry args={[0.009, 0.016, height, 16]} />
      <Gold />
    </mesh>
    <group position={[0, height + 0.06, 0]} rotation={[0, 0, 0.12]}>
      {children}
    </group>
  </group>
)

/** A hollow engine, intake forward, centered on its own middle. */
const engine = (length: number, radius: number) => ({
  shell: new LatheGeometry(
    [[0.62, -0.5], [0.74, -0.42], [0.95, -0.1], [1, 0.2], [0.97, 0.42], [0.9, 0.5], [0.8, 0.46], [0.76, 0.3]]
      .map(([r = 0, x = 0]) => new Vector2(r * radius, x * length)), 36,
  ).rotateZ(-Math.PI / 2),
  lip: new TorusGeometry(radius * 0.88, radius * 0.09, 10, 36).rotateY(Math.PI / 2).translate(length * 0.49, 0, 0),
  fan: join(
    new CylinderGeometry(radius * 0.8, radius * 0.8, 0.004, 28).rotateZ(Math.PI / 2).translate(length * 0.33, 0, 0),
    new CylinderGeometry(radius * 0.6, radius * 0.6, 0.004, 28).rotateZ(Math.PI / 2).translate(-length * 0.47, 0, 0),
  ),
  cone: join(
    new SphereGeometry(radius * 0.26, 16, 12).scale(1.5, 1, 1).translate(length * 0.35, 0, 0),
    new CylinderGeometry(0.001, radius * 0.36, length * 0.28, 20).rotateZ(Math.PI / 2).translate(-length * 0.56, 0, 0),
  ),
})

const JET = body({ tail: -0.44, nose: 0.52, radius: 0.078, noseLength: 0.44, tailLength: 0.3, end: 0.05, droop: 0.018, rise: 0.006 })
const JET_WINGS = [
  { lead: 0.17, chord: 0.36, y: -0.018, z: 0.03 },
  { lead: 0.05, chord: 0.27, y: -0.014, z: 0.14 },
  { lead: -0.13, chord: 0.12, y: 0, z: 0.4 },
]
const JET_TIPS = [
  { lead: -0.13, chord: 0.12, y: 0, z: 0.4 },
  { lead: -0.155, chord: 0.095, y: 0.002, z: 0.43 },
]
const JET_TAILS = pair([
  { lead: -0.27, chord: 0.16, y: 0.012, z: 0.04 },
  { lead: -0.38, chord: 0.075, y: 0.016, z: 0.2 },
], 0.09)
const JET_FINS = pair([
  { lead: -0.19, chord: 0.2, y: 0.045, z: 0.045, lean: 1.2 },
  { lead: -0.35, chord: 0.09, y: 0.225, z: 0.105, lean: 1.2 },
], 0.08)
const INTAKE = engine(0.34, 0.042)
const JET_CANOPY = new SphereGeometry(1, 36, 20).scale(0.15, 0.05, 0.047).rotateZ(-0.09).translate(0.2, 0.062, 0)
const JET_TRIM = join(
  // The canopy's frame, the nose probe and the exhaust.
  tube(range(17).map((n) => {
    const angle = ((n / 16) - 0.5) * Math.PI
    return [0.235, 0.0605 + Math.cos(angle) * 0.0495, Math.sin(angle) * 0.0465] as const
  }), 0.0032),
  new CylinderGeometry(0.0015, 0.004, 0.09, 8).rotateZ(-Math.PI / 2).translate(0.555, -0.018, 0),
  new LatheGeometry([[0.052, 0.03], [0.054, 0], [0.043, -0.045], [0.036, -0.043], [0.034, 0]].map(([r, x]) => new Vector2(r, x)), 32)
    .rotateZ(-Math.PI / 2).translate(-0.44, 0.006, 0),
)
const EXHAUST = new CylinderGeometry(0.036, 0.036, 0.004, 24).rotateZ(Math.PI / 2).translate(-0.455, 0.006, 0)

const JET_PART_19 = JET.skin()
const JET_PART_20 = join(...[1, -1].map((side) => JET.patch(-0.38, 0.42, side * 1.42, side * 1.66)))
const JET_PART_21 = pair(JET_WINGS, 0.085)
const JET_PART_22 = join(pair(JET_TIPS, 0.085), JET_FINS)

const Jet = ({ color }: PartProps) => (
  <InFlight height={0.24}>
    <Part shape={JET_PART_19}><Enamel color={color} /></Part>
    <Part shape={JET_PART_20} flat><Ivory /></Part>
    <Part shape={JET_PART_21}><Ivory /></Part>
    <Part shape={JET_PART_22}><Enamel color={color} /></Part>
    <Part shape={JET_TAILS}><Ivory /></Part>
    {[1, -1].map((side) => (
      <group key={side} position={[-0.06, 0.006, side * 0.078]}>
        <Part shape={INTAKE.shell}><Enamel color={color} /></Part>
        <Part shape={INTAKE.lip} flat><Polished /></Part>
        <Part shape={INTAKE.fan} flat><Dark /></Part>
      </group>
    ))}
    <Part shape={JET_CANOPY}><Tinted /></Part>
    <Part shape={JET_TRIM} flat><Polished /></Part>
    <Part shape={EXHAUST} flat><Lit /></Part>
  </InFlight>
)

const LINER = body({ tail: -0.66, nose: 0.62, radius: 0.092, noseLength: 0.3, tailLength: 0.46, end: 0.012, droop: 0.022, rise: 0.05 })
const LINER_WING = [
  { lead: 0.17, chord: 0.33, y: -0.055, z: 0.03 },
  { lead: 0.07, chord: 0.23, y: -0.045, z: 0.16 },
  { lead: -0.17, chord: 0.1, y: -0.005, z: 0.52 },
]
const WINGLET = [
  { lead: -0.17, chord: 0.1, y: -0.005, z: 0.52 },
  { lead: -0.2, chord: 0.085, y: 0.012, z: 0.552, lean: 0.8 },
  { lead: -0.265, chord: 0.045, y: 0.1, z: 0.575, lean: 1.4 },
]
const FIN = foil([
  { lead: -0.36, chord: 0.24, y: 0.085, z: 0, lean: Math.PI / 2 },
  { lead: -0.55, chord: 0.14, y: 0.315, z: 0, lean: Math.PI / 2 },
], 0.08)
const TAILPLANE = pair([
  { lead: -0.545, chord: 0.14, y: 0.318, z: 0 },
  { lead: -0.65, chord: 0.06, y: 0.326, z: 0.21 },
], 0.09)
const TURBINE = engine(0.23, 0.05)
const PYLONS = pair([
  { lead: -0.24, chord: 0.15, y: 0.055, z: 0.05 },
  { lead: -0.24, chord: 0.15, y: 0.062, z: 0.12 },
], 0.1)
const LINER_GLASS = join(
  // Windscreen, side cockpit windows, then the cabin.
  ...[1, -1].flatMap((side) => [
    LINER.patch(0.475, 0.535, side * 0.04, side * 0.62),
    LINER.patch(0.445, 0.515, side * 0.7, side * 1.2),
    ...range(8).map((n) => {
      const [x, y, z] = LINER.at(0.34 - n * 0.075, side * 1.2)
      return new SphereGeometry(1, 16, 12).scale(0.017, 0.013, 0.004).rotateX(side * -0.37).translate(x, y, z)
    }),
  ]),
)
const LINER_LINES = join(...[1, -1].map((side) => LINER.line(-0.6, 0.6, side * 1.62, 0.0035)))

const PRIVATEJET_PART_23 = LINER.skin()
const PRIVATEJET_PART_24 = LINER.patch(-0.655, 0.617, 1.62, Math.PI * 2 - 1.62)
const PRIVATEJET_PART_25 = join(pair(LINER_WING, 0.1), PYLONS)
const PRIVATEJET_PART_26 = join(pair(WINGLET, 0.1), FIN)
const PRIVATEJET_PART_27 = join(TURBINE.lip, TURBINE.cone)

const PrivateJet = ({ color }: PartProps) => (
  <InFlight height={0.3}>
    <Part shape={PRIVATEJET_PART_23}><Ivory /></Part>
    <Part shape={PRIVATEJET_PART_24}><Enamel color={color} /></Part>
    <Part shape={LINER_LINES} flat><Polished /></Part>
    <Part shape={LINER_GLASS} flat><Tinted /></Part>
    <Part shape={PRIVATEJET_PART_25}><Ivory /></Part>
    <Part shape={PRIVATEJET_PART_26}><Enamel color={color} /></Part>
    <Part shape={TAILPLANE}><Ivory /></Part>
    {[1, -1].map((side) => (
      <group key={side} position={[-0.31, 0.062, side * 0.155]}>
        <Part shape={TURBINE.shell}><Enamel color={color} /></Part>
        <Part shape={PRIVATEJET_PART_27} flat><Polished /></Part>
        <Part shape={TURBINE.fan} flat><Dark /></Part>
      </group>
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
