import type { CSSProperties } from 'react'
import { picture } from './pictures.ts'

/** Keeps the gold lettering readable on a bright photo. */
const DIM = 'linear-gradient(rgb(8 6 4 / 0.68), rgb(8 6 4 / 0.68))'

/** Covers the drawn wood with a photo of a real table, if there is one. */
export function tableStyle(): CSSProperties {
  const photo = picture('table')
  return photo ? { backgroundImage: `${DIM}, url("${photo}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}
}
