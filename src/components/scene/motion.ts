import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'

export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
export const easeOut = (t: number) => 1 - (1 - t) ** 3
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

/** Falls, then bounces twice before resting. */
export function bounceOut(t: number): number {
  if (t < 0.5) return 4 * t * t
  if (t < 0.8) return 1 - 0.16 * (1 - ((t - 0.65) / 0.15) ** 2)
  return 1 - 0.04 * (1 - ((t - 0.9) / 0.1) ** 2)
}

/** Runs `apply` with 0 to 1 once after mounting. */
export function useAppear(ms: number, delay: number, apply: (t: number) => void): void {
  const start = useRef<number | null>(null)
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    start.current ??= performance.now() + delay
    const t = prefersStill() ? 1 : clamp01((performance.now() - start.current) / ms)
    apply(t)
    done.current = t === 1
  })
}

/** Which way each face points on an unturned die; opposite faces add up to seven. */
export const DIE_FACES: Record<number, [number, number, number]> = {
  1: [0, 1, 0],
  6: [0, -1, 0],
  2: [0, 0, 1],
  5: [0, 0, -1],
  3: [1, 0, 0],
  4: [-1, 0, 0],
}

const UP = new Vector3(0, 1, 0)

/** The rotation that leaves `value` on top, spun by `yaw`. */
export function dieRest(value: number, yaw: number): Quaternion {
  const face = new Vector3(...(DIE_FACES[value] ?? [0, 1, 0]))
  const flip =
    value === 6 ? new Quaternion().setFromEuler(new Euler(Math.PI, 0, 0)) : new Quaternion().setFromUnitVectors(face, UP)
  return new Quaternion().setFromAxisAngle(UP, yaw).multiply(flip)
}

const turned = new Matrix4()

/** How high a cube's center must be for its lowest corner to touch the board. */
export function cubeLift(rotation: Quaternion, size: number): number {
  const m = turned.makeRotationFromQuaternion(rotation).elements
  return (size / 2) * (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9]))
}
