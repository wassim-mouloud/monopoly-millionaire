import { CapsuleGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, TorusGeometry, Vector2 } from 'three'
import { Dark, Enamel, Ivory, Lit } from '../materials.tsx'
import { join, range, sheet, tube } from '../shapes.ts'
import type { Point } from '../shapes.ts'
import {
  ball, both, box, Clear, curved, Flag, handlebar, Leather, letters, Matte, Part, Polished, RugRoll, spoked, Varnish,
} from './parts.tsx'
import type { PartProps } from './parts.tsx'

type Wheel = ReturnType<typeof spoked>
const Wheels = ({ wheel, front, back, y }: { wheel: Wheel; front: number; back: number; y: number }) =>
  [front, back].map((x) => (
    <group key={x} position={[x, y, 0]}>
      <Part shape={wheel.tire}><Dark /></Part>
      <Part shape={wheel.metal} flat><Polished /></Part>
    </group>
  ))

/** A curved guard hugging the top of a wheel. */
const guard = (x: number, y: number, radius: number, half: number, from: number, to: number) =>
  sheet(24, 8, (r, c) => {
    const angle = from + (to - from) * r
    const across = c * 2 - 1
    const reach = radius - across * across * 0.014
    return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, across * half]
  }, [x, y, 0])

/* ---------- Moped on the morning bread round ---------- */

const MOPED_WHEEL = spoked(0.095, 0.018)
const MOPED_BARS = handlebar(0.19, 0.415, 0.14)
const MOPED_PAINT = join(
  tube([[0.215, 0.36, 0], [0.16, 0.25, 0], [0.08, 0.175, 0], [-0.05, 0.165, 0], [-0.13, 0.22, 0], [-0.16, 0.29, 0]], 0.028, false, 60),
  new SphereGeometry(1, 28, 18).scale(0.12, 0.062, 0.05).translate(-0.03, 0.205, 0),
  guard(0.3, 0.113, 0.128, 0.034, 0.35, 2.7), guard(-0.27, 0.113, 0.13, 0.036, 0.3, 3),
  // Shields that keep the rider's legs dry.
  both((side) => sheet(12, 6, (r, c) => [0.225 - r * 0.1 - c * 0.012, 0.35 - r * 0.2, side * (0.025 + c * 0.06)], [-1, 0.2, 0])),
)
const MOPED_METAL = join(
  both((side) => tube([[0.3, 0.113, side * 0.032], [0.265, 0.24, side * 0.034], [0.205, 0.39, side * 0.02]], 0.009, false, 20)),
  both((side) => tube([[-0.27, 0.113, side * 0.034], [-0.1, 0.15, side * 0.03], [0, 0.14, side * 0.02]], 0.008, false, 20)),
  tube([[0.02, 0.12, 0.04], [-0.06, 0.075, 0.05], [-0.2, 0.08, 0.055], [-0.37, 0.1, 0.055]], 0.013, false, 40),
  both((side) => tube([[-0.16, 0.27, side * 0.05], [-0.4, 0.275, side * 0.05]], 0.006, false, 8)),
  both((side) => tube([[-0.27, 0.13, side * 0.045], [-0.33, 0.27, side * 0.05]], 0.005, false, 8)),
  MOPED_BARS.bar, MOPED_BARS.mirrors,
)
const MOPED_DARK = join(
  MOPED_BARS.grips,
  new CylinderGeometry(0.045, 0.045, 0.075, 24).rotateX(Math.PI / 2).translate(0.01, 0.128, 0),
  ...range(4).map((n) => new CylinderGeometry(0.03, 0.03, 0.006, 18).rotateZ(-1.2).translate(0.06 + n * 0.012, 0.135 + n * 0.005, 0)),
  box(0.03, 0.012, 0.16, 0.0, 0.082, 0),
)
const MOPED_SEAT = join(
  new SphereGeometry(1, 24, 16).scale(0.085, 0.028, 0.055).translate(-0.135, 0.315, 0),
  new SphereGeometry(1, 20, 14).scale(0.06, 0.022, 0.028).translate(-0.07, 0.314, 0),
)
/** The bread crate, slatted on every side. */
const CRATE = join(
  box(0.23, 0.01, 0.25, -0.33, 0.288, 0),
  ...[0.305, 0.34, 0.375].flatMap((y) => [
    both((side) => box(0.24, 0.024, 0.01, -0.33, y, side * 0.125)),
    ...[-0.45, -0.21].map((x) => box(0.01, 0.024, 0.26, x, y, 0)),
  ]),
  ...[-0.445, -0.215].map((x) => both((side) => box(0.018, 0.105, 0.018, x, 0.338, side * 0.12))),
)
const LOAVES = range(9).map((n): { at: Point; lean: Point } => ({
  at: [-0.39 + (n % 3) * 0.06, 0.385 + ((n * 7) % 5) * 0.007, -0.078 + Math.floor(n / 3) * 0.078],
  lean: [Math.sin(n * 2.1) * 0.2, 0, -0.16 + Math.cos(n * 1.7) * 0.2],
}))
const BREAD = join(...LOAVES.map(({ at, lean }) =>
  new CapsuleGeometry(0.024, 0.15, 8, 16).rotateX(lean[0]).rotateZ(lean[2]).translate(...at)))
