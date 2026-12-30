import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import { CapsuleGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, TorusGeometry, Vector2 } from 'three'
import type { Group } from 'three'
import { Dark, Enamel, Gold, Ivory } from '../materials.tsx'
import { prefersStill } from '../motion.ts'
import { body, foil, join, pair, range, tube } from '../shapes.ts'
import type { Point } from '../shapes.ts'
import { both, box, Clear, Flag, Matte, Part, Polished, Tinted, Water } from './parts.tsx'
import type { PartProps } from './parts.tsx'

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

export const PrivateJet = ({ color }: PartProps) => (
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
    {[0.014, -0.014].map((z) => <Flag key={z} at={[-0.53, 0.25, z]} size={0.06} pole={false} />)}
  </InFlight>
)

/* ---------- Propeller planes ---------- */

const BLADES = join(
  ...range(3).map((n) => new SphereGeometry(1, 14, 10).scale(0.008, 0.5, 0.075).translate(0, 0.5, 0).rotateX((n / 3) * Math.PI * 2)),
)
const SPINNER = new SphereGeometry(1, 18, 12).scale(0.26, 0.17, 0.17).translate(0.03, 0, 0)
const BLUR = new CylinderGeometry(1, 1, 0.004, 40).rotateZ(Math.PI / 2)

function Propeller({ at, radius }: { at: Point; radius: number }) {
  const ref = useRef<Group>(null)
  useFrame((_, delta) => {
    if (ref.current && !prefersStill()) ref.current.rotation.x += delta * 9
  })
  return (
    <group position={[...at]} scale={radius}>
      <group ref={ref}>
        <Part shape={BLADES} flat><Dark /></Part>
      </group>
      <Part shape={SPINNER}><Polished /></Part>
      <mesh geometry={BLUR}>
        <meshBasicMaterial color="#ffffff" transparent opacity={0.09} depthWrite={false} side={2} />
      </mesh>
    </group>
  )
}

/* ---------- Mail plane of the Sahara line ---------- */

