import { BoxGeometry, CapsuleGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import { Dark, Enamel, Ivory, Lit } from '../materials.tsx'
import { house, hull, join, range, sheet, tube } from '../shapes.ts'
import type { Point } from '../shapes.ts'
import { ball, both, box, Flag, Leather, Matte, Part, Polished, Tinted, Varnish, Water } from './parts.tsx'
import type { PartProps } from './parts.tsx'

/* ---------- Fishing boat home from the harbor ---------- */

const FISHER = hull({ length: 0.9, beam: 0.37, height: 0.17, sheer: 0.6, rake: 0.06, stern: 0.76 })
const CABIN = house({ back: -0.3, front: -0.06, width: 0.2, rake: 0.02, y: 0.12, height: 0.2 })
const FISHER_SHELL = FISHER.shell()
const FISHER_STERN = FISHER.transom()
const FISHER_BAND = FISHER.band(0.72, 0.94)
const FISHER_LINE = FISHER.band(0.6, 0.67)
const FISHER_INSIDE = join(FISHER.shell(-0.009), FISHER.deck(0.62, 0, 0, 0.93))
const FISHER_SEAMS = FISHER.seams(0.62, 0, 7)
const FISHER_RIM = join(FISHER.trim(1, 0.011), tube([FISHER.at(0, 1, 1), FISHER.at(0, 1, 0), FISHER.at(0, 1, -1)], 0.011, false, 8))
const CABIN_WALLS = CABIN.walls()
const CABIN_ROOF = CABIN.roof(0.022)
const CABIN_GLASS = CABIN.glass(0.52, 0.86)
const FISHER_MAST = join(
  new CylinderGeometry(0.008, 0.011, 0.36, 12).translate(0.02, 0.3, 0),
  tube([[0.02, 0.44, 0], [0.16, 0.4, 0], [0.27, 0.33, 0]], 0.006, false, 12),
  // A crate for the catch.
  ...[0.15, 0.175].flatMap((y) => [
    both((side) => box(0.13, 0.017, 0.008, 0.11, y, 0.075 + side * 0.045)),
    ...[0.047, 0.173].map((x) => box(0.008, 0.017, 0.09, x, y, 0.075)),
  ]),
)
const FISHER_LINES = join(
  tube([[0.02, 0.47, 0], [0.24, 0.36, 0], [0.47, 0.27, 0]], 0.0025, false, 8),
  tube([[0.02, 0.47, 0], [-0.2, 0.38, 0], [-0.43, 0.18, 0]], 0.0025, false, 8),
)
const CATCH = join(...range(7).map((n) =>
  new SphereGeometry(1, 14, 8).scale(0.034, 0.009, 0.012).rotateY(0.5 + n * 0.9).translate(0.075 + (n % 4) * 0.024, 0.172 + (n % 3) * 0.006, 0.055 + (n % 3) * 0.02)))
/** A heap of net with cork floats strung along it. */
const NET = join(...range(9).map((n) =>
  new TorusGeometry(0.072 - n * 0.0055, 0.0085, 6, 30).scale(1, 0.78, 1).rotateX(Math.PI / 2 + Math.sin(n * 2) * 0.13).translate(-0.375 + Math.sin(n * 3) * 0.006, 0.13 + n * 0.0075, Math.cos(n * 2) * 0.008)))
const FLOATS = join(
  ...range(6).map((n) => ball(0.0145, -0.375 + Math.cos(n * 1.05) * 0.066, 0.158, Math.sin(n * 1.05) * 0.055)),
  both((side) => join(...[-0.12, 0.1].map((x) => new TorusGeometry(0.032, 0.011, 8, 24).translate(x, 0.13, side * 0.197)))),
)
/** Painted eyes that watch over the bow. */
const eye = (radius: number, out: number) => both((side) => {
  const [x, y, z] = FISHER.at(0.84, 0.8, side, out)
  return new SphereGeometry(radius, 16, 12).scale(1, 0.8, 0.3).rotateY(side * 0.62).translate(x, y, z)
})
const EYES = eye(0.023, 0.003)
const PUPILS = eye(0.011, 0.0085)
const LANTERN = join(ball(0.017, 0.27, 0.312, 0), ball(0.012, 0.02, 0.49, 0))

export const FishingBoat = ({ color }: PartProps) => (
  <group>
    <Part shape={FISHER_SHELL}><Enamel color={color} /></Part>
    <Part shape={FISHER_STERN}><Enamel color={color} /></Part>
    <Part shape={FISHER_BAND} flat><Ivory /></Part>
    <Part shape={FISHER_LINE} flat><Matte color="#b3352c" /></Part>
    <Part shape={FISHER_INSIDE}><Varnish /></Part>
    <Part shape={FISHER_SEAMS} flat><Varnish dark /></Part>
    <Part shape={FISHER_RIM}><Varnish dark /></Part>
    <Part shape={CABIN_WALLS}><Ivory /></Part>
    <Part shape={CABIN_ROOF}><Enamel color={color} /></Part>
    <Part shape={CABIN_GLASS} flat><Tinted /></Part>
    <Part shape={FISHER_MAST}><Varnish /></Part>
    <Part shape={FISHER_LINES} flat><Leather /></Part>
    <Part shape={CATCH} flat><Polished /></Part>
    <Part shape={NET}><Matte color="#2f7f7a" /></Part>
    <Part shape={FLOATS}><Matte color="#e8792b" /></Part>
    <Part shape={EYES} flat><Ivory /></Part>
    <Part shape={PUPILS} flat><Dark /></Part>
    <Part shape={LANTERN} flat><Lit /></Part>
  </group>
)

/* ---------- Corsair xebec, the fast sailing ship of old Algiers ---------- */

const XEBEC = hull({ length: 1.02, beam: 0.31, height: 0.17, sheer: 0.62, rake: 0.12, stern: 0.72 })
const XEBEC_SHELL = XEBEC.shell()
const XEBEC_STERN = XEBEC.transom()
const XEBEC_BAND = XEBEC.band(0.6, 0.86)
const XEBEC_DECK = join(XEBEC.deck(0.94, 0.006), XEBEC.shell(-0.007))
const XEBEC_SEAMS = XEBEC.seams(0.94, 0.006, 9)
const QUARTER = house({ back: -0.62, front: -0.3, width: 0.215, rake: 0, y: 0.155, height: 0.065 })
const QUARTER_WALLS = QUARTER.walls()
const XEBEC_WOOD = join(
  XEBEC.trim(1, 0.009), tube(QUARTER.outline(1, 0.004), 0.006, true, 90),
  // The long beak at the bow, and a rail around the raised stern.
  tube([[0.48, 0.24, 0], [0.64, 0.3, 0], [0.8, 0.335, 0]], 0.013, false, 20),
  both((side) => tube([XEBEC.at(0.9, 0.95, side), [0.66, 0.29, side * 0.012]], 0.006, false, 8)),
  tube(QUARTER.outline(1, 0.002).filter(([x]) => x < -0.34).map(([x, y, z]) => [x, y + 0.045, z] as const), 0.005, false, 60),
  ...QUARTER.outline(1, 0.002).filter(([x], n) => x < -0.34 && n % 3 === 0).map(([x, y, z]) => tube([[x, y, z], [x, y + 0.045, z]], 0.004, false, 1)),
)
const PORTS = both((side) => join(...range(7).map((n) => {
  const [x, y, z] = XEBEC.at(0.2 + n * 0.09, 0.73, side, 0.003)
  return box(0.024, 0.022, 0.008, x, y, z)
})))
const CANNONS = both((side) => join(...range(7).map((n) => {
  const [x, y, z] = XEBEC.at(0.2 + n * 0.09, 0.73, side, 0.014)
  return new CylinderGeometry(0.006, 0.0075, 0.034, 12).rotateX(Math.PI / 2).translate(x, y, z)
})))

/** A three-cornered sail hung from a long slanting yard. */
const lateen = (x: number, y: number, size: number, side: number) => {
  const low: Point = [x + size * 0.52, y + size * 0.16, side * 0.02]
  const high: Point = [x - size * 0.4, y + size * 1.22, side * 0.02]
  const clew: Point = [x - size * 0.56, y + size * 0.1, side * 0.05]
  const at = (r: number, c: number): Point => {
    const mix = (i: 0 | 1 | 2) => (low[i] + (high[i] - low[i]) * r) * (1 - c) + clew[i] * c
    return [mix(0), mix(1), mix(2) + side * Math.sin(Math.PI * c) * Math.sin(Math.PI * r) * size * 0.27]
  }
  return {
    cloth: (from: number, to: number) => sheet(24, 10, (r, c) => at(r, from + (to - from) * c), [x, y, -side * 9]),
    spars: join(
      new CylinderGeometry(size * 0.018, size * 0.028, size * 1.02, 14).translate(x, y + size * 0.46, 0),
      tube([low, [(low[0] + high[0]) / 2 + size * 0.03, (low[1] + high[1]) / 2, side * 0.02], high], size * 0.017, false, 24),
    ),
    ropes: join(
      tube([clew, [x - size * 0.6, y, side * 0.07]], 0.0025, false, 2),
      ...[1, -1].map((s) => tube([[x, y + size * 0.93, 0], [x - size * 0.1, y, s * 0.12]], 0.0025, false, 2)),
    ),
    top: [x, y + size * 0.97, 0] as Point,
  }
}
const SAILS = [lateen(0.3, 0.19, 0.42, 1), lateen(-0.05, 0.17, 0.56, 1), lateen(-0.42, 0.22, 0.34, 1)]
const SAIL_PLAIN = join(...SAILS.flatMap((sail) => [sail.cloth(0.22, 0.42), sail.cloth(0.62, 1)]))
const SAIL_DYED = join(...SAILS.flatMap((sail) => [sail.cloth(0, 0.22), sail.cloth(0.42, 0.62)]))
const SPARS = join(...SAILS.map((sail) => sail.spars))
const ROPES = join(...SAILS.map((sail) => sail.ropes))
const STREAMERS = join(...SAILS.map(({ top: [x, y] }) =>
  sheet(12, 2, (r, c) => [x - r * 0.13, y + 0.012 - c * 0.026 * (1 - r) - r * 0.012, Math.sin(r * 6) * 0.01], [x, y, -9])))
const STERN_LAMP = ball(0.02, -0.6, 0.295, 0)

export const Xebec = ({ color }: PartProps) => (
  <group>
    <Part shape={XEBEC_SHELL}><Enamel color={color} /></Part>
    <Part shape={XEBEC_STERN}><Varnish dark /></Part>
    <Part shape={XEBEC_BAND} flat><Ivory /></Part>
    <Part shape={PORTS} flat><Dark /></Part>
    <Part shape={CANNONS} flat><Dark /></Part>
    <Part shape={XEBEC_DECK}><Varnish /></Part>
    <Part shape={XEBEC_SEAMS} flat><Varnish dark /></Part>
    <Part shape={QUARTER_WALLS}><Varnish /></Part>
    <Part shape={XEBEC_WOOD}><Varnish dark /></Part>
    <Part shape={SPARS}><Varnish dark /></Part>
    <Part shape={SAIL_PLAIN}><Matte color="#f3ead4" /></Part>
    <Part shape={SAIL_DYED}><Matte color={color} /></Part>
    <Part shape={ROPES} flat><Leather /></Part>
    <Part shape={STREAMERS} flat><Matte color="#b3352c" /></Part>
    <Part shape={STERN_LAMP} flat><Lit /></Part>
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

export const Superyacht = ({ color }: PartProps) => (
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
    <Flag at={[-0.6, 0.19, 0]} size={0.17} />
  </group>
)

