import { CapsuleGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import { Dark, Enamel, Ivory, Lit } from '../materials.tsx'
import { join, range, tube } from '../shapes.ts'
import type { Point } from '../shapes.ts'
import {
  ball, both, box, CarWheel, CarWheels, curved, Flag, letters, Matte, Part, Polished, RugRoll, Tinted, Varnish,
} from './parts.tsx'
import type { PartProps } from './parts.tsx'

const lamp = (x: number, y: number, z: number, radius: number) =>
  both((side) => new SphereGeometry(radius, 16, 12).scale(0.5, 1, 1).translate(x, y, side * z))
/** A luggage rack: a rail on short feet with slats across. */
const rack = (back: number, front: number, half: number, y: number, slats: number) => join(
  tube([[back, y, half], [front, y, half], [front, y, -half], [back, y, -half]].flatMap((p, n, all) => {
    // Straight sides with tight corners.
    const next = all[(n + 1) % 4] ?? p
    return [0.06, 0.5, 0.94].map((t) => p.map((v, i) => v + ((next[i] ?? 0) - v) * t) as unknown as Point)
  }), 0.006, true, 90),
  ...range(slats).map((n) => box(0.008, 0.006, half * 2, back + ((n + 0.5) / slats) * (front - back), y - 0.006, 0)),
  ...[back + 0.03, front - 0.03].map((x) => both((side) => box(0.008, 0.04, 0.008, x, y - 0.02, side * half))),
)

/* ---------- Taxi, packed for the road ---------- */

const TAXI_BODY = curved(
  [[-0.34, 0.11], [0, 0.1], [0.33, 0.11], [0.36, 0.17], [0.3, 0.212], [0.13, 0.232], [-0.1, 0.24], [-0.33, 0.24], [-0.37, 0.185]], 0.24, 0.045,
)
const TAXI_CABIN = curved([[-0.34, 0.24], [0, 0.23], [0.17, 0.24], [0.05, 0.345], [-0.1, 0.37], [-0.28, 0.355]], 0.18, 0.035)
const TAXI_ROOF = curved([[-0.28, 0.392], [-0.1, 0.4], [0.03, 0.387], [-0.02, 0.412], [-0.25, 0.414]], 0.18, 0.014)
const TAXI_PILLARS = both((side) => join(
  tube([[-0.13, 0.27, side * 0.127], [-0.13, 0.33, side * 0.126], [-0.13, 0.39, side * 0.112]], 0.008, false, 12),
))
const TAXI_STRIPE = join(
  both((side) => box(0.6, 0.03, 0.004, -0.01, 0.185, side * 0.1655)),
  box(0.045, 0.024, 0.15, 0.02, 0.468, 0),
)
const TAXI_WORD = join(
  letters('TAXI', 0.024).rotateY(Math.PI / 2).translate(0.0435, 0.468, 0),
  letters('TAXI', 0.024).rotateY(-Math.PI / 2).translate(-0.0035, 0.468, 0),
)
const TAXI_METAL = join(
  box(0.016, 0.026, 0.3, 0.407, 0.12, 0), box(0.016, 0.026, 0.3, -0.417, 0.125, 0),
  rack(-0.29, -0.04, 0.095, 0.455, 5),
  both((side) => box(0.04, 0.007, 0.008, -0.09, 0.225, side * 0.166)),
)
const TAXI_DARK = join(
  box(0.012, 0.042, 0.13, 0.404, 0.172, 0),
  both((side) => new SphereGeometry(1, 12, 10).scale(0.012, 0.018, 0.024).translate(0.13, 0.275, side * 0.17)),
)
const SUITCASES = join(box(0.12, 0.05, 0.1, -0.1, 0.484, 0.03), box(0.1, 0.045, 0.13, -0.225, 0.482, -0.015))
const STRAPS = join(
  ...[-0.13, -0.07].map((x) => box(0.009, 0.053, 0.103, x, 0.484, 0.03)),
  ...[-0.25, -0.2].map((x) => box(0.009, 0.048, 0.133, x, 0.482, -0.015)),
)

const TAXI_LAMPS = lamp(0.4, 0.172, 0.105, 0.028)

export const Taxi = ({ color }: PartProps) => (
  <group>
    <Part shape={TAXI_BODY}><Enamel color={color} /></Part>
    <Part shape={TAXI_CABIN}><Tinted /></Part>
    <Part shape={TAXI_PILLARS} flat><Enamel color={color} /></Part>
    <Part shape={TAXI_ROOF}><Enamel color={color} /></Part>
    <Part shape={TAXI_STRIPE}><Enamel color="#f0bd2d" /></Part>
    <Part shape={TAXI_WORD} flat><Dark /></Part>
    <Part shape={TAXI_METAL}><Polished /></Part>
    <Part shape={TAXI_DARK} flat><Dark /></Part>
    <Part shape={TAXI_LAMPS} flat><Lit /></Part>
    <Part shape={SUITCASES}><Varnish /></Part>
    <Part shape={STRAPS} flat><Varnish dark /></Part>
    <CarWheels x={0.235} z={0.145} size={0.9} />
  </group>
)

/* ---------- Sahara 4x4, ready for the dunes ---------- */

const ROVER_BODY = curved(
  [[-0.4, 0.17], [0, 0.165], [0.38, 0.17], [0.42, 0.21], [0.41, 0.28], [0.36, 0.305], [0.18, 0.315], [-0.1, 0.315], [-0.39, 0.315], [-0.42, 0.25]], 0.26, 0.032,
)
const ROVER_CABIN = curved(
  [[-0.38, 0.32], [-0.1, 0.31], [0.14, 0.32], [0.13, 0.36], [0.08, 0.43], [-0.1, 0.44], [-0.36, 0.435], [-0.39, 0.38]], 0.22, 0.03,
)
const ROVER_ROOF = curved([[-0.38, 0.462], [-0.1, 0.468], [0.08, 0.458], [0.05, 0.482], [-0.36, 0.484]], 0.23, 0.014)
const ROVER_PILLARS = both((side) => join(
  ...[-0.27, -0.09].map((x) => tube([[x, 0.33, side * 0.143], [x, 0.4, side * 0.142], [x, 0.46, side * 0.13]], 0.012, false, 10)),
))
const ROVER_METAL = join(
  rack(-0.36, 0.05, 0.125, 0.53, 7),
  // The bull bar.
  tube([[0.47, 0.17, 0.12], [0.49, 0.27, 0.115], [0.49, 0.29, 0.07], [0.49, 0.29, -0.07], [0.49, 0.27, -0.115], [0.47, 0.17, -0.12]], 0.009, false, 60),
  ...[0.04, -0.04].map((z) => tube([[0.48, 0.17, z], [0.49, 0.29, z]], 0.007, false, 3)),
)
const ROVER_DARK = join(
  box(0.03, 0.04, 0.34, 0.46, 0.165, 0), box(0.03, 0.04, 0.34, -0.455, 0.165, 0),
  ...range(5).map((n) => box(0.01, 0.05, 0.012, 0.446, 0.25, (n - 2) * 0.024)),
  // Arches over the wheels, then the snorkel.
  ...[0.27, -0.27].map((x) => both((side) => new TorusGeometry(0.133, 0.013, 8, 28, Math.PI).translate(x, 0.128, side * 0.163))),
  tube([[0.2, 0.31, 0.166], [0.15, 0.37, 0.166], [0.115, 0.46, 0.155], [0.11, 0.52, 0.155], [0.135, 0.53, 0.155]], 0.011, false, 30),
)
const JERRYCANS = join(...[0.075, 0.012].map((z) => box(0.1, 0.075, 0.045, -0.3, 0.57, z)))
const JERRY_TOPS = join(...[0.075, 0.012].map((z) => new CapsuleGeometry(0.007, 0.05, 4, 8).rotateZ(Math.PI / 2).translate(-0.3, 0.617, z)))
const CHEST = box(0.12, 0.07, 0.13, -0.02, 0.568, 0.03)
const ROVER_LAMPS = join(lamp(0.447, 0.25, 0.105, 0.03), ...[0.09, 0.03, -0.03, -0.09].map((z) => ball(0.017, 0.075, 0.545, z)))

export const Rover = ({ color }: PartProps) => (
  <group>
    <Part shape={ROVER_BODY}><Enamel color={color} /></Part>
    <Part shape={ROVER_CABIN}><Tinted /></Part>
    <Part shape={ROVER_PILLARS} flat><Enamel color={color} /></Part>
    <Part shape={ROVER_ROOF}><Enamel color={color} /></Part>
    <Part shape={ROVER_METAL}><Polished /></Part>
    <Part shape={ROVER_DARK}><Dark /></Part>
    <Part shape={JERRYCANS}><Matte color="#5c6b45" /></Part>
    <Part shape={JERRY_TOPS} flat><Dark /></Part>
    <Part shape={CHEST}><Varnish /></Part>
    <Part shape={ROVER_LAMPS} flat><Lit /></Part>
    <RugRoll at={[-0.17, 0.563, 0]} size={0.055} />
    <CarWheels x={0.27} z={0.155} size={1.28} />
    <CarWheel at={[-0.495, 0.3, 0]} size={1.05} turn={[0, 0, Math.PI / 2]} />
    <Flag at={[-0.41, 0.33, -0.145]} size={0.17} />
  </group>
)

/* ---------- Wedding cortège ---------- */

const BRIDAL_BODY = curved(
  [[-0.5, 0.115], [0, 0.1], [0.5, 0.115], [0.54, 0.165], [0.49, 0.212], [0.2, 0.245], [-0.15, 0.25], [-0.44, 0.235], [-0.54, 0.185]], 0.27, 0.045,
)
const BRIDAL_CABIN = curved([[-0.32, 0.25], [0, 0.24], [0.2, 0.25], [0.06, 0.345], [-0.08, 0.37], [-0.21, 0.355]], 0.2, 0.035)
const BRIDAL_ROOF = curved([[-0.2, 0.388], [-0.07, 0.397], [0.04, 0.385], [-0.01, 0.411], [-0.16, 0.413]], 0.2, 0.014)
const BRIDAL_METAL = join(
  both((side) => tube([[-0.52, 0.2, side * 0.172], [0, 0.205, side * 0.181], [0.5, 0.19, side * 0.172]], 0.004, false, 40)),
  ...[0.585, -0.585].map((x) => new CapsuleGeometry(0.014, 0.3, 6, 14).rotateX(Math.PI / 2).translate(x, 0.12, 0)),
  ...range(9).map((n) => box(0.014, 0.05, 0.005, 0.58, 0.177, (n - 4) * 0.017)),
  tube([[-0.13, 0.27, 0.136], [-0.13, 0.33, 0.136], [-0.13, 0.385, 0.122]], 0.006, false, 10),
  tube([[-0.13, 0.27, -0.136], [-0.13, 0.33, -0.136], [-0.13, 0.385, -0.122]], 0.006, false, 10),
)
const BRIDAL_LAMPS = lamp(0.575, 0.182, 0.125, 0.03)
/** Loops and tails of satin, tied at the origin and facing up. */
const bow = (size: number, x: number, y: number, z: number, upright = false) => {
  const shape = join(
    ...[1, -1].map((side) => new TorusGeometry(0.5, 0.13, 8, 24).scale(1, 0.55, 1).rotateX(Math.PI / 2).rotateY(side * 0.25).translate(side * 0.52, 0, 0)),
    new SphereGeometry(0.24, 14, 10),
  ).scale(size, size, size)
  return (upright ? shape.rotateX(Math.PI / 2) : shape.rotateY(Math.PI / 2)).translate(x, y, z)
}
const SATIN = join(
  // A V across the bonnet, another over the boot, and tails flying behind.
  both((side) => tube([[0.575, 0.245, 0], [0.42, 0.272, side * 0.07], [0.225, 0.293, side * 0.145]], 0.0075, false, 24)),
  both((side) => tube([[-0.575, 0.232, 0], [-0.46, 0.283, side * 0.06], [-0.34, 0.296, side * 0.14]], 0.0075, false, 24)),
  ...[0.1, 0.035, -0.035, -0.1].map((z, n) =>
    tube(range(6).map((i) => [-0.59 - i * 0.03, 0.14 - i * 0.012 + Math.sin(i * 1.7 + n) * 0.012, z * (1 + i * 0.08)] as const), 0.005, false, 24)),
  bow(0.055, -0.5, 0.288, 0),
  both((side) => bow(0.026, 0.06, 0.232, side * 0.187, true)),
  both((side) => bow(0.026, -0.2, 0.232, side * 0.187, true)),
)
/** A mound of blooms, laid out like the seeds of a sunflower. */
const bouquet = (pick: number) => join(
  ...range(27).filter((n) => n % 3 === pick).flatMap((n) => {
    const [r, angle] = [Math.sqrt(n / 27) * 0.082, n * 2.4]
    return [
      ball(0.0165, 0.4 + Math.cos(angle) * r, 0.302 - r * r * 3.2, Math.sin(angle) * r),
      ...(n < 12 ? [ball(0.0145, -0.075 + Math.cos(angle) * r * 0.95, 0.435 - r * r * 3, Math.sin(angle) * r * 0.95)] : []),
    ]
  }),
)
const BLOOMS = [
  { color: '#fbf3ea', shape: bouquet(0) }, { color: '#e79bb0', shape: bouquet(1) }, { color: '#b3283c', shape: bouquet(2) },
]
const LEAVES = join(
  ...range(9).map((n) => new CylinderGeometry(0.001, 0.014, 0.05, 6).rotateZ(-Math.PI / 2).translate(0.09, 0, 0).rotateY(n * 0.7).translate(0.4, 0.281, 0)),
)

export const WeddingCar = ({ color }: PartProps) => (
  <group>
    <Part shape={BRIDAL_BODY}><Enamel color={color} /></Part>
    <Part shape={BRIDAL_CABIN}><Tinted /></Part>
    <Part shape={BRIDAL_ROOF}><Enamel color={color} /></Part>
    <Part shape={BRIDAL_METAL}><Polished /></Part>
    <Part shape={BRIDAL_LAMPS} flat><Lit /></Part>
    <Part shape={SATIN} flat><Ivory /></Part>
    <Part shape={LEAVES} flat><Matte color="#3f6b45" /></Part>
    {BLOOMS.map((bloom) => <Part key={bloom.color} shape={bloom.shape}><Matte color={bloom.color} /></Part>)}
    <CarWheels x={0.34} z={0.158} />
  </group>
)
