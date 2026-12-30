import { describe, expect, it } from 'vitest'
import { BOARD } from '../../engine/board.ts'
import { pathBetween, tileCenter, tileRect } from '../geometry.ts'

describe('board geometry', () => {
  it('puts the corners in the corners, clockwise from GO at bottom right', () => {
    const corner = (index: number) => {
      const { x, y } = tileCenter(index)
      return `${y > 50 ? 'bottom' : 'top'} ${x > 50 ? 'right' : 'left'}`
    }
    expect([0, 8, 16, 24].map(corner)).toEqual(['bottom right', 'bottom left', 'top left', 'top right'])
  })

  it('makes every tile share an edge with the next', () => {
    BOARD.forEach((_, index) => {
      const a = tileRect(index)
      const b = tileRect((index + 1) % BOARD.length)
      const gapX = Math.max(a.left, b.left) - Math.min(a.left + a.width, b.left + b.width)
      const gapY = Math.max(a.top, b.top) - Math.min(a.top + a.height, b.top + b.height)
      expect(Math.max(gapX, gapY)).toBeCloseTo(0)
      expect(Math.min(gapX, gapY)).toBeLessThan(-1)
    })
  })

  it('walks forward through GO, and all the way round for a full lap', () => {
    expect(pathBetween(30, 1)).toEqual([30, 31, 0, 1])
    expect(pathBetween(5, 5)).toHaveLength(33)
  })
})
