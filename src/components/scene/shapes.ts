import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, TubeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/* Smooth surfaces for the playing pieces. Everything points along +x with y up. */

export type Point = readonly [x: number, y: number, z: number]

/** A curved sheet through (rows + 1) x (cols + 1) points. Its lit side faces away from `inside`. */
export function sheet(
  rows: number, cols: number, at: (row: number, col: number) => Point, inside: Point = [0, 0, 0], inwards = false,
): BufferGeometry {
  const points: number[] = []
  const index: number[] = []
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      points.push(...at(r / rows, c / cols))
      if (r === rows || c === cols) continue
      const a = r * (cols + 1) + c
      const b = a + cols + 1
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }
  let volume = 0
  const corner = (n: number) => {
    const i = (index[n] ?? 0) * 3
    return new Vector3((points[i] ?? 0) - inside[0], (points[i + 1] ?? 0) - inside[1], (points[i + 2] ?? 0) - inside[2])
  }
  for (let n = 0; n < index.length; n += 3) volume += corner(n).dot(corner(n + 1).cross(corner(n + 2)))
  if (volume < 0 !== inwards) index.reverse()
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** Several shapes as one, so a detailed piece stays quick to draw. */
export function join(...parts: BufferGeometry[]): BufferGeometry {
  const plain = parts.map((part) => {
    part.deleteAttribute('uv')
    return part
  })
  return mergeGeometries(plain)
}

export const tube = (points: readonly Point[], radius: number, closed = false, steps = 64) =>
  new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed, 'centripetal'), steps, radius, 8, closed)

export const range = (count: number) => Array.from({ length: count }, (_, n) => n)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

interface HullSpec {
  length: number
  beam: number
  height: number
  /** How far the rim sweeps up towards the bow. */
  sheer: number
  /** How far the bow leans forward. */
  rake: number
  /** Stern width, as a share of the beam. */
  stern: number
}

