import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { PROPERTY_INDEXES } from '../../engine/board.ts'
import { PropertyArt } from '../PropertyArt.tsx'
import { SCENES } from '../scenes.tsx'

it('gives every property a picture of its own', () => {
  expect(SCENES).toHaveLength(PROPERTY_INDEXES.length)
  const drawings = PROPERTY_INDEXES.map((index) =>
    renderToString(<PropertyArt index={index} />).replaceAll(`scene-${index}-`, ''),
  )
  expect(new Set(drawings).size).toBe(PROPERTY_INDEXES.length)
  for (const drawing of drawings) expect(drawing).not.toContain('NaN')
})