const CRUST = join(...LOAVES.flatMap(({ at, lean }) => [0.035, 0.06, 0.085].map((y) =>
  new TorusGeometry(0.0235, 0.003, 6, 16).rotateX(Math.PI / 2 + 0.6).translate(0, y, 0).rotateX(lean[0]).rotateZ(lean[2]).translate(...at))))
const MOPED_LAMP = ball(0.03, 0.245, 0.375, 0)

export const Moped = ({ color }: PartProps) => (
  <group>
    <Wheels wheel={MOPED_WHEEL} front={0.3} back={-0.27} y={0.113} />
    <Part shape={MOPED_PAINT}><Enamel color={color} /></Part>
    <Part shape={CRATE}><Enamel color={color} /></Part>
    <Part shape={MOPED_METAL}><Polished /></Part>
    <Part shape={MOPED_DARK}><Dark /></Part>
    <Part shape={MOPED_SEAT}><Varnish dark /></Part>
    <Part shape={BREAD}><Matte color="#d79a4e" /></Part>
    <Part shape={CRUST} flat><Matte color="#f0cf94" /></Part>
    <Part shape={MOPED_LAMP} flat><Lit /></Part>
  </group>
)

/* ---------- Scooter back from the market ---------- */

const SCOOTER_WHEEL = spoked(0.074, 0.028)
const SCOOTER_BARS = handlebar(0.235, 0.475, 0.15)
const shield = (r: number, c: number): Point => {
  const across = c * 2 - 1
  const half = 0.075 + 0.055 * Math.sin(Math.min(1, r * 1.25) * Math.PI * 0.5)
  return [0.27 - 0.03 * r - 0.055 * across * across + 0.03 * (1 - r) ** 2, 0.13 + r * 0.31, across * half]
}
const SCOOTER_PAINT = join(
  sheet(20, 16, shield, [-1, 0.3, 0]),
  new SphereGeometry(1, 36, 24).scale(0.23, 0.115, 0.108).translate(-0.24, 0.215, 0),
  new SphereGeometry(1, 28, 18).scale(0.13, 0.09, 0.09).translate(-0.14, 0.215, 0),
  new CapsuleGeometry(0.014, 0.3, 6, 14).scale(1, 1, 5.6).rotateZ(Math.PI / 2).translate(0.09, 0.128, 0),
  guard(0.34, 0.102, 0.115, 0.052, -0.05, 2.9),
  new SphereGeometry(1, 24, 16).scale(0.055, 0.045, 0.065).translate(0.235, 0.47, 0),
)
const SCOOTER_TRIM = join(
  tube([...range(13).map((n) => shield(n / 12, 0)), ...range(9).map((n) => shield(1, (n + 1) / 10)), ...range(13).map((n) => shield(1 - n / 12, 1))], 0.006, false, 100),
  both((side) => tube([[-0.44, 0.2, side * 0.05], [-0.33, 0.19, side * 0.1], [-0.2, 0.175, side * 0.108], [-0.06, 0.17, side * 0.075]], 0.005, false, 40)),
  both((side) => tube([[0.34, 0.102, side * 0.046], [0.3, 0.2, side * 0.046]], 0.009, false, 6)),
  tube([[-0.4, 0.29, 0.06], [-0.55, 0.285, 0.06], [-0.55, 0.285, -0.06], [-0.4, 0.29, -0.06]], 0.006, false, 40),
  tube([[-0.2, 0.09, 0.09], [-0.32, 0.08, 0.1], [-0.47, 0.095, 0.1]], 0.018, false, 20),
  SCOOTER_BARS.bar, SCOOTER_BARS.mirrors,
)
const SCOOTER_DARK = join(SCOOTER_BARS.grips, ...range(4).map((n) => box(0.2, 0.004, 0.012, 0.09, 0.144, (n - 1.5) * 0.034)))
const SCOOTER_SEAT = join(
  new CapsuleGeometry(0.03, 0.2, 8, 20).scale(1, 1, 2.3).rotateZ(Math.PI / 2).translate(-0.22, 0.332, 0),
)
/** A woven throw over the seat: stripes along x, hanging down both sides. */
const throwOver = (from: number, to: number) =>
  sheet(3, 24, (r, c) => {
    const angle = (c - 0.5) * Math.PI
    return [from + (to - from) * r, 0.329 + Math.cos(angle) * 0.037 - Math.abs(c - 0.5) ** 4 * 0.6, Math.sin(angle) * 0.077 + Math.sign(c - 0.5) * Math.abs(c - 0.5) ** 4 * 0.25]
  }, [(from + to) / 2, 0.2, 0])