const MAIL = body({ tail: -0.46, nose: 0.3, radius: 0.078, noseLength: 0.09, tailLength: 0.44, end: 0.014, droop: 0, rise: 0.03 })
const MAIL_SKIN = MAIL.skin()
const MAIL_COWL = join(
  new LatheGeometry([[0.05, 0.31], [0.074, 0.305], [0.084, 0.285], [0.085, 0.2], [0.08, 0.19]].map(([r, x]) => new Vector2(r, x)), 40).rotateZ(-Math.PI / 2),
  both((side) => tube([[0.23, -0.05, side * 0.07], [0.12, -0.075, side * 0.07], [0.02, -0.08, side * 0.065]], 0.009, false, 20)),
)
const MAIL_ENGINE = join(
  new CylinderGeometry(0.05, 0.05, 0.02, 24).rotateZ(Math.PI / 2).translate(0.295, 0, 0),
  ...range(7).map((n) => new CapsuleGeometry(0.011, 0.03, 6, 10).translate(0, 0.045, 0).rotateX((n / 7) * Math.PI * 2).translate(0.302, 0, 0)),
)
const UPPER = [
  { lead: 0.2, chord: 0.2, y: 0.165, z: 0 }, { lead: 0.195, chord: 0.2, y: 0.172, z: 0.36 }, { lead: 0.16, chord: 0.12, y: 0.174, z: 0.47 },
]
const LOWER = [
  { lead: 0.15, chord: 0.17, y: -0.05, z: 0.04 }, { lead: 0.145, chord: 0.17, y: -0.035, z: 0.33 }, { lead: 0.115, chord: 0.1, y: -0.032, z: 0.42 },
]
const MAIL_WINGS = pair(UPPER, 0.1)
const MAIL_LOWER = pair(LOWER, 0.1)
const MAIL_TAIL = join(
  foil([
    { lead: -0.31, chord: 0.15, y: 0.03, z: 0, lean: Math.PI / 2 }, { lead: -0.38, chord: 0.11, y: 0.175, z: 0, lean: Math.PI / 2 },
  ], 0.08),
  pair([{ lead: -0.32, chord: 0.13, y: 0.03, z: 0.01 }, { lead: -0.355, chord: 0.09, y: 0.032, z: 0.2 }], 0.09),
)
const MAIL_RIGGING = join(
  both((side) => join(
    ...[0.13, 0.03].map((x) => tube([[x, -0.035, side * 0.3], [x + 0.03, 0.17, side * 0.31]], 0.006, false, 2)),
    ...[0.15, 0.05].map((x) => tube([[x, 0.06, side * 0.04], [x, 0.165, side * 0.07]], 0.005, false, 2)),
    tube([[0.08, -0.03, side * 0.07], [0.1, 0.165, side * 0.3]], 0.002, false, 2),
    tube([[0.1, 0.16, side * 0.08], [0.08, -0.03, side * 0.29]], 0.002, false, 2),
    // Undercarriage.
    tube([[0.16, -0.06, side * 0.04], [0.14, -0.16, side * 0.105]], 0.006, false, 2),
    tube([[0.05, -0.06, side * 0.04], [0.14, -0.16, side * 0.105]], 0.006, false, 2),
  )),
  tube([[0.14, -0.16, 0.12], [0.14, -0.16, -0.12]], 0.005, false, 2),
)
const MAIL_WHEELS = both((side) => new TorusGeometry(0.032, 0.014, 10, 28).translate(0.14, -0.16, side * 0.12))
const MAIL_HUBS = both((side) => new CylinderGeometry(0.026, 0.026, 0.012, 20).rotateX(Math.PI / 2).translate(0.14, -0.16, side * 0.12))
const COCKPIT = join(
  new SphereGeometry(1, 24, 14).scale(0.06, 0.016, 0.042).translate(-0.06, 0.07, 0),
)
const PILOT = join(new SphereGeometry(0.027, 18, 14).translate(-0.065, 0.107, 0), new CapsuleGeometry(0.026, 0.02, 6, 12).translate(-0.07, 0.07, 0))
const SCARF = join(
  new TorusGeometry(0.02, 0.009, 8, 18).rotateX(Math.PI / 2).translate(-0.067, 0.084, 0),
  tube([[-0.085, 0.086, 0], [-0.12, 0.096, 0.01], [-0.155, 0.09, -0.004], [-0.19, 0.098, 0.008]], 0.007, false, 20),
)
/** An envelope on each upper wing, so the piece reads from above. */
const LETTERS = both((side) => box(0.1, 0.004, 0.15, 0.1, 0.183, side * 0.23))
const FLAPS = both((side) => join(
  ...[1, -1].map((half) => tube([[0.146, 0.187, side * 0.23 + half * 0.07], [0.095, 0.187, side * 0.23]], 0.0032, false, 2)),
  box(0.004, 0.005, 0.15, 0.05, 0.1845, side * 0.23), box(0.004, 0.005, 0.15, 0.15, 0.1845, side * 0.23),
))
const SEALS = both((side) => new CylinderGeometry(0.0125, 0.0125, 0.006, 18).translate(0.092, 0.188, side * 0.23))

export const MailPlane = ({ color }: PartProps) => (
  <InFlight height={0.24}>
    <Part shape={MAIL_SKIN}><Enamel color={color} /></Part>
    <Part shape={MAIL_COWL}><Polished /></Part>
    <Part shape={MAIL_ENGINE} flat><Dark /></Part>
    <Part shape={MAIL_WINGS}><Enamel color={color} /></Part>
    <Part shape={MAIL_LOWER}><Ivory /></Part>
    <Part shape={MAIL_TAIL}><Ivory /></Part>
    <Part shape={MAIL_RIGGING} flat><Polished /></Part>
    <Part shape={MAIL_WHEELS}><Dark /></Part>
    <Part shape={MAIL_HUBS} flat><Ivory /></Part>
    <Part shape={COCKPIT} flat><Dark /></Part>
    <Part shape={PILOT}><Matte color="#6b4226" /></Part>
    <Part shape={SCARF} flat><Matte color="#b3352c" /></Part>
    <Part shape={LETTERS} flat><Ivory /></Part>
    <Part shape={FLAPS} flat><Dark /></Part>
    <Part shape={SEALS} flat><Matte color="#b3352c" /></Part>
    <Propeller at={[0.335, 0, 0]} radius={0.17} />
  </InFlight>
)

/* ---------- Water bomber, for the summer fires ---------- */

