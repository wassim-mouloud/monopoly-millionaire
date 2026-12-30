import type { ReactNode } from 'react'
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Shape, ShapeGeometry,
  SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three'
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Dark } from '../materials.tsx'
import { join, range, sheet, tube } from '../shapes.ts'
import type { Point } from '../shapes.ts'

/* What the playing pieces share. Every piece is an original design, points along +x and stands on y = 0. */

export interface PartProps {
  color: string
}

export const Polished = () => <meshStandardMaterial color="#e2dccf" metalness={0.95} roughness={0.2} side={2} />
export const Varnish = ({ dark = false }: { dark?: boolean }) => (
  <meshPhysicalMaterial color={dark ? '#5a2c17' : '#a06a3c'} roughness={0.38} clearcoat={0.8} clearcoatRoughness={0.15} side={2} />
)
export const Leather = () => <meshStandardMaterial color="#eadfc8" roughness={0.6} />
export const Tinted = () => <meshPhysicalMaterial color="#0d1722" roughness={0.05} metalness={0.5} clearcoat={1} side={2} />
export const Clear = () => (
  <meshPhysicalMaterial color="#a9c4d2" roughness={0.05} metalness={0.2} transparent opacity={0.45} side={2} depthWrite={false} />
)
export const Water = () => <meshPhysicalMaterial color="#4fb0c4" roughness={0.08} clearcoat={1} />
/** Cloth, straw, bread and everything else without a shine. */
export const Matte = ({ color }: { color: string }) => <meshStandardMaterial color={color} roughness={0.75} side={2} />

export const Part = ({ shape, flat = false, children }: { shape: BufferGeometry; flat?: boolean; children: ReactNode }) => (
  <mesh geometry={shape} castShadow={!flat} receiveShadow>
    {children}
  </mesh>
)

type Points = readonly (readonly [number, number])[]

/** A side view with every corner rounded off, shaded as one smooth surface. */
export function curved(points: Points, depth: number, bevel: number): BufferGeometry {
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

export const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new BoxGeometry(w, h, d).translate(x, y, z)
export const ball = (radius: number, x: number, y: number, z: number) => new SphereGeometry(radius, 16, 12).translate(x, y, z)
/** The same shape on both sides. */
export const both = (make: (side: 1 | -1) => BufferGeometry) => join(make(1), make(-1))

/* ---------- Wheels ---------- */

const TIRE = new LatheGeometry(
  [[0.06, -0.034], [0.085, -0.036], [0.095, -0.026], [0.097, 0], [0.095, 0.026], [0.085, 0.036], [0.06, 0.034]].map(([r, y]) => new Vector2(r, y)), 40,
)
const RIM = join(
  new TorusGeometry(0.06, 0.007, 8, 36).rotateX(Math.PI / 2).translate(0, 0.032, 0),
  new TorusGeometry(0.06, 0.007, 8, 36).rotateX(Math.PI / 2).translate(0, -0.032, 0),
  new CylinderGeometry(0.016, 0.016, 0.074, 16),
  ...range(5).map((n) => new BoxGeometry(0.118, 0.06, 0.012).rotateY((n / 5) * Math.PI)),
)

export const WHEEL_RADIUS = 0.097

export const CarWheel = ({ at, size = 1, turn = [Math.PI / 2, 0, 0] }: { at: Point; size?: number; turn?: Point }) => (
  <group position={[...at]} rotation={[...turn]} scale={size}>
    <Part shape={TIRE}><Dark /></Part>
    <Part shape={RIM} flat><Polished /></Part>
  </group>
)

export const CarWheels = ({ x, z, size = 1 }: { x: number; z: number; size?: number }) =>
  [x, -x].flatMap((along) =>
    [z, -z].map((across) => <CarWheel key={`${along}${across}`} at={[along, WHEEL_RADIUS * size, across]} size={size} />),
  )

/** A slim spoked wheel standing upright along x, centered on its hub. */
export const spoked = (radius: number, tire: number) => ({
  tire: new TorusGeometry(radius, tire, 12, 44),
  metal: join(
    new TorusGeometry(radius - tire, tire * 0.45, 8, 40),
    new CylinderGeometry(0.014, 0.014, 0.05, 14).rotateX(Math.PI / 2),
    ...range(8).map((n) => new CylinderGeometry(0.0022, 0.0022, (radius - tire) * 2, 6).rotateZ((n / 8) * Math.PI)),
  ),
})

/* ---------- Lettering ---------- */

const GLYPHS: Record<string, Points[]> = {
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.22, 0.38], [0.78, 0.38]]],
  X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]],
  I: [[[0.5, 0], [0.5, 1]]],
  1: [[[0.2, 0.8], [0.55, 1], [0.55, 0]]],
  2: [[[0, 1], [1, 1], [1, 0.5], [0, 0.5], [0, 0], [1, 0]]],
  3: [[[0, 1], [1, 1], [1, 0], [0, 0]], [[0.25, 0.5], [1, 0.5]]],
}