/** A boat's hull. `u` runs stern to bow and `h` from keel (0) to rim (1). */
export function hull({ length, beam, height, sheer, rake, stern }: HullSpec) {
  const WIDEST = 0.42
  const half = (u: number) =>
    (beam / 2) * (u < WIDEST ? mix(stern, 1, Math.sin(((u / WIDEST) * Math.PI) / 2)) : 1 - ((u - WIDEST) / (1 - WIDEST)) ** 2.5)
  const rim = (u: number) => height * (1 + sheer * u ** 2.2)
  const keel = (u: number) => (u < 0.55 ? 0 : height * 0.5 * ((u - 0.55) / 0.45) ** 2.6)

  const heart: Point = [0, height, 0]
  const below: Point = [0, -10, 0]
  const at = (u: number, h: number, side: number, out = 0): Point => {
    const full = Math.max(0, h * (2 - h)) ** 0.35
    const flare = 1 - 0.45 * u * u * (1 - h)
    return [
      (u - 0.5) * length + rake * u ** 4 * h - 0.03 * (1 - u) ** 6 * h + (u > 0.97 ? out : 0),
      mix(keel(u), rim(u), h),
      side * (half(u) * full * flare + out),
    ]
  }
  const section = (u: number, col: number, out = 0) => {
    const angle = col * Math.PI
    return at(u, 1 - Math.sin(angle), Math.cos(angle) < 0 ? -1 : 1, out)
  }
  const edge = (h: number, out: number, from = 0): Point[] => {
    const us = range(25).map((n) => from + (1 - from) * (n / 24))
    return [...us.map((u) => at(u, h, 1, out)), ...us.slice(0, -1).reverse().map((u) => at(u, h, -1, out))]
  }

  return {
    at,
    rim,
    shell: (out = 0) => sheet(48, 32, (u, col) => section(u, col, out), heart, out < 0),
    transom: () =>
      sheet(16, 12, (r, c) => {
        const [x, y, z] = at(0, r, 1)
        return [x - 0.002, y, z * (c * 2 - 1)]
      }, heart),
    /** Paintwork between two heights. */
    band: (low: number, high: number, from = 0, to = 1, out = 0.003) =>
      join(...[1, -1].map((side) => sheet(48, 3, (r, c) => at(mix(from, to, r), mix(low, high, c), side, out), heart))),
    /** A rounded trim running right around the hull. */
    trim: (h: number, radius: number, out = 0, from = 0) => tube(edge(h, out, from), radius, false, 120),
    /** A slightly crowned deck, or a floor lower down. */
    deck: (h: number, crown = 0, from = 0, to = 1) =>
      sheet(40, 10, (r, c) => {
        const [x, y, z] = at(mix(from, to, r), h, 1, -0.004)
        const across = c * 2 - 1
        return [x, y + crown * (1 - across * across), z * across]
      }, below),
    /** Fine caulking lines between the deck planks. */
    seams: (h: number, crown: number, count: number, from = 0) =>
      join(
        ...range(count).flatMap((n) => {
          const z = ((n - (count - 1) / 2) / count) * beam * 0.92
          const inside = range(60).map((i) => from + ((1 - from) * i) / 60).filter((u) => (at(u, h, 1)[2] ?? 0) > Math.abs(z) + 0.006)
          const [start, end] = [inside[0], inside.at(-1)]
          if (start === undefined || end === undefined) return []
          return sheet(30, 1, (r, c) => {
            const [x, y, wide] = at(mix(start, end, r), h, 1, -0.004)
            return [x, y + crown * (1 - (z / wide) ** 2) + 0.0018, z + (c - 0.5) * 0.004]
          }, below)
        }),
      ),
    /** A slim rail on posts around the bow. */
    railing: (from: number, lift: number) =>
      join(
        tube(edge(1, -0.012, from).map(([x, y, z]) => [x - 0.012, y + lift, z] as const), 0.0035, false, 90),
        ...[1, -1].flatMap((side) =>
          range(7).map((n) => {
            const [x, y, z] = at(mix(from, 0.97, n / 6), 1, side, -0.012)
            return tube([[x - 0.012, y, z], [x - 0.012, y + lift, z]], 0.0028, false, 1)
          }),
        ),
      ),
  }
}

interface HouseSpec {
  back: number
  front: number
  width: number
  /** How far the front leans back over the full height. */
  rake: number
  y: number
  height: number
}

/** A rounded cabin seen from above: square at the back, sweeping round at the front. */
export function house({ back, front, width, rake, y, height }: HouseSpec) {
  const middle = back + (front - back) * 0.38
  const center: Point = [middle, y + height / 2, 0]
  const around = (col: number, f: number, out: number): Point => {
    const angle = col * Math.PI * 2
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const x = c > 0
      ? middle + (front - middle - rake * f + out) * c ** 0.85
      : middle - (middle - back + out) * Math.abs(c) ** 0.3
    return [x, y + height * f, Math.sign(s) * (width / 2 - 0.012 * f + out) * Math.abs(s) ** (c > 0 ? 0.8 : 0.3)]
  }
  const block = (rings: readonly (readonly [f: number, out: number])[]) =>
    sheet(rings.length + 1, 72, (r, col) => {
      const n = Math.round(r * (rings.length + 1))
      const ring = rings[Math.min(rings.length, Math.max(1, n)) - 1] ?? [0, 0]
      const point = around(col, ring[0], ring[1])
      return n === 0 || n === rings.length + 1 ? [middle, point[1], 0] : point
    }, center)
  return {
    walls: () => block([[0, 0], [0.5, 0], [0.96, 0], [1, -0.006]]),
    /** An overhanging roof with a soft edge. */
    roof: (over: number, thick = 0.12) =>
      block([[1, over - 0.008], [1 + thick * 0.3, over], [1 + thick * 0.7, over], [1 + thick, over - 0.008], [1 + thick * 1.05, over - 0.02]]),
    /** Dark glass wrapping round the front and down both sides. */
    glass: (low: number, high: number, sweep = 0.4) =>
      sheet(3, 60, (r, c) => around((c - 0.5) * sweep * 2, mix(low, high, r), 0.0035), center),
    outline: (f: number, out: number) => range(48).map((n) => around(n / 48, f, out)),
  }
}