const WEAVE = [
  { color: '#a8322d', shape: join(throwOver(-0.33, -0.29), throwOver(-0.25, -0.19), throwOver(-0.15, -0.11)) },
  { color: '#efe3c6', shape: join(throwOver(-0.29, -0.278), throwOver(-0.262, -0.25), throwOver(-0.19, -0.178), throwOver(-0.162, -0.15)) },
  { color: '#22252e', shape: join(throwOver(-0.278, -0.262), throwOver(-0.178, -0.162)) },
]
/** A straw market basket full of oranges. */
const BASKET = join(
  new LatheGeometry([[0.001, 0], [0.062, 0], [0.076, 0.04], [0.088, 0.09]].map(([r, y]) => new Vector2(r, y)), 32).translate(-0.49, 0.292, 0),
  ...range(5).map((n) => new TorusGeometry(0.066 + n * 0.0056, 0.006, 6, 32).rotateX(Math.PI / 2).translate(-0.49, 0.302 + n * 0.02, 0)),
  both((side) => new TorusGeometry(0.045, 0.006, 8, 24, Math.PI).translate(-0.49, 0.38, side * 0.08)),
)
const ORANGES = join(
  ball(0.03, -0.49, 0.402, 0), ...range(6).map((n) => ball(0.028, -0.49 + Math.cos(n * 1.047) * 0.054, 0.383, Math.sin(n * 1.047) * 0.054)),
)
const SCOOTER_LAMP = new SphereGeometry(1, 18, 12).scale(0.018, 0.03, 0.036).translate(0.283, 0.472, 0)

export const Scooter = ({ color }: PartProps) => (
  <group>
    <Wheels wheel={SCOOTER_WHEEL} front={0.34} back={-0.29} y={0.102} />
    <Part shape={SCOOTER_PAINT}><Enamel color={color} /></Part>
    <Part shape={SCOOTER_TRIM}><Polished /></Part>
    <Part shape={SCOOTER_DARK} flat><Dark /></Part>
    <Part shape={SCOOTER_SEAT}><Varnish dark /></Part>
    {WEAVE.map(({ color: dye, shape }) => <Part key={dye} shape={shape} flat><Matte color={dye} /></Part>)}
    <Part shape={BASKET}><Matte color="#d3b272" /></Part>
    <Part shape={ORANGES}><Matte color="#ee8a25" /></Part>
    <Part shape={SCOOTER_LAMP} flat><Lit /></Part>
  </group>
)

/* ---------- Desert rally bike ---------- */

const RALLY_WHEEL = spoked(0.128, 0.026)
const KNOBS = join(...[0.37, -0.34].flatMap((x) => range(22).map((n) =>
  box(0.012, 0.012, 0.036, 0, 0.154, 0).rotateZ((n / 22) * Math.PI * 2).translate(x, 0.158, 0))))