/** Raised letters in the x-y plane, centered on the origin and read from +z. */
export function letters(text: string, height: number): BufferGeometry {
  const wide = height * 0.62
  const step = wide * 1.42
  const thick = height * 0.17
  return join(
    ...[...text].flatMap((letter, n) =>
      (GLYPHS[letter] ?? []).flatMap((stroke) =>
        stroke.slice(1).map(([bx, by], i) => {
          const [ax, ay] = stroke[i] ?? [0, 0]
          const [dx, dy] = [(bx - ax) * wide, (by - ay) * height]
          return new BoxGeometry(Math.hypot(dx, dy) + thick * 0.8, thick, 0.004)
            .rotateZ(Math.atan2(dy, dx))
            .translate((n - (text.length - 1) / 2) * step + ((ax + bx) / 2 - 0.5) * wide, ((ay + by) / 2 - 0.5) * height, 0)
        }),
      ),
    ),
  )
}

/* ---------- The Algerian flag ---------- */

const FLY = 1.5
const ripple = (u: number) => Math.sin(u * 5.2) * 0.045 * u
/** One upright half of the cloth, flying towards -x from a pole at the origin. */
const cloth = (from: number, to: number) =>
  sheet(14, 2, (r, c) => {
    const u = from + (to - from) * r
    return [-u, c - 1, ripple(u)]
  }, [0, 0, -9])
const EMBLEM = (() => {
  const middle = FLY / 2
  const crescent = new Shape()
  const [far, near] = [0.25, 0.2]
  const open = 0.68
  range(33).forEach((n) => {
    const angle = open + (n / 32) * (Math.PI * 2 - open * 2)
    const [x, y] = [middle + Math.cos(angle) * far, Math.sin(angle) * far]
    if (n === 0) crescent.moveTo(x, y)
    else crescent.lineTo(x, y)
  })
  const inner = Math.asin((Math.sin(open) * far) / near)
  range(33).forEach((n) => {
    const angle = -inner - (n / 32) * (Math.PI * 2 - inner * 2)
    crescent.lineTo(middle + Math.cos(open) * far - Math.cos(inner) * near + Math.cos(angle) * near, Math.sin(angle) * near)
  })
  const star = new Shape(range(10).map((n) => {
    const angle = Math.PI + (n / 10) * Math.PI * 2
    const r = n % 2 === 0 ? 0.125 : 0.049
    return new Vector2(middle + 0.12 + Math.cos(angle) * r, Math.sin(angle) * r)
  }))
  const face = (lift: number) => {
    const shape = new ShapeGeometry([crescent, star])
    const at = shape.getAttribute('position')
    range(at.count).forEach((n) => {
      const u = at.getX(n)
      at.setXYZ(n, -u, at.getY(n) - 0.5, ripple(u) + lift)
    })
    return shape
  }
  return join(face(0.012), face(-0.012))
})()
const HOIST = cloth(0, FLY / 2)
const FIELD = cloth(FLY / 2, FLY)
const POLE = join(
  new CylinderGeometry(0.03, 0.03, 2.1, 10).translate(0, -1, 0),
  new SphereGeometry(0.06, 12, 10).translate(0, 0.07, 0),
)

/** Green and white with the red crescent and star. `at` is the foot of the pole and `size` the height of the cloth. */
export const Flag = ({ at, size, pole = true }: { at: Point; size: number; pole?: boolean }) => (
  <group position={[at[0], at[1] + (pole ? size * 2 : 0), at[2]]} scale={size}>
    <Part shape={HOIST} flat><Matte color="#0b6b3a" /></Part>
    <Part shape={FIELD} flat><Matte color="#f7f4ea" /></Part>
    <Part shape={EMBLEM} flat><Matte color="#c8202f" /></Part>
    {pole && <Part shape={POLE} flat><Polished /></Part>}
  </group>
)

/** A blanket rolled up across the vehicle, striped like a woven rug. */
const roll = (from: number, to: number) => new CylinderGeometry(0.5, 0.5, to - from, 24).rotateX(Math.PI / 2).translate(0, 0, (from + to) / 2)
const RUG = [
  { color: '#a8322d', shape: join(roll(-2.4, -1.5), roll(-0.6, 0.6), roll(1.5, 2.4)) },
  { color: '#efe3c6', shape: join(roll(-1.5, -1.25), roll(-0.85, -0.6), roll(0.6, 0.85), roll(1.25, 1.5)) },
  { color: '#22252e', shape: join(roll(-1.25, -0.85), roll(0.85, 1.25)) },
]
export const RugRoll = ({ at, size }: { at: Point; size: number }) => (
  <group position={[...at]} scale={size}>
    {RUG.map(({ color, shape }) => <Part key={color} shape={shape}><Matte color={color} /></Part>)}
  </group>
)

export const handlebar = (x: number, y: number, half: number) => ({
  bar: tube([[x - 0.05, y + 0.012, half], [x - 0.02, y + 0.012, half * 0.6], [x, y - 0.01, 0], [x - 0.02, y + 0.012, -half * 0.6], [x - 0.05, y + 0.012, -half]], 0.007, false, 40),
  grips: both((side) => tube([[x - 0.056, y + 0.012, side * (half + 0.008)], [x - 0.03, y + 0.012, side * half * 0.68]], 0.0125, false, 4)),
  mirrors: both((side) => join(
    tube([[x - 0.025, y + 0.012, side * half * 0.66], [x - 0.015, y + 0.075, side * half * 0.86]], 0.003, false, 4),
    new SphereGeometry(1, 14, 10).scale(0.007, 0.022, 0.026).translate(x - 0.015, y + 0.085, side * half * 0.88),
  )),
})