const BOMBER = body({ tail: -0.52, nose: 0.5, radius: 0.09, noseLength: 0.24, tailLength: 0.46, end: 0.016, droop: 0.012, rise: 0.075 })
const BOMBER_SKIN = BOMBER.skin()
const BOMBER_BELLY = BOMBER.patch(-0.3, 0.485, 1.95, Math.PI * 2 - 1.95)
const BOMBER_BAND = BOMBER.patch(-0.3, -0.19, 0, Math.PI * 2, 0, 0.003)
/** The boat-shaped keel it lands on. */
const BOMBER_KEEL = new SphereGeometry(1, 36, 20).scale(0.3, 0.05, 0.062).translate(0.14, -0.07, 0)
const BOMBER_WING = pair([
  { lead: 0.17, chord: 0.21, y: 0.095, z: 0 }, { lead: 0.165, chord: 0.2, y: 0.1, z: 0.3 }, { lead: 0.14, chord: 0.14, y: 0.108, z: 0.5 },
], 0.12)
const BOMBER_TIPS = pair([{ lead: 0.14, chord: 0.14, y: 0.108, z: 0.5 }, { lead: 0.12, chord: 0.1, y: 0.11, z: 0.56 }], 0.12)
const BOMBER_FIN = foil([
  { lead: -0.3, chord: 0.22, y: 0.09, z: 0, lean: Math.PI / 2 }, { lead: -0.41, chord: 0.13, y: 0.3, z: 0, lean: Math.PI / 2 },
], 0.09)
const BOMBER_TAILPLANE = pair([{ lead: -0.38, chord: 0.14, y: 0.215, z: 0 }, { lead: -0.42, chord: 0.09, y: 0.22, z: 0.24 }], 0.09)
const NACELLES = both((side) => new CapsuleGeometry(0.037, 0.2, 10, 24).rotateZ(Math.PI / 2).translate(0.13, 0.11, side * 0.2))
const FLOATS = both((side) => join(
  new CapsuleGeometry(0.02, 0.11, 8, 18).rotateZ(Math.PI / 2).translate(0.07, 0.005, side * 0.45),
  tube([[0.09, 0.02, side * 0.45], [0.08, 0.1, side * 0.45]], 0.005, false, 2),
  tube([[0.04, 0.02, side * 0.45], [0.05, 0.1, side * 0.42]], 0.005, false, 2),
))
const BOMBER_GLASS = both((side) => join(
  BOMBER.patch(0.3, 0.375, side * 0.05, side * 0.6), BOMBER.patch(0.26, 0.365, side * 0.7, side * 1.15),
  ...range(3).map((n) => {
    const [x, y, z] = BOMBER.at(0.02 - n * 0.075, side * 1.3)
    return new SphereGeometry(1, 14, 10).scale(0.017, 0.017, 0.005).translate(x, y, z)
  }),
))
/** The load coming down behind the keel. */
const drops = (pick: number) => join(...range(44).filter((n) => n % 2 === pick).map((n) => {
  const fall = n / 43
  const spread = 0.03 + fall * 0.075
  return new SphereGeometry(0.026 - fall * 0.012, 10, 8).scale(1.3, 1, 1)
    .translate(-0.03 - fall * 0.26 + Math.sin(n * 5.1) * 0.025, -0.1 - fall ** 1.5 * 0.17, Math.sin(n * 2.4) * spread)
}))
const [SPLASH, SPRAY] = [drops(0), drops(1)]

export const WaterBomber = ({ color }: PartProps) => (
  <InFlight height={0.32}>
    <Part shape={BOMBER_SKIN}><Enamel color={color} /></Part>
    <Part shape={BOMBER_BELLY} flat><Ivory /></Part>
    <Part shape={BOMBER_BAND} flat><Matte color="#c8352b" /></Part>
    <Part shape={BOMBER_KEEL}><Ivory /></Part>
    <Part shape={BOMBER_WING}><Enamel color={color} /></Part>
    <Part shape={BOMBER_TIPS}><Matte color="#c8352b" /></Part>
    <Part shape={BOMBER_FIN}><Enamel color={color} /></Part>
    <Part shape={BOMBER_TAILPLANE}><Ivory /></Part>
    <Part shape={NACELLES}><Ivory /></Part>
    <Part shape={FLOATS}><Ivory /></Part>
    <Part shape={BOMBER_GLASS} flat><Tinted /></Part>
    <Part shape={SPLASH} flat><Water /></Part>
    <Part shape={SPRAY} flat><Clear /></Part>
    {[0.2, -0.2].map((z) => <Propeller key={z} at={[0.275, 0.11, z]} radius={0.115} />)}
    {[0.014, -0.014].map((z) => <Flag key={z} at={[-0.4, 0.2, z]} size={0.055} pole={false} />)}
  </InFlight>
)