interface BodySpec {
  tail: number
  nose: number
  radius: number
  noseLength: number
  tailLength: number
  /** Radius left at the very end of the tail. */
  end: number
  droop: number
  rise: number
}

/** An aircraft's body. Angle 0 is the top; a quarter turn is the +z side. */
export function body({ tail, nose, radius, noseLength, tailLength, end, droop, rise }: BodySpec) {
  const at = (x: number, angle: number, out = 0): Point => {
    const n = Math.min(1, (nose - x) / noseLength)
    const t = Math.min(1, (x - tail) / tailLength)
    const round = Math.max(0, 1 - (1 - n) ** 2.1) ** 0.62 * mix(end / radius, 1, 1 - (1 - t) ** 1.9)
    const r = radius * round + out
    const axis = rise * (1 - t) ** 2 - droop * (1 - n) ** 2
    return [x, axis + Math.cos(angle) * r, Math.sin(angle) * r]
  }
  return {
    at,
    skin: () =>
      sheet(72, 40, (r, c) => at(mix(tail, nose, 1 - (1 - r) ** 1.5), c * Math.PI * 2)),
    /** Paint or glass lying on the skin. Its ends can be slanted. */
    patch: (from: number, to: number, a0: number, a1: number, slant = 0, out = 0.0025) =>
      sheet(40, 24, (r, c) => {
        const angle = mix(a0, a1, c)
        return at(Math.min(nose - 0.002, mix(from, to, r) - slant * Math.abs(Math.sin(angle)) * r), angle, out)
      }),
    line: (from: number, to: number, angle: number, thick: number) =>
      tube(range(28).map((n) => at(mix(from, to, n / 27), angle, 0.001)), thick),
  }
}

interface WingSection {
  /** Leading edge, front to back length, then where the section sits. */
  lead: number
  chord: number
  y: number
  z: number
  /** 0 for a level wing, a quarter turn for an upright winglet. */
  lean?: number
}

/** A wing with a real rounded nose and a thin trailing edge. */
export function foil(sections: readonly WingSection[], thickness = 0.11, side: 1 | -1 = 1): BufferGeometry {
  const last = sections.length - 1
  const root = sections[0]
  const inside: Point = root ? [root.lead - root.chord / 2, root.y, side * root.z] : [0, 0, 0]
  const rows = last * 8
  const surface = (r: number, c: number, squeeze = 1): Point => {
    const s = Math.min(last - 1e-6, r * last)
    const [a, b] = [sections[Math.floor(s)], sections[Math.floor(s) + 1]]
    if (!a || !b) return [0, 0, 0]
    const t = s % 1
    const chord = mix(a.chord, b.chord, t)
    const lean = mix(a.lean ?? 0, b.lean ?? 0, t)
    const angle = c * Math.PI * 2
    const back = (1 - Math.cos(angle)) / 2
    const depth = 5 * thickness * chord * squeeze *
      (0.2969 * Math.sqrt(back) - 0.126 * back - 0.3516 * back ** 2 + 0.2843 * back ** 3 - 0.1036 * back ** 4)
    const up = Math.sin(angle) >= 0 ? depth : -depth * 0.7
    return [
      mix(a.lead, b.lead, t) - back * chord,
      mix(a.y, b.y, t) + up * Math.cos(lean),
      side * (mix(a.z, b.z, t) - up * Math.sin(lean)),
    ]
  }
  return join(
    sheet(rows, 32, (r, c) => surface(r, c), inside),
    sheet(2, 32, (r, c) => surface(1, c, r), inside),
  )
}

export const pair = (sections: readonly WingSection[], thickness?: number) =>
  join(foil(sections, thickness, 1), foil(sections, thickness, -1))