const RALLY_BARS = handlebar(0.2, 0.555, 0.17)
const RALLY_TANK = curved([[-0.05, 0.37], [0.13, 0.34], [0.22, 0.4], [0.19, 0.47], [0.08, 0.5], [-0.04, 0.44]], 0.1, 0.034)
const RALLY_NOSE = curved([[0.23, 0.42], [0.33, 0.43], [0.36, 0.47], [0.29, 0.53], [0.22, 0.54]], 0.09, 0.026)
const RALLY_TAIL = curved([[-0.4, 0.43], [-0.2, 0.39], [-0.08, 0.39], [-0.1, 0.42], [-0.38, 0.455]], 0.07, 0.02)
const RALLY_GUARD = guard(0.4, 0.2, 0.17, 0.04, 0.35, 2.1)
const RALLY_SEAT = new CapsuleGeometry(0.024, 0.2, 8, 18).scale(1, 1, 2.1).rotateZ(Math.PI / 2 + 0.06).translate(-0.15, 0.462, 0)
const RALLY_METAL = join(
  both((side) => tube([[0.37, 0.158, side * 0.044], [0.3, 0.34, side * 0.044], [0.215, 0.55, side * 0.036]], 0.012, false, 20)),
  both((side) => tube([[-0.34, 0.158, side * 0.044], [-0.16, 0.21, side * 0.04], [-0.04, 0.22, side * 0.03]], 0.012, false, 16)),
  tube([[0.21, 0.4, 0], [0.16, 0.25, 0], [0.06, 0.14, 0], [-0.08, 0.15, 0], [-0.12, 0.38, 0]], 0.013, false, 50),
  // Exhaust sweeping up under the tail.
  tube([[0.12, 0.27, 0.05], [0.15, 0.18, 0.06], [0.04, 0.14, 0.07], [-0.1, 0.22, 0.08], [-0.2, 0.33, 0.085]], 0.012, false, 50),
  new CapsuleGeometry(0.024, 0.13, 8, 18).rotateZ(Math.PI / 2 - 0.42).translate(-0.27, 0.36, 0.088),
  box(0.15, 0.008, 0.08, 0.02, 0.115, 0),
  ...range(5).map((n) => box(0.075, 0.007, 0.08, 0.055 + n * 0.004, 0.265 + n * 0.017, 0)),
  RALLY_BARS.bar,
)
const RALLY_DARK = join(
  RALLY_BARS.grips, KNOBS,
  new CylinderGeometry(0.066, 0.066, 0.1, 28).rotateX(Math.PI / 2).translate(-0.01, 0.2, 0),
  new CylinderGeometry(0.046, 0.046, 0.09, 24).rotateX(Math.PI / 2).translate(0.07, 0.19, 0),
  box(0.055, 0.09, 0.06, 0.063, 0.3, 0),
)
/** Hard cases, one on each side of the back wheel. */
const CASES = both((side) => box(0.19, 0.13, 0.065, -0.36, 0.3, side * 0.118))
const CASE_LIDS = both((side) => join(
  box(0.2, 0.016, 0.074, -0.36, 0.37, side * 0.118), ...[-0.3, -0.42].map((x) => box(0.012, 0.04, 0.004, x, 0.35, side * 0.153)),
))
const PLATES = both((side) => box(0.115, 0.075, 0.004, -0.36, 0.3, side * 0.152))
const NUMBERS = join(
  letters('213', 0.044).translate(-0.36, 0.3, 0.156), letters('213', 0.044).rotateY(Math.PI).translate(-0.36, 0.3, -0.156),
)
const RALLY_SCREEN = sheet(10, 14, (r, c) => {
  const across = c * 2 - 1
  return [0.32 - r * 0.07 - across * across * 0.045, 0.53 + r * 0.15, across * (0.062 - r * 0.012)]
}, [-1, 0.6, 0])
const RALLY_LAMPS = both((side) => new SphereGeometry(1, 16, 12).scale(0.014, 0.024, 0.024).translate(0.374, 0.475, side * 0.029))

export const RallyBike = ({ color }: PartProps) => (
  <group>
    <Wheels wheel={RALLY_WHEEL} front={0.37} back={-0.34} y={0.158} />
    <Part shape={RALLY_TANK}><Enamel color={color} /></Part>
    <Part shape={RALLY_NOSE}><Enamel color={color} /></Part>
    <Part shape={RALLY_TAIL}><Enamel color={color} /></Part>
    <Part shape={RALLY_GUARD}><Enamel color={color} /></Part>
    <Part shape={CASES}><Enamel color={color} /></Part>
    <Part shape={CASE_LIDS} flat><Polished /></Part>
    <Part shape={PLATES} flat><Ivory /></Part>
    <Part shape={NUMBERS} flat><Dark /></Part>
    <Part shape={RALLY_SEAT}><Leather /></Part>
    <Part shape={RALLY_METAL}><Polished /></Part>
    <Part shape={RALLY_DARK}><Dark /></Part>
    <Part shape={RALLY_LAMPS} flat><Lit /></Part>
    <Part shape={RALLY_SCREEN} flat><Clear /></Part>
    <RugRoll at={[-0.34, 0.515, 0]} size={0.062} />
    <Flag at={[-0.44, 0.44, 0]} size={0.16} />
  </group>
)
