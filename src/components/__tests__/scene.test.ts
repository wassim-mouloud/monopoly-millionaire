import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { BOARD } from '../../engine/board.ts'
import { tileAt, tilePoint } from '../geometry.ts'
import { bounceOut, cubeLift, DIE_FACES, dieRest } from '../scene/motion.ts'

describe('3D table geometry', () => {
  it('finds each space again from its own middle and from near its edges', () => {
    BOARD.forEach((_, index) => {
      for (const [across, out] of [[0, 0], [0.45, 0.7], [-0.45, -0.7]] as const) {
        const { x, z } = tilePoint(index, across, out)
        expect(tileAt(x, z)).toBe(index)
      }
    })
  })

  it('finds nothing in the middle or off the board', () => {
    expect(tileAt(0, 0)).toBeNull()
    expect(tileAt(9, 0)).toBeNull()
  })
})

describe('3D dice', () => {
  it('rest with the rolled number on top, however they are spun', () => {
    for (let value = 1; value <= 6; value++) {
      for (const yaw of [0, 1, 2.5, -4]) {
        const up = new Vector3(...(DIE_FACES[value] ?? [0, 0, 0])).applyQuaternion(dieRest(value, yaw))
        expect(up.y).toBeCloseTo(1)
      }
    }
  })

  it('rest flat on the board', () => {
    for (let value = 1; value <= 6; value++) expect(cubeLift(dieRest(value, 0.7), 1)).toBeCloseTo(0.5)
  })

  it('land without passing through the board', () => {
    for (let t = 0; t <= 1; t += 0.01) expect(bounceOut(t)).toBeLessThanOrEqual(1.000001)
    expect(bounceOut(1)).toBeCloseTo(1)
  })
})
